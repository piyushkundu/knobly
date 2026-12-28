import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import React from 'react';
import * as jsx from 'react/jsx-runtime';
import { renderToStaticMarkup } from 'react-dom/server';
import * as icons from 'lucide-react';
import {parseHTML} from 'linkedom';

function load(file, deps = {}, globals = {}) {
    const source = readFileSync(new URL('../src/' + file, import.meta.url), 'utf8');
    const code = ts.transpileModule(source, {compilerOptions: {
        module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022,
    }}).outputText;
    const exports = {};
    vm.runInNewContext(code, { ...globals, exports, require: key => ({ react: React, 'lucide-react': icons,
        'react/jsx-runtime': jsx, ...deps })[key] });
    return exports;
}
const { studyDay, studyKey, studyPath, parseLog, streak } = load('lib/study-activity.ts');
test('study time uses calendar dates, a one-minute threshold and a grace period until tonight', () => {
    const now = new Date(2027, 0, 1, 23, 30);
    const days = { '2026-12-29': 180, '2026-12-30': 59, '2026-12-31': 90 };
    assert.equal(studyDay(now), '2027-01-01');
    assert.equal(streak(days, now), 1);
    days['2027-01-01'] = 60;
    assert.equal(streak(days, now), 2);
    assert.equal(streak(days, new Date(2027,0,3)), 0);
});
test('resume paths reject external, account, exam and token URLs and support task anchors', () => {
    for (const path of ['/test/12','/dashboard','/admin','/python?token=abc','//outside','javascript:alert(1)','/html/../admin','/html%2fadmin']) {
        assert.equal(studyPath(path), false);
        assert.equal(parseLog(JSON.stringify({last:path})).last, '');
    }
    assert.ok(studyPath('/web-design/javascript/tasks#if-else-statement'));
    assert.ok(studyPath('/web-design/css/learn/display-flex'));
    assert.ok(studyPath('/python/lists'));
    assert.notEqual(studyKey('a'),studyKey('b'));
    assert.equal(parseLog('{').goal,15);
    assert.equal(parseLog('{"goal":30}').goal,30);
    assert.equal(parseLog('{"goal":0}').goal,15);
});
test('study panel offers an adjustable goal, a real first destination and no invented progress', () => {
    const Panel = load('components/apps/StudyPanel.tsx', {
        '@/lib/study-activity': load('lib/study-activity.ts'),
        '@/components/style-course/CourseProgress': { useCourseProgress: () => ({completed:[]}) },
        '@/lib/knobly-pages': { KNOBLY_PAGES:{} },
    }).default;
    const markup = renderToStaticMarkup(React.createElement(Panel));
    assert.match(markup,/href="\/syllabus"/);
    assert.match(markup,/0 of 15 minutes/);
    assert.match(markup,/aria-pressed="true">15/);
});
test('weather has a day and night palette and the player is click-to-load with no duplicate active row', () => {
    const {VideoPanel,Weather} = load('components/apps/MediaPanel.tsx',{'@/lib/explore':load('lib/explore.ts')});
    const weather = time => renderToStaticMarkup(React.createElement(Weather, { time, sunrise:'06:33', sunset:'18:22', city:'Baraut', temp:'17°C', icon:'ph-cloud-rain' }));
    assert.match(weather('05:30'),/data-phase="night"/);
    assert.match(weather('06:40'),/data-phase="dawn"/);
    assert.match(weather('12:42'),/data-rain="true"/);
    const videos = [{ id:'one', title:'First' }, { id:'two', title:'Second', duration:'4:50' }];
    const {document} = parseHTML(renderToStaticMarkup(React.createElement(VideoPanel,{videos})));
    assert.equal(document.querySelectorAll('iframe').length,0);
    assert.equal(document.querySelectorAll('.kd-playlist button').length,1);
    assert.equal(document.querySelector('.kd-video-title h3').textContent,'First');
    assert.equal(document.querySelector('.kd-playlist small').textContent,'4:50');
});

