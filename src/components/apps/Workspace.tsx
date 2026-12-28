'use client';

import { useEffect, useRef, useState } from 'react';
import { destinations, searchItems, type Catalog } from '@/lib/launcher-search';
import { AnimatePresence, motion, useIsPresent } from 'framer-motion';
import { ArrowUpRight, Bell, BookOpen, CalendarDays, ChartNoAxesColumn, ChevronDown, CornerDownLeft, Expand, House, Star, GraduationCap, LayoutGrid, LogIn, LogOut, Minimize, Moon, NotebookPen, PanelLeftClose, PanelLeftOpen, Search, Settings2, Sun, UserRound, Video, X } from 'lucide-react';
import type { KnoblyApp } from '@/types/app';
import { Glyph } from './WorkspaceIcons';
import { AppIcon } from './AppCard';

const nav = [
    { id: 'home', name: 'Home', icon: House }, { id: 'apps', name: 'All apps', icon: LayoutGrid },
    { id: 'youtube', name: 'Videos', icon: Video }, { id: 'stats', name: 'Activity', icon: ChartNoAxesColumn },
    { id: 'settings', name: 'Settings', icon: Settings2 },
] as const;
export type Section = typeof nav[number]['id'];

const menuIcons = { home: 'house', apps: 'squares-four', youtube: 'video-camera', stats: 'chart-bar', settings: 'sliders-horizontal' };

export function CategoryIcon({ name }: { name: string }) {
    if (name === 'Favourites') return <Glyph name="star"><Star /></Glyph>;
    if (name === 'CCC') return <Glyph name="book-open"><BookOpen /></Glyph>;
    if (name === 'OLevel') return <Glyph name="graduation-cap"><GraduationCap /></Glyph>;
    return <Glyph name="squares-four"><LayoutGrid /></Glyph>;
}

function Mark() {
    return <svg viewBox="0 0 44 44" width="42" height="42" aria-hidden="true">
        <rect x="1" y="1" width="42" height="42" rx="13" fill="#2563eb"/>
        <path d="M12 11h6v22h-6zM19 22 28 11h7L25 22l10 11h-8z" fill="white"/>
        <path d="m19 22 9-11h7L25 22z" fill="#8bedff"/>
    </svg>;
}

export function Navigation({ section, go, loggedIn, auth, animate }: {
    section: Section; go: (next: Section) => void; loggedIn: boolean; auth: () => void; animate: boolean;
}) {
    const [expanded, expand] = useState(false);
    return <nav aria-label="Workspace" className="kd-nav" data-expanded={expanded}>
        <button className="kd-mark" onClick={() => go('home')} aria-label="Knobly home"><Mark />{expanded && <span className="kd-brand">KNOBLY</span>}</button>
        <div className="kd-nav-items">
            {nav.map(({ id, name, icon: Icon }) => <button key={id} onClick={() => go(id)} aria-label={name}
                aria-current={section === id ? 'page' : undefined} data-label={name}>
                {section === id && <motion.span className="kd-nav-active" layoutId={animate ? 'active-workspace' : undefined}
                    transition={{ type: 'spring', stiffness: 380, damping: 35, mass: .85 }} />}
                <Glyph name={menuIcons[id]} weight={section === id ? 'fill' : 'regular'}><Icon size={21} /></Glyph><span>{name}</span></button>)}
            <div className="kd-float"><AskAI /></div>
        </div>
        <div className="kd-nav-base">
            <button onClick={() => expand(!expanded)} aria-expanded={expanded} aria-label={expanded ? 'Collapse menu' : 'Expand menu'} data-label="Expand menu">
                <Glyph name="sidebar-simple">{expanded ? <PanelLeftClose /> : <PanelLeftOpen />}</Glyph><span>Collapse</span></button>
            <button className="kd-login" onClick={auth} aria-label={loggedIn ? 'Sign out' : 'Sign in'} data-label={loggedIn ? 'Sign out' : 'Sign in'}>
                <Glyph name={loggedIn ? 'sign-out' : 'sign-in'}>{loggedIn ? <LogOut /> : <LogIn />}</Glyph><span>{loggedIn ? 'Sign out' : 'Sign in'}</span></button>
        </div>
    </nav>;
}

// Keep the exit visible without leaving menu actions active or focusable.
export function WorkspacePopup({ animate, className, children, style, onClick }: {
    animate: boolean; className: string; children: React.ReactNode;
    style?: React.CSSProperties; onClick?: () => void;
}) {
    const present = useIsPresent();
    const closed = { opacity: 0, scale: .965, y: -6 };
    return <motion.div className={className} style={style} inert={!present} onClick={onClick}
        initial={animate ? closed : false}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={closed}
        transition={{ duration: animate ? (present ? .22 : .13) : 0, ease: [.2,.8,.25,1] }}>
        {children}
    </motion.div>;
}

