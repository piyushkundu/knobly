import { notFound } from 'next/navigation';
import { cache } from 'react';
import { getUnlockedCssTasks } from './css-task-access';
import { getAdminDb } from './firebase-admin';
import { TASKS } from './html-task-list';
import { chapters } from './javascript-course';
import { pageMetadata } from './seo';
import type { WebCourseId } from './style-course-types';
import { getStyleCourse } from './style-courses';

// The original lessons share some generic summaries. Give each one its own search snippet.
const snippets: Record<string, string> = {
    'what-is-css': 'Learn how CSS changes colours, type, spacing and layout on an HTML page. Edit a style rule and compare the result in the preview.',
    'evolution-of-css': 'See how CSS developed from early stylesheets to individual modules for modern typography, layout and responsive design.',
    'characteristics-of-css': 'Explore how cascading rules, inheritance and reusable stylesheets help keep the design consistent across a website.',
    'three-ways-to-insert-css': 'Compare inline styles, internal style blocks and external stylesheets. Apply the same rule to an HTML page using all three methods.',
    'priorities-of-css': 'Work out which style wins when two CSS rules target the same element. Compare specificity, source order and important declarations.',
    'css-syntax': 'Read and write a CSS rule with a selector, property and value. Try declarations in a live example and check the result.',
    'css-selectors': 'Target HTML elements by tag, class or ID. Compare CSS selectors and see which elements change in a live example.',
    'border-properties': 'Experiment with CSS border width, style, colour and rounded corners. Apply borders to individual sides of an element.',
    'display-property': 'Compare block, inline, inline-block and hidden elements. See how the CSS display property changes spacing and line breaks.',
    'display-flex': 'Arrange items in a row or column with CSS Flexbox. Try justify-content and align-items to compare alignment on both axes.',
    'css-box-model-comprehensive-guide': 'Explore the CSS box model with a visual example. Change content size, padding, border and margin to see how much space an element takes.',
    'box-shadow': 'Add a CSS shadow to a box. Adjust the offset, blur, spread and colour, then try an inset shadow.',
    'box-sizing': 'Compare content-box and border-box. Change padding and borders in the interactive CSS example to see what happens to the width.',
    'box-decoration-break': 'See how slice and clone affect backgrounds, padding and borders when a styled phrase wraps onto another line.',
    'list-styles': 'Customise bullets, numbering and marker placement with CSS list-style properties. Try different designs for ordered and unordered lists.',
    'text-properties': 'Change text alignment, case, spacing and decoration with CSS. Compare the effect of each property on a paragraph.',
    'font-properties': 'Choose a CSS font family, size, weight and style. Compare how typography changes the appearance of headings and body text.',
    'background-properties': 'Style an element with a background colour or image. Experiment with CSS background size, repeat and position.',
    'css-position-properties': 'Compare static, relative, absolute, fixed and sticky positioning in CSS and see which box each element is positioned against.',
    'css-table-properties': 'Style an HTML table with CSS. Compare collapsed borders and cell spacing, then adjust alignment and padding for readability.',
    'grid-layout': 'Build a two-dimensional CSS Grid with rows, columns and gaps. Edit the grid template and see how items move.',
    'responsive-design': 'Use media queries and flexible widths to adapt a web page for mobile and desktop screens. Try the responsive CSS examples.',
    'what-is-a-web-framework': 'Understand what a web framework provides and how a CSS framework helps you build pages with reusable classes.',
    'discover-w3-css-your-design-superpower': 'Explore the W3.CSS framework and its ready-made styles for colours, containers and responsive layouts.',
    'how-to-use-w3-css': 'Link the W3.CSS stylesheet to an HTML page and add your first utility classes. Check the output in the editor.',
    'w3-css-classes-colors-and-hover-effects': 'Apply background and text colours with W3.CSS. Add hover classes to show a different colour when the pointer moves over an element.',
    'w3-css-border-classes': 'Use W3.CSS classes for borders on one or all sides. Compare border colours and add a thicker accent to a panel.',
    'w3-css-font-size-classes': 'Try W3.CSS size classes from w3-small to w3-jumbo and compare the results on headings and paragraphs.',
    'w3-css-text-classes': 'Align, centre and style text with W3.CSS utility classes. See how each class changes a paragraph on the page.',
    'w3-css-table-classes': 'Build a table using W3.CSS. Compare striped rows, borders and hover styles for displaying tabular data.',
    'w3-css-container': 'Group content with w3-container and compare the horizontal padding on headers, footers and page sections.',
    'w3-css-panel': 'Create a notice or message using w3-panel. Compare the spacing of W3.CSS panels with ordinary containers.',
    'w3-css-rounded-panel': 'Combine W3.CSS panel and rounding classes. Compare corner sizes and choose a style for a notice box.',
    'w3-css-button': 'Style links and buttons with w3-button, then experiment with colour, size, rounded corners and hover states.',
    'w3-css-display-container': 'Create a positioned parent with w3-display-container and layer a caption on top of an image.',
    'collapsible-panel': 'Show and hide a W3.CSS panel with a button and JavaScript. Follow the changes to the panel classes as you click.',
    'w3-css-display-positions': 'Position a label in the centre, at the edges or in a corner of a W3.CSS display container. Compare placement classes.',
    'w3-css-lists': 'Use w3-ul to style list items, add separators and practise building a clear list with W3.CSS.',
    'w3-css-image-classes': 'Apply rounded corners, circular crops and responsive sizing to images with W3.CSS classes.',
    'responsive-grid': 'Create responsive rows and columns using W3.CSS. Try w3-row-padding and w3-third to arrange content on different screen sizes.',
    'cards-and-animations': 'Combine W3.CSS card shadows with fade and motion classes. Try a card layout and compare animation effects.',
};

