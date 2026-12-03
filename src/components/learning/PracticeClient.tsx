'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Bookmark, CheckCircle2, RotateCcw, Sparkles, Loader2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { LEARNING_COURSE_LABELS, type LearningCourse } from '@/lib/learning-courses';
import LoginModal from '@/components/auth/LoginModal';
import OptionText from '@/components/exam/OptionText';
import DailyPracticePreference, { dailyBooksLabel } from './DailyPracticePreference';
import QuestionBookmark from './QuestionBookmark';
import { practiceRequest, type DailyShortage, type PracticeStartReply, type StudentSession } from './useLearning';
import styles from './learning.module.css';

export default function PracticeClient() {
    const { user, loading: authLoading } = useAuth(), search = useSearchParams(), router = useRouter();
    const review = search.get('review');
    const kind = review ? 'daily' : search.get('mode') === 'wrong' ? 'wrong' : search.get('mode') === 'bookmarks' ? 'bookmarks' : 'daily';
    const courseParam = search.get('course');
    const course: LearningCourse | undefined = courseParam === 'ccc' || courseParam === 'olevel' ? courseParam
        : kind === 'daily' && !review ? 'olevel' : undefined;
    const dashboardHref = course ? '/dashboard?course=' + course : '/dashboard';
    const [session, setSession] = useState<StudentSession | null>(null), [answers, setAnswers] = useState<Record<string, string>>({}), [index, setIndex] = useState(0);
    const [error, setError] = useState(''), [busy, setBusy] = useState(false), [saveStatus, setSaveStatus] = useState('Saved');
    const [preparing, setPreparing] = useState('Preparing your personal practice…');
    const [startRevision, setStartRevision] = useState(0);
    const [shortage, setShortage] = useState<DailyShortage | null>(null);
    const initial = useRef<{ key: string; request: Promise<StudentSession | DailyShortage> } | null>(null);
    const activeRequest = useRef('');
    const startKey = user ? JSON.stringify([user.uid, kind, course, review, startRevision]) : '';
    const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null), saving = useRef<Promise<unknown>>(Promise.resolve());
    const saveVersion = useRef(0);
    const [explanation, setExplanation] = useState(''), [explaining, setExplaining] = useState(false);
    useEffect(() => {
        if (!user) return;
        let cancelled = false;
        const key = startKey;
        activeRequest.current = key;
        setSession(null); setAnswers({}); setIndex(0); setError(''); setSaveStatus('Saved'); setShortage(null); setBusy(false);
        setPreparing(review ? 'Loading your completed set…' : 'Preparing your practice…');
        if (saveTimer.current) clearTimeout(saveTimer.current);
        saveVersion.current++;
        if (initial.current?.key !== key) {
            initial.current = { key, request: (async () => {
                if (review) {
                    const params = new URLSearchParams({ session: review, ...(course ? { course } : {}) });
                    const value = await practiceRequest<StudentSession>(user, undefined, params);
                    if (value.kind !== 'daily' || value.status !== 'completed') throw Error('This Daily 10 set is not available for review.');
                    return value;
                }
                for (let step = 0; step < 100; step++) {
                    const value = await practiceRequest<PracticeStartReply>(user, {
                        action: 'start', kind, ...(course ? { course } : {}),
                    });
                    if (activeRequest.current !== key) throw Error('Practice preparation cancelled.');
                    if (!('preparing' in value)) return value;
                    setPreparing('Finding your revision questions… ' + value.analysed + ' past tests checked.');
                }
                throw Error('Please finish your learning analysis on Dashboard, then open this practice again.');
            })() };
        }
        initial.current.request.then(value => {
            if (cancelled) return;
            if ('needsQuestions' in value) {
                setShortage(value);
                return;
            }
            setSession(value); setAnswers(value.answers); setIndex(review ? 0 : value.index); setError('');
        })
            .catch(error => { if (!cancelled) setError(error.message); });
        return () => { cancelled = true; if (activeRequest.current === key) activeRequest.current = ''; };
    }, [user, kind, course, review, startKey]);
    useEffect(() => () => { if (saveTimer.current) clearTimeout(saveTimer.current); }, []);
    useEffect(() => {
        if (saveStatus === 'Saved') return;
        const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ''; };
        window.addEventListener('beforeunload', warn);
        return () => window.removeEventListener('beforeunload', warn);
    }, [saveStatus]);
    useEffect(() => { setExplanation(''); }, [index]);
    const queueSave = (nextAnswers: Record<string, string>, nextIndex: number) => {
        if (!session || !user || session.status === 'completed') return;
        const version = saveVersion.current;
        const work = saving.current.catch(() => {}).then(() => practiceRequest(user, {
            action: 'draft', id: session.id, answers: nextAnswers, index: nextIndex, ...(course ? { course } : {}),
        }));
        saving.current = work;
        work.then(() => { if (version === saveVersion.current) setSaveStatus('Saved'); })
            .catch(() => { if (version === saveVersion.current) setSaveStatus('Not saved — retry'); });
        return work;
    };
    const change = (nextAnswers: Record<string, string>, nextIndex: number) => {
        saveVersion.current++;
        setAnswers(nextAnswers); setIndex(nextIndex); setSaveStatus('Saving…');
        if (saveTimer.current) clearTimeout(saveTimer.current);
        saveTimer.current = setTimeout(() => { void queueSave(nextAnswers, nextIndex); }, 700);
    };
    const submit = async () => {
        if (!session || !user) return;
        if (Object.keys(answers).length < session.questions.length && !window.confirm('Some questions are unanswered. Submit this practice anyway?')) return;
        setBusy(true); setError('');
        if (saveTimer.current) clearTimeout(saveTimer.current);
        try {
            await saving.current.catch(() => {});
            const completed = await practiceRequest<StudentSession>(user, {
                action: 'submit', id: session.id, answers, index, ...(course ? { course } : {}),
            });
            if (activeRequest.current === startKey) {
                setSession({ ...completed, localPreview: completed.localPreview ?? session.localPreview });
                setSaveStatus('Saved');
            }
        } catch (error) {
            if (activeRequest.current === startKey) setError(error instanceof Error ? error.message : 'Submission failed. Your answers are still here.');
        } finally {
            if (activeRequest.current === startKey) setBusy(false);
        }
    };
    const restart = () => setStartRevision(current => current + 1);
    if (authLoading) return <div className={styles.loading}><Loader2 className="animate-spin"/>Loading your practice…</div>;
    if (!user) return <LoginModal isOpen onClose={() => { window.location.href = dashboardHref; }}/>;
    if (shortage && initial.current?.key === startKey) {
        const isOLevel = shortage.course === 'olevel';
        return <main className={styles.preparePage}>
            <section className={styles.prepareCard} aria-labelledby="daily-prepare-title">
                <span className={styles.eyebrow}>{LEARNING_COURSE_LABELS[shortage.course].toUpperCase()} DAILY 10</span>
                <h1 id="daily-prepare-title">More questions needed</h1>
                {shortage.localPreview && <div className={styles.previewNote}>Local Daily 10 preview · Practice on this device/session</div>}
                <p>{shortage.available} of {shortage.required} questions available for {isOLevel ? 'your selected books' : 'CCC'}.</p>
                {isOLevel ? <><p>Choose O Level books with at least {shortage.required} questions in total to start.</p>
                    <DailyPracticePreference user={user} books={shortage.books} onSaved={restart}/></>
                    : <p>Try this CCC set again when more questions are available.</p>}
                <div className={styles.prepareActions}>
                    {!isOLevel && <button type="button" className={styles.primary} onClick={restart}>Try again</button>}
                    <Link href={dashboardHref}><ArrowLeft size={16} aria-hidden="true"/>Dashboard</Link>
                </div>
            </section>
        </main>;
    }
    if (!session || initial.current?.key !== startKey) {
        return <main className={styles.loading}>{error && initial.current?.key === startKey ?
            <><p role="alert">{error}</p><button type="button" className={styles.primary} onClick={restart}>Retry</button><Link href={dashboardHref}>Back to Dashboard</Link></>
            : <><Loader2 aria-hidden="true" className="animate-spin"/><span role="status">{preparing}</span></>}</main>;
    }
    const question = session.questions[index], complete = session.status === 'completed', selected = answers[question.id];
    const answered = Object.keys(answers).length;
    const sessionCourse = session.course ?? course;
    const courseName = sessionCourse ? LEARNING_COURSE_LABELS[sessionCourse] + ' ' : '';
    const reviseHref = '/practice?mode=wrong' + (sessionCourse ? '&course=' + sessionCourse : '');
    return <div className={styles.page}>
        {session.localPreview && <div className={styles.previewNote} role="status">Local Daily 10 preview · Practice on this device/session</div>}
        <header className={styles.practiceHeader}><Link href={dashboardHref} onClick={async event => {
            if (complete) return;
            event.preventDefault();
            if (saveTimer.current) clearTimeout(saveTimer.current);
            try { await queueSave(answers, index); router.push(dashboardHref); }
            catch { setError('Your answers could not be saved yet. Please retry before leaving.'); }
        }}><ArrowLeft size={17}/>Dashboard</Link><div><strong>{courseName}{kind === 'daily' ? 'Daily 10' : kind === 'wrong' ? 'Wrong Answers Notebook' : 'Bookmarked Questions'}</strong><small>{complete ? 'Review & learn' : 'Practice at your pace'} · {session.day} · India time</small></div><span role="status" className={styles.chip}>{complete ? 'Completed' : saveStatus}</span></header>
        <main className={styles.practiceGrid}>
            <div>
                {complete && <section className={styles.result}><CheckCircle2 size={30}/><div><h1>{session.score} / {session.questions.length} correct</h1><p>{Math.round((session.score || 0) / session.questions.length * 100)}% accuracy · {session.questions.length - answered} skipped</p><small>{kind === 'daily' ? 'Your course league counts one completed Daily 10 per India calendar day.' : 'Revision helps you practise for your next test.'}</small></div><Link href={dashboardHref}>View progress <ArrowRight size={16}/></Link></section>}
                <section className={styles.questionCard}>
                    <div className={styles.questionMeta}><span className={styles.eyebrow}>QUESTION {index + 1} OF {session.questions.length}</span><QuestionBookmark questionId={question.id} course={sessionCourse}/></div>
                    <div className={styles.tags}><span>{question.category}</span><span>{question.topic}</span></div>
                    <h1 className={styles.questionText}>{question.text.split('\n').map((line, i) => <span key={i} lang={/[\u0900-\u097f]/.test(line) ? 'hi' : 'en'}>{line}</span>)}</h1>
                    <p className={styles.reason}><Sparkles size={14}/>{question.reason}</p>
                    <div className={styles.options}>{question.options.map((option, i) => {
                        const correct = complete && option.id === question.correctOptionId, wrong = complete && selected === option.id && !correct;
                        return <button key={option.id} type="button" disabled={complete || busy} aria-pressed={selected === option.id}
                            className={[styles.option, selected === option.id ? styles.selected : '', correct ? styles.correct : '', wrong ? styles.wrong : ''].join(' ')}
                            onClick={() => change({ ...answers, [question.id]: option.id }, index)}>
                            <b>{String.fromCharCode(65 + i)}</b><span><OptionText testId={question.testId} text={option.text}/></span>
                            {correct && <CheckCircle2 size={19}/>}
                        </button>;
                    })}</div>
                    {!complete && selected && <button className={styles.textButton} onClick={() => { const next = { ...answers }; delete next[question.id]; change(next, index); }}>Clear this answer</button>}
                    {complete && <div className={styles.explanation}><strong>{selected ? selected === question.correctOptionId ? 'Correct — well done!' : 'Review the correct answer above.' : 'You skipped this question.'}</strong>
                        {question.explanation && <p>{question.explanation}</p>}
                        <button disabled={explaining} onClick={async () => {
                            setExplaining(true);
                            try {
                                const res = await fetch('/api/ai/explain-question', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
                                    question_text: question.text, options: question.options.map(o => o.text),
                                    correct_option: question.options.find(o => o.id === question.correctOptionId)?.text,
                                    user_answer: question.options.find(o => o.id === selected)?.text || 'Skipped', language: 'Hindi' }) });
                                const data = await res.json(); setExplanation(data.explanation || 'Explanation is unavailable right now.');
                            } catch { setExplanation('Please try the explanation again.'); }
                            finally { setExplaining(false); }
                        }}><Sparkles size={14}/>{explaining ? 'Explaining…' : 'Explain in Hindi'}</button>
                        {explanation && <p className="whitespace-pre-wrap">{explanation}</p>}
                    </div>}
                    {error && <p role="alert" className={styles.error}>{error}</p>}
                    {saveStatus.startsWith('Not saved') && !complete && <button className={styles.textButton} onClick={() => queueSave(answers, index)}>Retry saving answers</button>}
                    <div className={styles.questionNav}><button disabled={index === 0 || busy} onClick={() => complete ? setIndex(index - 1) : change(answers, index - 1)}><ArrowLeft size={16}/>Previous</button><span>{answered}/{session.questions.length} answered</span>
                        {index < session.questions.length - 1 ? <button disabled={busy} onClick={() => complete ? setIndex(index + 1) : change(answers, index + 1)}>Next<ArrowRight size={16}/></button> : !complete ? <button className={styles.primary} disabled={busy} onClick={submit}>{busy ? 'Submitting…' : 'Finish practice'}<CheckCircle2 size={16}/></button> : <Link href={dashboardHref}>Dashboard<ArrowRight size={16}/></Link>}</div>
                </section>
            </div>
            <aside className={styles.palette}><span className={styles.eyebrow}>YOUR PRACTICE</span><h2>{complete ? 'Review every question' : 'A little practice, every day.'}</h2><div className={styles.bar}><i style={{ width: answered / session.questions.length * 100 + '%' }}/></div><p>{answered} of {session.questions.length} answered</p>
                {kind === 'daily' && session.books?.length ? <div className={styles.scopeNote}>
                    <strong>{dailyBooksLabel(session.books)}</strong>
                </div> : null}
                <div className={styles.paletteButtons}>{session.questions.map((q, i) => <button key={q.id} aria-label={'Question ' + (i + 1)} aria-current={index === i ? 'step' : undefined}
                    className={index === i ? styles.current : answers[q.id] ? styles.answered : ''} onClick={() => complete ? setIndex(i) : change(answers, i)}>{i + 1}</button>)}</div>
                <p className={styles.note}><Bookmark size={15}/>Save any question for your next revision.</p>
                <p className={styles.note}>This set draws from {new Set(session.questions.map(q => q.testId)).size} active tests.</p>
                {!complete && <button className={styles.primary} disabled={busy} onClick={submit}>Finish practice<CheckCircle2 size={16}/></button>}
                {complete && <Link href={reviseHref} className={styles.secondary}><RotateCcw size={15}/>Revise mistakes</Link>}
                <p className={styles.note}>No exam-rank points are changed by this practice. Answers save while you work; wait for “Saved” before leaving.</p>
            </aside>
        </main>
    </div>;
}
