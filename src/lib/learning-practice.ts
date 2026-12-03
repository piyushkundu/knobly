import {
    LEARNING_COURSE_LABELS, OLE_LEVEL_SUBJECTS, learningCourse, learningSubject,
    type LearningCourse, type LearningSubject,
} from './learning-courses';

export interface PracticeOption { id: string; text: string }
export interface PracticeQuestion {
    id: string; text: string; testId: string; testTitle: string; category: string; topic: string;
    options: PracticeOption[]; correctOptionId: string; explanation?: string; reason?: string;
}
export interface QuestionProgress { seen: number; wrong: number; correct: number; lastSeen: string; lastWrong?: string }
export type QuestionProgressMap = Record<string, QuestionProgress>;
export interface PracticeSession {
    id: string; kind: 'daily' | 'wrong' | 'bookmarks'; day: string; createdAt: string;
    questions: PracticeQuestion[]; answers: Record<string, string>; index: number;
    status: 'in_progress' | 'completed'; score?: number; completedAt?: string;
    preference?: DailyPreference;
    fallbackPreference?: DailyPreference;
    course?: LearningCourse;
    books?: DailyBooks;
}
export interface LearningProfile {
    weeklyGoal?: number; bookmarks?: string[]; questionProgress?: QuestionProgressMap;
    analysedAttempts?: string[]; completedDays?: string[]; analysedAt?: string;
    dailyPreference?: DailyPreference;
    dailyBooks?: DailyBooks;
    completedDaysByCourse?: Partial<Record<LearningCourse, string[]>>;
}

export type DailyBooks = LearningSubject[];

export const DEFAULT_DAILY_BOOKS: DailyBooks = OLE_LEVEL_SUBJECTS.map(subject => subject.id);

export function parseDailyBooks(value: unknown): DailyBooks | null {
    if (!Array.isArray(value) || !value.length || value.length > DEFAULT_DAILY_BOOKS.length) return null;
    const selected = new Set(value);
    const books = DEFAULT_DAILY_BOOKS.filter(book => selected.has(book));
    return books.length === value.length ? books : null;
}

export function questionBook(question: PracticeQuestion) {
    return learningSubject(question.category, question.testTitle);
}

export function dailyBooksUsed(questions: PracticeQuestion[]): DailyBooks {
    const books = new Set(questions.map(questionBook));
    return DEFAULT_DAILY_BOOKS.filter(book => books.has(book));
}

export function questionsForCourse(pool: PracticeQuestion[], course: LearningCourse, books?: DailyBooks) {
    return uniqueQuestions(pool).filter(question => {
        if (learningCourse(question.category) !== course) return false;
        const book = questionBook(question);
        return course === 'ccc' || !books || (book !== null && books.includes(book));
    });
}

export function sessionCourse(session: PracticeSession): LearningCourse | undefined {
    if (session.course === 'ccc' || session.course === 'olevel') return session.course;
    if (!session.questions.length) return undefined;
    const first = learningCourse(session.questions[0].category);
    return session.questions.every(question => learningCourse(question.category) === first) ? first : undefined;
}

export interface DailyPreference {
    mode: 'mixed' | 'course' | 'subject' | 'topic';
    course?: LearningCourse;
    subject?: string;
    topic?: string;
}

export interface DailyScopeOption {
    preference: DailyPreference;
    label: string;
    count: number;
}

export const MIXED_DAILY: DailyPreference = { mode: 'mixed' };

export function parseDailyPreference(value: unknown): DailyPreference | null {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
    const { mode, course, subject, topic } = value as Record<string, unknown>;
    if (mode === 'mixed') return MIXED_DAILY;
    if (course !== 'olevel' && course !== 'ccc') return null;
    if (mode === 'course') return { mode, course };
    const knownSubject = course === 'olevel' && typeof subject === 'string' &&
        OLE_LEVEL_SUBJECTS.some(entry => entry.id === subject);
    if (mode === 'subject') return knownSubject ? { mode, course, subject } : null;
    if (mode !== 'topic' || (subject !== undefined && !knownSubject) ||
        typeof topic !== 'string' || !topic.trim() || topic.length > 200) return null;
    const name = topic.trim().replace(/\s+/g, ' ');
    return { mode, course, ...(knownSubject ? { subject } : {}), topic: name };
}

export function sameDailyPreference(a: DailyPreference, b: DailyPreference) {
    return a.mode === b.mode && a.course === b.course && a.subject === b.subject &&
        a.topic?.toLowerCase() === b.topic?.toLowerCase();
}

export function dailyPreferenceLabel(value: DailyPreference): string {
    if (value.mode === 'mixed') return 'Mixed';
    return value.topic || OLE_LEVEL_SUBJECTS.find(entry => entry.id === value.subject)?.label ||
        (value.course ? LEARNING_COURSE_LABELS[value.course] : 'Mixed');
}

