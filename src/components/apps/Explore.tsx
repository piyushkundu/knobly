'use client';

import LoadingView from '@/components/layout/LoadingView';
import {useEffect,useRef,useState} from 'react';
import {ArrowLeft,ArrowRight,Bookmark,BookOpen,ChevronDown,ChevronLeft,ChevronRight,CircleCheck,Check,Compass,ExternalLink,GraduationCap,Languages,ListVideo,Maximize2,Minimize2,NotebookPen,Play,Search,SkipForward,Sparkles,Timer,Trash2,Youtube} from 'lucide-react';
import {channelUrl,courses,latestCourses,type ExploreLaunch,findLessons,finished,freshJournal,hindiPicks,picks,readJournal,readProgress,timeLabel,type Lesson,type Course,type Progress,type Journal} from '@/lib/explore';
import {playerAPI,type Player} from './MediaPanel';
import {Challenge,Valley} from './ExploreScene';
import './explore.css';

const tabs=['For you','Courses','हिंदी','English','Observation','Mind','Great minds','World','Saved'] as const;
type Tab=typeof tabs[number];
type Choice={lesson:Lesson;course?:Course};
function Thumb({video,cover}:{video:Lesson;cover?:string}){
    const [broken,fail]=useState('');
    const [loaded,show]=useState('');
    const source=cover||'https://i.ytimg.com/vi/'+video.id+'/mqdefault.jpg';
    return <span className="kx-thumb">
        <b>{video.topic||'Knobly'}</b>
        {broken!==video.id&&<>
            {loaded!==source&&<i className="kl-image" aria-hidden="true"/>}
            <img key={source} src={source} alt="" loading="lazy" onLoad={()=>show(source)} onError={()=>fail(video.id)}/>
        </>}
    </span>;
}
function duration(course:Course){
    if(course.items.some(l=>!l.minutes))return '';
    const minutes=course.items.reduce((n,l)=>n+(l.minutes||0),0);
    return ' · ≈ '+(minutes>=60?Math.floor(minutes/60)+'h ':'')+(minutes%60?minutes%60+'m':'');
}
function Shelf({title,more,children}:{title:string;more?:()=>void;children:React.ReactNode}){
    const rail=useRef<HTMLDivElement>(null);
    const shift=(by:number)=>rail.current?.scrollBy({left:by*(rail.current.clientWidth+16),behavior:rail.current?.closest('[data-motion=false]') || matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
    return <section className="kx-shelf" aria-label={title}>
        <div className="kx-titles"><h2>{title}</h2>{more&&<>
            <button className="kx-text" onClick={more}>View all <ArrowRight size={15}/></button>
            <button aria-label={'Previous '+title} onClick={()=>shift(-1)}><ChevronLeft size={17}/></button>
            <button aria-label={'Next '+title} onClick={()=>shift(1)}><ChevronRight size={17}/></button>
        </>}</div>
        <div className={more?'kx-strip':'kx-grid'} ref={rail}>{children}</div>
    </section>;
}

function dayNumber(){
    const now=new Date();
    return Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())/86400000;
}
export default function Explore({uid,initial,videos,launch,animate=false}:{animate?:boolean;launch?:ExploreLaunch;uid?:string;initial:string;videos:Lesson[]}){
    const identity=uid||'guest';
    const videoKey='knobly-videos-v1:'+identity;
    const journalKey='knobly-explore-v1:'+identity;
    const [catalog,setCatalog]=useState(courses);
    const [progress,setProgress]=useState<Progress>({positions:{}});
    const [journal,setJournal]=useState<Journal>(freshJournal);
    const [notice,warn]=useState('');
    const [tab,setTab]=useState<Tab>('For you');
    const [query,search]=useState('');
    const [expanded,expand]=useState(false);
    const [game,challenge]=useState(!!launch && 'challenge' in launch);
    const [restored,restore]=useState(false);
    const [today,setToday]=useState(dayNumber);
    const [choice,select]=useState<Choice|undefined>(()=>{
        if(launch && 'lesson' in launch)return launch;
        const lesson=videos.find(l=>l.id===initial);
        if(lesson)return {lesson,course:courses.find(c=>c.items.some(l=>l.id===lesson.id))};
    });
    const [wide,theatre]=useState(false);
    const scroller=useRef<HTMLDivElement>(null);
    const returnTo=useRef(0);
    const record=useRef<Progress>({positions:{}});
    const currentJournal=useRef(journal);
    useEffect(()=>{
        try{
            const state=readProgress(localStorage.getItem(videoKey));
            record.current=state;setProgress(state);
            const saved=readJournal(localStorage.getItem(journalKey));
            currentJournal.current=saved;setJournal(saved);
        }catch{warn('Storage is unavailable. Changes last for this visit only.');}
        restore(true);
        const controller=new AbortController();
        latestCourses(controller.signal).then(data=>{
            if(!controller.signal.aborted)setCatalog(data);
        }).catch(()=>{ /* Keep the verified local catalogue. */ });
        return ()=>controller.abort();
    },[videoKey,journalKey]);

    function save(patch:Partial<Journal>){
        const next={...currentJournal.current,...patch};
        currentJournal.current=next;setJournal(next);
        try{localStorage.setItem(journalKey,JSON.stringify(next));}
        catch{warn('Storage is unavailable. Changes last for this visit only.');}
    }
    function track(id:string,time:number,duration:number){
        if(!Number.isFinite(time)||!Number.isFinite(duration)||duration<=0||time<1)return;
        const next={last:id,positions:{...record.current.positions,[id]:{time:Math.floor(time),duration:Math.floor(duration)}}};
        record.current=next;setProgress(next);
        try{localStorage.setItem(videoKey,JSON.stringify(next));}catch{warn('Watch progress is only available for this visit.');}
    }
    function toggle(field:'saved'|'done',id:string){
        const old=journal[field];
        save({[field]:old.includes(id)?old.filter(v=>v!==id):[id,...old]});
    }
    const done=(id:string)=>finished(progress.positions[id])||journal.done.includes(id);
    const shelf=catalog.flatMap(c=>c.items.map(item=>({...item,topic:c.label,author:'Knobly'})));
    const all=findLessons([...shelf,...videos,...hindiPicks,...picks],'');
    const byId=(id:string)=>all.find(l=>l.id===id);
    const saved=journal.saved.map(byId).filter((v):v is Lesson=>!!v);
    const watching=[...all].filter(l=>progress.positions[l.id]?.time&&!done(l.id)).sort((a,b)=>Number(b.id===progress.last)-Number(a.id===progress.last));
    function change(next:Tab){
        expand(false);
        setTab(next);
        search('');
        scroller.current?.scrollTo(0,0);
        const nav=scroller.current?.querySelector<HTMLElement>('.kx-tools nav');
        const button=nav?.children[tabs.indexOf(next)];
        if(!nav || !button || !nav.clientWidth || nav.scrollWidth<=nav.clientWidth)return;
        const bounds=nav.getBoundingClientRect(), item=button.getBoundingClientRect();
        if(item.left<bounds.left+4 || item.right>bounds.right-4){
            const left=item.left-bounds.left+(item.width-bounds.width)/2;
            if (nav.scrollBy) nav.scrollBy({left,behavior:animate?'smooth':'instant'});
            else nav.scrollLeft+=left;
        }
    }
    function enter(){
        expand(false);
        if(!choice&&!game)returnTo.current=scroller.current?.scrollTop||0;
        scroller.current?.scrollTo(0,0);
    }
    function watch(lesson:Lesson,course=catalog.find(c=>c.items.some(l=>l.id===lesson.id))){
        enter();select({lesson,course});
    }
    function back(){
        select(undefined);challenge(false);theatre(false);
        requestAnimationFrame(()=>scroller.current?.scrollTo(0,returnTo.current));
    }
    function startChallenge(){
        enter();setToday(dayNumber());challenge(true);
    }
    function bookmark(lesson:Lesson){
        const active=journal.saved.includes(lesson.id);
        return <button className="kx-save" aria-pressed={active} aria-label={(active?'Remove from saved: ':'Save for later: ')+lesson.title}
            title={active?'Remove from saved':'Watch later'} onClick={()=>toggle('saved',lesson.id)}>
            <Bookmark size={17} fill={active?'currentColor':'none'}/></button>;
    }
    function card(lesson:Lesson){
        const point=progress.positions[lesson.id];
        return <article className="kx-card" key={lesson.id}>
            <button className="kx-open" onClick={()=>watch(lesson)}>
                <span className="kx-cover"><Thumb video={lesson}/>
                    {done(lesson.id)?<span className="kx-tag"><Check size={13}/>Completed</span>:lesson.minutes&&<span className="kx-tag">{lesson.minutes} min</span>}
                    {point&&<span className="kx-meter"><i style={{width:100*point.time/point.duration+'%'}}/></span>}
                </span>
                <strong>{lesson.title}</strong><small>{lesson.language==='hi'&&<span className="kx-hindi" lang="hi">हिंदी</span>}{lesson.author||'Knobly'}{point&&!done(lesson.id)?' · Resume at '+timeLabel(point.time):''}</small>
            </button>{bookmark(lesson)}
        </article>;
    }
    function courseCard(c:Course){
        const count=c.items.filter(l=>done(l.id)).length;
        const resume=c.items.find(l=>progress.last===l.id&&!done(l.id))||c.items.find(l=>!done(l.id))||c.items[0];
        return <article className="kx-card kx-course" key={c.id}>
            <button className="kx-open" onClick={()=>watch(resume,c)}>
                <span className="kx-cover"><Thumb video={{...c.items[0],topic:c.label}} cover={c.cover}/>
                    <span className="kx-tag"><ListVideo size={15}/>{c.items.length} videos</span>
                    {count>0&&<span className="kx-meter"><i style={{width:count/c.items.length*100+'%'}}/></span>}
                </span>
                <strong>{c.name}</strong><small>{count?count+' of '+c.items.length+' completed':'Knobly'}{duration(c)}</small>
            </button>
        </article>;
    }
    const term=query.trim().toLowerCase();
    const results=term?findLessons([...shelf,...videos,...hindiPicks,...picks],term):[];
    const lists=catalog.filter(c=>(c.name+' '+c.label).toLowerCase().includes(term));
    const extra=videos.filter(v=>!shelf.some(l=>l.id===v.id));
    const hero=<section className="kx-hero" aria-label="Featured observation lesson">
        <Valley/>
        <div className="kx-hero-copy">
            <span className="kx-label"><Compass size={15}/>Knobly Explore</span>
            <h2>Notice the world<br/><em>like never before.</em></h2>
            <div className="kx-hero-actions">
                <button lang="hi" onClick={()=>watch(hindiPicks[0])}><Play size={16} fill="currentColor"/>हिंदी में देखें</button>
                <button onClick={()=>watch(picks[0])}>Watch in English</button>
                <button onClick={startChallenge}><Timer size={17}/>Daily challenge</button>
            </div>
        </div>
    </section>;
    return <div className="kd-watch kx" ref={scroller}>
        {notice&&<p role="status">{notice}</p>}
        {game?<Challenge seed={today} back={back} previous={journal.scores[today]}
            onScore={score=>save({scores:{...journal.scores,[today]:Math.max(score,journal.scores[today]||0)}})}/>:
        launch && choice && !restored?<LoadingView kind="film"/>:
        choice?<Watch key={choice.lesson.id} choice={choice} open={watch} back={back} videos={all} track={track} start={progress.positions[choice.lesson.id]?.time||0}
            completed={done} manual={()=>toggle('done',choice.lesson.id)} progress={progress} journal={journal} save={save}
            bookmark={bookmark(choice.lesson)} wide={wide} theatre={()=>theatre(!wide)}/>:
        <>
            <div className="kx-tools">
                <nav aria-label="Video categories" id="kx-categories" data-expanded={expanded}>{tabs.map(name=><button key={name} aria-pressed={!term&&tab===name} onClick={()=>change(name)}>
                    {name==='Saved'&&<Bookmark size={15}/>}{name}{name==='Saved'&&saved.length?' '+saved.length:''}
                </button>)}</nav>
                <button className="kx-more" aria-label={expanded?'Show fewer video categories':'Show all video categories'}
                    aria-controls="kx-categories" aria-expanded={expanded} onClick={()=>expand(!expanded)}>
                    <ChevronDown size={18}/>
                </button>
                <label><Search size={17}/><input type="search" enterKeyHint="search" onFocus={()=>expand(false)}
                    onKeyDown={e=>{if(e.key==='Enter'&&!e.nativeEvent.isComposing)e.currentTarget.blur();}} value={query} onChange={e=>{search(e.target.value);scroller.current?.scrollTo(0,0);}} placeholder="Search videos" aria-label="Search videos"/></label>
            </div>
            <div className="kx-results" key={term?'search':tab}>
            {term?<>{!!lists.length&&<Shelf title="Matching playlists">{lists.map(courseCard)}</Shelf>}
                {!!results.length&&<Shelf title={results.length+(results.length===1?' matching video':' matching videos')}>{results.map(card)}</Shelf>}
                {!lists.length&&!results.length&&<div className="kx-empty"><Search/><h2>No matching videos</h2><button onClick={()=>search('')}>Clear search</button></div>}</>:
            tab==='Saved'?<>
                {saved.length?<Shelf title="Watch later">{saved.map(card)}</Shelf>:<div className="kx-empty"><Bookmark/><h2>Save a video for later</h2><p>Use the bookmark on any lesson to keep it here.</p><button onClick={()=>change('Courses')}>Browse courses</button></div>}
                {!!watching.length&&<Shelf title="Continue watching">{watching.map(card)}</Shelf>}
                {!!all.filter(l=>journal.notes[l.id]?.length).length&&<Shelf title="Videos with notes">{all.filter(l=>journal.notes[l.id]?.length).map(card)}</Shelf>}
            </>:<>
                {(tab==='For you'||tab==='Observation')&&hero}
                {tab==='For you'&&!!watching.length&&<Shelf title="Continue watching" more={watching.length>3?()=>change('Saved'):undefined}>{watching.map(card)}</Shelf>}
                {(tab==='For you'||tab==='Courses')&&<>
                    <Shelf title="Knobly playlists" more={tab==='For you'?()=>change('Courses'):undefined}>{catalog.map(courseCard)}</Shelf>
                    <a className="kx-channel" href={channelUrl} target="_blank" rel="noopener noreferrer"><Youtube size={17}/>View channel on YouTube<ExternalLink size={14}/></a>
                    {tab==='Courses'&&!!extra.length&&<Shelf title="More from Knobly">{extra.map(card)}</Shelf>}
                </>}
                {(tab==='For you'||tab==='हिंदी')&&<Shelf title="हिंदी में देखें" more={tab==='For you'?()=>change('हिंदी'):undefined}>{hindiPicks.map(card)}</Shelf>}
                {(tab==='For you'||tab==='English')&&<Shelf title="Watch in English" more={tab==='For you'?()=>change('English'):undefined}>{picks.map(card)}</Shelf>}
                {tab!=='Courses'&&tab!=='For you'&&tab!=='हिंदी'&&tab!=='English'&&<Shelf title={({Mind:'Mind & critical thinking',Observation:'Observation skills',World:'Explore the world','Great minds':'Learn from great minds'})[tab]}>{[...hindiPicks,...picks].filter(l=>l.topic===tab).map(card)}</Shelf>}
                {tab==='For you'&&videos.length>0&&<Shelf title="Featured lessons">{videos.slice(0,4).map(card)}</Shelf>}
            </>}
            </div>
        </>}
    </div>;
}

type WatchProps={
    choice:Choice;open:(lesson:Lesson,c?:Course)=>void;back:()=>void;videos:Lesson[];track:(id:string,t:number,d:number)=>void;
    start:number;completed:(id:string)=>boolean;manual:()=>void;progress:Progress;journal:Journal;save:(patch:Partial<Journal>)=>void;
    bookmark:React.ReactNode;wide:boolean;theatre:()=>void;
};
function Watch({choice,open,back,videos,track,start,completed,manual,progress,journal,save,bookmark,wide,theatre}:WatchProps){
    const {lesson,course}=choice;
    const {id}=lesson;
    const items=course?.items||(lesson.language==='hi'?hindiPicks:lesson.language==='en'?picks:videos.filter(v=>v.topic===lesson.topic&&!v.language));
    const index=items.findIndex(l=>l.id===id);
    const previous=items[index-1];
    const next=items[index+1];
    const holder=useRef<HTMLDivElement>(null);
    const player=useRef<Player|null>(null);
    const [error,fail]=useState(false);
    const [ready,loaded]=useState(false);
    const [draft,type]=useState('');
    const [hint,translate]=useState(false);
    const [answer,setAnswer]=useState<number>();
    const [attempt,retry]=useState(0);
    const notes=journal.notes[id]||[];
    const initial=useRef(finished(progress.positions[id])?0:start);
    useEffect(()=>{initial.current=finished(progress.positions[id])?0:start;},[start,id,progress]);
    const onProgress=useRef(track);
    useEffect(()=>{onProgress.current=track;},[track]);
    useEffect(()=>{
        const frame=holder.current;
        if(!frame)return;
        const target=document.createElement('div');
        frame.replaceChildren(target);
        let disposed=false;
        let timer:number|undefined;
        const timeout=window.setTimeout(()=>{if(!disposed)fail(true);},18000);
        let recordedSecond=-1;
        function record(){
            const p=player.current;
            const duration=p?.getDuration?.();
            if(!p||!duration)return;
            const time=Math.floor(p.getPlayerState()===0?duration:p.getCurrentTime());
            if(time<1||time===recordedSecond)return;
            recordedSecond=time;
            onProgress.current(id,time,duration);
        }
        function unavailable(){if(!disposed){clearTimeout(timeout);fail(true);}}
        playerAPI().then(api=>{
            if(disposed)return;
            player.current=new api.Player(target,{
                width:'100%',height:'100%',videoId:id,
                playerVars:{playsinline:1,autoplay:1,rel:0,origin:window.location.origin,start:Math.floor(initial.current)},
                events:{
                    onReady:()=>{if(!disposed){clearTimeout(timeout);loaded(true);fail(false);}},
                    onStateChange:()=>{if(!disposed)record();},onError:unavailable,
                },
            });
            timer=window.setInterval(record,5000);
        }).catch(unavailable);
        window.addEventListener('pagehide',record);
        return ()=>{
            disposed=true;clearTimeout(timeout);clearInterval(timer);window.removeEventListener('pagehide',record);
            record();player.current?.destroy();player.current=null;frame.replaceChildren();
        };
    },[id,attempt]);
    const link='https://www.youtube.com/watch?v='+id+(course?'&list='+course.id:'');
    const quiz=course?.quiz;
    const tip=lesson.hindi||course?.hindi;
    const setNotes=(list:typeof notes)=>save({notes:{...journal.notes,[id]:list}});
    return <div className="kx-watch" data-wide={wide}>
        <div className="kx-back"><button className="kx-text" onClick={back}><ArrowLeft size={16}/>Explore</button>
            <button onClick={theatre}>{wide?<Minimize2 size={16}/>:<Maximize2 size={16}/>}{wide?'Standard view':'Theatre mode'}</button>
        </div>
        <div className="kx-stage">
            <div className="kx-film">
                <div ref={holder} className="kx-frame"/>
                {!ready&&!error&&<span role="status" className="kl-film"><i className="kl-image" aria-hidden="true"/>Loading YouTube…</span>}
                {error&&<div className="kx-failure"><p>Playback is unavailable here.</p>
                    <a href={link} target="_blank" rel="noopener noreferrer">Watch on YouTube <ExternalLink size={15}/></a>
                    <button onClick={()=>{loaded(false);fail(false);retry(attempt+1);}}>Try again</button></div>}
            </div>
            <aside className="kx-queue" aria-label="Lesson list">
                <h3><ListVideo size={19}/>{lesson.language==='hi'?'हिंदी में देखें':lesson.language==='en'?'Watch in English':course?.name||lesson.topic||'Knobly videos'}</h3>
                <p>{index+1} of {items.length}{course?' · '+items.filter(l=>completed(l.id)).length+' completed':''}</p>
                <div>{items.map((l,i)=><button key={l.id+i} aria-current={id===l.id?'true':undefined} onClick={()=>open(l,course)}>
                    {completed(l.id)?<CircleCheck size={16}/>:l.id===id?<Play size={15} fill="currentColor"/>:<span>{i+1}</span>}
                    <strong>{l.title}</strong>{l.minutes&&<small>{l.minutes}m</small>}
                </button>)}</div>
                {course&&<a href={'https://www.youtube.com/playlist?list='+course.id} target="_blank" rel="noopener noreferrer">Original playlist<ExternalLink size={13}/></a>}
            </aside>
            <section className="kx-info">
                <small>{lesson.language==='hi'&&<span className="kx-hindi" lang="hi">हिंदी</span>}{lesson.author||'Knobly'} · {course?.label||lesson.topic||'Video lesson'}</small>
                <h2>{lesson.title}</h2>
                {lesson.prompt&&<p lang={lesson.language}>{lesson.prompt}</p>}
                <div className="kx-actions">
                    {previous&&<button onClick={()=>open(previous,course)}><ChevronLeft size={15}/>Previous</button>}
                    {next&&<button className="kx-primary" onClick={()=>open(next,course)}>{lesson.language==='hi'?'अगला वीडियो':'Next lesson'}<SkipForward size={15}/></button>}
                    {bookmark}
                    <button aria-pressed={completed(id)} disabled={finished(progress.positions[id])} onClick={manual}>
                        <CircleCheck size={16}/>{completed(id)?'Completed':'Mark complete'}</button>
                    <a href={link} target="_blank" rel="noopener noreferrer"><Youtube size={17}/>YouTube</a>
                </div>
                <div className="kx-actions">
                    {course?.notes&&<a href={course.notes}><BookOpen size={15}/>{course.label==='Writer'?'IT Tools':'Study notes'}</a>}
                    {course?.practice&&<a href={course.practice}><GraduationCap size={16}/>Practice</a>}
                    {tip&&<button aria-expanded={hint} onClick={()=>translate(!hint)}><Languages size={16}/>Hindi tip</button>}
                    <button onClick={()=>window.dispatchEvent(new CustomEvent('knobly-video-question',{detail:lesson.title}))}><Sparkles size={16}/>Ask Knobly AI</button>
                </div>
                {hint&&<p lang="hi" className="kx-tip">{tip}</p>}
                <h3><NotebookPen size={17}/>My notes</h3>
                <form onSubmit={e=>{
                    e.preventDefault();if(!draft.trim())return;
                    const moment=player.current?.getCurrentTime?.()||0;
                    setNotes([...notes,{time:Math.floor(moment),text:draft.trim()}]);type('');
                }}>
                    <input aria-label="Lesson note" placeholder={ready?'Add a note at this moment':'Add a lesson note'} maxLength={800} value={draft} onChange={e=>type(e.target.value)}/>
                    <button className="kx-primary" disabled={!draft.trim()}>Save note</button>
                </form>
                {notes.map((n,i)=><div className="kx-note" key={i}>
                    <button disabled={!ready} onClick={()=>player.current?.seekTo(n.time,true)}>{timeLabel(n.time)}</button>
                    <p>{n.text}</p><button aria-label={'Delete note '+(i+1)} onClick={()=>setNotes(notes.filter((_,j)=>j!==i))}><Trash2 size={15}/></button>
                </div>)}
                {quiz&&course&&<section className="kx-quiz"><h3>Course quick check</h3><p>{quiz[0]}</p>
                    <div className="kx-actions">{quiz.slice(1,4).map((value,i)=><button key={i} aria-pressed={answer===i} onClick={()=>{
                        setAnswer(i);save({quizzes:{...journal.quizzes,[course.id]:i===quiz[4]}});
                    }}>{value}</button>)}</div>
                    {journal.quizzes[course.id]!==undefined&&<p role="status">{journal.quizzes[course.id]?'Correct!':'Try another answer.'}</p>}
                </section>}
            </section>
        </div>
    </div>;
}
