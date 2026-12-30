'use client';
import LoadingView from '@/components/layout/LoadingView';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowLeft, ArrowRight, Bookmark, BookOpen, CheckCircle2, ChevronDown, ChevronRight, Code2, ExternalLink, Flame, Globe, GraduationCap, HelpCircle, Loader2, LogOut, Monitor, Play, RotateCcw, Search, Sparkles, Target, TrendingUp, Trophy, X, Zap } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import LoginModal from '@/components/auth/LoginModal';
import { useDashboard } from './useDashboard';
import DashboardTestList from './DashboardTestList';
import CourseLeaderboard from './CourseLeaderboard';
import DailyPracticePreference from '@/components/learning/DailyPracticePreference';
import { practiceRequest, useLearning } from '@/components/learning/useLearning';
import ProgressChart from '@/components/learning/ProgressChart';
import { DashboardGreeting, DailyProgress, RankJourney } from './DashboardHighlights';
import { latestScoreComparison } from '@/lib/dashboard-highlights';
import { CCC_CHAPTER_TESTS, CCC_MOCK_QUESTIONS, CCC_MOCK_TESTS, CCC_QUESTIONS_PER_TEST, CCC_SYLLABUS_URL, getCccTest } from '@/lib/ccc-catalog';
import { getBundledExam } from '@/lib/bundled-exams';
import { getWebTest, WEB_GROUPS, WEB_SYLLABUS_URL } from '@/lib/web-design-tests';
import { getItToolsMock, IT_TOOLS_MOCK_MINUTES, IT_TOOLS_MOCK_QUESTIONS, IT_TOOLS_SYLLABUS_URL } from '@/lib/it-tools-mocks';
import { LEARNING_COURSE_LABELS, OLE_LEVEL_SUBJECTS, learningCourse, learningProgressSummary, learningSubject, type LearningCourse, type LearningSubject } from '@/lib/learning-courses';
import styles from './dashboard.module.css';
import cccStyles from './ccc-dashboard.module.css';

