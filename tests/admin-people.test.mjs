import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

const source = readFileSync(new URL('../src/app/superadmin/useSuperAdmin.ts', import.meta.url), 'utf8');
const hookCode = ts.transpileModule(source, { compilerOptions: {
    module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022,
}}).outputText;

function testHook(getDocs) {
    const exports = {};
    const deps = {
        react: {
            useState: initial => [initial, () => {}],
            useCallback: callback => callback,
            useEffect: () => {},
            useRef: initial => ({ current: initial }),
        },
        '@/lib/firebase': { auth: {}, db: {} },
        '@/lib/admin-fetch': {},
        'firebase/auth': {},
        'firebase/firestore': {
            collection: (_, name) => name,
            query: (name, ...constraints) => ({ name, constraints }),
            where: (...args) => ({ kind: 'where', args }),
            orderBy: (...args) => ({ kind: 'orderBy', args }),
            limit: max => ({ kind: 'limit', max }),
            getDocs,
        },
    };
    vm.runInNewContext(hookCode, {
        exports,
        require(name) {
            assert.ok(name in deps, `Unexpected import: ${name}`);
            return deps[name];
        },
    });
    return exports.useSuperAdmin();
}

function row(id, values) {
    return { id, get: key => values[key], data: () => values };
}

test('attempt review loads options past the first ten questions in saved display order', async () => {
    const questions = Array.from({ length: 12 }, (_, index) => `question-${index + 1}`);
    const requestedOptions = [];
    const hook = testHook(async ({ name, constraints }) => {
        if (name === 'exam_responses') {
            return { docs: questions.map(id => row(id, {
                question_id: id,
                option_id: `answer-${id}`,
                short_answer: id === 'question-12' ? 'student response' : undefined,
            })) };
        }
        if (name === 'exam_questions') {
            return { docs: questions.map(id => row(id, { question_text: id })) };
        }
        assert.equal(name, 'exam_options');
        const ids = constraints[0].args[2];
        requestedOptions.push(ids.length);
        return { docs: Array.from(ids, id => row(`answer-${id}`, {
            question_id: id, option_text: `Option for ${id}`, is_correct: true,
        })) };
    });
    const order = [...questions].reverse();
    const detail = await hook.viewAttemptDetail({ id: 'attempt', test_id: 'mock-exam', question_order: order });
    assert.deepEqual(requestedOptions, [10, 2]);
    assert.deepEqual(Array.from(detail.questions, question => question.text), order);
    assert.equal(detail.questions[0].shortAnswer, 'student response');
    assert.equal(detail.questions[0].userSelected, 'answer-question-12');
    assert.equal(detail.questions[0].options[0].id, 'answer-question-12');
    assert.ok(detail.questions.every(question => question.options.length === 1));
});

test('recent attempts query caps both primary and fallback reads at 50', async () => {
    const reads = [];
    const hook = testHook(async ({ name, constraints }) => {
        assert.equal(name, 'exam_attempts');
        assert.equal(constraints.find(item => item.kind === 'limit')?.max, 50);
        const sortKey = constraints.find(item => item.kind === 'orderBy')?.args[0];
        reads.push(sortKey);
        if (sortKey === 'started_at') throw new Error('Index unavailable');
        return { docs: [] };
    });
    await hook.loadResults();
    assert.deepEqual(reads, ['started_at', 'created_at']);
});
