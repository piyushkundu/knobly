'use client';
import { useEffect, useRef, useState } from 'react';
import { useSuperAdmin } from './useSuperAdmin';
import AdminOverview from './AdminOverview';
import AdminTestEngine from './AdminTestEngine';
import AdminCourseActivity from './AdminCourseActivity';
import { AdminResults, AdminStudents } from './AdminPeople';
import { learningCourse, type LearningCourse } from '@/lib/learning-courses';
import styles from './admin-workspace.module.css';
import { formattedQuestionCount } from '@/lib/formatted-question-import';
import { adminFetch } from '@/lib/admin-fetch';
import { getBundledExam } from '@/lib/bundled-exams';
import {
    LayoutDashboard, FlaskConical, HelpCircle, BarChart3, Users, Medal, Bell,
    Plus, Trash2, Pencil, X, Eye, RefreshCw, Upload, Send, Trophy,
    Globe, Youtube, LogOut, Loader2, Save, Crown, Menu, Shield, FolderOpen, Check
} from 'lucide-react';

const TABS = {
    dashboard: { label: 'Overview', Icon: LayoutDashboard },
    tests: { label: 'Test Engine', Icon: FlaskConical },
    questions: { label: 'Question Bank', Icon: HelpCircle },
    results: { label: 'Results', Icon: BarChart3 },
    activity: { label: 'Rankings & Daily 10', Icon: Trophy },
    users: { label: 'Students', Icon: Users },
    gamification: { label: 'Levels & Badges', Icon: Medal },
    resources: { label: 'Resources', Icon: Bell },
    categories: { label: 'Categories', Icon: FolderOpen },
};

type Tab = keyof typeof TABS;
const NAV_GROUPS: { label: string; tabs: Tab[] }[] = [
    { label: 'Workspace', tabs: ['dashboard'] },
    { label: 'Assessment', tabs: ['tests', 'questions', 'results'] },
    { label: 'Student progress', tabs: ['activity', 'users', 'gamification'] },
    { label: 'Content', tabs: ['categories', 'resources'] },
];

const QUESTIONS_PER_PAGE = 20;

const inp = "w-full p-2.5 rounded-xl text-sm bg-white border border-gray-200 text-gray-900 placeholder:text-gray-600 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition shadow-sm";
const card = "bg-white rounded-2xl border border-gray-100 shadow-sm";
const btn = "px-4 py-2 rounded-xl text-xs font-bold transition-all";