const completed = (status?: string) => status === 'SUBMITTED' || status === 'AUTO_SUBMITTED';
const COURSE_OPTIONS = [
    { id: 'olevel', icon: GraduationCap, description: 'IT Tools, Web Design, Python & IoT' },
    { id: 'ccc', icon: Monitor, description: 'Chapter tests & full mock exams' },
] as const;
const SUBJECT_ICONS = { 'it-tools': Monitor, 'web-design': Globe, python: Code2, iot: Target };
const CCC_GROUPS = [
    { kind: 'chapter', title: 'CCC Chapter Tests', description: CCC_QUESTIONS_PER_TEST + ' questions · 45 min each' },
    { kind: 'mock', title: 'CCC Full Mock Tests', description: CCC_MOCK_QUESTIONS + ' questions · 90 min each' },
] as const;
function Metric({ label, value, help, icon }: { label: string; value: string | number | null; help: string; icon: React.ReactNode }) {
    const percent = typeof value === 'string' && value.endsWith('%') ? Number.parseFloat(value) : NaN;
    return <div className={styles.metric} data-stat={label}>
        {Number.isFinite(percent) && <div className="kl-score" aria-hidden="true"><i key={percent} style={{width:Math.max(0,Math.min(percent,100))+'%'}}/></div>}
        <div className={styles.metricIcon}>{icon}</div><div><strong>{value===null?<i className="kl-value" role="status" aria-label="Loading"/>:<b className="kl-number" key={value}>{value}</b>}</strong><span>{label}</span></div><details className={styles.metricHelp}><summary aria-label={'About ' + label}><HelpCircle size={14}/></summary><p>{help}</p></details></div>;
}
export default function DashboardPage() {
    const d = useDashboard(), { user, loading: authLoading, logout } = useAuth();
    const params = useSearchParams();
    const requestedSubject = params.get('subject');
    const initialCourse = learningCourse(params.get('course') ?? requestedSubject);
    const [courseChoice, setCourseChoice] = useState<{ initial: LearningCourse; selected: LearningCourse } | null>(null);
    const course = courseChoice?.initial === initialCourse ? courseChoice.selected : initialCourse;
    const learning = useLearning(user, course);
    const initialSubject = OLE_LEVEL_SUBJECTS.find(option => option.id === requestedSubject)?.id ?? 'it-tools';
    const [subjectChoice, setSubjectChoice] = useState<{ initial: LearningSubject; selected: LearningSubject } | null>(null);
    const subject = subjectChoice?.initial === initialSubject ? subjectChoice.selected : initialSubject;
    const [search, setSearch] = useState(''), [status, setStatus] = useState('all'), [duration, setDuration] = useState('all');
    const [analysing, setAnalysing] = useState(false);
    const [analysis, setAnalysis] = useState<{ course: LearningCourse; message: string } | null>(null);
    const [actionFailure, setActionFailure] = useState<{ course: LearningCourse; message: string } | null>(null);
    const [showHistory, setShowHistory] = useState(false);
    const searchInput = useRef<HTMLInputElement>(null);
    const testResults = useRef<HTMLDivElement>(null);
    useEffect(() => {
        if (testResults.current) testResults.current.scrollTop = 0;
    }, [course, subject, search, status, duration]);

    if (authLoading) return <LoadingView full kind="dashboard"/>;
    if (!user) return <LoginModal isOpen onClose={() => { window.location.href = '/'; }}/>;
    const data = learning.data, firstName = (d.profile?.full_name || user.displayName || 'Student').split(' ')[0];
    const tests = [...d.availableTests, ...d.lockedTests];
    const courseLabel = LEARNING_COURSE_LABELS[course];
    const cccSelected = course === 'ccc';
    const practiceHref = '/practice?course=' + course;
    const testCourse = (test: { id?: string; category?: string }) => test.id && getCccTest(test.id)
        ? 'ccc' : learningCourse(test.category);
    const matches = (test: { id: string; title: string; category?: string; duration_minutes?: number }) =>
        testCourse(test) === course &&
        (test.title + ' ' + (test.category || '')).toLowerCase().includes(search.trim().toLowerCase()) &&
        (status === 'all' || (status === 'attempted' ? d.attemptedTestIds.has(test.id) : !d.attemptedTestIds.has(test.id))) &&
        (duration === 'all' || (test.duration_minutes || 0) <= Number(duration)) &&
        (cccSelected || learningSubject(test.category, test.title) === subject);
    const available = d.availableTests.filter(matches);
    const locked = d.lockedTests.filter(matches);
    const simple = tests.some(test => testCourse(test) === course && !getBundledExam(test.id))
        ? []
        : d.simpleTests.filter(test => test.is_active === true && !getBundledExam(test.id) && matches(test));
    const itToolsMocks = available.filter(test => getItToolsMock(test.id));
    const webGroups = WEB_GROUPS.map(group => ({
        ...group, tests: available.filter(test => getWebTest(test.id)?.kind === group.kind),
    })).filter(group => group.tests.length);
    const otherOLevelTests = [...available.filter(test => !getItToolsMock(test.id) && !getWebTest(test.id)), ...simple];
    const cccGroups = cccSelected ? CCC_GROUPS.map(group => ({
        ...group,
        tests: available.filter(test => getCccTest(test.id)?.kind === group.kind),
    })) : [];
    const otherCccAvailable = cccSelected ? available.filter(test => !getCccTest(test.id)) : [];
    const hasOtherCccTests = otherCccAvailable.length + locked.length + simple.length > 0;
    const history = d.attemptHistory.filter(attempt =>
        testCourse({ id: attempt.test_id, category: attempt.category }) === course);
    const recent = history.filter(attempt => completed(attempt.status));
    const progress = learningProgressSummary(recent);
    const comparison = latestScoreComparison(history);
    const chart = recent.slice(0, 10).reverse().filter(row => row.total_marks > 0).map(row =>
        ({ label: row.test_title, value: (row.score || 0) / row.total_marks * 100 }));
    const courseTests = d.availableTests.filter(test => testCourse(test) === course);
    const availableById = new Map(courseTests.map(test => [test.id, test]));
    const resume = d.allAttempts.filter(attempt => {
        const test = availableById.get(attempt.test_id);
        const minutes = getCccTest(attempt.test_id) && attempt.question_order?.length === 20 ? 18 : test?.duration_minutes;
        return attempt.status === 'IN_PROGRESS' && test?.mode === 'PRACTICE' &&
            Date.parse(attempt.started_at || '') + (minutes || 0) * 60_000 > Date.now();
    }).sort((a, b) => String(b.started_at).localeCompare(String(a.started_at)))[0];
    const courseTopics = data?.topics.filter(topic =>
        testCourse({ id: topic.testId, category: topic.category }) === course) ?? [];
    const recommended = courseTopics.find(topic => topic.wrong > 0);
    const liveTests = d.liveTests.filter(test => testCourse(test) === course);
    const goalDays = data?.completedDays.filter(day => day >= data.week && day <= data.day).length || 0;
    const daily = data?.daily;
    const analysisMessage = analysis?.course === course ? analysis.message : '';
    const actionError = actionFailure?.course === course ? actionFailure.message : '';
    const dailyLabel = daily?.status === 'completed' ? 'Review today’s answers' : daily ? 'Continue Daily 10' : 'Start Daily 10';
    const analyse = async () => {
        setAnalysing(true); setActionFailure(null);
        try {
            let remaining = 1, iterations = 0;
            while (remaining > 0 && iterations++ < 100) {
                const result = await practiceRequest<{ remaining: number; analysed: number }>(user, { action: 'sync', course });
                remaining = result.remaining;
                setAnalysis({ course, message: result.analysed + ' completed tests analysed' + (remaining ? ' · ' + remaining + ' remaining' : '') });
            }
            await learning.refresh();
        } catch (error) { setActionFailure({ course, message: error instanceof Error ? error.message : 'Analysis could not finish. Please try again.' }); }
        finally { setAnalysing(false); }
    };
    const lessonLink = (category: string) => learningCourse(category) === 'ccc' ? '/ccc'
        : OLE_LEVEL_SUBJECTS.find(option => option.id === learningSubject(category))?.href || '/it-tools';
    return <div className={styles.page}>
        <header className={styles.header}><Link href="/" className={styles.brand}><span>K.</span><div>KNOBLY<small>YOUR LEARNING SPACE</small></div></Link>
            <nav><Link href="/"><Globe size={15}/>Home</Link><a href="#tests"><BookOpen size={15}/>Tests</a><a href="#progress"><TrendingUp size={15}/>Progress</a><Link href="/notes">Notes</Link></nav>
            <button className={styles.logout} onClick={logout} aria-label="Log out"><LogOut size={16}/><span>Log out</span></button>
        </header>
        <main className={styles.container}>
            <div className={styles.coursePicker} role="group" aria-label="Course">
                {COURSE_OPTIONS.map(({ id, icon: Icon, description }) => (
                    <button key={id} type="button" aria-pressed={course === id} onClick={() => {
                        if (course === id) return;
                        setCourseChoice({ initial: initialCourse, selected: id });
                        setSearch('');
                        setStatus('all');
                        setDuration('all');
                        setShowHistory(false);
                    }}>
                        <span className={styles.courseIcon}><Icon size={20} aria-hidden="true"/></span>
                        <span><strong>{LEARNING_COURSE_LABELS[id]}</strong><small>{description}</small></span>
                        {course === id && <CheckCircle2 className={styles.courseSelected} size={16} aria-hidden="true"/>}
                    </button>
                ))}
            </div>
            <section className={styles.welcome}><div><DashboardGreeting name={firstName}/>
                <div className={styles.heroActions}>
                    {resume ? <Link href={'/test/' + resume.test_id + '?resume=' + resume.id}><Play size={15}/>Continue test</Link>
                        : <Link href={practiceHref}><Play size={15}/>{dailyLabel}</Link>}
                    <a href="#tests">Explore {courseLabel} tests<ArrowRight size={15}/></a>
                </div>
                {resume && <p className={styles.heroTestName}>{availableById.get(resume.test_id)?.title}</p>}
            </div>
                {cccSelected ? <div className={styles.cccHeroSummary}>
                    <Monitor size={24} aria-hidden="true"/><div><strong>NIELIT CCC</strong><small>{CCC_CHAPTER_TESTS.length} chapter tests · {CCC_MOCK_TESTS.length} full mocks</small></div>
                </div> : <RankJourney ranks={d.RANKS} current={d.currentRank} points={d.totalPoints} progress={d.rankProgressPercent} next={d.nextRank} remaining={d.pointsToNextRank}/>}
            </section>
            <div className={styles.metrics} role="group" aria-label={courseLabel + ' progress summary'}>
                <Metric label="Tests completed" value={d.isLoadingMain ? null : progress.completed} icon={<CheckCircle2 size={20}/>} help={'Number of different ' + courseLabel + ' tests you have submitted.'}/>
                <Metric label="First-attempt score" value={d.isLoadingMain ? null : progress.firstScore === null ? '—' : progress.firstScore + '%'} icon={<TrendingUp size={20}/>} help="Average of your first scores for the tests you completed in this course."/>
                <Metric label="Accuracy" value={d.isLoadingMain ? null : progress.accuracy === null ? '—' : progress.accuracy + '%'} icon={<Target size={20}/>} help="Average recorded accuracy on first attempts in this course."/>
                <Metric label="Best test score" value={d.isLoadingMain ? null : progress.best === null ? '—' : progress.best + '%'} icon={<Zap size={20}/>} help="Highest score percentage achieved on any test in this course, including retakes."/>
            </div>
            {comparison && <div className={styles.scoreInsight} data-direction={comparison.change > 0 ? 'up' : comparison.change < 0 ? 'down' : 'steady'}><TrendingUp size={17} aria-hidden="true"/><p><strong>{comparison.change > 0 ? '+' : ''}{comparison.change} percentage points</strong> on your latest <b>{comparison.title}</b> attempt <span>· compared with your previous attempt at the same test</span></p></div>}
            {(learning.error || actionError) && <div className={styles.error} role="alert">{actionError || learning.error}{learning.error && <button onClick={learning.refresh}>Retry</button>}</div>}
            <div className={styles.featureGrid}>
                <section className={styles.daily} data-complete={daily?.status === 'completed' || undefined}>
                    <div className={styles.dailyCopy}>
                        <h2>{courseLabel} Daily 10</h2>
                        <p>{cccSelected ? 'Practise 10 questions from the CCC syllabus.' : 'Choose one or more O Level books for your daily questions.'}</p>
                        {data?.localPreview && <p>Local preview · Practice data stays in this preview.</p>}
                        {!cccSelected && <DailyPracticePreference user={user} books={data?.dailyBooks} todayBooks={daily?.books} onSaved={() => { void learning.refresh(); }}/>}
                        <Link href={practiceHref} className={styles.dailyButton}>{dailyLabel}<ArrowRight size={17}/></Link>
                        <small>{daily?.status === 'completed' ? daily.score + '/' + daily.total + ' correct today · saved for review' : daily ? daily.answered + '/' + daily.total + ' answered · pick up where you left off' : 'Saves as you go · refreshes at midnight, India time'}</small>
                    </div>
                    <DailyProgress daily={daily} userId={user.uid + '-' + course} day={data?.day}/>
                </section>
                <div className={styles.revisionCards} id="revision"><Link href={practiceHref + '&mode=wrong'} className={styles.revision}><div className={styles.revisionIcon}><RotateCcw size={20}/></div><span>{data ? data.wrongCount : '—'}<small>questions to revisit</small></span><h3>Wrong Answers Notebook</h3><p>Turn past mistakes into your next improvement.</p><b>Revise mistakes<ArrowRight size={15}/></b></Link>
                    <Link href={practiceHref + '&mode=bookmarks'} className={styles.bookmarks}><Bookmark size={20}/><div><h3>Saved for later <span>{data?.bookmarks.length || 0}</span></h3><p>Your personal revision collection.</p></div><ChevronRight size={18}/></Link></div>
            </div>
            <div className={styles.mainGrid}>
                <div className={styles.mainColumn}>
                    <section className={styles.card} id="tests"><div className={styles.sectionTitle}><div><span className={styles.eyebrow}>{courseLabel}</span><h2>Available tests <small>{available.length + locked.length + simple.length}</small></h2></div><BookOpen size={22}/></div>
                        <div className={styles.filters}><div className={styles.search} role="search" aria-label="Find an available test"><span className={styles.searchIcon}><Search size={18} aria-hidden="true"/></span><input ref={searchInput} type="search" autoComplete="off" value={search} onChange={event => setSearch(event.target.value)} placeholder="Search tests or chapters…" aria-label="Search tests"/>{search && <button type="button" className={styles.clearSearch} aria-label="Clear search" onClick={() => { setSearch(''); searchInput.current?.focus(); }}><X size={15}/></button>}</div>
                            <select aria-label="Attempt status" value={status} onChange={event => setStatus(event.target.value)}><option value="all">All attempts</option><option value="unattempted">Not attempted</option><option value="attempted">Attempted</option></select>
                            <select aria-label="Maximum duration" value={duration} onChange={event => setDuration(event.target.value)}><option value="all">Any duration</option><option value="15">Up to 15 min</option><option value="30">Up to 30 min</option><option value="60">Up to 60 min</option><option value="90">Up to 90 min</option><option value="120">Up to 120 min</option></select></div>
                        {!cccSelected && <div className={styles.subjects} role="group" aria-label="O Level subjects">
                            {OLE_LEVEL_SUBJECTS.map(option => {
                                const Icon = SUBJECT_ICONS[option.id];
                                const selected = subject === option.id;
                                return <button type="button" key={option.id} data-subject={option.id} aria-pressed={selected}
                                    onClick={() => {
                                        if (selected) return;
                                        setSubjectChoice({ initial: initialSubject, selected: option.id });
                                        setSearch('');
                                    }}>
                                    <Icon size={18} aria-hidden="true"/>{option.label}
                                    {selected && <CheckCircle2 size={15} aria-hidden="true"/>}
                                </button>;
                            })}
                        </div>}
                        {cccSelected && <div className={cccStyles.catalogNote}>
                            <div><strong>NIELIT CCC practice</strong><p>{CCC_CHAPTER_TESTS.length} chapter tests · {CCC_MOCK_TESTS.length} full mocks · English and Hindi</p></div>
                            <div className={cccStyles.catalogLinks}>
                                <a href={CCC_SYLLABUS_URL} target="_blank" rel="noreferrer">Official syllabus <ExternalLink size={13} aria-hidden="true"/></a>
                                <a href="#ccc-leaderboard">CCC leaderboard <Trophy size={13} aria-hidden="true"/></a>
                            </div>
                        </div>}
                        <div ref={testResults} className={styles.testList + ' ' + styles.testResultsViewport} role="region" aria-label="Available test results" tabIndex={0}>
                            {d.isLoadingMain ? <LoadingView kind="courses" label="Loading your tests"/> : cccSelected ? <>
                                {cccGroups.map(group => (
                                    <section key={group.kind} className={cccStyles.testGroup} aria-labelledby={'ccc-group-' + group.kind}>
                                        <header className={cccStyles.groupHeader}>
                                            <h3 id={'ccc-group-' + group.kind}>{group.title}</h3>
                                            <span aria-label={group.tests.length + ' matching tests'}>{group.tests.length}</span>
                                            <p>{group.description}</p>
                                        </header>
                                        <div className={styles.testList}>
                                            {group.tests.length ? <DashboardTestList available={group.tests} locked={[]} simple={[]} subject="all" attempted={d.attemptedTestIds} history={d.allAttempts}/> :
                                                <p className={styles.empty}>No tests match the selected filters.</p>}
                                        </div>
                                    </section>
                                ))}
                                {hasOtherCccTests && <section className={cccStyles.testGroup} aria-labelledby="ccc-group-other">
                                    <header className={cccStyles.groupHeader}><h3 id="ccc-group-other">Other CCC Tests</h3></header>
                                    <div className={styles.testList}><DashboardTestList available={[...otherCccAvailable, ...simple]} locked={locked} simple={[]} subject="all" attempted={d.attemptedTestIds} history={d.allAttempts}/></div>
                                </section>}
                            </> : <>
                                {(otherOLevelTests.length > 0 || locked.length > 0 || (!itToolsMocks.length && !webGroups.length)) &&
                                    <DashboardTestList available={otherOLevelTests} locked={locked} simple={[]} subject="all" attempted={d.attemptedTestIds} history={d.allAttempts}/>}
                                {webGroups.map(group => (
                                    <section key={group.kind} className={styles.itToolsMockGroup} aria-labelledby={'web-' + group.kind}>
                                        <header className={styles.itToolsMockHeader}>
                                            <div>
                                                <h3 id={'web-' + group.kind}>{group.label}</h3>
                                                <p>M2-R5.1 · {group.count} MCQs · {group.minutes} min · Hindi and English</p>
                                            </div>
                                            <a href={WEB_SYLLABUS_URL} target="_blank" rel="noreferrer">NIELIT syllabus <ExternalLink size={13} aria-hidden="true"/></a>
                                        </header>
                                        <div className={styles.testList}>
                                            <DashboardTestList available={group.tests} locked={[]} simple={[]} subject="all" attempted={d.attemptedTestIds} history={d.allAttempts}/>
                                        </div>
                                    </section>
                                ))}
                                {itToolsMocks.length > 0 && <section className={styles.itToolsMockGroup} aria-labelledby="it-tools-full-mocks">
                                    <header className={styles.itToolsMockHeader}>
                                        <div>
                                            <h3 id="it-tools-full-mocks">IT Tools Full Mock Tests</h3>
                                            <p>{IT_TOOLS_MOCK_QUESTIONS} MCQs · {IT_TOOLS_MOCK_MINUTES} min · Hindi and English</p>
                                        </div>
                                        <a href={IT_TOOLS_SYLLABUS_URL} target="_blank" rel="noreferrer">NIELIT syllabus <ExternalLink size={13} aria-hidden="true"/></a>
                                    </header>
                                    <div className={styles.testList}>
                                        <DashboardTestList available={itToolsMocks} locked={[]} simple={[]} subject="all" attempted={d.attemptedTestIds} history={d.allAttempts}/>
                                    </div>
                                </section>}
                            </>}
                        </div>
                    </section>
                    <section className={styles.card} id="progress"><div className={styles.sectionTitle}><div><h2>{courseLabel} progress</h2></div><TrendingUp size={22}/></div><p className={styles.caption}>{chart.length ? 'Your last ' + chart.length + ' completed test scores, including retakes. Select a point to see the test and score.' : 'Complete a ' + courseLabel + ' test to see your score history here.'}</p><ProgressChart entries={chart}/>
                        {recent.length > 0 && <div className={styles.attempts}>
                            <h3>Recent tests</h3>
                            <div id="recent-tests" className={styles.reviewList}>
                                {recent.slice(0, showHistory ? 20 : 5).map(row => {
                                    const topic = cccSelected ? null : learningSubject(row.category, row.test_title);
                                    const Icon = topic ? SUBJECT_ICONS[topic] : cccSelected ? Monitor : BookOpen;
                                    return <Link key={row.id} href={'/review/' + row.id} data-subject={topic ?? course} className={styles.reviewRow}>
                                        <span className={styles.reviewIcon}><Icon size={19} aria-hidden="true"/></span>
                                        <div className={styles.reviewTitle}>
                                            <strong>{row.test_title}</strong>
                                            {row.submitted_at && <time dateTime={row.submitted_at}>{new Date(row.submitted_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</time>}
                                        </div>
                                        <b className={styles.reviewScore}>{row.total_marks ? Math.round((row.score || 0) / row.total_marks * 100) + '%' : row.score + ' correct'}</b>
                                        <span className={styles.reviewAction}>Review<ArrowRight size={15} aria-hidden="true"/></span>
                                    </Link>;
                                })}
                            </div>
                            {recent.length > 5 && <button type="button" className={styles.historyToggle} aria-expanded={showHistory} aria-controls="recent-tests" onClick={() => setShowHistory(!showHistory)}>
                                {showHistory ? 'Show fewer tests' : 'Show last ' + Math.min(20, recent.length) + ' tests'}<ChevronDown size={16} aria-hidden="true"/>
                            </button>}
                        </div>}
                        {Boolean(data?.recent.length) && <div className={styles.practiceHistory}>
                            <h3>Daily practice & revision</h3>
                            {data?.recent.slice(0, 5).map(row => {
                                const label = row.kind === 'daily' ? 'Daily 10' : row.kind === 'wrong' ? 'Mistake revision' : 'Saved questions';
                                const complete = row.status === 'completed';
                                const score = complete ? row.score + '/' + row.total : row.answered + '/' + row.total + ' answered';
                                return <div key={row.id}>
                                    <span>{row.day} · {label}</span>
                                    <span className={styles.practiceHistoryActions}>
                                        <b>{score}</b>
                                        {complete && row.kind === 'daily' && <Link
                                            href={'/practice?review=' + encodeURIComponent(row.id) + (row.course ? '&course=' + row.course : '')}
                                            aria-label={'Review Daily 10 answers for ' + row.day}>
                                            Review answers<ChevronRight size={13} aria-hidden="true"/>
                                        </Link>}
                                    </span>
                                </div>;
                            })}
                        </div>}
                    </section>
                </div>
                <aside id="weekly" className={styles.sidebar}>
                    <CourseLeaderboard key={course} course={course} user={user} rows={d.leaderboard} ownRank={d.ownExamRank} getRankForPoints={d.getRankForPoints}
                        weekly={data?.weekly} ownWeekly={data?.ownWeekly} streak={data?.streak}
                        weeklyLoading={learning.loading || (!data && !learning.error)} weeklyError={learning.error} onWeeklyRetry={learning.refresh}/>
                    <section className={styles.card}><div className={styles.sectionTitle}><div><span className={styles.eyebrow}>FOCUS ON WHAT MATTERS</span><h2>Your next step</h2></div><Sparkles size={21}/></div>
                        {recommended ? <><h3 className={styles.recommendTitle}>Revisit {recommended.topic}</h3><p className={styles.caption}>{recommended.accuracy}% accuracy across {recommended.seen} answered questions. A short revision can help.</p><Link className={styles.secondaryButton} href={lessonLink(recommended.category)}><BookOpen size={15}/>Open related course<ArrowRight size={15}/></Link></> :
                            <p className={styles.caption}>Complete Daily 10 or analyse your completed tests to find the topics that need more attention.</p>}
                        <button className={styles.analyseButton} disabled={analysing} onClick={analyse}>{analysing ? <Loader2 size={14} className="animate-spin"/> : <RotateCcw size={14}/>} {analysing ? 'Analysing your answers…' : data?.analysedAt ? 'Refresh learning analysis' : 'Analyse my completed tests'}</button>
                        {analysisMessage && <p role="status" className={styles.caption}>{analysisMessage}</p>}
                        <div className={styles.topics}>{courseTopics.map(topic => <div key={topic.testId + topic.topic}><div><span>{topic.topic}</span><b>{topic.accuracy}%</b></div><div className={styles.topicBar}><i style={{ width: topic.accuracy + '%', background: topic.accuracy < 50 ? '#ee977f' : topic.accuracy < 75 ? '#d8b15c' : '#57b99b' }}/></div></div>)}</div>
                    </section>
                    <section className={styles.card}><div className={styles.sectionTitle}><div><span className={styles.eyebrow}>BUILD A LEARNING HABIT</span><h2>Your weekly goal</h2></div><Flame size={22}/></div><div className={styles.goalCount}><strong>{goalDays}<small> / {data?.weeklyGoal || 3} days</small></strong><span><Flame size={14}/>{data?.streak || 0} day streak</span></div>
                        <div className={styles.goalBar}><i style={{ width: Math.min(100, goalDays / (data?.weeklyGoal || 3) * 100) + '%' }}/></div><p className={styles.caption}>Finish Daily 10 on your chosen number of days this week.</p>
                        <div className={styles.goalChoices}>{[3, 5, 7].map(goal => <button key={goal} aria-pressed={(data?.weeklyGoal || 3) === goal} onClick={async () => {
                            setActionFailure(null);
                            try { await practiceRequest(user, { action: 'goal', course, weeklyGoal: goal }); await learning.refresh(); }
                            catch (error) { setActionFailure({ course, message: error instanceof Error ? error.message : 'Goal could not be saved' }); }
                        }}>{goal} days</button>)}</div>{goalDays >= (data?.weeklyGoal || 3) && <p className={styles.success}>🎉 Weekly goal complete. Keep going!</p>}
                    </section>
                    {liveTests.length > 0 && <section className={styles.card}><span className={styles.eyebrow}>LIVE & UPCOMING</span>{liveTests.map(test => <Link key={test.id} href={'/test/' + test.id} className={styles.live}><strong>{test.title}</strong><small>{d.formatDateTime(test.live_start)}</small><Play size={15}/></Link>)}</section>}
                    {!cccSelected && <details className={styles.card}><summary className={styles.recommendTitle}>How exam ranks work</summary><p className={styles.caption}>Correct answers on the first completed attempt earn exam points. Retakes and Daily 10 leave those points unchanged.</p>{d.RANKS.map(rank => <div key={rank.name} className={styles.leader}><b>{rank.icon}</b><span>{rank.name}</span><strong>{rank.minPoints}<small>points</small></strong></div>)}<p className={styles.caption}>Legend is reserved for the top-ranked student with at least 800 exam points.</p></details>}
                </aside>
            </div>
            <footer className={styles.footer}><Link href="/"><ArrowLeft size={14}/>Back to Home</Link><span>One concept. One practice. One step forward.</span></footer>
        </main>
    </div>;
}
