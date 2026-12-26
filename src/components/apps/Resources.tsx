'use client';

import { useEffect, useRef, useState } from 'react';
import type { KnoblyApp } from '@/types/app';
import { History, ArrowUpRight, GraduationCap, X, BookOpen, Laptop, Globe, FileCode2, Palette, Layers, Braces, Terminal, Cpu, Award, ListChecks, NotebookPen, Zap } from 'lucide-react';

const info = {
    About: <p>Knobly Web brings NIELIT O Level and CCC lessons, revision notes, practice questions and browser-based coding tools together. Start with the syllabus or choose a subject from Quick Access.</p>,
    Privacy: <>
        <p>This browser saves your preferences, recent apps, study time, lesson progress, quick notes and video positions. Clear site data in your browser to remove these local records. On a shared device, some details such as favourites and lesson checkmarks are visible to other users.</p>
        <p>Sign-in and online learning features use Firebase. The site uses Google Analytics and embeds YouTube videos. Weather defaults to New Delhi. Locate asks for permission and uses rounded coordinates for the forecast. The local preview uses a nearby supported city. Online, Open-Meteo receives the rounded coordinates. Offline chapters, bookmarks and highlights stay in this browser.</p>
        <p>Questions you send to Knobly AI may be processed by external AI providers. Voice input only starts when you select the microphone and may use your browser’s speech service. Avoid sharing personal information in questions.</p>
    </>,
    Contact: <p>For course questions or feedback, visit the <a href="https://youtube.com/@knobly1" target="_blank" rel="noopener noreferrer">Knobly YouTube channel <ArrowUpRight size={15} /></a> and comment on the relevant lesson. Keep account details out of public comments.</p>,
};

const groups = [
    { title: 'Courses', paths: ['/syllabus','/ccc','/it-tools','/web-design'] },
    { title: 'Web development', paths: ['/html','/web-design/css','/web-design/w3css','/web-design/javascript'] },
    { title: 'Study & practice', paths: ['/python','/iot','/mcq','/notes'] },
];
const symbols = new Map([
    ['/syllabus', GraduationCap], ['/it-tools', Laptop], ['/web-design', Globe],
    ['/ccc', Award], ['/html', FileCode2], ['/web-design/css', Palette], ['/web-design/w3css', Layers],
    ['/web-design/javascript', Braces], ['/python', Terminal], ['/iot', Cpu], ['/mcq', ListChecks], ['/notes', NotebookPen],
]);

const logos: Record<string,string> = {
    '/html': 'html5.svg', '/web-design/css': 'css3.svg',
    '/web-design/javascript': 'javascript.svg', '/python': 'python.webp',
};

