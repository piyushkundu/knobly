'use client';

import { ArrowUpRight, Clock3 } from 'lucide-react';
import type { KnoblyApp } from '@/types/app';
import { AppIcon } from './AppCard';
import { ClearRecent } from './LauncherControls';
import StudyPanel from './StudyPanel';

export default function Activity({ uid, recent, open, clear, total, favourites, hidden, uptime, visuals, dark, wallpaper }: {
    uid?: string; recent: KnoblyApp[]; open: (app: KnoblyApp) => void; clear: () => void;
    total: number; favourites: number; hidden: number; uptime: string; visuals: boolean; dark: boolean; wallpaper: string;
}) {
    return <section className="kd-content kd-activity" aria-label="Activity">
        <StudyPanel key={uid || 'guest'} uid={uid} />
        <div className="kd-history-head">
            <h2><Clock3 size={18} /> Recently opened</h2>
            {recent.length > 0 && <ClearRecent onClear={clear} />}
        </div>
        {!recent.length ? <p>Apps you open will appear here.</p> : <div className="kd-history">
            {recent.map(app => <button key={app.id} onClick={() => open(app)}>
                <AppIcon app={app}/><span><strong>{app.name}</strong><small>{app.type}</small></span>
                <ArrowUpRight size={16} />
            </button>)}
        </div>}
        <h2>Workspace overview</h2>
        <dl className="kd-overview">
            {[['Apps', total], ['Favourites', favourites], ['Hidden', hidden], ['Session', uptime],
                ['Visuals', visuals ? 'Full' : 'Reduced'], ['Theme', (dark ? 'Dark' : 'Light') + ' · ' + wallpaper]
            ].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        </dl>
    </section>;
}
