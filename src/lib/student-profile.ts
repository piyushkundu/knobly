import { studyPath } from './study-activity';

export type StudentProfile = {
    name?: string; photo?: string; course?: string; institute?: string; session?: string; bio?: string;
    notes?: string; favourites?: string[]; goal?: number; last?: string;
    lessons?: Record<string, boolean>;
};
export type Counters = Record<string, number>;
export const pictures = ['initial', 'mascot', 'robot', 'world', 'account'];
export const subjects = ['O Level', 'CCC', 'Web Design', 'JavaScript', 'Python', 'IoT', 'IT Tools', 'Cyber Security', 'AI'];
export const profileKey = (uid: string) => 'knobly-profile-v1:' + uid;

export function profilePicture(photo: string | undefined, original: string | null) {
    if (!photo || photo === 'account') return original;
    if (photo === 'initial') return null;
    if (photo === 'mascot') return '/knobly/portrait.webp';
    if (photo === 'robot' || photo === 'world') return '/knobly/icons/' + photo + '.webp';
    return photo.startsWith('data:image/jpeg;base64,/9j/') ? photo : null;
}

function object(value: unknown): value is Record<string, unknown> {
    return !!value && typeof value === 'object' && !Array.isArray(value);
}

export function validProfile(value: unknown): value is StudentProfile {
    if (!object(value)) return false;
    return Object.entries(value).every(([field, v]) => {
        switch (field) {
            case 'name': return typeof v === 'string' && !!v.trim() && v.length <= 50;
            case 'bio': return typeof v === 'string' && v.length <= 160;
            case 'institute': return typeof v === 'string' && v.length <= 90;
            case 'session': return typeof v === 'string' && v.length <= 32;
            case 'course': return typeof v === 'string' && (!v || subjects.includes(v));
            case 'notes': return typeof v === 'string' && v.length <= 30000;
            case 'photo': return typeof v === 'string' && (pictures.includes(v) ||
                (v.length <= 150000 && /^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(v)));
            case 'goal': return typeof v === 'number' && [5,10,15,20,30,45,60].includes(v);
            case 'last': return typeof v === 'string' && v.length < 400 && studyPath(v);
            case 'favourites': return Array.isArray(v) && v.length <= 250 &&
                v.every(id => typeof id === 'string' && /^[\w-]{1,100}$/.test(id));
            case 'lessons': return object(v) && Object.keys(v).length <= 500 && Object.entries(v)
                .every(([id, flag]) => /^(css|javascript|w3css):[\w-]{1,100}$/.test(id) && typeof flag === 'boolean');
            default: return false;
        }
    });
}

export function validCounters(value: unknown): value is Counters {
    return object(value) && Object.keys(value).length <= 3660 && Object.entries(value).every(([day, count]) =>
        /^\d{4}-\d{2}-\d{2}$/.test(day) && typeof count === 'number' && Number.isFinite(count) && count >= 0 && count <= 86400);
}

// A retry sends the same device totals. Only time above that device's previous high-water mark counts.
export function combineTime(days: Counters, checkpoint: Counters, incoming: Counters) {
    const totals = { ...days }, seen = { ...checkpoint };
    for (const [day, seconds] of Object.entries(incoming)) {
        const extra = seconds - (seen[day] || 0);
        if (extra > 0) {
            totals[day] = Math.min(86400, (totals[day] || 0) + extra);
            seen[day] = seconds;
        }
    }
    return { totals, seen };
}

export function mergeProfile(before: StudentProfile, patch: StudentProfile): StudentProfile {
    return { ...before, ...patch, ...(patch.lessons ? { lessons: { ...before.lessons, ...patch.lessons } } : {}) };
}