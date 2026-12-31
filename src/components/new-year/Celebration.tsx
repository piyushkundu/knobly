'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play, RotateCcw, Shuffle, Volume2, VolumeX, X, Sparkle } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useStudent } from '@/components/apps/StudentSync';
import { Year, Balloons, Rocket } from './Art';
import { setup } from './effects';
import { pick, themes, wishes } from './wishes';
import s from './celebration.module.css';
export { drawVisit } from './wishes';

function reduced() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return true;
    try { return localStorage.getItem('knobly-motion') === 'off'; } catch { return false; }
}

function choose(index:number, last=-1) {
    return { index:index<0 ? pick(themes.length) : index, wish:pick(wishes.length,last), quiet:reduced() };
}

type Choice = ReturnType<typeof choose>;

function Controls({index, replay, close}:{index:number;replay:(i:number)=>void;close:()=>void}) {
    return <aside className={s.controls} aria-label="Local preview">
        <button aria-label="Previous theme" onClick={()=>replay((index+themes.length-1)%themes.length)}><ChevronLeft/></button>
        <select aria-label="Preview theme" value={index} onChange={e=>replay(Number(e.target.value))}>
            {themes.map(([id,label],i)=><option key={id} value={i}>{label}</option>)}
        </select>
        <button aria-label="Next theme" onClick={()=>replay((index+1)%themes.length)}><ChevronRight/></button>
        <button aria-label="Replay with another wish" title="Replay with another wish" onClick={()=>replay(index)}><RotateCcw/></button>
        <button aria-label="Shuffle" onClick={()=>replay(pick(themes.length,index))}><Shuffle/></button>
        <button aria-label="Close preview" onClick={close}><X/></button>
    </aside>;
}

function Letter({name, message, quiet, paused, finish}:{
    name:string; message:string; quiet:boolean; paused:boolean; finish:()=>void;
}) {
    const [length,write]=useState(quiet ? message.length : 0);
    const title=useRef<HTMLHeadingElement>(null);
    const complete=length===message.length;
    useEffect(()=>{title.current?.focus({preventScroll:true});},[]);
    useEffect(()=>{
        if(complete || paused) return;
        const delay=length===0 ? 350 : /[.!?]/.test(message[length-1]) ? 240 :
            message[length-1]===',' ? 95 : 14+(length*13)%11;
        const timer=setTimeout(()=>write(n=>Math.min(n+1,message.length)),delay);
        return ()=>clearTimeout(timer);
    },[length,message,paused,complete]);

    return <section className={s.letter} lang="en">
        <div className={s.paper}>
            <div className={s.cover} aria-hidden="true"/>
            <div className={s.page}>
                <h2 tabIndex={-1} ref={title}>
                    <span className={s.srOnly}>Happy New Year 2027! </span>
                    <span className={s.calligraphy} aria-hidden="true"/>
                    <span className={s.recipient}>Dear {name},</span>
                </h2>
                <p className={s.message}>
                    <span className={s.srOnly}>{message}</span>
                    <span aria-hidden="true">{message.slice(0,length)}{!complete&&<i className={s.cursor}/>}<span className={s.rest}>{message.slice(length)}</span></span>
                </p>
                <div className={s.signature}><b>Knobly</b></div>
            </div>
        </div>
        <button className={s.go} onClick={complete ? finish : ()=>write(message.length)}>
            {complete?'Start My 2027 Journey':'Show full message'} <ArrowRight size={19}/>
        </button>
    </section>;
}

