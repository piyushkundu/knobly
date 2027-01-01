'use client';

import { Glyph } from './WorkspaceIcons';
import { useState } from 'react';
import { ShieldCheck, Bot, Youtube, SquareTerminal, CodeXml, Trophy, Newspaper, WandSparkles, Map, Keyboard, Terminal,
    ListChecks, Monitor, Palette, Braces, Wifi, NotebookText, ClipboardCheck, LockKeyhole, PanelsTopLeft, FileCode2, BookOpen, Globe, type LucideIcon } from 'lucide-react';
import { useVelocityTilt } from './LauncherControls';
import type { KnoblyApp } from '@/types/app';

const icons: Record<string, LucideIcon> = {
    security: ShieldCheck, aiweb: Bot, youtube: Youtube, 'python-lab': SquareTerminal, 'c-lab': Braces,
    'html-compiler': CodeXml, 'test-journey': Trophy, 'top10-news': Newspaper, 'topic-explainer': WandSparkles,
    'map-game': Map, 'typing-master': Keyboard, 'ubuntu-terminal': Terminal, syllabus: ListChecks, 'it-tools': Monitor,
    webdes: Palette, python: SquareTerminal, iot: Wifi, 'olevel-resources': BookOpen, notes: NotebookText, 'mock-test': ClipboardCheck, shortcuts: Keyboard,
    html: CodeXml, css: Palette, js: FileCode2, angularjs: Braces, w3css: PanelsTopLeft,
};
const symbols: Record<string, string> = {
    security: 'shield-check', aiweb: 'robot', youtube: 'youtube-logo', 'python-lab': 'terminal-window',
    'c-lab': 'brackets-curly', 'html-compiler': 'code', 'test-journey': 'trophy', 'top10-news': 'newspaper',
    'topic-explainer': 'magic-wand', 'map-game': 'map-trifold', 'typing-master': 'keyboard',
    'ubuntu-terminal': 'terminal', syllabus: 'list-checks', 'it-tools': 'desktop', webdes: 'paint-brush',
    python: 'terminal-window', iot: 'wifi-high', notes: 'notebook', 'mock-test': 'exam', shortcuts: 'keyboard',
    html: 'file-html', css: 'file-css', js: 'file-js', w3css: 'layout',
};
const brands: Record<string, string> = { python: 'python', 'python-lab': 'python', html: 'html5', css: 'css3', js: 'javascript' };

const dimensional: Record<string,string> = {
    security: 'shield', aiweb: 'robot', youtube: 'youtube', 'python-lab': 'python', 'c-lab': 'laptop',
    'html-compiler': 'web', 'test-journey': 'trophy', 'top10-news': 'paper', 'topic-explainer': 'brain',
    'map-game': 'world', 'typing-master': 'keys', 'ubuntu-terminal': 'terminal', syllabus: 'pad',
    html: 'html5', css: 'css3', js: 'javascript', w3css: 'web', 'web-publishing': 'world',
    'it-tools': 'desktop', webdes: 'paint', python: 'python', iot: 'radio', 'olevel-resources': 'folder', notes: 'books',
    'mock-test': 'target', shortcuts: 'keys', 'it-handwritten': 'pen', 'it-ch1': 'desktop',
    'it-ch2': 'folder', 'it-ch3': 'note', 'it-ch4': 'pad', 'it-ch5': 'laptop', 'it-ch6': 'world',
    'it-ch7': 'paper', 'it-ch8': 'folder', 'it-ch9': 'shield',
};

export function AppIcon({ app, minimal }: { app: KnoblyApp; minimal?: boolean }) {
    const Icon = icons[app.id] || (app.id.startsWith('it-') ? BookOpen : Globe);
    const name = symbols[app.id] || app.icon?.match(/(?:^| )ph-([a-z-]+)$/)?.[1] || 'book-open';
    const [loaded, setLoaded] = useState('');
    if (app.id === 'photoshop') return <span aria-hidden className="kd-tile" data-tone="blue">
        <svg viewBox="0 0 50 50" width="58%" height="58%">
            <rect width="50" height="50" rx="11" fill="#061f42"/>
            <text x="25" y="35" textAnchor="middle" fontSize="29" fontWeight="750" fill="#62cbff">Ps</text>
        </svg>
    </span>;
    const art = dimensional[app.id];
    const brand = brands[app.id];
    if (minimal) return <span aria-hidden className="kd-tile" data-tone={app.borderClass?.replace('border-', '')}>
        <Icon size={32} strokeWidth={1.6} />
    </span>;
    return <span aria-hidden className="kd-tile" data-art={art} data-tone={app.borderClass?.replace('border-', '')}>
        {art && <span className="kd-model" style={{backgroundImage: 'url("/knobly/icons/' + art + '.webp")'}} />}
        {brand && <img alt="" width="32" height="32" decoding="async"
            src={brand === 'python' ? '/knobly/icons/python.webp' : '/knobly/icons/' + brand + '.svg'}
            data-ready={loaded === brand} onLoad={() => setLoaded(brand)} onError={() => setLoaded('')} />}
        {(!brand || loaded !== brand) && <Glyph name={name} weight="duotone"><Icon size={30} strokeWidth={1.75} /></Glyph>}
    </span>;
}

interface AppCardProps {
    app: KnoblyApp;
    isFavourite: boolean;
    isNew: boolean;
    activeNav: string;
    pinned?: boolean;
    minimal?: boolean;
    onClick: () => void;
    onContextMenu: (e: React.MouseEvent) => void;
}

export function openAppMenu(button:Element) {
    const box=button.getBoundingClientRect();
    button.dispatchEvent(new MouseEvent('contextmenu',{
        bubbles:true,cancelable:true,clientX:box.x+box.width/2,clientY:box.y+box.height/2,
    }));
}

export default function AppCard({ app, minimal, isFavourite, isNew, pinned, onClick, onContextMenu }: AppCardProps) {
    const tilt = useVelocityTilt();
    const locked = !app.link;
    return <div {...tilt} onContextMenu={onContextMenu} className="app-card kd-card" data-favourite={!!isFavourite} data-locked={locked} data-pinned={!!pinned}>
        <button type="button" aria-label={app.name} disabled={locked} aria-haspopup="menu"
            aria-description={[app.type,isFavourite?'Favourite':'',pinned?'Pinned':'','Right-click or hold for options'].filter(Boolean).join('. ')}
            onKeyDown={event=>{
                if(event.key==='ContextMenu'||(event.key==='F10'&&event.shiftKey)){
                    event.preventDefault();
                    openAppMenu(event.currentTarget);
                }
            }}
            onClick={onClick} className="kw-app-open">
            <AppIcon app={app} minimal={minimal} />
            <strong>{app.name}</strong><small aria-hidden="true">{app.type}</small>
        </button>
        {locked && <LockKeyhole className="kd-locked" size={15} />}
        {isNew && !pinned && <span className="kd-new">New</span>}
    </div>;
}
