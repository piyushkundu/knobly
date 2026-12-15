'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowRight, BookOpen, Braces, Check, CheckCircle2, ChevronRight, Code2, Compass, FileText, Globe2, Layers, Play, Search, Sparkles, Target, TrendingUp } from 'lucide-react';
import CourseArtwork from '@/components/style-course/CourseArtwork';
import { useCourseProgress } from '@/components/style-course/CourseProgress';
import { base, groups, library, matchesChapter, practice } from '@/lib/javascript-course';

const foundations = library.filter(item => groups.slice(0, 2).includes(item.group));
const programming = library.slice(foundations.length);
const exampleCount = library.reduce((total, item) => total + item.examples, 0);

export default function JavaScriptHub() {
    const [query, setQuery] = useState('');
    const [group, setGroup] = useState('All chapters');
    const {completed} = useCourseProgress('javascript');
    const done = (item: typeof library[number]) => completed.includes(item.id);
    const count = library.filter(done).length;
    const next = library.find(item => !done(item));
    const filtered = library.filter(item => (group === 'All chapters' || group === item.group) && matchesChapter(item, query));
    const stages = [
        {title: 'JavaScript Foundations', icon: BookOpen, color: 'blue', lessons: foundations,
            desc: 'Store values, compare numbers and strings, and ask for input with a prompt.'},
        {title: 'Logic, Functions & Events', icon: Braces, color: 'violet', lessons: programming,
            desc: 'Make decisions, repeat actions and connect functions to buttons and forms.'},
        {title: 'Practice Exercises', icon: Target, color: 'green', path: 'tasks', detail: practice.length + ' practice sets',
            desc: 'Write a multiplication table, check a password or count the vowels in a word.'},
        {title: 'Revision Notes', icon: FileText, color: 'pink', path: 'notes', detail: 'Hindi notes',
            desc: 'Review the main idea of each chapter in Hindi and jump back to its examples.'},
    ].map(stage => {
        const lessons = stage.lessons ?? [];
        const first = lessons.find(item => !done(item)) ?? lessons[0];
        return {...stage,
            href: base + (stage.path ? '/' + stage.path : '/learn/' + first.id),
            detail: stage.detail ?? lessons.filter(done).length + '/' + lessons.length + ' chapters',
            complete: lessons.length > 0 && lessons.every(done),
            current: next && lessons.includes(next),
        };
    });

    return <main className="sc-main sc-course-home">
        <section className="sc-hero sc-premium-hero">
            <CourseArtwork course="javascript"/>
            <div className="sc-hero-content">
                <div className="sc-hero-badges"><span><Sparkles size={13}/>Complete Course</span><span><TrendingUp size={13}/>Beginner Friendly</span></div>
                <h1>Learn <span className="sc-gradient-title">JavaScript<svg viewBox="0 0 220 10" preserveAspectRatio="none" aria-hidden="true"><path d="M2 6Q55 0 110 6T218 6"/></svg></span>
                    <small>Interactive Web Development</small>
                </h1>
                <p>Start with a message in the console. Then build a number guessing game, check a form and make a web page respond to clicks.</p>
                <div className="sc-actions">
                    <Link className="sc-primary sc-hero-start" href={base + '/learn/' + (next ?? library[0]).id}>
                        <Play size={17} fill="currentColor"/>{!next ? 'Review Course' : count ? 'Continue Learning' : 'Start Learning'}
                    </Link>
                    <a className="sc-secondary sc-hero-explore" href="#course-modules"><Compass size={18}/>Explore Modules</a>
                </div>
                <div className="sc-hero-proof">
                    <span><CheckCircle2 size={14}/>{library.length} guided chapters</span>
                    <span><Code2 size={14}/>{exampleCount} code examples</span>
                    <span><Target size={14}/>{practice.length} practice sets</span>
                </div>
            </div>
        </section>
        <section className="sc-learning-path">
            <div className="sc-premium-heading">
                <div className="sc-heading-icon"><Globe2 size={24}/></div>
                <div><h2>Your Learning Path</h2><p>{count} of {library.length} chapters completed</p></div>
                <div className="sc-path-legend"><span><i className="is-complete"/>Completed</span><span><i className="is-current"/>Current</span><span><i/>Next Modules</span></div>
            </div>
            <div className="sc-timeline">{stages.map(({title, detail, icon: Icon, href, complete, current, color}, index) =>
                <Link className={'sc-path-stop ' + (complete ? 'is-complete' : current ? 'is-current' : '')} href={href} key={title}>
                    <div className={'sc-path-node sc-tone-' + color}>{complete ? <CheckCircle2 size={27}/> : <Icon size={27}/>}<span>{index+1}</span></div>
                    <strong>{title}</strong><small>{complete ? 'Completed' : detail}</small>
                </Link>)}
            </div>
        </section>
        <section id="course-modules" className="sc-modules">
            <div className="sc-premium-heading"><div className="sc-heading-icon"><BookOpen size={22}/></div><h2>JavaScript Modules</h2></div>
            <div className="sc-module-grid">{stages.map(({title, desc, detail, icon: Icon, href, complete, current, color}, index) =>
                <article key={title} className={'sc-module-card sc-tone-' + color}>
                    <div className="sc-module-top"><div className="sc-module-icon"><Icon size={27}/></div><span>{complete ? 'Completed' : current ? 'Start Here' : detail}</span></div>
                    <small className="sc-module-order">MODULE 0{index+1}</small><h3>{title}</h3><p>{desc}</p>
                    <Link href={href} className="sc-module-action">{complete ? 'Revise Module' : ['Explore Module','Explore Module','Start Practising','Open Notes'][index]}<ArrowRight size={16}/></Link>
                </article>)}
            </div>
        </section>
        <section className="sc-chapters" id="chapter-library">
            <div className="sc-premium-heading">
                <div className="sc-heading-icon"><Layers size={22}/></div><h2>Explore Every Chapter</h2>
                <label className="sc-search"><Search size={17}/><input aria-label="Search course chapters" placeholder="Find a chapter" value={query} onChange={event => setQuery(event.target.value)}/></label>
            </div>
            <div className="sc-library-toolbar">
                <div className="sc-group-tabs" role="group" aria-label="Chapter categories">
                    {['All chapters', ...groups].map(item => <button type="button" key={item} aria-pressed={group === item} onClick={() => setGroup(item)}>
                        {item}<span>{item === 'All chapters' ? library.length : library.filter(lesson => lesson.group === item).length}</span>
                    </button>)}
                </div>
                <span className="sc-completion-label"><CheckCircle2 size={14}/>{count}/{library.length} completed</span>
            </div>
            <progress className="sc-progress" aria-label="Course progress" value={count} max={library.length}/>
            <div className="sc-chapter-grid">{filtered.map(item =>
                <Link className={'sc-chapter ' + (done(item) ? 'is-complete' : '')} key={item.id} href={base + '/learn/' + item.id} prefetch={false}>
                    <span className="sc-number">{done(item) ? <Check size={18}/> : String(item.number).padStart(2,'0')}</span>
                    <div><small>{item.group}</small><h3>{item.title}</h3>
                        <span>{item.examples ? item.examples + (item.examples === 1 ? ' example' : ' examples') : 'Practice questions'}</span>
                    </div><ChevronRight size={17}/>
                </Link>)}
            </div>
            {!filtered.length && <div role="status" className="sc-empty"><p>No chapters found</p>
                <button className="sc-secondary" onClick={() => {setQuery('');setGroup('All chapters');}}>Show all chapters</button></div>}
        </section>
        <section className="sc-course-cta">
            <div><h2>Try a program of your own</h2><p>Edit the code, run it and check the result in the console.</p></div>
            <div className="sc-cta-actions"><Link className="sc-primary" href={base + '/compiler'}><Code2 size={18}/>Open Live Compiler<ArrowRight size={17}/></Link>
                <Link href={base + '/quiz'}>Test your knowledge<ArrowRight size={14}/></Link></div>
        </section>
    </main>;
}
