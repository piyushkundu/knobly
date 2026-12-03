'use client';

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, BarChart3, Check, Eye, Pencil, RefreshCw, Search, Trash2, UserRound, X } from 'lucide-react';
import { BUNDLED_EXAMS } from '@/lib/bundled-exams';
import { LEARNING_COURSE_LABELS, learningCourse } from '@/lib/learning-courses';
import type { useSuperAdmin } from './useSuperAdmin';
import styles from './AdminPeople.module.css';

type Data = ReturnType<typeof useSuperAdmin>;
type Person = { id: string; full_name?: string; email?: string; role?: string; isAdmin?: boolean };
type LegacyRow = Person & { rank?: number; total_xp?: number; current_level?: number; stateDocId?: string | null };
type Exam = { id: string; title: string; category?: string; bundled?: boolean };
type Attempt = {
    id: string;
    user_id?: string;
    test_id?: string;
    status?: string;
    score?: number;
    accuracy?: number;
    question_count?: number;
    points_earned?: number;
    xp_earned?: number;
    started_at?: unknown;
    created_at?: unknown;
    submitted_at?: unknown;
};
type Option = { id: string; option_text?: string; is_correct?: boolean | string };
type AnalyticsRow = { id: string; text?: string; total: number; incorrect: number; accuracy: number; options?: Option[] };

const pageSize = 12;
const completedStates = new Set(['SUBMITTED', 'AUTO_SUBMITTED', 'COMPLETED']);

function personName(person?: Person) {
    return person?.full_name || person?.email || 'Unnamed profile';
}
function isAdmin(person: Person) {
    return person.role === 'admin' || person.isAdmin === true;
}
function matches(search: string, ...fields: (string | undefined)[]) {
    const query = search.trim().toLowerCase();
    return query === '' || fields.some(field => field?.toLowerCase().includes(query));
}
function asNumber(value: unknown) {
    return typeof value === 'number' && Number.isFinite(value) ? value : null;
}
function dateLabel(value: unknown) {
    const raw = value && typeof value === 'object' && 'seconds' in value && typeof value.seconds === 'number'
        ? value.seconds * 1000
        : value;
    if (typeof raw !== 'string' && typeof raw !== 'number') return '—';
    const date = new Date(raw);
    if (!Number.isFinite(date.getTime())) return '—';
    return date.toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
}
function attemptStatus(value?: string) {
    if (value === 'AUTO_SUBMITTED') return { label: 'Auto-submitted', tone: 'green', group: 'complete' };
    if (value && completedStates.has(value)) return { label: 'Completed', tone: 'green', group: 'complete' };
    if (value === 'IN_PROGRESS') return { label: 'In progress', tone: 'amber', group: 'in-progress' };
    return { label: value?.replace(/_/g, ' ') || 'Unknown', tone: 'neutral', group: 'other' };
}
function pageItems<T>(items: T[], page: number) {
    const lastPage = Math.max(1, Math.ceil(items.length / pageSize));
    const number = Math.min(page, lastPage);
    return { number, lastPage, items: items.slice((number - 1) * pageSize, number * pageSize) };
}

function Paging({ total, number, lastPage, onPage }: { total: number; number: number; lastPage: number; onPage: (page: number) => void }) {
    if (!total) return null;
    return <div className={styles.paging}>
        <span aria-live="polite">{(number - 1) * pageSize + 1}–{Math.min(number * pageSize, total)} of {total.toLocaleString('en-IN')}</span>
        {lastPage > 1 && <div className={styles.actions}>
            <button type="button" className={styles.button} disabled={number === 1} onClick={() => onPage(number - 1)} aria-label="Previous page"><ArrowLeft size={15} /></button>
            <span>Page {number} of {lastPage}</span>
            <button type="button" className={styles.button} disabled={number === lastPage} onClick={() => onPage(number + 1)} aria-label="Next page"><ArrowRight size={15} /></button>
        </div>}
    </div>;
}

function SearchInput({ value, label, onChange }: { value: string; label: string; onChange: (value: string) => void }) {
    return <div className={styles.search}>
        <Search size={17} aria-hidden="true" />
        <input type="search" aria-label={label} placeholder={label} value={value} onChange={e => onChange(e.target.value)} />
    </div>;
}
function PanelTable({ label, children }: { label: string; children: ReactNode }) {
    return <div className={styles.scroll} tabIndex={0} role="region" aria-label={label}>
        <table className={styles.table}>{children}</table>
    </div>;
}
function Empty({ title, detail }: { title: string; detail: string }) {
    return <div className={styles.empty}>
        <strong>{title}</strong>
        <p>{detail}</p>
    </div>;
}

