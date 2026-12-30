import 'server-only';
import { getBundledExam, includeWebMocks } from './bundled-exams';
import { getCccTest } from './ccc-catalog';
import { cccPreviewHistory, cccReview } from './ccc-server';
import { learningCourse } from './learning-courses';
import type { PracticeQuestion, QuestionProgressMap } from './learning-practice';

type Value = { stringValue?: string; booleanValue?: boolean; integerValue?: string; timestampValue?: string };
type FirestoreRow = { id: string; fields: Record<string, Value> };
type QueryRow = { document?: { name: string; fields?: Record<string, Value> } };

const batches = (ids: string[]) => Array.from({ length: Math.ceil(ids.length / 30) }, (_, i) => ids.slice(i * 30, i * 30 + 30));
const value = (row: FirestoreRow, field: string) => row.fields[field]?.stringValue || row.fields[field]?.timestampValue || '';
const isCorrect = (row: FirestoreRow) => {
    const flag = row.fields.is_correct;
    return flag?.booleanValue === true || flag?.integerValue === '1' ||
        ['true', '1'].includes(flag?.stringValue?.toLowerCase() || '');
};

async function readRows(token: string, collection: string, field: string, input: string | boolean | string[]) {
    const project = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
    if (!project || !/^[a-z0-9-]+$/.test(project)) throw Error('The local Firebase project is not configured.');
    const url = `https://firestore.googleapis.com/v1/projects/${project}/databases/(default)/documents:runQuery`;
    const fieldFilter = {
        field: { fieldPath: field },
        op: Array.isArray(input) ? 'IN' : 'EQUAL',
        value: Array.isArray(input) ? { arrayValue: { values: input.map(stringValue => ({ stringValue })) } }
            : typeof input === 'boolean' ? { booleanValue: input } : { stringValue: input },
    };
    // This endpoint only runs queries. Access is evaluated by the user's Firestore rules.
    const response = await fetch(url, {
        method: 'POST', cache: 'no-store', signal: AbortSignal.timeout(12_000),
        headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: JSON.stringify({ structuredQuery: { from: [{ collectionId: collection }], where: { fieldFilter } } }),
    });
    if (!response.ok) throw Error('Could not read active questions or exam history.');
    const result = await response.json() as QueryRow[];
    return result.flatMap(({ document }): FirestoreRow[] => document
        ? [{ id: document.name.split('/').at(-1) || '', fields: document.fields || {} }] : []);
}

async function readGroups(token: string, collection: string, field: string, ids: string[]) {
    const all = await Promise.all(batches(ids).map(group => readRows(token, collection, field, group)));
    return all.flat();
}

export async function readPreviewQuestions(token: string): Promise<PracticeQuestion[]> {
    const tests = (await readRows(token, 'exam_tests', 'is_active', true))
        .filter(test => !getBundledExam(test.id) && learningCourse(value(test, 'category')) !== 'ccc');
    const byTest = new Map(tests.map(test => [test.id, test]));
    const questions = (await readGroups(token, 'exam_questions', 'test_id', [...byTest.keys()])).filter(row =>
        ['MCQ', 'TF'].includes(value(row, 'question_type').toUpperCase()) && value(row, 'question_text').trim());
    const options = await readGroups(token, 'exam_options', 'question_id', questions.map(row => row.id));
    const byQuestion = new Map<string, FirestoreRow[]>();
    for (const option of options) {
        const id = value(option, 'question_id');
        const choices = byQuestion.get(id) ?? [];
        choices.push(option);
        byQuestion.set(id, choices);
    }
    return questions.flatMap(row => {
        const test = byTest.get(value(row, 'test_id'));
        const choices = byQuestion.get(row.id) ?? [];
        const correct = choices.filter(isCorrect);
        if (!test || choices.length < 2 || correct.length !== 1 || choices.some(option => !value(option, 'option_text').trim())) return [];
        const testTitle = value(test, 'title');
        return [{
            id: row.id, testId: test.id, testTitle, text: value(row, 'question_text'),
            category: value(test, 'category') || 'General', topic: value(row, 'chapter') || testTitle,
            explanation: value(row, 'explanation'), correctOptionId: correct[0].id,
            options: choices.map(choice => ({ id: choice.id, text: value(choice, 'option_text') })),
        }];
    });
}

export function recordPreviewAnswer(progress: QuestionProgressMap, question: PracticeQuestion, option: string, stamp: string) {
    if (!question.options.some(choice => choice.id === option)) return;
    const right = option === question.correctOptionId;
    const previous = progress[question.id] || { seen: 0, correct: 0, wrong: 0, lastSeen: '' };
    progress[question.id] = {
        ...previous, seen: previous.seen + 1, correct: previous.correct + Number(right), wrong: previous.wrong + Number(!right),
        lastSeen: stamp > previous.lastSeen ? stamp : previous.lastSeen,
        ...(right ? {} : { lastWrong: previous.lastWrong && previous.lastWrong > stamp ? previous.lastWrong : stamp }),
    };
}

export async function readPreviewMistakes(token: string, uid: string, pool: PracticeQuestion[], progress: QuestionProgressMap, analysed: Set<string>) {
    const byQuestion = new Map(pool.map(question => [question.id, question]));
    const attempts = (await readRows(token, 'exam_attempts', 'user_id', uid)).filter(row =>
        ['SUBMITTED', 'AUTO_SUBMITTED'].includes(value(row, 'status')) && !analysed.has(row.id));
    const testIds = new Set(pool.map(question => question.testId));
    includeWebMocks(testIds);
    const eligible = attempts.filter(row => {
        const id = value(row, 'test_id');
        return testIds.has(id) || (getCccTest(id) && pool.some(question => question.category === 'CCC'));
    }).sort((a, b) => value(b, 'submitted_at').localeCompare(value(a, 'submitted_at'))).slice(0, 60);
    for (const batch of batches(eligible.map(row => row.id))) {
        const rows = await readRows(token, 'exam_responses', 'attempt_id', batch);
        const stamps = new Map(eligible.map(row => [row.id, value(row, 'submitted_at')]));
        for (const id of batch) {
            if (analysed.has(id)) continue;
            const seen = new Set<string>();
            for (const row of rows) {
                const question = byQuestion.get(value(row, 'question_id'));
                if (value(row, 'attempt_id') !== id || !question || seen.has(question.id)) continue;
                recordPreviewAnswer(progress, question, value(row, 'option_id'), stamps.get(id) || '');
                seen.add(question.id);
            }
            analysed.add(id);
        }
    }
}

export async function addLocalExamMistakes(uid: string, pool: PracticeQuestion[], progress: QuestionProgressMap, analysed: Set<string>) {
    const byQuestion = new Map(pool.map(question => [question.id, question]));
    const testIds = new Set(pool.map(question => question.testId));
    includeWebMocks(testIds);
    const hasCcc = pool.some(question => question.category === 'CCC');
    const attempts = cccPreviewHistory(uid).filter(row => ['SUBMITTED', 'AUTO_SUBMITTED'].includes(row.status));
    for (const attempt of attempts) {
        if (analysed.has(attempt.id) || (!testIds.has(attempt.test_id) && !(hasCcc && getCccTest(attempt.test_id)))) continue;
        const review = await cccReview(uid, attempt.id, true);
        if (analysed.has(attempt.id)) continue;
        for (const [id, response] of Object.entries(review.responses)) {
            const question = byQuestion.get(id);
            if (question && response.option_id) recordPreviewAnswer(progress, question, response.option_id, attempt.submitted_at || '');
        }
        analysed.add(attempt.id);
    }
}
