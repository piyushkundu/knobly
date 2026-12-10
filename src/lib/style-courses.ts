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
    title: 'Colors & Borders — School Notice Board',
    subtitle: 'Ek school notice board banayein jisme teal header, do rang ke notices aur ek footer ho.',
    source: 'Knobly original exercise',
    lesson: noticeLesson,
    inlineAfter: noticeLesson,
    inlineDescription: 'Ek chhota school notice board banayein. Ek notice par chaaron taraf border lagayein aur doosre par sirf mota left border.',
    target: '/style-course/color-border-notice.html',
    skills: ['w3-teal', 'w3-pale-blue', 'w3-border', 'w3-border-blue', 'w3-pale-yellow', 'w3-leftbar', 'w3-border-orange', 'w3-light-grey'],
    steps: [
        'School Notice Board naam ka header banayein aur w3-teal se uska rang set karein.',
        'Library Day notice ko w3-pale-blue dein. Chaaron taraf neela border lagane ke liye w3-border aur w3-border-blue use karein.',
        'Sports Practice notice ko w3-pale-yellow dein. Sirf baayi taraf mota narangi border lagane ke liye w3-leftbar aur w3-border-orange use karein.',
        'Neeche School Office ka footer banayein aur w3-light-grey use karein. Compare mein apna page target ke saath dekhein.',
    ],
    note: 'Compiler mein W3.CSS pehle se loaded hai. Spacing ke liye w3-container, w3-panel aur w3-padding use kar sakte hain.',
    starter: { html: '', css: '' },
    solution: {
        html: `<div class="w3-content w3-padding">
    <header class="w3-container w3-teal">
        <h1>School Notice Board</h1>
        <p>Updates for Class 8</p>
    </header>
    <main>
        <section class="w3-panel w3-pale-blue w3-border w3-border-blue">
            <h2>Library Day</h2>
            <p>Bring one book to exchange on Wednesday.</p>
        </section>
        <section class="w3-panel w3-pale-yellow w3-leftbar w3-border-orange">
            <h2>Sports Practice</h2>
            <p>Meet on the playground after school on Friday.</p>
        </section>
    </main>
    <footer class="w3-container w3-light-grey">
        <p>Questions? Visit the School Office.</p>
    </footer>
</div>`,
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
        id, name: course.name, description: course.description, notesUrl: id === 'css' ? course.notesUrl : '',
        lessons: course.lessons.map(({ id, title, group }) => ({ id, title, group })),
        tasks: course.tasks.map(({ id, title, subtitle, skills, inlineAfter, inlineDescription }) => ({ id, title, subtitle, skills, inlineAfter, inlineDescription })),
        quizCount: course.quiz.length,
        exampleCount: course.lessons.reduce((total, lesson) => total + lesson.examples.length + 1, 0),
    };
}
