import { TaskTargetProvider } from '@/components/html/TaskTargetFrame';
import { readTaskTarget } from '@/lib/task-target';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { BookOpen, Code2, Target } from 'lucide-react';
import { courseSummary, getStyleCourse } from '@/lib/style-courses';
import { lessonDraft } from '@/lib/style-course-demo';
import { getUnlockedCssTasks } from '@/lib/css-task-access';
import type { StyleCourseId, StyleTask } from '@/lib/style-course-types';
import CourseShell from './CourseShell';
import CourseHub from './CourseHub';
import CourseReader from './CourseReader';
import LockedNotes from './LockedNotes';
import CourseQuiz from './CourseQuiz';
import StylePlayground from './StylePlayground';
import CssTaskManager from './CssTaskManager';
import StyleTaskView from './StyleTaskView';

async function cssTaskIsLocked(taskId: string) {
    try { return !(await getUnlockedCssTasks()).includes(taskId); } catch { return true; }
}
function LockedCssTask({ task }: { task: StyleTask }) {
    const { id, title, subtitle, skills } = task;
    return <CourseShell course="css"><main className="sc-main"><CssTaskManager tasks={courseSummary('css').tasks} lockedTask={{ id, title, subtitle, skills }}/></main></CourseShell>;
}

export function StyleHome({ id }: { id: StyleCourseId }) {
    return <CourseShell course={id}><CourseHub course={courseSummary(id)} /></CourseShell>;
}
export function StyleLessonPage({ id, slug }: { id: StyleCourseId; slug: string }) {
    const course = getStyleCourse(id), lesson = course.lessons.find(item => item.id === slug);
    if (!lesson) notFound();
    return <CourseShell course={id}><CourseReader key={id} course={courseSummary(id)} initialId={slug} chapters={course.lessons.map(item=>({lesson:item,demo:lessonDraft(id,item)}))}/></CourseShell>;
}
export function StyleTasksPage({ id }: { id: StyleCourseId }) {
    const course = getStyleCourse(id), base = `/web-design/${id}`;
    return <CourseShell course={id}><main className="sc-main"><section className="sc-hero sc-small-hero"><div className="sc-kicker">LEARN BY BUILDING</div><h1>{course.name} practice tasks</h1><p>Study the target, follow the checklist and recreate each design. Practice mode offers editing help; Exam mode lets you work independently.</p><Link className="sc-secondary" href={base}><BookOpen size={16} />Back to lessons</Link></section>
        {id === 'css' ? <CssTaskManager tasks={courseSummary(id).tasks}/> : <div className="sc-task-grid">{course.tasks.map((task,index) => <article className="sc-card sc-task-card" key={task.id}><span className="sc-number">{index+1}</span><h2>{task.title}</h2><p>{task.subtitle}</p><div className="sc-tags">{task.skills.map(skill=><code key={skill}>{skill}</code>)}</div><ol>{task.steps.map(step=><li key={step}>{step}</li>)}</ol><div className="sc-actions"><Link className="sc-secondary" href={`${base}/tasks/${task.id}`}>View task<Target size={14} /></Link><Link className="sc-primary" href={`${base}/tasks/${task.id}/compiler`}>Start coding<Code2 size={14} /></Link></div></article>)}</div>}
    </main></CourseShell>;
}
export async function StyleTaskPage({ id, taskId }: { id: StyleCourseId; taskId: string }) {
    const course = getStyleCourse(id), task = course.tasks.find(item=>item.id===taskId);
    if (!task) notFound();
    if (id === 'css' && await cssTaskIsLocked(taskId)) return <LockedCssTask task={task}/>;
    const index = course.tasks.indexOf(task);
    const target = await readTaskTarget(task.target);
    return <TaskTargetProvider target={target}>
        <StyleTaskView course={id} task={{id:task.id,title:task.title,subtitle:task.subtitle,target:task.target,steps:task.steps,skills:task.skills,lesson:task.lesson}} previous={course.tasks[index-1]?.id} next={course.tasks[index+1]?.id}/>
    </TaskTargetProvider>;
}
export function StyleNotesPage({ id }: { id: StyleCourseId }) {
    const course = getStyleCourse(id);
    return <CourseShell course={id}><main className="sc-main"><div className="sc-kicker">{course.name} STUDY MATERIAL</div><LockedNotes full notesUrl={courseSummary(id).notesUrl}/><div className="sc-actions"><Link className="sc-primary" href={`/web-design/${id}/learn/${course.lessons[0].id}`}><BookOpen size={16}/>Continue with illustrated lessons</Link><Link className="sc-secondary" href={`/web-design/${id}`}>Course overview</Link></div></main></CourseShell>;
}
export function StyleQuizPage({ id }: { id: StyleCourseId }) {
    const course = getStyleCourse(id);
    return <CourseShell course={id}><CourseQuiz course={id} questions={course.quiz} /></CourseShell>;
}
export async function StyleCompilerPage({ id, taskId, lessonId }: { id: StyleCourseId; taskId?: string; lessonId?: string }) {
    const course = getStyleCourse(id), task = taskId ? course.tasks.find(item=>item.id===taskId) : undefined;
    const lesson = lessonId ? course.lessons.find(item=>item.id===lessonId) : undefined;
    if ((taskId && !task) || (lessonId && !lesson)) notFound();
    if (id === 'css' && task && await cssTaskIsLocked(task.id)) return <LockedCssTask task={task}/>;
    const first = course.lessons[0];
    const target = task ? await readTaskTarget(task.target) : null;
    return <TaskTargetProvider target={target}>
        <StylePlayground key={`${id}:${taskId || lessonId || 'playground'}`} course={id} title={task?.title || lesson?.title || `${course.name} playground`} draftId={taskId || lessonId || 'playground'} initial={task ? {html:'',css:''} : lessonDraft(id, lesson || first)} task={task ? {id:task.id,title:task.title,subtitle:task.subtitle,target:task.target,steps:task.steps,skills:task.skills} : undefined} backHref={task ? `/web-design/${id}/tasks/${task.id}` : lesson ? `/web-design/${id}/learn/${lesson.id}` : `/web-design/${id}`} />
    </TaskTargetProvider>;
}