const names = { css: 'CSS', w3css: 'W3.CSS', javascript: 'JavaScript', html: 'HTML' };
export const courseBase = (id: WebCourseId | 'html') => id === 'html' ? '/html' : '/web-design/' + id;

export function lessons(id: WebCourseId) {
    return id === 'javascript' ? chapters : getStyleCourse(id).lessons;
}

export function lessonDetails(id: WebCourseId, slug: string) {
    const lesson = lessons(id).find(item => item.id === slug);
    if (!lesson) notFound();
    const name = names[id];
    const topic = lesson.title.replace(/^\d+\.\s*/, '').replace(/\s*\p{Extended_Pictographic}\uFE0F?$/u, '').trim();
    const title = topic.toLowerCase().includes(name.toLowerCase()) ? topic : topic + ' | ' + name;
    const summary = ('note' in lesson ? title + ' — ' + lesson.note : snippets[lesson.id] || lesson.summary).replace(/\s+/g, ' ').trim();
    const description = summary.length <= 175 ? summary : summary.slice(0, 172).replace(/\s+\S*$/, '') + '…';
    const path = courseBase(id) + '/learn/' + lesson.id;
    return { name, topic, title, description, path };
}

// Never infer public access from a visitor's cookies or a saved browser session.
type TaskCourse = 'html' | 'css' | 'w3css';
export const publicTaskIds = cache(async (id: TaskCourse): Promise<string[]> => {
    if (id === 'w3css') return getStyleCourse(id).tasks.map(task => task.id);
    try {
        if (id === 'css') return await getUnlockedCssTasks();
        const doc = await getAdminDb().collection('app_settings').doc('html_tasks').get();
        const unlocked = doc.data()?.unlockedTasks;
        const valid = new Set(Array.isArray(unlocked) ? unlocked.map(String) : []);
        return Object.keys(TASKS).filter(key => valid.has(key));
    } catch {
        // A missing database connection must not advertise locked assignments.
        return [];
    }
});

export async function taskMetadata(course: TaskCourse, id: string, compiler = false) {
    const task = course === 'html'
        ? Object.hasOwn(TASKS, id) ? TASKS[id] : null
        : getStyleCourse(course).tasks.find(item => item.id === id);
    if (!task) notFound();
    const name = names[course];
    const title = `${task.title} | ${name} ${compiler ? 'Editor' : 'Practice'}`;
    const description = compiler
        ? `Work on “${task.title}” in the ${name} editor and compare your output with the target.`
        : 'subtitle' in task ? task.subtitle
        : `Practise HTML with “${task.title}”. Study the reference page and recreate its structure in the online editor.`;
    const path = !compiler && (await publicTaskIds(course)).includes(id)
        ? courseBase(course) + '/tasks/' + id : null;
    return pageMetadata(path, title, description);
}