export function Resources({ links, used = [], launch }: {
    links: string[][]; used?: KnoblyApp[]; launch?: (app: KnoblyApp) => void;
}) {
    const [page, setPage] = useState<keyof typeof info>('About');
    const dialog = useRef<HTMLDialogElement>(null);
    const actions=useRef<HTMLDetailsElement>(null);
    useEffect(()=>{
        const outside=(e:PointerEvent)=>{if(actions.current&&!actions.current.contains(e.target as Node))actions.current.open=false;};
        document.addEventListener('pointerdown',outside);
        return ()=>document.removeEventListener('pointerdown',outside);
    },[]);
    const [marks,bookmarks]=useState<{path:string;title:string}[]>([]);
    const [edit, editing] = useState(false);
    const [recent, setRecent] = useState<{path:string; title:string}[]>([]);
    const [prefs, update] = useState({order: [] as string[], hidden: [] as string[], hits:{} as Record<string,number>, auto:false, closed:false});
    useEffect(() => {
        try {
            const marked = Object.keys(localStorage).filter(key=>key.startsWith('kd-reading:')).flatMap(key=>{
                const data=JSON.parse(localStorage.getItem(key)||'{}');
                const path=key.slice('kd-reading:'.length);
                return data?.marked&&typeof data.title==='string'&&/^\/(web-design|python|iot|html|ccc|olevel)\/[\w/-]+$/.test(path)?[{path,title:data.title}]:[];
            });
            bookmarks(marked);
            const saved = JSON.parse(localStorage.getItem('kd-access') || 'null');
            if (Array.isArray(saved?.order) && Array.isArray(saved.hidden) && saved.hits) update(saved);
            const chapters = JSON.parse(localStorage.getItem('kd-chapters') || '[]');
            if (Array.isArray(chapters)) setRecent(chapters.filter(x=>/^\/(web-design|python|iot|html|ccc|olevel)\/[\w/-]+$/.test(x?.path) && typeof x.title==='string').slice(0,3));
        } catch {}
    }, []);
    const apps = launch ? used.slice(0, 4) : [];
    const chapters = recent.filter((lesson, index) =>
        !apps.some(app => app.link === lesson.path) && recent.findIndex(item => item.path === lesson.path) === index);
    function save(patch: Partial<typeof prefs>) {
        const next = {...prefs,...patch};
        update(next);
        try { localStorage.setItem('kd-access',JSON.stringify(next)); } catch {}
    }
    const urls = links.map(([,url])=>url);
    const order = Array.from(new Set([...prefs.order.filter(url=>urls.includes(url)), ...urls]));
    const rank = (url:string)=>prefs.auto ? -(prefs.hits[url] || 0) : order.indexOf(url);
    function move(url:string,target:string) {
        if (!order.includes(url) || !order.includes(target)) return;
        const next = order.filter(x=>x!==url);
        next.splice(order.indexOf(target),0,url);
        save({order:next,auto:false});
    }
    return <footer className="kd-resources">
        <div className="kd-access-bar"><h3><Zap size={16} /> Quick Access</h3>
            {edit&&<button onClick={()=>editing(false)}>Done</button>}
            <details className="kd-access-options" ref={actions} onKeyDown={e=>{if(e.key==='Escape'){e.currentTarget.open=false;e.currentTarget.querySelector('summary')?.focus();}}}>
                <summary aria-label="Quick Access options">•••</summary>
                <aside onClick={()=>{if(actions.current)actions.current.open=false;}}>
                    <button aria-pressed={prefs.auto} onClick={()=>{editing(false);save({auto:!prefs.auto,closed:false});}}>{prefs.auto?'✓ ':''}Most used</button>
                    <button onClick={()=>{editing(!edit);save({closed:false,auto:false});}}>{edit?'Finish editing':'Edit shortcuts'}</button>
                    <button aria-expanded={!prefs.closed} onClick={()=>{editing(false);save({closed:!prefs.closed});}}>{prefs.closed?'Show shortcuts':'Hide shortcuts'}</button>
                </aside>
            </details>
        </div>
        {!prefs.closed && <>
        {marks.length>0&&<details><summary>Bookmarked lessons ({marks.length})</summary><div className="kd-recent-links">{marks.map(x=><a key={x.path} href={x.path}>{x.title}</a>)}</div></details>}
        {!edit && (apps.length > 0 || chapters.length > 0) &&
            <div className="kd-recent-strip" role="group" aria-label="Recently used">
                <strong><History size={15} aria-hidden />Recently used</strong>
                {apps.map(app => <button type="button" key={app.id} onClick={() => launch?.(app)}>{app.name}</button>)}
                {chapters.map(x => <a key={x.path} href={x.path}><BookOpen size={14} aria-hidden />{x.title}</a>)}
            </div>}
        <nav aria-label="Study resources" data-edit={edit}>
            {groups.map(({title,paths}, index) => {
                const group = links.filter(([,url]) => paths.includes(url) ||
                    (index === 2 && !groups.some(g => g.paths.includes(url)))).sort((a,b)=>rank(a[1])-rank(b[1]));
                return <section key={title}>
                <h4>{title}</h4>
                <div>{group.map(([name,url],i) => {
                    const Icon = symbols.get(url) || BookOpen;
                    const hidden=prefs.hidden.includes(url);
                    if (edit) return <span className="kd-sort" key={url} draggable
                        onDragStart={e=>e.dataTransfer.setData('text/plain',url)} onDragOver={e=>e.preventDefault()}
                        onDrop={e=>{e.preventDefault();const from=e.dataTransfer.getData('text/plain');if(group.some(x=>x[1]===from))move(from,url);}}>
                        <input type="checkbox" aria-label={name} checked={!hidden} onChange={()=>save({hidden:hidden?prefs.hidden.filter(x=>x!==url):[...prefs.hidden,url]})}/>{name}
                        <button disabled={!i} aria-label={'Move up '+name} onClick={()=>move(url,group[i-1][1])}>↑</button>
                        <button disabled={i===group.length-1} aria-label={'Move down '+name} onClick={()=>move(url,group[i+1][1])}>↓</button>
                    </span>;
                    return !hidden && <a key={url} href={url} onClick={()=>save({hits:{...prefs.hits,[url]:(prefs.hits[url]||0)+1}})}>
                        <span className="kd-shortcut-icon" aria-hidden>
                            {logos[url] ? <img width="18" height="18" alt="" src={'/knobly/icons/' + logos[url]}/> : <Icon size={17}/>}
                        </span>{name}
                    </a>;
                })}</div>
            </section>})}
        </nav></>}
        <div className="kd-foot">{(Object.keys(info) as (keyof typeof info)[]).map(key =>
            <button key={key} onClick={() => { setPage(key); dialog.current?.showModal(); }}>{key}</button>)}</div>
        <dialog className="kd-dialog" ref={dialog} aria-label={page} onClick={e => { if (e.target === dialog.current) dialog.current.close(); }}>
            <div className="kd-details">
                <header><h2>{page}</h2><button aria-label="Close" onClick={() => dialog.current?.close()}><X size={19} /></button></header>
                {info[page]}
            </div>
        </dialog>
    </footer>;
}
