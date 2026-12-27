'use client';

import { useEffect, useRef, useState } from 'react';
import { Eye, Maximize2, Minimize2, Minus, Monitor, Plus, Smartphone, X } from 'lucide-react';

type Device = 'desktop' | 'mobile';

function Devices({device, select}:{device:Device; select:(value:Device)=>void}) {
    return <div className="kh-switch" role="group" aria-label="Preview device">
        <button type="button" aria-pressed={device==='desktop'} onClick={()=>select('desktop')}><Monitor size={16}/>Desktop</button>
        <button type="button" aria-pressed={device==='mobile'} onClick={()=>select('mobile')}><Smartphone size={16}/>Mobile</button>
    </div>;
}

export default function DesignHistory() {
    const dialog=useRef<HTMLDialogElement>(null);
    const surface=useRef<HTMLDivElement>(null);
    const [device,setDevice]=useState<Device>('desktop');
    const [viewing,setViewing]=useState(false);
    const [zoom,setZoom]=useState(100);
    const [expanded,expand]=useState(false);

    useEffect(()=>{
        const sync = ()=>expand(!!surface.current && document.fullscreenElement===surface.current);
        document.addEventListener('fullscreenchange',sync);
        return ()=>document.removeEventListener('fullscreenchange',sync);
    },[]);

    function change(target:Device) {
        setDevice(target);
        setZoom(100);
    }
    function open() {
        change(window.matchMedia("(max-width: 600px)").matches ? "mobile" : "desktop");
        setViewing(true);
        dialog.current?.showModal();
    }
    function close() {
        if(document.fullscreenElement===surface.current && document.fullscreenElement) {
            void document.exitFullscreen().catch(()=>{});
        }
        dialog.current?.close();
    }
    async function toggleFullscreen() {
        const element=surface.current;
        if(!element)return;
        if (document.fullscreenElement===element) {
            await document.exitFullscreen().catch(()=>{});
            expand(false);
        } else if (expanded) expand(false);
        else {
            // Keep the edge-to-edge overlay available in browsers without native fullscreen.
            expand(true);
            if(document.fullscreenEnabled && element.requestFullscreen) {
                await element.requestFullscreen().catch(()=>{});
            }
        }
    }
    function resize(value:number) {
        const next=Math.max(100,Math.min(300,value));
        const area=surface.current?.querySelector<HTMLElement>('.kh-scroll');
        if(area) {
            const x=(area.scrollLeft+area.clientWidth/2)/area.scrollWidth;
            const y=(area.scrollTop+area.clientHeight/2)/area.scrollHeight;
            requestAnimationFrame(()=>{
                area.scrollLeft=x*area.scrollWidth-area.clientWidth/2;
                area.scrollTop=y*area.scrollHeight-area.clientHeight/2;
            });
        }
        setZoom(next);
    }

    return <div className="kh" id="design-history">
        <dt>Version history</dt>
        <dd>
            <div className="kh-release">
                <span>Version 2.0 <small>2027</small></span>
                <span className="kh-current">Current</span>
            </div>
            <button className="kh-release" type="button" aria-haspopup="dialog" onClick={open}>
                <span>Version 1.0 <small>2026</small></span>
                <span className="kh-link"><Eye size={16} aria-hidden/>View preview</span>
            </button>
            <dialog ref={dialog} className="kh-dialog" aria-label="Knobly Version 1.0 home page preview" data-expanded={expanded}
                onClose={()=>{expand(false);setViewing(false);}}
                onClick={event=>{if(event.target===dialog.current)close();}}>
                <div ref={surface} className="kh-surface">
                    <div className="kh-toolbar">
                        <strong>Knobly 1.0 · 2026</strong>
                        <button type="button" aria-label={expanded?'Exit full screen':'Full screen'} onClick={toggleFullscreen}>
                            {expanded?<Minimize2 size={19}/>:<Maximize2 size={19}/>}
                        </button>
                        <button type="button" aria-label="Close preview" onClick={close}><X size={21}/></button>
                    </div>
                    <div className="kh-controls">
                        <Devices device={device} select={change}/>
                    </div>
                    <div className="kh-scroll" key={device} tabIndex={0} role="region" aria-label="Version 1.0 screenshot">
                        {viewing && <div className="kh-zoom" style={{
                            width:'calc(min(100cqw, '+(device==='desktop'?'160':'46.2633')+'cqh) * '+zoom/100+')',
                            aspectRatio:device==='desktop'?'1440/900':'390/843',
                        }}>
                            <img src={'/knobly/history/2026-'+device+'.jpg'} alt={'Knobly Version 1.0 home page on '+device}
                                width={device==='desktop'?1440:390} height={device==='desktop'?900:843} draggable={false}/>
                        </div>}
                    </div>
                    <div className="kh-zoom-tools" role="group" aria-label="Zoom">
                        <button type="button" aria-label="Zoom out" disabled={zoom===100} onClick={()=>resize(zoom-25)}><Minus size={18}/></button>
                        <output aria-live="polite">{zoom}%</output>
                        <button type="button" aria-label="Zoom in" disabled={zoom===300} onClick={()=>resize(zoom+25)}><Plus size={18}/></button>
                        <button type="button" onClick={()=>resize(100)}>Fit to screen</button>
                    </div>
                </div>
            </dialog>
        </dd>
    </div>;
}
