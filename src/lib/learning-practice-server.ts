import 'server-only';
import { unstable_cache } from 'next/cache';
import { randomUUID } from 'node:crypto';
import { FieldValue } from 'firebase-admin/firestore';
import { getAdminDb } from '@/lib/firebase-admin';
import { htmlExam } from '../../content/exams/html-olevel-test-1.mjs';
import { CCC_PRACTICE_POOL } from './ccc-bank';
import { CCC_TESTS, getCccTest } from './ccc-catalog';
import { BUNDLED_EXAMS, getBundledExam, includeWebMocks } from './bundled-exams';
import { WEB_PRACTICE_POOL } from './web-design-bank';
import { IT_TOOLS_MOCK_PRACTICE_POOL } from './it-tools-mock-bank';
import { OLE_LEVEL_SUBJECTS, type LearningCourse } from './learning-courses';
import {
    DEFAULT_DAILY_BOOKS, MIXED_DAILY, chooseDailyQuestions, chooseScopedDailyQuestions, currentStreak, dailyBooksUsed,
    dailyPreferenceLabel, dailyScopeOptions, gradeSession, indiaDay, parseDailyBooks, parseDailyPreference, publicSession,
    questionBook, questionsForCourse, questionsInDailyScope, relatedDailyFallback, sameDailyPreference, sessionCourse,
    validateAnswers, weakTopics, weekOf,
    type DailyBooks, type LearningProfile, type PracticeQuestion, type PracticeSession, type QuestionProgressMap,
} from './learning-practice';

const userRef = (uid: string) => getAdminDb().collection('practice_users').doc(uid);
const sessionsRef = (uid: string) => userRef(uid).collection('sessions');
const dailyDocumentId = (day: string, course?: LearningCourse) => course ? day + '_' + course : day;
function weeklyDisplayName(value: unknown) {
    if (typeof value !== 'string' || value.includes('@') || value.replace(/\D/g, '').length >= 8) return 'Student';
    return value.trim().slice(0, 80) || 'Student';
}

const weeklyEntries = (week: string, course?: LearningCourse) =>
    getAdminDb().collection('practice_weeks').doc(course === 'ccc' ? 'ccc_' + week : week).collection('entries');
type SessionSnapshot = { id: string; data: () => Record<string, unknown> | undefined };
function readSession(snapshot?: SessionSnapshot): PracticeSession | null {
    const data = snapshot?.data();
    return snapshot && data ? { ...data, id: snapshot.id } as unknown as PracticeSession : null;
}

function scopedDaily(saved: SessionSnapshot, legacy: SessionSnapshot | undefined, course?: LearningCourse) {
    const today = readSession(saved);
    if (today) return today;
    const prior = readSession(legacy);
    return prior && course && sessionCourse(prior) === course ? prior : null;
}

function selectedBooks(profile?: LearningProfile): DailyBooks {
    const stored = parseDailyBooks(profile?.dailyBooks);
    if (stored) return stored;
    const earlier = parseDailyPreference(profile?.dailyPreference);
    return earlier?.course === 'olevel' ? parseDailyBooks([earlier.subject]) ?? DEFAULT_DAILY_BOOKS : DEFAULT_DAILY_BOOKS;
}

function booksForSession(session: PracticeSession): DailyBooks {
    return parseDailyBooks(session.books) ?? dailyBooksUsed(session.questions);
}

function courseDays(profile: LearningProfile, course: LearningCourse, recent: PracticeSession[] = []) {
    const legacy = recent.filter(session => session.kind === 'daily' && !session.course && session.status === 'completed');
    const cccLegacy = legacy.filter(session => sessionCourse(session) === 'ccc')
        .map(session => {
            const completed = Date.parse(session.completedAt || '');
            return Number.isFinite(completed) ? indiaDay(completed) : session.day;
        });
    const historical = course === 'ccc' ? cccLegacy : (profile.completedDays || []).filter(day => !cccLegacy.includes(day));
    return [...new Set([...historical, ...(profile.completedDaysByCourse?.[course] || [])])].sort();
}
const chunks = <T,>(items: T[], size = 30) => Array.from({ length: Math.ceil(items.length / size) }, (_, i) => items.slice(i * size, (i + 1) * size));
const truth = (value: unknown) => value === true || value === 1 || (typeof value === 'string' && ['true', '1'].includes(value.toLowerCase()));
const htmlDetails = new Map(htmlExam.questions.map(q => [q.question_text, q]));

