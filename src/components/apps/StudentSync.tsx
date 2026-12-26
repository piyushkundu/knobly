'use client';
import { useEffect, useMemo, useSyncExternalStore } from 'react';
import { useAuth } from '@/context/AuthContext';
import { readLog, studyKey, studyPath } from '@/lib/study-activity';
import { mergeProfile, profileKey, validCounters, validProfile, type StudentProfile } from '@/lib/student-profile';

type Cache = { data: StudentProfile; pending: StudentProfile };
const changed = 'knobly-profile-change';
const retry = 'knobly-sync-now';
const statusEvent = 'knobly-sync-status';
const statuses = new Map<string, string>();
const empty = () => '';
function read(uid: string) {
    try { return uid ? localStorage.getItem(profileKey(uid)) || '' : ''; } catch { return ''; }
}
function parse(raw: string): Cache {
    try {
        const stored = JSON.parse(raw);
        if (validProfile(stored.data) && validProfile(stored.pending)) return stored;
    } catch { /* New account or cleared cache. */ }
    return { data: {}, pending: {} };
}
function subscribe(notify: () => void) {
    const events = ['storage', changed, statusEvent];
    events.forEach(e => window.addEventListener(e, notify));
    return () => events.forEach(e => window.removeEventListener(e, notify));
}
function status(uid: string, text: string) {
    statuses.set(uid, text);
    window.dispatchEvent(new Event(statusEvent));
}

export function useStudent(uid = '') {
    const raw = useSyncExternalStore(subscribe, () => read(uid), empty);
    return useMemo(() => parse(raw).data, [raw]);
}

export function useSyncStatus(uid: string) {
    return useSyncExternalStore(subscribe, () => statuses.get(uid) || 'Syncing…', empty);
}
export const retrySync = () => window.dispatchEvent(new Event(retry));

export function updateStudent(uid: string, patch: StudentProfile) {
    if (!uid || !validProfile(patch)) return false;
    try {
        const stored = parse(read(uid));
        const data = mergeProfile(stored.data, patch);
        if (!validProfile(data)) throw Error('Invalid profile');
        localStorage.setItem(profileKey(uid), JSON.stringify({ data, pending: mergeProfile(stored.pending, patch) }));
        status(uid, 'Saved on this device · Sync pending');
        window.dispatchEvent(new Event(changed));
        return true;
    } catch {
        status(uid, 'Could not save on this device');
        return false;
    }
}

export default function StudentSync() {
    const { user } = useAuth();
    useEffect(() => {
        if (!user) return;
        const uid = user.uid, key = studyKey(uid);
        let disposed = false, running = false, again = false;
        let timer: ReturnType<typeof setTimeout>;
        const sync = async () => {
            if (disposed) return;
            if (running) { again = true; return; }
            running = true;
            try {
                const log = readLog(key);
                const patch = parse(read(uid)).pending;
                if (!log.device) {
                    log.device = crypto.randomUUID();
                    log.localDays = { ...log.days };
                    localStorage.setItem(key, JSON.stringify(log));
                    if (log.last && !patch.last && log.last.length < 400 && studyPath(log.last)) patch.last = log.last;
                    if (log.goal !== 15 && !patch.goal) patch.goal = log.goal;
                    if (Object.keys(patch).length) {
                        const stored = parse(read(uid));
                        localStorage.setItem(profileKey(uid), JSON.stringify({ ...stored, pending: patch }));
                    }
                }
                status(uid, 'Syncing…');
                const token = await user.getIdToken();
                if (disposed) return;
                const response = await fetch('/api/account/profile', {
                    method: 'POST', cache: 'no-store', signal: AbortSignal.timeout(16000),
                    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
                    body: JSON.stringify({ device: log.device, patch, time: log.localDays || {} }),
                });
                if (!response.ok) throw Error('Sync unavailable');
                const { profile, days, seen } = await response.json();
                if (disposed) return;
                if (!validProfile(profile) || !validCounters(days) || !validCounters(seen)) throw Error('Invalid sync response');
                const current = readLog(key);
                if (current.device !== log.device) return;
                // Preserve typing, lesson changes and time recorded while the request was in flight.
                const pending = parse(read(uid)).pending;
                for (const field of Object.keys(patch) as (keyof StudentProfile)[]) {
                    if (JSON.stringify(pending[field]) === JSON.stringify(patch[field])) delete pending[field];
                }
                const data = mergeProfile(profile, pending);
                current.days = days;
                for (const [day, value] of Object.entries(current.localDays || {})) {
                    current.days[day] = (days[day] || 0) + Math.max(0, value - (seen[day] || 0));
                }
                current.last = data.last || current.last;
                current.goal = data.goal || current.goal;
                localStorage.setItem(key, JSON.stringify(current));
                localStorage.setItem(profileKey(uid), JSON.stringify({ data, pending }));
                status(uid, Object.keys(pending).length ? 'Sync pending' : 'Synced to your account');
            } catch {
                if (!disposed) status(uid, 'Sync unavailable · Device only');
            } finally {
                running = false;
                if (again && !disposed) { again = false; queue(); }
            }
        };
        const queue = () => { clearTimeout(timer); timer = setTimeout(sync, 850); };
        const onStorage = (e: StorageEvent) => {
            if (e.key === profileKey(uid) && Object.keys(parse(e.newValue || '').pending).length) queue();
        };
        const hide = () => { if (document.hidden && readLog(key).last) void sync(); };
        const interval = setInterval(() => {
            if (!document.hidden && (readLog(key).last || Object.keys(parse(read(uid)).pending).length)) void sync();
        }, 90000);
        window.addEventListener(changed, queue);
        window.addEventListener(retry, sync);
        window.addEventListener('online', sync);
        window.addEventListener('focus', queue);
        window.addEventListener('storage', onStorage);
        document.addEventListener('visibilitychange', hide);
        void sync();
        return () => {
            disposed = true;
            clearInterval(interval);
            clearTimeout(timer);
            window.removeEventListener(changed, queue);
            window.removeEventListener(retry, sync);
            window.removeEventListener('online', sync);
            window.removeEventListener('focus', queue);
            window.removeEventListener('storage', onStorage);
            document.removeEventListener('visibilitychange', hide);
        };
    }, [user]);
    return null;
}