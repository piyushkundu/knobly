'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { BookOpen, ChevronLeft, ChevronRight, Clock3, Eye, FileText, FlaskConical, Layers3, Loader2, LockKeyhole, Pencil, Plus, Search, Trash2, Zap } from 'lucide-react';
import { BUNDLED_EXAMS, getBundledExam } from '@/lib/bundled-exams';
import { dashboardQuestionCount, type DashboardTest } from '@/lib/dashboard-test-order';
import { LEARNING_COURSE_LABELS, OLE_LEVEL_SUBJECTS, learningCourse, learningSubject, type LearningCourse } from '@/lib/learning-courses';
import type { useSuperAdmin } from './useSuperAdmin';
import styles from './admin-test-engine.module.css';

interface ManagedTest extends DashboardTest {
    level_id?: string;
    live_start?: string;
    live_end?: string;
    kind?: string;
}

interface TestForm {
    id: string | null;
    title: string;
    category: string;
    mode: string;
    level_id: string;
    duration_minutes: number;
    total_marks: number;
    xp_reward: number;
    live_start: string;
    live_end: string;
    is_active: boolean;
}

type Admin = Pick<ReturnType<typeof useSuperAdmin>, 'tests' | 'categories' | 'levels' | 'syncing' | 'saveTest' | 'deleteTest' | 'getTestPreviewData'>;
type PreviewQuestions = Awaited<ReturnType<Admin['getTestPreviewData']>>;
type Source = 'all' | 'managed' | 'bundled';

const TEST_TYPES = { practice: 'Practice', live: 'Live', chapter: 'Chapter test', mock: 'Full mock' };
const PAGE_SIZE = 8;
const EMPTY_TEST: TestForm = {
    id: null, title: '', category: '', mode: 'PRACTICE', level_id: '',
    duration_minutes: 30, total_marks: 20, xp_reward: 100,
    live_start: '', live_end: '', is_active: true,
};

function testKind(test: ManagedTest): keyof typeof TEST_TYPES {
    if (test.mode === 'LIVE') return 'live';
    if (test.kind === 'chapter') return 'chapter';
    if (test.kind === 'mock' || getBundledExam(test.id)) return 'mock';
    return 'practice';
}