export function AdminStudents({ data, onProfile }: { data: Data; onProfile: (profile: Awaited<ReturnType<Data['getUserProfile']>>) => void }) {
    const [view, setView] = useState<'profiles' | 'legacy'>('profiles');
    const [search, setSearch] = useState('');
    const [role, setRole] = useState('all');
    const [page, setPage] = useState(1);
    const [pending, setPending] = useState(false);
    const [message, setMessage] = useState('');
    const [edit, setEdit] = useState<{ id: string; value: string } | null>(null);
    const profiles: Person[] = data.users;
    const points: LegacyRow[] = data.leaderboard;
    const byId = new Map(profiles.map(profile => [profile.id, profile]));
    const matchedProfiles = profiles.filter(person =>
        (role === 'all' || isAdmin(person) === (role === 'admin')) &&
        matches(search, person.full_name, person.email, person.id)
    ).sort((a, b) => personName(a).localeCompare(personName(b)));
    const matchedPoints = points.filter(person => matches(search, person.full_name, person.email, person.id));
    const visibleProfiles = pageItems(matchedProfiles, page);
    const visiblePoints = pageItems(matchedPoints, page);

    function chooseView(next: typeof view) {
        setView(next);
        setPage(1);
        setEdit(null);
        setMessage('');
    }

    async function inspect(person: Person) {
        setPending(true);
        setMessage('');
        try { onProfile(await data.getUserProfile(person)); }
        catch { setMessage('Could not open this profile. Please try again.'); }
        finally { setPending(false); }
    }

    async function remove(person: Person) {
        if (person.id === data.user?.uid || !window.confirm(`Remove the profile, legacy exam points and badges for ${personName(person)}?`)) return;
        setPending(true);
        setMessage('');
        try { await data.deleteUser(person.id); }
        catch { setMessage('Could not remove this profile. Please try again.'); }
        finally { setPending(false); }
    }

    async function updatePoints(row: LegacyRow) {
        if (edit?.id !== row.id) return;
        const value = Number(edit.value);
        if (!edit.value.trim() || !Number.isSafeInteger(value) || value < 0) {
            setMessage('Enter a whole number of points, starting at zero.');
            return;
        }
        if (value === (row.total_xp ?? 0)) {
            setEdit(null);
            setMessage('');
            return;
        }
        if (!window.confirm(`Set legacy exam points for ${personName(row)} to ${value}?`)) return;
        setPending(true);
        setMessage('');
        try {
            await data.updateLeaderboardPoints(row.id, row.stateDocId ?? null, value);
            setEdit(null);
        } catch {
            setMessage('Could not save points. Please try again.');
        } finally {
            setPending(false);
        }
    }

    return <section className={styles.panel} aria-labelledby="admin-student-heading">
        <div className={styles.panelHeading}>
            <span aria-hidden="true" className={styles.headingIcon}><UserRound size={20} /></span>
            <div><h2 id="admin-student-heading">Students</h2><p>Find profiles, review badges, and manage legacy exam points.</p></div>
        </div>
        <div className={styles.tabs} role="group" aria-label="Student view">
            <button type="button" aria-pressed={view === 'profiles'} disabled={pending} onClick={() => chooseView('profiles')}>Profiles <span>{profiles.length}</span></button>
            <button type="button" aria-pressed={view === 'legacy'} disabled={pending} onClick={() => chooseView('legacy')}>Legacy points <span>{points.length}</span></button>
        </div>
        <div className={styles.toolbar}>
            <SearchInput value={search} label="Search name, email or student ID" onChange={value => { setSearch(value); setPage(1); }} />
            {view === 'profiles' && <label className={styles.field}>Role
                <select value={role} onChange={e => { setRole(e.target.value); setPage(1); }}>
                    <option value="all">All roles</option><option value="student">Students</option><option value="admin">Admins</option>
                </select>
            </label>}
        </div>
        {message && <p className={styles.message} role="alert">{message}</p>}
        {view === 'profiles' ? (
            matchedProfiles.length ? <>
                <PanelTable label="Student profiles">
                    <thead><tr><th scope="col">Name</th><th scope="col">Email</th><th scope="col">Role</th><th scope="col">Actions</th></tr></thead>
                    <tbody>{visibleProfiles.items.map(person => <tr key={person.id}>
                        <th scope="row">{personName(person)}</th>
                        <td>{person.email || '—'}</td>
                        <td><span className={styles.tag} data-tone={isAdmin(person) ? 'violet' : 'neutral'}>{isAdmin(person) ? 'Admin' : 'Student'}</span></td>
                        <td><div className={styles.actions}>
                            <button type="button" className={styles.button} disabled={pending} onClick={() => void inspect(person)}><Eye size={14} /> Profile</button>
                            {person.id !== data.user?.uid && <button type="button" className={styles.danger} disabled={pending} onClick={() => void remove(person)}><Trash2 size={14} /> Remove</button>}
                        </div></td>
                    </tr>)}</tbody>
                </PanelTable>
                <Paging total={matchedProfiles.length} number={visibleProfiles.number} lastPage={visibleProfiles.lastPage} onPage={setPage} />
            </> : <Empty title="No profiles found" detail={search || role !== 'all' ? 'Try a different search or role.' : 'Profiles appear here after students register.'} />
        ) : <>
            <p className={styles.note}>Legacy exam points support student levels and badges. Course ranks and Daily 10 activity can be viewed in Course activity.</p>
            {matchedPoints.length ? <>
                <PanelTable label="Legacy exam points">
                    <thead><tr><th scope="col">Rank</th><th scope="col">Student</th><th scope="col">Points</th><th scope="col">Level</th><th scope="col">Actions</th></tr></thead>
                    <tbody>{visiblePoints.items.map(row => <tr key={row.id}>
                        <td>#{row.rank ?? '—'}</td>
                        <th scope="row">{personName(row)}{row.email && <small>{row.email}</small>}</th>
                        <td>{edit?.id === row.id ? (
                            <form className={styles.actions} onSubmit={e => { e.preventDefault(); void updatePoints(row); }}>
                                <input aria-label={`Legacy points for ${personName(row)}`} value={edit.value} type="number" min={0} step={1} required
                                    className={styles.pointsInput} onChange={e => setEdit({ id: row.id, value: e.target.value })} disabled={pending} />
                                <button type="submit" className={styles.button} disabled={pending} aria-label="Save points"><Check size={15} /></button>
                                <button type="button" className={styles.button} disabled={pending} aria-label="Cancel points edit" onClick={() => { setEdit(null); setMessage(''); }}><X size={15} /></button>
                            </form>
                        ) : <strong className={styles.points}>{(row.total_xp ?? 0).toLocaleString('en-IN')}</strong>}</td>
                        <td><span className={styles.tag} data-tone="violet">Level {row.current_level ?? 1}</span></td>
                        <td><div className={styles.actions}>
                            <button type="button" className={styles.button} disabled={pending || edit?.id === row.id} onClick={() => { setEdit({ id: row.id, value: String(row.total_xp ?? 0) }); setMessage(''); }}>
                                <Pencil size={14} /> Edit points
                            </button>
                            <button type="button" className={styles.button} disabled={pending} onClick={() => void inspect(byId.get(row.id) ?? row)}><Eye size={14} /> Profile</button>
                        </div></td>
                    </tr>)}</tbody>
                </PanelTable>
                <Paging total={matchedPoints.length} number={visiblePoints.number} lastPage={visiblePoints.lastPage} onPage={setPage} />
            </> : <Empty title="No legacy points found" detail="Try a different name, email or student ID." />}
        </>}
    </section>;
}

