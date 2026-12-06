import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

function load(path, dependencies = {}) {
    const source = readFileSync(new URL('../' + path, import.meta.url), 'utf8');
    const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
    const exports = {};
    vm.runInNewContext(compiled.outputText, { exports, Error, Response, process: { env: {} }, require(name) {
        if (!Object.hasOwn(dependencies, name)) throw Error('Unexpected import: ' + name);
        return dependencies[name];
    } });
    return exports;
}

const study = load('src/lib/knobly-study.ts');
const model = load('src/lib/review-model.ts');

test('guided lessons and quick quizzes produce valid questions; CCC plans allocate the full duration', () => {
    const lesson = study.getStudyLesson('/python/lists');
    assert.match(lesson.example, /append/);
    assert.equal(lesson.questions.length, 3);
    const round = study.getQuickQuestions('lists', true);
    assert.equal(round.length, 5);
    assert.equal(new Set(round.map(item => item.id)).size, 5);
    for (const item of round) assert.ok(item.options[item.answer] && item.explanation);
    const selection = study.interpretStudyRequest('I have 15 minutes to prepare for CCC');
    const plan = study.createExamPlan(selection.course, 'python', selection.minutes);
    assert.equal(plan.topic, 'ccc');
    assert.equal(plan.steps.reduce((sum, step) => sum + step.minutes, 0), 15);
    assert.equal(plan.testPath, '/dashboard?course=ccc#tests');
});

test('the release catalog opens HTML notes and distinguishes upcoming IoT Soft Skills notes', () => {
    const catalog = load('src/lib/knobly-pages.ts');
    const { resolveKnoblyResource } = load('src/lib/knobly-resources.ts', { '@/lib/knobly-pages': catalog });
    assert.equal(resolveKnoblyResource('Open HTML notes').openPath, '/html/notes');
    assert.equal(resolveKnoblyResource('Are IoT Soft Skills notes available?').resources[0].status, 'Coming soon');
    assert.equal(resolveKnoblyResource('IoT notes kholo').openPath, '/iot/notes');
    assert.equal(catalog.isKnoblyPage('/superadmin'), false);
});

test('chat resolves a site command through the verified catalog without calling the provider', async () => {
    const catalog = load('src/lib/knobly-pages.ts');
    const resolver = load('src/lib/knobly-resources.ts', { '@/lib/knobly-pages': catalog });
    const route = load('src/app/api/ai/chat/route.ts', {
        'next/server': { NextResponse: { json: Response.json } },
        '@/lib/ai-request': {
            readAIRequest: async () => ({ messages: [{ role: 'user', content: 'Open HTML notes' }] }),
            aiChatMessages: body => body.messages,
            createAIClient: () => assert.fail('Public catalog lookup should not use an external service'),
            aiErrorResponse: error => { throw error; },
        },
        '@/lib/knobly-pages': catalog,
        '@/lib/knobly-resources': resolver,
    });
    const result = await route.POST(new Request('http://localhost/api/ai/chat'));
    assert.equal((await result.json()).openPath, '/html/notes');
});

test('practice reads only the signed-in student’s completed history and skips live or unrelated questions', async () => {
    const rows = (items) => ({ docs: items });
    const row = (id, value) => ({ id, data: () => value });
    const attempt = (id, test_id, status = 'SUBMITTED', user_id = 'student') =>
        row(id, { user_id, status, test_id, submitted_at: '2026-01-06T00:00:00Z' });
    const question = (id, testId, text) => ({
        id, testId, text, topic: 'Computer basics', options: [
            { id: 'a', text: 'Printer' }, { id: 'b', text: 'Scanner' },
        ], correctOptionId: 'a', explanation: 'A printer presents the output on paper.',
    });
    const ownQuestion = question('q1', 'test', 'Which is an output device?');
    const reading = {
        exam_attempts: [attempt('own', 'test'), attempt('foreign', 'test', 'SUBMITTED', 'another'),
            attempt('running', 'test', 'IN_PROGRESS'), attempt('live-attempt', 'live')],
        exam_responses: [row('response', { attempt_id: 'own', question_id: 'q1', option_id: 'b' }),
            row('foreign', { attempt_id: 'foreign', question_id: 'other-question', option_id: 'b' }),
            row('mismatch', { attempt_id: 'own', question_id: 'other-question', option_id: 'b' }),
            row('live-response', { attempt_id: 'live-attempt', question_id: 'q-live', option_id: 'b' })],
        sessions: [row('active', { questions: [ownQuestion], answers: { q1: 'a' }, status: 'in_progress' })],
    };
    const queries = [];
    function collection(name) {
        return {
            doc(id) {
                if (name === 'practice_users') assert.equal(id, 'student');
                return { id, collection };
            },
            where(...args) { queries.push([name, ...args]); return this; },
            select() { return this; }, orderBy() { return this; }, limit() { return this; },
            async get() { return rows(reading[name] ?? []); },
        };
    }
    const db = {
        collection,
        async getAll(...refs) {
            return refs.map(({ id }) => row(id, id === 'live'
                ? { mode: 'LIVE', live_end: '2026-01-09T00:00:00Z' } : { mode: 'PRACTICE' }));
        },
    };
    const { readPracticeMistakes } = load('src/lib/knobly-mistakes.ts', {
        'server-only': {},
        '@/lib/firebase-admin': { getAdminDb: () => db },
        '@/lib/bundled-exams': { getBundledExam: () => undefined },
        '@/lib/ccc-catalog': { getCccTest: () => undefined },
        '@/lib/learning-practice-server': {
            questionPool: async () => ({ pool: [ownQuestion, question('other-question', 'other', 'Unrelated'), question('q-live', 'live', 'Sealed live question')] }),
        },
        '@/lib/review-model': model,
        '@/lib/knobly-study': study,
    });
    const result = await readPracticeMistakes('student', Date.parse('2026-01-07'));
    assert.equal(JSON.stringify(queries), JSON.stringify([
        ['exam_attempts', 'user_id', '==', 'student'], ['exam_responses', 'attempt_id', 'in', ['own']],
    ]));
    assert.equal(result.length, 1);
    assert.equal(result[0].prompt, ownQuestion.text);
    assert.equal(result[0].previous, 1);
    assert.notEqual(result[0].followUp.prompt, ownQuestion.text);
});

test('mistake practice authenticates before reading and ignores a query-supplied identity', async () => {
    let calls = 0;
    const route = load('src/app/api/ai/mistakes/route.ts', {
        'next/server': { NextResponse: { json: Response.json } },
        '@/lib/user-api-auth': { authenticateUser: async req => req.headers.has('authorization')
            ? { uid: 'signed-in-student' } : { response: Response.json({}, { status: 401 }) } },
        '@/lib/knobly-mistakes': { async readPracticeMistakes(uid) {
            assert.equal(uid, 'signed-in-student'); calls++; return [];
        } },
    });
    const url = 'http://localhost/api/ai/mistakes?uid=another-student';
    assert.equal((await route.GET(new Request(url))).status, 401);
    assert.equal(calls, 0);
    const result = await route.GET(new Request(url, { headers: { Authorization: 'Bearer sample' } }));
    assert.equal(result.status, 200);
    assert.equal(result.headers.get('cache-control'), 'private, no-store');
    assert.equal(calls, 1);
});