export default function AdminTestEngine({ admin, onPreview, onQuestions, initialCourse }: {
    admin: Admin;
    onPreview: (test: ManagedTest, questions: PreviewQuestions) => void;
    onQuestions?: (testId: string) => void;
    initialCourse?: LearningCourse;
}) {
    const [source, setSource] = useState<Source>('all');
    const [course, setCourse] = useState(initialCourse ?? '');
    const [subject, setSubject] = useState('');
    const [kind, setKind] = useState('');
    const [visibility, setVisibility] = useState('');
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);
    const [form, setForm] = useState<TestForm | null>(null);
    const [saving, setSaving] = useState(false);
    const [previewId, setPreviewId] = useState('');
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const formTitle = useRef<HTMLHeadingElement>(null);
    const editing = form !== null;
    const formId = form?.id;

    useEffect(() => {
        if (editing) formTitle.current?.focus();
    }, [editing, formId]);

    const managed: ManagedTest[] = admin.tests.filter(test => !getBundledExam(test.id));
    const catalog: { test: ManagedTest; source: Exclude<Source, 'all'> }[] = [
        ...managed.map(test => ({ test, source: 'managed' as const })),
        ...BUNDLED_EXAMS.map(test => ({ test, source: 'bundled' as const })),
    ];
    const entries = catalog.map(entry => ({
        ...entry,
        course: learningCourse(entry.test.category),
        subject: learningSubject(entry.test.category, entry.test.title),
        kind: testKind(entry.test),
    }));
    const needle = search.trim().toLowerCase();
    const matches = entries.filter(entry =>
        (source === 'all' || entry.source === source) &&
        (!course || entry.course === course) &&
        (!subject || entry.subject === subject) &&
        (!kind || entry.kind === kind) &&
        (!visibility || Boolean(entry.test.is_active) === (visibility === 'visible')) &&
        (!needle || [entry.test.title, entry.test.category, entry.test.id].some(item => item?.toLowerCase().includes(needle)))
    );
    const pageCount = Math.max(1, Math.ceil(matches.length / PAGE_SIZE));
    const currentPage = Math.min(page, pageCount);
    const start = (currentPage - 1) * PAGE_SIZE;
    const categoryOptions = new Map<string, string>(admin.categories.map(category => [category.name, category.name]));
    for (const fallback of ['CCC', 'IT TOOLS', 'Web Design', 'Python', 'IoT']) {
        if (![...categoryOptions.keys()].some(category => category.toLowerCase() === fallback.toLowerCase())) {
            categoryOptions.set(fallback, fallback);
        }
    }
    if (form?.category && !categoryOptions.has(form.category)) categoryOptions.set(form.category, form.category);

    function resetFilters() {
        setPage(1);
        setSource('all');
        setCourse('');
        setSubject('');
        setKind('');
        setVisibility('');
        setSearch('');
    }

    function openEditor(test?: ManagedTest) {
        setMessage('');
        setError('');
        setForm(test ? {
            id: test.id,
            title: test.title,
            mode: test.mode || 'PRACTICE',
            category: test.category ?? '',
            level_id: test.level_id ?? '',
            duration_minutes: test.duration_minutes ?? EMPTY_TEST.duration_minutes,
            total_marks: test.total_marks ?? dashboardQuestionCount(test),
            xp_reward: test.xp_reward ?? test.total_points ?? 0,
            live_start: test.live_start ?? '',
            live_end: test.live_end ?? '',
            is_active: Boolean(test.is_active),
        } : { ...EMPTY_TEST, category: course === 'ccc' ? 'CCC' : '' });
    }

    function patchForm(patch: Partial<TestForm>) {
        setForm(current => current ? { ...current, ...patch } : current);
    }

    async function save(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!form || saving) return;
        setMessage('');
        setError('');
        if (!form.title.trim()) {
            setError('Enter a test title.');
            return;
        }
        if (form.mode === 'LIVE' && form.live_start && form.live_end && form.live_end <= form.live_start) {
            setError('Live end must be after live start.');
            return;
        }
        setSaving(true);
        try {
            await admin.saveTest({ ...form, title: form.title.trim() });
            setMessage(form.id ? 'Test updated.' : 'Test created.');
            setForm(null);
        } catch {
            setError('Could not save this test. Your edits are still open.');
        } finally {
            setSaving(false);
        }
    }

    async function remove(test: { id: string; title: string }) {
        if (saving || !window.confirm(`Delete "${test.title}"?`)) return;
        setMessage('');
        setError('');
        setSaving(true);
        try {
            await admin.deleteTest(test.id);
            if (formId === test.id) setForm(null);
            setMessage('Test deleted.');
        } catch {
            setError('Could not delete this test. Please try again.');
        } finally {
            setSaving(false);
        }
    }

    async function preview(test: ManagedTest) {
        if (previewId) return;
        setError('');
        setPreviewId(test.id);
        try {
            onPreview(test, await admin.getTestPreviewData(test.id));
        } catch {
            setError('Could not open the test preview. Please try again.');
        } finally {
            setPreviewId('');
        }
    }

    const sources = [
        { id: 'all', label: 'All tests', count: entries.length },
        { id: 'managed', label: 'Editable', count: managed.length },
        { id: 'bundled', label: 'Built-in', count: BUNDLED_EXAMS.length },
    ] as const;

    return (
        <section className={styles.engine} aria-labelledby="test-engine-title">
            <div className={styles.heading}>
                <span className={styles.headingIcon}><FlaskConical size={22} aria-hidden="true" /></span>
                <div>
                    <h2 id="test-engine-title">Test library</h2>
                    <p>Create and manage custom tests, or browse the built-in CCC and O Level papers.</p>
                </div>
                <button type="button" className={styles.primary} onClick={() => openEditor()} disabled={saving}>
                    <Plus size={17} aria-hidden="true" /> New test
                </button>
            </div>

            <div className={styles.workArea} data-editing={editing}>
                <div className={styles.library}>
                    <div className={styles.filters}>
                        <div className={styles.sources} aria-label="Test source" role="group">
                            {sources.map(item => (
                                <button type="button" key={item.id} aria-pressed={source === item.id} onClick={() => { setSource(item.id); setPage(1); }}>
                                    {item.label}<span>{item.count}</span>
                                </button>
                            ))}
                        </div>
                        <label className={styles.search}>
                            <Search size={17} aria-hidden="true" />
                            <input value={search} onChange={event => { setSearch(event.target.value); setPage(1); }} aria-label="Search tests" placeholder="Search by title, category or test ID" />
                        </label>
                        <div className={styles.filterRow}>
                            <label>Course
                                <select value={course} onChange={event => { setCourse(event.target.value as LearningCourse | ''); setSubject(''); setPage(1); }}>
                                    <option value="">All courses</option>
                                    <option value="ccc">CCC</option>
                                    <option value="olevel">O Level</option>
                                </select>
                            </label>
                            <label>O Level subject
                                <select value={subject} disabled={course === 'ccc'} onChange={event => { setSubject(event.target.value); setPage(1); }}>
                                    <option value="">All subjects</option>
                                    {OLE_LEVEL_SUBJECTS.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
                                </select>
                            </label>
                            <label>Type
                                <select value={kind} onChange={event => { setKind(event.target.value); setPage(1); }}>
                                    <option value="">All types</option>
                                    {Object.entries(TEST_TYPES).map(([id, title]) => <option key={id} value={id}>{title}</option>)}
                                </select>
                            </label>
                            <label>Visibility
                                <select value={visibility} onChange={event => { setVisibility(event.target.value); setPage(1); }}>
                                    <option value="">All tests</option>
                                    <option value="visible">Visible</option>
                                    <option value="hidden">Hidden</option>
                                </select>
                            </label>
                        </div>
                    </div>

                    <div className={styles.listHeading}>
                        <p aria-live="polite">{matches.length} {matches.length === 1 ? 'test' : 'tests'}</p>
                        <button type="button" className={styles.textButton} onClick={resetFilters}>Reset filters</button>
                    </div>
                    {message && <p className={styles.success} role="status">{message}</p>}
                    {error && !form && <p className={styles.error} role="alert">{error}</p>}
                    {source === 'bundled' && <p className={styles.readOnly}><LockKeyhole size={15} aria-hidden="true" /> Built-in papers are included with the course and are read-only here.</p>}

                    {matches.length > 0 ? (
                        <ul className={styles.list}>
                            {matches.slice(start, start + PAGE_SIZE).map(entry => {
                                const { test } = entry;
                                const bundled = entry.source === 'bundled';
                                const subjectName = OLE_LEVEL_SUBJECTS.find(item => item.id === entry.subject)?.label || test.category;
                                return (
                                    <li key={test.id} className={styles.row} data-selected={formId === test.id}>
                                        <span className={styles.testIcon} data-bundled={bundled}>
                                            {bundled ? <Layers3 size={18} aria-hidden="true" /> : <FileText size={18} aria-hidden="true" />}
                                        </span>
                                        <div className={styles.testName}>
                                            <h3>{test.title}</h3>
                                            <p>{LEARNING_COURSE_LABELS[entry.course]}{entry.course === 'olevel' && subjectName ? ' · ' + subjectName : ''}</p>
                                            <div className={styles.testMeta}>
                                                <span><BookOpen size={13} aria-hidden="true" /> {dashboardQuestionCount(test)} questions</span>
                                                {test.duration_minutes !== undefined && <span><Clock3 size={13} aria-hidden="true" /> {test.duration_minutes} min</span>}
                                                <span><Zap size={13} aria-hidden="true" /> {test.xp_reward ?? test.total_points ?? 0} points</span>
                                            </div>
                                        </div>
                                        <div className={styles.rowActions}>
                                            <div className={styles.badges}>
                                                <span>{TEST_TYPES[entry.kind]}</span>
                                                <span data-visible={Boolean(test.is_active)}>{test.is_active ? 'Visible' : 'Hidden'}</span>
                                                {bundled && <span className={styles.bundledBadge}><LockKeyhole size={11} aria-hidden="true" /> Built-in</span>}
                                            </div>
                                            {!bundled && <div className={styles.actions}>
                                                <button type="button" className={styles.secondary} disabled={saving} onClick={() => openEditor(test)} aria-label={`Edit ${test.title}`}>
                                                    <Pencil size={14} aria-hidden="true" /> Edit
                                                </button>
                                                {onQuestions && <button type="button" className={styles.iconAction} disabled={saving} onClick={() => onQuestions(test.id)} aria-label={`Manage questions for ${test.title}`} title="Manage questions"><BookOpen size={16} aria-hidden="true" /></button>}
                                                <button type="button" className={styles.iconAction} disabled={Boolean(previewId) || saving} onClick={() => { void preview(test); }} aria-label={`Preview ${test.title}`} title="Preview test">
                                                    {previewId === test.id ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
                                                </button>
                                            </div>}
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    ) : <p className={styles.empty}>{admin.syncing ? 'Loading tests…' : 'No tests match these filters.'}</p>}

                    {pageCount > 1 && <nav className={styles.pagination} aria-label="Test pages">
                        <span>Page {currentPage} of {pageCount}</span>
                        <div className={styles.actions}>
                            <button type="button" className={styles.iconAction} disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)} aria-label="Previous page"><ChevronLeft size={17} aria-hidden="true" /></button>
                            <button type="button" className={styles.iconAction} disabled={currentPage === pageCount} onClick={() => setPage(currentPage + 1)} aria-label="Next page"><ChevronRight size={17} aria-hidden="true" /></button>
                        </div>
                    </nav>}
                </div>

                {form && <form className={styles.editor} onSubmit={save}>
                    <h3 ref={formTitle} tabIndex={-1}>{form.id ? 'Edit test' : 'Create test'}</h3>
                    <p>Set where the test appears and how students take it.</p>
                    {error && <p className={styles.error} role="alert">{error}</p>}
                    <fieldset disabled={saving}>
                        <label>Test title
                            <input value={form.title} onChange={event => patchForm({ title: event.target.value })} placeholder="e.g. IT Tools Chapter 4" required />
                        </label>
                        <div className={styles.fields}>
                            <label>Category
                                <select value={form.category} onChange={event => patchForm({ category: event.target.value })}>
                                    <option value="">Uncategorized</option>
                                    {[...categoryOptions].map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                                </select>
                            </label>
                            <label>Mode
                                <select value={form.mode} onChange={event => patchForm({ mode: event.target.value })}>
                                    {!['PRACTICE', 'LIVE'].includes(form.mode) && <option value={form.mode}>{form.mode}</option>}
                                    <option value="PRACTICE">Practice</option>
                                    <option value="LIVE">Live</option>
                                </select>
                            </label>
                        </div>
                        <label>Required level
                            <select value={form.level_id} onChange={event => patchForm({ level_id: event.target.value })}>
                                <option value="">None</option>
                                {form.level_id && !admin.levels.some(level => level.id === form.level_id) && <option value={form.level_id}>Unavailable level</option>}
                                {admin.levels.map(level => <option key={level.id} value={level.id}>Level {level.level_no} · {level.title}</option>)}
                            </select>
                        </label>
                        <div className={styles.numberFields}>
                            <label>Minutes
                                <input type="number" min={1} required value={form.duration_minutes} onChange={event => patchForm({ duration_minutes: Number(event.target.value) })} />
                            </label>
                            <label>Questions
                                <input type="number" min={0} required value={form.total_marks} onChange={event => patchForm({ total_marks: Number(event.target.value) })} />
                            </label>
                            <label>Points
                                <input type="number" min={0} required value={form.xp_reward} onChange={event => patchForm({ xp_reward: Number(event.target.value) })} />
                            </label>
                        </div>
                        {form.total_marks > 0 && <p className={styles.hint}>Points per correct answer = total points ÷ total questions.</p>}
                        {form.mode === 'LIVE' && <div className={styles.schedule}>
                            <label>Live start
                                <input type="datetime-local" value={form.live_start} onChange={event => patchForm({ live_start: event.target.value })} />
                            </label>
                            <label>Live end
                                <input type="datetime-local" value={form.live_end} onChange={event => patchForm({ live_end: event.target.value })} />
                            </label>
                        </div>}
                        <label className={styles.visibility}>
                            <input type="checkbox" checked={form.is_active} onChange={event => patchForm({ is_active: event.target.checked })} />
                            Show on student dashboard
                        </label>
                        <div className={styles.formActions}>
                            {form.id && <button type="button" className={styles.danger} onClick={() => { if (form.id) void remove({ id: form.id, title: form.title }); }}>
                                <Trash2 size={15} aria-hidden="true" /> Delete
                            </button>}
                            <button type="button" className={styles.secondary} onClick={() => { setForm(null); setError(''); }}>Cancel</button>
                            <button type="submit" className={styles.primary}>{saving ? 'Saving…' : form.id ? 'Save changes' : 'Create test'}</button>
                        </div>
                    </fieldset>
                </form>}
            </div>
        </section>
    );
}
