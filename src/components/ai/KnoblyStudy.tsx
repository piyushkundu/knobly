'use client';

import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Check, CircleHelp, Clock3, RotateCcw, X } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import {
    createExamPlan, getQuickQuestions, getStudyLesson, getStudyLessonForTopic, studyTopics, suggestedStudyTopic,
    type PracticeMistake, type StudyCourse, type StudyMode, type StudyQuestion, type StudyTopic,
} from '@/lib/knobly-study';
import styles from './KnoblyAI.module.css';

export type StudySelection = { mode: StudyMode; course?: StudyCourse; minutes?: number };

const studyTitles: Record<StudyMode, string> = {
    lesson: 'Study this page', mistakes: 'My mistakes', prep: 'Exam prep', quiz: 'Quick quiz',
};

function Quiz({ questions, mistakes = false, onDone }: { questions: StudyQuestion[]; mistakes?: boolean; onDone: () => void }) {
    const [round, setRound] = useState(questions);
    const [index, setIndex] = useState(0);
    const [picks, setPicks] = useState<Record<string, number>>({});
    const [followUp, setFollowUp] = useState<StudyQuestion>();
    const [followPick, setFollowPick] = useState<number>();
    const question = round[index];

    function advance() {
        setIndex(index + 1);
        setFollowUp(undefined);
        setFollowPick(undefined);
    }

    useEffect(()=>{
        if(!question) window.dispatchEvent(new Event('knobly-finish'));
        else if(picks[question.id]!==undefined) window.dispatchEvent(new Event(picks[question.id]===question.answer?'knobly-right':'knobly-revise'));
    },[question,picks]);
    if (!question) {
        const missed = round.filter(item => picks[item.id] !== item.answer);
        const topics = [...new Set(missed.map(item => item.topic))];
        return (
            <div className={styles.studyCard}>
                <h3>{round.length - missed.length} / {round.length} correct</h3>
                <p>{topics.length ? 'Topics to revisit' : 'You answered every question in this round correctly.'}</p>
                {topics.length > 0 && <ul className={styles.studyList}>{topics.map(topic => <li key={topic}>{topic}</li>)}</ul>}
                <div className={styles.studyActions}>
                    {missed.length > 0 && <button type="button" onClick={() => { setRound(missed); setIndex(0); setPicks({}); }}><RotateCcw size={15} /> Retry missed questions</button>}
                    <button type="button" onClick={onDone}>Done</button>
                </div>
            </div>
        );
    }

    const picked = picks[question.id];
    const answered = picked !== undefined;
    const originalMissed = answered && picked !== question.answer;
    const active = followUp ?? question;
    const selected = followUp ? followPick : picked;
    const completed = selected !== undefined;
    const correct = completed && selected === active.answer;
    const followCandidate = mistakes && 'followUp' in question ? (question as PracticeMistake).followUp : undefined;

    return (
        <div className={styles.studyCard}>
            <div className={styles.studyMeter}>
                <span>{followUp ? 'Follow-up question' : 'Question ' + (index + 1) + ' of ' + round.length}</span>
                <span>{active.topic}</span>
            </div>
            <progress max={round.length} value={index + (answered ? 1 : 0)} aria-label="Quiz progress" />
            <h3 className={styles.question}>{active.prompt}</h3>
            <div className={styles.answerList} aria-label="Answer choices">
                {active.options.map((option, position) => {
                    const result = completed && position === active.answer ? 'correct' : completed && position === selected ? 'wrong' : undefined;
                    return (
                        <button
                            type="button" key={position} disabled={completed} data-result={result}
                            onClick={() => followUp ? setFollowPick(position) : setPicks(previous => ({ ...previous, [question.id]: position }))}
                        >
                            <span>{String.fromCharCode(65 + position)}</span>{option}
                            {result === 'correct' && <Check size={15} aria-label="Correct answer" />}
                            {result === 'wrong' && <X size={15} aria-label="Incorrect answer" />}
                        </button>
                    );
                })}
            </div>
            {completed && (
                <div className={styles.feedback} data-correct={correct} role="status">
                      <span className={styles.reaction} aria-hidden="true">{correct ? '★' : '?'}</span>
                    <strong>{correct ? 'Correct' : 'Review this answer'}</strong>
                    {!followUp && mistakes && 'previous' in question && (
                        <p>In the test, you chose <b>{question.options[(question as PracticeMistake).previous]}</b>.</p>
                    )}
                    <p>{active.explanation}</p>
                </div>
            )}
            {completed && (
                <div className={styles.studyActions}>
                    {followCandidate && originalMissed && !followUp
                        ? <button type="button" onClick={() => setFollowUp(followCandidate)}>Try a follow-up <ArrowRight size={15} /></button>
                        : <button type="button" onClick={advance}>{index + 1 === round.length ? 'See results' : 'Next question'} <ArrowRight size={15} /></button>}
                </div>
            )}
        </div>
    );
}

