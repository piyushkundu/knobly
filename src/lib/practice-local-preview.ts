import 'server-only';
import { randomUUID } from 'node:crypto';
import { CCC_PRACTICE_POOL } from './ccc-bank';
import { WEB_PRACTICE_POOL } from './web-design-bank';
import { IT_TOOLS_MOCK_PRACTICE_POOL } from './it-tools-mock-bank';
import { OLE_LEVEL_SUBJECTS, type LearningCourse } from './learning-courses';
import {
    DEFAULT_DAILY_BOOKS, chooseDailyQuestions, chooseScopedDailyQuestions, currentStreak, gradeSession,
    indiaDay, parseDailyBooks, publicSession, questionBook, questionsForCourse, validateAnswers, weakTopics, weekOf,
    type DailyBooks, type PracticeQuestion, type PracticeSession, type QuestionProgressMap,
} from './learning-practice';
import { addLocalExamMistakes, readPreviewMistakes, readPreviewQuestions, recordPreviewAnswer } from './practice-preview-questions';

type LocalLearner = {
    name: string;
    books: DailyBooks;
    weeklyGoal: number;
    bookmarks: Set<string>;
    analysed: Set<string>;
    progress: QuestionProgressMap;
    sessions: Map<string, PracticeSession>;
    catalogue?: { expires: number; loading: Promise<PracticeQuestion[]> };
};

const memory = globalThis as typeof globalThis & { knoblyDailyPreview?: Map<string, LocalLearner> };
const learners = memory.knoblyDailyPreview ??= new Map<string, LocalLearner>();
const dailyId = (day: string, course: LearningCourse) => day + '_' + course;
const preview = { localPreview: true as const };

function learner(uid: string, name: string): LocalLearner {
    const previous = learners.get(uid);
    if (previous) return previous;
    const displayName = name.trim().slice(0, 80);
    const created: LocalLearner = {
        name: displayName && !/\S+@\S+/.test(displayName) ? displayName : 'Student',
        books: [...DEFAULT_DAILY_BOOKS], weeklyGoal: 3, bookmarks: new Set(),
        analysed: new Set(), progress: {}, sessions: new Map(),
    };
    learners.set(uid, created);
    return created;
}

function poolFor(local: LocalLearner, token: string) {
    if (local.catalogue && local.catalogue.expires > Date.now()) return local.catalogue.loading;
    const loading = readPreviewQuestions(token).catch(error => {
        if (local.catalogue?.loading === loading) local.catalogue = undefined;
        throw error;
    });
    local.catalogue = { expires: Date.now() + 60_000, loading };
    return loading;
}

function summarize(session: PracticeSession) {
    return {
        id: session.id, kind: session.kind, day: session.day, status: session.status, course: session.course,
        books: session.books, score: session.score, total: session.questions.length,
        answered: Object.keys(session.answers).length, createdAt: session.createdAt,
    };
}

function completedDaily(local: LocalLearner, course: LearningCourse) {
    return [...local.sessions.values()].filter(row => row.kind === 'daily' && row.course === course && row.status === 'completed');
}

function completedDays(sessions: PracticeSession[]) {
    return [...new Set(sessions.map(row => indiaDay(Date.parse(row.completedAt || row.createdAt))))].sort();
}

function weeklyRanks(uid: string, course: LearningCourse, day: string, week: string) {
    const entries = [...learners.entries()].flatMap(([id, local]) => {
        const completed = completedDaily(local, course);
        const dates = completedDays(completed);
        const sessions = completed.filter(row => weekOf(indiaDay(Date.parse(row.completedAt || row.createdAt))) === week);
        return sessions.length ? [{
            id, name: local.name, score: sessions.reduce((score, row) => score + (row.score || 0), 0),
            days: completedDays(sessions), streak: currentStreak(dates, day),
        }] : [];
    }).sort((a, b) => b.score - a.score || b.days.length - a.days.length || a.name.localeCompare(b.name));
    let rank = 0;
    const ranked = entries.map((row, index) => {
        if (!index || entries[index - 1].score !== row.score) rank = index + 1;
        return { ...row, rank };
    });
    return { weekly: ranked.slice(0, 20), ownWeekly: ranked.find(row => row.id === uid) ?? { score: 0, days: [] } };
}

async function analyse(local: LocalLearner, uid: string, token: string, pool: PracticeQuestion[]) {
    // If rules restrict historic reads, current practice answers can still drive revision.
    await Promise.all([
        readPreviewMistakes(token, uid, pool, local.progress, local.analysed).catch(() => {}),
        addLocalExamMistakes(uid, pool, local.progress, local.analysed),
    ]);
}

