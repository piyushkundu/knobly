'use client';
import {useEffect, useState} from 'react';
import {usePathname} from 'next/navigation';
import dynamic from 'next/dynamic';

const ReaderTools=dynamic(()=>import('./ReaderTools'),{ssr:false});
type Prompt=Event & {prompt:()=>Promise<void>};
let offer:Prompt|undefined;
export function InstallKnobly(){
    const [help,show]=useState(false);
    return <div className="kd-install">
        <button onClick={async()=>{
            if(!offer){show(!help);return;}
            const next=offer;offer=undefined;
            try{await next.prompt();}catch{show(true);}
        }}>Install Knobly</button> <a href="/study-offline.html">Offline notebook ↗</a>
        {help&&<p>Open the browser menu and choose Install app. On iPhone use Share → Add to Home Screen. If unavailable, open this site in your regular browser.</p>}
    </div>;
}

function gestures(){
    let start:Touch|undefined, area:HTMLElement|null=null, timer=0, held=false, atTop=false;
    function reset(){clearTimeout(timer);area?.removeAttribute('data-pulling');area=null;start=undefined;}
    function begin(e:TouchEvent){
        reset(); held=false;
        const source=e.target as HTMLElement;
        if(e.touches.length!==1 || source.closest('input,textarea,select,dialog,.kd-resources,.kd-grip,.kd-tabs,.kd-compact-weather'))return;
        area=source.closest<HTMLElement>('.kd-main > .kd-content');
        if(!area?.querySelector('.kd-grid'))return;
        atTop=area.scrollTop<=0 && !!area.querySelector('.kd-tabs') && !area.querySelector('.kd-grid[data-editing=true]');
        start=e.touches[0];
        const app=source.closest('.kw-app-open');
        if(app) timer=window.setTimeout(()=>{
            if(!start || !app.isConnected)return;
            held=true;
            app.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:start.clientX,clientY:start.clientY}));
        },550);
    }
    function move(e:TouchEvent){
        if(e.touches.length!==1){reset();return;}
        if(!start||!area)return;
        const dx=e.touches[0].clientX-start.clientX,dy=e.touches[0].clientY-start.clientY;
        if(Math.hypot(dx,dy)>9) clearTimeout(timer);
        area.toggleAttribute('data-pulling',atTop && dy>100 && Math.abs(dx)<35);
    }
    function end(e:TouchEvent){
        if(held && e.cancelable)e.preventDefault();
        if(start&&area&&!held){
            const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY;
            if(atTop && area.scrollTop<=0&&dy>100&&Math.abs(dx)<35) location.reload();
            else if(!area.querySelector('.kd-grid[data-editing=true]')&&Math.abs(dx)>70 && Math.abs(dx)>Math.abs(dy)*2){
                const tabs=Array.from(area.querySelectorAll<HTMLButtonElement>('.kd-tabs button'));
                tabs[tabs.findIndex(x=>x.getAttribute('aria-pressed')==='true')+(dx<0?1:-1)]?.click();
            }
        }
        reset();
    }
    function block(e:MouseEvent){if(held && (e.target as Element).closest('.kw-app-open')){e.preventDefault();e.stopPropagation();held=false;}}
    document.addEventListener('touchstart',begin,{passive:true});
    document.addEventListener('touchmove',move,{passive:true});
    document.addEventListener('touchend',end,{passive:false});
    document.addEventListener('touchcancel',reset);
    document.addEventListener('click',block,true);
    return ()=>{reset();document.removeEventListener('touchstart',begin); document.removeEventListener('touchmove',move);
        document.removeEventListener('touchend',end); document.removeEventListener('touchcancel',reset);
        document.removeEventListener('click',block,true);};
}

