import type { StyleTask } from '@/lib/style-course-types';
const html=`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>My Study Planner</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <main class="planner">
    <header class="planner-header">
      <p class="eyebrow">LEARN SMALL. GROW DAILY.</p>
      <h1>My Study Planner</h1>
      <p>A little structure makes learning easier.</p>
      <nav aria-label="Planner sections"><ul class="planner-nav"><li><a href="#topics">Topics</a></li><li><a href="#steps">Study order</a></li><li><a href="#habits">Good habits</a></li></ul></nav>
    </header>
    <div class="planner-columns">
      <section class="planner-card topics" id="topics">
        <span class="card-label">01 / SQUARE MARKERS</span><h2>Topics to revise</h2>
        <ul class="topic-list"><li>HTML structure</li><li>CSS lists<ul class="subtopics"><li>Types of markers</li><li>Inside vs outside</li></ul></li><li>Web design basics</li></ul>
        <p class="list-note">Square outside. Circle inside the nested list.</p>
      </section>
      <section class="planner-card steps" id="steps">
        <span class="card-label">02 / ROMAN NUMBERS</span><h2>Today's study order</h2>
        <ol class="study-order"><li>Read the lesson carefully.</li><li>Build the target in your HTML and CSS editor.</li><li>Compare, improve and submit your work.</li></ol>
        <p class="list-note">Order matters: I, II, III.</p>
      </section>
      <section class="planner-card habits" id="habits">
        <span class="card-label">03 / INSIDE MARKERS</span><h2>Good learning habits</h2>
        <ul class="habit-list"><li>Practise a little every day.</li><li>Write down mistakes so you can revise them later.</li><li>Take a short break and come back with fresh eyes.</li></ul>
        <p class="list-note">Inside markers share the text line.</p>
      </section>
    </div>
    <footer class="planner-footer">3 marker styles · 2 marker positions · 1 study plan</footer>
  </main>
</body>
</html>`;
const css=`* { box-sizing: border-box; }
body { margin: 0; padding: 28px 16px; font-family: Arial, sans-serif; background: #f2f6fc; color: #263650; }
.planner { max-width: 980px; margin: 0 auto; border: 1px solid #dae3f1; border-radius: 22px; overflow: hidden; background: white; }
.planner-header { padding: 30px; background: #193659; color: #fff; }
.eyebrow { margin: 0 0 12px; color: #a8c9f1; font-size: 10px; font-weight: bold; letter-spacing: 2px; }
h1 { margin: 0 0 12px; font-size: 32px; }
.planner-header > p:not(.eyebrow) { margin: 0; color: #d1e1f4; font-size: 14px; line-height: 1.6; }
.planner-nav { list-style: none; margin: 24px 0 0; padding: 0; }
.planner-nav li { display: inline-block; margin: 4px 6px 0 0; }
.planner-nav a { display: inline-block; padding: 9px 13px; background: #2c4b72; border-radius: 8px; color: #fff; text-decoration: none; font-size: 12px; }
.planner-columns { display: flex; flex-wrap: wrap; gap: 16px; padding: 24px; }
.planner-card { flex: 1 1 230px; min-width: 0; padding: 22px; border: 1px solid #d4e1f3; border-radius: 14px; }
.topics { background: #eff6ff; }
.steps { background: #f7f1ff; border-color: #e2d7f3; }
.habits { background: #edf9f3; border-color: #d1e9dd; }
.card-label { font-size: 9px; font-weight: bold; letter-spacing: 1px; color: #597197; }
h2 { margin: 13px 0 20px; font-size: 20px; line-height: 1.4; }
.topic-list { list-style-type: square; list-style-position: outside; margin: 0; padding-left: 22px; }
.topic-list > li { margin-bottom: 13px; padding-left: 3px; font-size: 14px; line-height: 1.6; }
.subtopics { list-style-type: circle; margin: 8px 0 0; padding-left: 20px; color: #566d8c; font-size: 12px; }
.subtopics li { margin-bottom: 6px; }
.study-order { list-style-type: upper-roman; list-style-position: outside; margin: 0; padding-left: 28px; }
.study-order li { padding-left: 4px; margin-bottom: 15px; font-size: 14px; line-height: 1.7; }
.habit-list { list-style-type: circle; list-style-position: inside; margin: 0; padding-left: 0; }
.habit-list li { margin-bottom: 12px; padding: 10px; border-radius: 8px; background: #ffffffb3; font-size: 13px; line-height: 1.7; }
.list-note { margin: 22px 0 0; padding-top: 14px; border-top: 1px solid #d7e0ed; font-size: 11px; color: #63758e; line-height: 1.7; }
.planner-footer { padding: 18px 20px; border-top: 1px solid #e1e8f2; text-align: center; font-size: 11px; line-height: 1.7; color: #65748b; background: #fbfcfe; }
@media (max-width: 520px) { body { padding: 16px 10px; } .planner-header { padding: 24px; } h1 { font-size: 27px; } .planner-columns { padding: 16px; } }
`;
export const listStylesTask:StyleTask={
  id:'list-style-planner',title:'List Styles — Study Planner',
  subtitle:'Recreate a study planner with square bullets, Roman numbers, a nested list and inside markers.',
  inlineAfter:'list-styles',lesson:'list-styles',
  inlineDescription:'Ab target dekh kar banayein: ul, ol aur nested list ko CSS se style karein; inside aur outside markers ka fark dikhayein.',
  source:'Knobly original exercise',target:'/style-course/list-style-planner.html',
  skills:['list-style-type','list-style-position','list-style','padding','margin','background-color','border-radius'],
  steps:[
    'Build the complete HTML page shown in the target: a navy heading, section links, three list cards and a footer. / Target dekh kar page ka poora structure banayein.',
    'Use a real ul for the navigation. Remove its markers with list-style: none, and place its li elements next to each other. / Navigation mein bullets na dikhein.',
    'Topics to revise: use a ul with square, outside markers. Add a nested ul inside the CSS lists li, and give the nested list circle markers. / Nested ul ko li ke andar rakhein.',
    'Study order: use an ol and list-style-type: upper-roman so the browser shows I, II and III. Do not type the numbers yourself. / Roman numbering CSS se aaye.',
    'Good habits: use circle markers with list-style-position: inside. Keep one long item so you can observe how its next line wraps. / Inside aur outside ka text flow compare karein.',
    'Match the blue, purple and green cards. Use padding for inner space and margin between list items; keep outside markers visible. / Markers ko card ke bahar cut na hone dein.',
    'Check the target in Compare, resize your preview and then Submit for code feedback. / Chhoti screen par cards neeche aayein aur poora page horizontally scroll na kare.',
  ],
  note:'Start in index.html and write your styles in style.css. Use native ul, ol and li elements: do not fake bullets with text characters or replace lists with paragraphs. The compiler links the CSS file to the preview.',
  starter:{html:'',css:''},solution:{html,css},
};
