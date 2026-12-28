'use client';

import { useEffect, useRef, useState } from 'react';
import { Camera, RotateCw, Upload, X } from 'lucide-react';
import { pictures, profilePicture } from '@/lib/student-profile';

type Props = {
    original: string | null; name: string; source: string | null; value: string;
    save: (value: string) => boolean;
};

export default function ProfilePhoto({ original, name, source, value, save }: Props) {
    const modal = useRef<HTMLDialogElement>(null);
    const canvas = useRef<HTMLCanvasElement>(null);
    const [image, setImage] = useState<HTMLImageElement | null>(null);
    const [pictureState, setPictureState] = useState<{url:string; ok:boolean}>();
    const [zoom, setZoom] = useState(1);
    const [angle, setAngle] = useState(0);
    const [x, moveX] = useState(0), [y, moveY] = useState(0);
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    const [choice, choose] = useState(value);
    const version = useRef(0);
    const initial = name.slice(0,1).toUpperCase();
    function reset() {
        ++version.current;
        setBusy(false); setError(''); setImage(null);
        setZoom(1); setAngle(0); moveX(0); moveY(0);
    }
    function open() {
        reset(); choose(value); modal.current?.showModal();
    }
    async function pick(file: File) {
        reset();
        const ticket = version.current;
        if (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size > 8 * 1024 * 1024) {
            setError('Choose a JPG, PNG or WebP file up to 8 MB.'); return;
        }
        const url = URL.createObjectURL(file);
        setBusy(true);
        try {
            const photo = new Image();
            photo.src = url;
            await photo.decode();
            if (photo.naturalWidth * photo.naturalHeight > 36000000) throw Error();
            if (ticket === version.current) setImage(photo);
        } catch {
            if (ticket === version.current) setError('Choose a smaller, readable image (up to 36 megapixels).');
        } finally {
            URL.revokeObjectURL(url);
            if (ticket === version.current) setBusy(false);
        }
    }
    useEffect(() => {
        if (!image) return;
        const ctx = canvas.current?.getContext('2d');
        if (!ctx) return;
        const size = ctx.canvas.width;
        const scale = size * zoom / Math.min(image.naturalWidth, image.naturalHeight);
        const width = image.naturalWidth * scale, height = image.naturalHeight * scale;
        const dx = ((angle % 180 ? height : width) - size) * x / 200;
        const dy = ((angle % 180 ? width : height) - size) * y / 200;
        ctx.save();
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, size, size);
        ctx.translate(size/2 + dx, size/2 + dy);
        ctx.rotate(angle * Math.PI / 180);
        ctx.drawImage(image, -width/2, -height/2, width, height);
        ctx.restore();
    }, [image, zoom, angle, x, y]);
    function commit() {
        let next = choice;
        if (image && canvas.current) {
            next = canvas.current.toDataURL('image/jpeg', .86);
            if (next.length > 150000) next = canvas.current.toDataURL('image/jpeg', .64);
        }
        if (save(next)) modal.current?.close();
        else setError('Could not save this picture. Check available browser storage.');
    }
    return <>
        <button type="button" className="kp-portrait" onClick={open} aria-label="Change profile picture">
            {source && pictureState?.url!==source && <i className="kl-image" aria-hidden="true"/>}
                {source && (pictureState?.url!==source || pictureState.ok)
                    ? <img key={source} src={source} alt="" onLoad={()=>setPictureState({url:source,ok:true})} onError={()=>setPictureState({url:source,ok:false})}/>
                    : <b>{initial}</b>}
            <span><Camera size={17}/></span>
        </button>
        <div className="kp-photo-links">
            <button onClick={open}>Change photo</button>
            {source && <button onClick={() => { open(); choose('initial'); }}>Remove</button>}
        </div>
        <dialog className="kp-modal" ref={modal} aria-label="Profile picture" onClose={reset}>
            <div className="kp-box">
                <div className="kp-line"><strong>Profile picture</strong>
                    <button aria-label="Close photo editor" onClick={()=>modal.current?.close()}><X size={19}/></button></div>
                <label className="kp-upload"><Upload size={17}/> Choose photo
                    <input type="file" accept="image/jpeg,image/png,image/webp" onChange={event=>{
                        const file = event.target.files?.[0]; event.target.value = '';
                        if (file) void pick(file);
                    }}/>
                </label>
                <small>JPG, PNG or WebP · Up to 8 MB</small>
                {image ? <>
                    <canvas width={320} height={320} ref={canvas} aria-label="Cropped photo preview"/>
                    <button className="kp-link" onClick={()=>{setAngle((angle + 90) % 360); moveX(0); moveY(0);}}><RotateCw size={16}/> Rotate</button>
                    <label>Zoom<input type="range" min={1} max={4} step={0.05} value={zoom} onChange={e=>setZoom(+e.target.value)}/></label>
                    <label>Horizontal<input type="range" min={-100} max={100} value={x} onChange={e=>moveX(+e.target.value)}/></label>
                    <label>Vertical<input type="range" min={-100} max={100} value={y} onChange={e=>moveY(+e.target.value)}/></label>
                </> : <div className="kp-choices">
                    {pictures.filter(id=>id!=='account'||original).map(id=>{
                        const url = profilePicture(id, original);
                        return <button key={id} aria-pressed={choice===id} onClick={()=>choose(id)}>
                            {url ? <img src={url} alt=""/> : <b>{initial}</b>}
                            {id==='account'?'Original':id==='initial'?'Initial':id}
                        </button>;
                    })}
                </div>}
                {choice==='initial' && !image && <p>Your initial will replace the photo on Knobly.</p>}
                {error && <p role="alert">{error}</p>}
                <div className="kp-line">
                    <button onClick={()=>modal.current?.close()}>Cancel</button>
                    <button className="kp-action" disabled={busy || (!image && choice===value)} onClick={commit}>
                        {busy ? 'Loading…' : !image && choice==='initial' ? 'Use initial' : 'Save photo'}
                    </button>
                </div>
            </div>
        </dialog>
    </>;
}