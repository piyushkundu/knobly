import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import React from 'react';
import * as jsx from 'react/jsx-runtime';
import {renderToStaticMarkup} from 'react-dom/server';
import * as icons from 'lucide-react';
import {parseHTML} from 'linkedom';

function load(path,deps={},globals={}) {
    const exports={};
    const source=readFileSync(new URL('../src/'+path,import.meta.url),'utf8');
    const code=ts.transpileModule(source,{compilerOptions:{
        module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022,
    }}).outputText;
    vm.runInNewContext(code,{exports,require:name=>({'react/jsx-runtime':jsx,react:React,'lucide-react':icons,...deps})[name],...globals});
    return exports;
}
const lib=load('lib/explore.ts');
const loading=load('components/layout/LoadingView.tsx');
const {courses,picks,readJournal,readProgress,findLessons,finished,timeLabel}=lib;
const scene=load('components/apps/ExploreScene.tsx');
const Explore=load('components/apps/Explore.tsx',{'@/components/layout/LoadingView':loading,'@/lib/explore':lib,'./ExploreScene':scene,'./MediaPanel':{}}).default;
const render=(component,props)=>parseHTML(renderToStaticMarkup(React.createElement(component,props))).document;
test('Explore keeps the six public Knobly playlists in order and searches shared videos once',()=>{
    assert.deepEqual(Array.from(courses,c=>c.items.length),[12,9,6,4,18,9]);
    const lessons=courses.flatMap(c=>c.items);
    assert.equal(findLessons(lessons,'').length,57);
    assert.equal(findLessons(lessons,'EMMET code').length,1);
    for(const c of courses) {
        assert.match(c.id,/^PL[\w-]{32}$/);
        assert.ok(c.quiz[c.quiz[4]+1]);
        assert.ok(c.items.every(item=>item.minutes>0));
    }
    assert.equal(new Set(picks.map(v=>v.id)).size,12);
    for(const row of [...lessons,...picks]) assert.match(row.id,/^[\w-]{11}$/);
});
test('The initial view lists every course and topics without loading a streaming player',()=>{
    const page=render(Explore,{initial:'',videos:[courses[0].items[0]]});
    assert.equal(page.querySelectorAll('.kx-course').length,6);
    const images=Array.from(page.querySelectorAll('.kx-course img'),img=>img.getAttribute('src'));
    assert.deepEqual(images,Array.from(courses,c=>c.cover));
    for(const image of images)assert.ok(readFileSync(new URL('../public'+image,import.meta.url)).length>0);
    assert.equal(page.querySelectorAll('nav button').length,9);
    assert.equal(page.querySelector('iframe'),null);
    assert.match(page.querySelector('.kx-hero').textContent,/Notice the world.*Daily challenge/);
    assert.equal(page.querySelectorAll('.kx-hero .kx-valley').length,1);
});
test('Hindi audio remains discoverable separately from translated tips',()=>{
    const lessons=[...lib.hindiPicks,...picks];
    const expected=['R03jKvxzJYw','Z9Npl7V2eqY','Lu9BDYBUQrk','j7kjxjEACek','bJj8XEw-zCg'];
    for(const term of ['Hindi','हिंदी','हिन्दी']) assert.deepEqual(Array.from(findLessons(lessons,term),v=>v.id),expected);
    assert.equal(findLessons(lessons,'notice the world')[0].id,'R03jKvxzJYw');
    assert.deepEqual(Array.from(findLessons(lessons,'सोशल मीडिया'),l=>l.id),['Z9Npl7V2eqY','bJj8XEw-zCg','C74amJRp730']);
    assert.deepEqual(Array.from(findLessons(lessons,'हिंदी सोशल मीडिया'),l=>l.id),['Z9Npl7V2eqY','bJj8XEw-zCg']);
    assert.equal(findLessons(lessons,'ध्रुव राठी')[0].id,'Lu9BDYBUQrk');
    assert.equal(new Set(lessons.map(v=>v.id)).size,lessons.length);
    const page=render(Explore,{initial:'',videos:[]});
    assert.equal(page.querySelectorAll('section[aria-label="हिंदी में देखें"] article').length,expected.length);
});
test('English picks include long explanations, topic search and Hindi prompts',()=>{
    const all=[...lib.hindiPicks,...picks];
    assert.ok(all.every(l=>l.minutes>=17 && l.author && l.prompt));
    assert.ok(picks.every(l=>l.language==='en' && l.hindi));
    assert.deepEqual(Array.from(findLessons(all,'English'),l=>l.id),Array.from(picks,l=>l.id));
    const meditation=findLessons(all,'meditation');
    assert.ok(meditation.length>0 && meditation.every(l=>l.language==='en'));
    assert.deepEqual(Array.from(findLessons(all,'DW Documentary'),l=>l.id),['Le122vas9aM']);
    for(const term of ['AI','attention']) {
        for(const language of ['hi','en']) assert.ok(findLessons(all,term).some(l=>l.language===language));
    }
    const page=render(Explore,{initial:'',videos:[]});
    const cards=page.querySelectorAll('section[aria-label="Watch in English"] article');
    assert.equal(cards.length,picks.length);
    assert.match(cards[0].textContent,/18 min/);
});
test('Opening a lesson from search keeps the full queue, notes, study links and quick check',()=>{
    const lesson=courses[0].items[2];
    const page=render(Explore,{initial:lesson.id,videos:[lesson]});
    assert.equal(page.querySelectorAll('.kx-queue button').length,12);
    assert.match(page.querySelector('.kx-queue button[aria-current]').textContent,new RegExp(lesson.title.slice(0,5)));
    const actions=page.querySelector('.kx-info').textContent;
    for(const text of ['Previous','Next lesson','My notes','Practice','Hindi tip','Course quick check'])assert.ok(actions.includes(text));
});
test('Watch later, notes and daily results round trip independently of watch position',()=>{
    const id=courses[0].items[1].id;
    const entry=readJournal(JSON.stringify({done:[id],saved:[id,'?'],notes:{[id]:[{time:61,text:'a step'},null]},scores:{today:80,bad:133}}));
    assert.equal(entry.notes[id].length,1);
    assert.equal(entry.saved.length,1);
    assert.equal(entry.scores.today,80);
    assert.equal(entry.scores.bad,undefined);
    assert.equal(readJournal('{').done.length,0);
    const position=time=>readProgress(JSON.stringify({last:id,positions:{[id]:{time,duration:180}}})).positions[id];
    assert.equal(timeLabel(position(61).time),'1:01');
    assert.equal(finished(position(61)),false);
    assert.equal(finished(position(184)),true);
    assert.equal(position(-1),undefined);
});
test('Daily scene counts match what is actually drawn for every combination',()=>{
    const seeds=new Set();
    for(let seed=0;seed<72;seed++) {
        const data=scene.details(seed);
        seeds.add(JSON.stringify(data));
        const view=render(scene.Valley,{seed});
        assert.equal(view.querySelectorAll('use[href$=balloon]').length,data.balloons);
        assert.equal(view.querySelectorAll('path[stroke="#272452"]').length,data.birds);
        assert.ok(view.querySelector(data.flag?'path[fill="#ff5b4e"]':'path[fill="#ffdf53"]'));
        assert.ok(view.querySelector(data.sail?'path[fill="#fffbe6"]':'path[fill="#ee3e31"]'));
    }
    assert.equal(seeds.size,72);
});
function catalogue(env,fetch){
    return load('app/api/explore/route.ts',{'@/lib/explore':lib},{process:{env},fetch,Response,URLSearchParams,AbortSignal}).GET;
}
test('Missing key or YouTube outage leaves the local snapshot available',async()=>{
    const offline=async()=>{throw Error('Offline')};
    for(const env of [{},{YOUTUBE_API_KEY:'server-only'}])assert.equal((await (await catalogue(env,offline)()).json()).source,'snapshot');
});
test('Channel sync paginates, caches, keeps course links, omits private videos and never exposes its key',async()=>{
    const course=courses[0];
    let calls=0;
    const get=catalogue({YOUTUBE_API_KEY:'server-only'},async(url,options)=>{
        calls++;
        assert.equal(options.headers['X-Goog-Api-Key'],'server-only');
        assert.ok(!url.includes('server-only'));
        if(url.includes('/channels?'))return Response.json({items:[{id:'channel'}]});
        if(url.includes('/playlists?'))return Response.json({items:[{id:course.id,snippet:{title:'Python'}}]});
        const item=(title,i)=>({snippet:{title,resourceId:{videoId:course.items[i].id}}});
        return Response.json(url.includes('pageToken=second')?{items:[item('Part 2',1)]}:{items:[item('Part 1',0),item('Private video',2)],nextPageToken:'second'});
    });
    const data=await (await get()).json();
    assert.equal(data.courses[0].practice,course.practice);
    assert.equal(data.courses[0].items.length,2);
    assert.ok(!(await (await get()).text()).includes('server-only'));
    assert.equal(calls,4);
});

