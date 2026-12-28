'use client';

import '../../app/settings.css';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowRight, CornerDownLeft, Ellipsis, Settings2, BookOpen, CodeXml, Rocket, Heart, ArrowLeft, ArrowUpRight, Bell, Bot, Check, ChevronRight, CircleHelp, GraduationCap, HardDrive,
    House, Info, Keyboard, Languages, Palette, Search, ShieldCheck, UserRound, Volume2, X, Youtube } from 'lucide-react';
import type { User } from 'firebase/auth';
import type { KnoblyApp } from '@/types/app';
import type { Layout } from '@/lib/launcher-order';
import { updateStudent } from './StudentSync';
import { readLog, studyKey, studyDay } from '@/lib/study-activity';
import { cities, exportKeys, findSections, preferenceKeys, sections, type Preferences } from '@/lib/workspace-settings';
import pkg from '../../../package.json';
import { ClearRecent } from './LauncherControls';
import { InstallKnobly } from './StudyExperience';
import DesignHistory from './DesignHistory';
import { AppIcon } from './AppCard';

const {version}=pkg;
const icons = [UserRound,Palette,House,Volume2,GraduationCap,Bot,Bell,Languages,ShieldCheck,HardDrive,Keyboard,CircleHelp,Info];
const groupNames:Record<string,string> = {profile:'Personal', learning:'Study',privacy:'Data & privacy',shortcuts:'Support'};
const channel='https://www.youtube.com/@knobly1';
type Props = {
    active:string; choose:(section:string)=>void; children:ReactNode; settings:Preferences;
    update:(p:Partial<Preferences>)=>void; user:User|null; notice:(s:string)=>void;
    location:string; chooseCity:(city:string)=>void; locate:()=>void; status:string;
    layout:Layout; changeLayout:(layout:Layout)=>void; apps:Record<string,KnoblyApp[]>;
    hidden:Set<string>; toggleApp:(app:KnoblyApp)=>void; openStats:()=>void;
    clicks:boolean; sound:(yes:boolean)=>void; clearApps:()=>void;
};

function Row({title, hint, children}:{title:string;hint?:string;children:ReactNode}) {
    return <div className="ks-row"><div><strong>{title}</strong>{hint && <p>{hint}</p>}</div>{children}</div>;
}
function Toggle({label,on,change}:{label:string;on:boolean;change:(on:boolean)=>void}) {
    return <button type="button" role="switch" aria-label={label} aria-checked={on} className="ks-toggle" onClick={()=>change(!on)}><span/></button>;
}
function Options({label,values,value,change}:{label:string;values:string[][];value:string;change:(v:string)=>void}) {
    return <div role="group" className="ks-options" aria-label={label}>{values.map(([v,text])=>
        <button type="button" key={v} aria-pressed={value===v} onClick={()=>change(v)}>{text}</button>)}</div>;
}
function Confirm({title,hint,action}:{title:string;hint:string;action:()=>void}){
    const [pending,set]=useState(false);
    return <Row title={title} hint={hint}>{pending?<div className="ks-confirm">
        <ClearRecent label={title} onClear={()=>{set(false);action();}}/>
        <button type="button" onClick={()=>set(false)}>Cancel</button>
    </div>:<button className="ks-danger" onClick={()=>set(true)}>{title}</button>}</Row>;
}

function KeyCombo({keys}:{keys:string[]}) {
    return <span className="ks-combo">{keys.map((key,i)=>
        <span key={key}>{i>0 && <span className="ks-plus">+</span>}<kbd>{key}</kbd></span>
    )}</span>;
}

