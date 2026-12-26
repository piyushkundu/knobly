'use client';

import { updateStudent } from '@/components/apps/StudentSync';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { readLog, studyDay, studyKey, studyPath } from '@/lib/study-activity';

export default function StudyTracker() {
    const path = usePathname();
    const { user, loading } = useAuth();
    const key = studyKey(user?.uid);
    useEffect(() => {
        if (loading || !path || !studyPath(path)) return;
        // Count foreground study time only. A minute of reading needs no scrolling.
        let tick = Date.now();
        let activeUntil = tick + 120000;
        let visible = !document.hidden && document.hasFocus();
        const save = () => {
            const now = Date.now();
            const seconds = visible ? Math.max(0, Math.min(20, (Math.min(activeUntil, now) - tick) / 1000)) : 0;
            tick = now;
            if (!visible) return;
            const log = readLog(key);
            const current = location.pathname === path && studyPath(path + location.hash) ? path + location.hash : path;
            if (log.last === current && seconds === 0) return;
            const day = studyDay(new Date(now));
            const changed = log.last !== current;
            log.last = current;
            if (seconds && log.localDays) log.localDays[day] = Math.min(86400, (log.localDays[day] || 0) + seconds);
            if (seconds) log.days[day] = (log.days[day] || 0) + seconds;
            try { localStorage.setItem(key, JSON.stringify(log)); if (user && changed) updateStudent(user.uid, { last: current }); } catch { /* Storage disabled */ }
        };
        const resume = () => {
            if (Date.now() > activeUntil) tick = Date.now();
            activeUntil = Date.now() + 120000;
        };
        const foreground = () => {
            save();
            visible = !document.hidden && document.hasFocus();
            if (visible) { resume(); save(); }
        };
        save();
        const timer = window.setInterval(save, 15000);
        const activity = ['pointerdown', 'keydown', 'scroll'];
        activity.forEach(event => window.addEventListener(event, resume, true));
        window.addEventListener('focus', foreground);
        window.addEventListener('blur', foreground);
        window.addEventListener('pagehide', save);
        window.addEventListener('hashchange', save);
        document.addEventListener('visibilitychange', foreground);
        return () => {
            save();
            clearInterval(timer);
            activity.forEach(event => window.removeEventListener(event, resume, true));
            window.removeEventListener('focus', foreground);
            window.removeEventListener('blur', foreground);
            window.removeEventListener('pagehide', save);
            window.removeEventListener('hashchange', save);
            document.removeEventListener('visibilitychange', foreground);
        };
    }, [path, loading, key, user]);
    return null;
}
