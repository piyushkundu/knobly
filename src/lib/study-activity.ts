// Only store public study paths. Never persist search terms, test IDs or answers.
export type StudyLog = { last: string; days: Record<string, number>; goal: number; localDays?: Record<string, number>; device?: string };
export const studyKey = (uid?: string) => 'knobly-study-v1:' + (uid || 'guest');

export function studyDay(now: Date) {
    return [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-');
}

export function studyPath(path: string) {
    return /^\/(?:html|web-design|python|python-lab|web-compiler|c-lab|terminal|iot|ccc|olevel|it-tools|mcq|notes|typing|shortcuts|cybersecurity|syllabus|practice)(?:\/[a-z0-9-]+)*(?:#[a-z0-9-]+)?$/i.test(path);
}

export function parseLog(raw: string | null): StudyLog {
    const log: StudyLog = { last: '', days: {}, goal: 15 };
    try {
        const saved = JSON.parse(raw || '{}');
        if (typeof saved.device === 'string' && /^[a-f0-9-]{36}$/.test(saved.device)) {
            log.device = saved.device;
            log.localDays = {};
            for (const [key, value] of Object.entries(saved.localDays || {})) {
                if (/^\d{4}-\d{2}-\d{2}$/.test(key) && typeof value === 'number' && value >= 0) log.localDays[key] = value;
            }
        }
        if (typeof saved.last === 'string' && studyPath(saved.last)) log.last = saved.last;
        if ([5, 10, 15, 20, 30, 45, 60].includes(saved.goal)) log.goal = saved.goal;
        for (const [key, value] of Object.entries(saved.days || {})) {
            if (/^\d{4}-\d{2}-\d{2}$/.test(key) && typeof value === 'number' && value >= 0) log.days[key] = value;
        }
    } catch { /* Recover from interrupted writes. */ }
    return log;
}

export function readLog(key: string) {
    try { return parseLog(localStorage.getItem(key)); } catch { return parseLog(null); }
}

export function streak(days: StudyLog['days'], today: Date) {
    const date = new Date(today);
    date.setHours(12, 0, 0, 0);
    if (!(days[studyDay(date)] >= 60)) date.setDate(date.getDate() - 1);
    let count = 0;
    while (days[studyDay(date)] >= 60) {
        count++;
        date.setDate(date.getDate() - 1);
    }
    return count;
}
