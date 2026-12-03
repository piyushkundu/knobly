import 'server-only';
import { createHash } from 'node:crypto';
import { FieldPath, FieldValue } from 'firebase-admin/firestore';
import { getAdminAuth, getAdminDb } from './firebase-admin';
import { CCC_TOTAL_MARKS, getCccTest } from './ccc-catalog';
import { cccQuestions } from './ccc-bank';
import { cccBestScores, scoreCccAttempt, type CccResponses } from './ccc-scoring';
import type { ExamOutcome } from './exam-transition';

const scoresCollection = 'ccc_ranked_scores';
const attemptsCollection = 'ccc_ranked_attempts';
const rankDocId = (uid: string) => createHash('sha256').update(uid).digest('hex');
const submitGraceMs = 30_000;
const pageSize = 20;

type CccAttempt = {
    user_id: string;
    test_id: string;
    started_at: string;
    deadline: number;
    question_order: string[];
    submitted_at?: string;
    result?: ExamOutcome;
    responses?: CccResponses;
};

export class CccRequestError extends Error {
    constructor(message: string, readonly status: number) {
        super(message);
    }
}

export async function cccIdentity(request: Request) {
    const token = request.headers.get('authorization')?.match(/^Bearer (.+)$/)?.[1];
    if (!token) return null;
    try {
        return await getAdminAuth().verifyIdToken(token);
    } catch {
        return null;
    }
}

function readAttemptId(id: unknown): string {
    if (typeof id !== 'string' || !/^[a-zA-Z0-9]{20}$/.test(id)) {
        throw new CccRequestError('Attempt not found.', 404);
    }
    return id;
}

function testFor(id: unknown) {
    const test = typeof id === 'string' ? getCccTest(id) : undefined;
    if (!test) throw new CccRequestError('CCC test not found.', 404);
    return test;
}

export function cccPaper(id: string) {
    const test = testFor(id);
    return { questions: cccQuestions(test) };
}

export async function startCccAttempt(uid: string, testId: unknown, order: unknown) {
    const test = testFor(testId);
    const questions = cccQuestions(test);
    const ids = new Set(questions.map(question => question.id));
    if (!Array.isArray(order) || order.length !== ids.size || new Set(order).size !== ids.size ||
        !order.every(id => typeof id === 'string' && ids.has(id))) {
        throw new CccRequestError('Refresh the test to load its questions.', 400);
    }
    const db = getAdminDb();
    const attempt = db.collection('exam_attempts').doc();
    const started = Date.now();
    const started_at = new Date(started).toISOString();
    const deadline = started + test.duration_minutes * 60_000;
    const data = { user_id: uid, test_id: test.id, started_at, question_order: order };
    const batch = db.batch();
    batch.create(attempt, { ...data, status: 'IN_PROGRESS', created_at: FieldValue.serverTimestamp() });
    batch.create(db.collection(attemptsCollection).doc(attempt.id), { ...data, deadline });
    await batch.commit();
    return { id: attempt.id, deadline };
}

function displayName(value: unknown) {
    if (typeof value !== 'string' || value.includes('@') || value.replace(/\D/g, '').length >= 8) return '';
    return value.replace(/\s+/g, ' ').trim().slice(0, 80);
}

export async function submitCccAttempt(uid: string, name: unknown, id: unknown, auto: boolean) {
    const attemptId = readAttemptId(id);
    const db = getAdminDb();
    const privateAttempt = db.collection(attemptsCollection).doc(attemptId);
    const attempt = db.collection('exam_attempts').doc(attemptId);
    const rankRef = db.collection(scoresCollection).doc(rankDocId(uid));
    const profile = await db.collection('profiles').doc(uid).get();
    const safeName = displayName(profile.get('full_name')) || displayName(name) || 'Student';
    return db.runTransaction(async transaction => {
        const data = (await transaction.get(privateAttempt)).data() as CccAttempt | undefined;
        if (!data || data.user_id !== uid) throw new CccRequestError('Attempt not found.', 404);
        if (data.result) return data.result;

        const test = testFor(data.test_id);
        const questions = cccQuestions(test, true);
        const [rank, ...saved] = await transaction.getAll(rankRef, ...questions.map(question =>
            db.collection('exam_responses').doc(`${attemptId}_${question.id}`)));
        const responses: CccResponses = {};
        saved.forEach((snapshot, index) => {
            const question = questions[index];
            const optionId = snapshot.get('option_id');
            if (snapshot.exists && (snapshot.updateTime?.toMillis() ?? Infinity) <= data.deadline + submitGraceMs &&
                question.exam_options.some(option => option.id === optionId)) {
                responses[question.id] = { option_id: optionId };
            }
        });
        const now = Date.now();
        const status = auto || now >= data.deadline ? 'AUTO_SUBMITTED' : 'SUBMITTED';
        const result = scoreCccAttempt(questions, responses, status);
        const ranked = cccBestScores(rank.get('best'), test.id, result.score);
        const submitted_at = new Date(now).toISOString();

        transaction.set(rankRef, { ...ranked, name: safeName });
        transaction.update(privateAttempt, { result, responses, submitted_at });
        transaction.update(attempt, {
            status, submitted_at, score: result.score, accuracy: result.accuracy,
            points_earned: result.pointsEarned, xp_earned: 0,
        });
        return result;
    });
}

export async function cccReview(uid: string, id: unknown) {
    const attemptId = readAttemptId(id);
    const snapshot = await getAdminDb().collection(attemptsCollection).doc(attemptId).get();
    const data = snapshot.data() as CccAttempt | undefined;
    if (!data || data.user_id !== uid || !data.result) {
        throw new CccRequestError('Completed CCC review not found.', 404);
    }
    const test = testFor(data.test_id);
    return { questions: cccQuestions(test, true), responses: data.responses || {} };
}

export async function cccLeaderboard(uid: string, cursor: string | null) {
    const board = getAdminDb().collection(scoresCollection);
    const order = board.orderBy('score', 'desc').orderBy(FieldPath.documentId(), 'desc');
    const ownId = rankDocId(uid);
    const match = cursor?.match(/^(\d{1,3})\.([a-f0-9]{64})$/);
    const afterScore = Number(match?.[1]);
    if (cursor && (!match || afterScore > CCC_TOTAL_MARKS)) {
        throw new CccRequestError('Invalid leaderboard page.', 400);
    }
    const page = match ? order.startAfter(afterScore, match[2]) : order;
    const [snapshot, own] = await Promise.all([page.limit(pageSize + 1).get(), board.doc(ownId).get()]);
    const rows = snapshot.docs.slice(0, pageSize);
    const scores: number[] = [...new Set(rows.map(row => Number(row.get('score'))))];
    if (own.exists && !scores.includes(own.get('score'))) scores.push(own.get('score'));
    const ranks = new Map(await Promise.all(scores.map(async score => {
        const count = await board.where('score', '>', score).count().get();
        return [score, count.data().count + 1] as const;
    })));
    const entry = (row: typeof own) => {
        const score = Number(row.get('score'));
        return { rank: ranks.get(score) ?? 1, name: displayName(row.get('name')) || 'Student',
            score, completed: Number(row.get('completed')), isYou: row.id === ownId };
    };
    const last = rows.at(-1);
    return {
        entries: rows.map(entry),
        nextCursor: snapshot.size > pageSize && last ? `${last.get('score')}.${last.id}` : null,
        yourEntry: own.exists ? entry(own) : null,
    };
}