function Film({choice,finish,controls}:{choice:Choice;finish:()=>void;controls:React.ReactNode}) {
    const {user}=useAuth();
    const student=useStudent(user?.uid);
    const name=(user && (student.name||user.displayName)?.trim().split(/\s+/)[0])||'Learner';
    const {quiet,index,wish}=choice;
    const theme=themes[index][0];
    const root=useRef<HTMLDialogElement>(null);
    const effects=useRef<ReturnType<typeof setup>|null>(null);
    const [muted,mute]=useState(true);
    const [paused,pause]=useState(false);
    const [reading,read]=useState(false);
    const [settled,settle]=useState(quiet);
    const motion=useRef({time:0});
    const still=quiet || paused || settled || reading;
    useEffect(()=>{
        const el=root.current!;
        el.showModal();
        const prior=document.body.style.overflow;
        document.body.style.overflow='hidden';
        const fx=setup(el,theme,quiet);
        effects.current=fx;
        return ()=>{
            fx.dispose();
            effects.current=null;
            el.close();
            document.body.style.overflow=prior;
        };
    },[theme,quiet]);
    useEffect(()=>{
        if(still) return;
        let frame=0, prev=performance.now(), lastDraw=0;
        const tick=(now:number)=>{
            motion.current.time+=Math.max(0,now-prev)/1000;
            prev=now;
            if(now-lastDraw>=(window.innerWidth<650?31:15)){
                effects.current?.draw(motion.current.time);
                lastDraw=now;
            }
            if(motion.current.time>=11.7){settle(true);return;}
            frame=requestAnimationFrame(tick);
        };
        const hide=()=>{if(document.hidden) pause(true);};
        document.addEventListener('visibilitychange',hide);
        frame=requestAnimationFrame(tick);
        return ()=>{
            cancelAnimationFrame(frame);
            document.removeEventListener('visibilitychange',hide);
        };
    },[still]);

    const trail=useRef(0);
    return <dialog ref={root} className={s.scene} data-theme={theme} data-paused={paused} data-quiet={quiet} data-reading={reading}
        aria-label="Happy New Year 2027" onCancel={e=>{e.preventDefault();finish();}}
        onKeyDown={e=>e.stopPropagation()} onPointerMove={e=>{
            if(!still && e.timeStamp-trail.current>55){effects.current?.sparkle(e.clientX,e.clientY);trail.current=e.timeStamp;}
        }} onPointerDown={e=>{if(!still)effects.current?.sparkle(e.clientX,e.clientY);}}>
        <canvas aria-hidden="true"/>
        {theme==='future'&&!quiet&&!reading&&<Rocket/>}
        <canvas aria-hidden="true"/>
        {!quiet&&!reading&&<Balloons theme={theme} pop={(x,y)=>effects.current?.balloon(x,y)}/>}
        <header className={s.header}>
            <div>
                {!settled&&!reading&&<button aria-label={paused?'Resume':'Pause'} onClick={()=>pause(!paused)}>{paused?<Play/>:<Pause/>}</button>}
                {!settled&&!reading&&typeof AudioContext!=='undefined'&&<button aria-label={muted?'Enable sound':'Mute'} onClick={()=>{
                    effects.current?.sound(muted);mute(!muted);
                }}>{muted?<VolumeX/>:<Volume2/>}</button>}
            </div>
            <span className={s.brand}><i/>KNOBLY</span>
            <button className={s.skip} onClick={finish}>{reading?'Close':'Skip'} <X/></button>
        </header>
        <div className={s.center}>
            {reading ? <Letter name={name} message={wishes[wish]} quiet={quiet} paused={paused} finish={finish}/> : <>
            <div className={s.salute}>
                {!quiet&&<span aria-hidden="true">Thank you</span>}
                <h1>Happy New Year</h1>
            </div>
            <Year theme={theme}/>
            <div className={s.ornament} aria-hidden="true"><Sparkle size={11}/><Sparkle fill="currentColor" size={21}/><Sparkle size={11}/></div>
            <button className={s.go} onClick={()=>{pause(false);read(true);if(!muted)effects.current?.sound(false);}}>
                Next <ArrowRight size={19}/>
            </button>
            </>}
        </div>
        {controls}
    </dialog>;
}

export default function Celebration({preview,visit,onDismiss}:{preview:string|null;visit?:{index:number;wish:number};onDismiss:()=>void}) {
    const [choice,setChoice]=useState(()=>visit ? {...visit,quiet:reduced()} : choose(themes.findIndex(([id])=>id===preview)));
    const [playing,play]=useState(true);
    const controls=preview ? <Controls index={choice.index} close={onDismiss} replay={i=>{
        setChoice(choose(i,choice.wish));play(true);
    }}/> : null;
    if(!playing) return controls;
    return <Film key={choice.index+'-'+choice.wish} choice={choice} controls={controls}
        finish={preview?()=>play(false):onDismiss}/>;
}