function questionScope(question: PracticeQuestion): DailyPreference[] {
    const course = learningCourse(question.category);
    const subject = learningSubject(question.category, question.testTitle);
    const scopes: DailyPreference[] = [{ mode: 'course', course }];
    if (subject) scopes.push({ mode: 'subject', course, subject });
    const topic = typeof question.topic === 'string' ? question.topic.trim().replace(/\s+/g, ' ') : '';
    if (topic && topic.length <= 200) {
        scopes.push({ mode: 'topic', course, ...(subject ? { subject } : {}), topic });
    }
    return scopes;
}

function uniqueQuestions(pool: PracticeQuestion[]) {
    return [...new Map(pool.map(question => [question.id, question])).values()];
}

export function dailyScopeOptions(pool: PracticeQuestion[]): DailyScopeOption[] {
    const questions = uniqueQuestions(pool);
    const scopes = new Map<string, DailyScopeOption>();
    for (const question of questions) {
        for (const preference of questionScope(question)) {
            const key = JSON.stringify([preference.mode, preference.course, preference.subject, preference.topic?.toLowerCase()]);
            const prior = scopes.get(key);
            if (prior) prior.count += 1;
            else scopes.set(key, { preference, label: dailyPreferenceLabel(preference), count: 1 });
        }
    }
    return [
        { preference: MIXED_DAILY, label: dailyPreferenceLabel(MIXED_DAILY), count: questions.length },
        ...[...scopes.values()].sort((a, b) => a.label.localeCompare(b.label)),
    ];
}

export function questionsInDailyScope(pool: PracticeQuestion[], preference: DailyPreference) {
    const questions = uniqueQuestions(pool);
    return preference.mode === 'mixed' ? questions : questions.filter(question =>
        questionScope(question).some(scope => sameDailyPreference(scope, preference)));
}

export function relatedDailyFallback(pool: PracticeQuestion[], preference: DailyPreference, size = 10): DailyScopeOption | null {
    if (preference.mode === 'mixed' || preference.mode === 'course') return null;
    const parents: DailyPreference[] = [];
    if (preference.mode === 'topic' && preference.subject) {
        parents.push({ mode: 'subject', course: preference.course, subject: preference.subject });
    }
    parents.push({ mode: 'course', course: preference.course });
    for (const parent of parents) {
        const count = questionsInDailyScope(pool, parent).length;
        if (count >= size) return { preference: parent, label: dailyPreferenceLabel(parent), count };
    }
    return null;
}
export const indiaDay = (time: number = Date.now()) => new Date(time + 19_800_000).toISOString().slice(0, 10);
export function weekOf(day: string): string {
    const date = new Date(day + 'T00:00:00Z');
    date.setUTCDate(date.getUTCDate() - (date.getUTCDay() + 6) % 7);
    return date.toISOString().slice(0, 10);
}
export function currentStreak(days: string[], today: string): number {
    const saved = new Set(days);
    let date = new Date(today + 'T00:00:00Z'), count = 0;
    if (!saved.has(today)) date = new Date(date.getTime() - 86_400_000);
    while (saved.has(date.toISOString().slice(0, 10))) { count++; date = new Date(date.getTime() - 86_400_000); }
    return count;
}
function hash(value: string): number {
    let result = 2166136261;
    for (let i = 0; i < value.length; i++) result = Math.imul(result ^ value.charCodeAt(i), 16777619);
    return result >>> 0;
}

export function chooseScopedDailyQuestions(
    primary: PracticeQuestion[], related: PracticeQuestion[], progress: QuestionProgressMap,
    recent: ReadonlySet<string>, seed: string, size = 10, groupBy?: (question: PracticeQuestion) => string,
) {
    const seeded = (a: PracticeQuestion, b: PracticeQuestion) => hash(seed + a.id) - hash(seed + b.id) || a.id.localeCompare(b.id);
    const recentlySeen = (a: PracticeQuestion, b: PracticeQuestion) => Number(recent.has(a.id)) - Number(recent.has(b.id));
    const oldestSeen = (a: PracticeQuestion, b: PracticeQuestion) =>
        (progress[a.id]?.lastSeen || '').localeCompare(progress[b.id]?.lastSeen || '');
    const spaced = (a: PracticeQuestion, b: PracticeQuestion) =>
        recentlySeen(a, b) || oldestSeen(a, b) || (progress[a.id]?.seen || 0) - (progress[b.id]?.seen || 0) || seeded(a, b);
    const candidates = uniqueQuestions(primary);
    const chosen: PracticeQuestion[] = candidates
        .filter(question => (progress[question.id]?.wrong || 0) > 0)
        .sort((a, b) => recentlySeen(a, b) || progress[b.id].wrong - progress[a.id].wrong || oldestSeen(a, b) || seeded(a, b))
        .slice(0, Math.min(3, size))
        .map(question => ({ ...question, reason: 'Revision: previously answered incorrectly' }));
    const ids = new Set(chosen.map(question => question.id));
    const add = (source: PracticeQuestion[], reason: string) => {
        const available = source.filter(question => !ids.has(question.id)).sort(spaced);
        for (const question of available.slice(0, size - chosen.length)) {
            chosen.push({ ...question, reason: reason + question.topic });
            ids.add(question.id);
        }
    };
    if (groupBy) {
        const groups = new Set(chosen.map(groupBy));
        const representative: PracticeQuestion[] = [];
        for (const question of [...candidates].sort(spaced)) {
            const key = groupBy(question);
            if (groups.has(key)) continue;
            representative.push(question);
            groups.add(key);
        }
        add(representative, 'Practice: ');
    }
    add(candidates, 'Practice: ');
    add(uniqueQuestions(related), 'Related practice: ');
    return chosen.sort(seeded);
}

