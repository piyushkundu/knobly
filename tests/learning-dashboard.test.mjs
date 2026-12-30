import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';
import * as jsx from 'react/jsx-runtime';

const flush = () => new Promise(resolve => setImmediate(resolve));
function harness() {
    const cells=[], pending=[], timers=new Map();let cursor=0,serial=0;
    const slot=initial=>{const i=cursor++;if(!(i in cells))cells[i]=initial();return i;};
    const React={
        useState(initial){const i=slot(()=>typeof initial==='function'?initial():initial);return[cells[i],value=>{cells[i]=typeof value==='function'?value(cells[i]):value;}];},
        useRef(initial){return cells[slot(()=>({current:initial}))];},
        useEffect(fn,deps){const i=slot(()=>({})),old=cells[i];if(!old.deps||deps.some((v,n)=>v!==old.deps[n])){pending.push(()=>{old.cleanup?.();old.cleanup=fn();old.deps=deps;});}},
        useCallback(fn){slot(()=>null);return fn;},
    };
    return {React,timers, render(Component){cursor=0;const tree=Component();pending.splice(0).forEach(fn=>fn());return tree;},
        setTimeout(fn){const id=++serial;timers.set(id,fn);return id;},clearTimeout(id){timers.delete(id);},
        tick(){const callbacks=[...timers.values()];timers.clear();callbacks.forEach(fn=>fn());}};
}
function load(file,deps,globals={}) {
    const exports={};
    vm.runInNewContext(ts.transpileModule(readFileSync(new URL('../'+file,import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,
        {exports,console,Date,Map,Set,Promise,...globals,require:name=>{assert.ok(name in deps,name);return deps[name];}});
    return exports;
}
function nodes(tree){if(Array.isArray(tree))return tree.flatMap(nodes);if(!tree||typeof tree!=='object')return[];return[tree,...nodes(tree.props?.children)];}
const text=tree=>Array.isArray(tree)?tree.map(text).join(''):tree&&typeof tree==='object'?text(tree.props?.children):typeof tree==='boolean'?'':tree??'';
const icons=new Proxy({},{get:()=>()=>null});

const DailyBooksControl = () => null;
const dailyPracticePage = (h, calls, practiceRequest, search = '') => {
    const user = { uid: 'student' };
    return load('src/components/learning/PracticeClient.tsx',{
        react:h.React,'react/jsx-runtime':jsx,'next/navigation':{useRouter:()=>({push:url=>calls.push({url})}),useSearchParams:()=>new URLSearchParams(search)},
        'next/link':{default:'a'},'lucide-react':icons,'@/context/AuthContext':{useAuth:()=>({user,loading:false})},
        '@/components/layout/LoadingView':load('src/components/layout/LoadingView.tsx',{'react/jsx-runtime':jsx}),'@/components/auth/LoginModal':{default:()=>null},'@/components/exam/OptionText':{default:()=>null},'./QuestionBookmark':{default:()=>null},
        '@/lib/learning-courses':load('src/lib/learning-courses.ts', {}),
        './DailyPracticePreference':{default:DailyBooksControl, dailyBooksLabel: books => books.join(' · ')},
        './learning.module.css':{default:new Proxy({},{get:(_,key)=>key})},
        './useLearning':{practiceRequest: async (_, body, query) => {
            calls.push(body ?? { query: Object.fromEntries(query) });
            return practiceRequest(body, query);
        }},
    },{URLSearchParams,setTimeout:h.setTimeout,clearTimeout:h.clearTimeout,window:{addEventListener(){},removeEventListener(){},confirm:()=>true}}).default;
};

test('practice autosaves the latest answers, resumes its saved index and does not report an older request as Saved',async()=>{
    const h=harness(),calls=[],pendingDrafts=[];
    const session={id:'2026-11-23',kind:'daily',day:'2026-11-23',status:'in_progress',index:1,answers:{},questions:[0,1].map(i=>({id:'q'+i,testId:'t'+i,text:'Question '+i,category:'Web Design',topic:'Forms',options:[{id:'a'+i,text:'A'},{id:'b'+i,text:'B'}]}))};
    const Page=dailyPracticePage(h, calls, body => body.action === 'start' ? session : new Promise(resolve=>pendingDrafts.push(resolve)));
    h.render(Page);await flush();let tree=h.render(Page);
    assert.ok(text(tree).includes('QUESTION 2 OF 2'),'Saved question position is restored');
    const choices=()=>nodes(tree).filter(n=>n.type==='button'&&n.props.className?.includes('option'));
    choices()[0].props.onClick();tree=h.render(Page);h.tick();await flush();
    assert.equal(calls.at(-1).answers.q1,'a1');
    choices()[1].props.onClick();tree=h.render(Page);
    pendingDrafts.shift()({});await flush();tree=h.render(Page);
    assert.ok(text(tree).includes('Saving…'),'Older save cannot hide the latest pending answer');
    h.tick();await flush();assert.equal(calls.at(-1).answers.q1,'b1');pendingDrafts.shift()({});await flush();tree=h.render(Page);
    assert.ok(nodes(tree).some(n=>n.props?.className==='chip'&&text(n)==='Saved'));
    nodes(tree).find(n=>n.type==='button'&&text(n)==='Clear this answer').props.onClick();tree=h.render(Page);h.tick();await flush();
    assert.equal(Object.keys(calls.at(-1).answers).length,0);pendingDrafts.shift()({});await flush();tree=h.render(Page);
    assert.equal(calls.find(call => call.action === 'start').course, 'olevel');
    assert.equal(calls.at(-1).course, 'olevel');
    const leave=nodes(tree).find(n=>n.props?.href==='/dashboard?course=olevel'&&n.props.onClick);let prevented=false;
    const leaving=leave.props.onClick({preventDefault(){prevented=true;}});await flush();assert.equal(prevented,true);assert.ok(!calls.some(c=>c.url));
    pendingDrafts.shift()({});await leaving;assert.equal(calls.at(-1).url,'/dashboard?course=olevel');
});

test('O Level Daily 10 shows a shortage and waits for an explicit book edit', async () => {
    const h = harness(), calls = [];
    const books = ['web-design'];
    const completeSet = {
        id: '2026-11-23', kind: 'daily', day: '2026-11-23', status: 'in_progress', index: 0, answers: {},
        course: 'olevel', books: ['web-design', 'python'],
        questions: [{ id: 'q1', text: 'Question 1', category: 'Web Design', topic: 'Forms', options: [] }],
    };
    const Page = dailyPracticePage(h, calls, () => calls.length === 1
        ? { needsQuestions: true, course: 'olevel', available: 3, required: 10, books }
        : completeSet, 'course=olevel');
    h.render(Page);
    await flush();
    let tree = h.render(Page);
    assert.equal(calls.length, 1);
    assert.match(text(tree), /3 of 10 questions available for your selected books/);
    const editor = nodes(tree).find(node => node.type === DailyBooksControl);
    assert.deepEqual(editor.props.books, books);
    editor.props.onSaved();
    h.render(Page);
    await flush();
    tree = h.render(Page);
    assert.equal(calls.length, 2);
    for (const request of calls) {
        assert.equal(request.course, 'olevel');
        assert.equal(request.fallback, undefined);
    }
    assert.match(text(tree), /QUESTION 1 OF 1/);
    assert.match(text(tree), /web-design · python/);
});

test('completed Daily 10 review loads the original session without starting a new set', async () => {
    const h = harness(), calls = [];
    const Page = dailyPracticePage(h, calls, () => ({
        id: '2026-11-23_ccc', kind: 'daily', day: '2026-11-23', status: 'completed',
        index: 0, answers: { q1: 'a1' }, score: 1, course: 'ccc', localPreview: true,
        questions: [{ id: 'q1', correctOptionId: 'a1', text: 'Question 1', options: [{ id: 'a1', text: 'A' }] }],
    }), 'course=ccc&review=2026-11-23_ccc');
    h.render(Page);
    await flush();
    const tree = h.render(Page);
    assert.deepEqual(calls, [{ query: { session: '2026-11-23_ccc', course: 'ccc' } }]);
    assert.match(text(tree), /CCC Daily 10/);
    assert.match(text(tree), /Local Daily 10 preview · Practice on this device\/session/);
    assert.ok(nodes(tree).some(node => node.props?.href === '/practice?mode=wrong&course=ccc'));
});

test('course views isolate tests and progress while retaining older attempts and exam points', () => {
    const h = harness(), List = () => null, Board = () => null, Preference = () => null;
    const ccc = load('src/lib/ccc-catalog.ts', {});
    const itTools = load('src/lib/it-tools-mocks.ts', {});
    const web = load('src/lib/web-design-tests.ts', {});
    const bundled = load('src/lib/bundled-exams.ts', { './web-design-tests': web, './ccc-catalog': ccc, './it-tools-mocks': itTools });
    const courseMapping = load('src/lib/learning-courses.ts', {});
    const student = { uid: 'u' };
    const books = ['python', 'web-design'];
    const cccId = ccc.CCC_CHAPTER_TESTS[0].id;
    const olevelWeekly = [{ id: 'o1', name: 'O Level learner', days: ['2026-12-01'], score: 7, rank: 1, streak: 1 }];
    const cccWeekly = [{ id: 'c1', name: 'CCC learner', days: ['2026-12-01', '2026-12-02'], score: 18, rank: 1, streak: 2 }];
    const cccOwnWeekly = { days: ['2026-12-01'], score: 5, rank: 23, streak: 1 };
    const learningFor = (course) => ({
        completedDays: [], topics: [], recent: [], bookmarks: [], course,
        ...(course === 'ccc' ? { weekly: cccWeekly, ownWeekly: cccOwnWeekly, streak: 1, recent: [
            { id: 'ccc-today', kind: 'daily', day: '2026-12-03', status: 'in_progress', answered: 3, total: 10, course },
            { id: 'ccc-earlier', kind: 'daily', day: '2026-12-02', status: 'completed', score: 8, total: 10, course },
            { id: 'wrong-earlier', kind: 'wrong', day: '2026-12-02', status: 'completed', score: 3, total: 3, course },
        ] }
            : { weekly: olevelWeekly, dailyBooks: books, daily: { books, answered: 2, total: 10 } }),
    });
    const testRows = [
        { id: 'a', title: 'HTML chapter 1', category: 'Web Design', mode: 'PRACTICE', duration_minutes: 80 },
        { id: 'b', title: 'Python chapter 2', category: 'Python', mode: 'PRACTICE', duration_minutes: 30 },
        { id: 'iot-1', title: 'M4-R5 IoT test', mode: 'PRACTICE', duration_minutes: 50 },
        ...ccc.CCC_TESTS,
        ...itTools.IT_TOOLS_MOCKS, ...web.WEB_TESTS,
    ];
    const history = [
        { id: 'ccc-older', test_id: cccId, test_title: 'Computer Fundamentals', total_marks: 20, score: 18, accuracy: 90, status: 'SUBMITTED', submitted_at: '2026-11-24' },
        { id: 'python-older', test_id: 'b', test_title: 'Python chapter 2', category: 'Python', total_marks: 50, score: 30, accuracy: 75, status: 'SUBMITTED', submitted_at: '2026-11-23' },
    ];
    const state = {
        profile: { full_name: 'Student' }, availableTests: testRows, lockedTests: [], simpleTests: [],
        attemptHistory: history, allAttempts: [], attemptedTestIds: new Set(['b', cccId]),
        currentRank: { name: 'Bronze' }, nextRank: { name: 'Silver' }, totalPoints: 42,
        rankProgressPercent: 84, pointsToNextRank: 8,
        stats: { testsCompleted: 2, avgScore: 60, avgAccuracy: 60 },
        categories: [], liveTests: [], leaderboard: [], getRankForPoints: () => ({ name: 'Diamond', icon: 'Diamond' }),
        ownExamRank: { user_id: student.uid, total_xp: 42, track_rank: 26 }, RANKS: [], isLoadingMain: false,
    };
    const styles = { default: new Proxy({}, { get: (_, key) => key }) };
    const params = new URLSearchParams();
    const Page = load('src/app/dashboard/page.tsx', {
        react: h.React, 'react/jsx-runtime': jsx, 'next/link': { default: 'a' }, 'next/navigation': { useSearchParams: () => params, useRouter: () => ({ replace() {} }) },
        'lucide-react': icons, '@/context/AuthContext': { useAuth: () => ({ user: student, loading: false, logout() {} }) },
        '@/components/layout/LoadingView':load('src/components/layout/LoadingView.tsx',{'react/jsx-runtime':jsx}),'@/components/auth/LoginModal': { default: () => null }, './useDashboard': { useDashboard: () => state }, './DashboardTestList': { default: List },
        './CourseLeaderboard': { default: Board }, '@/lib/ccc-catalog': ccc, '@/lib/learning-courses': courseMapping,
        '@/lib/bundled-exams': bundled, '@/lib/it-tools-mocks': itTools, '@/lib/web-design-tests': web,
        '@/components/learning/DailyPracticePreference': { default: Preference },
        '@/components/learning/useLearning': { useLearning: (_, course) => ({ data: learningFor(course), error: '', refresh() {} }), practiceRequest() {} },
        '@/components/learning/ProgressChart': { default: () => null },
        './dashboard.module.css': styles, './ccc-dashboard.module.css': styles,
        './DashboardHighlights': { DashboardGreeting: () => null, DailyProgress: () => null, RankJourney: () => null },
        '@/lib/dashboard-highlights': load('src/lib/dashboard-highlights.ts', {}),
    }).default;
    let tree = h.render(Page);
    const list = () => nodes(tree).find(node => node.type === List).props;
    const change = (label, value) => {
        nodes(tree).find(node => node.props?.['aria-label'] === label).props.onChange({ target: { value } });
        tree = h.render(Page);
    };
    const click = label => {
        nodes(tree).find(node => node.type === 'button' && (node.props?.['aria-label'] === label || text(node).trim().startsWith(label))).props.onClick();
        tree = h.render(Page);
    };
    const subjects = () => nodes(tree).filter(node => node.type === 'button' && node.props['data-subject']);
    const selected = () => subjects().filter(node => node.props['aria-pressed']).map(node => node.props['data-subject']);
    assert.deepEqual(subjects().map(text), ['IT Tools', 'Web Design', 'Python', 'IoT']);
    assert.ok(!text(tree).includes('All subjects'));
    assert.deepEqual(selected(), ['it-tools']);
    assert.equal(list().available.length, 5);
    assert.ok(text(tree).includes('IT Tools Full Mock Tests'));
    params.set('subject', 'web-design');
    tree = h.render(Page);
    assert.deepEqual(selected(), ['web-design']);
    assert.ok(!text(tree).includes('IT Tools Full Mock Tests'));
    params.delete('subject');
    tree = h.render(Page);
    click('Web Design');
    const webLists = nodes(tree).filter(node => node.type === List).map(node => node.props.available.filter(t => web.getWebTest(t.id)));
    assert.deepEqual(Array.from(webLists.filter(rows => rows.length), rows => rows.length), [5, 16]);
    const mocks = () => nodes(tree).filter(node => node.type === List).flatMap(node => node.props.available).filter(row => itTools.getItToolsMock(row.id));
    assert.equal(mocks().length, 0);
    click('IT Tools');
    assert.equal(mocks().length, 5);
    assert.equal(nodes(tree).find(node => node.props?.remaining === 8).props.points, 42);
    assert.equal(nodes(tree).find(node => node.type === Board).props.ownRank.track_rank, 26);
    assert.equal(nodes(tree).find(node => node.type === Board).props.weekly, olevelWeekly);
    assert.equal(nodes(tree).find(node => node.type === Preference).props.books, books);
    assert.equal(nodes(tree).find(node => node.type === Preference).props.todayBooks, books);
    assert.ok(nodes(tree).some(node => node.props?.href === '/practice?course=olevel'));
    const previous = nodes(tree).find(node => node.props?.href === '/review/python-older');
    assert.equal(previous.props['data-subject'], 'python');
    assert.match(text(previous), /Python chapter 2.*60%Review/);
    assert.ok(text(tree).includes('Recent tests'));
    const reviewLinks = () => nodes(tree).filter(node => node.props?.href?.startsWith('/review/'));
    history.push(...Array.from({ length: 6 }, (_, i) => ({ ...history[1], id: 'python-more-' + i })));
    tree = h.render(Page);
    assert.equal(reviewLinks().length, 5);
    click('Show last 7 tests');
    assert.equal(reviewLinks().length, 7);
    click('Show fewer tests');
    assert.equal(reviewLinks().length, 5);
    history.splice(2);
    assert.ok(!nodes(tree).some(node => node.props?.href === '/review/ccc-older'));
    click('IoT');
    assert.equal(list().available[0].id, 'iot-1');
    click('Python');
    change('Maximum duration', '30');
    assert.equal(list().available[0].id, 'b');
    change('Attempt status', 'unattempted');
    assert.equal(list().available.length, 0);
    change('Maximum duration', 'all');
    click('Web Design');
    change('Search tests', 'html');
    assert.equal(list().available[0].id, 'a');
    click('IoT');
    assert.equal(list().available[0].id, 'iot-1');
    click('Web Design');
    change('Search tests', 'html');
    click('Clear search');

    click('CCC');
    assert.equal(subjects().length, 0);
    const groups = () => nodes(tree).filter(node => node.type === List).map(node => node.props.available.length).join(',');
    assert.equal(groups(), '10,5');
    assert.ok(text(tree).includes('CCC Chapter Tests'));
    assert.ok(text(tree).includes('CCC Full Mock Tests'));
    assert.equal(nodes(tree).find(node => node.type === Board).props.course, 'ccc');
    assert.equal(nodes(tree).find(node => node.type === Board).props.weekly, cccWeekly);
    assert.equal(nodes(tree).find(node => node.type === Board).props.ownWeekly, cccOwnWeekly);
    assert.ok(!nodes(tree).some(node => node.type === Preference));
    assert.ok(nodes(tree).some(node => node.props?.href === '/practice?course=ccc'));
    assert.ok(nodes(tree).some(node => node.props?.href === '/practice?course=ccc&mode=wrong'));
    assert.ok(!nodes(tree).some(node => node.props?.href?.includes('/practice?course=olevel')));
    assert.ok(nodes(tree).some(node => node.props?.href === '/practice?review=ccc-earlier&course=ccc'));
    assert.ok(!nodes(tree).some(node => node.props?.href?.includes('review=ccc-today')));
    assert.ok(!nodes(tree).some(node => node.props?.href?.includes('review=wrong-earlier')));
    assert.ok(nodes(tree).some(node => node.props?.href === ccc.CCC_SYLLABUS_URL));
    assert.ok(nodes(tree).some(node => node.props?.href === '#ccc-leaderboard'));
    assert.ok(nodes(tree).some(node => node.props?.href === '/review/ccc-older'));
    assert.ok(!nodes(tree).some(node => node.props?.href === '/review/python-older'));
    assert.ok(text(tree).includes('90%'), 'The original 20-question attempt keeps its original percentage');
    change('Maximum duration', '60');
    assert.equal(groups(), '10');
    change('Maximum duration', '90');
    assert.equal(groups(), '10,5');
    change('Search tests', 'calc');
    assert.equal(groups(), '1');
    assert.equal(state.totalPoints, 42);
    assert.equal(history[0].total_marks, 20);
    click('O Level');
    assert.deepEqual(selected(), ['web-design']);
});

test('course exam and weekly tabs show the matching personal rank and scores', () => {
    const h = harness();
    const Ccc = () => null;
    const CourseBoard = load('src/app/dashboard/CourseLeaderboard.tsx', {
        react: h.React, 'react/jsx-runtime': jsx, 'lucide-react': icons, './CccLeaderboard': { default: Ccc },
        '@/lib/learning-courses': load('src/lib/learning-courses.ts', {}),
        './dashboard.module.css': { default: {} }, './ccc-dashboard.module.css': { default: {} },
    }).default;
    const ownRank = { user_id: 'u', track_rank: 26, total_xp: 42 };
    const props = { ownRank, user: { uid: 'u' }, rows: [], getRankForPoints: () => ({ name: 'Bronze', icon: '' }) };
    const olevel = h.render(() => CourseBoard({ ...props, course: 'olevel' }));
    const exam = nodes(olevel).find(node => typeof node.type === 'function' && node.props?.ownRank === ownRank);
    assert.match(text(exam.type(exam.props)), /My rank #26/);

    const ownWeekly = { rank: 29, score: 24, days: ['2026-12-01', '2026-12-02', '2026-12-03'] };
    const weekly = [{ id: 'first', name: 'CCC learner', rank: 1, score: 28, streak: 3, days: ownWeekly.days }];
    const cccBoard = () => CourseBoard({ ...props, course: 'ccc', weekly, ownWeekly, streak: 5 });
    const cccExam = h.render(cccBoard);
    assert.ok(nodes(cccExam).some(node => node.type === Ccc && node.props.embedded));
    nodes(cccExam).find(node => node.type === 'button' && text(node) === 'This week').props.onClick();
    const cccWeek = h.render(cccBoard);
    assert.ok(!nodes(cccWeek).some(node => node.type === Ccc));
    const weeklyBoard = nodes(cccWeek).find(node => typeof node.type === 'function' && node.props?.ownWeekly === ownWeekly);
    const weeklyView = weeklyBoard.type(weeklyBoard.props);
    assert.match(text(weeklyView), /My weekly rank #29/);
    assert.match(text(weeklyView), /24 correct answers/);
    assert.match(text(weeklyView), /CCC learner/);
    const ownStats = nodes(weeklyView).find(node => typeof node.type === 'function' && node.props?.streak === 5);
    assert.match(text(ownStats.type(ownStats.props)), /3 practice days5 day streak/);
});

test('CCC rankings paginate authenticated results and offer retry without losing visible ranks',async()=>{
    const h=harness(),calls=[];
    const ccc=load('src/lib/ccc-catalog.ts',{});
    const me={rank:1,name:'Ananya',score:34,completed:2,isYou:true};
    const second={rank:2,name:'Kabir',score:18,completed:1,isYou:false};
    let failNext=true;
    const Board=load('src/app/dashboard/CccLeaderboard.tsx',{
        react:h.React,'react/jsx-runtime':jsx,'lucide-react':icons,'@/lib/ccc-catalog':ccc,
        './ccc-dashboard.module.css':{default:new Proxy({},{get:(_,key)=>key})},
    },{AbortController,fetch:async(url,options)=>{
        calls.push({url,authorization:options.headers.Authorization});
        if(!url.includes('?'))return{ok:true,json:async()=>({entries:[me],nextCursor:'page/2',yourEntry:me})};
        if(failNext)return{ok:false};
        return{ok:true,json:async()=>({entries:[second],nextCursor:null,yourEntry:me})};
    }}).default;
    const user={uid:'student',getIdToken:async()=> 'test-token'};
    const component=nodes(Board({user})).find(node=>node.props?.user===user);
    const render=()=>h.render(()=>component.type(component.props));
    let tree=render();
    assert.ok(text(tree).includes('Loading CCC ranks'));
    await flush();tree=render();
    assert.ok(text(tree).includes('Your CCC rank is #1'));
    assert.equal(calls[0].authorization,'Bearer test-token');
    const click=label=>nodes(tree).find(node=>node.type==='button'&&text(node).includes(label)).props.onClick();
    click('Show more students');render();await flush();tree=render();
    assert.ok(text(tree).includes('CCC ranks could not load.'));
    assert.ok(nodes(tree).some(node=>node.props?.entry?.name==='Ananya'));
    assert.equal(calls.at(-1).url,'/api/ccc/leaderboard?cursor=page%2F2');
    failNext=false;click('Retry');render();await flush();tree=render();
    assert.ok(nodes(tree).some(node=>node.props?.entry?.name==='Kabir'));
    assert.ok(!text(tree).includes('Show more students'));
});