const { readPreferences, orderApps, moveApp } = load('lib/launcher-order.ts');
test('layout restores supported views and cleans corrupt or duplicated preferences', () => {
    assert.equal(readPreferences('oops').layout, 'grid');
    assert.equal(readPreferences('null').layout, 'grid');
    assert.equal(readPreferences('{"layout":"wide"}').layout, 'grid');
    const pref = readPreferences(JSON.stringify({ layout: 'compact', pinned: ['a', 1, null, 'a'], order: { Main: ['b','b','a'], other: ['x'] }}));
    assert.equal(pref.layout, 'compact');
    assert.equal(pref.pinned.join(','), 'a');
    assert.equal(pref.order.Main.join(','), 'b,a');
    assert.equal(pref.order.other, undefined);
});

test('dragging preserves hidden slots, other categories and the boundary between pinned and unpinned apps', () => {
    const pref = readPreferences(JSON.stringify({ pinned: ['b','hidden','a'], order: { Main: ['c','missing','d'], CCC: ['d','c'] } }));
    const visible = ['b','a','c','d'];
    assert.equal(moveApp(pref, 'Main', visible, 'b', 'd'), pref);
    assert.equal(moveApp(pref, 'Main', visible, 'missing', 'd'), pref);
    const moved = moveApp(pref, 'Main', visible, 'c', 'd');
    assert.equal(moved.order.Main.join(','), 'd,missing,c');
    assert.equal(moved.order.CCC.join(','), 'd,c');
    assert.equal(moveApp(moved, 'Main', visible, 'a', 'b').pinned.join(','), 'a,hidden,b');
    assert.equal(pref.order.Main.join(','), 'c,missing,d');
});

test('pin priority survives alphabetical sort and new app additions', () => {
    const pref = readPreferences('{"layout":"list","pinned":["b","a"],"order":{"Main":["e","d"]}}');
    const apps = ['a','b','c','d','e'].map(id => ({id, name: id}));
    const ids = rows => rows.map(app => app.id).join(',');
    assert.equal(ids(orderApps(apps, pref, 'Main', true)), 'b,a,c,d,e');
    assert.equal(ids(orderApps(apps, pref, 'Main', false)), 'b,a,e,d,c');
    assert.equal(ids(apps), 'a,b,c,d,e');
    assert.equal(readPreferences(JSON.stringify(pref)).layout, 'list');
});

test('Quick Access preserves every study URL once, with one accessible label for each', () => {
    const src = readFileSync(new URL('../src/app/page.tsx',import.meta.url),'utf8');
    const links = [...src.split('const studyLinks = [')[1].split('];')[0].matchAll(/\['([^']+)', '([^']+)'\]/g)].map(match=>match.slice(1));
    assert.equal(links.length,12);
    links.push(['New course','/new-course']);
    const {Resources} = load('components/apps/Resources.tsx');
    const {document} = parseHTML(renderToStaticMarkup(React.createElement(Resources,{links})));
    assert.equal(document.querySelectorAll('nav section').length,3);
    assert.equal(document.querySelectorAll('nav a').length,links.length);
    for (const [label,path] of links) assert.equal(document.querySelector('a[href="'+path+'"]').textContent,label);
});

test('launch renders the wordmark without waiting for external services', () => {
    const Boot = load('components/layout/BootScreen.tsx',{'@/components/layout/LoadingView':load('components/layout/LoadingView.tsx')}).default;
    const markup = renderToStaticMarkup(React.createElement(Boot,{ready:false,animate:true}));
    const {document} = parseHTML(markup);
    assert.equal(document.querySelector('strong').textContent,'KNOBLY');
    assert.equal(document.querySelector('small').textContent,'0%');
    assert.equal(document.querySelectorAll('.kl-apps .kl-dot').length,12);
    assert.equal(document.querySelectorAll('img, iframe').length,0);
});

test('weather offers a manual location action and leaves it idle on first render', () => {
    const {Weather} = load('components/apps/MediaPanel.tsx');
    let requests = 0;
    const {document} = parseHTML(renderToStaticMarkup(React.createElement(Weather, {
        time:'06:30',date:'Saturday',city:'',temp:null,sunrise:'',sunset:'',icon:'ph-sun',locate(){ requests++; }
    })));
    assert.ok(document.querySelector('button[aria-label="Use my location for weather"]'));
    assert.equal(requests,0);
});