function ShortcutList({enabled, change}:{enabled:boolean;change:(value:boolean)=>void}) {
    const [modifier,setModifier]=useState('Ctrl');
    useEffect(()=>{
        if (/Mac|iPhone|iPad/.test(navigator.platform)) setModifier('Cmd');
    },[]);
    type Shortcut = [typeof Search,string,string[],string?];
    const navigation: Shortcut[] = [
        [Search,'Search courses',enabled?['K']:[modifier,'K']],
        [Settings2,'Open settings',enabled?['S']:[modifier,'Comma']],
        ...(enabled ? [[House,'Go home',['H']] as Shortcut] : []),
        [Ellipsis,'App options',enabled?['M']:['Shift','F10'],'Use Tab to focus an app first.'],
    ];
    const controls: Shortcut[] = [
        [X,'Close a menu or stop arranging',['Esc']],
        [ArrowRight,'Next item',['Tab']],
        [ArrowLeft,'Previous item',['Shift','Tab']],
        [CornerDownLeft,'Open the selected item',['Enter']],
    ];
    return <div className="ks-keys">
        <div className="ks-keys-pref">
            <div><strong>Single-key shortcuts</strong><p>These pause while you type.</p></div>
            <Toggle label="Single-key shortcuts" on={enabled} change={change}/>
        </div>
        {[navigation,controls].map((rows,index)=><section key={index} aria-labelledby={'keys-'+index}>
            <h3 id={'keys-'+index}>{index?'Keyboard controls':'Quick actions'}</h3>
            <dl>{rows.map(([Icon,label,keys,hint])=><div key={label}>
                <dt><Icon size={18} aria-hidden/><span>{label}{hint && <small>{hint}</small>}</span></dt>
                <dd><KeyCombo keys={keys}/></dd>
            </div>)}</dl>
        </section>)}
    </div>;
}

