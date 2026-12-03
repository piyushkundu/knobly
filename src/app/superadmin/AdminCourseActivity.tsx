'use client';

import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
    Activity, ArrowLeft, ArrowRight, CalendarDays, Check, Flame, Medal,
    RotateCw, Search, Trophy, Users, X,
} from 'lucide-react';
import { LEARNING_COURSE_LABELS, OLE_LEVEL_SUBJECTS, type LearningCourse } from '@/lib/learning-courses';
import type { ActivityEntry, CourseActivitySnapshot, CourseActivityView, CourseActivityWeek } from '@/lib/admin-course-activity';
import styles from './AdminCourseActivity.module.css';

type OLevelRank = { id: string; rank: number; full_name: string; total_xp: number };
type Props = {
    user: User | null;
    oLevelRanks?: OLevelRank[];
    refreshKey?: number;
    initialView?: CourseActivityView;
    initialCourse?: LearningCourse;
};

const PAGE_SIZE = 12;
const WEEKDAY = new Intl.DateTimeFormat('en-IN', { weekday: 'short', timeZone: 'UTC' });
const MONTH_DAY = new Intl.DateTimeFormat('en-IN', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const number = new Intl.NumberFormat('en-IN');

function formatDay(date: string, format: Intl.DateTimeFormat) {
    return format.format(new Date(date + 'T00:00:00Z'));
}

type RequestStatus = { key: string; snapshot: CourseActivitySnapshot; error?: never }
    | { key: string; error: string; snapshot?: never };

export default function AdminCourseActivity({
    user, oLevelRanks = [], refreshKey = 0, initialView = 'ranks', initialCourse = 'olevel',
}: Props) {
    return <CourseActivity key={initialCourse + ':' + initialView} user={user} oLevelRanks={oLevelRanks}
        refreshKey={refreshKey} initialView={initialView} initialCourse={initialCourse} />;
}

function CourseActivity({
    user, oLevelRanks, refreshKey, initialView, initialCourse,
}: Required<Props>) {
    const [course, setCourse] = useState(initialCourse);
    const [view, setView] = useState(initialView);
    const [week, setWeek] = useState<CourseActivityWeek>('current');
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);
    const [retry, setRetry] = useState(0);
    const [status, setStatus] = useState<RequestStatus | null>(null);
    const localRanks = course === 'olevel' && view === 'ranks';
    const requestKey = [user?.uid, course, view, week, refreshKey, retry].join(':');

    useEffect(() => {
        if (!user || localRanks) return;
        const controller = new AbortController();
        const identity = user;

        async function load() {
            try {
                const token = await identity.getIdToken();
                const params = new URLSearchParams({ course, view, week });
                const response = await fetch('/api/admin/course-activity?' + params, {
                    headers: { Authorization: 'Bearer ' + token },
                    signal: controller.signal,
                });
                const body = await response.json();
                if (!response.ok) throw new Error(body.error || 'Course activity could not be loaded.');
                if (!controller.signal.aborted) setStatus({ key: requestKey, snapshot: body });
            } catch (error) {
                if (!controller.signal.aborted) {
                    setStatus({
                        key: requestKey,
                        error: error instanceof Error ? error.message : 'Course activity could not be loaded.',
                    });
                }
            }
        }

        void load();
        return () => controller.abort();
    }, [course, localRanks, requestKey, user, view, week]);

    const current = status?.key === requestKey ? status : null;
    const loading = !localRanks && !!user && !current;
    const snapshot = current?.snapshot;
    const daily = view === 'daily';
    const label = LEARNING_COURSE_LABELS[course];
    const rows: ActivityEntry[] = localRanks ? oLevelRanks.map(row => ({
        id: row.id,
        rank: row.rank,
        name: row.full_name.includes('@') ? 'Student' : row.full_name,
        score: row.total_xp,
        completed: 0,
    })) : snapshot?.rows || [];
    const total = localRanks ? rows.length : snapshot?.total;
    const limited = total !== undefined && total > rows.length;
    const query = search.trim().toLowerCase();
    const matches = query ? rows.filter(row => row.name.toLowerCase().includes(query)) : rows;
    const pageCount = Math.max(1, Math.ceil(matches.length / PAGE_SIZE));
    const currentPage = Math.min(page, pageCount);
    const slice = matches.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
    const weekDays = snapshot?.weekDays;
    const period = weekDays
        ? formatDay(weekDays[0], MONTH_DAY) + ' – ' + formatDay(weekDays[6], MONTH_DAY)
        : '';
    const topScore = rows[0]?.score;

    return <section className={styles.panel} aria-labelledby="course-activity-title">
        <div className={styles.heading}>
            <span className={styles.headingIcon}><Activity size={24} aria-hidden="true" /></span>
            <div>
                <h2 id="course-activity-title">Course activity</h2>
                <p>Review exam ranks and Daily 10 participation by course.</p>
            </div>
        </div>

        <div className={styles.controls}>
            <div className={styles.courseSwitch} role="group" aria-label="Course">
                {(['olevel', 'ccc'] as const).map(id =>
                    <button type="button" key={id} aria-pressed={course === id}
                        onClick={() => { setCourse(id); setPage(1); setSearch(''); }}>
                        {LEARNING_COURSE_LABELS[id]}
                    </button>)}
            </div>
            <div className={styles.viewSwitch} role="group" aria-label="Activity view">
                <button type="button" aria-pressed={!daily}
                    onClick={() => { setView('ranks'); setPage(1); }}>
                    <Trophy size={16} aria-hidden="true" /> Exam ranks
                </button>
                <button type="button" aria-pressed={daily}
                    onClick={() => { setView('daily'); setPage(1); }}>
                    <CalendarDays size={16} aria-hidden="true" /> Daily 10
                </button>
            </div>
        </div>

        <div className={styles.metrics}>
            <div className={styles.metric}>
                <span className={styles.metricIcon}><Users size={19} aria-hidden="true" /></span>
                <div>
                    <span>{daily ? 'Students who practised' : 'Ranked students'}</span>
                    <strong>{total === undefined ? '—' : number.format(total)}</strong>
                </div>
            </div>
            <div className={styles.metric}>
                <span className={styles.metricIcon}><Medal size={19} aria-hidden="true" /></span>
                <div>
                    <span>{daily ? 'Top weekly score' : course === 'ccc' ? 'Top combined score' : 'Top exam points'}</span>
                    <strong>{topScore === undefined ? '—' : number.format(topScore)}</strong>
                </div>
            </div>
            {daily && week === 'current' && <div className={styles.metric}>
                <span className={styles.metricIcon}><Check size={19} aria-hidden="true" /></span>
                <div>
                    <span>Completed today</span>
                    <strong>{snapshot?.activeToday === undefined ? '—' : number.format(snapshot.activeToday)}</strong>
                </div>
            </div>}
        </div>

        {daily && <div className={styles.practiceScope}>
            <CalendarDays size={18} aria-hidden="true" />
            <p>{course === 'ccc'
                ? 'CCC Daily 10 uses a fixed CCC question pool. Students get a mix of mistakes to revisit and other questions.'
                : 'O Level students can choose one or more books for Daily 10. Practice mixes mistakes to revisit with other questions from those books.'}</p>
            {course === 'olevel' && <ul aria-label="Books available in Daily 10">
                {OLE_LEVEL_SUBJECTS.map(subject => <li key={subject.id}>{subject.label}</li>)}
            </ul>}
        </div>}

        <div className={styles.board} aria-busy={loading}>
            <div className={styles.boardHeader}>
                <div>
                    <h3>{label} {daily ? 'weekly activity' : 'exam leaderboard'}</h3>
                    <p>{daily
                        ? period ? period + ' · India time' : 'Weekly completion and streaks · India time'
                        : course === 'ccc' ? 'Combined best scores across CCC tests' : 'Exam points from first completed attempts'}</p>
                </div>
                <div className={styles.tools}>
                    {daily && <select aria-label="Week" value={week}
                        onChange={event => { setWeek(event.target.value as CourseActivityWeek); setPage(1); }}>
                        <option value="current">This week</option>
                        <option value="previous">Last week</option>
                    </select>}
                    <div className={styles.search}>
                        <Search size={16} aria-hidden="true" />
                        <input type="search" aria-label="Search students by name" placeholder="Find a student…"
                            value={search} onChange={event => { setSearch(event.target.value); setPage(1); }} />
                        {search && <button type="button" aria-label="Clear search"
                            onClick={() => { setSearch(''); setPage(1); }}><X size={15} aria-hidden="true" /></button>}
                    </div>
                </div>
            </div>
            {loading ? <p className={styles.empty} role="status"><RotateCw size={17} aria-hidden="true" /> Loading course activity…</p>
                : current?.error ? <div className={styles.empty} role="alert">
                    {current.error}
                    <button type="button" onClick={() => setRetry(value => value + 1)}>Retry</button>
                </div>
                : !slice.length ? <p className={styles.empty} role="status">
                    {query ? 'No students match your search.' : daily ? 'No Daily 10 completions for this week.' : 'No exam ranks yet.'}
                </p>
                : <>
                    <div className={styles.tableViewport} tabIndex={0} role="region" aria-label="Course activity table">
                        <table className={styles.table}>
                            <thead><tr>
                                <th scope="col">Rank</th><th scope="col">Student</th>
                                <th scope="col">{daily ? 'Weekly score' : 'Points'}</th>
                                {daily && <th scope="col">Practice days</th>}
                                {daily && <th scope="col">Streak</th>}
                                {!daily && course === 'ccc' && <th scope="col">Tests completed</th>}
                            </tr></thead>
                            <tbody>{slice.map(row => <tr key={row.id}>
                                <td><span className={styles.rank} data-podium={row.rank <= 3 || undefined}>#{row.rank}</span></td>
                                <th scope="row">{row.name}</th>
                                <td className={styles.score}>{number.format(row.score)}</td>
                                {daily && <>
                                    <td>
                                        <div className={styles.days} role="group" aria-label={row.completed + ' practice days'}>
                                            {weekDays?.map(day => {
                                                const name = formatDay(day, WEEKDAY);
                                                const complete = row.days?.includes(day);
                                                const description = name + (complete ? ' complete' : ' incomplete');
                                                return <span key={day} data-complete={complete || undefined} role="img"
                                                    aria-label={description} title={description}>
                                                    {name.slice(0, 2)}{complete && <Check size={9} aria-hidden="true" />}
                                                </span>;
                                            })}
                                            <strong>{row.completed}/7</strong>
                                        </div>
                                    </td>
                                    <td><span className={styles.streak}><Flame size={15} aria-hidden="true" />
                                        {row.streak || 0} {(row.streak || 0) === 1 ? 'day' : 'days'}
                                    </span></td>
                                </>}
                                {!daily && course === 'ccc' && <td>{row.completed}</td>}
                            </tr>)}</tbody>
                        </table>
                    </div>
                    <div className={styles.pagination}>
                        <span aria-live="polite">
                            {number.format((currentPage - 1) * PAGE_SIZE + 1)}–{number.format((currentPage - 1) * PAGE_SIZE + slice.length)} of {number.format(matches.length)}
                            {limited ? ' shown · ' + number.format(total) + ' total' : ' students'}
                        </span>
                        {pageCount > 1 && <div>
                            <button type="button" aria-label="Previous page" disabled={currentPage <= 1}
                                onClick={() => setPage(currentPage - 1)}><ArrowLeft size={16} aria-hidden="true" /></button>
                            <span>Page {currentPage} of {pageCount}</span>
                            <button type="button" aria-label="Next page" disabled={currentPage >= pageCount}
                                onClick={() => setPage(currentPage + 1)}><ArrowRight size={16} aria-hidden="true" /></button>
                        </div>}
                    </div>
                </>}
        </div>
    </section>;
}
