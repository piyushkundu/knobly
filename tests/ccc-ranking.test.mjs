import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

function load(file, dependencies = {}) {
    const source = readFileSync(new URL('../' + file, import.meta.url), 'utf8');
    const { outputText } = ts.transpileModule(source, {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    });
    const exports = {};
    vm.runInThisContext(`(function (exports, require) { ${outputText}\n})`)(exports, name => {
        assert.ok(name in dependencies, `Unexpected dependency: ${name}`);
        return dependencies[name];
    });
    return exports;
}

const catalog = load('src/lib/ccc-catalog.ts');
const bank = load('src/lib/ccc-bank.ts', {
    'server-only': {},
    '@/data/ccc-basics-bank': load('src/data/ccc-basics-bank.ts'),
    '@/data/ccc-office-bank': load('src/data/ccc-office-bank.ts'),
    '@/data/ccc-future-bank': load('src/data/ccc-future-bank.ts'),
    './ccc-catalog': catalog,
});
const scoring = load('src/lib/ccc-scoring.ts', { './ccc-catalog': catalog });
const rankId = uid => createHash('sha256').update(uid).digest('hex');

function makeDatabase() {
    const records = new Map();
    const updatedAt = new Map();
    const writes = [];
    let sequence = 0;
    let pending = Promise.resolve();

    function snapshot(ref) {
        const data = structuredClone(records.get(ref.path));
        return {
            id: ref.id,
            exists: data !== undefined,
            updateTime: data && { toMillis: () => updatedAt.get(ref.path) ?? 0 },
            data: () => data,
            get: field => data?.[field],
        };
    }

    function commit(operations) {
        for (const { mode, ref } of operations) {
            if (mode === 'create') assert.ok(!records.has(ref.path));
            if (mode === 'update') assert.ok(records.has(ref.path));
        }
        for (const { mode, ref, data } of operations) {
            assert.match(ref.path, /^(ccc_ranked_attempts|ccc_ranked_scores|exam_attempts)\//);
            const value = mode === 'update' ? { ...records.get(ref.path), ...data } : data;
            records.set(ref.path, structuredClone(value));
            writes.push(ref.path);
        }
    }

    function reference(path, id) {
        const ref = { path: `${path}/${id}`, id, get: async () => snapshot(ref) };
        return ref;
    }

    function query(path, filters = [], order = [], cursor, max = Infinity) {
        function value(row, field) {
            return field === '__docId__' ? row.id : row.get(field);
        }

        function compare(values, otherValues) {
            for (let i = 0; i < order.length; i++) {
                const difference = values[i] > otherValues[i] ? 1 : values[i] < otherValues[i] ? -1 : 0;
                if (difference) return order[i][1] === 'desc' ? -difference : difference;
            }
            return 0;
        }

        const key = row => order.map(([field]) => value(row, field));

        function rows() {
            return [...records.keys()]
                .filter(recordPath => recordPath.startsWith(path + '/'))
                .map(recordPath => snapshot(reference(path, recordPath.slice(path.length + 1))))
                .filter(row => filters.every(([field, operator, expectation]) => {
                    assert.equal(operator, '>');
                    return value(row, field) > expectation;
                }))
                .sort((left, right) => compare(key(left), key(right)))
                .filter(row => !cursor || compare(key(row), cursor) > 0)
                .slice(0, max);
        }

        return {
            doc: (id = String(++sequence).padStart(20, '0')) => reference(path, id),
            where: (field, op, expected) => query(path, [...filters, [field, op, expected]], order, cursor, max),
            orderBy: (field, direction) => query(path, filters, [...order, [field, direction]], cursor, max),
            startAfter: (...values) => query(path, filters, order, values, max),
            limit: size => query(path, filters, order, cursor, size),
            async get() {
                const docs = rows();
                return { docs, size: docs.length };
            },
            count: () => ({ get: async () => ({ data: () => ({ count: rows().length }) }) }),
        };
    }

    const db = {
        collection: query,
        batch() {
            const operations = [];
            return {
                create: (ref, data) => operations.push({ mode: 'create', ref, data }),
                commit: async () => commit(operations),
            };
        },
        runTransaction(work) {
            const transaction = pending.then(async () => {
                const operations = [];
                const result = await work({
                    get: async ref => snapshot(ref),
                    getAll: async (...refs) => refs.map(snapshot),
                    set: (ref, data) => operations.push({ mode: 'set', ref, data }),
                    update: (ref, data) => operations.push({ mode: 'update', ref, data }),
                });
                commit(operations);
                return result;
            });
            pending = transaction.catch(() => {});
            return transaction;
        },
    };
    return { db, records, updatedAt, writes };
}

function setup() {
    const state = makeDatabase();
    const server = load('src/lib/ccc-server.ts', {
        'server-only': {},
        'node:crypto': { createHash },
        'firebase-admin/firestore': {
            FieldPath: { documentId: () => '__docId__' },
            FieldValue: { serverTimestamp: () => Date.now() },
        },
        './firebase-admin': {
            getAdminDb: () => state.db,
            getAdminAuth: () => ({
                async verifyIdToken(token) {
                    if (token === 'owner') return { uid: 'owner', name: 'Anu Sharma' };
                    if (token === 'other') return { uid: 'other', name: 'Rohan Singh' };
                    throw new Error('Unauthorized test token');
                },
            }),
        },
        './ccc-catalog': catalog,
        './ccc-bank': bank,
        './ccc-scoring': scoring,
    });
    const dependencies = {
        'next/server': { NextResponse: Response },
        '@/lib/ccc-server': server,
    };
    const exam = load('src/app/api/ccc/exam/route.ts', dependencies);
    const ranks = load('src/app/api/ccc/leaderboard/route.ts', dependencies);
    const get = (route, query = '', token = 'owner') => route.GET(new Request('http://localhost/api/ccc?' + query, {
        headers: token ? { authorization: 'Bearer ' + token } : {},
    }));
    const post = (payload, token = 'owner') => exam.POST(new Request('http://localhost/api/ccc/exam', {
        method: 'POST',
        headers: token ? { authorization: 'Bearer ' + token } : {},
        body: JSON.stringify(payload),
    }));
    return { ...state, exam, ranks, get, post };
}

test('all ten CCC test papers are distinct and bilingual, with exactly one answer key per question in the private bank', async () => {
    const state = setup();
    const ids = new Set();
    const prompts = new Set();
    assert.equal(catalog.CCC_TESTS.length, 10);
    assert.equal(catalog.CCC_TOTAL_MARKS, 200);
    assert.equal((await state.get(state.exam, 'test=ccc-r4-computer', null)).status, 401);
    assert.equal((await state.get(state.exam, 'test=missing')).status, 404);
    for (const test of catalog.CCC_TESTS) {
        const response = await state.get(state.exam, `test=${test.id}`);
        assert.equal(response.status, 200);
        assert.match(response.headers.get('cache-control'), /no-store/);
        const { questions } = await response.json();
        const privateQuestions = bank.cccQuestions(test, true);
        assert.equal(questions.length, 20);
        assert.equal(questions.length, test.question_count);
        assert.equal(questions.reduce((sum, question) => sum + question.marks, 0), test.total_marks);
        questions.forEach((question, index) => {
            assert.match(question.question_text, /[a-z].+\|.+[\u0900-\u097f]/i);
            assert.ok(!ids.has(question.id));
            assert.ok(!prompts.has(question.question_text));
            ids.add(question.id);
            prompts.add(question.question_text);
            assert.equal(question.explanation, undefined);
            assert.equal(new Set(question.exam_options.map(option => option.option_text)).size, 4);
            assert.ok(question.exam_options.every(option => !option.is_correct));
            assert.equal(privateQuestions[index].exam_options.filter(option => option.is_correct).length, 1);
            assert.ok(privateQuestions[index].explanation);
        });
    }
    assert.equal(ids.size, 200);
    assert.equal(state.writes.length, 0);
});

test('CCC awards only the best score per test, grades saved responses once and restricts review to the owner', async () => {
    const state = setup();
    const tests = catalog.CCC_TESTS.slice(0, 2);
    const privatePaper = test => bank.cccQuestions(test, true);
    const answer = question => question.exam_options.find(option => option.is_correct).id;
    const submit = (attemptId, token) => state.post({ action: 'submit', attemptId, score: 999 }, token);
    const start = async test => {
        const order = privatePaper(test).map(question => question.id).reverse();
        const response = await state.post({ action: 'start', testId: test.id, order });
        assert.equal(response.status, 200);
        return response.json();
    };
    const answerPath = (id, question) => `exam_responses/${id}_${question.id}`;

    const [firstTest, secondTest] = tests;
    assert.equal((await state.post({ action: 'start', testId: firstTest.id, order: [] })).status, 400);
    assert.equal(state.writes.length, 0);
    const { id, deadline } = await start(firstTest);
    const firstQuestions = privatePaper(firstTest);
    for (const question of firstQuestions.slice(0, 4)) {
        state.records.set(answerPath(id, question), { option_id: answer(question) });
    }
    state.records.set(answerPath(id, firstQuestions[4]), {
        option_id: firstQuestions[4].exam_options.find(option => !option.is_correct).id,
    });
    state.records.set(answerPath(id, firstQuestions[5]), { option_id: 'unknown-option' });
    const late = answerPath(id, firstQuestions[6]);
    state.records.set(late, { option_id: answer(firstQuestions[6]) });
    state.updatedAt.set(late, deadline + 35_000);

    assert.equal((await state.get(state.exam, 'review=' + id)).status, 404);
    assert.equal((await submit(id, 'other')).status, 404);
    const before = state.writes.length;
    const completed = await Promise.all([submit(id), submit(id)]);
    assert.deepEqual(completed.map(response => response.status), [200, 200]);
    const [result, retry] = await Promise.all(completed.map(response => response.json()));
    assert.equal(result.score, 4);
    assert.equal(result.wrongCount, 1);
    assert.equal(result.skippedCount, 15);
    assert.deepEqual(retry, result);
    assert.equal(state.writes.length - before, 3, 'A concurrent retry cannot add any further writes');

    assert.equal((await state.get(state.exam, 'review=' + id, 'other')).status, 404);
    const review = await (await state.get(state.exam, 'review=' + id)).json();
    assert.equal(review.questions[0].exam_options.find(option => option.is_correct).id, answer(firstQuestions[0]));
    assert.equal(Object.keys(review.responses).length, 5);
    const rankPath = 'ccc_ranked_scores/' + rankId('owner');
    assert.equal(state.records.get(rankPath).score, 4);
    assert.equal(state.records.get(rankPath).completed, 1);

    const lower = await start(firstTest);
    assert.equal((await submit(lower.id)).status, 200);
    assert.equal(state.records.get(rankPath).score, 4, 'A lower retake does not erase the prior best');
    assert.equal(state.records.get(rankPath).completed, 1, 'A retake does not increase the number of tests completed');

    const improved = await start(firstTest);
    for (const question of firstQuestions.slice(0, 7)) {
        state.records.set(answerPath(improved.id, question), { option_id: answer(question) });
    }
    assert.equal((await submit(improved.id)).status, 200);
    assert.equal(state.records.get(rankPath).score, 7, 'A higher retake replaces the prior best');

    const second = await start(secondTest);
    const secondQuestion = privatePaper(secondTest)[0];
    state.records.set(answerPath(second.id, secondQuestion), { option_id: answer(secondQuestion) });
    assert.equal((await submit(second.id)).status, 200);
    assert.equal(state.records.get(rankPath).score, 8);
    assert.equal(state.records.get(rankPath).completed, 2);
    assert.equal(state.records.get('exam_attempts/' + id).xp_earned, 0);
});

test('CCC leaderboard returns all ranked learners across pages with shared ranks for ties', async () => {
    const state = setup();
    assert.equal((await state.get(state.ranks, '', null)).status, 401);
    assert.equal((await state.get(state.ranks, 'cursor=invalid')).status, 400);
    const empty = await (await state.get(state.ranks)).json();
    assert.deepEqual(empty, { entries: [], nextCursor: null, yourEntry: null });

    const entries = [
        ...Array.from({ length: 18 }, (_, i) => [`leader-${i}`, 180 - i]),
        ...Array.from({ length: 6 }, (_, i) => [`tied-${i}`, 100]),
        ['owner', 90],
        ['last', 60],
    ];
    for (const [uid, score] of entries) {
        state.records.set('ccc_ranked_scores/' + rankId(uid), { score, completed: 10, name: uid });
    }
    state.records.set('profiles/unrelated', { full_name: 'Non-CCC Student' });
    const first = await (await state.get(state.ranks)).json();
    assert.equal(first.entries.length, 20);
    assert.equal(first.entries.at(-1).rank, 19);
    assert.equal(first.yourEntry.rank, 25);
    assert.equal(first.yourEntry.isYou, true);
    assert.equal(first.entries.some(row => row.isYou), false);
    const next = await (await state.get(state.ranks, `cursor=${encodeURIComponent(first.nextCursor)}`)).json();
    assert.equal(next.nextCursor, null);
    assert.deepEqual(next.entries.map(row => row.rank), [19, 19, 19, 19, 25, 26]);
    assert.equal(next.entries.find(row => row.isYou).name, 'owner');
    const allNames = [...first.entries, ...next.entries].map(row => row.name);
    assert.equal(new Set(allNames).size, 26);
    assert.ok(!allNames.includes('Non-CCC Student'));
    assert.equal(state.writes.length, 0);
});
