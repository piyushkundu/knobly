import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';
import { htmlExam } from '../content/exams/html-olevel-test-1.mjs';
const source = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
function load(file, deps = {}, extra = {}) {
    const exports = {};
    vm.runInNewContext(ts.transpileModule(source(file), {compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX}}).outputText,
        {exports, Date, Set, Map, JSON, require(name) {assert.ok(name in deps, name); return deps[name];}, console: {error() {}}, ...extra});
    return exports;
}
const courses = load('src/lib/learning-courses.ts');
const pureDeps = { './learning-courses': courses };
const pure = load('src/lib/learning-practice.ts', pureDeps);
const resume = load('src/lib/practice-resume.ts');
const question = (id, testId = 't1') => ({id, testId, testTitle: 'Test ' + testId, category: 'General', topic: 'Topic',
    text: 'Question ' + id, options: [{id: id + 'a', text: 'A'}, {id: id + 'b', text: 'B'}], correctOptionId: id + 'a'});
test('Daily 10 covers all eligible active tests, prioritises frequent mistakes, never duplicates and stays deterministic', () => {
    const pool = Array.from({length: 60}, (_, i) => question('q' + i, 't' + (i % 6)));
    const progress = {q0: {seen: 10, wrong: 8, correct: 2, lastSeen: '2026-11-20'}, q6: {seen: 5, wrong: 3, correct: 2, lastSeen: '2026-11-20'}};
    const result = pure.chooseDailyQuestions(pool, progress, 'uid:2026-11-23');
    assert.equal(result.length, 10); assert.equal(new Set(result.map(q => q.id)).size, 10);
    assert.equal(new Set(result.map(q => q.testId)).size, 6);
    assert.ok(result.some(q => q.id === 'q0' && q.reason.startsWith('Revision')));
    assert.ok(result.some(q => q.id === 'q6' && q.reason.startsWith('Revision')));
    assert.deepEqual(result, pure.chooseDailyQuestions(pool, progress, 'uid:2026-11-23'));
    assert.notDeepEqual(result.map(q => q.id), pure.chooseDailyQuestions(pool, progress, 'uid:2026-11-24').map(q => q.id));
    assert.equal(pool[0].reason, undefined);
    assert.equal(pure.chooseDailyQuestions(pool.slice(0,3), {}, 'seed').length, 3);
    const tenTests = Array.from({length: 50}, (_, i) => question('ten' + i, 't' + (i % 10)));
    const sameSubjectErrors = Object.fromEntries([0,10,20,30].map((n,i) => ['ten'+n,{seen:10,wrong:9-i,correct:1+i,lastSeen:'2026-11-20'}]));
    const mixed = pure.chooseDailyQuestions(tenTests, sameSubjectErrors, 'uid:2026-11-23');
    assert.equal(new Set(mixed.map(q => q.testId)).size,10,'Revision must leave room for every active test');
    assert.ok(mixed.some(q => q.id==='ten0'),'Most frequently missed question stays included');
});
test('India dates, Monday weeks and streaks handle midnight and missed days', () => {
    assert.equal(pure.indiaDay(Date.parse('2026-11-23T18:29:59Z')), '2026-11-23');
    assert.equal(pure.indiaDay(Date.parse('2026-11-23T18:30:00Z')), '2026-11-24');
    assert.equal(pure.weekOf('2026-11-29'), '2026-11-23');
    assert.equal(pure.currentStreak(['2026-11-22','2026-11-21'], '2026-11-23'), 2);
    assert.equal(pure.currentStreak(['2026-11-20'], '2026-11-23'), 0);
});
test('answers are server-validated and keys/explanations are revealed only after completion', () => {
    const session = {id:'s', questions:[{...question('q'),explanation:'Secret rationale'}], answers:{}, status:'in_progress'};
    assert.ok(!JSON.stringify(pure.publicSession(session)).includes('correctOptionId'));
    assert.ok(!JSON.stringify(pure.publicSession(session)).includes('Secret rationale'));
    for(const bad of [null, [], {q:'foreign'}, {foreign:'qa'}])assert.throws(()=>pure.validateAnswers(session,bad));
    assert.equal(pure.gradeSession(session,{q:'qa'}),1);
    assert.equal(pure.gradeSession(session,{q:'qb'}),0);
    assert.equal(pure.publicSession({...session,status:'completed'}).questions[0].correctOptionId,'qa');
});
test('resume accepts only the owner’s unfinished, unexpired practice, without resetting its clock', () => {
    const now = Date.parse('2026-11-23T10:15:00Z'), exam={id:'t',mode:'PRACTICE',duration_minutes:30};
    const attempt={user_id:'u',test_id:'t',status:'IN_PROGRESS',started_at:'2026-11-23T10:00:00Z',question_order:['b','a']};
    assert.equal(resume.practiceResume(attempt,'u',exam,now).seconds,900);
    assert.deepEqual([...resume.practiceResume(attempt,'u',exam,now).order],['b','a']);
    assert.equal(resume.practiceResume(attempt,'another',exam,now),null);
    assert.equal(resume.practiceResume(attempt,'u',{...exam,mode:'LIVE'},now),null);
    assert.equal(resume.practiceResume({...attempt,status:'SUBMITTED'},'u',exam,now),null);
    assert.equal(resume.practiceResume(attempt,'u',exam,now+900000),null);
});

