import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';
import * as React from 'react';
import * as jsx from 'react/jsx-runtime';
import { renderToStaticMarkup } from 'react-dom/server';
import postcss from 'postcss';
const source=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8');
function load(file,deps={}){const exports={};vm.runInNewContext(ts.transpileModule(source(file),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,{exports,require:name=>{assert.ok(name in deps,name);return deps[name];}});return exports;}
const generated=JSON.parse(source('src/data/style-courses.generated.json'));
const authored=load('src/data/css-flex-border-task.ts'),task=authored.flexBorderTask;
const displayAuthored=load('src/data/css-display-border-task.ts'),displayTask=displayAuthored.displayBorderTask;
const listAuthored=load('src/data/css-list-styles-task.ts'),listTask=listAuthored.listStylesTask;
const sizing=load('src/data/css-box-sizing-lesson.ts');
const courses=load('src/lib/style-courses.ts',{'@/data/style-courses.generated.json':{default:generated},'@/data/css-flex-border-task':authored,'@/data/css-display-border-task':displayAuthored,'@/data/css-list-styles-task':listAuthored,'@/data/css-box-sizing-lesson':sizing});
const demos=load('src/lib/style-course-demo.ts');
const basic={react:React,'react/jsx-runtime':jsx,'next/link':{default:({children,...props})=>React.createElement('a',props,children)},'lucide-react':new Proxy({},{get:()=>()=>null})};

test('authored flex/border task preserves the imported course and exposes only public metadata in the lesson',()=>{
    const course=courses.getStyleCourse('css');
    assert.equal(course.tasks.length,generated.css.tasks.length+3);
    assert.deepEqual([...course.tasks.filter(t=>![task.id,displayTask.id,listTask.id].includes(t.id)).map(t=>t.id)],generated.css.tasks.map(t=>t.id));
    assert.equal(course.tasks.findIndex(t=>t.id===displayTask.id),2);
    assert.equal(course.tasks.findIndex(t=>t.id===task.id),3);
    assert.equal(task.lesson,'display-flex');assert.equal(task.inlineAfter,'display-flex');
    const summary=courses.courseSummary('css').tasks.find(t=>t.id===task.id);
    assert.ok(summary);assert.equal(summary.solution,undefined);assert.equal(summary.starter,undefined);
});
test('W3.CSS notice uses the existing practice flow after Colors and Border Classes',()=>{
    const callout=load('src/components/style-course/LessonTaskCard.tsx',basic);
    const Reader=load('src/components/style-course/CourseReader.tsx',{...basic,'@/lib/style-course-reading':load('src/lib/style-course-reading.ts'),'./LessonTaskCard':callout,'./CourseProgress':{useCourseProgress:()=>({completed:[]})},'./LessonReader':{default:({lesson})=>React.createElement('h2',{},lesson.title)}}).default;
    const course=courses.getStyleCourse('w3css');
    const [noticeTask,...existingTasks]=course.tasks;
    assert.deepEqual(existingTasks,generated.w3css.tasks);
    const summary=courses.courseSummary('w3css');
    const html=renderToStaticMarkup(React.createElement(Reader,{course:summary,initialId:noticeTask.lesson,chapters:course.lessons.map(lesson=>({lesson,demo:demos.lessonDraft('w3css',lesson)}))}));
    const colors=html.indexOf('id="chapter-w3-css-classes-colors-and-hover-effects"');
    const borders=html.indexOf('id="chapter-w3-css-border-classes"');
    const taskCard=html.indexOf('id="lesson-task-color-border-notice"');
    const fonts=html.indexOf('id="chapter-w3-css-font-size-classes"');
    assert.ok(colors>=0&&colors<borders&&borders<taskCard&&taskCard<fonts);
    assert.match(html,/href="\/web-design\/w3css\/tasks\/color-border-notice\/compiler"/);
    const target=source('public'+noticeTask.target).replace(/\r\n/g,'\n');
    assert.ok(target.includes(noticeTask.solution.html.replace(/\n/g,'\n    ')));
    const preview=demos.previewDocument(noticeTask.solution,'w3css');
    assert.match(preview,/href="\/style-course\/w3\.css"/);
    assert.match(target,/href="\/style-course\/w3\.css"/);
    assert.equal(noticeTask.solution.css,'');
});
test('task callout occurs once after Display: Flex and before Box Model in the continuous reader',()=>{
    const callout=load('src/components/style-course/LessonTaskCard.tsx',basic);
    const Reader=load('src/components/style-course/CourseReader.tsx',{...basic,'@/lib/style-course-reading':load('src/lib/style-course-reading.ts'),'./LessonTaskCard':callout,'./CourseProgress':{useCourseProgress:()=>({completed:[]})},'./LessonReader':{default:({lesson})=>React.createElement('h2',{},lesson.title)}}).default;
    const course=courses.getStyleCourse('css');
    const html=renderToStaticMarkup(React.createElement(Reader,{course:courses.courseSummary('css'),initialId:'display-flex',chapters:course.lessons.map(lesson=>({lesson,demo:demos.lessonDraft('css',lesson)}))}));
    const flex=html.indexOf('id="chapter-display-flex"'),exercise=html.indexOf('id="lesson-task-flex-border-cards"'),next=html.indexOf('id="chapter-css-box-model-comprehensive-guide"');
    assert.ok(flex<exercise&&exercise<next);
    assert.equal((html.match(/id="lesson-task-flex-border-cards"/g)||[]).length,1);
    const display=html.indexOf('id="chapter-display-property"'),displayExercise=html.indexOf('id="lesson-task-display-border-lab"');
    assert.ok(display<displayExercise&&displayExercise<flex,'display exercise comes after Display Property and before Flex');
    assert.equal((html.match(/id="lesson-task-display-border-lab"/g)||[]).length,1);
    assert.match(html,/href="\/web-design\/css\/tasks\/display-border-lab\/compiler"/);
    assert.match(html,/href="\/web-design\/css\/tasks\/flex-border-cards\/compiler"/);
    assert.ok(!html.includes('CSS Study Corner'),'The inline summary does not expose the locked target or solution');
    const lists=html.indexOf('id="chapter-list-styles"'),listExercise=html.indexOf('id="lesson-task-list-style-planner"'),textChapter=html.indexOf('id="chapter-text-properties"');
    assert.ok(lists<listExercise&&listExercise<textChapter,'list exercise follows List Styles immediately');
    assert.equal((html.match(/id="lesson-task-list-style-planner"/g)||[]).length,1);
    assert.match(html,/href="\/web-design\/css\/tasks\/list-style-planner\/compiler"/);
    assert.ok(!html.includes('My Study Planner'),'The new inline card does not expose the locked target');
});

test('list target uses native nested lists, genuine markers and the exact compiler reference',()=>{
    assert.equal(source('public'+listTask.target).replace(/\r\n/g,'\n').trimEnd(),demos.previewDocument(listTask.solution,'css'));
    assert.equal(listTask.starter.html,'');assert.equal(listTask.starter.css,'');
    const summary=courses.courseSummary('css').tasks.find(t=>t.id===listTask.id);
    assert.equal(summary.solution,undefined);assert.equal(summary.starter,undefined);
    assert.match(listTask.solution.html,/<li>CSS lists<ul class="subtopics">/);
    assert.match(listTask.solution.html,/<ol class="study-order">/);
    const rules=new Map();postcss.parse(listTask.solution.css).walkRules(rule=>rules.set(rule.selector,Object.fromEntries(rule.nodes.filter(n=>n.type==='decl').map(n=>[n.prop,n.value]))));
    assert.equal(rules.get('.topic-list')['list-style-type'],'square');
    assert.equal(rules.get('.topic-list')['list-style-position'],'outside');
    assert.equal(rules.get('.study-order')['list-style-type'],'upper-roman');
    assert.equal(rules.get('.subtopics')['list-style-type'],'circle');
    assert.equal(rules.get('.habit-list')['list-style-position'],'inside');
    assert.equal(rules.get('.planner-nav')['list-style'],'none');
    assert.doesNotMatch(source('public'+listTask.target),/<script|https?:\/\//);
});

test('box sizing authored lesson and compiler explain both modes, fixed height and outside margins',()=>{
    const lesson=courses.getStyleCourse('css').lessons.find(l=>l.id==='box-sizing');
    assert.equal(lesson,sizing.boxSizingLesson);
    const content=JSON.stringify(lesson.nodes);
    for(const value of ['360px','240px','392px','332px','160px','40px','254px','224px','content-box','border-box','height: auto'])assert.ok(content.includes(value),value);
    assert.equal(demos.lessonDraft('css',lesson),lesson.demo);
    assert.match(lesson.demo.css,/box-sizing: content-box/);assert.match(lesson.demo.css,/box-sizing: border-box/);
});

test('display task is a real learning website using block, inline navigation and inline-block cards without Flexbox',()=>{
    assert.equal(displayTask.lesson,'display-property');assert.equal(displayTask.inlineAfter,'display-property');
    const summary=courses.courseSummary('css').tasks.find(t=>t.id===displayTask.id);
    assert.equal(summary.solution,undefined);assert.equal(summary.starter,undefined);
    assert.equal(source('public'+displayTask.target).replace(/\r\n/g,'\n').trimEnd(),demos.previewDocument(displayTask.solution,'css'));
    const rules=new Map();postcss.parse(displayTask.solution.css).walkRules(rule=>rules.set(rule.selector,Object.fromEntries(rule.nodes.filter(n=>n.type==='decl').map(n=>[n.prop,n.value]))));
    assert.equal(rules.get('.site-heading').display,'block');
    assert.equal(rules.get('.site-nav a').display,'inline');
    assert.equal(rules.get('.course-card').display,'inline-block');
    assert.equal(rules.get('.course-card').width,'220px');
    assert.equal(rules.get('.course-card').height,'260px');
    assert.equal(rules.get('.html-card').border,'3px solid #5486d9');
    assert.equal(rules.get('.css-card').border,'3px dashed #419777');
    assert.equal(rules.get('.js-card').border,'5px double #d98a3d');
    assert.doesNotMatch(displayTask.solution.css,/display:\s*(flex|grid)/);
    assert.equal((displayTask.solution.html.match(/class="course-card /g)||[]).length,3);
    assert.equal(displayTask.starter.html,'');
    assert.doesNotMatch(displayTask.starter.css,/display:\s*(block|inline)/);
    assert.doesNotMatch(source('public'+displayTask.target),/<script|https?:\/\//);
});
test('reference and compiler solution stay identical, with three genuine border styles and a wrapping flex layout',()=>{
    const reference=source('public'+task.target).replace(/\r\n/g,'\n').trimEnd();
    assert.equal(reference,demos.previewDocument(task.solution,'css'));
    const css=postcss.parse(task.solution.css),rules=new Map();css.walkRules(rule=>rules.set(rule.selector,Object.fromEntries(rule.nodes.filter(n=>n.type==='decl').map(n=>[n.prop,n.value]))));
    assert.equal(rules.get('.study-cards').display,'flex');assert.equal(rules.get('.study-cards')['flex-wrap'],'wrap');assert.equal(rules.get('.study-cards').gap,'16px');
    assert.equal(rules.get('.html-card').border,'3px solid #e78a41');assert.equal(rules.get('.css-card').border,'3px dashed #5486d9');assert.equal(rules.get('.js-card').border,'5px double #9a76c7');
    assert.equal(rules.get('.subject-card a')['margin-top'],'auto');
    assert.equal((task.starter.html.match(/class="subject-card /g)||[]).length,3);
    assert.ok(!task.starter.css.includes('display: flex'));assert.ok(!/<script|https?:\/\//.test(reference));
});