test('Bilingual search routes to actual lessons, tasks, quizzes and video IDs',()=>{
    const {destinations,searchItems}=load('lib/launcher-search.ts',{
        './knobly-pages':load('lib/knobly-pages.ts'),'./html-task-list':load('lib/html-task-list.ts')
    });
    const catalog=destinations([{id:'css',base:'/web-design/css',lessons:[{id:'display',title:'Display'}]}],
        [{id:'XIeiGNKMPt4',title:'Python For Loop Explained'}]);
    for(const [term,path] of [
        ['पायथन के प्रश्न','/python/lists#mcq'],['HTML Table Practical','/html/tasks/5.1'],
        ['Python loop','video:XIeiGNKMPt4'],['CCC Mock Test','/dashboard?course=ccc#tests'],
        ['css display','/web-design/css/learn/display'],['javascript calculator','/web-design/javascript/compiler?example=calculator']
    ]) assert.ok(searchItems(term,catalog).some(x=>x.link===path),term);
    assert.equal(searchItems('पायथन के प्रश्न',catalog)[0].link,'/python/lists#mcq');
    assert.equal(searchItems('unavailablexyz',catalog).length,0);
});
test('Focus calculator parses numbers without evaluating code',()=>{
    const {calculate}=load('components/apps/FocusKit.tsx');
    assert.equal(calculate('25 × 4'),'100');
    assert.equal(calculate('-2 - -3'),'1');
    assert.equal(calculate('1 / 0'),'Undefined');
    assert.match(calculate('alert(1)'),/Enter/);
});

test('Workspace uses AM/PM at midnight, noon, evenings and sunrise',()=>{
    const {Weather,clock12}=load('components/apps/MediaPanel.tsx');
    for(const [value,label] of [['00:00','12:00 AM'],['06:25','06:25 AM'],['12:10','12:10 PM'],['21:08','09:08 PM']])
        assert.equal(clock12(value).join(' '),label);
    const html=renderToStaticMarkup(React.createElement(Weather,{time:'21:08',date:'Friday',temp:'17°C',city:'New Delhi',icon:'ph-cloud',sunrise:'07:10',sunset:'17:34',chooseCity:()=>{}}));
    assert.match(html,/Default city/);assert.match(html,/05:34 PM/);assert.match(html,/New Delhi/);
});
test('Launcher displays only one button on each unlocked tile, even if pinned or saved',()=>{
    const Card=load('components/apps/AppCard.tsx',{
        './LauncherControls':{useVelocityTilt:()=>({})},
        './WorkspaceIcons':{Glyph:({children})=>children}
    }).default;
    const html=renderToStaticMarkup(React.createElement(Card,{app:{id:'security',name:'Cyber Security',link:'/cybersecurity',type:'Learn'},pinned:true,isFavourite:true}));
    const {document}=parseHTML(html);
    assert.equal(document.querySelectorAll('button').length,1);
    assert.equal(document.querySelector('button').getAttribute('aria-haspopup'),'menu');
    assert.equal(document.querySelector('.kw-heart,.kd-pin'),null);
});
test('Weather uses New Delhi without IP lookup and honours an explicit city',async()=>{
    const source=readFileSync(new URL('../src/app/api/weather/route.ts',import.meta.url),'utf8');
    const exports={},calls=[],env={};
    vm.runInNewContext(ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{
        exports,require:()=>({NextResponse:{json:d=>d}}),URL,URLSearchParams,AbortSignal,process:{env},
        fetch:async url=>{calls.push(new URL(url));return {ok:true,json:async()=>({current:{temperature_2m:17.6,weather_code:3}})};}
    });
    const get=query=>exports.GET({url:'http://localhost/api/weather'+query});
    const defaultCity=await get('');
    assert.equal(defaultCity.city,'New Delhi');assert.equal(defaultCity.temp,18);
    assert.equal(calls.length,1);assert.equal(calls[0].hostname,'api.open-meteo.com');
    assert.equal(calls[0].searchParams.get('latitude'),'28.6139');
    assert.equal((await get('?city=Baraut')).city,'Baraut');
    assert.equal((await get('?city=unknown')).city,'New Delhi');
    const post=(lat,lon)=>exports.POST({json:async()=>({lat,lon})});
    assert.equal((await post(91,70)).temp,null);
    assert.equal(calls.length,3);
    assert.equal((await post(28.6123,77.2137)).city,'My location');
    assert.equal(calls[3].searchParams.get('latitude'),'28.61');
    assert.equal(calls[3].searchParams.get('longitude'),'77.21');
    env.KNOBLY_LOCAL_PREVIEW='1';
    assert.equal((await post(29.113,77.274)).city,'Baraut');
    assert.equal(calls[4].searchParams.get('latitude'),'29.101');
    assert.equal((await post(0,0)).temp,null);
    assert.equal(calls.length,5);
});

