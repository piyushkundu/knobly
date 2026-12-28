'use client';

import type { KnoblyApp } from '@/types/app';
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { motion } from 'framer-motion';
import AppCard from './AppCard';

interface AppGridProps {
    apps: KnoblyApp[];
    favourites: string[];
    activeNav: string;
    performanceMode: boolean;
    layoutMode?: string;
    smoothLayout?: boolean;
    onAppClick: (app: KnoblyApp) => void;
    onAppContextMenu: (e: React.MouseEvent, app: KnoblyApp) => void;
    pinned?: string[];
    minimal?: boolean;
    arranging?: boolean;
    onMove?: (from: string, to: string) => void;
}

export default function AppGrid({ apps, favourites, activeNav, performanceMode, onAppClick, onAppContextMenu,
    minimal, pinned = [], arranging = false, onMove, layoutMode, smoothLayout = false }: AppGridProps) {
    const [now, setNow] = useState<number | null>(null);
    const [notice, setNotice] = useState('');
    // Restrict layout measurements to actual moves and layout changes, not clock ticks.
    const layoutKey = smoothLayout ? [layoutMode, arranging, ...apps.map(app => app.id)].join(':') : '';
    const grid = useRef<HTMLDivElement>(null);
    const drag = useRef<{ from: string; target: HTMLElement | null; pointerId: number } | null>(null);

    useEffect(() => {
        const refreshClock = () => setNow(Date.now());
        const initial = setTimeout(refreshClock, 0);
        const interval = setInterval(refreshClock, 60_000);
        return () => { clearTimeout(initial); clearInterval(interval); };
    }, []);

    function cancel() {
        drag.current?.target?.removeAttribute('data-drop');
        grid.current?.querySelector('[data-drag]')?.removeAttribute('data-drag');
        drag.current = null;
    }
    if (!arranging && notice) setNotice('');
    useEffect(() => cancel, [arranging, activeNav]);

    function begin(event: PointerEvent<HTMLButtonElement>, id: string) {
        if (event.button !== 0 || !event.isPrimary || drag.current) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { from: id, target: null, pointerId: event.pointerId };
        event.currentTarget.closest('[data-app]')?.setAttribute('data-drag', 'true');
    }

    function target(event: PointerEvent<HTMLButtonElement>) {
        const source = drag.current;
        if (!source || source.pointerId !== event.pointerId) return;
        const scroller = grid.current?.closest('.kd-content');
        const bounds = scroller?.getBoundingClientRect();
        if (scroller && bounds) {
            if (event.clientY < bounds.top + 36) scroller.scrollTop -= 14;
            if (event.clientY > bounds.bottom - 36) scroller.scrollTop += 14;
        }
        const item = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>('[data-app]');
        source.target?.removeAttribute('data-drop');
        source.target = item && grid.current?.contains(item) && item.dataset.app !== source.from ? item : null;
        source.target?.setAttribute('data-drop', 'true');
    }

    function move(from: string, to?: string) {
        if (!to || to === from) return;
        if (pinned.includes(from) !== pinned.includes(to)) {
            setNotice('Pinned apps stay at the top. Change the pin first.');
            return;
        }
        onMove?.(from, to);
        setNotice((apps.find(app => app.id === from)?.name || 'App') + ' moved.');
    }

    function finish(event: PointerEvent<HTMLButtonElement>) {
        if (!drag.current || event.pointerId !== drag.current.pointerId) return;
        target(event);
        const { from, target: destination } = drag.current;
        cancel();
        move(from, destination?.dataset.app);
    }

    if (!apps.length) return <p className="kd-empty">No apps found</p>;
    return <>
        {arranging && <div className="kd-help" role="status">
            {notice || 'Drag a handle to reorder. Use arrows to move one place. Right-click or hold an icon for more options.'}
        </div>}
        <div ref={grid} className="kd-grid" data-editing={arranging} data-enter={performanceMode && !arranging} key={activeNav + '-grid'}>
            {apps.map((app, index) => {
                const age = now === null || !app.created_at ? -1 : now - new Date(app.created_at).getTime();
                const fixed = pinned.includes(app.id);
                const canMove = (offset: number) => !!apps[index + offset] && fixed === pinned.includes(apps[index + offset].id);
                return <motion.div key={app.id} data-app={app.id}
                    layout={smoothLayout ? 'position' : false} layoutDependency={layoutKey}
                    transition={{ layout: { duration: .32, ease: [.22,.78,.22,1] } }}>
                    <AppCard app={app} minimal={minimal} isFavourite={favourites.includes(app.id)} isNew={age >= 0 && age < 3 * 86400000}
                        activeNav={activeNav} pinned={fixed}
                        onClick={() => { if (!arranging) onAppClick(app); }}
                        onContextMenu={e => onAppContextMenu(e, app)} />
                    {arranging && <div className="kd-movers">
                        <button aria-label={'Move ' + app.name + ' earlier'} disabled={!canMove(-1)}
                            onClick={() => move(app.id, apps[index-1]?.id)}>←</button>
                        <button className="kd-grip" aria-label={'Drag ' + app.name + ' to reorder'} title="Drag to move"
                            onPointerDown={e => begin(e, app.id)} onPointerMove={target} onPointerUp={finish}
                            onPointerCancel={cancel} onLostPointerCapture={cancel} onContextMenu={e=>e.preventDefault()}
                            onKeyDown={event => {
                                if (event.key === 'Escape') cancel();
                                if (!event.key.startsWith('Arrow')) return;
                                event.preventDefault();
                                const offset = event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 1;
                                move(app.id, apps[index + offset]?.id);
                            }}>
                            <svg viewBox="0 0 16 12" width="18" height="16" fill="currentColor" aria-hidden>
                                {[3,8,13].map(x => <g key={x}><circle cx={x} cy="3.5" r="1.45"/><circle cx={x} cy="8.5" r="1.45"/></g>)}
                            </svg>
                        </button>
                        <button aria-label={'Move ' + app.name + ' later'} disabled={!canMove(1)}
                            onClick={() => move(app.id, apps[index+1]?.id)}>→</button>
                    </div>}
                </motion.div>;
            })}
        </div>
    </>;
}
