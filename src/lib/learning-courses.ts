export type LearningCourse = 'olevel' | 'ccc';
export type LearningSubject = 'it-tools' | 'web-design' | 'python' | 'iot';

export const LEARNING_COURSE_LABELS: Record<LearningCourse, string> = {
    olevel: 'O Level',
    ccc: 'CCC',
};

export const OLE_LEVEL_SUBJECTS = [
    { id: 'it-tools', label: 'IT Tools', href: '/it-tools' },
    { id: 'web-design', label: 'Web Design', href: '/web-design' },
    { id: 'python', label: 'Python', href: '/python' },
    { id: 'iot', label: 'IoT', href: '/iot' },
] as const satisfies ReadonlyArray<{ id: LearningSubject; label: string; href: string }>;

function normalise(value?: string | null) {
    return typeof value === 'string'
        ? value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
        : '';
}

export function learningCourse(category?: string | null): LearningCourse {
    return /^(?:nielit )?(?:ccc(?: |$)|course on computer concepts$)/.test(normalise(category)) ? 'ccc' : 'olevel';
}

function identifySubject(value: string): LearningSubject | null {
    if (/\b(?:iot|internet of things|m4 r5)\b/.test(value)) return 'iot';
    if (/\b(?:python|m3 r5)\b/.test(value)) return 'python';
    if (/\b(?:web design|web designing|html|css|javascript|m2 r5)\b/.test(value)) return 'web-design';
    if (/\b(?:it tools|information technology tools|m1 r5)\b/.test(value)) return 'it-tools';
    return null;
}

export function learningSubject(category?: string | null, title?: string | null): LearningSubject | null {
    if (learningCourse(category) === 'ccc') return null;
    return identifySubject(normalise(category)) ?? identifySubject(normalise(title));
}

type CompletedAttempt = {
    test_id?: string;
    submitted_at?: string;
    started_at?: string;
    score: number;
    total_marks: number;
    accuracy: number;
};

export function learningProgressSummary(attempts: readonly CompletedAttempt[]) {
    const firstByTest = new Map<string, CompletedAttempt>();
    const ordered = [...attempts].sort((a, b) =>
        (a.submitted_at || a.started_at || '').localeCompare(b.submitted_at || b.started_at || ''));
    let best = 0;
    for (const attempt of ordered) {
        if (attempt.test_id && !firstByTest.has(attempt.test_id)) firstByTest.set(attempt.test_id, attempt);
        if (attempt.total_marks > 0) best = Math.max(best, (attempt.score || 0) / attempt.total_marks * 100);
    }
    const comparable = [...firstByTest.values()].filter(attempt => attempt.total_marks > 0);
    const average = (getValue: (attempt: CompletedAttempt) => number) => comparable.length
        ? Math.round(comparable.reduce((sum, attempt) => sum + getValue(attempt), 0) / comparable.length)
        : null;
    return {
        completed: firstByTest.size,
        firstScore: average(attempt => (attempt.score || 0) / attempt.total_marks * 100),
        accuracy: average(attempt => attempt.accuracy || (attempt.score || 0) / attempt.total_marks * 100),
        best: attempts.some(attempt => attempt.total_marks > 0) ? Math.round(best) : null,
    };
}
