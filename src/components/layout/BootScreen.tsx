'use client';

import LoadingView from '@/components/layout/LoadingView';
import { useEffect, useRef, useState } from 'react';

let shown = false;

// The line tracks the launch transition, never downloads or third-party services.
export default function BootScreen({ ready, animate }: { ready: boolean; animate: boolean }) {
    const [done, finish] = useState(false);
    const overlay = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const root = overlay.current;
        if (!ready || !root) return;
        const word = root.querySelector('strong')!;
        const fill = root.querySelector('i')!;
        const counter = root.querySelector('small')!;
        const target = document.querySelector('.kd-wordmark .kd-brand');
        const dismiss = () => { shown = true; finish(true); };
        let frame = 0;
        const skip = shown || !animate || !target || !word.animate;
        const start = performance.now();
        const animations: Animation[] = [];
        const tick = (now: number) => {
            const t = Math.max(0, Math.min(1,(now-start)/380));
            const amount = Math.round(100 * t * (2 - t));
            fill.style.transform = 'scaleX(' + amount / 100 + ')';
            counter.textContent = amount + '%';
            if (t < 1) { frame = requestAnimationFrame(tick); return; }
            const a = word.getBoundingClientRect(), b = target!.getBoundingClientRect();
            const dx = b.left + b.width/2 - a.left - a.width/2;
            const dy = b.top + b.height/2 - a.top - a.height/2;
            const slide = word.animate([
                {transform: 'none'},
                {transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + b.width/a.width + ',' + b.height/a.height + ')'}
            ], { duration: 335, easing: 'cubic-bezier(.4,0,.16,1)', fill: 'forwards' });
            const fade = root.animate([{opacity:1},{opacity:1,offset:.55},{opacity:0}],{duration:360,fill:'forwards'});
            animations.push(slide,fade,root.querySelector('section')!.animate([{opacity:1},{opacity:0}],{duration:135,fill:'forwards'}));
            fade.onfinish = dismiss;
        };
        frame = requestAnimationFrame(skip ? dismiss : tick);
        root.addEventListener('pointerdown', dismiss);
        window.addEventListener('keydown', dismiss);
        return () => {
            cancelAnimationFrame(frame);
            animations.forEach(a => { a.onfinish = null; a.cancel(); });
            root.removeEventListener('pointerdown',dismiss);
            window.removeEventListener('keydown',dismiss);
        };
    }, [ready, animate]);
    if (done) return null;
    return <div className="kd-launch" data-waiting={!ready} aria-hidden="true" ref={overlay}>
        <strong>{[...'KNOBLY'].map((c,i) => <span key={c} style={{ animationDelay: i * 38 + 'ms' }}>{c}</span>)}</strong>
        <section><div><i /></div><small>0%</small></section>
        {!ready && <div className="kl-home-preview"><LoadingView kind="home"/></div>}
    </div>;
}