function Mistakes({ onDone }: { onDone: () => void }) {
    const { user, loading: signingIn } = useAuth();
    const [result, setResult] = useState<{ uid: string; questions?: PracticeMistake[]; error?: string }>();
    const [retry, setRetry] = useState(0);

    useEffect(() => {
        if (!user) return;
        const controller = new AbortController();
        async function load() {
            try {
                if (!user) return;
                const token = await user.getIdToken();
                if (controller.signal.aborted) return;
                const response = await fetch('/api/ai/mistakes', {
                    headers: { Authorization: 'Bearer ' + token },
                    signal: controller.signal,
                    cache: 'no-store',
                });
                const data = await response.json();
                if (controller.signal.aborted) return;
                if (!response.ok || !Array.isArray(data.questions)) {
                    setResult({ uid: user.uid, error: typeof data.error === 'string' ? data.error : 'Mistake practice could not load.' });
                    return;
                }
                setResult({ uid: user.uid, questions: data.questions });
            } catch {
                if (!controller.signal.aborted && user) setResult({ uid: user.uid, error: 'Mistake practice could not load.' });
            }
        }
        void load();
        return () => controller.abort();
    }, [user, retry]);

    if (signingIn || (user && result?.uid !== user.uid)) return <p className={styles.studyNotice} role="status">Loading your recent test mistakes…</p>;
    if (!user) {
        return <div className={styles.studyCard}><h3>Sign in for personal practice</h3><p>Knobly can use your own recent completed tests to find questions to revisit.</p>
            <div className={styles.studyActions}><a href="/dashboard">Go to sign in <ArrowRight size={15} /></a></div></div>;
    }
    if (result?.error) {
        return <div className={styles.studyCard}><p role="status">{result.error}</p><div className={styles.studyActions}>
            <button type="button" onClick={() => { setResult(undefined); setRetry(value => value + 1); }}>Try again</button>
        </div></div>;
    }
    if (!result?.questions?.length) return <p className={styles.studyNotice}>There are no graded mistakes to revisit in your recent completed tests. You can start a Quick Quiz instead.</p>;
    return <Quiz key={user.uid + '-' + retry} questions={result.questions} mistakes onDone={onDone} />;
}

const prepTopics: { value: StudyTopic; label: string }[] = [
    { value: 'it', label: 'IT Tools' }, { value: 'css', label: 'Web Design' }, { value: 'python', label: 'Python' }, { value: 'iot', label: 'IoT' },
];

