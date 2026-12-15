'use client';

import Link from 'next/link';
import { memo, useEffect, useRef, useState, type MouseEvent } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Check, ChevronDown, Search } from 'lucide-react';
import { base, chapters, groups, library, matchesChapter } from '@/lib/javascript-course';
import { activeReadingChapter, courseChapterFromPath } from '@/lib/style-course-reading';
import LessonCompletion, { useCourseProgress } from '@/components/style-course/CourseProgress';
import LessonContent from './LessonContent';

const ids = library.map(item => item.id);
function scrollToChapter(event: MouseEvent<HTMLAnchorElement>, id: string) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return false;
    event.preventDefault();
    document.getElementById(id)?.scrollIntoView({behavior:'instant'});
    return true;
}

const Lessons = memo(function Lessons() {
    return chapters.map(({id, title, group, note, nodes}, index) =>
        <article id={id} key={id} className="sc-card sc-lesson-banner js-lesson">
            <div className="sc-kicker">Chapter {index + 1} · {group}</div>
            <h2>{title}</h2>
            <div className="sc-explain" lang="hi">{note}</div>
            <div className="sc-reading"><LessonContent nodes={nodes}/></div>
            <div className="sc-actions">
                <LessonCompletion course="javascript" lesson={id}/>
                {index + 1 < chapters.length
                    ? <a href={base + '/learn/' + chapters[index+1].id} onClick={event => scrollToChapter(event, chapters[index+1].id)} className="sc-secondary">Next chapter <ArrowRight size={15}/></a>
                    : <Link href={base + '/quiz'} className="sc-secondary">Take the quiz <ArrowRight size={15}/></Link>}
            </div>
        </article>);
});

export default function Reader({initialId}: {initialId: string}) {
    const [active, setActive] = useState(initialId);
    const [query, setQuery] = useState('');
    const [open, setOpen] = useState(false);
    const sidebar = useRef<HTMLElement>(null);
    const {completed} = useCourseProgress('javascript');
    const current = library[ids.indexOf(active)];
    const filtered = library.filter(item => matchesChapter(item, query));
    const count = ids.filter(id => completed.includes(id)).length;

    useEffect(() => {
        const elements = ids.map(id => document.getElementById(id)!);
        let frame = 0;
        let selected = initialId;
        function scan() {
            frame = 0;
            const found = activeReadingChapter(elements.map(element => {
                const {top, bottom} = element.getBoundingClientRect();
                return {id: element.id, top, bottom};
            }), 157);
            if (!found || found === selected) return;
            selected = found;
            setActive(found);
            if (courseChapterFromPath(location.pathname, 'javascript', ids)) {
                history.replaceState(history.state, '', base + '/learn/' + found);
            }
        }
        function schedule() {
            if (!frame) frame = requestAnimationFrame(scan);
        }
        function restore() {
            const id = courseChapterFromPath(location.pathname, 'javascript', ids);
            if (id) document.getElementById(id)?.scrollIntoView({behavior:'instant'});
        }
        restore();
        window.addEventListener('scroll', schedule, {passive:true});
        window.addEventListener('resize', schedule);
        window.addEventListener('popstate', restore);
        const observer = new ResizeObserver(schedule);
        observer.observe(elements[0].parentElement!);
        return () => {
            window.removeEventListener('scroll', schedule);
            window.removeEventListener('resize', schedule);
            window.removeEventListener('popstate', restore);
            observer.disconnect();
            cancelAnimationFrame(frame);
        };
    }, [initialId]);

    useEffect(() => {
        const box = sidebar.current;
        const row = box?.querySelector('[aria-current="page"]');
        if (!box || !row) return;
        const outer = box.getBoundingClientRect(), inner = row.getBoundingClientRect();
        if (inner.top < outer.top || inner.bottom > outer.bottom) box.scrollTop += inner.top - outer.top - 100;
    }, [active, open]);

    return <div className="sc-reader-layout js-reader">
        <button className="sc-mobile-chapters" aria-expanded={open} aria-controls="js-chapters" onClick={() => setOpen(!open)}>
            <span><BookOpen size={15}/>{current.number}. {current.title}</span><ChevronDown size={15}/>
        </button>
        <aside id="js-chapters" className={'sc-sidebar ' + (open ? 'is-open' : '')} ref={sidebar}>
            <div className="sc-sidebar-head"><Link href={base} className="sc-back"><ArrowLeft size={14}/>Course overview</Link><BookOpen size={14}/></div>
            <h2>JavaScript Learning Guide</h2>
            <label className="sc-sidebar-search"><Search size={14}/><input aria-label="Search chapter navigation" placeholder="Find a chapter" value={query} onChange={event => setQuery(event.target.value)}/></label>
            <nav aria-label="Chapter navigation">
                {groups.map(group => {
                    const items = filtered.filter(item => item.group === group);
                    return items.length > 0 && <div key={group}>
                        <div className="sc-sidebar-group">{group}</div>
                        {items.map(item => <a href={base + '/learn/' + item.id} key={item.id}
                            aria-current={item.id === active ? 'page' : undefined} onClick={event => { if (scrollToChapter(event, item.id)) setOpen(false); }}>
                            <span>{completed.includes(item.id) ? <Check size={12}/> : item.number}</span>{item.title}
                        </a>)}
                    </div>;
                })}
            </nav>
            {!filtered.length && <p role="status">No chapters found</p>}
            <div className="sc-sidebar-foot"><strong>Your progress</strong><progress value={count} max={ids.length} aria-label="Learning progress"/>{count} of {ids.length} chapters completed</div>
        </aside>
        <main className="sc-lesson">
            <h1 className="sr-only">JavaScript Fundamentals</h1>
            <Lessons/>
        </main>
    </div>;
}