// Only public test metadata is shared. Authentication always runs before this code.
const activeTests = unstable_cache(async () => {
    const snapshot = await getAdminDb().collection('exam_tests').where('is_active', '==', true).get();
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as { id: string; title: string; category?: string }));
}, ['practice-active-tests-v1'], { revalidate: 60 });

// One shared catalogue per India calendar day / active-test signature. Refreshing
// a student's dashboard does not reload every question and option from Firestore.
const cachedPool = unstable_cache(async (tests: { id: string; title: string; category?: string }[], day: string) => {
    void day;
    const db = getAdminDb(), testMap = new Map(tests.map(test => [test.id, test]));
    const questions = (await Promise.all(chunks(tests.map(t => t.id)).map(ids =>
        db.collection('exam_questions').where('test_id', 'in', ids).get()))).flatMap(snap => snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    const options = (await Promise.all(chunks(questions.map(q => q.id)).map(ids =>
        db.collection('exam_options').where('question_id', 'in', ids).get()))).flatMap(snap => snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    const grouped = new Map<string, typeof options>();
    for (const option of options) {
        const qid = (option as { question_id?: string }).question_id;
        if (qid) grouped.set(qid, [...(grouped.get(qid) || []), option]);
    }
    const pool: PracticeQuestion[] = [];
    for (const raw of questions) {
        const q = raw as typeof raw & { test_id: string; question_text: string; question_type: string; chapter?: string; explanation?: string };
        const test = testMap.get(q.test_id), choices = grouped.get(q.id) || [];
        const correct = choices.filter(option => truth((option as { is_correct?: unknown }).is_correct));
        if (!test || typeof q.question_text !== 'string' || !q.question_text.trim() ||
            !['MCQ', 'TF'].includes(String(q.question_type).toUpperCase()) || choices.length < 2 || correct.length !== 1 ||
            choices.some(option => { const text = (option as { option_text?: unknown }).option_text; return typeof text !== 'string' || !text.trim(); })) continue;
        const detail = htmlDetails.get(q.question_text);
        pool.push({ id: q.id, text: q.question_text, testId: test.id, testTitle: test.title,
            category: test.category || 'General', topic: q.chapter || detail?.chapter || test.title,
            explanation: q.explanation || detail?.explanation || '',
            options: choices.map(option => ({ id: option.id, text: String((option as { option_text?: unknown }).option_text || '') })),
            correctOptionId: correct[0].id });
    }
    return pool;
}, ['practice-question-pool-v1'], { revalidate: 86_400 });

export async function questionPool(day = indiaDay()) {
    const tests = (await activeTests()).filter(test => !getBundledExam(test.id)).sort((a, b) => a.id.localeCompare(b.id));
    return { tests: [...tests, ...BUNDLED_EXAMS], pool: [...await cachedPool(tests, day), ...CCC_PRACTICE_POOL, ...IT_TOOLS_MOCK_PRACTICE_POOL, ...WEB_PRACTICE_POOL] };
}

export async function getDailyOptions(uid: string, course?: LearningCourse) {
    const day = indiaDay();
    const sessions = sessionsRef(uid);
    const [profile, saved, legacy, { pool }] = await Promise.all([
        userRef(uid).get(), sessions.doc(dailyDocumentId(day, course)).get(),
        course ? sessions.doc(day).get() : undefined, questionPool(day),
    ]);
    const today = scopedDaily(saved, legacy, course);
    if (course) {
        const books = course === 'olevel' ? selectedBooks(profile.data() as LearningProfile | undefined) : [];
        return {
            course, books,
            bookOptions: course === 'olevel' ? OLE_LEVEL_SUBJECTS.map(({ id, label }) => ({
                id, label, count: questionsForCourse(pool, course, [id]).length,
            })) : [],
            todayBooks: today && course === 'olevel' ? booksForSession(today) : null,
            today: today ? { mode: 'course' as const, course } : null,
            preference: { mode: 'course' as const, course },
            options: [],
        };
    }
    const preference = parseDailyPreference(profile.data()?.dailyPreference) ?? MIXED_DAILY;
    const options = dailyScopeOptions(pool);
    if (!options.some(option => sameDailyPreference(option.preference, preference))) {
        options.push({ preference, label: dailyPreferenceLabel(preference), count: 0 });
    }
    return {
        preference,
        options,
        today: today ? parseDailyPreference(today.preference) ?? MIXED_DAILY : null,
    };
}

export class InvalidDailyPreference extends Error {}

export async function setDailyBooks(uid: string, value: unknown) {
    const books = parseDailyBooks(value);
    if (!books) throw new InvalidDailyPreference('Choose at least one of the four O Level books.');
    const day = indiaDay();
    const sessions = sessionsRef(uid);
    return getAdminDb().runTransaction(async transaction => {
        const [today, legacy] = await Promise.all([
            transaction.get(sessions.doc(dailyDocumentId(day, 'olevel'))), transaction.get(sessions.doc(day)),
        ]);
        transaction.set(userRef(uid), { dailyBooks: books }, { mergeFields: ['dailyBooks'] });
        return { books, lockedForToday: Boolean(scopedDaily(today, legacy, 'olevel')) };
    });
}

export async function setDailyPreference(uid: string, value: unknown) {
    const requested = parseDailyPreference(value);
    if (!requested) throw new InvalidDailyPreference('Choose a valid Daily 10 focus.');
    const day = indiaDay();
    const preference = requested.mode === 'mixed' ? MIXED_DAILY : dailyScopeOptions((await questionPool(day)).pool)
        .find(option => sameDailyPreference(option.preference, requested))?.preference;
    if (!preference) throw new InvalidDailyPreference('This Daily 10 focus is no longer available. Select another focus.');
    const ref = userRef(uid);
    return getAdminDb().runTransaction(async transaction => {
        const today = await transaction.get(sessionsRef(uid).doc(day));
        transaction.set(ref, { dailyPreference: preference }, { mergeFields: ['dailyPreference'] });
        return { preference, lockedForToday: today.exists };
    });
}
export async function learningOverview(uid: string, course?: LearningCourse) {
    const day = indiaDay(), week = weekOf(day);
    const sessions = sessionsRef(uid);
    const league = weeklyEntries(week, course);
    const [profileSnap, dailySnap, legacySnap, recentSnap, weeklySnap, ownWeek] = await Promise.all([
        userRef(uid).get(), sessions.doc(dailyDocumentId(day, course)).get(),
        course ? sessions.doc(day).get() : undefined,
        sessions.orderBy('createdAt', 'desc').limit(course ? 28 : 14).get(),
        league.orderBy('score', 'desc').limit(20).get(), league.doc(uid).get(),
    ]);
    const profile = (profileSnap.data() || {}) as LearningProfile;
    const needsPool = Object.keys(profile.questionProgress || {}).length > 0 || Boolean(course && profile.bookmarks?.length);
    const originalPool = needsPool ? (await questionPool(day)).pool : [];
    const pool = course ? questionsForCourse(originalPool, course) : originalPool;
    const recent = recentSnap.docs.flatMap(doc => {
        const session = readSession(doc);
        return session ? [session] : [];
    });
    const days = course ? courseDays(profile, course, recent) : profile.completedDays || [];
    const streak = currentStreak(days, day);
    const summary = (value: PracticeSession) => {
        const focusCourse = value.course ?? (course ? sessionCourse(value) : undefined);
        return { id: value.id, kind: value.kind, day: value.day, status: value.status, score: value.score,
            total: value.questions.length, answered: Object.keys(value.answers || {}).length, createdAt: value.createdAt,
            ...(focusCourse && { course: focusCourse }),
            ...(value.kind === 'daily' && {
                ...(focusCourse === 'olevel' && { books: booksForSession(value) }),
                preference: parseDailyPreference(value.preference) ?? MIXED_DAILY,
                fallbackPreference: parseDailyPreference(value.fallbackPreference) ?? undefined,
            }) };
    };
    const daily = scopedDaily(dailySnap, legacySnap, course);
    const weekly = weeklySnap.docs.map((doc, index) => {
        const row = doc.data();
        return {
            id: doc.id === uid ? uid : 'weekly-' + (index + 1),
            name: weeklyDisplayName(row.name), score: typeof row.score === 'number' ? row.score : 0,
            days: Array.isArray(row.days) ? row.days.filter((day: unknown): day is string => typeof day === 'string') : [],
            ...(typeof row.streak === 'number' && { streak: row.streak }),
        };
    });
    let lastScore: unknown;
    let rank = 0;
    const ranked = weekly.map((row, i) => {
        const score = (row as { score?: number }).score;
        if (i === 0 || score !== lastScore) rank = i + 1;
        lastScore = score;
        return { ...row, rank };
    });
    const own = ownWeek.data();
    const ownRank = ranked.find(row => row.id === uid)?.rank ??
        (own && typeof own.score === 'number' ? (await league.where('score', '>', own.score).count().get()).data().count + 1 : undefined);
    const knownIds = course ? new Set(pool.map(question => question.id)) : undefined;
    const bookmarks = (profile.bookmarks || []).filter(id => !knownIds || knownIds.has(id));
    return { day, week, weeklyGoal: profile.weeklyGoal || 3, bookmarks,
        ...(course && { course }), ...(course === 'olevel' && { dailyBooks: selectedBooks(profile) }),
        dailyPreference: parseDailyPreference(profile.dailyPreference) ?? MIXED_DAILY,
        streak, completedDays: days,
        wrongCount: pool.filter(q => (profile.questionProgress?.[q.id]?.wrong || 0) > 0).length,
        analysedAttempts: (profile.analysedAttempts || []).length, analysedAt: profile.analysedAt || null,
        topics: weakTopics(pool, profile.questionProgress || {}),
        daily: daily ? summary(daily) : null,
        recent: recent.filter(session => !course || sessionCourse(session) === course).slice(0, 14).map(summary),
        weekly: ranked,
        ownWeekly: { score: own?.score || 0, days: own?.days || [], streak, ...(ownRank !== undefined && { rank: ownRank }) } };
}

// Analyse completed exam answers incrementally. Only this signed-in user's
// historical responses are read; exam collections are never modified here.
export async function syncExamLearning(uid: string, pool: PracticeQuestion[]) {
    const db = getAdminDb(), ref = userRef(uid), profileSnap = await ref.get();
    const profile = (profileSnap.data() || {}) as LearningProfile;
    const attemptsSnap = await db.collection('exam_attempts').where('user_id', '==', uid).get();
    const done = new Set(profile.analysedAttempts || []);
    const activeIds = new Set(pool.map(question => question.testId));
    includeWebMocks(activeIds);
    if (pool.some(question => getCccTest(question.testId))) {
        for (const test of CCC_TESTS) activeIds.add(test.id);
    }
    const eligible = attemptsSnap.docs.filter(doc => activeIds.has(doc.data().test_id) && ['SUBMITTED', 'AUTO_SUBMITTED'].includes(doc.data().status));
    const pending = eligible.filter(doc => !done.has(doc.id)).sort((a, b) => String(b.data().submitted_at || '').localeCompare(String(a.data().submitted_at || '')));
    // Bound each initial-analysis step; the UI continues remaining steps.
    const batch = pending.slice(0, 30);
    if (!batch.length) return { remaining: 0, analysed: done.size };
    const records = await db.collection('exam_responses').where('attempt_id', 'in', batch.map(doc => doc.id)).get();
    const questions = new Map(pool.map(q => [q.id, q]));
    const responses = new Map<string, { questionId: string; correct: boolean }[]>();
    for (const doc of records.docs) {
        const data = doc.data(), question = questions.get(data.question_id);
        if (!question || !data.option_id || !question.options.some(option => option.id === data.option_id)) continue;
        const current = responses.get(data.attempt_id) || [];
        if (!current.some(row => row.questionId === question.id)) current.push({ questionId: question.id, correct: data.option_id === question.correctOptionId });
        responses.set(data.attempt_id, current);
    }
    await db.runTransaction(async transaction => {
        const latest = (await transaction.get(ref)).data() as LearningProfile | undefined;
        const processed = new Set(latest?.analysedAttempts || []), progress: QuestionProgressMap = { ...latest?.questionProgress };
        for (const attempt of batch) {
            if (processed.has(attempt.id)) continue;
            const stamp = String(attempt.data().submitted_at || new Date().toISOString());
            for (const response of responses.get(attempt.id) || []) {
                const old = progress[response.questionId] || { seen: 0, wrong: 0, correct: 0, lastSeen: '' };
                progress[response.questionId] = { seen: old.seen + 1, wrong: old.wrong + Number(!response.correct),
                    correct: old.correct + Number(response.correct), lastSeen: old.lastSeen > stamp ? old.lastSeen : stamp,
                    ...(!response.correct ? { lastWrong: old.lastWrong && old.lastWrong > stamp ? old.lastWrong : stamp } : old.lastWrong ? { lastWrong: old.lastWrong } : {}) };
            }
            processed.add(attempt.id);
        }
        transaction.set(ref, { questionProgress: progress, analysedAttempts: [...processed], analysedAt: new Date().toISOString(),
            topics: weakTopics(pool, progress) }, { merge: true });
    });
    return { remaining: Math.max(0, pending.length - batch.length), analysed: done.size + batch.length };
}
function publicForCourse(session: PracticeSession, course?: LearningCourse) {
    return publicSession({
        ...session,
        ...(course && { course }),
        ...(session.kind === 'daily' && course === 'olevel' && { books: booksForSession(session) }),
    });
}

export async function startPractice(uid: string, kind: PracticeSession['kind'], fallbackRequest?: unknown, course?: LearningCourse) {
    const day = indiaDay();
    const sessions = sessionsRef(uid);
    const ref = sessions.doc(kind === 'daily' ? dailyDocumentId(day, course) : kind + '_' + randomUUID());
    const legacyRef = kind === 'daily' && course ? sessions.doc(day) : undefined;
    const [snapshot, legacy] = await Promise.all([ref.get(), legacyRef?.get()]);
    const existing = scopedDaily(snapshot, legacy, course);
    if (existing) return publicForCourse(existing, course);
    const { pool } = await questionPool(day);
    const analysis = await syncExamLearning(uid, pool);
    if (analysis.remaining > 0) return { preparing: true as const, ...analysis };
    const confirmed = parseDailyPreference(fallbackRequest);
    // Read the preference in the same transaction that creates the dated session.
    // A conflicting preference update retries the selection or leaves a started session intact.
    return getAdminDb().runTransaction(async transaction => {
        const [latest, legacyLatest] = await Promise.all([transaction.get(ref), legacyRef ? transaction.get(legacyRef) : undefined]);
        const locked = scopedDaily(latest, legacyLatest, course);
        if (locked) return publicForCourse(locked, course);
        const profile = ((await transaction.get(userRef(uid))).data() || {}) as LearningProfile;
        const progress = profile.questionProgress || {};
        const preference = kind === 'daily' && !course ? parseDailyPreference(profile.dailyPreference) ?? MIXED_DAILY : undefined;
        const books = kind === 'daily' && course === 'olevel' ? selectedBooks(profile) : undefined;
        const eligible = course ? questionsForCourse(pool, course, books) : pool;
        const seed = uid + ':' + day + (course ? ':' + course : '');
        const recentlySeen = async () => {
            const recent = await transaction.get(sessions.orderBy('createdAt', 'desc').limit(28));
            const since = indiaDay(Date.parse(day + 'T00:00:00Z') - 7 * 86_400_000);
            return new Set(recent.docs.flatMap(doc => {
                const session = readSession(doc);
                return session && session.day >= since && session.day <= day && Array.isArray(session.questions)
                    ? session.questions.map(question => question.id)
                    : [];
            }));
        };
        let questions: PracticeQuestion[];
        let fallbackPreference;
        if (kind === 'daily' && course) {
            if (eligible.length < 10) {
                return { needsQuestions: true as const, available: eligible.length, required: 10, course, ...(books && { books }) };
            }
            const groupBy = course === 'ccc' ? (q: PracticeQuestion) => q.topic : (q: PracticeQuestion) => questionBook(q) || q.testId;
            questions = chooseScopedDailyQuestions(eligible, [], progress, await recentlySeen(), seed, 10, groupBy);
        } else if (preference && preference.mode !== 'mixed') {
            const primary = questionsInDailyScope(pool, preference);
            let related: PracticeQuestion[] = [];
            if (primary.length < 10) {
                const fallback = relatedDailyFallback(pool, preference);
                if (!fallback || !confirmed || !sameDailyPreference(confirmed, fallback.preference)) {
                    return { needsFallback: true as const, preference, available: primary.length, fallback };
                }
                fallbackPreference = fallback.preference;
                related = questionsInDailyScope(pool, fallbackPreference);
            }
            questions = chooseScopedDailyQuestions(primary, related, progress, await recentlySeen(), seed);
        } else {
            const candidates = kind === 'wrong' ? eligible.filter(q => progress[q.id]?.wrong > 0)
                : kind === 'bookmarks' ? eligible.filter(q => profile.bookmarks?.includes(q.id)) : eligible;
            questions = chooseDailyQuestions(candidates, progress, seed, kind === 'daily' ? 10 : 20);
        }
        if (!questions.length) throw Error(kind === 'daily' ? 'No active questions with a valid answer are available yet.'
            : 'No eligible saved questions yet. Complete a test or bookmark a question first.');
        const session: PracticeSession = {
            id: ref.id, kind, day, createdAt: new Date().toISOString(), questions, answers: {}, index: 0, status: 'in_progress',
            ...(course && { course }), ...(books && { books }),
            ...(preference && { preference }), ...(fallbackPreference && { fallbackPreference }),
        };
        transaction.create(ref, session);
        return publicSession(session);
    });
}

export async function getPracticeSession(uid: string, id: string) {
    if (typeof id !== 'string' || !/^[a-zA-Z0-9_-]{1,100}$/.test(id)) throw Error('Invalid practice session');
    const session = readSession(await sessionsRef(uid).doc(id).get());
    if (!session) throw Error('Practice session not found');
    return publicSession(session);
}

export async function updatePractice(
    uid: string, id: string, value: unknown, index: number, submit: boolean, displayName: string, course?: LearningCourse,
) {
    if (typeof id !== 'string' || !/^[a-zA-Z0-9_-]{1,100}$/.test(id)) throw Error('Invalid practice session');
    const db = getAdminDb(), ref = sessionsRef(uid).doc(id), profileRef = userRef(uid);
    const at = Date.now(), today = indiaDay(at), week = weekOf(today);
    const result = await db.runTransaction(async transaction => {
        const snapshot = await transaction.get(ref);
        if (!snapshot.exists) throw Error('Practice session not found');
        const session = { ...snapshot.data(), id } as PracticeSession;
        if (course && sessionCourse(session) !== course) throw Error('Practice session not found');
        if (session.status === 'completed') return session;
        const answers = validateAnswers(session, value);
        if (submit && !Object.keys(answers).length) throw Error('Answer at least one question before finishing practice.');
        if (!Number.isInteger(index) || index < 0 || index >= session.questions.length) throw Error('Invalid question position');
        if (!submit) {
            transaction.update(ref, { answers, index });
            return { ...session, answers, index };
        }
        const dailyCourse = session.kind === 'daily' ? session.course ?? course : undefined;
        const weekRef = weeklyEntries(week, dailyCourse).doc(uid);
        const [profileSnap, weeklySnap] = await Promise.all([
            transaction.get(profileRef), session.kind === 'daily' ? transaction.get(weekRef) : undefined,
        ]);
        const profile = (profileSnap.data() || {}) as LearningProfile;
        const progress: QuestionProgressMap = { ...profile.questionProgress }, now = new Date(at).toISOString();
        for (const question of session.questions) {
            if (!answers[question.id]) continue;
            const correct = answers[question.id] === question.correctOptionId;
            const old = progress[question.id] || { seen: 0, wrong: 0, correct: 0, lastSeen: '' };
            progress[question.id] = { ...old, seen: old.seen + 1, wrong: old.wrong + Number(!correct), correct: old.correct + Number(correct), lastSeen: now,
                ...(!correct ? { lastWrong: now } : {}) };
        }
        const score = gradeSession(session, answers);
        const completed = { ...session, answers, index, score, status: 'completed' as const, completedAt: now };
        transaction.update(ref, { answers, index, score, status: 'completed', completedAt: now });
        const legacyDays = profile.completedDays || [];
        const days = session.kind === 'daily'
            ? [...new Set([...(dailyCourse ? profile.completedDaysByCourse?.[dailyCourse] || [] : legacyDays), today])].sort().slice(-366)
            : legacyDays;
        if (dailyCourse) {
            transaction.set(profileRef, { questionProgress: progress, completedDaysByCourse: { [dailyCourse]: days } }, { merge: true });
        } else {
            transaction.set(profileRef, { questionProgress: progress, completedDays: days }, { merge: true });
        }
        // Daily-only league: no writes to exam_user_state, profiles, or old scores.
        if (session.kind === 'daily') {
            const weekly = weeklySnap?.data() || {}, counted = new Set<string>(weekly.days || []);
            if (!counted.has(today)) {
                counted.add(today);
                const streakDays = dailyCourse === 'olevel' ? [...legacyDays, ...days] : days;
                transaction.set(weekRef, { userId: uid, name: weeklyDisplayName(displayName),
                    score: (weekly.score || 0) + score, days: [...counted], updatedAt: now,
                    ...(dailyCourse && { streak: currentStreak(streakDays, today) }) }, { merge: true });
            }
        }
        return completed;
    });
    return publicForCourse(result, course);
}
export async function setLearningPreference(uid: string, body: { action: string; questionId?: string; weeklyGoal?: number; saved?: boolean }) {
    const ref = userRef(uid), db = getAdminDb();
    if (body.action === 'goal') {
        if (![3, 5, 7].includes(body.weeklyGoal || 0)) throw Error('Choose 3, 5 or 7 practice days');
        await ref.set({ weeklyGoal: body.weeklyGoal }, { merge: true }); return;
    }
    if (!body.questionId || !/^[a-zA-Z0-9_-]{1,150}$/.test(body.questionId) || typeof body.saved !== 'boolean') throw Error('Invalid bookmark');
    const isBundledQuestion = CCC_PRACTICE_POOL.some(question => question.id === body.questionId) ||
        IT_TOOLS_MOCK_PRACTICE_POOL.some(question => question.id === body.questionId) ||
        WEB_PRACTICE_POOL.some(question => question.id === body.questionId);
    if (!isBundledQuestion) {
        const question = await db.collection('exam_questions').doc(body.questionId).get();
        if (!question.exists) throw Error('Question not found');
        const test = await db.collection('exam_tests').doc(question.data()!.test_id).get();
        if (test.data()?.is_active !== true) throw Error('This test is no longer active');
    }
    // Field transforms preserve simultaneous bookmarks and learning statistics.
    await ref.set({ bookmarks: body.saved ? FieldValue.arrayUnion(body.questionId) : FieldValue.arrayRemove(body.questionId) }, { merge: true });
}