test('Appearance offers four icon styles and three sizes with the current selections marked', () => {
    const {Appearance} = load('components/apps/LayoutControls.tsx', {
        '@/context/ThemeContext': { accents: [], useTheme: () => ({mode:'system'}) },
        './WorkspaceIcons': {},
    });
    for (const [iconMode, iconSize] of [['circular','medium'],['squircle','small'],['minimal','large'],['borderless','medium']]) {
        const chosen = [];
        const props = {iconMode,iconSize, chooseIcons: shape=>chosen.push(shape), chooseSize: size=>chosen.push(size)};
        const {document} = parseHTML(renderToStaticMarkup(React.createElement(Appearance,props)));
        const reset = document.querySelector('.kd-icon-defaults button');
        assert.equal(reset.hasAttribute('disabled'),iconMode === 'circular' && iconSize === 'medium');
        if (!reset.hasAttribute('disabled')) {
            const row = Appearance(props).props.children.find(x=>x.props.className === 'kd-icon-defaults');
            row.props.children.find(x=>x.type === 'button').props.onClick();
            assert.deepEqual(chosen,['circular','medium']);
        }
        for (const [group, total, selected] of [['App icons',4,iconMode],['Icon size',3,iconSize]]) {
            const controls = document.querySelector('[aria-label="'+group+'"]');
            assert.equal(controls.querySelectorAll('button').length,total);
            assert.deepEqual(Array.from(controls.querySelectorAll('[aria-pressed=true]'), b => b.textContent.toLowerCase()),[selected]);
        }
    }
});

