'use client';

import { useEffect, useState } from 'react';
import { eligible, end, key, lastShown, previewTheme, remember } from './schedule';

type Show = typeof import('./Celebration').default;

export default function NewYearGate() {
    const [show, setShow] = useState<{ Scene: Show; preview: string | null; visit?: {index:number;wish:number} } | null>(null);
    useEffect(() => {
        const preview = previewTheme(process.env.NODE_ENV === 'development', location.hostname, location.search);
        const allowed = () => preview || (eligible(Date.now()) && eligible(Date.now(), lastShown()));
        if (!allowed()) return;
        let cancelled = false;
        let timer: number;
        let expiry: number;
        const ready = () => !document.hidden && !document.querySelector('.kd-launch, .kl-loading[data-full="true"]');

        async function start() {
            if (cancelled || !allowed()) return;
            if (!ready()) {
                if (!document.hidden) timer = window.setTimeout(start, 80);
                else document.addEventListener('visibilitychange', start, {once:true});
                return;
            }
            try {
                const {default: Scene, drawVisit} = await import('./Celebration');
                const open = () => {
                    if (cancelled || !allowed()) return;
                    if (!ready()) { timer = window.setTimeout(start, 100); return; }
                    if (!preview) {
                        remember(Date.now());
                        expiry = window.setTimeout(() => setShow(null), Math.max(0, end - Date.now()));
                    }
                    setShow({Scene, preview, visit:preview ? undefined : drawVisit()});
                };
                // Serialize the final check and write when two tabs finish loading together.
                if (!preview && navigator.locks) await navigator.locks.request(key, open);
                else open();
            } catch { /* The optional celebration must never block a lesson. */ }
        }
        timer = window.setTimeout(start, 0);
        return () => {
            cancelled = true;
            clearTimeout(timer);
            clearTimeout(expiry);
            document.removeEventListener('visibilitychange', start);
        };
    }, []);
    if (!show) return null;
    return <show.Scene preview={show.preview} visit={show.visit} onDismiss={() => setShow(null)} />;
}