function database() {
    const records = new Map(), writes = [], reads = [];
    const snap = path => ({id:path.split('/').at(-1),exists:records.has(path),data:()=>structuredClone(records.get(path)),ref:reference(path)});
    function reference(path) {return {path,id:path.split('/').at(-1),collection:name=>collection(path+'/'+name),get:async()=>{reads.push(path);return snap(path);},set:async(data,options)=>write(path,data,options)};}
    function write(path,data,options) {
        assert.match(path,/^practice_(users|weeks)\//,'Never write legacy exams, users, points or answers');
        writes.push(path);
        const previous=records.get(path)||{}, value=options?.merge||options?.mergeFields?{...previous,...structuredClone(data)}:structuredClone(data);
        if (options?.merge && data.completedDaysByCourse) {
            value.completedDaysByCourse = { ...previous.completedDaysByCourse, ...data.completedDaysByCourse };
        }
        for(const [key,item] of Object.entries(value))if(item?.transform==='union')value[key]=[...new Set([...(previous[key]||[]),...item.values])];else if(item?.transform==='remove')value[key]=(previous[key]||[]).filter(v=>!item.values.includes(v));
        records.set(path,value);
    }
    function collection(path, filters=[], ordering=null, max=Infinity) {return {
        doc:id=>reference(path+'/'+id),
        where:(field,op,value)=>collection(path,[...filters,[field,op,value]],ordering,max),
        orderBy:(field,direction)=>collection(path,filters,[field,direction],max),
        limit:value=>collection(path,filters,ordering,value),
        count:()=>({get:async()=>({data:()=>({count: matching().length})})}),
        get:async()=>{
            reads.push(path);
            const docs=matching();
            if(ordering)docs.sort((a,b)=>{const av=a.data()[ordering[0]],bv=b.data()[ordering[0]];return (av>bv?1:av<bv?-1:0)*(ordering[1]==='desc'?-1:1);});
            return {docs:docs.slice(0,max)};
        },
    };
    function matching() {
        return [...records.keys()].filter(key=>key.startsWith(path+'/')&&key.slice(path.length+1).indexOf('/')===-1).map(snap)
            .filter(doc=>filters.every(([field,op,value])=>op==='in'?value.includes(doc.data()[field]):op==='>'?doc.data()[field]>value:doc.data()[field]===value));
    }}
    let queue=Promise.resolve();
    const db={collection,runTransaction(fn){const work=queue.then(async()=>{
        const changes=[];const value=await fn({get:async ref=>ref.get(),set:(ref,data,options)=>changes.push(()=>write(ref.path,data,options)),update:(ref,data)=>changes.push(()=>write(ref.path,data,{merge:true})),create:(ref,data)=>changes.push(()=>{assert.ok(!records.has(ref.path));write(ref.path,data);})});changes.forEach(commit=>commit());return value;
    });queue=work.catch(()=>{});return work;}};
    return {db,records,writes,reads};
}
function backend({ ccc = false, mockPool = [], now, unavailable = false } = {}) {
    const state=database(), cache=new Map();let serial=0, authCalls=0;
    class ControlledDate extends Date {
        constructor(...args) { super(...(args.length ? args : [now])); }
        static now() { return now; }
    }
    const extra = now === undefined ? {} : { Date: ControlledDate };
    const methods = now === undefined ? pure : load('src/lib/learning-practice.ts', pureDeps, extra);
    const cccPool = ccc ? Array.from({ length: 20 }, (_, i) => ({
        ...question('ccc' + i, 'ccc-paper'), category: 'CCC', topic: i < 15 ? 'Writer' : 'Computer Basics',
    })) : [];
    const service=load('src/lib/learning-practice-server.ts',{
        'server-only':{},'next/cache':{unstable_cache:(fn,keys)=>async(...args)=>{const key=JSON.stringify([keys,args]);if(!cache.has(key))cache.set(key,fn(...args));return cache.get(key);}},
        'node:crypto':{randomUUID:()=>String(++serial)},'firebase-admin/firestore':{FieldValue:{arrayUnion:(...values)=>({transform:'union',values}),arrayRemove:(...values)=>({transform:'remove',values})}},
        '@/lib/firebase-admin':{getAdminDb:()=>state.db},'../../content/exams/html-olevel-test-1.mjs':{htmlExam},'./learning-practice':methods,
        './ccc-bank':{CCC_PRACTICE_POOL:cccPool},'./ccc-catalog':{CCC_TESTS:[],getCccTest:()=>undefined},
        './bundled-exams':{BUNDLED_EXAMS:[],getBundledExam:()=>undefined,includeWebMocks:()=>{}},'./web-design-bank':{WEB_PRACTICE_POOL:[]},'./it-tools-mock-bank':{IT_TOOLS_MOCK_PRACTICE_POOL:mockPool},
        './learning-courses': courses,
    }, extra);
    const api=load('src/app/api/practice/route.ts',{'next/server':{NextResponse:{json:(data,options)=>({data,status:options.status,headers:options.headers})}},
        '@/lib/firebase-admin':{getAdminAuth:()=>{
            if (unavailable) throw Error('Admin missing');
            return {verifyIdToken:async token=>{authCalls++;if(token!=='valid')throw Object.assign(Error('invalid'),{code:'auth/invalid-id-token'});return{uid:'u1',name:'Student One'};}};
        }},'@/lib/learning-practice-server':service,'@/lib/learning-practice':methods,
        '@/lib/ccc-local-preview':{isCccLocalPreview:()=>false},'@/lib/practice-local-preview':{}});
    for(let t=0;t<6;t++){
        state.records.set('exam_tests/t'+t,{title:'Test '+t,is_active:true,category:t===0?'Web Design':'IT TOOLS',mode:t===5?'LIVE':'PRACTICE'});
        for(let i=0;i<10;i++){
            const id='q'+t+'_'+i;state.records.set('exam_questions/'+id,{test_id:'t'+t,question_text:'Question '+id,question_type:'MCQ'});
            state.records.set('exam_options/'+id+'a',{question_id:id,option_text:'Correct',is_correct:true});
            state.records.set('exam_options/'+id+'b',{question_id:id,option_text:'Wrong',is_correct:false});
        }
    }
    state.records.set('exam_tests/hidden',{title:'Hidden test',is_active:false});
    state.records.set('exam_questions/hidden',{test_id:'hidden',question_text:'Hidden',question_type:'MCQ'});
    const request=(body, query='', token='valid')=>({nextUrl:new URL('https://example.test/api/practice'+query),
        headers:{get:name=>name==='authorization'?'Bearer '+token:null},text:async()=>JSON.stringify(body)});
    return {...state,service,api,request,setTime(value){now=value;},get authCalls(){return authCalls;}};
}
test('API denies unsigned requests before reading any database data',async()=>{
    const b=backend(), req={headers:{get:()=>null},text:async()=>JSON.stringify({action:'start',kind:'daily',uid:'u2'})};
    assert.equal((await b.api.GET(req)).status,401);assert.equal((await b.api.POST(req)).status,401);
    assert.equal(b.reads.length,0);assert.equal(b.writes.length,0);
});
test('Daily 10 API distinguishes an invalid session from unavailable account services', async () => {
    const invalid = backend();
    assert.equal((await invalid.api.GET(invalid.request(null, '?dailyOptions=1', 'expired'))).status, 401);
    assert.equal(invalid.reads.length, 0);

    const unavailable = backend({ unavailable: true });
    const options = await unavailable.api.GET(unavailable.request(null, '?dailyOptions=1'));
    const start = await unavailable.api.POST(unavailable.request({ action: 'start', kind: 'daily' }));
    assert.equal(options.status, 503);
    assert.equal(start.status, 503);
    assert.match(options.data.error, /temporarily unavailable/);
    assert.equal(unavailable.writes.length, 0);

    const databaseFailure = backend();
    databaseFailure.db.runTransaction = async () => { throw Error('Database details'); };
    const failedSave = await databaseFailure.api.POST(databaseFailure.request({
        action: 'dailyPreference', preference: { mode: 'mixed' },
    }));
    assert.equal(failedSave.status, 503);
    assert.match(failedSave.data.error, /could not be saved/);
    assert.doesNotMatch(failedSave.data.error, /Database details/);
});

test('saved choices come from active scopes and an existing daily remains frozen through India midnight', async () => {
    const beforeMidnight = Date.parse('2026-12-03T18:29:00Z');
    const b = backend({ ccc: true, now: beforeMidnight });
    const writer = { mode: 'topic', course: 'ccc', topic: 'Writer' };
    const web = { mode: 'subject', course: 'olevel', subject: 'web-design' };
    const settings = await b.api.GET(b.request(null, '?dailyOptions=1'));
    assert.equal(settings.status, 200);
    assert.equal(settings.data.preference.mode, 'mixed');
    assert.equal(settings.data.today, null);
    assert.equal(settings.data.options.find(row => row.label === 'Writer').count, 15);
    assert.equal(settings.data.options.find(row => row.label === 'Web Design').count, 10);
    assert.ok(!JSON.stringify(settings.data.options).includes('correctOptionId'));
    const save = (preference) => b.api.POST(b.request({ action: 'dailyPreference', preference, uid: 'u2' }));
    assert.equal((await save({ mode: 'topic', course: 'ccc', topic: 'Unknown' })).status, 400);
    assert.equal((await save(writer)).data.lockedForToday, false);
    const [first, second] = await Promise.all([b.service.startPractice('u1', 'daily'), b.service.startPractice('u1', 'daily')]);
    assert.equal(first.day, '2026-12-03');
    assert.equal(JSON.stringify(first), JSON.stringify(second));
    assert.ok(first.questions.every(row => row.category === 'CCC' && row.topic === 'Writer'));
    assert.equal(b.writes.filter(path => path.endsWith('/sessions/2026-12-03')).length, 1);
    assert.equal((await save(web)).data.lockedForToday, true);
    assert.equal(JSON.stringify(await b.service.startPractice('u1', 'daily')), JSON.stringify(first));
    assert.equal(b.records.get('practice_users/u2'), undefined);
    assert.equal((await b.service.learningOverview('u1')).daily.preference.topic, 'Writer');
    b.setTime(Date.parse('2026-12-03T18:30:00Z'));
    const next = await b.service.startPractice('u1', 'daily');
    assert.equal(next.day, '2026-12-04');
    assert.equal(next.preference.subject, 'web-design');
    assert.equal(next.questions.length, 10);
    assert.ok(next.questions.every(row => row.category === 'Web Design'));
});

test('legacy Daily 10 sessions keep their original questions, answers and status when focus is added', async () => {
    const b = backend();
    const day = pure.indiaDay();
    const path = 'practice_users/u1/sessions/' + day;
    const old = { id: day, kind: 'daily', day, createdAt: new Date().toISOString(), questions: [question('legacy')],
        answers: { legacy: 'legacya' }, index: 0, status: 'completed', score: 1 };
    b.records.set(path, old);
    b.records.set('practice_users/u1', { weeklyGoal: 7, bookmarks: ['q0_0'], completedDays: [day] });
    await b.service.setDailyPreference('u1', { mode: 'course', course: 'olevel' });
    const resumed = await b.service.startPractice('u1', 'daily');
    assert.equal(resumed.score, 1);
    assert.equal(resumed.answers.legacy, 'legacya');
    assert.equal(resumed.questions[0].id, 'legacy');
    assert.deepEqual(b.records.get(path), old);
    const profile = b.records.get('practice_users/u1');
    assert.equal(profile.weeklyGoal, 7);
    assert.deepEqual(profile.bookmarks, ['q0_0']);
    assert.deepEqual(profile.completedDays, [day]);
    assert.equal((await b.service.learningOverview('u1')).daily.preference.mode, 'mixed');
});

test('short scopes require consent for the nearest eligible broader scope and preserve all scoped questions', async () => {
    const b = backend({ ccc: true });
    const preference = { mode: 'topic', course: 'ccc', topic: 'Computer Basics' };
    await b.service.setDailyPreference('u1', preference);
    const prompt = await b.service.startPractice('u1', 'daily');
    assert.equal(prompt.needsFallback, true);
    assert.equal(prompt.available, 5);
    assert.equal(prompt.fallback.preference.course, 'ccc');
    assert.equal(prompt.fallback.count, 20);
    assert.equal((await b.service.startPractice('u1', 'daily', { mode: 'mixed' })).needsFallback, true);
    assert.equal(b.records.has('practice_users/u1/sessions/' + pure.indiaDay()), false);
    const agreed = await b.service.startPractice('u1', 'daily', prompt.fallback.preference);
    assert.equal(agreed.fallbackPreference.course, 'ccc');
    assert.equal(agreed.questions.length, 10);
    assert.equal(agreed.questions.filter(row => row.topic === 'Computer Basics').length, 5);
    assert.ok(agreed.questions.every(row => row.category === 'CCC'));
    assert.equal((await b.service.getDailyOptions('u1')).preference.topic, 'Computer Basics');

    const b2 = backend();
    b2.records.set('exam_questions/q0_0', { test_id: 't0', question_text: 'HTML A', question_type: 'MCQ', chapter: 'HTML' });
    b2.records.set('exam_questions/q0_1', { test_id: 't0', question_text: 'HTML B', question_type: 'MCQ', chapter: 'HTML' });
    await b2.service.setDailyPreference('u1', { mode: 'topic', course: 'olevel', subject: 'web-design', topic: 'HTML' });
    const webPrompt = await b2.service.startPractice('u1', 'daily');
    assert.equal(webPrompt.fallback.preference.subject, 'web-design');
    const onlyFive = Array.from({ length: 5 }, (_, i) => ({ ...question('few' + i), category: 'CCC', topic: 'Computer Basics' }));
    assert.equal(pure.relatedDailyFallback([...onlyFive, ...Array.from({length: 20}, (_, i) => question('other' + i))], preference), null);
});

test('a deactivated saved topic remains selected and offers its current related fallback', async () => {
    const b = backend({ ccc: true });
    const old = { mode: 'topic', course: 'olevel', subject: 'web-design', topic: 'Old Web Test' };
    b.records.set('practice_users/u1', { dailyPreference: old });
    const options = await b.service.getDailyOptions('u1');
    assert.equal(options.options.find(row => row.label === 'Old Web Test').count, 0);
    const prompt = await b.service.startPractice('u1', 'daily');
    assert.equal(prompt.available, 0);
    assert.equal(prompt.fallback.preference.subject, 'web-design');
});

test('scoped Daily 10 reserves up to three slots for mistakes and gives recent questions lower priority', () => {
    const pool = Array.from({ length: 22 }, (_, i) => question('q' + i));
    const mistakes = Object.fromEntries(Array.from({ length: 5 }, (_, i) => [
        'q' + i, { seen: 5, wrong: 5 - i, correct: i, lastSeen: '2026-11-20' },
    ]));
    const set = pure.chooseScopedDailyQuestions(pool, [], mistakes, new Set(['q0', 'q7', 'q8']), 'u1:2026-12-03');
    assert.equal(set.length, 10);
    assert.equal(new Set(set.map(q => q.id)).size, 10);
    assert.equal(set.filter(q => q.reason.startsWith('Revision')).length, 3);
    assert.ok(set.some(q => q.id === 'q1'));
    assert.ok(set.some(q => q.id === 'q2'));
    assert.ok(set.some(q => q.id === 'q3'));
    assert.ok(set.every(q => !['q0', 'q7', 'q8'].includes(q.id)));
    const related = pool.map(row => ({ ...row, topic: 'Related' }));
    const fallback = pure.chooseScopedDailyQuestions(pool.slice(0, 1), related, mistakes, new Set(), 'u1:2026-12-03');
    assert.equal(fallback.length, 10);
    assert.equal(fallback.filter(q => q.reason.startsWith('Revision')).length, 1);
    assert.equal(fallback.find(q => q.reason.startsWith('Revision')).id, 'q0');
    assert.equal(fallback.filter(q => q.reason.startsWith('Related practice')).length, 9);
});
test('Daily 10 uses all active test modes, freezes its snapshot, incrementally learns personal mistakes and caches the shared pool',async()=>{
    const b=backend();
    b.records.set('exam_attempts/own',{user_id:'u1',test_id:'t0',status:'SUBMITTED',submitted_at:'2026-11-20T10:00:00Z'});
    b.records.set('exam_responses/own',{attempt_id:'own',question_id:'q0_0',option_id:'q0_0b'});
    b.records.set('exam_attempts/other',{user_id:'u2',test_id:'t1',status:'SUBMITTED'});
    b.records.set('exam_responses/other',{attempt_id:'other',question_id:'q1_0',option_id:'q1_0b'});
    const before=structuredClone([...b.records.entries()]);
    const result=await b.api.POST(b.request({action:'start',kind:'daily',uid:'u2'}));
    assert.equal(result.status,200);const session=result.data;
    assert.equal(session.questions.length,10);assert.equal(new Set(session.questions.map(q=>q.testId)).size,6);
    assert.ok(!session.questions.some(q=>q.testId==='hidden'));
    assert.ok(session.questions.some(q=>q.id==='q0_0'&&q.reason.startsWith('Revision')));
    assert.ok(session.questions.every(q=>q.correctOptionId===undefined));
    assert.equal(b.records.get('practice_users/u1').questionProgress.q0_0.wrong,1);
    assert.equal(b.records.get('practice_users/u1').questionProgress.q1_0,undefined);
    const optionReads=b.reads.filter(path=>path==='exam_options').length;
    const again=await b.service.startPractice('u1','daily');
    assert.deepEqual(JSON.parse(JSON.stringify(again)),JSON.parse(JSON.stringify(session)));
    await b.service.questionPool();assert.equal(b.reads.filter(path=>path==='exam_options').length,optionReads);
    await b.service.syncExamLearning('u1',(await b.service.questionPool()).pool);
    assert.equal(b.records.get('practice_users/u1').questionProgress.q0_0.wrong,1,'never count an analysed attempt twice');
    assert.deepEqual([...b.records.entries()].filter(([path])=>!path.startsWith('practice_')),before);
});
test('saving and concurrent submission preserve answers, grade on server, count the league once and isolate each user',async()=>{
    const b=backend(),session=await b.service.startPractice('u1','daily'), stored=b.records.get('practice_users/u1/sessions/'+session.id);
    const answers=Object.fromEntries(stored.questions.map(q=>[q.id,q.correctOptionId]));
    await b.service.updatePractice('u1',session.id,answers,4,false,'Student');
    assert.equal((await b.service.startPractice('u1','daily')).index,4);
    await assert.rejects(()=>b.service.updatePractice('u2',session.id,answers,4,true,'Other'),/not found/);
    await assert.rejects(()=>b.service.updatePractice('u1',session.id,{foreign:'answer'},0,true,'Student'),/Invalid/);
    const results=await Promise.all([b.service.updatePractice('u1',session.id,answers,4,true,'Student'),b.service.updatePractice('u1',session.id,answers,4,true,'Student')]);
    assert.equal(results[0].score,10);assert.equal(results[1].score,10);
    const week=b.records.get('practice_weeks/'+pure.weekOf(pure.indiaDay())+'/entries/u1');
    assert.equal(week.score,10);assert.equal(week.days.length,1);
    assert.equal(b.records.get('practice_users/u1').questionProgress[stored.questions[0].id].seen,1);
    const after=await b.service.updatePractice('u1',session.id,{},0,false,'Student');
    assert.equal(after.score,10,'late drafts cannot overwrite a completed result');
    assert.ok(b.writes.every(path=>path.startsWith('practice_users/')||path.startsWith('practice_weeks/')));
});
test('bookmarks and goals are user scoped, validated and do not rewrite original question IDs',async()=>{
    const b=backend();
    await b.service.setLearningPreference('u1',{action:'bookmark',questionId:'q0_0',saved:true});
    await b.service.setLearningPreference('u1',{action:'goal',weeklyGoal:5});
    const result=await b.service.startPractice('u1','bookmarks');assert.equal(result.questions[0].id,'q0_0');
    assert.equal(b.records.get('practice_users/u1').weeklyGoal,5);
    assert.equal(b.records.get('practice_users/u2'),undefined);
    await assert.rejects(()=>b.service.setLearningPreference('u1',{action:'goal',weeklyGoal:999}),/Choose/);
    await b.service.setLearningPreference('u1',{action:'bookmark',questionId:'q0_0',saved:false});
    assert.equal(b.records.get('practice_users/u1').bookmarks.length,0);
    assert.ok(b.records.has('exam_options/q0_0a'));
});
test('large answer histories are fully analysed before the daily selection is frozen',async()=>{
    const b=backend();
    for(let i=0;i<35;i++){
        b.records.set('exam_attempts/a'+i,{user_id:'u1',test_id:'t0',status:'SUBMITTED',submitted_at:'2026-11-20T10:00:00Z'});
        b.records.set('exam_responses/a'+i,{attempt_id:'a'+i,question_id:'q0_0',option_id:'q0_0b'});
    }
    const first=await b.service.startPractice('u1','daily');
    assert.equal(first.preparing,true);assert.equal(first.remaining,5);
    assert.equal(b.records.has('practice_users/u1/sessions/'+pure.indiaDay()),false);
    const result=await b.service.startPractice('u1','daily');
    assert.equal(result.questions.length,10);assert.equal(b.records.get('practice_users/u1').questionProgress.q0_0.wrong,35);
    assert.ok(result.questions.some(q=>q.id==='q0_0'&&q.reason.startsWith('Revision')));
});

test('O Level combines chosen books with variety, and a learner can finish both course sets in one day', async () => {
    const b = backend({ ccc: true, now: Date.parse('2026-12-03T18:29:00Z') });
    const day = '2026-12-03';
    const week = pure.weekOf(day);
    const profilePath = 'practice_users/u1';
    const existingProgress = {
        q0_0: { seen: 6, wrong: 6, correct: 0, lastSeen: '2026-12-01' },
        q1_0: { seen: 2, wrong: 2, correct: 0, lastSeen: '2026-12-01' },
    };
    b.records.set(profilePath, {
        completedDays: ['2026-12-02'], questionProgress: existingProgress,
        dailyPreference: { mode: 'subject', course: 'olevel', subject: 'it-tools' },
    });
    const oldPoints = 'practice_weeks/' + week + '/entries/u1';
    b.records.set(oldPoints, { score: 7, days: ['2026-12-02'], name: 'Student One' });
    const options = await b.service.getDailyOptions('u1', 'olevel');
    assert.deepEqual(Array.from(options.books), ['it-tools'], 'old O Level subject becomes a book preference');
    assert.equal(options.bookOptions.find(row => row.id === 'web-design').count, 10);
    assert.equal((await b.service.getDailyOptions('u1', 'ccc')).bookOptions.length, 0);
    await assert.rejects(() => b.service.setDailyBooks('u1', []), /at least one/);
    await assert.rejects(() => b.service.setDailyBooks('u1', ['ccc']), /at least one/);
    assert.equal((await b.service.setDailyBooks('u1', ['web-design', 'it-tools'])).lockedForToday, false);

    const [olevel, ccc] = await Promise.all([
        b.service.startPractice('u1', 'daily', undefined, 'olevel'),
        b.service.startPractice('u1', 'daily', undefined, 'ccc'),
    ]);
    assert.equal(olevel.id, day + '_olevel');
    assert.equal(ccc.id, day + '_ccc');
    assert.deepEqual([...new Set(olevel.questions.map(q => q.category))].sort(), ['IT TOOLS', 'Web Design']);
    assert.ok(olevel.questions.some(q => q.id === 'q0_0' && q.reason.startsWith('Revision')));
    assert.ok(olevel.questions.some(q => q.id === 'q1_0' && q.reason.startsWith('Revision')));
    assert.ok(ccc.questions.every(q => q.category === 'CCC'));
    assert.equal(new Set(ccc.questions.map(q => q.topic)).size, 2);
    assert.equal((await b.service.setDailyBooks('u1', ['it-tools'])).lockedForToday, true);
    assert.equal(JSON.stringify(await b.service.startPractice('u1', 'daily', undefined, 'olevel')), JSON.stringify(olevel));
    const finish = async session => {
        const privateSession = b.records.get(profilePath + '/sessions/' + session.id);
        const answers = Object.fromEntries(privateSession.questions.map(q => [q.id, q.correctOptionId]));
        await assert.rejects(() => b.service.updatePractice('u2', session.id, answers, 0, true, 'Other'), /not found/);
        return b.service.updatePractice('u1', session.id, answers, 0, true, 'Student One', session.course);
    };
    await Promise.all([finish(olevel), finish(ccc), finish(ccc)]);
    const old = await b.service.learningOverview('u1', 'olevel');
    const newCourse = await b.service.learningOverview('u1', 'ccc');
    assert.equal(old.ownWeekly.score, 17);
    assert.equal(old.streak, 2);
    assert.equal(newCourse.ownWeekly.score, 10);
    assert.equal(newCourse.streak, 1);
    assert.deepEqual(Array.from(old.completedDays), ['2026-12-02', day]);
    assert.deepEqual(Array.from(newCourse.completedDays), [day]);
    assert.equal(newCourse.daily.id, ccc.id);
    assert.equal(old.daily.id, olevel.id);
    assert.deepEqual(Array.from(old.dailyBooks), ['it-tools']);
    assert.deepEqual(Array.from(old.daily.books), ['it-tools', 'web-design']);

    b.setTime(Date.parse('2026-12-03T18:30:00Z'));
    const next = await b.service.startPractice('u1', 'daily', undefined, 'olevel');
    assert.equal(next.day, '2026-12-04');
    assert.ok(next.questions.every(q => q.category === 'IT TOOLS'));
    assert.equal((await b.service.getPracticeSession('u1', olevel.id)).score, 10);
    await assert.rejects(() => b.service.getPracticeSession('u2', olevel.id), /not found/);
});

test('short selected books return a count without saving a paper from other books or courses', async () => {
    const b = backend({ ccc: true });
    b.records.delete('exam_options/q0_0b');
    await b.service.setDailyBooks('u1', ['web-design']);
    const shortage = await b.service.startPractice('u1', 'daily', { mode: 'mixed' }, 'olevel');
    assert.equal(shortage.needsQuestions, true);
    assert.equal(shortage.available, 9);
    assert.equal(shortage.required, 10);
    assert.equal(b.records.has('practice_users/u1/sessions/' + pure.indiaDay() + '_olevel'), false);
    const ccc = await b.service.startPractice('u1', 'daily', undefined, 'ccc');
    assert.ok(ccc.questions.every(q => q.category === 'CCC'));
});

test('legacy course-compatible Daily 10 is resumed, and a mixed legacy paper remains available for review', async () => {
    const day = pure.indiaDay();
    const path = 'practice_users/u1/sessions/' + day;
    const oldCcc = { id: day, kind: 'daily', day, createdAt: new Date().toISOString(), status: 'in_progress',
        index: 0, answers: {}, questions: [{ ...question('old'), category: 'CCC' }] };
    const b = backend({ ccc: true });
    b.records.set(path, structuredClone(oldCcc));
    assert.equal((await b.service.startPractice('u1', 'daily', undefined, 'ccc')).id, day);
    assert.equal((await b.service.startPractice('u1', 'daily', undefined, 'olevel')).id, day + '_olevel');
    assert.deepEqual(b.records.get(path), oldCcc);
    const legacyCcc = await b.service.updatePractice('u1', day, { old: 'olda' }, 0, true, 'Student', 'ccc');
    assert.equal(legacyCcc.score, 1);
    assert.equal((await b.service.learningOverview('u1', 'ccc')).ownWeekly.score, 1);
    assert.equal((await b.service.learningOverview('u1', 'olevel')).ownWeekly.score, 0);
    const c = backend({ ccc: true });
    c.records.set(path, { ...oldCcc, questions: [...oldCcc.questions, question('oldOlevel')] });
    assert.equal((await c.service.startPractice('u1', 'daily', undefined, 'ccc')).id, day + '_ccc');
    assert.equal((await c.service.startPractice('u1', 'daily', undefined, 'olevel')).id, day + '_olevel');
    assert.equal((await c.service.getPracticeSession('u1', day)).questions.length, 2);
});

test('weekly boards show shared ranks and the current learner’s rank outside the top 20', async () => {
    const b = backend({ ccc: true });
    const week = pure.weekOf(pure.indiaDay());
    const path = 'practice_weeks/ccc_' + week + '/entries/';
    for (let n = 0; n < 25; n++) b.records.set(path + 'student-' + n, { name: 'Student ' + n, score: 100 - n });
    b.records.set(path + 'second-tied-first', { name: 'Another student', score: 100 });
    b.records.set(path + 'u1', { name: 'You', score: 5, days: [] });
    const overview = await b.service.learningOverview('u1', 'ccc');
    assert.equal(overview.weekly.length, 20);
    assert.deepEqual(Array.from(overview.weekly.slice(0, 3), row => row.rank), [1, 1, 3]);
    assert.equal(overview.ownWeekly.rank, 27);
    assert.equal((await b.service.learningOverview('u1', 'olevel')).weekly.length, 0);
});

test('signed-in local Daily 10 uses read-only input and separate in-memory course scores', async () => {
    const ccc = Array.from({ length: 20 }, (_, i) => ({
        ...question('ccc' + i, 'ccc-local'), category: 'CCC', topic: 'CCC chapter',
    }));
    const books = [{ category: 'Python', prefix: 'py' }, { category: 'IT Tools', prefix: 'it' }];
    const olevel = books.flatMap(({ category, prefix }) => Array.from({ length: 12 }, (_, i) => ({
        ...question(prefix + i, prefix + '-test'), category, topic: category,
    })));
    const previews = load('src/lib/practice-local-preview.ts', {
        'server-only': {}, 'node:crypto': { randomUUID: () => 'revision' }, './ccc-bank': { CCC_PRACTICE_POOL: ccc },
        './learning-courses': courses, './learning-practice': pure,
        './web-design-bank':{WEB_PRACTICE_POOL:[]},'./it-tools-mock-bank':{IT_TOOLS_MOCK_PRACTICE_POOL:[]},
        './practice-preview-questions': {
            readPreviewQuestions: async token => { assert.equal(token, 'signed-in'); return olevel; },
            readPreviewMistakes: async () => {},
            addLocalExamMistakes: async (_, _pool, progress) => {
                progress.ccc0 = { seen: 5, wrong: 5, correct: 0, lastSeen: '2026-12-01' };
            },
            recordPreviewAnswer() {},
        },
    });
    const user = previews.practiceLocalPreview('u1', 'Learner', 'signed-in');
    const other = previews.practiceLocalPreview('u2', 'Another learner', 'signed-in');
    user.setBooks(['python']);
    const [first, duplicate] = await Promise.all([user.start('daily', 'ccc'), user.start('daily', 'ccc')]);
    assert.equal(JSON.stringify(first), JSON.stringify(duplicate));
    assert.equal(first.questions.length, 10);
    assert.ok(first.questions.every(q => q.category === 'CCC' && !('correctOptionId' in q)));
    assert.match(first.questions.find(q => q.id === 'ccc0').reason, /Revision/);
    const second = await user.start('daily', 'olevel');
    assert.ok(second.questions.every(q => q.category === 'Python'));
    assert.equal(user.setBooks(['it-tools']).lockedForToday, true);
    assert.ok((await user.start('daily', 'olevel')).questions.every(q => q.category === 'Python'));
    assert.equal(other.review(first.id), null);
    const answer = first.questions[0];
    const outcome = user.update(first.id, { [answer.id]: answer.id + 'a' }, 0, true, 'ccc');
    assert.equal(outcome.score, 1);
    assert.equal(outcome.localPreview, true);
    assert.equal(user.review(first.id).score, 1);
    const cccOverview = await user.overview('ccc'), olevelOverview = await user.overview('olevel');
    assert.equal(cccOverview.streak, 1);
    assert.equal(cccOverview.ownWeekly.score, 1);
    assert.equal(olevelOverview.streak, 0);
    assert.equal(olevelOverview.weekly.length, 0);
});

test('IT Tools mock questions can be bookmarked by ID and opened in O Level revision', async () => {
    const mock = { ...question('it-tools-mock-1-q24', 'it-tools-mock-1'), category: 'IT TOOLS' };
    const state = backend({ mockPool: [mock] });
    await state.service.setLearningPreference('u1', { action: 'bookmark', questionId: mock.id, saved: true });
    const revision = await state.service.startPractice('u1', 'bookmarks', undefined, 'olevel');
    assert.equal(revision.questions[0].id, mock.id);
    assert.ok(!state.reads.includes('exam_questions/' + mock.id));
});