test('Quick Access renders local logos and only shows recently used apps when available', () => {
    const {Resources} = load('components/apps/Resources.tsx');
    const links = [['HTML','/html'],['CSS','/web-design/css'],['JS','/web-design/javascript'],['Python','/python']];
    const render = used => parseHTML(renderToStaticMarkup(React.createElement(Resources,{links, used, launch:()=>{}}))).document;
    assert.equal(render([]).querySelector('.kd-recent-strip'),null);
    const page = render([{id:'aiweb',name:'AI Tools'}]);
    assert.equal(page.querySelector('.kd-recent-strip button').textContent,'AI Tools');
    assert.equal(page.querySelectorAll('nav img[src^="/knobly/icons/"]').length,4);
});
test('settings search matches English and Hindi, including developer and privacy',()=>{
    const {findSections, sections}=load('lib/workspace-settings.ts');
    assert.equal(sections.length,13);
    assert.equal(findSections('  Piyush Kundu  ')[0][0],'about');
    assert.equal(findSections('मौसम')[0][0],'region');
    assert.equal(findSections('privacy policy')[0][0],'privacy');
    assert.equal(findSections('आइकन')[0][0],'appearance');
    assert.equal(findSections('nonsense123').length,0);
});
test('settings safely restore valid device preferences and preserve study data on reset',()=>{
    const {readSettings,settingsKey,preferenceKeys,exportKeys}=load('lib/workspace-settings.ts');
    const values = new Map([[settingsKey,'bad data'],['knobly-motion','off']]);
    const read=()=>readSettings({getItem:k=>values.get(k)});
    assert.equal(read().motion,'reduced');
    values.set(settingsKey,JSON.stringify({motion:'smooth',font:'large',reminders:'24:99',badges:false,ai:'hi',voice:false}));
    assert.equal(read().motion,'smooth');
    assert.equal(read().font,'large');
    assert.equal(read().reminders,'');
    assert.equal(read().badges,false);
    assert.equal(read().ai,'hi');
    assert.equal(read().voice,false);
    for(const k of ['knobly-notes','kd-offline','knobly-study-v1:guest','knobly-favourites']){
        assert.ok(!preferenceKeys.includes(k));
        assert.ok(exportKeys().includes(k));
    }
    assert.ok(!exportKeys('abc').includes('knobly-study-v1:guest'));
    assert.ok(!exportKeys('abc').some(k=>/password|token|auth/i.test(k)));
});
test('account requests are authenticated before recording and never delete a user',async()=>{
    const path='app/api/account/deletion-request/route.ts';
    const denied={status:401};
    const {POST}=load(path,{
        '@/lib/user-api-auth':{authenticateUser:async()=>({response:denied})},
        '@/lib/firebase-admin':{getAdminDb(){throw Error('unexpected DB access');}},
        'firebase-admin/firestore':{},
    });
    assert.equal(await POST({}),denied);
});
test('About presents the creator story, learning goals and version history without an initials badge',()=>{
    const pkg=JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8'));
    const settings=load('lib/workspace-settings.ts');
    const {default: Settings}=load('components/apps/Settings.tsx',{
        '../../app/settings.css':{}, '../../../package.json':{default:pkg},
        '@/lib/study-activity':{}, '@/lib/workspace-settings':settings,
        './LauncherControls':{}, './StudyExperience':{}, './AppCard':{},
        './DesignHistory':load('components/apps/DesignHistory.tsx'),
    });
    const {document}=parseHTML(renderToStaticMarkup(React.createElement(Settings,{
        active:'about', settings:settings.defaults,
    })));
    const page=document.querySelector('article.ks-about');

    const versions=page.querySelector('.ks-info #design-history');
    assert.equal(versions.querySelector('dt').textContent,'Version history');
    assert.match(versions.querySelector('div.kh-release').textContent,/Version 2\.0\s*2027Current/);
    assert.match(versions.querySelector('button[aria-haspopup="dialog"]').textContent,/Version 1\.0\s*2026View preview/);
    assert.equal(versions.querySelectorAll('[aria-haspopup="dialog"]').length,1);
    assert.equal(versions.querySelectorAll('img').length,0);
    assert.doesNotMatch(page.textContent,/Compare|Evolution of Knobly|v0\.1\.0/);
    assert.ok(page.querySelector('.kh-dialog button[aria-label="Zoom in"]'));
    assert.ok(page.querySelector('.kh-dialog button[aria-label="Close preview"]'));
    assert.equal(page.querySelector('h3#creator-name').textContent,'Piyush Kundu');
    assert.match(page.querySelector('.ks-founder').textContent,/NIELIT O Level and A Level/);
    assert.doesNotMatch(page.textContent,/\bPK\b/);
    assert.equal(page.querySelectorAll('.ks-founder img, .ks-tags, .ks-initials').length,0);
    assert.match(page.querySelector('blockquote').textContent,/experiment, practise/);
    assert.equal(page.querySelector('.ks-channel').getAttribute('href'),'https://www.youtube.com/@knobly1');
    assert.deepEqual(Array.from(page.querySelectorAll('h4'),n=>n.textContent),['Learn','Practice','Grow']);
    assert.deepEqual(Array.from(page.querySelectorAll('.ks-about-link'),n=>n.textContent.trim()),['Privacy policy','Terms & conditions','Help & support']);
});