export function KnoblyStudy({ selection, page, onBack, onNavigate }: {
    selection: StudySelection;
    page: string | null;
    onBack: () => void;
    onNavigate: (path: string) => void;
}) {
    const currentTopic = suggestedStudyTopic(page);
    const [topic, setTopic] = useState<StudyTopic>(currentTopic);
    const [course, setCourse] = useState<StudyCourse>(selection.course ?? (page?.startsWith('/ccc') ? 'CCC' : 'O Level'));
    const [prepTopic, setPrepTopic] = useState<StudyTopic>(prepTopics.some(option => option.value === currentTopic)
        ? currentTopic : page?.startsWith('/python') ? 'python' : page?.startsWith('/html') ? 'css' : 'it');
    const [minutes, setMinutes] = useState(String(selection.minutes ?? 15));
    const [questions, setQuestions] = useState<StudyQuestion[]>();
    const lesson = getStudyLesson(page);
    const plan = createExamPlan(course, prepTopic, minutes ? Number(minutes) : 15);

    return (
        <section className={styles.study} aria-label={studyTitles[selection.mode]}>
            <div className={styles.studyHeader}>
                <button type="button" onClick={onBack} aria-label="Back to chat"><ArrowLeft size={17} /></button>
                <h2>{studyTitles[selection.mode]}</h2>
            </div>
            {questions ? <Quiz questions={questions} onDone={() => setQuestions(undefined)} />
                : selection.mode === 'mistakes' ? <Mistakes onDone={onBack} />
                : selection.mode === 'lesson' ? (
                    lesson ? (
                        <div className={styles.studyCard}>
                            <BookOpen size={18} />
                            <h3>{lesson.title}</h3><p>{lesson.summary}</p>
                            <div className={styles.example}><strong>Example</strong><pre>{lesson.example}</pre></div>
                            <div className={styles.studyActions}>
                                <button type="button" onClick={() => setQuestions(lesson.questions)}>Start 3 practice questions <ArrowRight size={15} /></button>
                                {page !== lesson.path && <button className={styles.secondary} type="button" onClick={() => onNavigate(lesson.path)}>Open lesson</button>}
                            </div>
                        </div>
                    ) : (
                        <div className={styles.studyCard}><h3>Choose a practice topic</h3>
                            <p>This page has no guided recap yet. Pick a topic to open its study lesson and three practice questions.</p>
                            <label>Topic <select value={topic} onChange={event => setTopic(event.target.value as StudyTopic)}>
                                {studyTopics.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
                            </select></label>
                            <div className={styles.studyActions}><button type="button" onClick={() => {
                                // The authored recap lives with the verified lesson route.
                                const selected = getStudyLessonForTopic(topic);
                                if (selected) onNavigate(selected.path);
                            }}>Open study lesson <ArrowRight size={15} /></button></div>
                        </div>
                    )
                ) : selection.mode === 'prep' ? (
                    <div className={styles.studyCard}>
                        <div className={styles.studyFields}>
                            <label>Course <select value={course} onChange={event => setCourse(event.target.value as StudyCourse)}><option>CCC</option><option>O Level</option></select></label>
                            <label>Minutes <input type="number" min={5} max={120} step={1} value={minutes} onChange={event => setMinutes(event.target.value)}
                                onBlur={() => setMinutes(String(plan.total))} /></label>
                        </div>
                        {course === 'O Level' && <label>Module <select value={prepTopic} onChange={event => setPrepTopic(event.target.value as StudyTopic)}>
                            {prepTopics.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
                        </select></label>}
                        <h3 className={styles.planTitle}><Clock3 size={16} /> {plan.total}-minute revision plan</h3>
                        <ol className={styles.plan}>
                            {plan.steps.map(step => <li key={step.label}><span>{step.minutes} min</span><div><strong>{step.label}</strong><p>{step.detail}</p></div></li>)}
                        </ol>
                        <div className={styles.studyActions}>
                            <button type="button" onClick={() => setQuestions(getQuickQuestions(plan.topic, true))}>Start 5 MCQs <ArrowRight size={15} /></button>
                            <button className={styles.secondary} type="button" onClick={() => onNavigate(plan.notesPath)}>{plan.notesPath === '/ccc' || plan.notesPath === '/web-design/css' ? 'Study material' : 'Open notes'}</button>
                            <button className={styles.secondary} type="button" onClick={() => onNavigate(plan.testPath)}>Browse tests</button>
                        </div>
                    </div>
                ) : (
                    <div className={styles.studyCard}>
                        <CircleHelp size={19} /><h3>Five questions with instant feedback</h3>
                        <p>Choose a topic. The round includes related questions and ends with topics to review.</p>
                        <label>Topic <select value={topic} onChange={event => setTopic(event.target.value as StudyTopic)}>
                            {studyTopics.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
                        </select></label>
                        <div className={styles.studyActions}><button type="button" onClick={() => setQuestions(getQuickQuestions(topic, true))}>Start quiz <ArrowRight size={15} /></button></div>
                    </div>
                )}
        </section>
    );
}