export function WorkspaceHeader(props: {
    animate: boolean;
    singleKeys: boolean; section: Section; date: string; name: string; picture?: string | null; greeting: string;
    isDark: boolean; theme: () => void; search: () => void; notices: () => void; unread: boolean; noticesOpen: boolean;
    auth: () => void; loggedIn: boolean; profile: () => void; notes: () => void; focus: boolean; toggleFocus: () => void;
}) {
    const [open, setOpen] = useState(false);
    const menu = useRef<HTMLDivElement>(null);
    const trigger = useRef<HTMLButtonElement>(null);
    useEffect(() => {
        if (!open) return;
        const outside = (e: Event) => { if (!menu.current?.contains(e.target as Node)) setOpen(false); };
        const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); trigger.current?.focus(); } };
        document.addEventListener('pointerdown', outside);
        document.addEventListener('focusin', outside);
        document.addEventListener('keydown', key);
        return () => {
            document.removeEventListener('pointerdown', outside);
            document.removeEventListener('focusin', outside);
            document.removeEventListener('keydown', key);
        };
    }, [open]);
    const home = props.section === 'home';
    return <header className="kd-head">
        <div className="kd-heading">
            <div className="kd-wordmark"><span className="kd-mobile-mark"><Mark /></span><span className="kd-brand">KNOBLY</span>
                <span className="kd-date"><Glyph name="calendar-blank"><CalendarDays size={14} /></Glyph>{props.date}</span></div>
            <h1 key={props.section}>{home ? <>{props.greeting}, <span>{props.name}</span> <span className="kd-hi" aria-hidden>👋</span></>
                : nav.find(item => item.id === props.section)?.name}</h1>
        </div>
        <div className="kd-controls">
            <button className="kd-search" aria-label="Search courses and apps" onClick={props.search}><Glyph name="magnifying-glass"><Search size={17} /></Glyph><span>Search courses…</span><kbd aria-hidden>{props.singleKeys ? 'K' : 'Ctrl K'}</kbd></button>
            <button aria-pressed={props.focus} title={props.focus ? 'Exit focus mode' : 'Focus mode'} aria-label="Focus mode" onClick={props.toggleFocus}>
                <Glyph name={props.focus ? "corners-in" : "corners-out"}>{props.focus ? <Minimize /> : <Expand />}</Glyph></button>
            <button className="kw-theme" title="Switch theme" aria-label="Dark theme" aria-pressed={props.isDark} onClick={props.theme}><Glyph key={props.isDark ? 'day' : 'night'} name={props.isDark ? "sun" : "moon"}>{props.isDark ? <Sun /> : <Moon />}</Glyph></button>
            <button aria-label="Notifications" aria-expanded={props.noticesOpen} onClick={props.notices}><Glyph name="bell"><Bell /></Glyph>{props.unread && <i className="kd-dot" />}</button>
            <div ref={menu} className="kd-profile">
                <button ref={trigger} className="kd-avatar" aria-expanded={open} aria-label="Profile menu" onClick={() => setOpen(!open)}>
                    <span data-portrait={props.picture?.startsWith('/knobly/')} >{props.picture ? <img src={props.picture} alt="" /> : props.name.slice(0, 1).toUpperCase()}</span><Glyph name="caret-down"><ChevronDown size={14} /></Glyph>
                </button>
                <AnimatePresence initial={false}>
                    {open && <WorkspacePopup animate={props.animate} className="kd-profile-menu kw-menu" onClick={() => setOpen(false)}>
                    <strong>{props.name}</strong>
                    <button onClick={props.profile}><UserRound />My profile</button>
                    <button onClick={props.notes}><NotebookPen />Quick notes</button>
                    <button onClick={props.auth}>{props.loggedIn ? <><LogOut />Sign out</> : <><LogIn />Sign in</>}</button>
                </WorkspacePopup>}
                </AnimatePresence>
            </div>
        </div>
    </header>;
}