test('Students can bookmark, resume and complete a lesson, then play the timed daily challenge',async t=>{
    const {window,document,root,context,stored,click,byText}=await setup(t);
    let now=0,tick,options;
    const timed=load('components/apps/ExploreScene.tsx',{},{
        Date:{now:()=>now},setInterval:fn=>{tick=fn;return 1;},clearInterval:()=>{},
    });
    const mockMedia={playerAPI:async()=>({Player:class {
        constructor(target,config){options=config;config.events.onReady();}
        getDuration(){return 150}
        getCurrentTime(){return 64}
        getPlayerState(){return 2}
        destroy(){}
    }})};
    const Library=load('components/apps/Explore.tsx',{'@/components/layout/LoadingView':loading,'@/lib/explore':lib,'./ExploreScene':timed,'./MediaPanel':mockMedia},context).default;
    await React.act(async()=>root.render(React.createElement(Library,{uid:'tester',initial:'',videos:[courses[0].items[0]]})));
    await click(byText('हिंदी में देखें'));
    assert.equal(options.videoId,'R03jKvxzJYw');
    assert.equal(document.querySelectorAll('.kx-queue button').length,lib.hindiPicks.length);
    await click(byText('अगला वीडियो'));
    assert.equal(options.videoId,'Z9Npl7V2eqY');
    await click(byText('अगला वीडियो'));
    assert.equal(options.videoId,'Lu9BDYBUQrk');
    await click('.kx-back button');
    await click(byText('हिंदी'));
    assert.equal(document.querySelectorAll('.kx-shelf article').length,lib.hindiPicks.length);
    await click(byText('English'));
    assert.equal(document.querySelectorAll('.kx-shelf article').length,picks.length);
    await click(document.querySelector('.kx-shelf article button'));
    assert.equal(document.querySelectorAll('.kx-queue button').length,picks.length);
    await click(byText('Next lesson'));
    assert.equal(options.videoId,picks[1].id);
    await click('.kx-back button');
    await click(byText('For you'));
    await click(byText('Watch in English'));
    assert.equal(options.videoId,picks[0].id);
    await click('.kx-back button');
    await click('.kx-course button');
    assert.ok(document.querySelector('.kx-info'),document.querySelector('main').textContent.slice(0,90));
    assert.ok(options,document.querySelector('.kx-film').textContent);
    assert.equal(options.videoId,courses[0].items[0].id);
    await click('.kx-info .kx-save');
    assert.equal(JSON.parse(stored.get('knobly-explore-v1:tester')).saved[0],options.videoId);
    assert.equal(stored.has('knobly-explore-v1:guest'),false);
    await click(byText('Next lesson'));
    assert.equal(options.videoId,courses[0].items[1].id);
    await click(byText('Previous'));
    assert.equal(options.playerVars.start,64);
    await click(byText('Mark complete'));
    await click('.kx-back button');
    await click(byText('Saved 1'));
    assert.match(document.querySelector('.kx-shelf').textContent,/Completed/);
    await click(byText('Observation'));
    await click(byText('Daily challenge'));
    await click(byText('Start challenge'));
    const data=timed.details(Math.floor(Date.UTC(new Date().getFullYear(),new Date().getMonth(),new Date().getDate())/86400000));
    assert.ok(document.querySelector('.kx-game .kx-valley'));
    await React.act(async()=>{now=10001;tick();});
    assert.ok(!document.querySelector('.kx-game .kx-valley'));
    for(const answer of [String(data.balloons),data.flag?'Red':'Yellow',String(data.birds),data.moon?'Crescent':'Circle',data.sail?'White':'Red'])await click(byText(answer));
    assert.equal(document.querySelector('.kx-game h2').textContent,'100 / 100');
    assert.equal(Object.values(JSON.parse(stored.get('knobly-explore-v1:tester')).scores)[0],100);
});


