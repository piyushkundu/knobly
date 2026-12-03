import { ArrowRight, BookOpen, ClipboardList, Database, Flame, GraduationCap, Monitor, Trophy, Users } from 'lucide-react';
import { BUNDLED_EXAMS, getBundledExam } from '@/lib/bundled-exams';
import { learningCourse, OLE_LEVEL_SUBJECTS, type LearningCourse } from '@/lib/learning-courses';
import styles from './admin-workspace.module.css';

interface Props {
    tests: { id: string; category?: string; is_active?: boolean }[];
    stats: { users: number; questions: number };
    loading: boolean;
    openTests: (course?: LearningCourse) => void;
    openQuestions: () => void;
    openStudents: () => void;
    openActivity: (view: 'ranks' | 'daily', course?: LearningCourse) => void;
}

export default function AdminOverview({ tests, stats, loading, openTests, openQuestions, openStudents, openActivity }: Props) {
    const catalog = [...tests.filter(test => !getBundledExam(test.id)), ...BUNDLED_EXAMS];
    const statusText = (value: number) => loading && value === 0 ? '—' : value.toLocaleString('en-IN');

    return (
        <div className={styles.overview}>
            <section className={styles.hero}>
                <div>
                    <h1>Manage your learning workspace</h1>
                    <p>Organize exams, review student results and follow daily practice across CCC and O Level.</p>
                    <div className={styles.heroActions}>
                        <button type="button" onClick={() => openTests()}><ClipboardList size={17} /> Manage tests <ArrowRight size={15} /></button>
                        <button type="button" onClick={() => openActivity('daily')}><Flame size={17} /> Daily 10 activity</button>
                    </div>
                </div>
            </section>

            <section className={styles.metrics} aria-label="Workspace totals">
                <button type="button" onClick={openStudents} className={styles.metric}>
                    <span className={styles.metricIcon}><Users size={19} /></span>
                    <span><strong>{statusText(stats.users)}</strong><span>Student & admin profiles</span></span>
                    <ArrowRight size={14} className={styles.metricArrow} />
                </button>
                <button type="button" onClick={() => openTests()} className={styles.metric} data-tone="indigo">
                    <span className={styles.metricIcon}><ClipboardList size={19} /></span>
                    <span><strong>{statusText(catalog.length)}</strong><span>Tests in catalog</span></span>
                    <ArrowRight size={14} className={styles.metricArrow} />
                </button>
                <button type="button" onClick={openQuestions} className={styles.metric} data-tone="teal">
                    <span className={styles.metricIcon}><Database size={18} /></span>
                    <span><strong>{statusText(stats.questions)}</strong><span>Managed questions</span></span>
                    <ArrowRight size={14} className={styles.metricArrow} />
                </button>
                <button type="button" onClick={() => openTests()} className={styles.metric} data-tone="amber">
                    <span className={styles.metricIcon}><BookOpen size={19} /></span>
                    <span><strong>{BUNDLED_EXAMS.filter(test => test.id.includes('-mock-')).length}</strong><span>Built-in mock exams</span></span>
                    <ArrowRight size={14} className={styles.metricArrow} />
                </button>
            </section>

            <section className={styles.courseSection} aria-labelledby="courses-heading">
                <div className={styles.sectionIntro}>
                    <h2 id="courses-heading">Courses</h2>
                    <p>Open a course to manage tests or check how students are doing.</p>
                </div>
                <div className={styles.courseGrid}>
                    {([
                        { id: 'olevel', title: 'O Level', Icon: GraduationCap, subjects: OLE_LEVEL_SUBJECTS.map(subject => subject.label) },
                        { id: 'ccc', title: 'CCC', Icon: Monitor, subjects: ['Chapter practice', 'Full mock exams'] },
                    ] as const).map(({ id, title, Icon, subjects }) => {
                        const count = catalog.filter(test => learningCourse(test.category) === id).length;
                        return (
                            <article key={id} className={styles.courseCard} data-course={id}>
                                <div className={styles.courseTitle}>
                                    <span className={styles.courseIcon}><Icon size={23} /></span>
                                    <div><h3>{title}</h3><p>{count} {count === 1 ? 'test' : 'tests'} in catalog</p></div>
                                </div>
                                <ul className={styles.subjects} aria-label={title + ' coverage'}>{subjects.map(subject => <li key={subject}>{subject}</li>)}</ul>
                                <div className={styles.courseActions}>
                                    <button type="button" onClick={() => openTests(id)}>Manage tests <ArrowRight size={14} /></button>
                                    <button type="button" onClick={() => openActivity('ranks', id)}><Trophy size={15} /> Rankings</button>
                                    <button type="button" onClick={() => openActivity('daily', id)}><Flame size={15} /> Daily 10</button>
                                </div>
                            </article>
                        );
                    })}
                </div>
            </section>
        </div>
    );
}
