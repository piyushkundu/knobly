import 'server-only';
import { createHash, randomUUID } from 'node:crypto';
import { FieldPath, FieldValue } from 'firebase-admin/firestore';
import { getAdminAuth, getAdminDb } from './firebase-admin';
import { CCC_TOTAL_MARKS, getCccTest } from './ccc-catalog';
import { cccQuestions } from './ccc-bank';
import { getBundledExam } from './bundled-exams';
import { webQuestions } from './web-design-bank';
import { itToolsMockQuestions } from './it-tools-mock-bank';
import { cccBestScores, scoreCccAttempt, type CccResponses } from './ccc-scoring';
import type { ExamOutcome } from './exam-transition';
import { getCccPreviewAuth, isCccLocalPreview } from './ccc-local-preview';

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
    question_count?: number;
    submitted_at?: string;
    result?: ExamOutcome;
    responses?: CccResponses;
};

type CccPreviewRank = ReturnType<typeof cccBestScores> & { name: string };
type CccPreviewStore = { attempts: Map<string, CccAttempt>; ranks: Map<string, CccPreviewRank> };

function previewStore() {
    // Next can load the exam and leaderboard handlers in different bundles.
    const host = globalThis as typeof globalThis & { cccPreviewStore?: CccPreviewStore };
    return host.cccPreviewStore ??= { attempts: new Map(), ranks: new Map() };
}

export class CccRequestError extends Error {
    constructor(message: string, readonly status: number) {
        super(message);
    }
}

export async function cccIdentity(request: Request) {
    const token = request.headers.get('authorization')?.match(/^Bearer (.+)$/)?.[1];
    if (!token) return null;
    let auth;
    try {
        auth = isCccLocalPreview(request) ? getCccPreviewAuth() : getAdminAuth();
    } catch {
        throw new CccRequestError('CCC cannot connect to its account service. Please try again later.', 503);
    }
    try {
        return await auth.verifyIdToken(token);
    } catch (error) {
        const code = typeof error === 'object' && error && 'code' in error ? error.code : '';
        if (['auth/argument-error', 'auth/invalid-id-token', 'auth/id-token-expired', 'auth/id-token-revoked', 'auth/user-disabled'].includes(String(code))) {
            return null;
        }
        throw new CccRequestError('CCC could not verify your session. Please try again.', 503);
    }
}

function readAttemptId(id: unknown, preview: boolean): string {
    const pattern = preview ? /^ccc-local-[a-f0-9]{32}$/ : /^[a-zA-Z0-9]{20}$/;
    if (typeof id !== 'string' || !pattern.test(id)) {
        throw new CccRequestError('Attempt not found.', 404);
    }
    return id;
}

function testFor(id: unknown) {
    const test = typeof id === 'string' ? getBundledExam(id) : undefined;
    if (!test) throw new CccRequestError('Practice test not found.', 404);
    return test;
}

function examQuestions(test: ReturnType<typeof testFor>, reveal = false) {
    if ('form' in test) return webQuestions(test, reveal);
    return 'kind' in test ? cccQuestions(test, reveal) : itToolsMockQuestions(test, reveal);
}

export function cccPaper(id: string) {
    const test = testFor(id);
    return { questions: examQuestions(test) };
}