async function setup(t){
    const {window,document}=parseHTML('<html><body><main></main></body></html>');
    window.location={origin:'http://localhost'};
    window.HTMLElement.prototype.scrollTo=()=>{};
    const originals={window:globalThis.window,document:globalThis.document,IS_REACT_ACT_ENVIRONMENT:globalThis.IS_REACT_ACT_ENVIRONMENT};
    Object.assign(globalThis,{window,document,IS_REACT_ACT_ENVIRONMENT:true});
    const {createRoot}=await import('react-dom/client');
    const root=createRoot(document.querySelector('main'));
    t.after(async()=>{
        await React.act(async()=>root.unmount());
        Object.assign(globalThis,originals);
    });
    const stored=new Map();
    const context={window,document,AbortController,clearTimeout,clearInterval,
        requestAnimationFrame:fn=>fn(),fetch:async()=>Response.json({source:'snapshot'}),
        localStorage:{getItem:k=>stored.get(k),setItem:(k,v)=>stored.set(k,v)}};
    const click=async selector=>React.act(async()=>{
        const node=typeof selector==='string'?document.querySelector(selector):selector;
        assert.ok(node,'missing '+selector);
        node.dispatchEvent(new window.Event('click',{bubbles:true,cancelable:true}));
    });
    const byText=text=>Array.from(document.querySelectorAll('button')).find(el=>el.textContent.trim()===text);
    return {window,document,root,context,stored,click,byText};
}

