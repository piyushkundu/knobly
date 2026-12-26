'use client';

import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from 'react';

function canMove(event: PointerEvent<HTMLElement>) {
    return event.pointerType === 'mouse' && !document.body.classList.contains('low-perf-mode') && !event.currentTarget.closest?.('[data-lite=true]')
        && window.matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches;
}

// Use the fixed hit area as the reference so the button never chases its own position.
export function magneticMove(event: PointerEvent<HTMLElement>) {
    if (!canMove(event)) return;
    const box = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width - 0.5;
    const y = (event.clientY - box.top) / box.height - 0.5;
    event.currentTarget.style.setProperty('--pull', `${x * 6}px ${y * 5}px`);
}

export function releaseMagnet(event: PointerEvent<HTMLElement>) {
    event.currentTarget.style.removeProperty('--pull');
}

export function useVelocityTilt() {
    const previous = useRef<{ x: number; y: number; time: number } | null>(null);
    const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    useEffect(() => () => clearTimeout(timer.current), []);
    function reset(card: HTMLElement) {
        clearTimeout(timer.current);
        previous.current = null;
        card.style.removeProperty('--tilt');
    }
    function move(event: PointerEvent<HTMLElement>) {
        const card = event.currentTarget;
        if (!canMove(event)) return;
        const { clientX: x, clientY: y, timeStamp: time } = event;
        const last = previous.current;
        previous.current = { x, y, time };
        if (!last) return;
        const elapsed = Math.max(8, time - last.time);
        const speed = Math.hypot(x - last.x, y - last.y) / elapsed;
        const angle = Math.min(3, speed * 1.8);
        card.style.setProperty('--tilt', `${last.y - y} ${x - last.x} 0 ${angle}deg`);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => reset(card), 125);
    }
    return { onPointerMove: move, onPointerLeave: (e: PointerEvent<HTMLElement>) => {
        reset(e.currentTarget);

    } };
}

export function menuPosition(event: MouseEvent, height: number) {
    const x = Math.max(4, Math.min(event.clientX, window.innerWidth - 214));
    const y = Math.max(4, Math.min(event.clientY, window.innerHeight - height - 8));
    return { x, y, origin: `${event.clientX - x}px ${event.clientY - y}px` };
}

export function ClearRecent({ onClear, label }: { onClear: () => void; label?: string }) {
    const [holding, setHolding] = useState(false);
    const [armed, setArmed] = useState(false);
    const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    const pointer = useRef<number | null>(null);

    function cancel() {
        clearTimeout(timer.current);
        pointer.current = null;
        setHolding(false);
    }
    useEffect(() => {
        window.addEventListener('blur', cancel);
        return () => {
            window.removeEventListener('blur', cancel);
            clearTimeout(timer.current);
        };
    }, []);
    useEffect(() => {
        if (!armed) return;
        const timeout = setTimeout(() => setArmed(false), 4000);
        return () => clearTimeout(timeout);
    }, [armed]);

    return <button type="button" className="kw-clear" data-holding={holding}
        aria-label={label ? (armed?'Confirm ':'Hold to confirm ')+label : armed ? 'Confirm clearing recent apps' : 'Clear recent apps. Hold or press twice to confirm.'}
        onPointerDown={event => {
            if (!event.isPrimary || event.button !== 0) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            pointer.current = event.pointerId;
            setHolding(true);
            timer.current = setTimeout(onClear, 800);
        }}
        onPointerMove={event => {
            if (pointer.current !== event.pointerId) return;
            const rect = event.currentTarget.getBoundingClientRect();
            if (event.clientX < rect.left || event.clientX > rect.right ||
                event.clientY < rect.top || event.clientY > rect.bottom) cancel();
        }}
        onPointerUp={event => { if (event.pointerId === pointer.current) cancel(); }}
        onPointerCancel={cancel} onLostPointerCapture={cancel} onBlur={() => { cancel(); setArmed(false); }}
        onContextMenu={event => event.preventDefault()}
        onKeyDown={event => {
            if (event.repeat) event.preventDefault();
            if (event.key === 'Escape') { cancel(); setArmed(false); }
        }}
        onClick={event => {
            // Keyboard and assistive technologies can confirm without holding a key.
            if (event.detail !== 0) return;
            if (armed) onClear();
            else setArmed(true);
        }}>
        <span aria-live="polite">{label ? (armed?'Confirm':'Hold to confirm') : armed ? 'Confirm clear' : 'Hold to clear'}</span>
    </button>;
}
