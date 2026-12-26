'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ChevronRight, Copy, ExternalLink, Eye, EyeOff, FolderInput, Info, Pin, PinOff, Star, StarOff } from 'lucide-react';
import type { KnoblyApp } from '@/types/app';

type Options = {
    app: KnoblyApp; position: {x:number;y:number;origin:string};
    favourite:boolean; pinned:boolean; hidden:boolean;
    close:()=>void; save:()=>void; pin:()=>void; hide:()=>void;
    move:(to:string)=>void; announce:(text:string)=>void;
};

export function AppOptions({app,position,favourite,pinned,hidden,close,save,pin,hide,move,announce}:Options){
    const box=useRef<HTMLDivElement>(null);
    const [panel,change]=useState<'main'|'move'|'info'|'link'>('main');
    let url='';
    try {
        const destination=new URL(app.link?.startsWith('__')?'/?open='+encodeURIComponent(app.id):app.link!,location.origin);
        if(['https:','http:'].includes(destination.protocol))url=destination.href;
    } catch { /* No navigation for invalid links. */ }
    useEffect(()=>{
        const prior=document.activeElement;
        const outside=(event:Event)=>{ if(!box.current?.contains(event.target as Node))close(); };
        document.addEventListener('pointerdown',outside,true);
        window.addEventListener('resize',close);
        document.addEventListener('scroll',outside,true);
        return ()=>{
            document.removeEventListener('pointerdown',outside,true);
            window.removeEventListener('resize',close);
            document.removeEventListener('scroll',outside,true);
            if(prior instanceof HTMLElement && prior.isConnected && box.current?.contains(document.activeElement))prior.focus({preventScroll:true});
        };
    },[]);
    useEffect(()=>{box.current?.querySelector('button')?.focus({preventScroll:true});},[panel]);
    function run(action:()=>void,message:string){action();close();announce(message);}
    return <div className="kd-app-menu kw-menu" role="menu" aria-label={app.name+' options'} ref={box}
        style={{top:position.y,left:position.x,transformOrigin:position.origin}}
        onContextMenu={e=>{e.preventDefault();e.stopPropagation();}} onClick={e=>e.stopPropagation()}
        onKeyDown={e=>{
            if(e.key==='Escape'){e.stopPropagation(); if(panel==='main')close();else change('main');return;}
            if(e.key==='Tab'){close();return;}
            if(!['ArrowUp','ArrowDown','Home','End'].includes(e.key))return;
            e.preventDefault();
            const items=Array.from(box.current!.querySelectorAll('button'));
            const index=items.indexOf(document.activeElement as HTMLButtonElement);
            items[e.key==='Home'?0:e.key==='End'?items.length-1:(index+(e.key==='ArrowUp'?-1:1)+items.length)%items.length]?.focus();
        }}>
        <strong>{app.name}</strong>
        {panel!=='main'&&<button role="menuitem" onClick={()=>change('main')}><ArrowLeft/>Back</button>}
        {panel==='main'&&<>
            <button role="menuitem" onClick={()=>run(save,favourite?'Removed from Favourites':'Added to Favourites')}>
                {favourite?<><StarOff/>Remove from Favourites</>:<><Star/>Add to Favourites</>}</button>
            <button role="menuitem" onClick={()=>run(pin,pinned?'App unpinned':'Pinned to top')}>
                {pinned?<><PinOff/>Unpin app</>:<><Pin/>Pin to top</>}</button>
            <hr/>
            {url&&<>
                <button role="menuitem" onClick={()=>{window.open(url,'_blank','noopener,noreferrer');close();}}><ExternalLink/>Open in new tab</button>
                <button role="menuitem" onClick={async()=>{
                    try{await navigator.clipboard.writeText(url);close();announce('Link copied');}
                    catch{change('link');}
                }}><Copy/>Copy link</button>
            </>}
            <button role="menuitem" onClick={()=>change('move')}><FolderInput/>Move to<ChevronRight/></button>
            <button role="menuitem" onClick={()=>change('info')}><Info/>App information</button>
            <button role="menuitem" onClick={()=>run(hide,hidden?'App restored':'Hidden · Find in All apps → Hidden')}>
                {hidden?<><Eye/>Show app</>:<><EyeOff/>Hide app</>}</button>
        </>}
        {panel==='move'&&['Main','OLevel','CCC'].map(group=><button role="menuitem" key={group} onClick={()=>move(group)}>Move to {group==='OLevel'?'O Level':group}</button>)}
        {panel==='info'&&<p>{app.type}<br/>{app.category==='OLevel'?'O Level':app.category}{pinned?' · Pinned':''}{favourite?' · Favourite':''}{url&&<small>{url}</small>}</p>}
        {panel==='link'&&<input aria-label="App link" readOnly value={url} onFocus={e=>e.target.select()}/>}
    </div>;
}