export default function Settings(p:Props) {
    const {active,choose,settings:s,update,notice}=p;
    const id=active||'appearance';
    const [termsFirst,setTermsFirst]=useState(false);
    const current=sections.find(row=>row[0]===id) || sections[1];
    const [query,search]=useState('');
    const matches=findSections(query);
    const field=useRef<HTMLInputElement>(null);
    const heading=useRef<HTMLHeadingElement>(null);
    const selectedRow=useRef<HTMLButtonElement>(null);
    const [saved,mark]=useState(false);
    const timer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
    useEffect(()=>()=>clearTimeout(timer.current),[]);
    function savedFeedback(e:React.MouseEvent|React.ChangeEvent) {
        const el=e.target as HTMLElement;
        if (el.closest('.kp,.kh') || el.closest('form') || !el.closest('button[aria-pressed],[role=switch],select,input:not([type=password])') || el.closest('.ks-privacy')) return;
        try {localStorage.getItem('knobly-icons');}catch{return;}
        mark(true); clearTimeout(timer.current);
        timer.current=setTimeout(()=>mark(false),1600);
    }
    function navigate(next:string) {
        // Capture the row before clearing active. Focusing the search field opens the mobile keyboard.
        const previous=selectedRow.current;
        setTermsFirst(next==='terms');
        search('');choose(next==='terms'?'privacy':next);mark(false);
        requestAnimationFrame(()=>{
            if(next) heading.current?.focus({preventScroll:true});
            else previous?.focus();
        });
    }
    return <section className="ks" aria-label="Settings" data-open={!!active}>
        <nav aria-label="Settings categories" className="ks-nav">
            <div className="ks-find"><Search size={17}/><input ref={field} type="search" aria-label="Search settings"
                enterKeyHint="search" placeholder="Search settings" value={query} onChange={e=>search(e.target.value)}
                onKeyDown={e=>{
                    if(e.key==='Escape')search('');
                    if(e.key==='Enter'&&!e.nativeEvent.isComposing&&matches[0]){e.preventDefault();navigate(matches[0][0]);}
                }}/>{query && <button aria-label="Clear search" onClick={()=>{search('');field.current?.focus();}}><X size={15}/></button>}</div>
            <div className="ks-scroll">
                {matches.map(section=>{
                    const [key,label,desc]=section;
                    const Icon=icons[sections.indexOf(section)];
                    return <div key={key}>
                        {!query && groupNames[key] && <h3>{groupNames[key]}</h3>}
                        <button ref={key===id?selectedRow:null} type="button" aria-label={label} aria-current={key===id?'page':undefined} onClick={()=>navigate(key)}>
                            <Icon size={18} strokeWidth={1.8}/><span>{label}{query && <small>{desc}</small>}</span><ChevronRight size={14}/>
                        </button>
                    </div>;
                })}
                {!matches.length&&<p role="status">No settings found. Try “icons”, “मौसम” or “privacy”.</p>}
            </div>
        </nav>
        <div key={id} className="ks-detail" data-section={id} onClick={savedFeedback} onChange={savedFeedback}>
            <button className="ks-back" onClick={()=>navigate('')}><ArrowLeft size={16}/> All settings</button>
            <header><div><h2 ref={heading} tabIndex={-1}>{current[1]}</h2><p>{current[2]}</p></div>
                <span role="status">{saved&&<><Check size={15}/> Saved</>}</span></header>
            {p.children}
            {id==='apps' && <HomePanel {...p}/>}
            {id==='motion' && <>
                <h3>Visual effects</h3>
                <div className="ks-modes">{[
                    ['auto','Automatic','Adjust motion to this device and its data saver setting.'],
                    ['smooth','Smooth','Use full transitions and character reactions.'],
                    ['performance','Performance','Keep short transitions and simplify effects.'],
                    ['battery','Battery saver','Pause motion and reduce decorative effects.'],
                    ['reduced','Reduce motion','Switch views without animation.'],
                ].map(([v,title,hint])=><button key={v} aria-pressed={v===s.motion} onClick={()=>update({motion:v})}>
                    <span><strong>{title}</strong><small>{hint}</small></span><i>{v===s.motion&&<Check size={13}/>}</i>
                </button>)}</div>
                <p>Your device’s reduced motion preference takes priority.</p>
                <Row title="Soft click sounds"><Toggle label="Soft click sounds" on={p.clicks} change={p.sound}/></Row>
            </>}
            {id==='learning' && <Learning {...p}/>}
            {id==='ai' && <>
                <Row title="Reply & voice language" hint="Auto follows the question and browser language.">
                    <Options label="AI language" value={s.ai} values={[[ 'auto','Auto'],['hi','हिन्दी'],['en','English']]} change={ai=>update({ai})}/></Row>
                <Row title="Voice input" hint="Show the microphone in chat. Recording starts only when you select it.">
                    <Toggle label="Voice input" on={s.voice} change={voice=>update({voice})}/></Row>
                <Confirm title="Clear chat" hint="Discard the open conversation, including any draft, on this page."
                    action={()=>{window.dispatchEvent(new Event('knobly-clear-chat'));notice('Chat cleared');}}/>
            </>}
            {id==='notifications' && <>
                <Row title="Activity indicator" hint="Show a dot on the bell for new activity.">
                    <Toggle label="Activity indicator" on={s.badges} change={badges=>update({badges})}/></Row>
                <Row title="Daily study reminder" hint="An in-app reminder appears once a day while this dashboard is visible.">
                    <Toggle label="Daily study reminder" on={!!s.reminders} change={on=>update({reminders:on?'18:00':''})}/></Row>
                {s.reminders && <Row title="Reminder time" hint="Uses your device’s local time.">
                    <input type="time" aria-label="Reminder time" value={s.reminders} onChange={e=>{if(e.target.value)update({reminders:e.target.value});}}/></Row>}
            </>}
            {id==='region' && <>
                <Row title="Reading tools" hint="Preferred language for bilingual lesson tools.">
                    <Options label="Reading language" value={s.hindi?'hi':'en'} values={[[ 'en','English'],['hi','हिन्दी']]} change={v=>update({hindi:v==='hi'})}/></Row>
                <Row title="Clock format"><Options label="Clock format" value={s.time} values={[[ '12','12 hour'],['24','24 hour']]} change={time=>update({time})}/></Row>
                <Row title="Weather city" hint="New Delhi is the default when location is unavailable.">
                    <select aria-label="Select weather city" value={p.location} onChange={e=>p.chooseCity(e.target.value)}>{cities.map(c=><option key={c}>{c}</option>)}</select></Row>
                <Row title="Use my location" hint={p.status||'Ask this browser for location access once.'}><button onClick={p.locate}>Locate</button></Row>
            </>}
            {id==='privacy' && <Privacy {...p} termsFirst={termsFirst}/>}
            {id==='storage' && <StoragePanel notice={notice}/>}
            {id==='shortcuts' && <ShortcutList enabled={s.singleKeys} change={singleKeys=>update({singleKeys})}/>}
            {id==='help' && <Help/>}
            {id==='about' && <About open={navigate}/>}
        </div>
    </section>;
}

