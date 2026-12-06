import 'server-only';
import { getAdminDb } from '@/lib/firebase-admin';
import { getBundledExam } from '@/lib/bundled-exams';
import { getCccTest } from '@/lib/ccc-catalog';
import { questionPool } from '@/lib/learning-practice-server';
import type { PracticeQuestion, PracticeSession } from '@/lib/learning-practice';
import { cleanReviewText } from '@/lib/review-model';
import { practiceFollowUp, type PracticeMistake } from '@/lib/knobly-study';

export type CompletedAnswer = { question: PracticeQuestion; optionId: string; time: number };

function timestamp(value: unknown): number {
    if (typeof value === 'string') return Date.parse(value) || 0;
    if (value && typeof value === 'object' && 'toMillis' in value && typeof value.toMillis === 'function') return value.toMillis();
    return 0;
}

export function buildPracticeMistakes(answers: CompletedAnswer[]): PracticeMistake[] {
    const seen = new Set<string>();
    const mistakes: PracticeMistake[] = [];
    for (const { question, optionId } of [...answers].sort((a, b) => b.time - a.time)) {
        const prompt = cleanReviewText(question.text).trim().slice(0, 1600);
        const answer = question.options.findIndex(option => option.id === question.correctOptionId);
        const previous = question.options.findIndex(option => option.id === optionId);
        if (!prompt || previous < 0 || answer < 0 || seen.has(prompt)) continue;
        seen.add(prompt);
        if (answer === previous) continue;
        const options = question.options.map(option => cleanReviewText(option.text).trim().slice(0, 500));
        const item = {
            id: 'mistake-' + mistakes.length,
            topic: cleanReviewText(question.topic || question.testTitle).slice(0, 160),
            prompt,
            options,
            previous,
            answer,
            explanation: cleanReviewText(question.explanation).trim().slice(0, 1600) ||
                'The marked correct choice is “' + options[answer] + '”. Recheck what the question asks and compare it with your choice.',
        };
        mistakes.push({ ...item, followUp: practiceFollowUp(item) });
        if (mistakes.length === 5) break;
    }
    return mistakes;
}

export async function readPracticeMistakes(uid: string, now = Date.now()): Promise<PracticeMistake[]> {
    const db = getAdminDb();
    const history = db.collection('exam_attempts').where('user_id', '==', uid)
        .select('user_id', 'status', 'test_id', 'submitted_at', 'started_at');
    const [attemptRows, sessionRows, { pool }] = await Promise.all([
        history.get(),
        db.collection('practice_users').doc(uid).collection('sessions').orderBy('createdAt', 'desc').limit(12).get(),
        questionPool(),
    ]);

    const recent = attemptRows.docs.flatMap(doc => {
        const value = doc.data();
        if (value.user_id !== uid || !['SUBMITTED', 'AUTO_SUBMITTED', 'COMPLETED'].includes(value.status) ||
            typeof value.test_id !== 'string' || !/^[a-zA-Z0-9_-]{1,160}$/.test(value.test_id)) return [];
        return [{ id: doc.id, testId: value.test_id as string, time: timestamp(value.submitted_at) || timestamp(value.started_at) }];
    }).sort((a, b) => b.time - a.time).slice(0, 8);

    const ids = [...new Set(recent.map(attempt => attempt.testId))];
    const testRows = ids.length ? await db.getAll(...ids.map(id => db.collection('exam_tests').doc(id))) : [];
    const allowedTests = new Set(testRows.filter(row => {
        const test = row.data();
        if (!test) return Boolean(getCccTest(row.id) || getBundledExam(row.id));
        if (String(test.mode).toUpperCase() !== 'LIVE') return true;
        const end = timestamp(test.live_end);
        return end > 0 && now >= end;
    }).map(row => row.id));
    const eligible = new Map(recent.filter(attempt => allowedTests.has(attempt.testId)).map(attempt => [attempt.id, attempt]));
    const questionByTest = new Map(pool.map(question => [question.testId + ':' + question.id, question]));
    const answers: CompletedAnswer[] = [];

    if (eligible.size) {
        const responseRows = await db.collection('exam_responses').where('attempt_id', 'in', [...eligible.keys()])
            .select('attempt_id', 'question_id', 'option_id').get();
        for (const doc of responseRows.docs) {
            const response = doc.data();
            const attempt = eligible.get(response.attempt_id);
            if (!attempt || typeof response.option_id !== 'string') continue;
            const question = questionByTest.get(attempt.testId + ':' + response.question_id);
            if (question) answers.push({ question, optionId: response.option_id, time: attempt.time });
        }
    }
    for (const doc of sessionRows.docs) {
        const session = doc.data() as PracticeSession;
        if (session.status !== 'completed' || !Array.isArray(session.questions) || !session.answers) continue;
        const time = timestamp(session.completedAt) || timestamp(session.createdAt);
        for (const question of session.questions) {
            if (!question || typeof question.text !== 'string' || !Array.isArray(question.options)) continue;
            const optionId = session.answers[question.id];
            if (typeof optionId === 'string') answers.push({ question, optionId, time });
        }
    }
    return buildPracticeMistakes(answers);
}
