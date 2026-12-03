import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

function load(path, dependencies, globals = {}) {
    const exports = {};
    const source = readFileSync(new URL('../' + path, import.meta.url), 'utf8');
    const { outputText } = ts.transpileModule(source, {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    });
    vm.runInNewContext(outputText, {
        exports, URL, console, Date, ...globals,
        require: name => {
            assert.ok(name in dependencies, 'Unexpected dependency: ' + name);
            return dependencies[name];
        },
    });
    return exports;
}

class FixedDate extends Date {
    static now() { return Date.parse('2026-12-03T09:00:00Z'); }
}

const courses = load('src/lib/learning-courses.ts', {});
const practice = load('src/lib/learning-practice.ts', { './learning-courses': courses });

function route({ recordings = {}, denied = null } = {}) {
    const reads = [];
    const collection = path => {
        const rows = recordings[path] ?? [];
        const query = {
            doc: id => ({ collection: child => collection(path + '/' + id + '/' + child) }),
            orderBy: () => {
                reads.push(path);
                return query;
            },
            select: () => query,
            limit: () => query,
            get: async () => ({ docs: rows.map(row => ({ get: key => row[key] })) }),
            count: () => ({ get: async () => ({ data: () => ({ count: rows.length }) }) }),
            where: (field, comparison, day) => {
                assert.equal(field, 'days');
                assert.equal(comparison, 'array-contains');
                return { count: () => ({ get: async () => ({ data: () => ({
                    count: rows.filter(row => row.days?.includes(day)).length,
                }) }) }) };
            },
        };
        return query;
    };
    const { GET } = load('src/app/api/admin/course-activity/route.ts', {
        'next/server': { NextResponse: { json: Response.json.bind(Response) } },
        '@/lib/admin-api-auth': { requireAdmin: async () => denied },
        '@/lib/firebase-admin': { getAdminDb: () => {
            assert.equal(denied, null, 'Denied requests must never access course data');
            return { collection };
        } },
        '@/lib/learning-practice': practice,
    }, { Date: FixedDate });
    const request = filters => GET(new Request('http://test.local/api/admin/course-activity?' + filters));
    return { request, reads };
}

test('course activity rejects requests denied by the shared admin guard and unknown filters', async () => {
    for (const status of [401, 403, 503]) {
        const { request, reads } = route({ denied: Response.json({ error: 'Denied' }, { status }) });
        assert.equal((await request('course=ccc&view=daily')).status, status);
        assert.deepEqual(reads, []);
    }
    const { request, reads } = route();
    assert.equal((await request('course=other&view=daily')).status, 400);
    assert.deepEqual(reads, []);
});

test('weekly participation uses separate course records and retains active streaks', async () => {
    const { request, reads } = route({ recordings: {
        'practice_weeks/ccc_2026-11-30/entries': [
            { name: 'CCC Student', score: 17, days: ['2026-12-02', '2026-12-03'], streak: 4 },
            { name: 'Older Completion', score: 4, days: ['2026-11-30'], streak: 7 },
        ],
        'practice_weeks/2026-11-30/entries': [
            { name: 'O Level Student', score: 8, days: ['2026-12-03'], streak: 1 },
        ],
        'practice_weeks/ccc_2026-11-23/entries': [
            { name: 'Previous Week', score: 7, days: ['2026-11-28', '2026-11-29'], streak: 2 },
        ],
    } });
    const response = await request('course=ccc&view=daily');
    assert.equal(response.headers.get('Cache-Control'), 'private, no-store');
    const current = await response.json();
    assert.equal(current.total, 2);
    assert.equal(current.activeToday, 1);
    assert.equal(current.rows[0].completed, 2);
    assert.equal(current.rows[0].streak, 4);
    assert.equal(current.rows[1].streak, 0);
    const other = await (await request('course=olevel&view=daily')).json();
    assert.equal(other.rows[0].name, 'O Level Student');
    const previous = await (await request('course=ccc&view=daily&week=previous')).json();
    assert.equal(previous.rows[0].streak, 2);
    assert.equal(previous.weekDays[0], '2026-11-23');
    assert.deepEqual(reads, [
        'practice_weeks/ccc_2026-11-30/entries',
        'practice_weeks/2026-11-30/entries',
        'practice_weeks/ccc_2026-11-23/entries',
    ]);
});

test('CCC ranks preserve ties and return only summary fields', async () => {
    const { request, reads } = route({ recordings: {
        ccc_ranked_scores: [
            { name: 'First', score: 85, completed: 2, answers: { secret: 'nothing to return' } },
            { name: 'private@example.test', score: 85, completed: 3 },
            { name: 'Third', score: 70, completed: 1 },
        ],
    } });
    const board = await (await request('course=ccc&view=ranks')).json();
    assert.deepEqual(board.rows.map(row => row.rank), [1, 1, 3]);
    assert.equal(board.rows[0].completed, 2);
    assert.equal(board.rows[0].answers, undefined);
    assert.equal(board.rows[1].name, 'Student');
    assert.deepEqual(reads, ['ccc_ranked_scores']);
});