function HomePanel(p:Props) {
    return <>
        <Row title="App layout"><Options label="App layout" value={p.layout}
            values={[[ 'grid','Grid'],['compact','Compact'],['list','List']]} change={v=>p.changeLayout(v as Layout)}/></Row>
        <Row title="Quick Access" hint="Show shortcuts and recently used items below your apps.">
            <Toggle label="Quick Access" on={p.settings.quick} change={quick=>p.update({quick})}/></Row>
        {Object.entries(p.apps).map(([category,apps])=><div key={category}><h3>{category==='OLevel'?'O Level':category} apps</h3>
            <div className="ks-apps">{apps.map(app=><div key={app.id}>
                <AppIcon app={app}/><strong>{app.name}</strong>
                <Toggle label={'Show '+app.name} on={!p.hidden.has(app.id||app.name)} change={()=>p.toggleApp(app)}/>
            </div>)}</div></div>)}
    </>;
}
function Learning({user,openStats,notice}:Props) {
    const key=studyKey(user?.uid);
    const [log,set]=useState(()=>readLog(key));
    useEffect(()=>{
        const refresh=()=>set(readLog(key));
        refresh();
        window.addEventListener('knobly-sync-status',refresh);
        return ()=>window.removeEventListener('knobly-sync-status',refresh);
    },[key]);
    const minutes=Math.floor((log.days[studyDay(new Date())]||0)/60);
    return <>
        <h3>Daily goal</h3>
        <p>{minutes} of {log.goal} minutes studied today</p>
        <progress value={Math.min(minutes,log.goal)} max={log.goal}/>
        <Options label="Goal in minutes" value={String(log.goal)} values={[5,10,15,20,30,45,60].map(x=>[String(x),x+' min'])}
            change={v=>{const next={...readLog(key),goal:Number(v)};try{localStorage.setItem(key,JSON.stringify(next));if(user)updateStudent(user.uid,{goal:next.goal});set(next);}catch{notice('Could not save goal');}}}/>
        <Row title="Learning progress" hint="See your streak, activity and recent apps."><button onClick={openStats}>Open activity</button></Row>
    </>;
}

function Privacy({user,notice,clearApps,termsFirst}:Props & {termsFirst:boolean}) {
    const [analytics,allow]=useState(false);
    const [request,pending]=useState('');
    useEffect(()=>{try{allow(localStorage.getItem('knobly-analytics')==='yes');}catch{}},[]);
    function clear(keys:string[],done?:()=>void) {
        try {
            keys.forEach(key=>localStorage.removeItem(key));
            done?.(); notice('Cleared from this browser');
        } catch {notice('Browser storage unavailable');}
    }
    function download(){
        try {
            const data=Object.fromEntries(exportKeys(user?.uid).filter(key=>localStorage.getItem(key)!==null).map(key=>{
                const raw=localStorage.getItem(key)!;
                try {return [key,JSON.parse(raw)];}catch{return [key,raw];}
            }));
            const link=document.createElement('a');
            link.download='knobly-local-data.json';
            link.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
            link.click(); setTimeout(()=>URL.revokeObjectURL(link.href),2000);
        } catch {notice('Could not export browser data');}
    }
    async function requestDeletion(){
        if(!user || request==='Sending…')return;
        pending('Sending…');
        try{
            const res=await fetch('/api/account/deletion-request',{method:'POST',headers:{Authorization:'Bearer '+await user.getIdToken()}});
            if(!res.ok || !(await res.json()).received) throw Error();
            pending('Request received for review. Your account is still active.');
        }catch{pending('Request failed. Sign in again and retry.');}
    }
    return <div className="ks-privacy">
        <details open={!termsFirst}><summary>Privacy policy</summary>
            <p>This browser stores your settings, recent activity, notes, bookmarks, study progress, video positions and saved lessons. People sharing the browser may see them.</p>
            <p>Firebase handles sign-in and account records. Online practice may save test attempts and results to your account. YouTube videos and their thumbnails may send a request to YouTube.</p>
            <p>Locate uses your permission for a forecast. Online weather requests can send rounded coordinates to Open-Meteo. Voice input may use the browser’s speech service. AI providers may receive your questions, conversation context and current lesson. Keep personal details out of prompts.</p>
            <p>Chat messages stay in the open page until cleared or reloaded. Clearing local data does not erase records held by service providers. For support, use Help and avoid posting private information.</p>
        </details>
        <details open={termsFirst}><summary>Terms of use</summary><p>Use Knobly for learning and practice. Keep your login private, respect others’ work and avoid disrupting the service. Check exam requirements with NIELIT and verify AI answers before relying on them. External resources follow their own terms.</p></details>
        <h3>Cookies & permissions</h3>
        <Row title="Optional analytics" hint="Allow Google Analytics on the live site. Essential sign-in storage stays available.">
            <Toggle label="Optional analytics" on={analytics} change={yes=>{
                try{
                    localStorage.setItem('knobly-analytics',yes?'yes':'no');allow(yes);
                    window.dispatchEvent(new Event('knobly-analytics'));
                    notice('Analytics preference saved');
                }catch{notice('Could not save this preference');}
            }}/></Row>
        <Row title="Location & microphone" hint="Use the site controls beside the address bar to allow or revoke access. Location is requested via Locate and speech via the mic."><ShieldCheck size={21}/></Row>
        <h3>Personal data</h3>
        <Row title="Export local data" hint="JSON with preferences, recent activity, notes, saved lessons and study totals from this browser. Keep this file private."><button onClick={download}>Export JSON</button></Row>
        <Confirm title="Clear searches" hint="Remove recent course searches." action={()=>clear(['knobly-search-recent'])}/>
        <Confirm title="Clear recent activity" hint="Remove recent apps and lesson links. Study progress stays saved."
            action={()=>clear(['knobly-recent-apps','kd-chapters','knobly-unread'],clearApps)}/>
        <Confirm title="Reset settings" hint="Restore interface, layout, analytics and weather defaults. Reload the page. Your notes, favourites and study records stay saved."
            action={()=>clear([...preferenceKeys,'knobly-avatar:'+(user?.uid||'guest')],()=>{
                try {sessionStorage.removeItem('knobly-active-nav');}catch{}
                window.location.reload();
            })}/>
        {user && <><Confirm title="Request account deletion" hint="Send your signed-in account ID for manual review. This does not immediately erase your account." action={requestDeletion}/>
            <p role="status">{request}</p></>}
    </div>;
}