export function chooseDailyQuestions(pool: PracticeQuestion[], progress: QuestionProgressMap, seed: string, size = 10): PracticeQuestion[] {
    const unique = [...new Map(pool.map(q => [q.id, q])).values()];
    const testIds = [...new Set(unique.map(q => q.testId))];
    const chosen: PracticeQuestion[] = [], ids = new Set<string>();
    const seeded = (a: PracticeQuestion, b: PracticeQuestion) => hash(seed + a.id) - hash(seed + b.id) || a.id.localeCompare(b.id);
    const add = (question: PracticeQuestion, reason: string) => {
        if (chosen.length < size && !ids.has(question.id)) { chosen.push({ ...question, reason }); ids.add(question.id); }
    };
    // Frequent mistakes get a revision allocation without consuming every slot.
    const mistakes = unique.filter(q => progress[q.id]?.wrong > 0).sort((a, b) =>
        progress[b.id].wrong - progress[a.id].wrong ||
        progress[b.id].wrong / progress[b.id].seen - progress[a.id].wrong / progress[a.id].seen || seeded(a, b)
    );
    let revisions = 0;
    for (const question of mistakes) {
        if (revisions >= Math.min(4, size)) break;
        const represented = new Set([...chosen.map(q => q.testId), question.testId]);
        // Reserve enough slots for other tests, even when all frequent errors
        // come from the same subject and there are exactly ten active tests.
        if (testIds.length <= size && chosen.length + 1 + testIds.length - represented.size > size) continue;
        add(question, 'Revision: previously answered incorrectly'); revisions++;
    }
    // Represent every eligible active test when there are enough daily slots.
    const tests = testIds.sort((a, b) => hash(seed + a) - hash(seed + b));
    for (const testId of tests) {
        if (chosen.some(q => q.testId === testId)) continue;
        const candidates = unique.filter(q => q.testId === testId).sort((a, b) =>
            (progress[a.id]?.seen || 0) - (progress[b.id]?.seen || 0) || seeded(a, b));
        if (candidates[0]) add(candidates[0], 'Mixed practice: ' + candidates[0].testTitle);
    }
    unique.sort((a, b) => (progress[a.id]?.seen || 0) - (progress[b.id]?.seen || 0) || seeded(a, b))
        .forEach(q => add(q, progress[q.id]?.seen ? 'Spaced revision' : 'Fresh practice'));
    return chosen.sort(seeded);
}
export function publicSession(session: PracticeSession) {
    return { ...session, questions: session.questions.map(({ correctOptionId, explanation, ...question }) =>
        session.status === 'completed' ? { ...question, correctOptionId, explanation } : question) };
}
export function validateAnswers(session: PracticeSession, value: unknown): Record<string, string> {
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error('Invalid answers');
    const result: Record<string, string> = {};
    for (const [id, answer] of Object.entries(value)) {
        const question = session.questions.find(q => q.id === id);
        if (!question || typeof answer !== 'string' || !question.options.some(option => option.id === answer)) throw Error('Invalid answer choice');
        result[id] = answer;
    }
    return result;
}
export function gradeSession(session: PracticeSession, answers: Record<string, string>) {
    return session.questions.filter(question => answers[question.id] === question.correctOptionId).length;
}
export function weakTopics(pool: PracticeQuestion[], progress: QuestionProgressMap) {
    const topics = new Map<string, { topic: string; testId: string; category: string; seen: number; wrong: number; correct: number }>();
    for (const question of pool) {
        const p = progress[question.id]; if (!p?.seen) continue;
        const key = question.testId + ':' + question.topic;
        const row = topics.get(key) || { topic: question.topic, testId: question.testId, category: question.category, seen: 0, wrong: 0, correct: 0 };
        row.seen += p.seen; row.wrong += p.wrong; row.correct += p.correct; topics.set(key, row);
    }
    return [...topics.values()].map(row => ({ ...row, accuracy: Math.round(row.correct / row.seen * 100) }))
        .sort((a, b) => a.accuracy - b.accuracy || b.wrong - a.wrong).slice(0, 8);
}
