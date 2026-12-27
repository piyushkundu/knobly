'use client';

import {useEffect, useId, useState} from 'react';
import {ArrowLeft, RotateCcw, Timer} from 'lucide-react';

export function details(seed:number){
    return {balloons:1+seed%3, birds:3+Math.floor(seed/3)%3,
        sail:Math.floor(seed/9)%2===0, flag:Math.floor(seed/18)%2===0, moon:Math.floor(seed/36)%2===0};
}

// The banner and the daily exercise use the same landscape, with different details.
export function Valley({seed=28}:{seed?:number}){
    const key=useId().replace(/:/g,'');
    const paint=(id:string)=>'url(#'+key+id+')';
    const {balloons,birds,sail,flag,moon}=details(seed);
    const forest=(n:number,start:number,y:number,step:number,height:number,color:string)=>
        Array.from({length:n},(_,i)=><use key={i} href={'#'+key+'fir'} fill={color}
            transform={'translate('+(start+i*step)+' '+(y+Math.sin(i*9)*6)+') scale('+height*(.3+((i*17+4)%29)/38)+')'}/>);
    return <svg viewBox="0 0 820 360" className="kx-valley" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
        <defs>
            <linearGradient id={key+'sky'} x2="0" y2="1">
                <stop stopColor="#243383"/><stop offset=".36" stopColor="#897ddd"/><stop offset=".64" stopColor="#ff9b8e"/><stop offset=".88" stopColor="#ffdc97"/>
            </linearGradient>
            <radialGradient id={key+'glow'}><stop stopColor="#ffc066"/><stop offset="1" stopColor="#ffa584" stopOpacity="0"/></radialGradient>
            <linearGradient id={key+'water'} x2="0" y2="1"><stop stopColor="#ffcc95"/><stop offset=".48" stopColor="#c67dc3"/><stop offset="1" stopColor="#414995"/></linearGradient>
            <path id={key+'fir'} d="M0 0 -7 19 -3 17 -11 31 -5 29 -15 46 -9 44 -19 62 -2 58 -2 70 2 70 2 58 20 62 9 44 15 46 5 29 11 31 3 17 7 19Z"/>
            <g id={key+'balloon'}>
                <path d="M-4 9 -3 17H3L4 9" fill="none" stroke="#51265c" strokeWidth="1"/>
                <path d="M-4 12C-36 -30 36 -30 4 12Z" fill="#fc574d"/>
                <path d="M-2 12C-21 -30 21 -30 2 12Z" fill="#ffdb83"/>
                <path d="M0 12C-7 -30 7 -30 0 12Z" fill="#f96643"/>
                <rect x="-3" y="16" width="6" height="5" rx="1" fill="#35255e"/>
            </g>
        </defs>
        <path fill={paint('sky')} d="M0 0H820V360H0Z"/>
        <circle cx="467" cy="182" r="210" fill={paint('glow')}/>
        {Array.from({length:57},(_,i)=><circle key={i} cx={(i*137+26)%820} cy={i*37%119} r={i%7===0?1.3:.65} fill="white" opacity=".72"/>)}
        <path d="M327 53l36-13m-94 44 17-6" stroke="#f7e6ff" opacity=".7" strokeLinecap="round"/>
        {moon?<path fill="#fff4ce" d="M494 120a49 49 0 1 0 21 72 47 47 0 0 1-21-72"/>:<circle cx="467" cy="159" r="49" fill="#fff4c4"/>}
        <path d="M189 143h185l-80-6-23-6-18 5Zm352-50h211l-84-9-33 5-27-2Zm-134 83h138l-66-4Z" fill="#ffe0d4" opacity=".64"/>
        {Array.from({length:balloons},(_,i)=><use key={i} href={'#'+key+'balloon'} transform={['translate(570 86) scale(1.55)','translate(631 104) scale(.94)','translate(354 88) scale(1.13)'][i]}/>)}
        {Array.from({length:birds},(_,i)=><path key={i} transform={'translate('+(480-i*22)+' '+(53+Math.abs(i-2)*9)+')'} d="M-8-3Q-1-3 0 2Q3-3 8-3" stroke="#272452" strokeWidth="2.4" fill="none" strokeLinecap="round"/>)}
        <path fill="#b579af" d="M0 220 158 86 343 188 385 147 451 199 508 168 562 200 661 120 820 201V265H0Z"/>
        <path fill="#795dad" d="M0 195 216 108 309 195 349 169 453 230 533 188 553 195 663 110 764 211 820 195V268H0Z"/>
        <path fill="#ffc5b2" d="m663 110-82 65 50-25-4 14 30-26 17 21-1-13 36 10Zm-314 59-40 26 35-11-4 9 16-9 24 6Z"/>
        <path fill="#464696" d="M0 81 106 122 164 117 321 216 344 213 459 251 576 216 608 206 756 128 820 146V286H0Z"/>
        <path fill={paint('water')} d="M0 246H820V360H0Z"/>
        {Array.from({length:21},(_,i)=><rect key={i} x={440+Math.sin(i*14)*21} y={247+i*4.3} rx="1" width={10+(i*17)%53} height={i%2?1:2.5} fill="#ffdf9b" opacity={1-i/25}/>)}
        <path fill="#292f73" d="M0 127 126 202 257 219 392 260 302 268 0 276ZM820 143 688 204 560 239 507 251H820Z"/>
        {forest(26,612,204,9,.62,'#292f73')}
        <g transform="translate(512 285)"><path d="M-18 0H18L10 7H-12Z" fill="#242050"/><path d="M0 0V-32" stroke="#312859" strokeWidth="2"/><path fill={sail?'#fffbe6':'#ee3e31'} d="M-2-32 -16-3H-2ZM2-23V-3H14Z"/></g>
        <path fill="#182555" d="M0 178 202 231 337 281 411 293 252 300 422 320 519 360H0ZM820 161 706 205 668 239 578 278 820 283Z"/>
        {forest(18,200,233,10,.88,'#182555')}{forest(17,678,170,10,1.35,'#182555')}
        <path fill="#0c173e" d="M820 249 768 260 728 302 644 305 570 333 539 360H820ZM0 214 262 286 391 360H0Z"/>
        {forest(10,733,196,11,2.55,'#0c173e')}{forest(13,148,244,13,1.64,'#0c173e')}
        <g transform="translate(680 307)" fill="#0c173e">
            <path d="M0 0V-93" stroke="#0c173e" strokeWidth="3"/><path d="M1-92L39-81 1-69Z" fill={flag?'#ff5b4e':'#ffdf53'}/>
            <circle cx="-23" cy="-56" r="7"/><path d="M-29-49Q-23-53-16-48L-13-26-7-2H-14L-23-22-30 0H-37L-32-27Z"/>
            <rect x="-38" y="-46" width="10" height="22" rx="4"/><path d="M-20-43-9-36 0-45" fill="none" stroke="#0c173e" strokeLinecap="round" strokeWidth="6"/>
        </g>
    </svg>;
}

