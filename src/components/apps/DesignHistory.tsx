'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Columns2, Maximize2, Minimize2, Minus, Monitor, Plus, Smartphone, X } from 'lucide-react';

const editions = [
    { year:'2026', status:'Previous design', desktop:'/knobly/history/2026-desktop.jpg', mobile:'/knobly/history/2026-mobile.jpg' },
    { year:'2027', status:'Current design', desktop:'/knobly/history/2027-desktop.svg', mobile:'/knobly/history/2027-mobile.svg' },
] as const;
type Edition = typeof editions[number];
type Device = 'desktop' | 'mobile';
type View = Edition['year'] | 'compare';

function Devices({device, select}:{device:Device; select:(value:Device)=>void}) {
    return <div className="kh-switch" role="group" aria-label="Preview device">
        <button type="button" aria-pressed={device==='desktop'} onClick={()=>select('desktop')}><Monitor size={16}/>Desktop</button>
        <button type="button" aria-pressed={device==='mobile'} onClick={()=>select('mobile')}><Smartphone size={16}/>Mobile</button>
    </div>;
}

function Snapshot({edition,device}:{edition:Edition; device:Device}) {
    return <img src={edition[device]} alt={'Knobly '+edition.year+' home page on '+device}
        width={device==='desktop'?1440:390} height={device==='desktop'?900:843} draggable={false}/>;
}

export default function DesignHistory() {
    const dialog=useRef<HTMLDialogElement>(null);
    const surface=useRef<HTMLDivElement>(null);
    const [device,setDevice]=useState<Device>('desktop');
    const [view,setView]=useState<View>('2026');
    const [zoom,setZoom]=useState(100);
    const [expanded,expand]=useState(false);
    const selection=editions.filter(e=>view==='compare'||e.year===view);

    useEffect(()=>{
        const sync = ()=>expand(!!surface.current && document.fullscreenElement===surface.current);
        document.addEventListener('fullscreenchange',sync);
        return ()=>document.removeEventListener('fullscreenchange',sync);
    },[]);

    function change(next:View, target=device) {
        setView(next);
        setDevice(target);
        setZoom(100);
    }
    function open(next:View) {
        change(next);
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
        for(const area of surface.current?.querySelectorAll<HTMLElement>('.kh-scroll') || []) {
            const x=(area.scrollLeft+area.clientWidth/2)/area.scrollWidth;
            const y=(area.scrollTop+area.clientHeight/2)/area.scrollHeight;
            requestAnimationFrame(()=>{
                area.scrollLeft=x*area.scrollWidth-area.clientWidth/2;
                area.scrollTop=y*area.scrollHeight-area.clientHeight/2;
            });
        }
        setZoom(next);
    }

    return <section className="kh" aria-labelledby="kh-title" id="design-history">
        <h3 id="kh-title">The Evolution of Knobly</h3>
        <div className="kh-intro">
            <p>See how the home page changed from 2026 to 2027.</p>
            <Devices device={device} select={setDevice}/>
        </div>
        <div className="kh-cards" data-device={device}>
            {editions.map(edition=><button type="button" className="kh-card" key={edition.year}
                aria-label={'View Knobly '+edition.year+' '+device+' preview'} onClick={()=>open(edition.year)}>
                <span className="kh-label"><strong>Knobly {edition.year}</strong>
                    <small data-current={edition.year==='2027'}>{edition.status}</small></span>
                <span className="kh-preview"><Snapshot edition={edition} device={device}/></span>
                <span className="kh-link">View preview <ArrowUpRight size={16}/></span>
            </button>)}
        </div>
        <button className="kh-compare" type="button" onClick={()=>open('compare')}><Columns2 size={17}/>Compare designs</button>

        <dialog ref={dialog} className="kh-dialog" aria-label="Knobly home page preview" data-expanded={expanded}
            onClose={()=>{expand(false);setZoom(100);}}
            onClick={event=>{if(event.target===dialog.current)close();}}>
            <div ref={surface} className="kh-surface">
                <div className="kh-toolbar">
                    <strong>Knobly home</strong>
                    <button type="button" aria-label={expanded?'Exit full screen':'Full screen'} onClick={toggleFullscreen}>
                        {expanded?<Minimize2 size={19}/>:<Maximize2 size={19}/>}
                    </button>
                    <button type="button" aria-label="Close preview" onClick={close}><X size={21}/></button>
                </div>
                <div className="kh-controls">
                    <div className="kh-switch" role="group" aria-label="Choose design">
                        {(['2026','compare','2027'] as const).map(v=><button key={v} type="button"
                            aria-pressed={view===v} onClick={()=>change(v)}>{v==='compare'?'Compare':v}</button>)}
                    </div>
                    <Devices device={device} select={target=>change(view,target)}/>
                </div>
                <div className="kh-frames" data-device={device} data-compare={view==='compare'} key={device+view}>
                    {selection.map(edition=><figure key={edition.year}>
                        <figcaption>Knobly {edition.year} · {edition.status}</figcaption>
                        <div className="kh-scroll" tabIndex={0} role="region" aria-label={'Knobly '+edition.year+' image'}>
                            <div className="kh-zoom" style={{
                                width:'calc(min(100cqw, '+(device==='desktop'?'160':'46.2633')+'cqh) * '+zoom/100+')',
                                aspectRatio:device==='desktop'?'1440/900':'390/843',
                            }}>
                                <Snapshot edition={edition} device={device}/>
                            </div>
                        </div>
                    </figure>)}
                </div>
                <div className="kh-zoom-tools" role="group" aria-label="Zoom">
                    <button type="button" aria-label="Zoom out" disabled={zoom===100} onClick={()=>resize(zoom-25)}><Minus size={18}/></button>
                    <output aria-live="polite">{zoom}%</output>
                    <button type="button" aria-label="Zoom in" disabled={zoom===300} onClick={()=>resize(zoom+25)}><Plus size={18}/></button>
                    <button type="button" onClick={()=>resize(100)}>Fit to screen</button>
                </div>
            </div>
        </dialog>
    </section>;
}