function StoragePanel({notice}:Pick<Props,'notice'>) {
    const [entries,set]=useState<[string,string][]>([]);
    const [volume,size]=useState(0);
    useEffect(()=>{
        try {
            const raw=localStorage.getItem('kd-offline')||'{}';
            const items=JSON.parse(raw);
            set(Object.entries(items).map(([k,v])=>[k,String((v as {title?:string})?.title||k)]));
            size(new Blob([raw]).size);
        }catch{notice('Could not read offline lessons');}
    },[notice]);
    return <>
        <Row title={entries.length+' saved lessons'} hint={entries.length?(volume/1024).toFixed(1)+' KB in this browser':'Save a chapter from Reading tools to keep a text copy here.'}>
            <a href="/study-offline.html">Open notebook</a></Row>
        {entries.map(([path,title])=><div className="ks-file" key={path}>{title}</div>)}
        {!!entries.length&&<Confirm title="Remove saved lessons" hint="Delete all offline text copies in this browser." action={()=>{
            try{localStorage.removeItem('kd-offline');set([]);notice('Offline copies removed');}catch{notice('Could not remove saved lessons');}
        }}/>}
        <Confirm title="Clear notebook cache" hint="Removes cached notebook files. Reopen the notebook online before using it offline again."
            action={async()=>{try{
                const keys=(await caches.keys()).filter(k=>k.startsWith('knobly-notebook-'));
                await Promise.all(keys.map(k=>caches.delete(k))); notice('Notebook cache cleared');
            }catch{notice('Cache storage is unavailable');}}}/>
        <InstallKnobly/>
    </>;
}
function Help(){
    const [description,write]=useState('');
    const [copied,status]=useState('');
    return <>
        {[
            ['How do I save an app?','Right-click an app or press and hold on mobile. Choose Favourite or Pin.'],
            ['Where are my settings saved?','Your choices are saved automatically in this browser. Use the same browser profile to see them next time.'],
            ['How do I change the icons?','Select Appearance and choose a style and size. Reset icons restores Circular and Medium.'],
            ['How do I study offline?','Open a supported lesson, select Reading tools and save the lesson. Open the offline notebook before disconnecting.'],
        ].map(([question,answer])=><details key={question}><summary>{question}</summary><p>{answer}</p></details>)}
        <h3>Report an issue or share feedback</h3>
        <p>Describe what happened. Copy your message and share it with Knobly via the YouTube channel. Comments are public, so leave out account and personal details.</p>
        <textarea aria-label="Feedback" maxLength={1500} value={description} onChange={e=>{write(e.target.value);status('');}} placeholder="What were you trying to do?"/>
        <div className="ks-actions"><button disabled={!description.trim()} onClick={async()=>{
            try{await navigator.clipboard.writeText('Knobly Web v'+version+' · '+description);status('Copied');}
            catch{status('Select and copy your text manually');}
        }}>{copied||'Copy report'}</button>
        <a href={channel} target="_blank" rel="noreferrer">Knobly on YouTube <ArrowUpRight size={15}/></a></div>
    </>;
}
function About({open}:{open:(id:string)=>void}){
    const [message,show]=useState('');
    async function check(){
        show('Checking…');
        try{
            const result=await fetch('/api/version',{cache:'no-store',signal:AbortSignal.timeout(8000)});
            if(!result.ok)throw Error();
            const data=await result.json();
            if(typeof data.version!=='string')throw Error();
            show(data.version===version?'This site is running the current version.':'Version '+data.version+' is available. Reload to update.');
        }catch{show('Update check unavailable in this preview or while offline.');}
    }
    return <article className="ks-about">
        <div className="ks-intro">
            <div className="ks-wordmark"><img src="/knobly/app-192.png" alt="" width="38" height="38"/>KNOBLY</div>
            <h3>Making computer education simple &amp; accessible.</h3>
            <p>Knobly helps students learn computer science and programming through practice. You can follow a lesson, try the code in your browser and check your understanding with a mock test.</p>
            <p>Explore NIELIT O Level and CCC study materials, revision notes, coding labs and AI-assisted explanations in one place.</p>
        </div>

        <section className="ks-founder" aria-labelledby="creator-name">
            <span className="ks-eyebrow">Meet the creator</span>
            <h3 id="creator-name">Piyush Kundu</h3>
            <p className="ks-role">Founder, Developer &amp; Computer Educator</p>
            <p>I’m Piyush Kundu, a computer educator and the developer behind Knobly. My background includes NIELIT O Level and A Level, along with experience in programming and web development.</p>
            <p>Teaching has shown me how different it can feel to follow an example in class and then write a program on your own. I built Knobly to help students take that next step.</p>
            <p>My goal is to give every student a place to work at their own pace, try different solutions and learn from mistakes.</p>
            <figure>
                <blockquote>“I believe technology is best understood when you have the opportunity to experiment, practise and create something yourself.”</blockquote>
                <figcaption>— Piyush Kundu</figcaption>
            </figure>
            <a className="ks-channel" href={channel} target="_blank" rel="noopener noreferrer">
                <Youtube size={19} aria-hidden/> Visit Knobly on YouTube <ArrowUpRight size={15} aria-hidden/>
            </a>
        </section>

        <section aria-labelledby="vision-title">
            <h3 id="vision-title">Our vision</h3>
            <div className="ks-vision">
                <div><BookOpen aria-hidden/><h4>Learn</h4><p>Understand a concept through clear explanations and examples.</p></div>
                <div><CodeXml aria-hidden/><h4>Practice</h4><p>Write code, change the inputs and see how the result changes.</p></div>
                <div><Rocket aria-hidden/><h4>Grow</h4><p>Use practice tests to find what needs another look and track progress.</p></div>
            </div>
        </section>

        <section aria-labelledby="app-info">
            <h3 id="app-info">Application information</h3>
            <dl className="ks-info">
                <div><dt>Application</dt><dd>Knobly Web</dd></div>
                <DesignHistory/>
                <div><dt>Developed by</dt><dd>Piyush Kundu</dd></div>
                <div><dt>Platform</dt><dd>Web application</dd></div>
                <div><dt>Country</dt><dd>India</dd></div>
            </dl>
            <Row title="Updates"><button type="button" disabled={message==='Checking…'} onClick={check}>Check for updates</button></Row>
            <p role="status" aria-live="polite">{message}</p>
            <details><summary>What’s new</summary>
                <p><strong>Version 2.0 · 2027</strong><br/>Searchable settings, icon previews, study reminders and privacy controls.</p>
                <p><strong>15 Dec 2026</strong><br/>JavaScript lessons with interactive examples, Hindi notes and practice exercises.</p>
            </details>
            <button className="ks-about-link" onClick={()=>open('privacy')}>Privacy policy <ChevronRight size={16}/></button>
            <button className="ks-about-link" onClick={()=>open('terms')}>Terms &amp; conditions <ChevronRight size={16}/></button>
            <details><summary>Third-party licences</summary>
                <p><a href="/knobly/icons/FLUENT-LICENSE.txt">Microsoft Fluent Emoji</a> · <a href="/knobly/icons/DEVICON-LICENSE.txt">Devicon</a> · <a href="https://lucide.dev/license" target="_blank" rel="noreferrer">Lucide</a></p>
            </details>
            <button className="ks-about-link" onClick={()=>open('help')}>Help &amp; support <ChevronRight size={16}/></button>
        </section>
        <footer>
            <strong>Designed &amp; Developed by Piyush Kundu</strong>
            <span>Made with <Heart size={13} fill="currentColor" aria-label="love" role="img"/> in India</span>
            <span>© {new Date().getFullYear()} Knobly Web. All rights reserved.</span>
        </footer>
    </article>;
}
