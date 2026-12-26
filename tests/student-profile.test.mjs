import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import vm from 'node:vm';
import React from 'react';
import * as jsx from 'react/jsx-runtime';
import * as icons from 'lucide-react';
import { renderToStaticMarkup } from 'react-dom/server';

function load(path, modules={}) {
    const code = ts.transpileModule(readFileSync('src/'+path,'utf8'), {compilerOptions:{
        module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX,
    }}).outputText;
    const exports = {};
    vm.runInNewContext(code, { exports, Response, require:key=>({react:React,'react/jsx-runtime':jsx,'lucide-react':icons,...modules})[key] });
    return exports;
}
const log = load('lib/study-activity.ts');
const student = load('lib/student-profile.ts',{'./study-activity':log});
const day = '2026-12-26';
const device = '12345678-1234-1234-1234-123456789012';

test('account data excludes permissions, rankings, external resume URLs and arbitrary image schemes',()=>{
    assert.notEqual(student.profileKey('student-a'),student.profileKey('student-b'));
    for (const invalid of [{role:'admin'},{uid:'other'},{total_points:200},{last:'//other.test'},
        {photo:'data:image/svg+xml;base64,AAAA'},{photo:'https://other.test/a.jpg'},
        {name:' '},{notes:'x'.repeat(30001)},{lessons:{'unknown:js':true}},{goal:500}]) {
        assert.equal(student.validProfile(invalid),false);
    }
    assert.equal(student.validProfile({name:'Aarav',last:'/web-design/javascript/tasks#loops',photo:'initial',
        course:'O Level',lessons:{'css:flex':true},notes:'Revision',goal:15}),true);
    assert.equal(student.profilePicture('initial','original'),null);
    assert.equal(student.profilePicture('account','original'),'original');
    assert.equal(student.validCounters({[day]:-1}),false);
});

test('profile time is cumulative across devices, idempotent on retries and unchanged by an older request',()=>{
    const first=student.combineTime({}, {}, {[day]:70});
    const second=student.combineTime(first.totals, {}, {[day]:90});
    const retry=student.combineTime(second.totals,first.seen,{[day]:70});
    const old=student.combineTime(retry.totals,retry.seen,{[day]:25});
    assert.equal(old.totals[day],160);
    assert.equal(student.combineTime(old.totals,old.seen,{[day]:85}).totals[day],175);
    const restored=log.parseLog(JSON.stringify({device,days:old.totals,localDays:old.seen}));
    assert.equal(restored.days[day],160);
    assert.equal(restored.localDays[day],70);
});

test('sync route checks login, never accepts a submitted UID and keeps private fields out of public profiles',async()=>{
    const store=new Map();
    let uid='';
    const ref=path=>({path,collection:name=>collection(path+'/'+name)});
    const collection=name=>({doc:id=>ref(name+'/'+id)});
    const db = {collection,runTransaction:async fn=>fn({
        getAll:async (...refs)=>refs.map(r=>({data:()=>store.get(r.path)})),
        set:(r,data)=>store.set(r.path,data),
    })};
    const {POST}=load('app/api/account/profile/route.ts',{
        '@/lib/user-api-auth':{authenticateUser:async()=>uid?{uid}:{response:new Response(null,{status:401})}},
        '@/lib/firebase-admin':{getAdminDb:()=>db},'@/lib/student-profile':student,
    });
    const send=(patch,extra={})=>POST(new Request('https://example.test/api/account/profile',{method:'POST',
        body:JSON.stringify({device,time:{},patch,...extra})}));
    assert.equal((await send({})).status,401);
    uid='a';
    assert.equal((await send({}, {uid:'b'})).status,400);
    assert.equal((await send({admin:true})).status,400);
    assert.equal(store.size,0);
    const response=await send({name:'Aarav',photo:'mascot',notes:'My notes',lessons:{'css:flex':true}},{time:{[day]:90}});
    assert.equal(response.status,200);
    assert.match(response.headers.get('cache-control'),/no-store/);
    assert.deepEqual(Object.keys(store.get('profiles/a')),['full_name']);
    assert.deepEqual(Object.keys(store.get('users/a')),['displayName']);
    const next=await (await send({lessons:{'javascript:loops':true}},{device:'b'.repeat(36),time:{[day]:80}})).json();
    assert.equal(next.days[day],170);
    assert.equal(next.profile.lessons['css:flex'],true);
    assert.equal(next.profile.notes,'My notes');
    uid='b';
    const other=await (await send({})).json();
    assert.deepEqual(other.profile,{});
    assert.deepEqual(other.days,{});
});

test('signed-in profile renders real account controls, course-specific links and no invented scores',()=>{
    const photo=load('components/apps/ProfilePhoto.tsx',{'@/lib/student-profile':student});
    const screen=load('components/apps/MyProfile.tsx',{
        '@/lib/student-profile':student,'@/lib/study-activity':log,'./ProfilePhoto':photo,
        '@/components/learning/useLearning':{useLearning:()=>({data:{wrongCount:3,bookmarks:['id']}})},
        '@/lib/knobly-pages':{KNOBLY_PAGES:{}},'./StudentSync':{useSyncStatus:()=>'Sync unavailable · Device only'},
    });
    const html=renderToStaticMarkup(React.createElement(screen.default,{
        user:{uid:'a',email:'student@example.test',photoURL:'https://example.test/photo',displayName:'Student'},
        username:'student',picture:'https://example.test/photo',profile:{course:'CCC',institute:'Demo Institute'},
    }));
    for(const label of ['Change photo','Remove','Edit profile','CCC revision','Demo Institute',
        'course=ccc&amp;mode=wrong','course=ccc&amp;mode=bookmarks','Sync unavailable','Sync now','View syllabus']) assert.ok(html.includes(label),label);
    assert.ok(!html.includes('Synced to your account'));
});
test('guest uses the same photo editor and real study log in the workspace without account requests',()=>{
    const photo=load('components/apps/ProfilePhoto.tsx',{'@/lib/student-profile':student});
    const screen=load('components/apps/MyProfile.tsx',{
        '@/lib/student-profile':student,'@/lib/study-activity':{...log,readLog:key=>{
            assert.equal(key,log.studyKey());
            return {goal:20,days:{},last:'/python/lists'};
        }},'./ProfilePhoto':photo,'@/lib/knobly-pages':{KNOBLY_PAGES:{}},
    });
    const html=renderToStaticMarkup(React.createElement(screen.GuestProfile,{
        avatar:'mascot',picture:'/knobly/portrait.webp',profile:{name:'Learner'},saveGuest(){},savePhoto(){},signIn(){},
    }));
    for(const label of ['Learner','Guest profile','Change photo','Edit profile','Choose an avatar',
        '20 min','Resume lesson','/python/lists','Sign in to Knobly']) assert.ok(html.includes(label),label);
    assert.doesNotMatch(html,/Exam points|Sync now|Synced to your account/);
});