export default function StudyExperience(){
    const path=usePathname()||'';
    const [reaction,react]=useState('');
    useEffect(()=>{
        if('serviceWorker' in navigator && window.isSecureContext)
            navigator.serviceWorker.register('/study-worker.js').catch(()=>{});
        function install(e:Event){e.preventDefault();offer=e as Prompt;}
        window.addEventListener('beforeinstallprompt',install);
        return ()=>window.removeEventListener('beforeinstallprompt',install);
    },[]);
    useEffect(()=>{if(path==='/')return gestures();},[path]);
    useEffect(()=>{
        if(path==='/')return;
        const body=document.body;
        const sync=()=>{
            try { body.classList.toggle('low-perf-mode',localStorage.getItem('knobly-motion')==='off'); } catch { /* private tab */ }
        };
        sync();
        window.addEventListener('storage',sync);
        const page=document.querySelector('main');
        const fade=!body.classList.contains('low-perf-mode') && !matchMedia('(prefers-reduced-motion: reduce)').matches
            && !path.startsWith('/test/') && page?.animate?.([{opacity:.72},{opacity:1}],{duration:180,easing:'ease-out'});
        return ()=>{
            if(fade)fade.cancel();
            window.removeEventListener('storage',sync);
            body.classList.remove('low-perf-mode');
        };
    },[path]);
    useEffect(()=>{
        const root=document.documentElement;
        const motion=matchMedia('(prefers-reduced-motion: reduce)');
        let last=Date.now(),frame=0,timer=0,x=0,y=0;
        function wake(e:Event){
            last=Date.now();
            if(root.hasAttribute('data-dozing')) root.removeAttribute('data-dozing');
            if(frame||motion.matches||document.body.classList.contains('low-perf-mode')||!(e instanceof PointerEvent))return;
            frame=requestAnimationFrame(()=>{
                frame=0;
                const nextX=Math.round((e.clientX/innerWidth*2-1)*2);
                const nextY=Math.round((e.clientY/innerHeight*2-1)*1.5);
                if(x===nextX && y===nextY)return;
                x=nextX;y=nextY;
                const faces=document.querySelectorAll<HTMLElement>('.kd-shell[data-lite=false] .kd-ask .kd-orb,[data-knobly-face]');
                for(const face of faces){
                    if(!face.getClientRects().length)continue;
                    face.style.setProperty('--look-x',x+'px');
                    face.style.setProperty('--look-y',y+'px');
                }
            });
        }
        const idle=setInterval(()=>{if(Date.now()-last>60000) root.dataset.dozing='';},10000);
        window.addEventListener('pointermove',wake,{passive:true});window.addEventListener('keydown',wake);window.addEventListener('pointerdown',wake);
        function respond(value:string){
            clearTimeout(timer);react(value); timer=window.setTimeout(()=>react(''),2300);
        }
        function result(e:Event){respond(e.type==='knobly-finish'?'Well done! 👏':e.type==='knobly-right'?'Correct! ✨':'Review and try again');}
        const events=['knobly-finish','knobly-right','knobly-revise'];
        events.forEach(type=>window.addEventListener(type,result));
        return ()=>{events.forEach(type=>window.removeEventListener(type,result));clearInterval(idle);clearTimeout(timer);cancelAnimationFrame(frame);
            window.removeEventListener('pointermove',wake);window.removeEventListener('pointerdown',wake);window.removeEventListener('keydown',wake);};
    },[]);
    const lesson=/^\/web-design\/(angularjs|photoshop)$/.test(path)||path==='/web-design/web-publishing'||/^\/(?:web-design\/(?:css|w3css|javascript)\/learn\/[\w-]+|python\/(?!handwritten-notes)[\w-]+|iot\/(?!notes)[\w-]+|html\/(?:intro|elements)|(?:ccc|olevel)\/chapter-\d+)$/.test(path);
    return <>
        {lesson&&<ReaderTools path={path}/>}
        {reaction&&<div className="kd-celebrate" data-win={reaction.startsWith('Well')} role="status"><img alt="" src="/knobly/portrait.webp"/>{reaction}</div>}
    </>;
}
