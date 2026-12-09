import generated from '@/data/style-courses.generated.json';
import { flexBorderTask } from '@/data/css-flex-border-task';
import { displayBorderTask } from '@/data/css-display-border-task';
import { listStylesTask } from '@/data/css-list-styles-task';
import { boxSizingLesson } from '@/data/css-box-sizing-lesson';
import type { CourseSummary, StyleCourse, StyleCourseId, StyleTask } from './style-course-types';

const cssLessons = generated.css.lessons.map(lesson => lesson.id === 'box-sizing' ? boxSizingLesson : lesson);
const priorityIndex = cssLessons.findIndex(lesson => lesson.id === 'priorities-of-css');
if (priorityIndex >= 0 && cssLessons.some(lesson => lesson.id === 'css-selectors')) {
    const [priorities] = cssLessons.splice(priorityIndex, 1);
    cssLessons.splice(cssLessons.findIndex(lesson => lesson.id === 'css-selectors') + 1, 0, priorities);
}
const cssTasks = [...generated.css.tasks];
cssTasks.splice(cssTasks.findIndex(task => task.id === 'navigation-layout') + 1, 0, displayBorderTask, flexBorderTask);
cssTasks.splice(cssTasks.findIndex(task => task.id === flexBorderTask.id) + 1, 0, listStylesTask);
const cssCourse = { ...generated.css, lessons: cssLessons, tasks: cssTasks } as StyleCourse;

const noticeLesson = 'w3-css-border-classes';
const noticeTask: StyleTask = {
    id: 'color-border-notice',
    title: 'Colors & Borders — Class Notice',
    subtitle: 'Ek simple class notice ko halka neela background aur neela border dein.',
    source: 'Knobly original exercise',
    lesson: noticeLesson,
    inlineAfter: noticeLesson,
    inlineDescription: 'Colors aur Border Classes saath mein practice karein. Ek chhota notice box banayein aur teen W3.CSS classes lagayein.',
    target: '/style-course/color-border-notice.html',
    skills: ['w3-pale-blue', 'w3-border', 'w3-border-blue'],
    steps: [
        'Ek notice box banayein. Uske andar “Class Notice” heading aur “Bring your notebook tomorrow.” message likhein.',
        'Notice box mein w3-pale-blue add karein taaki background halka neela ho.',
        'Usi box mein w3-border se border lagayein aur w3-border-blue se uska rang neela karein.',
    ],
    note: 'W3.CSS compiler mein pehle se loaded hai. Spacing ke liye w3-panel bhi laga sakte hain.',
    starter: { html: '', css: '' },
    solution: {
        html: `<main class="w3-panel w3-pale-blue w3-border w3-border-blue">
    <h1>Class Notice</h1>
    <p>Bring your notebook tomorrow.</p>
</main>`,
        css: '',
    },
};
const w3cssCourse = { ...generated.w3css, tasks: [noticeTask, ...generated.w3css.tasks] } as StyleCourse;

export function getStyleCourse(id: StyleCourseId): StyleCourse {
    return id === 'css' ? cssCourse : w3cssCourse;
}
export function courseSummary(id: StyleCourseId): CourseSummary {
    const course = getStyleCourse(id);
    return {
        id, name: course.name, description: course.description, notesUrl: '',
        lessons: course.lessons.map(({ id, title, group }) => ({ id, title, group })),
        tasks: course.tasks.map(({ id, title, subtitle, skills, inlineAfter, inlineDescription }) => ({ id, title, subtitle, skills, inlineAfter, inlineDescription })),
        quizCount: course.quiz.length,
        exampleCount: course.lessons.reduce((total, lesson) => total + lesson.examples.length + 1, 0),
    };
}