export function Challenge({seed,previous,onScore,back}:{seed:number;previous?:number;onScore:(score:number)=>void;back:()=>void}) {
    const [mode,setMode]=useState<'ready'|'watch'|'answer'|'result'>('ready');
    const [left,setLeft]=useState(10);
    const [answers,setAnswers]=useState<string[]>([]);
    const d=details(seed);
    const questions:[string,string[],string][]=[
        ['How many balloons floated above the mountains?',['1','2','3'],String(d.balloons)],
        ['What colour was the flag?',['Red','Yellow','Green'],d.flag?'Red':'Yellow'],
        ['How many birds did you see?',['3','4','5'],String(d.birds)],
        ['What shape was the light in the sky?',['Star','Circle','Crescent'],d.moon?'Crescent':'Circle'],
        ['What colour were the boat’s sails?',['White','Red','Blue'],d.sail?'White':'Red'],
    ];
    const score=(list:string[])=>questions.reduce((n,q,i)=>n+(list[i]===q[2]?20:0),0);
    useEffect(()=>{
        if(mode!=='watch')return;
        const ends=Date.now()+10000;
        const timer=setInterval(()=>{
            const seconds=Math.max(0,Math.ceil((ends-Date.now())/1000));
            setLeft(seconds);
            if(!seconds)setMode('answer');
        },150);
        return ()=>clearInterval(timer);
    },[mode]);
    const q=questions[answers.length];
    function answer(value:string){
        const next=[...answers,value];setAnswers(next);
        if(next.length===questions.length){setMode('result');onScore(score(next));}
    }
    return <div className="kx-challenge">
        <button className="kx-text" onClick={back}><ArrowLeft size={17}/>Back to Explore</button>
        <div className="kx-game">
            <span className="kx-label"><Timer size={16}/>Daily observation</span>
            {mode==='ready'&&<><h2>What will you notice?</h2><p>Study a landscape for 10 seconds. Then answer five questions from memory.</p>
                {previous!==undefined&&<p>Today’s best score · {previous}/100</p>}
                <button className="kx-primary" onClick={()=>setMode('watch')}>Start challenge</button></>}
            {mode==='watch'&&<><h2>Look closely · {left}s</h2><Valley seed={seed}/><progress value={left} max={10} aria-label="Seconds remaining"/></>}
            {mode==='answer'&&<><p>Question {answers.length+1} of 5</p><h2>{q[0]}</h2>
                <div className="kx-actions">{q[1].map(value=><button key={value} onClick={()=>answer(value)}>{value}</button>)}</div></>}
            {mode==='result'&&<><h2>{score(answers)} / 100</h2>
                <p>You remembered {score(answers)/20} of 5 details.</p>
                <div className="kx-review">{questions.map(([title,,correct],i)=><p key={title}><strong>{title}</strong><br/>{answers[i]===correct?'Correct · '+correct:'You chose '+answers[i]+' · Answer: '+correct}</p>)}</div>
                <button className="kx-primary" onClick={()=>{setLeft(10);setAnswers([]);setMode('watch');}}><RotateCcw size={16}/>Try again</button>
                <Valley seed={seed}/></>}
        </div>
    </div>;
}