test('Explore centres clipped categories and respects the motion preference',async t=>{
    const {document,root,context,click}=await setup(t);
    const Library=load('components/apps/Explore.tsx',{'@/components/layout/LoadingView':loading,'@/lib/explore':lib,'./ExploreScene':scene,'./MediaPanel':{}},context).default;
    const mount=animate=>React.act(async()=>root.render(React.createElement(Library,{initial:'',videos:[],animate})));
    await mount(true);
    const nav=document.querySelector('.kx-tools nav'), moves=[];
    Object.defineProperties(nav,{clientWidth:{value:300},scrollWidth:{value:800}});
    nav.getBoundingClientRect=()=>({left:10,right:310,width:300});
    nav.scrollBy=({left,behavior})=>moves.push([left,behavior]);
    const [first,second,,,observation]=nav.children;
    second.getBoundingClientRect=()=>({left:100,right:190,width:90});
    await click(second);
    assert.equal(moves.length,0);
    observation.getBoundingClientRect=()=>({left:305,right:405,width:100});
    await click(observation);
    assert.deepEqual(moves,[[195,'smooth']]);
    await mount(false);
    first.getBoundingClientRect=()=>({left:-30,right:50,width:80});
    await click(first);
    assert.deepEqual(moves.at(-1),[-150,'instant']);
    assert.equal(first.getAttribute('aria-pressed'),'true');
});

test('Home opens the selected playlist, Hindi picks and daily challenge in Explore',async t=>{
    const {document,root,context,stored,click,byText}=await setup(t);
    const {VideoPanel}=load('components/apps/MediaPanel.tsx',{'@/lib/explore':lib},context);
    const course=courses[2], video=course.items[1];
    const key='knobly-explore-v1:tester';
    stored.set(key,JSON.stringify({done:[course.items[0].id],scores:{today:100}}));
    let launch;
    const props={uid:'tester',videos:[courses[0].items[0]],recent:['JavaScript'],onExplore:target=>{launch=target;}};
    await React.act(async()=>root.render(React.createElement(VideoPanel,props)));
    assert.equal(document.querySelector('.kd-video-title h3').textContent,video.title);
    await click('[aria-label="Save for later"]');
    assert.deepEqual(JSON.parse(stored.get(key)).saved,[video.id]);
    assert.equal(JSON.parse(stored.get(key)).scores.today,100);
    await click(byText('Playlists'));
    assert.equal(document.querySelectorAll('.kd-pick').length,courses.length);
    assert.equal(document.querySelectorAll('.kd-caption progress')[2].getAttribute('value'),'1');
    await click(document.querySelectorAll('.kd-pick')[2]);
    assert.equal(launch.course.id,course.id);
    assert.equal(launch.lesson.id,video.id);
    await click(byText('Discover'));
    assert.match(document.querySelector('.kd-pick').textContent,/हिंदी/);
    const discover=Array.from(document.querySelectorAll('.kd-pick img'),img=>img.getAttribute('src'));
    assert.deepEqual(discover,Array.from([...lib.hindiPicks,...picks],l=>'https://i.ytimg.com/vi/'+l.id+'/mqdefault.jpg'));
    await click('.kd-pick');
    assert.equal(launch.lesson.id,lib.hindiPicks[0].id);
    await click('.kd-daily');
    assert.ok(launch.challenge);
    await click('.kd-all-videos');
    assert.equal(launch,undefined);
    assert.equal(stored.has('knobly-explore-v1:guest'),false);
});