export function practiceLocalPreview(uid: string, name: string, token: string) {
    const local = learner(uid, name);
    const available = async (course?: LearningCourse) => {
        if (course === 'ccc') return CCC_PRACTICE_POOL;
        const olevel = [...await poolFor(local, token).catch(() => []), ...IT_TOOLS_MOCK_PRACTICE_POOL, ...WEB_PRACTICE_POOL];
        return course === 'olevel' ? olevel : [...olevel, ...CCC_PRACTICE_POOL];
    };

    return {
        async overview(course: LearningCourse = 'olevel') {
            const day = indiaDay(), week = weekOf(day);
            const daily = local.sessions.get(dailyId(day, course));
            const recent = [...local.sessions.values()].filter(row => row.course === course || !row.course)
                .sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 14);
            const days = completedDays(completedDaily(local, course));
            const pool = questionsForCourse(await available(course).catch(() => []), course);
            return {
                ...preview, course, day, week, weeklyGoal: local.weeklyGoal, streak: currentStreak(days, day), completedDays: days,
                dailyBooks: local.books, bookmarks: pool.filter(q => local.bookmarks.has(q.id)).map(q => q.id),
                wrongCount: pool.filter(q => (local.progress[q.id]?.wrong || 0) > 0).length,
                analysedAttempts: local.analysed.size, analysedAt: null, topics: weakTopics(pool, local.progress),
                daily: daily ? summarize(daily) : null, recent: recent.map(summarize), ...weeklyRanks(uid, course, day, week),
            };
        },
        async options(course: LearningCourse = 'olevel') {
            const today = local.sessions.get(dailyId(indiaDay(), course));
            const pool = await available(course);
            return {
                ...preview, course, books: course === 'olevel' ? local.books : [],
                bookOptions: course === 'olevel' ? OLE_LEVEL_SUBJECTS.map(({ id, label }) => ({
                    id, label, count: questionsForCourse(pool, course, [id]).length,
                })) : [],
                todayBooks: today?.books ?? null,
            };
        },
        setBooks(books: DailyBooks) {
            local.books = books;
            return { ...preview, books, lockedForToday: local.sessions.has(dailyId(indiaDay(), 'olevel')) };
        },
        async start(kind: PracticeSession['kind'], course?: LearningCourse) {
            const day = indiaDay(), scope = kind === 'daily' ? course || 'olevel' : course;
            const id = kind === 'daily' ? dailyId(day, scope ?? 'olevel') : kind + '_' + randomUUID();
            const existing = local.sessions.get(id);
            if (existing) return { ...publicSession(existing), ...preview };
            const pool = await available(scope);
            await analyse(local, uid, token, pool);
            const resumed = local.sessions.get(id);
            if (resumed) return { ...publicSession(resumed), ...preview };
            const books = kind === 'daily' && scope === 'olevel' ? local.books : undefined;
            const eligible = scope ? questionsForCourse(pool, scope, books) : pool;
            if (kind === 'daily' && eligible.length < 10) {
                return { ...preview, needsQuestions: true as const, available: eligible.length, required: 10, course: scope, ...(books && { books }) };
            }
            const recent = new Set([...local.sessions.values()]
                .filter(row => row.day >= indiaDay(Date.now() - 7 * 86_400_000))
                .flatMap(row => row.questions.map(question => question.id)));
            const seed = [uid, day, scope].join(':');
            const questions = kind === 'daily'
                ? chooseScopedDailyQuestions(eligible, [], local.progress, recent, seed, 10,
                    question => scope === 'ccc' ? question.testId : questionBook(question) || '')
                : chooseDailyQuestions(eligible.filter(q => kind === 'wrong' ? (local.progress[q.id]?.wrong || 0) > 0 : local.bookmarks.has(q.id)), local.progress, seed, 20);
            if (!questions.length) throw Error('No questions are ready for this revision yet.');
            const session: PracticeSession = {
                id, kind, day, ...(scope && { course: scope }), ...(books && { books }), questions,
                createdAt: new Date().toISOString(), answers: {}, index: 0, status: 'in_progress',
            };
            local.sessions.set(id, session);
            return { ...publicSession(session), ...preview };
        },
        review(id: string) {
            const session = local.sessions.get(id);
            return session?.status === 'completed' ? { ...publicSession(session), ...preview } : null;
        },
        update(id: string, raw: unknown, index: number, submit: boolean, course?: LearningCourse) {
            const session = local.sessions.get(id);
            if (!session || (course && course !== session.course)) throw Error('Practice session not found.');
            if (session.status === 'completed') return { ...publicSession(session), ...preview };
            const answers = validateAnswers(session, raw);
            if (!Number.isInteger(index) || index < 0 || index >= session.questions.length) throw Error('Invalid question position.');
            if (submit && !Object.keys(answers).length) throw Error('Answer at least one question before finishing practice.');
            session.answers = answers;
            session.index = index;
            if (submit) {
                const now = new Date().toISOString();
                for (const question of session.questions) {
                    if (answers[question.id]) recordPreviewAnswer(local.progress, question, answers[question.id], now);
                }
                session.score = gradeSession(session, answers);
                session.completedAt = now;
                session.status = 'completed';
            }
            return { ...publicSession(session), ...preview };
        },
        async sync(course?: LearningCourse) {
            await analyse(local, uid, token, await available(course));
            return { ...preview, analysed: local.analysed.size, remaining: 0 };
        },
        async preference(body: { action: string; weeklyGoal?: unknown; questionId?: unknown; saved?: unknown }) {
            if (body.action === 'goal') {
                if (body.weeklyGoal !== 3 && body.weeklyGoal !== 5 && body.weeklyGoal !== 7) throw Error('Choose a weekly goal.');
                local.weeklyGoal = body.weeklyGoal;
            } else {
                const id = body.questionId;
                if (typeof id !== 'string' || !(await available()).some(q => q.id === id)) {
                    throw Error('This question is not available to save.');
                }
                if (body.saved === true) local.bookmarks.add(id);
                else local.bookmarks.delete(id);
            }
            return { ...preview, success: true };
        },
    };
}