export function AdminResults({ data, onReview, refreshKey }: {
    data: Data;
    onReview: (detail: Awaited<ReturnType<Data['viewAttemptDetail']>>) => void;
    refreshKey?: number;
}) {
    const { loadResults, resultsLoading, resultsError } = data;
    useEffect(() => { void loadResults(); }, [loadResults, refreshKey]);
    const [view, setView] = useState<'attempts' | 'analytics'>('attempts');
    const [search, setSearch] = useState('');
    const [course, setCourse] = useState('all');
    const [status, setStatus] = useState('all');
    const [testId, setTestId] = useState('');
    const [page, setPage] = useState(1);
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState('');
    const [analyticsTest, setAnalyticsTest] = useState('');
    const [analytics, setAnalytics] = useState<AnalyticsRow[] | null>(null);
    const [analyticsPage, setAnalyticsPage] = useState(1);
    const people = useMemo(() => new Map<string, Person>(data.users.map(person => [person.id, person])), [data.users]);
    const tests = useMemo(() => {
        const catalog = new Map<string, Exam>(data.tests.map(test => [test.id, test]));
        BUNDLED_EXAMS.forEach(test => catalog.set(test.id, { ...test, bundled: true }));
        return catalog;
    }, [data.tests]);
    function canReview(attempt: Attempt) {
        return !!attempt.test_id && !tests.get(attempt.test_id)?.bundled;
    }
    function matchesCourse(exam?: Exam) {
        if (course === 'all') return true;
        if (!exam) return course === 'unknown';
        return learningCourse(exam.category) === course;
    }

    const testOptions = Array.from(tests.values()).filter(matchesCourse).sort((a, b) => a.title.localeCompare(b.title));
    const attempts: Attempt[] = data.results;
    const filteredAttempts = attempts.filter(attempt => {
        const exam = tests.get(attempt.test_id ?? '');
        const person = people.get(attempt.user_id ?? '');
        return matchesCourse(exam) && (!testId || attempt.test_id === testId) &&
            (status === 'all' || attemptStatus(attempt.status).group === status) &&
            matches(search, exam?.title, attempt.test_id, person?.full_name, person?.email, attempt.user_id);
    });
    const visible = pageItems(filteredAttempts, page);
    const visibleAnalytics = pageItems(analytics ?? [], analyticsPage);

    async function review(attempt: Attempt, title: string, name: string) {
        setBusy(true);
        setMessage('');
        try {
            const detail = await data.viewAttemptDetail(attempt);
            onReview({ ...detail, userName: detail.userName || name, testTitle: detail.testTitle || title });
        } catch { setMessage('Could not open this attempt. Please try again.'); }
        finally { setBusy(false); }
    }

    async function loadAnalytics() {
        if (!analyticsTest) return;
        setBusy(true);
        setMessage('');
        try {
            setAnalytics(await data.getTestAnalytics(analyticsTest));
            setAnalyticsPage(1);
        } catch { setMessage('Could not load the question analytics. Please try again.'); }
        finally { setBusy(false); }
    }

    return <section className={styles.panel} aria-labelledby="admin-results-heading">
        <div className={styles.panelHeading}>
            <span aria-hidden="true" className={styles.headingIcon}><BarChart3 size={20} /></span>
            <div><h2 id="admin-results-heading">Results</h2><p>Search recent attempts by course, test or student.</p></div>
        </div>
        <div className={styles.tabs} role="group" aria-label="Results view">
            <button type="button" aria-pressed={view === 'attempts'} disabled={busy} onClick={() => { setView('attempts'); setMessage(''); }}>Student attempts</button>
            <button type="button" aria-pressed={view === 'analytics'} disabled={busy} onClick={() => { setView('analytics'); setMessage(''); }}>Question analytics</button>
        </div>
        {(message || (view === 'attempts' && resultsError)) && <p className={styles.message} role="alert">{message || resultsError}</p>}
        {view === 'attempts' ? <>
            <div className={styles.toolbar}>
                <SearchInput value={search} label="Search student or test" onChange={value => { setSearch(value); setPage(1); }} />
                <label className={styles.field}>Course
                    <select value={course} onChange={e => { setCourse(e.target.value); setTestId(''); setPage(1); }}>
                        <option value="all">All courses</option><option value="olevel">O Level</option><option value="ccc">CCC</option><option value="unknown">Unlisted test</option>
                    </select>
                </label>
                <label className={styles.field}>Status
                    <select value={status} onChange={e => { setStatus(e.target.value); setPage(1); }}>
                        <option value="all">All statuses</option><option value="complete">Completed</option><option value="in-progress">In progress</option><option value="other">Other</option>
                    </select>
                </label>
                <label className={styles.field}>Test
                    <select value={testId} onChange={e => { setTestId(e.target.value); setPage(1); }}>
                        <option value="">All tests</option>{testOptions.map(exam => <option key={exam.id} value={exam.id}>{exam.title}</option>)}
                    </select>
                </label>
                <button type="button" className={styles.button} disabled={busy || resultsLoading} onClick={() => { setPage(1); void loadResults(); }}><RefreshCw size={14} /> {resultsLoading ? 'Loading…' : 'Reload'}</button>
            </div>
            <p className={styles.note}>Filters apply to up to 50 recent attempts. Detailed review is available for tests in the managed question bank.</p>
            {filteredAttempts.length ? <>
                <PanelTable label="Recent student attempts">
                    <thead><tr><th scope="col">Student</th><th scope="col">Test</th><th scope="col">Score</th><th scope="col">Accuracy</th><th scope="col">Points</th><th scope="col">Started</th><th scope="col">Status</th><th scope="col">Review</th></tr></thead>
                    <tbody>{visible.items.map(attempt => {
                        const exam = tests.get(attempt.test_id ?? '');
                        const person = people.get(attempt.user_id ?? '');
                        const title = exam?.title || attempt.test_id || 'Unknown test';
                        const name = person ? personName(person) : attempt.user_id || 'Unknown student';
                        const state = attemptStatus(attempt.status);
                        const score = asNumber(attempt.score);
                        const accuracy = asNumber(attempt.accuracy);
                        const points = asNumber(attempt.points_earned) ?? asNumber(attempt.xp_earned);
                        return <tr key={attempt.id}>
                            <th scope="row">{name}{person?.email && name !== person.email && <small>{person.email}</small>}</th>
                            <td>{title}{exam && <small>{LEARNING_COURSE_LABELS[learningCourse(exam.category)]}{exam.bundled ? ' · Built-in' : ''}</small>}</td>
                            <td className={styles.metric}>{score === null ? '—' : attempt.question_count ? `${score}/${attempt.question_count}` : score}</td>
                            <td className={styles.metric}>{accuracy === null ? '—' : `${accuracy}%`}</td>
                            <td className={styles.points}>{points ?? '—'}</td>
                            <td className={styles.time}>{dateLabel(attempt.started_at ?? attempt.created_at)}</td>
                            <td><span className={styles.tag} data-tone={state.tone}>{state.label}</span></td>
                            <td>{canReview(attempt) ? <button type="button" className={styles.button} disabled={busy} aria-label={`Review ${name}: ${title}`} onClick={() => void review(attempt, title, name)}><Eye size={14} /> View</button> : '—'}</td>
                        </tr>;
                    })}</tbody>
                </PanelTable>
                <Paging total={filteredAttempts.length} number={visible.number} lastPage={visible.lastPage} onPage={setPage} />
            </> : <Empty title={resultsLoading ? 'Loading attempts…' : 'No attempts found'} detail={attempts.length ? 'Try changing the search or filters.' : 'Recent test attempts will appear here.'} />}
        </> : <>
            <div className={styles.toolbar}>
                <label className={styles.field}>Managed test
                    <select value={analyticsTest} disabled={busy} onChange={e => { setAnalyticsTest(e.target.value); setAnalytics(null); setMessage(''); }}>
                        <option value="">Choose a test</option>
                        {Array.from(tests.values()).filter(exam => !exam.bundled).sort((a, b) => a.title.localeCompare(b.title)).map(exam => <option key={exam.id} value={exam.id}>{exam.title}</option>)}
                    </select>
                </label>
                <button type="button" className={styles.primary} disabled={!analyticsTest || busy} onClick={() => void loadAnalytics()}>{busy ? 'Loading…' : 'Load analytics'}</button>
            </div>
            {analytics?.length ? <>
                <PanelTable label="Question analytics">
                    <thead><tr><th scope="col">Question</th><th scope="col">Responses</th><th scope="col">Incorrect</th><th scope="col">Accuracy</th></tr></thead>
                    <tbody>{visibleAnalytics.items.map(question => <tr key={question.id}>
                        <th scope="row" className={styles.question}>
                            {question.text || 'Question text unavailable'}
                            {question.options?.length ? <ul>{question.options.map(option => {
                                const correct = option.is_correct === true || option.is_correct === 'true';
                                return <li key={option.id} data-correct={correct ? 'true' : undefined}>
                                    {correct && <><Check size={13} aria-hidden="true" /> <span className="sr-only">Correct answer: </span></>}
                                    {option.option_text}
                                </li>;
                            })}</ul> : null}
                        </th>
                        <td className={styles.metric}>{question.total}</td><td className={styles.metric}>{question.incorrect}</td>
                        <td><span className={styles.tag} data-tone={question.total ? (question.accuracy < 50 ? 'amber' : 'green') : 'neutral'}>
                            {question.total ? `${question.accuracy}%` : '—'}
                        </span></td>
                    </tr>)}</tbody>
                </PanelTable>
                <Paging total={analytics.length} number={visibleAnalytics.number} lastPage={visibleAnalytics.lastPage} onPage={setAnalyticsPage} />
            </> : <Empty title={analytics ? 'No questions to analyse' : 'Question analytics'} detail={analytics ? 'Choose a test with a managed question bank.' : 'Choose a managed test to see which questions students miss most often.'} />}
        </>}
    </section>;
}