test('Home resumes outside the featured list and hands off the final player time to Explore',async t=>{
    const {window,document,root,context,stored,click}=await setup(t);
    const lesson=lib.hindiPicks[0];
    const key='knobly-videos-v1:tester';
    stored.set(key,JSON.stringify({last:lesson.id,positions:{[lesson.id]:{time:55,duration:120}}}));
    let config,destroyed=0;
    window.YT={Player:class {
        constructor(target,options){config=options;}
        getDuration(){return 120}
        getCurrentTime(){return 72}
        getPlayerState(){return 2}
        destroy(){destroyed++}
    }};
    const media=load('components/apps/MediaPanel.tsx',{'@/lib/explore':lib},context);
    const Library=load('components/apps/Explore.tsx',{'@/components/layout/LoadingView':loading,'@/lib/explore':lib,'./ExploreScene':scene,'./MediaPanel':media},context).default;
    const props={uid:'tester',videos:[courses[0].items[0]]};
    const onExplore=launch=>root.render(React.createElement(Library,{...props,launch,initial:''}));
    await React.act(async()=>root.render(React.createElement(media.VideoPanel,{...props,onExplore})));
    assert.match(document.querySelector('.kd-video-title').textContent,/Continue watching · 0:55/);
    assert.equal(config,undefined);
    await click('.kd-player button');
    assert.equal(config.playerVars.start,55);
    await click('[aria-label="Open lesson in Explore"]');
    assert.equal(destroyed,1);
    assert.equal(config.videoId,lesson.id);
    assert.equal(config.playerVars.start,72);
    assert.equal(document.querySelectorAll('.kx-queue button').length,lib.hindiPicks.length);
});

test('Loading placeholders announce one label and keep decorative shapes out of focus',()=>{
  for(const kind of ['page','home','videos','film','profile','dashboard','ranks','news','exam','code','courses','notes']){
    const doc=render(loading.default,{kind,full:true});
    const status=doc.querySelector('[role=status]');
    assert.equal(status.dataset.kind,kind);
    assert.ok(status.querySelector('.kl-status').textContent.trim());
    assert.ok(status.querySelector('[aria-hidden=true] i'));
    assert.equal(status.querySelector('a,button,input,[tabindex]'),null);
    if(kind==='videos')assert.equal(status.querySelectorAll('.kl-media').length,8);
  }
});

test('expanded video categories close after picking a topic and keep that filter active',async t=>{
    const {document,root,context,click,byText}=await setup(t);
    const Library=load('components/apps/Explore.tsx',{'@/components/layout/LoadingView':loading,'@/lib/explore':lib,'./ExploreScene':scene,'./MediaPanel':{}},context).default;
    await React.act(async()=>root.render(React.createElement(Library,{initial:'',videos:[]})));
    const toggle=document.querySelector('.kx-more');
    const nav=document.getElementById(toggle.getAttribute('aria-controls'));
    assert.equal(toggle.getAttribute('aria-expanded'),'false');
    await click(toggle);
    assert.equal(nav.dataset.expanded,'true');
    await click(byText('Great minds'));
    assert.equal(toggle.getAttribute('aria-expanded'),'false');
    assert.equal(byText('Great minds').getAttribute('aria-pressed'),'true');
    await click(byText('हिंदी'));
    assert.equal(document.querySelectorAll('.kx-shelf article').length,lib.hindiPicks.length);
});
