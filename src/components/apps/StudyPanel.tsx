'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, BookOpen, Check, ChevronRight, Flame, Pencil, Play, Target, X } from 'lucide-react';
import { useCourseProgress } from '@/components/style-course/CourseProgress';
import { updateStudent } from './StudentSync';
import { readLog, streak, studyDay, studyKey } from '@/lib/study-activity';
import { KNOBLY_PAGES } from '@/lib/knobly-pages';

type Course = { id: 'css' | 'javascript' | 'w3css'; base: string; lessons: { id: string; title: string }[] };
const names = { css: 'CSS', javascript: 'JavaScript', w3css: 'W3.CSS' };
const goals = [5, 10, 15, 20, 30, 45, 60];

function Ring({ percent }: { percent: number }) {
    return <svg className="kd-ring" viewBox="0 0 46 46" aria-hidden>
        <circle cx="23" cy="23" r="19" fill="none" stroke="currentColor" strokeWidth="4" opacity=".14" />
        <circle cx="23" cy="23" r="19" fill="none" stroke="currentColor" strokeWidth="4"
            strokeLinecap="round" pathLength="100" strokeDasharray={Math.min(100, percent) + ' 100'} transform="rotate(-90 23 23)" />
    </svg>;
}

export default function StudyPanel({ uid }: { uid?: string }) {
    const key = studyKey(uid);
    const [courses, setCourses] = useState<Course[]>([]);
    const [log, setLog] = useState(() => readLog(key));
    const [now, setNow] = useState(() => new Date());
    const [error, setError] = useState(false);
    const [catalogState, setCatalogState] = useState<'pending'|'ready'|'error'>('pending');
    const [attempt, retry] = useState(0);
    const dialog = useRef<HTMLDialogElement>(null);
    const completed = {
        css: useCourseProgress('css').completed,
        javascript: useCourseProgress('javascript').completed,
        w3css: useCourseProgress('w3css').completed,
    };
    useEffect(() => {
        const sync = () => { setLog(readLog(key)); setNow(new Date()); };
        sync();
        window.addEventListener('storage', sync);
        window.addEventListener('knobly-sync-status', sync);
        window.addEventListener('pageshow', sync);
        const timer = window.setInterval(sync, 60000);
        return () => {
            window.removeEventListener('storage', sync);
            window.removeEventListener('knobly-sync-status', sync);
            window.removeEventListener('pageshow', sync);
            clearInterval(timer);
        };
    }, [key]);
    useEffect(() => {
        const request = new AbortController();
        setCatalogState('pending');
        fetch('/api/study-catalog', { signal: request.signal })
            .then(r => { if (!r.ok) throw Error(); return r.json(); })
            .then(data => {
                if (request.signal.aborted) return;
                if (!Array.isArray(data) || !data.length) throw Error();
                setCourses(data);
                setCatalogState('ready');
            })
            .catch(() => { if (!request.signal.aborted) setCatalogState('error'); });
        return () => request.abort();
    }, [attempt]);
    const minutes = Math.floor((log.days[studyDay(now)] || 0) / 60);
    const days = streak(log.days, now);
    const last = log.last.split('#')[0];
    const stats = courses.map(course => ({
        ...course, done: course.lessons.filter(lesson => completed[course.id].includes(lesson.id)).length,
        next: course.lessons.find(lesson => !completed[course.id].includes(lesson.id)),
    }));
    const count = stats.reduce((n,c)=>n+c.done,0);
    const xp = count * 10;
    const nextBadge = xp < 10 ? [10, 'Bronze'] as const : xp < 100 ? [100, 'Silver'] as const : xp < 250 ? [250, 'Gold'] as const : null;
    const certificate = useRef<HTMLDialogElement>(null);
    const [subject, setSubject] = useState('');
    const [learner, setLearner] = useState('');
    const course = stats.find(item => last.startsWith(item.base + '/') || item.base === last);
    const lesson = course?.lessons.find(item => last === course.base + '/learn/' + item.id);
    const title = lesson && course ? names[course.id] + ' · ' + lesson.title : KNOBLY_PAGES[last as keyof typeof KNOBLY_PAGES]
        || last.slice(1).replaceAll('/', ' · ').replaceAll('-', ' ') || 'O Level syllabus';
    const link = log.last || '/syllabus';
    const edit = () => dialog.current?.showModal();
    return <>
        <section className="kd-study" aria-label="Study activity">
            <a href={link} className="kd-resume">
                <span className="kd-book" aria-hidden><BookOpen size={23} /></span>
                <span className="kd-resume-text"><small>{log.last ? 'Continue learning' : 'Start learning'}</small>
                    <strong title={title}>{title}</strong>
                    {course && <span className="kd-course-count">{course.done} of {course.lessons.length} lessons complete</span>}
                </span>
                <span className="kd-play"><Play size={14} fill="currentColor" /></span>
            </a>
            <button className="kd-stat" onClick={edit} aria-label={'Edit daily goal. ' + minutes + ' of ' + log.goal + ' minutes'}>
                <span className="kd-gauge"><Ring percent={100 * minutes / log.goal} />
                    {minutes >= log.goal ? <Check size={17} /> : <Target size={17} />}</span>
                <span><small>Today’s goal <Pencil size={11} /></small><b>{minutes}<em> / {log.goal} min</em></b></span>
            </button>
            <button className="kd-stat" onClick={edit} aria-label="View streak and course progress">
                <span className="kd-flame"><Flame size={22} fill="currentColor" /></span>
                <span><small>Study streak</small><b>{days}<em> {days === 1 ? 'day' : 'days'}</em></b></span>
                <ChevronRight size={15} />
            </button>
        </section>
        <div className="kd-awards">
            {catalogState==='pending' ? <div className="kl-award-wait" role="status" aria-label="Loading lesson progress">
                <i className="kl-value"/><i className="kl-value"/></div> :
             catalogState==='error' ? <div role="alert">Lesson progress is unavailable. <button onClick={()=>retry(n=>n+1)}>Retry</button></div> :
             <div className="kl-badge" data-level={xp>=250?'gold':xp>=100?'silver':xp?'bronze':'start'}>
                <div><strong>{xp} XP</strong><span>{xp>=250?'Gold':xp>=100?'Silver':xp?'Bronze':'First badge'}</span></div>
                <div className="kl-track" aria-hidden="true"><i style={{width:Math.min(100,100*xp/(nextBadge?.[0]||250))+'%'}}/></div>
                <p>{nextBadge ? (nextBadge[0]-xp)+' XP to '+nextBadge[1] : 'Gold badge earned'} · 10 XP per completed web lesson</p>
             </div>}
            <a href="/dashboard#weekly">Weekly leaderboard ↗</a>
            {stats.filter(c=>c.done>0 && !c.next).map(c=><button key={c.id} onClick={()=>{setSubject(names[c.id]);certificate.current?.showModal();}}>Print {names[c.id]} certificate</button>)}
        </div>
        <dialog ref={certificate} className="kd-dialog kd-certificate" aria-label="Study certificate">
            <article><b>KNOBLY</b><h2>Certificate of completion</h2>
            <input aria-label="Learner name" value={learner} maxLength={60} placeholder="Your name" onChange={e=>setLearner(e.target.value)}/>
            <strong>{learner}</strong><p>Completed all lessons in {subject}</p>
            <small>Personal study record · Self-reported on this browser · Not an official NIELIT qualification</small></article>
            <button disabled={!learner.trim()} onClick={()=>window.print()}>Print / Save PDF</button>
            <button onClick={()=>certificate.current?.close()}>Close</button>
        </dialog>
        <dialog className="kd-dialog" ref={dialog} aria-label="Learning progress" onClick={e => { if (e.target === dialog.current) dialog.current.close(); }}>
            <div className="kd-details">
                <header><h2>Learning progress</h2><button aria-label="Close progress" onClick={() => dialog.current?.close()}><X size={19} /></button></header>
                <p>Study for at least one minute to add a day to your streak. Time counts on active study pages and pauses after two minutes of inactivity.</p>
                <h3>Daily goal in minutes</h3>
                <div className="kd-goals">{goals.map(goal => <button key={goal} aria-pressed={goal === log.goal} onClick={() => {
                    const next = { ...readLog(key), goal };
                    try { localStorage.setItem(key, JSON.stringify(next)); if(uid) updateStudent(uid,{goal}); setLog(next); setError(false); }
                    catch { setError(true); }
                }}>{goal}</button>)}</div>
                {error && <p role="alert">Enable browser storage to save this goal.</p>}
                <h3>Web design lessons</h3>
                {stats.map(item => <a key={item.id} href={item.next ? item.base + '/learn/' + item.next.id : item.base}>
                    <strong>{names[item.id]}</strong><progress max={item.lessons.length} value={item.done} />
                    <span>{item.done} / {item.lessons.length}</span><ArrowUpRight size={16} /></a>)}
                {catalogState==='pending' && <div role="status" aria-label="Loading courses" className="kl-award-wait"><i className="kl-value"/><i className="kl-value"/></div>}
                {catalogState==='error' && <a href="/web-design">Open web design courses <ArrowUpRight size={16} /></a>}
                <p>Mark a lesson complete to update your progress. {uid ? 'Lessons, time and goals sync with your account when connected.' : 'Guest activity is saved in this browser.'}</p>
            </div>
        </dialog>
    </>;
}
