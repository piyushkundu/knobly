import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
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
const itTools = load('src/lib/it-tools-mocks.ts');
const web = load('src/lib/web-design-tests.ts');
const webBank = load('src/lib/web-design-bank.ts', {
    'server-only': {}, './web-design-tests': web,
    '@/data/web-design-concepts': load('src/data/web-design-concepts.ts'),
});
const bundled = load('src/lib/bundled-exams.ts', {'./web-design-tests':web,'./ccc-catalog':catalog,'./it-tools-mocks':itTools});
const mockBank = load('src/lib/it-tools-mock-bank.ts', {
    'server-only': {}, './it-tools-mocks': itTools,
    '@/data/it-tools-foundations-bank': load('src/data/it-tools-foundations-bank.ts'),
    '@/data/it-tools-office-bank': load('src/data/it-tools-office-bank.ts'),
    '@/data/it-tools-digital-bank': load('src/data/it-tools-digital-bank.ts'),
});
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

function setup({ preview = false, adminUnavailable = false } = {}) {
    const state = makeDatabase();
    const verifier = () => ({
        async verifyIdToken(token) {
            if (token === 'owner') return { uid: 'owner', name: 'Anu Sharma' };
            if (token === 'other') return { uid: 'other', name: 'Rohan Singh' };
            throw Object.assign(new Error('Unauthorized test token'), { code: 'auth/invalid-id-token' });
        },
    });
    const previewMode = { isCccLocalPreview: () => preview, getCccPreviewAuth: verifier };
    const server = load('src/lib/ccc-server.ts', {
        'server-only': {},
        'node:crypto': { createHash, randomUUID },
        'firebase-admin/firestore': {
            FieldPath: { documentId: () => '__docId__' },
            FieldValue: { serverTimestamp: () => Date.now() },
        },
        './firebase-admin': {
            getAdminDb: () => {
                if (preview) throw Error('Preview must not reach Firestore');
                return state.db;
            },
            getAdminAuth: () => {
                if (adminUnavailable) throw Error('Missing Admin credentials');
                return verifier();
            },
        },
        './ccc-local-preview': previewMode,
        './ccc-catalog': catalog,
        './ccc-bank': bank,
        './ccc-scoring': scoring,
        './bundled-exams': bundled,
        './it-tools-mock-bank': mockBank, './web-design-bank': webBank,
    });
    const dependencies = {
        'next/server': { NextResponse: Response },
        '@/lib/ccc-server': server,
        '@/lib/ccc-local-preview': previewMode,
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

test('all ten chapter papers provide 50 distinct bilingual questions with exactly one answer key per question', async () => {
    const state = setup();
    const ids = new Set();
    const prompts = new Set();
    assert.equal(catalog.CCC_CHAPTER_TESTS.length, 10);
    assert.equal(catalog.CCC_TOTAL_MARKS, 1000);
    assert.equal((await state.get(state.exam, 'test=ccc-r4-computer', null)).status, 401);
    assert.equal((await state.get(state.exam, 'test=missing')).status, 404);
    for (const test of catalog.CCC_CHAPTER_TESTS) {
        const response = await state.get(state.exam, `test=${test.id}`);
        assert.equal(response.status, 200);
        assert.match(response.headers.get('cache-control'), /no-store/);
        const { questions } = await response.json();
        const privateQuestions = bank.cccQuestions(test, true);
        assert.equal(questions.length, 50);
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
    assert.equal(ids.size, 500);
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
    assert.equal(result.skippedCount, 45);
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

test('five full CCC mocks have 100 questions and 90 minutes, with different questions from all ten topics', async () => {
    const state = setup();
    assert.equal(catalog.CCC_MOCK_TESTS.length, 5);
    assert.equal(bank.CCC_PRACTICE_POOL.length, 500, 'Mock copies do not crowd Daily 10');
    const usedAcrossMocks = new Set();
    for (const mock of catalog.CCC_MOCK_TESTS) {
        assert.equal(mock.duration_minutes, 90);
        assert.equal(mock.total_marks, 100);
        const response = await state.get(state.exam, `test=${mock.id}`);
        assert.equal(response.status, 200);
        const { questions } = await response.json();
        assert.equal(questions.length, 100);
        const sizes = new Map();
        for (const question of questions) {
            assert.ok(!usedAcrossMocks.has(question.id));
            usedAcrossMocks.add(question.id);
            sizes.set(question.chapter, (sizes.get(question.chapter) || 0) + 1);
        }
        assert.equal(sizes.size, 10);
        assert.ok([...sizes.values()].every(size => size === 10));
    }
    assert.equal(usedAcrossMocks.size, 500);
});

test('missing Firebase Admin is reported as a service problem and the signed-in local preview can finish a mock', async () => {
    const production = setup({ adminUnavailable: true });
    const test = catalog.CCC_MOCK_TESTS[0];
    assert.equal((await production.get(production.exam, `test=${test.id}`)).status, 503);
    const local = setup({ preview: true, adminUnavailable: true });
    assert.equal((await local.get(local.exam, `test=${test.id}`, 'forged')).status, 401);
    const paper = await (await local.get(local.exam, `test=${test.id}`)).json();
    assert.equal(paper.preview, true);
    const start = await local.post({ action: 'start', testId: test.id, order: paper.questions.map(question => question.id) });
    assert.equal(start.status, 200);
    const { id } = await start.json();
    const [question] = bank.cccQuestions(test, true);
    const payload = { action: 'answer', attemptId: id, questionId: question.id, optionId: question.exam_options.find(option => option.is_correct).id };
    assert.equal((await local.post(payload, 'other')).status, 404);
    assert.equal((await local.post(payload)).status, 200);
    const resume = await (await local.get(local.exam, 'resume=' + id)).json();
    assert.equal(resume.responses[question.id].option_id, payload.optionId);
    assert.equal(resume.attempt.question_count, 100);
    const submit = { action: 'submit', attemptId: id };
    const result = await (await local.post(submit)).json();
    assert.equal(result.total, 100);
    assert.equal(result.score, 1);
    assert.deepEqual(await (await local.post(submit)).json(), result);
    const review = await (await local.get(local.exam, 'review=' + id)).json();
    assert.equal(review.test.total_marks, 100);
    assert.equal(review.questions.find(row => row.id === question.id).exam_options.find(option => option.is_correct).id, payload.optionId);
    const board = await (await local.get(local.ranks)).json();
    assert.equal(board.preview, true);
    assert.equal(board.yourEntry.score, 1);
    assert.equal((await (await local.get(local.exam, 'history=local', 'other')).json()).attempts.length, 0);
    assert.equal(local.writes.length, 0);
});

test('a saved 20-question chapter attempt still uses its original questions, marks and time', async () => {
    const state = setup();
    const test = catalog.CCC_CHAPTER_TESTS[0];
    const questions = bank.cccQuestions(test, true).slice(0, 20);
    const id = 'A'.repeat(20);
    const started = Date.now() - 1000;
    const attempt = { user_id: 'owner', test_id: test.id, started_at: new Date(started).toISOString(), question_order: questions.map(row => row.id) };
    state.records.set('exam_attempts/' + id, { ...attempt, status: 'IN_PROGRESS' });
    state.records.set('ccc_ranked_attempts/' + id, { ...attempt, deadline: started + 18 * 60_000 });
    const result = await (await state.post({ action: 'submit', attemptId: id })).json();
    assert.equal(result.total, 20);
    const review = await (await state.get(state.exam, 'review=' + id)).json();
    assert.equal(review.test.total_marks, 20);
    assert.equal(review.test.duration_minutes, 18);
    assert.equal(review.questions.length, 20);
});

test('IT Tools mocks follow the M1-R5.1 blueprint with 500 distinct bilingual MCQs', async () => {
    const topicCounts = {
        'Computer Fundamentals': 5, 'Operating Systems': 5, 'LibreOffice Writer': 20, 'LibreOffice Calc': 20,
        'LibreOffice Impress': 20, 'Internet and Networking': 13, 'Digital Communication and e-Governance': 7,
        'Digital Financial Tools': 3, 'Cyber Safety': 4, 'Future Skills': 3,
    };
    const allIds = new Set(), allText = new Set(), state = setup();
    assert.equal(itTools.IT_TOOLS_MOCKS.length, 5);
    for (const mock of itTools.IT_TOOLS_MOCKS) {
        assert.equal(mock.duration_minutes, 120);
        assert.equal(mock.total_marks, 100);
        const privateQuestions = mockBank.itToolsMockQuestions(mock, true);
        assert.equal(privateQuestions.length, 100);
        const response = await state.get(state.exam, 'test=' + mock.id);
        assert.equal(response.status, 200);
        const { questions } = await response.json();
        assert.equal(questions.length, 100);
        assert.ok(questions.every(q => q.exam_options.every(o => !o.is_correct) && !q.explanation));
        const counts = {};
        const correctPositions = [0, 0, 0, 0];
        for (const q of privateQuestions) {
            allIds.add(q.id);
            allText.add(q.question_text.split(' | ')[0].trim().toLowerCase());
            assert.match(q.question_text, / \| .*\p{Script=Devanagari}/u);
            assert.equal(q.question_type, 'MCQ');
            assert.equal(q.marks, 1);
            assert.ok(q.explanation.trim());
            assert.equal(q.exam_options.length, 4);
            assert.equal(new Set(q.exam_options.map(o => o.option_text.trim().normalize())).size, 4);
            assert.equal(q.exam_options.filter(o => o.is_correct).length, 1);
            correctPositions[q.exam_options.findIndex(o => o.is_correct)]++;
            counts[q.chapter] = (counts[q.chapter] || 0) + 1;
        }
        assert.deepEqual(counts, topicCounts);
        assert.deepEqual(correctPositions, [25, 25, 25, 25]);
    }
    assert.equal(allIds.size, 500);
    assert.equal(allText.size, 500);
    assert.equal(mockBank.IT_TOOLS_MOCK_PRACTICE_POOL.length, 500);
});

test('M1 and M2 answers grade on the server and stay out of the CCC leaderboard', async () => {
    for (const preview of [false, true]) for (const mock of [itTools.IT_TOOLS_MOCKS[0], web.WEB_TESTS[0], web.WEB_TESTS[5]]) {
        const state = setup({ preview });
        const ranksBefore = await (await state.get(state.ranks)).json();
        const questions = web.getWebTest(mock.id) ? webBank.webQuestions(mock, true) : mockBank.itToolsMockQuestions(mock, true);
        const start = await state.post({ action: 'start', testId: mock.id, order: questions.map(q => q.id) });
        assert.equal(start.status, 200);
        const attempt = await start.json();
        const q = questions[0], optionId = q.exam_options.find(o => o.is_correct).id;
        if (preview) {
            assert.equal((await state.post({ action: 'answer', attemptId: attempt.id, questionId: q.id, optionId })).status, 200);
        } else {
            const ref = 'exam_responses/' + attempt.id + '_' + q.id;
            state.records.set(ref, { question_id: q.id, option_id: optionId });
            state.updatedAt.set(ref, Date.now());
        }
        const result = await state.post({ action: 'submit', attemptId: attempt.id });
        assert.equal(result.status, 200);
        const summary = await result.json();
        assert.equal(summary.score, 1);
        assert.equal(summary.total, mock.question_count);
        const review = await state.get(state.exam, 'review=' + attempt.id);
        assert.equal(review.status, 200);
        const savedReview = await review.json();
        assert.equal(savedReview.test.category, mock.category);
        assert.ok(savedReview.questions[0].exam_options.some(o => o.is_correct));
        assert.equal((await state.get(state.exam, 'review=' + attempt.id, 'other')).status, 404);
        assert.deepEqual(await (await state.get(state.ranks)).json(), ranksBefore);
        assert.ok(state.writes.every(path => !path.startsWith('ccc_ranked_scores/')));
    }
});

test('M2 papers are bilingual, stable, correctly weighted and hide solutions before review', () => {
    const seen = { chapter: new Set(), mock: new Set() };
    assert.equal(web.WEB_TESTS.length, 21);
    for (const test of web.WEB_TESTS) {
        assert.equal(bundled.getBundledExam(test.id), test);
        const rows = webBank.webQuestions(test, true);
        const publicRows = webBank.webQuestions(test);
        assert.equal(rows.length, test.kind === 'mock' ? 100 : 50);
        assert.equal(test.duration_minutes, rows.length * 1.2);
        if (test.kind === 'mock') {
            const n = web.WEB_CHAPTERS.map(([, chapter]) => rows.filter(q => q.chapter === chapter).length);
            assert.deepEqual([n[0]+n[1], n[2], n[3], n[4]+n[5], n[6]+n[7]], [25,20,15,20,20]);
        }
        for (const [i, q] of rows.entries()) {
            assert.ok(!seen[test.kind].has(q.question_text), q.question_text);
            seen[test.kind].add(q.question_text);
            assert.match(q.question_text, /[a-z].* \| .*[\u0900-\u097f]/i);
            assert.ok(q.explanation && !publicRows[i].explanation);
            assert.equal(new Set(q.exam_options.map(o => o.option_text)).size, 4);
            assert.equal(q.exam_options.filter(o => o.is_correct).length, 1);
            assert.deepEqual(publicRows[i].exam_options, q.exam_options.map(o => ({ ...o, is_correct: false })));
        }
    }
    assert.equal(seen.mock.size, 500);
    assert.equal(seen.chapter.size, 800);
    const practice = new Map(webBank.WEB_PRACTICE_POOL.map(item => [item.id, item]));
    assert.equal(practice.size, 800);
    const ids = new Set(webBank.WEB_PRACTICE_POOL.map(q => q.testId));
    bundled.includeWebMocks(ids);
    assert.equal(ids.size, 21);
    for (const paper of web.WEB_TESTS) {
        for (const q of webBank.webQuestions(paper, true)) {
            const original = practice.get(q.id);
            assert.equal(original.text, q.question_text);
            assert.equal(original.correctOptionId, q.exam_options.find(o => o.is_correct).id);
        }
    }
});