export function Palette({ apps, links, close, choose, recent, videos }: { videos:{id:string;title:string}[];
    apps: KnoblyApp[]; links: string[][]; close: () => void; choose: (app: KnoblyApp) => void; recent: KnoblyApp[];
}) {
    const ref = useRef<HTMLDialogElement>(null);
    const [query, setQuery] = useState('');
    const [current, select] = useState(0);
    useEffect(() => {
        const dialog = ref.current!;
        dialog.showModal();
        dialog.querySelector('input')?.focus();
        return () => dialog.close();
    }, []);
    const [history, updateHistory] = useState<string[]>([]);
    useEffect(() => {
        try {
            const ids = JSON.parse(localStorage.getItem('knobly-search-recent') || '[]');
            if (Array.isArray(ids)) updateHistory(ids.filter(id => typeof id === 'string').slice(0,4));
        } catch { /* ignore invalid local history */ }
    }, []);
    const items = [...new Map([...recent, ...apps].map(app => [app.id, app])).values()];
    const extra: KnoblyApp[] = links.filter(([, link]) => !apps.some(app => app.link === link)).map(([name, link]) => ({
        id: link, name, link, type: 'Study resource', category: 'Main', color: '', icon: '', borderClass: '',
    }));
    const term = query.trim().toLowerCase();
    const [catalog,setCatalog]=useState<Catalog>([]);
    useEffect(()=>{
        const ctrl=new AbortController();
        fetch('/api/study-catalog',{signal:ctrl.signal}).then(r=>r.json()).then(data=>{ if(Array.isArray(data)) setCatalog(data); }).catch(()=>{});
        return ()=>ctrl.abort();
    },[]);
    const all = [...items, ...extra,...destinations(catalog,videos)];
    const previous = history.flatMap(id => all.find(app => app.id === id) || []);
    const ordered = term ? all : [...previous,...[...items,...extra].filter(app => !previous.includes(app))];
    const matches = term?searchItems(term,ordered):ordered;
    const group=(a:KnoblyApp)=>a.icon?'Apps':a.type;
    const active = Math.min(current, Math.max(0, matches.length - 1));
    const pick = (app: KnoblyApp) => {
        try { localStorage.setItem('knobly-search-recent',JSON.stringify([app.id,...history.filter(id => id !== app.id)].slice(0,4))); }
        catch { /* local storage disabled */ }
        close(); choose(app);
    };
    useEffect(() => {
        ref.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
    }, [active, query]);
    return <dialog className="kd-dialog kd-palette" data-searching={!!term} ref={ref} aria-label="Quick search" onCancel={close}
        onClick={event => { if (event.target === ref.current) close(); }}>
        <div><label><Search size={20} /><input aria-label="Search courses and apps" role="combobox" aria-expanded="true"
            aria-controls="kd-matches" aria-activedescendant={matches.length ? 'match-' + active : undefined}
            value={query} placeholder="Search lessons, videos, MCQs…" onChange={e => { setQuery(e.target.value); select(0); }}
            onKeyDown={event => {
                if (event.nativeEvent.isComposing || !matches.length) return;
                if (event.key === 'Enter') { event.preventDefault(); pick(matches[active]); }
                if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                    event.preventDefault();
                    select((active + (event.key === 'ArrowDown' ? 1 : -1) + matches.length) % matches.length);
                }
            }} /><button aria-label="Close search" onClick={close}><X size={19} /></button></label>
            {!term && previous.length > 0 && <div className="kd-search-history">Recent searches
                <button type="button" onClick={() => {
                    updateHistory([]);
                    try { localStorage.removeItem('knobly-search-recent'); } catch { /* session only */ }
                }}>Clear</button>
            </div>}
            <div id="kd-matches" role="listbox" aria-label="Results">
                {matches.map((app, i) => <button type="button" tabIndex={-1} data-group={term && (!i||group(app)!==group(matches[i-1]))?group(app):undefined} key={app.id} id={'match-' + i}
                    role="option" aria-selected={active === i} onClick={() => pick(app)}>
                    {app.icon ? <AppIcon app={app} /> : <BookOpen size={18} />}
                    <strong>{app.name}</strong><small>{!term && previous.includes(app) ? 'Recent search' : !term && recent.some(x => x.id === app.id) ? 'Recent' : app.type}</small><CornerDownLeft size={14} /></button>)}
                {!matches.length && <p>{/previous|paper|पेपर/i.test(term)?'No matching paper in the catalog. Try O Level mock tests.':'No matches. Try Python, Web Design or CCC.'}</p>}
            </div>
            <footer>↑ ↓ Navigate <span>Enter to open</span><span>Esc to close</span></footer>
        </div>
    </dialog>;
}

export function AskAI() {
    return <button className="kd-ask" aria-label="Ask Knobly AI" title="Ask Knobly AI" data-knobly-toggle onClick={() => window.dispatchEvent(new Event('toggle-knobly-ai'))}>
        <span className="kd-orb" aria-hidden="true"><i className="kd-mascot-face" /></span>
        <span><strong>Knobly AI</strong><small>Ask a study question</small></span><ArrowUpRight size={18} />
    </button>;
}
