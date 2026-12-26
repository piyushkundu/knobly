'use client';
import { useEffect, useRef, useState } from 'react';
import { Calculator, Maximize, NotebookPen, RotateCcw, X } from 'lucide-react';

export function calculate(value:string) {
    const match = value.trim().match(/^(-?(?:\d+\.?\d*|\.\d+))\s*([+*/×÷-])\s*(-?(?:\d+\.?\d*|\.\d+))$/);
    if (!match) return 'Enter two numbers, e.g. 25 × 4';
    const a = Number(match[1]), b = Number(match[3]), op = match[2];
    const result = op==='+'?a+b:op==='-'?a-b:'×*'.includes(op)?a*b:a/b;
    return Number.isFinite(result)?String(Number(result.toPrecision(12))):'Undefined';
}

function ambience(mode:string) {
    const ctx = new AudioContext();
    const noise = ctx.createBuffer(1,ctx.sampleRate*6,ctx.sampleRate);
    const values = noise.getChannelData(0);
    const rain = mode==='Rain';
    let drop=0;
    for(let i=0;i<values.length;i++) {
        if(rain && Math.random()<0.002) drop=Math.random();
        values[i]=(Math.random()*2-1)*(rain?0.3+(drop*=.994):.65+.33*Math.sin(4*Math.PI*i/values.length));
    }
    const source = ctx.createBufferSource(), filter=ctx.createBiquadFilter(), gain=ctx.createGain();
    source.buffer=noise; source.loop=true; filter.type='lowpass'; filter.frequency.value=rain?3400:690;
    gain.gain.value=0; gain.gain.linearRampToValueAtTime(rain ? .16 : .32,ctx.currentTime+.5);
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start();
    return ctx;
}

export default function FocusKit({notes}:{notes:()=>void}) {
    const fullscreen=useRef(false);
    const audio = useRef<AudioContext|null>(null);
    const [sound,setSound]=useState('Silent');
    const [mode,setMode]=useState(25);
    const [clock,setClock]=useState({elapsed:0,start:0});
    const [now,tick]=useState(0);
    const [error,warn]=useState('');
    const [expression,enter]=useState('');
    const dialog=useRef<HTMLDialogElement>(null);
    const elapsed = clock.elapsed+(clock.start?Math.max(0,now-clock.start):0);
    const done = !!mode && elapsed>=mode*60000;
    const seconds = mode?Math.max(0,mode*60-Math.floor(elapsed/1000)):Math.floor(elapsed/1000);
    useEffect(()=>{
        try {
            const stored=JSON.parse(sessionStorage.getItem('kd-timer')||'null');
            if(stored && [0,25,50].includes(stored.mode)){
                setMode(stored.mode); setClock(stored.clock); tick(Date.now());
            }
        } catch {}
        return ()=>{
            void audio.current?.close();
            if(fullscreen.current && document.fullscreenElement) void document.exitFullscreen().catch(()=>{});
        };
    },[]);
    function save(start:number,elapsed:number,minutes=mode){
        setMode(minutes); tick(Date.now()); setClock({start,elapsed});
        try{ sessionStorage.setItem('kd-timer',JSON.stringify({mode:minutes,clock:{start,elapsed}})); } catch {}
    }
    useEffect(()=>{
        if(!clock.start||done) return;
        const timer=window.setInterval(()=>tick(Date.now()),500);
        return ()=>clearInterval(timer);
    },[clock.start,done]);
    function choose(next:string){
        void audio.current?.close(); audio.current=null; setSound('Silent'); warn('');
        if(next!=='Silent') {
            try{audio.current=ambience(next); setSound(next);}catch{warn('Audio unavailable');}
        }
    }
    useEffect(()=>{ if(done) choose('Silent'); },[done]);
    return <div className="kd-timer">
        <select aria-label="Focus duration" value={mode} onChange={e=>save(0,0,Number(e.target.value))}>
            <option value={25}>25 min</option><option value={50}>50 min</option><option value={0}>Stopwatch</option>
        </select>
        <b role="timer">{String(Math.floor(seconds/60)).padStart(2,'0')}:{String(seconds%60).padStart(2,'0')}</b>
        <button className="kd-begin" onClick={()=>done?save(Date.now(),0):clock.start?save(0,clock.elapsed+Date.now()-clock.start):save(Date.now(),elapsed)}>{done?'Restart':clock.start?'Pause':'Start'}</button>
        <button title="Reset timer" aria-label="Reset timer" onClick={()=>save(0,0)}><RotateCcw/></button>
        <select aria-label="Nature sounds" value={sound} onChange={e=>choose(e.target.value)}>
            <option>Silent</option><option>Rain</option><option>Ocean</option>
        </select>
        <button aria-label="Focus notes" title="Quick notes" onClick={notes}><NotebookPen/></button>
        <button aria-label="Calculator" title="Calculator" onClick={()=>dialog.current?.showModal()}><Calculator/></button>
        <button aria-label="Toggle fullscreen" title="Fullscreen" onClick={async()=>{
            try{if(document.fullscreenElement) await document.exitFullscreen(); else {await document.documentElement.requestFullscreen();fullscreen.current=true;}}
            catch{warn('Fullscreen unavailable');}
        }}><Maximize/></button>
        <span role="status">{error||(done?'Session complete!':'')}</span>
        <dialog className="kd-dialog" ref={dialog} aria-label="Calculator">
            <div className="kd-calc">
                <button aria-label="Close calculator" onClick={()=>dialog.current?.close()}><X/></button>
                <strong>Calculator</strong>
                <input aria-label="Calculation" placeholder="25 × 4" value={expression} onChange={e=>enter(e.target.value)} />
                <output>{calculate(expression)}</output>
                <div>{'789÷456×123-0.C+'.split('').map(key=><button key={key} onClick={()=>enter(key==='C'?'':expression+key)}>{key}</button>)}</div>
            </div>
        </dialog>
    </div>;
}