test('single-key shortcuts respect typing, modifiers, app focus and the saved switch',()=>{
    const {workspaceShortcut,settingsKey,readSettings}=load('lib/workspace-settings.ts');
    const run=(key,extra={},enabled=true)=>workspaceShortcut({key,...extra},enabled);
    assert.equal(run('K'),'search');
    assert.equal(run('s'),'settings');
    assert.equal(run('h'),'home');
    const {document}=parseHTML('<main><input><textarea></textarea><select></select><div role="textbox"><span></span></div><button class="kw-app-open"></button></main>');
    assert.equal(run('m'),undefined);
    assert.equal(run('m',{target:document.querySelector('button')}),'options');
    for(const key of ['k','s','h','m']){
        for(const target of [...document.querySelectorAll('input,textarea,select,span'),{isContentEditable:true}]){
            assert.equal(run(key,{target}),undefined);
        }
        for(const prop of ['isComposing','repeat','defaultPrevented','shiftKey','altKey']){
            assert.equal(run(key,{[prop]:true}),undefined);
        }
        assert.equal(run(key,{},false),undefined);
    }
    assert.equal(run('s',{ctrlKey:true}),undefined);
    assert.equal(run('h',{metaKey:true}),undefined);
    for(const prop of ['ctrlKey','metaKey']){
        assert.equal(run('k',{[prop]:true},false),'search');
        assert.equal(run(',',{[prop]:true},false),'settings');
    }
    assert.equal(readSettings({getItem:()=>null}).singleKeys,true);
    assert.equal(readSettings({getItem:k=>k===settingsKey?'{"singleKeys":false}':null}).singleKeys,false);
});

test('keyboard guide separates each key and shows alternatives when single keys are off',()=>{
    const settings=load('lib/workspace-settings.ts');
    const {default:Settings}=load('components/apps/Settings.tsx',{
        '../../app/settings.css':{}, '../../../package.json':{default:{version:'test'}},
        '@/lib/study-activity':{}, '@/lib/workspace-settings':settings,
        './LauncherControls':{}, './StudyExperience':{}, './AppCard':{},
    });
    const panel=singleKeys=>parseHTML(renderToStaticMarkup(React.createElement(Settings,{
        active:'shortcuts',settings:{...settings.defaults,singleKeys},
    }))).document.querySelector('.ks-keys');
    const keys=node=>Array.from(node.querySelectorAll('kbd'),key=>key.textContent);
    assert.deepEqual(keys(panel(true)),['K','S','H','M','Esc','Tab','Shift','Tab','Enter']);
    assert.deepEqual(keys(panel(false)),['Ctrl','K','Ctrl','Comma','Shift','F10','Esc','Tab','Shift','Tab','Enter']);
    assert.equal(panel(false).querySelector('[role=switch]').getAttribute('aria-checked'),'false');
});

test('All settings restores the category button instead of opening mobile search',async t=>{
    const {window,document}=parseHTML('<html><body><main></main></body></html>');
    const original={window:globalThis.window,document:globalThis.document,IS_REACT_ACT_ENVIRONMENT:globalThis.IS_REACT_ACT_ENVIRONMENT};
    Object.assign(globalThis,{window,document,IS_REACT_ACT_ENVIRONMENT:true});
    const {createRoot}=await import('react-dom/client');
    const root=createRoot(document.querySelector('main'));
    t.after(async()=>{
        await React.act(async()=>root.unmount());
        Object.assign(globalThis,original);
    });
    const settings=load('lib/workspace-settings.ts');
    const {default:Settings}=load('components/apps/Settings.tsx',{
        '../../app/settings.css':{}, '../../../package.json':{default:{version:'1'}},
        '@/lib/workspace-settings':settings, '@/lib/study-activity':{},
        './LauncherControls':{}, './StudyExperience':{}, './AppCard':{},
    },{requestAnimationFrame:fn=>fn(),clearTimeout});
    function Page(){
        const [active,choose]=React.useState('');
        return React.createElement(Settings,{active,choose,settings:settings.defaults});
    }
    await React.act(async()=>root.render(React.createElement(Page)));
    const click=button=>React.act(async()=>button.dispatchEvent(new window.Event('click',{bubbles:true})));
    const focused=[];
    document.querySelector('.ks-find input').focus=()=>focused.push('search');
    for(const name of ['My profile','Appearance']){
        const button=document.querySelector('.ks-scroll button[aria-label="'+name+'"]');
        button.focus=()=>focused.push(name);
        await click(button);
        await click(document.querySelector('.ks-back'));
    }
    assert.deepEqual(focused,['My profile','Appearance']);
});