export default function SuperAdminPage() {
    const d = useSuperAdmin();
    const [tab, setTab] = useState<Tab>('dashboard');
    const [loginEmail, setLoginEmail] = useState('');
    const [loginPass, setLoginPass] = useState('');
    const [sideOpen, setSideOpen] = useState(false);

    const [testCourse, setTestCourse] = useState<LearningCourse>();
    const [activityView, setActivityView] = useState<'ranks' | 'daily'>('ranks');
    const [activityCourse, setActivityCourse] = useState<LearningCourse>();
    const [refreshKey, setRefreshKey] = useState(0);
    const contentRef = useRef<HTMLDivElement>(null);
    const menuRef = useRef<HTMLButtonElement>(null);
    const closeMenuRef = useRef<HTMLButtonElement>(null);
    const [saving, setSaving] = useState(false);
    const [selTestId, setSelTestId] = useState('');
    const [showQModal, setShowQModal] = useState(false);
    const [previewData, setPreviewData] = useState<any>(null);
    const [aiFeedback, setAiFeedback] = useState<any>({});
    const [verifyingTest, setVerifyingTest] = useState(false);
    const [qForm, setQForm] = useState({ id: null as any, text: '', type: 'MCQ', marks: 1, difficulty: 'EASY', options: [{ text: '', is_correct: false }, { text: '', is_correct: false }] });
    const [importMode, setImportMode] = useState(false);
    const [importText, setImportText] = useState('');
    const readyImportCount = formattedQuestionCount(importText);
    const [importLog, setImportLog] = useState('');
    const [aiGenerating, setAiGenerating] = useState(false);
    const [aiTopic, setAiTopic] = useState('');
    const [aiCount, setAiCount] = useState(5);
    const [attemptDetail, setAttemptDetail] = useState<any>(null);
    const [profileModal, setProfileModal] = useState<any>(null);
    const [levelForm, setLevelForm] = useState({ level_no: '', required_xp: '', title: '' });
    const [editLevelId, setEditLevelId] = useState<string | null>(null);
    const [badgeForm, setBadgeForm] = useState({ badge_name: '', badge_icon: '', xp_reward: '', description: '' });
    const [editBadgeId, setEditBadgeId] = useState<string | null>(null);
    const [notifMsg, setNotifMsg] = useState('');
    const [notifLink, setNotifLink] = useState('');
    const [appForm, setAppForm] = useState({ name: '', link: '', icon: '' });
    const [videoForm, setVideoForm] = useState({ id: '', title: '' });
    const [catForm, setCatForm] = useState({ name: '', emoji: '\ud83d\udcda', color: '#6366f1', bgColor: '#eef2ff', textColor: '#4f46e5' });
    const [editCatId, setEditCatId] = useState<string | null>(null);
    const [showIconPicker, setShowIconPicker] = useState(false);
    const [questionSearch, setQuestionSearch] = useState('');
    const [questionPage, setQuestionPage] = useState(0);
    const [questionStatus, setQuestionStatus] = useState('');
    const [deletingQuestions, setDeletingQuestions] = useState(false);

    useEffect(() => {
        contentRef.current?.scrollTo({ top: 0 });
    }, [tab]);

    useEffect(() => {
        if (!sideOpen) return;
        closeMenuRef.current?.focus();
        const closeOnEscape = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setSideOpen(false);
                menuRef.current?.focus();
            }
        };
        window.addEventListener('keydown', closeOnEscape);
        return () => window.removeEventListener('keydown', closeOnEscape);
    }, [sideOpen]);

    function navigate(next: Tab) {
        setTab(next);
        setSideOpen(false);
        if (sideOpen) menuRef.current?.focus();
    }

    function openTests(course?: LearningCourse) {
        setTestCourse(course);
        navigate('tests');
    }

    function openActivity(view: 'ranks' | 'daily', course?: LearningCourse) {
        setActivityView(view);
        setActivityCourse(course);
        navigate('activity');
    }

    async function selectQuestionTest(testId: string) {
        setSelTestId(testId);
        setQuestionSearch('');
        setQuestionPage(0);
        setQuestionStatus('');
        setImportMode(false);
        setImportLog('');
        if (testId) {
            try { await d.loadQuestions(testId); }
            catch { setQuestionStatus('Could not load questions. Select the test again to retry.'); }
        }
    }

    if (!d.user || !d.isAdmin) return (
        <main className={styles.signIn}>
            <section className={styles.signInCard} aria-labelledby="admin-sign-in">
                <span className={styles.brandMark} aria-hidden="true">K</span>
                <h1 id="admin-sign-in">Super Admin sign in</h1>
                <p>Sign in with your Knobly administrator account.</p>
                <form onSubmit={e => { e.preventDefault(); void d.login(loginEmail, loginPass); }}>
                    <label>Email<input value={loginEmail} onChange={e => setLoginEmail(e.target.value)} type="email" autoComplete="username" required className={inp} /></label>
                    <label>Password<input value={loginPass} onChange={e => setLoginPass(e.target.value)} type="password" autoComplete="current-password" required className={inp} /></label>
                    {d.authError && <div role="alert" className={styles.warning}>{d.authError}</div>}
                    <button type="submit" disabled={d.loading || d.authChecking}>{d.authChecking ? 'Checking access…' : d.loading ? 'Signing in…' : 'Sign in'}</button>
                </form>
            </section>
        </main>
    );

    const { Icon: TabIcon, label } = TABS[tab];
    const managedTests = d.tests.filter(test => !getBundledExam(test.id));
    const selectedTest = managedTests.find(test => test.id === selTestId);
    const activeTestId = selectedTest?.id || '';
    const questionRows = d.questions.filter(question => question.test_id === activeTestId);
    const search = questionSearch.trim().toLowerCase();
    const foundQuestions = search ? questionRows.filter(question =>
        String(question.question_text || '').toLowerCase().includes(search) ||
        String(question.difficulty || '').toLowerCase().includes(search) ||
        String(question.question_type || '').toLowerCase().includes(search)) : questionRows;
    const questionPageCount = Math.max(1, Math.ceil(foundQuestions.length / QUESTIONS_PER_PAGE));
    const currentQuestionPage = Math.min(questionPage, questionPageCount - 1);
    const visibleQuestions = foundQuestions.slice(currentQuestionPage * QUESTIONS_PER_PAGE, (currentQuestionPage + 1) * QUESTIONS_PER_PAGE);

    return (
        <div className={styles.workspace}>
            {sideOpen && <button type="button" className={styles.menuBackdrop} aria-label="Close navigation" tabIndex={-1} onClick={() => { setSideOpen(false); menuRef.current?.focus(); }} />}
            <aside id="admin-navigation" className={styles.sidebar} data-open={sideOpen}>
                <div className={styles.brand}>
                    <span className={styles.brandMark} aria-hidden="true">K</span>
                    <div><strong>Knobly</strong><small>Super Admin</small></div>
                    <button type="button" ref={closeMenuRef} onClick={() => { setSideOpen(false); menuRef.current?.focus(); }} className={styles.menuButton} aria-label="Close navigation"><X size={17} /></button>
                </div>
                <nav className={styles.navigation} aria-label="Admin navigation">
                    {NAV_GROUPS.map(group => (
                        <section key={group.label}>
                            <h2>{group.label}</h2>
                            {group.tabs.map(id => {
                                const { Icon, label } = TABS[id];
                                return <button key={id} type="button" aria-current={tab === id ? 'page' : undefined}
                                    onClick={() => id === 'tests' ? openTests() : id === 'activity' ? openActivity('ranks') : navigate(id)}>
                                    <Icon size={17} aria-hidden="true" />{label}
                                </button>;
                            })}
                        </section>
                    ))}
                </nav>
                <div className={styles.accountArea}>
                    <div className={styles.account}>
                        <span className={styles.brandMark} aria-hidden="true">{d.user.email?.slice(0, 2).toUpperCase() || 'K'}</span>
                        <span><strong>{d.user.email || 'Administrator'}</strong><small>Administrator</small></span>
                    </div>
                    <button type="button" onClick={d.logout} className={styles.signOut}><LogOut size={15} aria-hidden="true" /> Sign out</button>
                </div>
            </aside>

            <main className={styles.main}>
                <header className={styles.header}>
                    <div className={styles.headerTitle}>
                        <button type="button" ref={menuRef} onClick={() => setSideOpen(true)} className={styles.menuButton} aria-label="Open navigation" aria-controls="admin-navigation" aria-expanded={sideOpen}><Menu size={17} /></button>
                        <TabIcon size={19} aria-hidden="true" />
                        <h2>{label}</h2>
                    </div>
                    <div className={styles.headerActions}>
                        <button type="button" disabled={d.syncing} onClick={() => {
                            void d.refreshAll();
                            if (tab === 'questions' && activeTestId) void selectQuestionTest(activeTestId);
                            setRefreshKey(value => value + 1);
                        }}>
                            <RefreshCw size={15} className={d.syncing ? 'animate-spin' : undefined} aria-hidden="true" /> {d.syncing ? 'Refreshing…' : 'Refresh'}
                        </button>
                    </div>
                </header>

                <div className={styles.content} ref={contentRef}>
                    <div className={styles.contentInner}>
                        {d.loadWarning && <p className={styles.warning} role="status">{d.loadWarning}</p>}
                        {tab === 'dashboard' && <AdminOverview tests={d.tests} stats={d.stats} loading={d.syncing} openTests={openTests}
                            openQuestions={() => navigate('questions')} openStudents={() => navigate('users')} openActivity={openActivity} />}
                        {tab === 'tests' && <AdminTestEngine key={testCourse || 'all'} admin={d} initialCourse={testCourse}
                            onPreview={(test, questions) => setPreviewData({ test, questions })}
                            onQuestions={testId => { void selectQuestionTest(testId); navigate('questions'); }} />}
                        {tab === 'activity' && <AdminCourseActivity key={activityView + (activityCourse || '')} user={d.user}
                            refreshKey={refreshKey} initialCourse={activityCourse} initialView={activityView} oLevelRanks={d.leaderboard} />}

                        {/* ═══ QUESTIONS ═══ */}
                        {tab === 'questions' && (
                            <div className="space-y-4">
                                <section className={card + ' p-4 space-y-3'} aria-label="Manage test questions">
                                    <div className={styles.questionToolbar}>
                                        <label>
                                            <span className="block text-xs font-bold mb-1 text-slate-700">Managed test</span>
                                            <select value={activeTestId} onChange={e => void selectQuestionTest(e.target.value)} className={inp} disabled={aiGenerating || deletingQuestions}>
                                                <option value="">Choose a test</option>
                                                {(['olevel', 'ccc'] as const).map(course => {
                                                    const tests = managedTests.filter(test => learningCourse(test.category) === course);
                                                    return tests.length > 0 && <optgroup key={course} label={course === 'ccc' ? 'CCC' : 'O Level'}>
                                                        {tests.map(test => <option key={test.id} value={test.id}>{test.title}</option>)}
                                                    </optgroup>;
                                                })}
                                            </select>
                                        </label>
                                        {activeTestId && <label>
                                            <span className="block text-xs font-bold mb-1 text-slate-700">Search questions</span>
                                            <input value={questionSearch} onChange={e => { setQuestionSearch(e.target.value); setQuestionPage(0); }} className={inp} placeholder="Text, type or difficulty" />
                                        </label>}
                                    </div>
                                    {activeTestId ? <div className={styles.questionTools}>
                                        <button type="button" onClick={() => { setQForm({ id: null, text: '', type: 'MCQ', marks: 1, difficulty: 'EASY', options: [{ text: '', is_correct: false }, { text: '', is_correct: false }] }); setShowQModal(true); }} className={btn + ' bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'}><Plus size={13} className="inline mr-1" />Add question</button>
                                        <button type="button" onClick={() => setImportMode(!importMode)} aria-expanded={importMode} className={btn + ' bg-indigo-50 text-indigo-800 border border-indigo-200 hover:bg-indigo-100'}><Upload size={13} className="inline mr-1" />{importMode ? 'Close import tools' : 'Import questions'}</button>
                                        <button type="button" disabled={deletingQuestions || aiGenerating || !questionRows.length} onClick={async () => {
                                            setDeletingQuestions(true);
                                            setQuestionStatus('');
                                            try {
                                                const result = await d.deleteAllQuestions(activeTestId);
                                                if (result.startsWith('ok:')) setQuestionStatus('Questions deleted.');
                                                else if (result === 'empty') setQuestionStatus('This test has no questions.');
                                                else if (result !== 'cancelled') setQuestionStatus('Could not delete questions.');
                                            } catch { setQuestionStatus('Could not delete questions. Please try again.'); }
                                            finally { setDeletingQuestions(false); }
                                        }} className={btn + ' bg-red-50 text-red-800 border border-red-200 hover:bg-red-100 disabled:opacity-50'}><Trash2 size={13} className="inline mr-1" />{deletingQuestions ? 'Deleting…' : 'Delete all questions'}</button>
                                    </div> : <p className={styles.questionSummary}>Select a managed test to add, import or edit its questions. <button type="button" className="text-indigo-800 font-bold underline underline-offset-2" onClick={() => openTests()}>Find built-in exams in Test Engine</button></p>}
                                    {questionStatus && <div role="status" className={styles.questionSummary}>{questionStatus}</div>}
                                </section>
                                {importMode && activeTestId && (
                                    <div className={`${card} p-4 border border-blue-200 grid grid-cols-1 md:grid-cols-2 gap-5`}>
                                        <div className="flex flex-col gap-3">
                                            <div>
                                                <h3 className="text-[10px] font-black uppercase text-blue-600 mb-2 flex items-center gap-1">1. Paste Questions</h3>
                                                <textarea value={importText} onChange={e => setImportText(e.target.value)} className={`${inp} h-[210px] text-xs leading-relaxed`} placeholder="Paste ANY unstructured questions here.&#10;&#10;The AI will automatically understand them, perfectly format them, and import them into your test without changing your language!&#10;&#10;Example:&#10;Q1. What is HTML?&#10;1. Language&#10;2. Browser&#10;Ans: 1" />
                                                <button disabled={aiGenerating || !importText.trim()} onClick={async () => {
                                                    if (readyImportCount > 0) {
                                                        setAiGenerating(true); setImportLog(`Importing ${readyImportCount} prepared questions unchanged...`);
                                                        try {
                                                            const count = await d.importQuestions(activeTestId, importText);
                                                            setImportLog(`Success! Imported ${count} prepared questions unchanged.`);
                                                            setImportText('');
                                                        } catch (error) { setImportLog('Error: ' + error); }
                                                        finally { setAiGenerating(false); }
                                                        return;
                                                    }
                                                    setAiGenerating(true); setImportLog('🤖 AI is reading & formatting your questions...');
                                                    try {
                                                        const res = await adminFetch('/api/admin-ai-format', { method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({input: importText, mode: 'format'})});
                                                        const data = await res.json();
                                                        if (data.result) { 
                                                            setImportLog('✅ AI structured perfectly. Importing to database...'); 
                                                            const c = await d.importQuestions(activeTestId, data.result);
                                                            setImportLog(`🎉 Success! AI perfectly imported ${c} questions.`); 
                                                            setImportText(''); 
                                                        }
                                                        else throw new Error(data.error);
                                                    } catch(e) { console.error(e); setImportLog('Error: ' + e); }
                                                    setAiGenerating(false);
                                                }} className="w-full mt-3 py-3 text-white font-bold rounded-xl text-xs shadow-md transition-all hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed group" style={{ background: 'linear-gradient(135deg, #3b82f6, #6366f1)' }}>
                                                    {aiGenerating ? <Loader2 size={16} className="animate-spin inline mr-2" /> : <Upload size={16} className="inline mr-2"/>} {readyImportCount ? `Import ${readyImportCount} prepared questions` : 'Magic Process & Import'}
                                                </button>
                                                {readyImportCount > 0 && <p className="mt-2 text-xs text-emerald-700" role="status">Prepared format detected. Questions and answers will be imported unchanged.</p>}
                                            </div>
                                        </div>

                                        <div className="flex flex-col gap-3 h-full">
                                            <div className="p-4 rounded-xl border border-purple-100 h-full flex flex-col justify-center" style={{ background: 'linear-gradient(135deg, #faf5ff, #f3e8ff)' }}>
                                                <h3 className="text-xs font-black uppercase text-purple-700 mb-4 flex items-center justify-center gap-2"><Crown size={16}/> Auto-Generate Questions</h3>
                                                <div className="space-y-3">
                                                    <div>
                                                        <label className="text-[10px] font-bold text-purple-400 uppercase block mb-1">Topic Name</label>
                                                        <input value={aiTopic} onChange={e => setAiTopic(e.target.value)} placeholder="e.g. Python Dictionary" className={`${inp} w-full`} style={{ borderColor: '#e9d5ff' }} />
                                                    </div>
                                                    <div>
                                                        <label className="text-[10px] font-bold text-purple-400 uppercase block mb-1">Number of Questions</label>
                                                        <input value={aiCount} onChange={e => setAiCount(Number(e.target.value))} type="number" min="1" max="20" className={`${inp} w-full`} style={{ borderColor: '#e9d5ff' }} />
                                                    </div>
                                                    <button onClick={async () => {
                                                        if (!aiTopic.trim()) return alert("Enter a topic!");
                                                        setAiGenerating(true); setImportLog('🤖 AI is writing fresh questions...');
                                                        try {
                                                            const res = await adminFetch('/api/admin-ai-format', { method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({input: aiTopic, num_questions: aiCount, mode: 'generate'})});
                                                            const data = await res.json();
                                                            if (data.result) { 
                                                                setImportLog('✅ AI created them. Importing to database...');
                                                                const c = await d.importQuestions(activeTestId, data.result);
                                                                setImportLog(`🎉 Success! AI generated and imported ${c} questions.`); 
                                                                setAiTopic('');
                                                            }
                                                            else throw new Error(data.error);
                                                        } catch(e) { console.error(e); setImportLog('Error with AI generation.'); }
                                                        setAiGenerating(false);
                                                    }} disabled={aiGenerating || !aiTopic.trim()} className={`${btn} w-full py-3 shadow-md flex items-center justify-center disabled:opacity-50 mt-2`} style={{ background: 'linear-gradient(135deg, #a855f7, #d946ef)', color: '#fff' }}>
                                                        {aiGenerating ? <Loader2 size={16} className="animate-spin" /> : 'Generate & Import'}
                                                    </button>
                                                </div>
                                            </div>
                                            
                                            {importLog && (
                                                <div className={`text-[11px] items-center gap-2 flex font-bold p-3 rounded-xl border shadow-sm ${importLog.includes('Error') ? 'text-red-500 bg-red-50 border-red-200' : 'text-emerald-600 bg-emerald-50 border-emerald-200'}`}>
                                                    {aiGenerating && <Loader2 size={14} className="animate-spin"/>} {importLog}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}
                                {activeTestId && (
                                    <div className={card + ' overflow-hidden'}>
                                        <div className="px-4 py-3 border-b border-slate-100 text-sm font-bold">{foundQuestions.length} {search ? 'matching' : 'test'} {foundQuestions.length === 1 ? 'question' : 'questions'}</div>
                                        <div className="overflow-x-auto">
                                        <table className="w-full text-left text-sm min-w-[600px]">
                                            <thead className="bg-gray-50 text-gray-600 text-xs uppercase border-b border-gray-100"><tr><th className="p-3 w-10 text-center">#</th><th className="p-3">Question Text</th><th className="p-3 w-24">Type</th><th className="p-3 w-20 text-center">Points</th><th className="p-3 w-28 text-center">Actions</th></tr></thead>
                                            <tbody className="divide-y divide-gray-50">
                                                {foundQuestions.length === 0 && <tr><td colSpan={5} className="p-8 text-center text-gray-600 text-xs">{d.questionsLoading ? 'Loading questions…' : search ? 'No questions match your search.' : questionStatus || 'Add or import questions for this test.'}</td></tr>}
                                                {visibleQuestions.map((q: any, i) => (
                                                    <tr key={q.id} className="hover:bg-gray-50/50 transition">
                                                        <td className="p-3 text-center text-gray-600 font-bold">{currentQuestionPage * QUESTIONS_PER_PAGE + i + 1}</td>
                                                         <td className="p-3 text-gray-700 max-w-lg text-sm leading-relaxed">{q.question_text.split('\n').map((line: string, li: number) => { const isCode = /^[a-zA-Z_$].*[=(\[{]|^print\(|^#/.test(line.trim()) && !/\?$/.test(line.trim()) && !line.includes('|'); return isCode ? <code key={li} className="block font-mono text-xs bg-gray-100 px-1.5 py-0.5 rounded mt-0.5 text-violet-700">{line}</code> : <span key={li} className="block">{line}</span>; })}</td>
                                                        <td className="p-3"><span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-600 text-[10px] font-bold">{q.question_type}</span></td>
                                                        <td className="p-3 text-center font-bold text-gray-900">1</td>
                                                        <td className="p-3 text-center flex justify-center gap-2">
                                                            <button onClick={async () => { const opts = await d.getOptionsForQuestion(q.id); setQForm({ id: q.id, text: q.question_text, type: q.question_type, marks: q.marks, difficulty: q.difficulty, options: opts.map((o: any) => ({ id: o.id, text: o.option_text, is_correct: o.is_correct === true || String(o.is_correct) === 'true' })) }); setShowQModal(true); }} className="text-blue-500 hover:text-blue-700 p-1 rounded-lg hover:bg-blue-50"><Pencil size={13} /></button>
                                                            <button onClick={() => { if (confirm('Delete?')) d.deleteQuestion(q.id, activeTestId); }} className="text-red-600 hover:text-red-600 p-1 rounded-lg hover:bg-red-50"><Trash2 size={13} /></button>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                        </div>
                                        {questionPageCount > 1 && <div className={styles.questionPagination} aria-label="Question pages">
                                            <button type="button" className={btn + ' border border-slate-200 disabled:opacity-40'} disabled={currentQuestionPage === 0} onClick={() => setQuestionPage(currentQuestionPage - 1)}>Previous</button>
                                            <span>Page {currentQuestionPage + 1} of {questionPageCount}</span>
                                            <button type="button" className={btn + ' border border-slate-200 disabled:opacity-40'} disabled={currentQuestionPage + 1 === questionPageCount} onClick={() => setQuestionPage(currentQuestionPage + 1)}>Next</button>
                                        </div>}
                                    </div>
                                )}
                            </div>
                        )}

                        {tab === 'results' && <AdminResults data={d} refreshKey={refreshKey} onReview={setAttemptDetail} />}
                        {tab === 'users' && <AdminStudents data={d} onProfile={setProfileModal} />}

                        {/* ═══ GAMIFICATION ═══ */}
                        {tab === 'gamification' && (
                            <div className="space-y-5">
                                {/* ── Rank Badges Reference ── */}
                                <div className={`${card} rounded-2xl overflow-hidden`}>
                                    <div className="p-4 flex items-center justify-between" style={{ background: 'linear-gradient(135deg, #f5f3ff, #ede9fe)', borderBottom: '1px solid #ddd6fe' }}>
                                        <h3 className="text-sm font-black flex items-center gap-2" style={{ color: '#4c1d95' }}>
                                            <div className="h-7 w-7 rounded-lg flex items-center justify-center text-white" style={{ background: 'linear-gradient(135deg, #8b5cf6, #7c3aed)' }}><Crown size={13} /></div>
                                            Rank Badges System
                                        </h3>
                                        <span className="text-[9px] font-bold px-2.5 py-1 rounded-full text-white" style={{ background: 'linear-gradient(135deg, #8b5cf6, #6366f1)' }}>AUTO ASSIGNED</span>
                                    </div>
                                    <div className="p-4">
                                        <p className="text-[11px] text-gray-500 mb-3 font-medium">Ranks are <strong>automatically assigned</strong> based on user points. No manual setup needed.</p>
                                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                                            {[
                                                { icon: '🥉', name: 'Bronze', pts: '0', color: '#cd7f32', bg: '#fef3c7' },
                                                { icon: '🥈', name: 'Silver', pts: '50', color: '#94a3b8', bg: '#f1f5f9' },
                                                { icon: '🥇', name: 'Gold', pts: '150', color: '#f59e0b', bg: '#fffbeb' },
                                                { icon: '💎', name: 'Platinum', pts: '300', color: '#06b6d4', bg: '#ecfeff' },
                                                { icon: '💠', name: 'Diamond', pts: '500', color: '#8b5cf6', bg: '#f5f3ff' },
                                                { icon: '👑', name: 'Legend', pts: '800+', color: '#ef4444', bg: '#fef2f2' },
                                            ].map((r, i) => (
                                                <div key={i} className="text-center p-3 rounded-xl transition-all hover:shadow-md hover:scale-[1.02]" style={{ background: r.bg, border: `1px solid ${r.color}25` }}>
                                                    <span className="text-2xl block mb-1">{r.icon}</span>
                                                    <div className="text-[11px] font-black" style={{ color: r.color }}>{r.name}</div>
                                                    <div className="text-[9px] font-bold text-gray-600 mt-0.5">{r.pts} pts</div>
                                                </div>
                                            ))}
                                        </div>
                                        <div className="mt-3 flex items-start gap-2 p-2.5 rounded-lg" style={{ background: '#fef2f2', border: '1px solid #fecaca' }}>
                                            <span className="text-xs mt-0.5">👑</span>
                                            <p className="text-[10px] font-medium" style={{ color: '#991b1b' }}>
                                                <strong>Legend is exclusive!</strong> Only the #1 ranked player with ≥800 points gets Legend. All others stay at Diamond max.
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                                    {/* ── Levels ── */}
                                    <div className="space-y-3">
                                        <h3 className="text-sm font-black text-indigo-600 uppercase tracking-wider border-b border-gray-200 pb-2">Levels</h3>
                                        <div className={`${card} p-4 space-y-3`}>
                                            <div className="grid grid-cols-2 gap-2">
                                                <input value={levelForm.level_no} onChange={e => setLevelForm({ ...levelForm, level_no: e.target.value })} type="number" placeholder="Lvl No" className={inp} />
                                                <input value={levelForm.required_xp} onChange={e => setLevelForm({ ...levelForm, required_xp: e.target.value })} type="number" placeholder="Required Points" className={inp} />
                                                <input value={levelForm.title} onChange={e => setLevelForm({ ...levelForm, title: e.target.value })} placeholder="Title (e.g. Novice)" className={`${inp} col-span-2`} />
                                            </div>
                                            <div className="flex gap-2">
                                                {editLevelId && <button onClick={() => { setEditLevelId(null); setLevelForm({ level_no: '', required_xp: '', title: '' }); }} className={`${btn} w-1/3 bg-gray-100 text-gray-600`}>Cancel</button>}
                                                <button onClick={async () => { await d.saveLevel(levelForm, editLevelId || undefined); setEditLevelId(null); setLevelForm({ level_no: '', required_xp: '', title: '' }); }} className={`${btn} flex-1`} style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', color: '#ffffff' }}>{editLevelId ? 'Update' : 'Add Level'}</button>
                                            </div>
                                        </div>
                                        <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                                            {d.levels.map((l: any) => (
                                                <div key={l.id} className={`${card} p-3 flex justify-between items-center text-xs group hover:shadow-md transition`}>
                                                    <div><span className="font-bold text-gray-900">Lv {l.level_no}: {l.title}</span><div className="text-[10px] text-gray-600">{l.required_xp} Points required</div></div>
                                                    <div className="flex gap-1 opacity-40 group-hover:opacity-100 transition">
                                                        <button onClick={() => { setEditLevelId(l.id); setLevelForm(l); }} className="text-blue-500 hover:bg-blue-50 p-1.5 rounded-lg"><Pencil size={12} /></button>
                                                        <button onClick={() => { if (confirm('Delete?')) d.deleteLevel(l.id); }} className="text-red-600 hover:bg-red-50 p-1.5 rounded-lg"><Trash2 size={12} /></button>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    {/* ── Badges ── */}
                                    <div className="space-y-3">
                                        <h3 className="text-sm font-black text-emerald-600 uppercase tracking-wider border-b border-gray-200 pb-2">Achievement Badges</h3>
                                        <div className={`${card} p-4 space-y-3`}>
                                            <input value={badgeForm.badge_name} onChange={e => setBadgeForm({ ...badgeForm, badge_name: e.target.value })} placeholder="Badge Name" className={inp} />
                                            <input value={badgeForm.badge_icon} onChange={e => setBadgeForm({ ...badgeForm, badge_icon: e.target.value })} placeholder="Icon (e.g. ph-medal)" className={inp} />
                                            <textarea value={badgeForm.description} onChange={e => setBadgeForm({ ...badgeForm, description: e.target.value })} placeholder="Description" className={`${inp} h-14 resize-none`} />
                                            <input value={badgeForm.xp_reward} onChange={e => setBadgeForm({ ...badgeForm, xp_reward: e.target.value })} type="number" placeholder="Points Reward" className={inp} />
                                            <div className="flex gap-2">
                                                {editBadgeId && <button onClick={() => { setEditBadgeId(null); setBadgeForm({ badge_name: '', badge_icon: '', xp_reward: '', description: '' }); }} className={`${btn} w-1/3 bg-gray-100 text-gray-600`}>Cancel</button>}
                                                <button onClick={async () => { await d.saveBadge(badgeForm, editBadgeId || undefined); setEditBadgeId(null); setBadgeForm({ badge_name: '', badge_icon: '', xp_reward: '', description: '' }); }} className={`${btn} flex-1`} style={{ background: 'linear-gradient(135deg, #10b981, #059669)', color: '#ffffff' }}>{editBadgeId ? 'Update' : 'Add Badge'}</button>
                                            </div>
                                        </div>
                                        <div className="grid grid-cols-2 gap-2 max-h-80 overflow-y-auto pr-1">
                                            {d.badges.map((b: any) => (
                                                <div key={b.id} onClick={() => { setEditBadgeId(b.id); setBadgeForm(b); }} className={`${card} p-3 cursor-pointer group hover:shadow-md transition relative`}>
                                                    <div className="flex justify-between"><Medal size={16} className="text-emerald-500" /><span className="text-[9px] bg-emerald-50 text-emerald-600 px-1.5 py-0.5 rounded-full font-bold">+{b.xp_reward} pts</span></div>
                                                    <div className="font-bold text-xs text-gray-900 mt-1 truncate">{b.badge_name}</div>
                                                    <div className="text-[10px] text-gray-600 truncate">{b.description || 'No description'}</div>
                                                    <button onClick={e => { e.stopPropagation(); if (confirm('Delete?')) d.deleteBadge(b.id); }} className="absolute top-2 right-2 text-red-600 opacity-0 group-hover:opacity-100 hover:bg-red-50 p-1 rounded-lg transition"><Trash2 size={11} /></button>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* ═══ RESOURCES ═══ */}
                        {tab === 'resources' && (
                            <div className="space-y-5">
                                <div className={`${card} p-5`}>
                                    <h3 className="text-sm font-black text-blue-600 mb-3 flex items-center gap-2"><Bell size={15} /> Broadcast Notification</h3>
                                    <div className="flex gap-3"><input value={notifMsg} onChange={e => setNotifMsg(e.target.value)} placeholder="Message..." className={`${inp} flex-1`} /><input value={notifLink} onChange={e => setNotifLink(e.target.value)} placeholder="Link (opt)" className={`${inp} w-1/3 hidden md:block`} /><button onClick={async () => { if (!notifMsg) return; await d.sendNotification(notifMsg, notifLink); setNotifMsg(''); setNotifLink(''); alert('Sent!'); }} className={`${btn} shadow-md`} style={{ background: 'linear-gradient(135deg, #3b82f6, #2563eb)', color: '#ffffff' }}><Send size={12} className="inline mr-1" />Send</button></div>
                                    <div className="mt-3 max-h-32 overflow-y-auto space-y-1">
                                        {d.notifications.length === 0 && <div className="text-xs text-gray-600 italic">No notifications.</div>}
                                        {d.notifications.map(n => (
                                            <div key={n.id} className="flex justify-between items-center p-2.5 border-b border-gray-100 hover:bg-gray-50 rounded-lg transition">
                                                <div className="text-xs text-gray-700 break-words pr-2">{n.message} {n.link && <span className="text-blue-500 text-[10px]">({n.link})</span>}</div>
                                                <button onClick={() => d.deleteNotification(n.id)} className="text-red-600 text-xs hover:text-red-600 shrink-0 font-bold">Delete</button>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                                <div className={`${card} p-5`}>
                                    <h3 className="text-sm font-black text-gray-900 mb-3">Global Apps</h3>
                                    <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                                        <input value={appForm.name} onChange={e => setAppForm({ ...appForm, name: e.target.value })} placeholder="App Name" className={inp} />
                                        <input value={appForm.link} onChange={e => setAppForm({ ...appForm, link: e.target.value })} placeholder="URL" className={`${inp} md:col-span-2`} />
                                        <input value={appForm.icon} onChange={e => setAppForm({ ...appForm, icon: e.target.value })} placeholder="Icon" className={inp} />
                                    </div>
                                    <button onClick={async () => { await d.deployApp(appForm.name, appForm.link, appForm.icon); setAppForm({ name: '', link: '', icon: '' }); }} className={`${btn} mt-3`} style={{ background: 'linear-gradient(135deg, #f59e0b, #d97706)', color: '#ffffff' }}>Deploy</button>
                                    <div className="mt-3 flex flex-wrap gap-2">
                                        {d.apps.map(a => (<div key={a.id} className="bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 flex items-center gap-2"><Globe size={13} className="text-amber-700" /><span className="text-xs text-gray-900 font-medium">{a.name}</span><button onClick={() => d.deleteApp(a.id)} className="text-red-600 ml-1 hover:text-red-700"><X size={12} /></button></div>))}
                                    </div>
                                </div>
                                <div className={`${card} p-5`}>
                                    <h3 className="text-sm font-black text-gray-900 mb-3">YouTube Videos</h3>
                                    <div className="flex gap-3">
                                        <input value={videoForm.id} onChange={e => setVideoForm({ ...videoForm, id: e.target.value })} placeholder="Video ID" className={`${inp} w-32`} />
                                        <input value={videoForm.title} onChange={e => setVideoForm({ ...videoForm, title: e.target.value })} placeholder="Title" className={`${inp} flex-1`} />
                                        <button onClick={async () => { await d.publishVideo(videoForm.id, videoForm.title); setVideoForm({ id: '', title: '' }); }} className={`${btn}`} style={{ background: '#ef4444', color: '#ffffff' }}><Youtube size={12} className="inline mr-1" />Publish</button>
                                    </div>
                                    <div className="mt-3 space-y-2 max-h-48 overflow-y-auto">
                                        {d.videos.map(v => (<div key={v.id} className="flex items-center gap-3 bg-gray-50 p-2.5 rounded-xl hover:bg-gray-100 transition"><img src={`https://img.youtube.com/vi/${v.youtube_id}/default.jpg`} className="w-12 h-9 object-cover rounded-lg" alt="" /><div className="flex-1 min-w-0 text-xs text-gray-900 font-medium truncate">{v.title}</div><button onClick={() => d.deleteVideo(v.id)} className="text-red-600 p-1 hover:text-red-600"><Trash2 size={13} /></button></div>))}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* ═══ CATEGORIES ═══ */}
                        {tab === 'categories' && (() => {
                            const ICONS = [
                                // 🐍 Python / Coding
                                '🐍', '💻', '⌨️', '🖥️', '👨‍💻', '👩‍💻', '🧑‍💻', '📟', '🔣', '🔢',
                                // 🎨 Web Design / UI
                                '🎨', '🌐', '🖌️', '✏️', '🎭', '📐', '📏', '🖼️', '🎆', '💅',
                                // 📡 IoT / Hardware
                                '📡', '🔌', '💡', '🔋', '📠', '🖨️', '🔩', '⚙️', '🛠️', '🔧',
                                // 🤖 AI / Machine Learning
                                '🤖', '🧠', '🧬', '🔬', '🧪', '📊', '📈', '📉', '🎯', '🔮',
                                // 🌐 Networking
                                '🌍', '🛜', '📶', '📤', '📥', '🔗', '🧭', '📲', '📳', '🔄',
                                // 🔒 Cyber Security
                                '🔒', '🛡️', '🔑', '🔐', '🚫', '⚠️', '🔍', '🕵️', '👁️', '🧱',
                                // 📊 MS Office / Productivity
                                '📊', '📄', '📝', '📋', '📎', '📌', '📁', '📂', '📑', '🗂️',
                                // 💻 Operating System
                                '🖥️', '💾', '💿', '📀', '🗃️', '🗄️', '🖱️', '🖲️', '🔲', '⬛',
                                // ☁️ Cloud / Database
                                '☁️', '🗄️', '📦', '🏗️', '🔧', '⛓️', '🧊', '💎', '🚀', '⭐',
                                // 📱 Mobile / Apps
                                '📱', '📲', '🤳', '📸', '🎥', '🎬', '📺', '🔔', '💬', '📧',
                                // 🎮 Gaming / Fun
                                '🎮', '🕹️', '👾', '🏆', '🥇', '🎪', '🎵', '🎶', '🎤', '🪄',
                                // 📚 Education / General
                                '📚', '📖', '🎓', '🏫', '✅', '❌', '⚡', '🔥', '❤️', '🌟'
                            ];
                            const PRESET_COLORS = [
                                '#6366f1', '#8b5cf6', '#ec4899', '#ef4444', '#f59e0b', '#10b981',
                                '#06b6d4', '#0ea5e9', '#3b82f6', '#f97316', '#84cc16', '#14b8a6',
                                '#e11d48', '#9333ea', '#0891b2', '#65a30d', '#d946ef', '#475569'
                            ];
                            const emptyCat = { name: '', emoji: '📚', color: '#6366f1', bgColor: '#eef2ff', textColor: '#4f46e5' };
                            return (
                                <div className="space-y-5">
                                    <div className={`${card} p-5`}>
                                        <h3 className="text-sm font-black text-gray-900 mb-4 flex items-center gap-2"><FolderOpen size={16} style={{ color: '#0ea5e9' }} /> {editCatId ? '✏️ Edit Category' : '➕ Add New Category'}</h3>

                                        {/* Name */}
                                        <div className="mb-4">
                                            <label className="text-[10px] font-bold text-gray-600 uppercase block mb-1">Category Name</label>
                                            <input value={catForm.name} onChange={e => setCatForm({ ...catForm, name: e.target.value })} placeholder="e.g. Python, Web Design, IoT..." className={inp} />
                                        </div>

                                        {/* Icon Picker */}
                                        <div className="mb-4">
                                            <label className="text-[10px] font-bold text-gray-600 uppercase block mb-1">Select Icon</label>
                                            <div className="flex items-center gap-3 mb-2">
                                                <div className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl border-2 border-dashed border-gray-200" style={{ background: catForm.bgColor }}>{catForm.emoji}</div>
                                                <button onClick={() => setShowIconPicker(!showIconPicker)} className={`${btn} text-xs`} style={{ background: showIconPicker ? '#6366f1' : '#f1f5f9', color: showIconPicker ? '#fff' : '#475569' }}>
                                                    {showIconPicker ? 'Close Icons' : '🎯 Choose Icon'}
                                                </button>
                                                <input value={catForm.emoji} onChange={e => setCatForm({ ...catForm, emoji: e.target.value })} placeholder="Or type emoji" className={`${inp} w-24`} />
                                            </div>
                                            {showIconPicker && (
                                                <div className="grid grid-cols-10 gap-1.5 p-3 rounded-xl bg-gray-50 border border-gray-200 max-h-40 overflow-y-auto">
                                                    {ICONS.map((ic, i) => (
                                                        <button key={i} onClick={() => { setCatForm({ ...catForm, emoji: ic }); setShowIconPicker(false); }}
                                                            className={`w-9 h-9 rounded-lg flex items-center justify-center text-lg hover:bg-white hover:shadow-md transition ${catForm.emoji === ic ? 'ring-2 ring-indigo-500 bg-white shadow-md' : ''}`}>
                                                            {ic}
                                                        </button>
                                                    ))}
                                                </div>
                                            )}
                                        </div>

                                        {/* Colors Row */}
                                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                                            {/* Badge Color */}
                                            <div>
                                                <label className="text-[10px] font-bold text-gray-600 uppercase block mb-1">🎨 Badge / Tab Color</label>
                                                <div className="flex items-center gap-2 mb-2">
                                                    <input type="color" value={catForm.color} onChange={e => setCatForm({ ...catForm, color: e.target.value })} className="w-8 h-8 rounded-lg border border-gray-200 cursor-pointer" />
                                                    <input value={catForm.color} onChange={e => setCatForm({ ...catForm, color: e.target.value })} className={`${inp} flex-1`} />
                                                </div>
                                                <div className="flex flex-wrap gap-1">
                                                    {PRESET_COLORS.map(c => (
                                                        <button key={c} onClick={() => setCatForm({ ...catForm, color: c })} className={`w-5 h-5 rounded-full border-2 transition hover:scale-125 ${catForm.color === c ? 'border-gray-900 scale-110' : 'border-transparent'}`} style={{ background: c }} />
                                                    ))}
                                                </div>
                                            </div>
                                            {/* Background Color */}
                                            <div>
                                                <label className="text-[10px] font-bold text-gray-600 uppercase block mb-1">🖼️ Background Color</label>
                                                <div className="flex items-center gap-2 mb-2">
                                                    <input type="color" value={catForm.bgColor} onChange={e => setCatForm({ ...catForm, bgColor: e.target.value })} className="w-8 h-8 rounded-lg border border-gray-200 cursor-pointer" />
                                                    <input value={catForm.bgColor} onChange={e => setCatForm({ ...catForm, bgColor: e.target.value })} className={`${inp} flex-1`} />
                                                </div>
                                                <div className="flex flex-wrap gap-1">
                                                    {['#eef2ff', '#faf5ff', '#fce7f3', '#fee2e2', '#fef3c7', '#ecfdf5', '#e0f2fe', '#f0f9ff', '#f8fafc', '#f1f5f9', '#fff7ed', '#f0fdf4', '#fdf2f8', '#ede9fe', '#e0e7ff', '#cffafe', '#d1fae5', '#fef9c3'].map(c => (
                                                        <button key={c} onClick={() => setCatForm({ ...catForm, bgColor: c })} className={`w-5 h-5 rounded-full border-2 transition hover:scale-125 ${catForm.bgColor === c ? 'border-gray-900 scale-110' : 'border-gray-300'}`} style={{ background: c }} />
                                                    ))}
                                                </div>
                                            </div>
                                            {/* Text Color */}
                                            <div>
                                                <label className="text-[10px] font-bold text-gray-600 uppercase block mb-1">✍️ Text Color</label>
                                                <div className="flex items-center gap-2 mb-2">
                                                    <input type="color" value={catForm.textColor} onChange={e => setCatForm({ ...catForm, textColor: e.target.value })} className="w-8 h-8 rounded-lg border border-gray-200 cursor-pointer" />
                                                    <input value={catForm.textColor} onChange={e => setCatForm({ ...catForm, textColor: e.target.value })} className={`${inp} flex-1`} />
                                                </div>
                                                <div className="flex flex-wrap gap-1">
                                                    {['#4f46e5', '#7c3aed', '#db2777', '#dc2626', '#d97706', '#059669', '#0891b2', '#0284c7', '#1e40af', '#ea580c', '#65a30d', '#0d9488', '#be123c', '#7e22ce', '#0e7490', '#4d7c0f', '#c026d3', '#334155'].map(c => (
                                                        <button key={c} onClick={() => setCatForm({ ...catForm, textColor: c })} className={`w-5 h-5 rounded-full border-2 transition hover:scale-125 ${catForm.textColor === c ? 'border-gray-900 scale-110' : 'border-transparent'}`} style={{ background: c }} />
                                                    ))}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Live Preview */}
                                        <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 mb-4">
                                            <label className="text-[10px] font-bold text-gray-600 uppercase block mb-3">👁️ LIVE PREVIEW</label>
                                            <div className="flex flex-wrap items-center gap-3">
                                                {/* Badge style */}
                                                <div className="flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold" style={{ background: `${catForm.color}15`, color: catForm.color, border: `1.5px solid ${catForm.color}30` }}>{catForm.emoji} {catForm.name || 'Category'}</div>
                                                {/* Dashboard tab style */}
                                                <div className="px-3.5 py-2 rounded-xl text-[11px] font-bold" style={{ background: catForm.color, color: '#ffffff', boxShadow: `0 4px 14px ${catForm.color}35` }}>{catForm.emoji} {catForm.name || 'Tab'}</div>
                                                {/* Card icon style */}
                                                <div className="w-10 h-10 rounded-xl flex items-center justify-center text-lg" style={{ background: catForm.bgColor, color: catForm.textColor, border: `1.5px solid ${catForm.color}30` }}>{catForm.emoji}</div>
                                                {/* Full card preview */}
                                                <div className="flex items-center gap-2 px-3 py-2 rounded-xl" style={{ background: catForm.bgColor, border: `1px solid ${catForm.color}25` }}>
                                                    <span className="text-base">{catForm.emoji}</span>
                                                    <span className="text-xs font-bold" style={{ color: catForm.textColor }}>{catForm.name || 'Category Name'}</span>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Actions */}
                                        <div className="flex gap-2">
                                            {editCatId && <button onClick={() => { setEditCatId(null); setCatForm(emptyCat); }} className={`${btn} bg-gray-100 text-gray-500`}>✖ Cancel</button>}
                                            <button onClick={async () => {
                                                if (!catForm.name.trim()) return alert('Category name is required');
                                                await d.saveCategory({ name: catForm.name.trim(), emoji: catForm.emoji, color: catForm.color, bgColor: catForm.bgColor, textColor: catForm.textColor, order: d.categories.length }, editCatId || undefined);
                                                setCatForm(emptyCat); setEditCatId(null);
                                            }} className={`${btn} shadow-md`} style={{ background: 'linear-gradient(135deg, #0ea5e9, #0284c7)', color: '#ffffff' }}>
                                                {editCatId ? <><Save size={12} className="inline mr-1" /> Update Category</> : <><Plus size={12} className="inline mr-1" /> Add Category</>}
                                            </button>
                                        </div>
                                    </div>

                                    {/* Category Cards Grid */}
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                        {d.categories.length === 0 && <div className="col-span-full text-center py-12 text-gray-600 text-sm">📂 No categories yet. Add one above!</div>}
                                        {d.categories.map((c: any) => (
                                            <div key={c.id} className={`${card} p-4 hover:shadow-lg transition-all group`}>
                                                <div className="flex items-center justify-between mb-3">
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-11 h-11 rounded-xl flex items-center justify-center text-xl flex-shrink-0" style={{ background: c.bgColor || `${c.color}15`, color: c.textColor || c.color, border: `1.5px solid ${(c.color || '#6366f1')}25` }}>{c.emoji || '📚'}</div>
                                                        <div>
                                                            <div className="font-bold text-gray-900 text-sm">{c.name}</div>
                                                            <div className="flex items-center gap-1.5 mt-0.5">
                                                                <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ background: c.color || '#6366f1' }} />
                                                                <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ background: c.bgColor || '#eef2ff' }} />
                                                                <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ background: c.textColor || '#4f46e5' }} />
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <div className="flex gap-1">
                                                        <button onClick={() => { setEditCatId(c.id); setCatForm({ name: c.name, emoji: c.emoji || '📚', color: c.color || '#6366f1', bgColor: c.bgColor || '#eef2ff', textColor: c.textColor || '#4f46e5' }); }} className="p-1.5 rounded-lg text-blue-500 hover:bg-blue-50"><Pencil size={13} /></button>
                                                        <button onClick={() => { if (confirm(`Delete "${c.name}"?`)) d.deleteCategory(c.id); }} className="p-1.5 rounded-lg text-red-600 hover:bg-red-50"><Trash2 size={13} /></button>
                                                    </div>
                                                </div>
                                                {/* Mini preview of how it looks */}
                                                <div className="flex items-center gap-2">
                                                    <span className="px-2 py-0.5 rounded-full text-[9px] font-bold" style={{ background: `${c.color}15`, color: c.color, border: `1px solid ${c.color}30` }}>{c.emoji} {c.name}</span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                    <div className="flex items-start gap-2 p-3 rounded-xl" style={{ background: '#f0fdf4', border: '1px solid #bbf7d0' }}>
                                        <span className="text-sm mt-0.5">💡</span>
                                        <p className="text-[11px] font-medium" style={{ color: '#166534' }}>Categories are available in the managed test editor. Course sections on the student dashboard use CCC and the four O Level subjects.</p>
                                    </div>
                                </div>
                            );
                        })()}
                    </div>
                </div>
            </main>

            {/* ═══ QUESTION MODAL ═══ */}
            {showQModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm p-4">
                    <div className={`${card} w-full max-w-lg p-5 shadow-2xl max-h-[90vh] overflow-y-auto`}>
                        <h3 className="text-sm font-black text-gray-900 mb-4">{qForm.id ? 'Edit Question' : 'Add New Question'}</h3>
                        <div className="space-y-3">
                            <textarea value={qForm.text} onChange={e => setQForm({ ...qForm, text: e.target.value })} className={`${inp} h-20`} placeholder="Question text..." />
                            <div className="grid grid-cols-3 gap-2">
                                <select value={qForm.type} onChange={e => setQForm({ ...qForm, type: e.target.value })} className={inp}><option value="MCQ">MCQ</option><option value="TF">True/False</option><option value="SHORT">Short</option></select>
                                <input value={qForm.marks} onChange={e => setQForm({ ...qForm, marks: Number(e.target.value) })} type="number" className={inp} placeholder="Marks" />
                                <select value={qForm.difficulty} onChange={e => setQForm({ ...qForm, difficulty: e.target.value })} className={inp}><option value="EASY">Easy</option><option value="MEDIUM">Medium</option><option value="HARD">Hard</option></select>
                            </div>
                            {qForm.type !== 'SHORT' && (
                                <div className="bg-gray-50 p-3 rounded-xl space-y-2 border border-gray-200">
                                    <div className="text-[10px] text-gray-600 uppercase font-bold">Options (select correct)</div>
                                    {qForm.options.map((opt, idx) => (
                                        <div key={idx} className="flex gap-2 items-center">
                                            <input type="radio" name="correctOpt" checked={opt.is_correct === true || String(opt.is_correct) === 'true'} onChange={() => setQForm({ ...qForm, options: qForm.options.map((o, i) => ({ ...o, is_correct: i === idx })) })} className="accent-emerald-500" />
                                            <input value={opt.text} onChange={e => setQForm({ ...qForm, options: qForm.options.map((o, i) => i === idx ? { ...o, text: e.target.value } : o) })} className={`${inp} flex-1`} placeholder="Option text" />
                                            <button onClick={() => setQForm({ ...qForm, options: qForm.options.filter((_, i) => i !== idx) })} className="text-red-600 hover:text-red-600"><X size={14} /></button>
                                        </div>
                                    ))}
                                    <button onClick={() => setQForm({ ...qForm, options: [...qForm.options, { text: '', is_correct: false }] })} className="text-xs text-blue-500 font-bold">+ Add Option</button>
                                </div>
                            )}
                            <div className="flex justify-end gap-3 mt-4">
                                <button onClick={() => setShowQModal(false)} className={`${btn} text-gray-600`}>Cancel</button>
                                <button disabled={saving} onClick={async () => { if (saving) return; setSaving(true); try { await d.saveQuestion(activeTestId, qForm); setShowQModal(false); } finally { setSaving(false); } }} className={`${btn}`} style={{ background: 'linear-gradient(135deg, #10b981, #059669)', color: '#ffffff', opacity: saving ? 0.6 : 1 }}>{saving ? 'Saving...' : 'Save'}</button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* ═══ ATTEMPT MODAL ═══ */}
            {attemptDetail && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm p-4">
                    <div className={`${card} w-full max-w-2xl p-6 shadow-2xl max-h-[90vh] overflow-y-auto relative`}>
                        <button onClick={() => setAttemptDetail(null)} className="absolute top-4 right-4 text-gray-600 hover:text-gray-900"><X size={20} /></button>
                        <h3 className="text-lg font-black text-gray-900 mb-1">Attempt Analysis</h3>
                        <div className="text-xs text-gray-600 mb-4 font-medium">User: {attemptDetail.userName} | Test: {attemptDetail.testTitle}</div>
                        <div className="space-y-3">
                            {attemptDetail.questions.map((q: any, i: number) => (
                                <div key={i} className="bg-gray-50 p-4 rounded-xl border border-gray-200">
                                    <div className="text-sm font-bold text-gray-900 mb-2">{i + 1}. {q.text}</div>
                                    {q.shortAnswer && <p className="ml-4 mb-2 whitespace-pre-wrap text-sm text-slate-700">{q.shortAnswer}</p>}
                                    <div className="space-y-1 ml-4">
                                        {q.options.map((opt: any) => (
                                            <div key={opt.id} className={`text-xs p-1.5 rounded-lg ${opt.is_correct ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : q.userSelected === opt.id ? 'bg-red-50 text-red-600 border border-red-200' : 'text-gray-500'}`}>
                                                {q.userSelected === opt.id ? '● ' : '○ '}{opt.option_text}
                                                {opt.is_correct && <span className="ml-2 font-bold text-[9px] uppercase">✓ Correct</span>}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            ))}
                            {attemptDetail.questions.length === 0 && <div className="text-center text-gray-600 text-xs py-4">No response data.</div>}
                        </div>
                    </div>
                </div>
            )}

            {/* ═══ PROFILE MODAL ═══ */}
            {profileModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm p-4">
                    <div className={`${card} w-full max-w-md p-6 shadow-2xl relative`}>
                        <button onClick={() => setProfileModal(null)} className="absolute top-4 right-4 text-gray-600 hover:text-gray-900"><X size={20} /></button>
                        <div className="text-center mb-6">
                            <div className="w-20 h-20 rounded-2xl mx-auto mb-3 flex items-center justify-center text-2xl font-bold text-white shadow-lg" style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}>{profileModal.full_name?.substring(0, 1)}</div>
                            <h3 className="text-xl font-black text-gray-900">{profileModal.full_name}</h3>
                            <div className="text-xs text-gray-600 font-mono">{profileModal.email}</div>
                            <div className="mt-2 text-indigo-600 font-black text-lg">{profileModal.total_xp || 0} Points</div>
                        </div>
                        <div><div className="text-[10px] text-gray-600 uppercase font-bold mb-2">Badges</div>
                            <div className="flex flex-wrap gap-2">
                                {profileModal.badgeNames?.map((b: string, i: number) => <div key={i} className="px-2.5 py-1 bg-emerald-50 border border-emerald-200 rounded-full text-[10px] text-emerald-600 font-bold">{b}</div>)}
                                {(!profileModal.badgeNames || profileModal.badgeNames.length === 0) && <div className="text-xs text-gray-600">No badges earned yet.</div>}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* ═══ TEST PREVIEW MODAL ═══ */}
            {previewData && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm p-4">
                    <div className={`${card} w-full max-w-3xl p-6 shadow-2xl max-h-[90vh] flex flex-col relative`}>
                        <button onClick={() => { setPreviewData(null); setAiFeedback({}); }} className="absolute top-4 right-4 text-gray-600 hover:text-gray-900 z-10"><X size={20} /></button>
                        <div className="border-b border-gray-100 pb-4 mb-4 shrink-0 pr-8 flex items-center justify-between">
                            <div>
                                <h3 className="text-lg font-black text-gray-900 flex items-center gap-2"><Eye size={18} className="text-blue-500"/> Test Preview: {previewData.test.title}</h3>
                                <div className="text-xs text-gray-500 mt-1 font-medium">{previewData.questions.length} Questions • {previewData.test.duration_minutes} Mins • {previewData.test.mode}</div>
                            </div>
                            <button onClick={async () => {
                                setVerifyingTest(true);
                                setAiFeedback({});
                                try {
                                    const res = await adminFetch('/api/admin/verify-test', {
                                        method: 'POST', headers: { 'Content-Type': 'application/json' },
                                        body: JSON.stringify({ testTitle: previewData.test.title, questions: previewData.questions })
                                    });
                                    const data = await res.json();
                                    if (!res.ok) throw new Error(data.error || 'AI verification failed');
                                     if (data.feedback) {
                                        const fbMap: any = {};
                                        data.feedback.forEach((f: any) => fbMap[f.questionId] = f.doubt);
                                        setAiFeedback(fbMap);
                                    }
                                } catch (e) {
                                    console.error('Verify failed', e);
                                    alert(e instanceof Error ? e.message : 'AI verification failed');
                                }
                                setVerifyingTest(false);
                            }} disabled={verifyingTest || previewData.questions.length === 0} className={`${btn} shadow-md flex items-center gap-2`} style={{ background: 'linear-gradient(135deg, #a855f7, #c084fc)', color: '#ffffff', opacity: verifyingTest ? 0.7 : 1 }}>
                                {verifyingTest ? <Loader2 size={13} className="animate-spin" /> : <Shield size={13} />} {verifyingTest ? 'AI Verifying...' : 'AI Verify Test'}
                            </button>
                        </div>
                        <div className="overflow-y-auto flex-1 pr-2 space-y-4">
                            {previewData.questions.length === 0 && <div className="text-center text-gray-600 text-sm py-8">No questions added yet.</div>}
                            {previewData.questions.map((q: any, i: number) => (
                                <div key={q.id} className={`p-4 rounded-xl border transition-colors ${aiFeedback[q.id] ? 'bg-amber-50 border-amber-300' : 'bg-gray-50 border-gray-200'}`}>
                                    <div className="text-sm font-bold text-gray-900 mb-3 flex items-start gap-2">
                                        <span className="text-indigo-500 shrink-0">Q{i + 1}.</span> 
                                        <span className="flex-1 whitespace-pre-wrap leading-relaxed">
                                                {q.question_text.split('\n').map((line: string, li: number) => {
                                                    const isCode = /^[a-zA-Z_$].*[=(\[{]|^print\(|^#|^>>>/.test(line.trim()) && !/\?$/.test(line.trim()) && !line.includes('|');
                                                    return isCode
                                                        ? <code key={li} className="block font-mono text-xs bg-gray-100 px-2 py-0.5 rounded mt-0.5 text-violet-700">{line}</code>
                                                        : <span key={li} className="block">{line}</span>;
                                                })}
                                        </span>
                                        <div className="flex items-center gap-2 shrink-0">
                                            <span className="text-[10px] bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full whitespace-nowrap">{q.question_type}</span>
                                            <button onClick={async () => {
                                                if(confirm('Delete this question?')) {
                                                    await d.deleteQuestion(q.id, previewData.test.id);
                                                    setPreviewData({ ...previewData, questions: previewData.questions.filter((x: any) => x.id !== q.id) });
                                                }
                                            }} className="text-red-600 hover:text-red-600 p-1.5 bg-white rounded-lg shadow-sm border border-red-100 transition" title="Delete Question"><Trash2 size={13} /></button>
                                        </div>
                                    </div>
                                    {(q.question_type === 'MCQ' || q.question_type === 'TF') && (
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 ml-6">
                                            {q.options?.map((opt: any, oIdx: number) => (
                                                <button key={opt.id} onClick={async () => {
                                                    if (opt.is_correct) return;
                                                    const newQs = previewData.questions.map((x: any) => x.id === q.id ? { ...x, options: x.options.map((o: any) => ({ ...o, is_correct: o.id === opt.id })) } : x);
                                                    setPreviewData({ ...previewData, questions: newQs });
                                                    await d.setCorrectOption(q.id, opt.id);
                                                }} className={`text-xs p-2.5 rounded-lg border flex items-center gap-2 transition-all cursor-pointer text-left ${opt.is_correct ? 'bg-emerald-50 border-emerald-400 text-emerald-800 font-bold shadow-sm ring-1 ring-emerald-400' : 'bg-white border-gray-200 text-gray-600 hover:border-indigo-300 hover:shadow-sm'}`}>
                                                    <div className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 border ${opt.is_correct ? 'bg-emerald-500 border-emerald-600 text-white' : 'border-gray-300'}`}>
                                                        {opt.is_correct ? <Check size={10} /> : <span className="text-[8px]">{String.fromCharCode(65 + oIdx)}</span>}
                                                    </div>
                                                    <span className="flex-1">{opt.option_text}</span>
                                                    {opt.is_correct && <span className="text-[10px] uppercase tracking-wider text-emerald-600 hidden sm:inline">Correct</span>}
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                    {q.question_type === 'SHORT' && (
                                        <div className="ml-6 text-xs text-gray-500 italic bg-white p-3 rounded-lg border border-gray-200">
                                            Short answer question. Admin manually evaluates.
                                        </div>
                                    )}
                                    {aiFeedback[q.id] && (
                                        <div className="mt-3 ml-6 p-3 bg-white border border-amber-200 rounded-xl flex items-start gap-2 text-amber-800 shadow-sm">
                                            <span className="text-base mt-0.5 shrink-0">🤖</span>
                                            <div>
                                                <h4 className="text-[10px] font-black uppercase tracking-wider mb-1 opacity-70">AI Doubt / Fix Suggestion</h4>
                                                <p className="text-xs font-medium leading-relaxed">{aiFeedback[q.id]}</p>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