export async function startCccAttempt(uid: string, testId: unknown, order: unknown, preview = false) {
    const test = testFor(testId);
    const questions = examQuestions(test);
    const ids = new Set(questions.map(question => question.id));
    if (!Array.isArray(order) || order.length !== ids.size || new Set(order).size !== ids.size ||
        !order.every(id => typeof id === 'string' && ids.has(id))) {
        throw new CccRequestError('Refresh the test to load its questions.', 400);
    }
    const started = Date.now();
    const started_at = new Date(started).toISOString();
    const deadline = started + test.duration_minutes * 60_000;
    const data = { user_id: uid, test_id: test.id, started_at, question_order: order, question_count: questions.length };
    if (preview) {
        const id = 'ccc-local-' + randomUUID().replaceAll('-', '');
        previewStore().attempts.set(id, { ...data, deadline });
        return { id, deadline };
    }
    const db = getAdminDb();
    const attempt = db.collection('exam_attempts').doc();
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

function ownedAttempt(data: CccAttempt | undefined, uid: string): CccAttempt {
    if (!data || data.user_id !== uid) throw new CccRequestError('Attempt not found.', 404);
    return data;
}

function attemptedQuestions(data: CccAttempt, reveal: boolean) {
    const ids = new Set(data.question_order);
    return examQuestions(testFor(data.test_id), reveal).filter(question => ids.has(question.id));
}

function attemptRecord(data: CccAttempt, id: string) {
    return {
        id, user_id: data.user_id, test_id: data.test_id, question_order: data.question_order,
        question_count: data.question_count ?? data.question_order.length,
        started_at: data.started_at, submitted_at: data.submitted_at,
        status: data.result?.statusType ?? 'IN_PROGRESS',
        score: data.result?.score ?? 0, accuracy: data.result?.accuracy ?? 0,
        points_earned: data.result?.pointsEarned ?? 0,
    };
}

async function loadAttempt(uid: string, id: string, preview: boolean) {
    if (preview) return ownedAttempt(previewStore().attempts.get(id), uid);
    const snapshot = await getAdminDb().collection(attemptsCollection).doc(id).get();
    return ownedAttempt(snapshot.data() as CccAttempt | undefined, uid);
}

export async function resumeCccAttempt(uid: string, id: unknown, preview: boolean) {
    const attemptId = readAttemptId(id, preview);
    const data = await loadAttempt(uid, attemptId, preview);
    if (data.result || data.deadline <= Date.now()) {
        throw new CccRequestError('This practice cannot be resumed. It may have expired or already been submitted.', 409);
    }
    if (preview) return { attempt: attemptRecord(data, attemptId), deadline: data.deadline, responses: data.responses || {} };
    const saved = await getAdminDb().collection('exam_responses').where('attempt_id', '==', attemptId).get();
    const questions = new Map(attemptedQuestions(data, false).map(question => [question.id, question]));
    const responses: CccResponses = {};
    for (const row of saved.docs) {
        const question = questions.get(row.get('question_id'));
        const optionId = row.get('option_id');
        if (question?.exam_options.some(option => option.id === optionId)) responses[question.id] = { option_id: optionId };
    }
    return { attempt: attemptRecord(data, attemptId), deadline: data.deadline, responses };
}

export function saveCccPreviewAnswer(uid: string, id: unknown, questionId: string, option: unknown) {
    const attemptId = readAttemptId(id, true);
    const data = ownedAttempt(previewStore().attempts.get(attemptId), uid);
    if (data.result || Date.now() > data.deadline + submitGraceMs) throw new CccRequestError('The attempt is closed.', 409);
    const question = attemptedQuestions(data, false).find(question => question.id === questionId);
    if (!question || (option !== null && !question.exam_options.some(row => row.id === option))) {
        throw new CccRequestError('Invalid answer.', 400);
    }
    const responses = data.responses ??= {};
    if (typeof option === 'string') responses[questionId] = { option_id: option };
    else delete responses[questionId];
}

export function cccPreviewHistory(uid: string) {
    return Array.from(previewStore().attempts)
        .filter(([, data]) => data.user_id === uid)
        .map(([id, data]) => attemptRecord(data, id));
}

export async function submitCccAttempt(uid: string, name: unknown, id: unknown, auto: boolean, preview = false) {
    const attemptId = readAttemptId(id, preview);
    if (preview) {
        const store = previewStore();
        const data = ownedAttempt(store.attempts.get(attemptId), uid);
        if (data.result) return data.result;
        const now = Date.now();
        const status = auto || now >= data.deadline ? 'AUTO_SUBMITTED' : 'SUBMITTED';
        const result = scoreCccAttempt(attemptedQuestions(data, true), data.responses || {}, status);
        if (getCccTest(data.test_id)) {
            const rankId = rankDocId(uid);
            const ranked = cccBestScores(store.ranks.get(rankId)?.best, data.test_id, result.score);
            store.ranks.set(rankId, { ...ranked, name: displayName(name) || 'Student' });
        }
        data.result = result;
        data.submitted_at = new Date(now).toISOString();
        return result;
    }

    const db = getAdminDb();
    const privateAttempt = db.collection(attemptsCollection).doc(attemptId);
    const attempt = db.collection('exam_attempts').doc(attemptId);
    const rankRef = db.collection(scoresCollection).doc(rankDocId(uid));
    return db.runTransaction(async transaction => {
        const data = ownedAttempt((await transaction.get(privateAttempt)).data() as CccAttempt | undefined, uid);
        if (data.result) return data.result;

        const test = testFor(data.test_id);
        const questions = attemptedQuestions(data, true);
        const profileRef = db.collection('profiles').doc(uid);
        const [rank, profile] = getCccTest(test.id) ? await transaction.getAll(rankRef, profileRef) : [];
        const saved = await transaction.getAll(...questions.map(question =>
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
        const submitted_at = new Date(now).toISOString();

        if (rank && profile) {
            const ranked = cccBestScores(rank.get('best'), test.id, result.score);
            const safeName = displayName(profile.get('full_name')) || displayName(name) || 'Student';
            transaction.set(rankRef, { ...ranked, name: safeName });
        }
        transaction.update(privateAttempt, { result, responses, submitted_at });
        transaction.update(attempt, {
            status, submitted_at, score: result.score, accuracy: result.accuracy,
            points_earned: result.pointsEarned, xp_earned: 0,
        });
        return result;
    });
}

export async function cccReview(uid: string, id: unknown, preview = false) {
    const attemptId = readAttemptId(id, preview);
    const data = await loadAttempt(uid, attemptId, preview);
    if (!data.result) {
        throw new CccRequestError('Completed CCC review not found.', 404);
    }
    const test = testFor(data.test_id);
    const count = data.question_count ?? data.question_order.length;
    return {
        attempt: attemptRecord(data, attemptId),
        test: { ...test, xp_reward: count, total_marks: count, duration_minutes: Math.round((data.deadline - Date.parse(data.started_at)) / 60_000) },
        questions: attemptedQuestions(data, true),
        responses: data.responses || {},
    };
}

export async function cccLeaderboard(uid: string, cursor: string | null, preview = false) {
    const ownId = rankDocId(uid);
    const match = cursor?.match(/^(\d{1,4})\.([a-f0-9]{64})$/);
    const afterScore = Number(match?.[1]);
    if (cursor && (!match || afterScore > CCC_TOTAL_MARKS)) {
        throw new CccRequestError('Invalid leaderboard page.', 400);
    }
    if (preview) {
        const rows = Array.from(previewStore().ranks).sort(([leftId, left], [rightId, right]) =>
            right.score - left.score || rightId.localeCompare(leftId));
        let rank = 0;
        const entries = rows.map(([id, row], index) => {
            if (index === 0 || rows[index - 1][1].score !== row.score) rank = index + 1;
            return { id, rank, name: row.name, score: row.score, completed: row.completed, isYou: id === ownId };
        });
        const page = entries.filter(row => !match || row.score < afterScore || (row.score === afterScore && row.id < match[2])).slice(0, pageSize + 1);
        const yourEntry = entries.find(row => row.isYou);
        const clean = ({ id: _id, ...entry }: typeof entries[number]) => entry;
        const last = page[pageSize - 1];
        return {
            entries: page.slice(0, pageSize).map(clean),
            nextCursor: page.length > pageSize ? `${last.score}.${last.id}` : null,
            yourEntry: yourEntry ? clean(yourEntry) : null,
            preview: true,
        };
    }
    const board = getAdminDb().collection(scoresCollection);
    const order = board.orderBy('score', 'desc').orderBy(FieldPath.documentId(), 'desc');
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
