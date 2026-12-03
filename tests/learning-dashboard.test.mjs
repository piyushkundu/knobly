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
const text=tree=>Array.isArray(tree)?tree.map(text).join(''):tree&&typeof tree==='object'?text(tree.props?.children):tree??'';
const icons=new Proxy({},{get:()=>()=>null});

const dailyPracticePage = (h, calls, practiceRequest) => {
    const user = { uid: 'student' };
    return load('src/components/learning/PracticeClient.tsx',{
        react:h.React,'react/jsx-runtime':jsx,'next/navigation':{useRouter:()=>({push:url=>calls.push({url})}),useSearchParams:()=>new URLSearchParams()},
        'next/link':{default:'a'},'lucide-react':icons,'@/context/AuthContext':{useAuth:()=>({user,loading:false})},
        '@/components/auth/LoginModal':{default:()=>null},'@/components/exam/OptionText':{default:()=>null},'./QuestionBookmark':{default:()=>null},
        '@/lib/learning-practice':{dailyPreferenceLabel: preference => preference.topic ?? preference.course ?? 'Mixed'},
        './DailyPracticePreference':{default:()=>null},
        './learning.module.css':{default:new Proxy({},{get:(_,key)=>key})},
        './useLearning':{practiceRequest: async (_, body) => { calls.push(body); return practiceRequest(body); }},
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
    const leave=nodes(tree).find(n=>n.props?.href==='/dashboard'&&n.props.onClick);let prevented=false;
    const leaving=leave.props.onClick({preventDefault(){prevented=true;}});await flush();assert.equal(prevented,true);assert.ok(!calls.some(c=>c.url));
    pendingDrafts.shift()({});await leaving;assert.equal(calls.at(-1).url,'/dashboard');
});

test('Daily 10 asks before using questions from a wider scope', async () => {
    const h = harness(), calls = [];
    const preference = { mode: 'topic', course: 'olevel', subject: 'web-design', topic: 'Forms' };
    const fallback = { preference: { mode: 'subject', course: 'olevel', subject: 'web-design' }, label: 'Web Design', count: 20 };
    const session = {
        id: '2026-11-23', kind: 'daily', day: '2026-11-23', status: 'in_progress', index: 0, answers: {},
        preference, fallbackPreference: fallback.preference,
        questions: [{ id: 'q1', text: 'Question 1', category: 'Web Design', topic: 'Forms', options: [] }],
    };
    const Page = dailyPracticePage(h, calls, body =>
        body.fallback ? session : { needsFallback: true, preference, available: 3, fallback });
    h.render(Page);
    await flush();
    let tree = h.render(Page);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].fallback, undefined);
    assert.match(text(tree), /There are 3 questions available for Forms/);
    const include = nodes(tree).find(node => node.type === 'button' && text(node).includes('Include related questions'));
    include.props.onClick();
    h.render(Page);
    await flush();
    tree = h.render(Page);
    assert.equal(calls.length, 2);
    assert.equal(calls[1].fallback, fallback.preference);
    assert.match(text(tree), /QUESTION 1 OF 1/);
    assert.match(text(tree), /Includes related questions from/);
});

test('course views isolate tests and progress while retaining older attempts and exam points', () => {
    const h = harness(), List = () => null, Board = () => null, Preference = () => null;
    const ccc = load('src/lib/ccc-catalog.ts', {});
    const courseMapping = load('src/lib/learning-courses.ts', {});
    const student = { uid: 'u' };
    const preference = { mode: 'topic', course: 'olevel', subject: 'python', topic: 'Loops' };
    const cccId = ccc.CCC_CHAPTER_TESTS[0].id;
    const testRows = [
        { id: 'a', title: 'HTML chapter 1', category: 'Web Design', mode: 'PRACTICE', duration_minutes: 80 },
        { id: 'b', title: 'Python chapter 2', category: 'Python', mode: 'PRACTICE', duration_minutes: 30 },
        { id: 'iot-1', title: 'M4-R5 IoT test', mode: 'PRACTICE', duration_minutes: 50 },
        ...ccc.CCC_TESTS,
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
        '@/components/auth/LoginModal': { default: () => null }, './useDashboard': { useDashboard: () => state }, './DashboardTestList': { default: List },
        './CourseLeaderboard': { default: Board }, '@/lib/ccc-catalog': ccc, '@/lib/learning-courses': courseMapping,
        '@/components/learning/DailyPracticePreference': { default: Preference },
        '@/components/learning/useLearning': { useLearning: () => ({ data: { dailyPreference: preference, completedDays: [], topics: [], recent: [], bookmarks: [] }, error: '', refresh() {} }), practiceRequest() {} },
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
    assert.equal(list().available.length, 3);
    assert.equal(nodes(tree).find(node => node.props?.remaining === 8).props.points, 42);
    assert.equal(nodes(tree).find(node => node.type === Board).props.ownRank.track_rank, 26);
    assert.ok(nodes(tree).some(node => node.props?.href === '/review/python-older'));
    assert.ok(!nodes(tree).some(node => node.props?.href === '/review/ccc-older'));
    click('IoT');
    assert.equal(list().available[0].id, 'iot-1');
    click('All subjects');
    change('Maximum duration', '30');
    assert.equal(list().available[0].id, 'b');
    change('Attempt status', 'unattempted');
    assert.equal(list().available.length, 0);
    change('Maximum duration', 'all');
    change('Search tests', 'html');
    assert.equal(list().available[0].id, 'a');
    click('Clear search');

    click('CCC');
    const groups = () => nodes(tree).filter(node => node.type === List).map(node => node.props.available.length).join(',');
    assert.equal(groups(), '10,5');
    assert.ok(text(tree).includes('CCC Chapter Tests'));
    assert.ok(text(tree).includes('CCC Full Mock Tests'));
    assert.equal(nodes(tree).find(node => node.type === Board).props.course, 'ccc');
    assert.equal(nodes(tree).find(node => node.type === Preference).props.preference, preference);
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
});

test('O Level personal rank remains visible beyond the top ten without merging CCC ranks', () => {
    const Ccc = () => null;
    const CourseBoard = load('src/app/dashboard/CourseLeaderboard.tsx', {
        'react/jsx-runtime': jsx, 'lucide-react': icons, './CccLeaderboard': { default: Ccc },
        './dashboard.module.css': { default: {} }, './ccc-dashboard.module.css': { default: {} },
    }).default;
    const ownRank = { user_id: 'u', track_rank: 26, total_xp: 42 };
    const props = { ownRank, user: { uid: 'u' }, rows: [], getRankForPoints: () => ({ name: 'Bronze', icon: '' }) };
    assert.ok(text(CourseBoard({ ...props, course: 'olevel' })).includes('My rank #26'));
    assert.equal(CourseBoard({ ...props, course: 'ccc' }).type, Ccc);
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
