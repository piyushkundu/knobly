'use client';

import { useEffect, useRef, useState } from 'react';
import { Cloud, CloudFog, CloudLightning, CloudRain, CloudSnow, CloudSun, ExternalLink, MapPin, Moon, Play, Sun, Sunrise, Sunset, Youtube } from 'lucide-react';

export function clock12(time:string){
    if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))return ['--:--',''];
    const hour=Number(time.slice(0,2));
    return [String(hour%12||12).padStart(2,'0')+time.slice(2),hour>=12?'PM':'AM'];
}
export function Weather({ hour24, defaultCity, chooseCity, time, date, city, temp, icon, sunrise, sunset, locate, status }: {
    hour24?:boolean; defaultCity?:boolean; chooseCity?:(city:string)=>void; locate?: () => void; status?: string;
    time: string; date: string; city: string; temp: string | null; icon: string; sunrise: string; sunset: string;
}) {
    const [clock,period]=hour24?[time,'']:clock12(time);
    const hour = Number(time.split(':')[0]);
    const night = time < (sunrise || '06:00') || time >= (sunset || '19:00');
    const phase = night ? 'night' : hour < 10 ? 'dawn' : hour < 16 ? 'day' : 'dusk';
    const wet = icon === 'ph-cloud-rain' || icon === 'ph-cloud-lightning';
    const Icon = icon === 'ph-cloud-rain' ? CloudRain : icon === 'ph-cloud-snow' ? CloudSnow :
        icon === 'ph-cloud-lightning' ? CloudLightning : icon === 'ph-cloud-fog' ? CloudFog :
        night ? Moon : icon === 'ph-sun' ? Sun : icon === 'ph-cloud-sun' ? CloudSun : Cloud;
    return <section className="kd-weather" data-phase={phase} data-rain={wet} aria-label="Local time and weather">
        <svg aria-hidden className="kd-scene" viewBox="0 0 380 164" preserveAspectRatio="xMidYMax meet">
            {night && <g fill="#fff" className="kd-stars">
                {[[14,38],[42,74],[97,25],[126,53],[180,14],[201,71],[272,47],[296,28],[319,64],[350,19],[374,43]].map(([x,y],i) =>
                    <circle key={x} cx={x} cy={y} r={i % 2 ? 1.55 : 1} />)}
            </g>}
            <g className="kd-clouds" fill="#fff" opacity=".46">
                <path d="M134 62q2-9 13-8 7-20 25-5 14-1 15 13Z"/>
                <path d="M218 33q2-6 12-6 5-14 15-10 8 2 10 10 9-1 11 6Z"/>
                <path d="M310 81q3-9 13-8 12-14 23 0 11-1 14 8Z"/>
            </g>
            <circle className="kd-halo" cx="256" cy="87" r="33" fill="#fff" opacity=".18"/>
            {night ? <path d="M265 64a23 23 0 1 0 14 35 21 21 0 0 1-14-35Z" fill="#fffbe3" /> :
                <circle className="kd-sun" cx="256" cy="87" r="23" fill="#fff1aa" />}
            <path fill="var(--far)" d="M0 113 63 91 104 111 144 98 187 118 229 92 242 99 280 73 311 95 354 79 380 90V164H0Z"/>
            <path fill="white" opacity=".6" d="m256 90 24-17 20 15-14-5-7 5-6-5zM213 102l16-10 13 7-12-2-4 4-4-2z"/>
            <path fill="var(--middle)" d="M0 104Q29 104 78 127T214 121Q258 106 297 110T380 93V164H0Z"/>
            <path fill="var(--near)" d="M0 119Q83 119 167 148Q240 142 298 121T380 107V164H0Z"/>
            <g fill="var(--near)">{[306,315,329,343,352,360,373].map((x,i) => <path key={x}
                transform={'translate(' + x + ' ' + (123 - i * 2) + ') scale(' + (.55 + (i % 3) * .28) + ')'}
                d="M-8 0h16l-5-10h3L0-24-6-10h3Z"/>)}</g>
            <path fill="var(--front)" d="M0 135q80 21 152 15t112-10q76-9 116-23v47H0z"/>
        </svg>
        <div className="kd-weather-top">
            <div><time dateTime={time||undefined}>{clock} <em>{period}</em></time><span>{date}</span></div>
            <div className="kd-forecast">
                {temp&&<strong><Icon size={22}/>{temp}</strong>}
                <label title="Choose weather city"><MapPin size={12}/>
                    {city||'New Delhi'}{chooseCity&&<select aria-label="Weather city" value={city||'New Delhi'} onChange={e=>chooseCity(e.target.value)}>
                        {city==='My location'&&<option disabled>My location</option>}
                        {['New Delhi','Baraut','Baghpat','Meerut','Noida','Lucknow','Jaipur','Mumbai','Bengaluru','Kolkata','Chennai','Hyderabad'].map(x=><option key={x}>{x}</option>)}
                    </select>}{chooseCity&&' ▾'}
                </label>
                {(defaultCity??(city==='New Delhi'))&&<small>Default city</small>}
            </div>
        </div>
        {locate&&<button className="kd-locate" onClick={locate} title="Use my location for weather"
            aria-label="Use my location for weather" disabled={status==='Locating.' || status==='Updating.'}>
            <MapPin size={13}/><span role="status">{status||'Locate'}</span>
        </button>}
        {sunrise && sunset && <div className="kd-solar"><span title="Sunrise"><Sunrise size={15} />{hour24?sunrise:clock12(sunrise).join(" ")}</span>
            <span title="Sunset"><Sunset size={15} />{hour24?sunset:clock12(sunset).join(" ")}</span></div>}
    </section>;
}

type Video = { id: string; title: string; views: string; duration?: string };
export interface Player {
    seekTo(seconds:number, allowSeekAhead:boolean):void;
    destroy(): void; getDuration(): number; getCurrentTime(): number; getPlayerState(): number;
}
type YouTube = { Player: new (el: HTMLElement, options: object) => Player };
type Positions = Record<string, { time: number; duration: number }>;
let youtube: Promise<YouTube> | undefined;
export function playerAPI() {
    if (youtube) return youtube;
    const win = window as Window & { YT?: YouTube; onYouTubeIframeAPIReady?: () => void };
    youtube = new Promise<YouTube>((resolve, reject) => {
        if (win.YT?.Player) return resolve(win.YT);
        const previous = win.onYouTubeIframeAPIReady;
        const script = document.createElement('script');
        const timeout = window.setTimeout(() => reject(Error('Player timed out')), 12000);
        win.onYouTubeIframeAPIReady = () => {
            clearTimeout(timeout);
            if (win.YT?.Player) resolve(win.YT);
            previous?.();
        };
        script.src = 'https://www.youtube.com/iframe_api';
        script.onerror = () => { clearTimeout(timeout); reject(Error('Unable to load player')); };
        document.head.appendChild(script);
    }).catch(error=>{ youtube=undefined; throw error; });
    return youtube;
}

function timestamp(value: number) {
    return Math.floor(value / 60) + ':' + String(Math.floor(value % 60)).padStart(2, '0');
}

export function VideoPanel({ videos, uid, initial }: { initial?:string; videos: Video[]; uid?: string }) {
    const key = 'knobly-videos-v1:' + (uid || 'guest');
    const [active, select] = useState('');
    const [playing, play] = useState(false);
    const [failed, fail] = useState(false);
    const [positions, update] = useState<Positions>({});
    const frame = useRef<HTMLDivElement>(null);
    const saved = useRef<Positions>({});
    const current = videos.find(v => v.id === active) || videos[0];
    const id = current.id;
    const position = positions[id];
    useEffect(() => {
        try {
            const record = JSON.parse(localStorage.getItem(key) || '{}');
            saved.current = record.positions || {};
            update(saved.current);
            if (initial || record.last) select(initial || record.last);
        } catch { /* Private browsing */ }
    }, [key,initial]);

    useEffect(() => {
        const holder = frame.current;
        if (!playing || !holder) return;
        const target = document.createElement('div');
        holder.replaceChildren(target);
        let player: Player | undefined, disposed = false, timer: number | undefined;
        function remember() {
            if (!player?.getDuration || !player.getDuration()) return;
            const duration = Math.round(player.getDuration());
            const time = player.getPlayerState() === 0 ? duration : Math.floor(player.getCurrentTime());
            if (time < 1 && saved.current[id]?.time) return;
            saved.current = { ...saved.current, [id]: { time, duration } };
            if (!disposed) update(saved.current);
            try { localStorage.setItem(key, JSON.stringify({ last: id, positions: saved.current })); } catch { /* Optional */ }
        }
        playerAPI().then(api => {
            if (disposed) return;
            const previous = saved.current[id];
            player = new api.Player(target, {
                videoId: id, width: '100%', height: '100%',
                playerVars: { autoplay: 1, playsinline: 1, rel: 0, origin: location.origin,
                    start: previous && previous.time < previous.duration - 3 ? previous.time : 0 },
                events: { onReady: remember, onStateChange: remember, onError: () => { if (!disposed) fail(true); } },
            });
            timer = window.setInterval(remember, 5000);
        }).catch(() => { if (!disposed) fail(true); });
        window.addEventListener('pagehide', remember);
        return () => {
            disposed = true;
            clearInterval(timer);
            window.removeEventListener('pagehide', remember);
            remember();
            player?.destroy();
            holder.replaceChildren();
        };
    }, [id, playing, key]);
    const start = (next: string) => { fail(false); select(next); play(true); };
    const resume = position && position.time > 0 && position.time < position.duration - 3;
    const thumbnail = (video: Video) => {
        const point = positions[video.id];
        return <>
            <b className="kd-thumb-fallback" aria-hidden="true">K</b>
            <img onLoad={e=>{e.currentTarget.dataset.loaded='true';}} loading="lazy" src={'https://i.ytimg.com/vi/' + video.id + '/mqdefault.jpg'} alt="" onError={e => { e.currentTarget.hidden = true;e.currentTarget.dataset.loaded='failed'; }} />
            {(point?.duration || video.duration) && <small>{point?.duration ? timestamp(point.duration) : video.duration}</small>}
            {point?.duration > 0 && <progress value={point.time} max={point.duration} aria-label="Watched" />}
        </>;
    };
    return <section className="kd-video" aria-label="Knobly video lessons">
        <header><h2><Youtube size={21} />Video lessons</h2>
            <a href="https://youtube.com/@knobly1" target="_blank" rel="noopener noreferrer" aria-label="Open Knobly on YouTube"><ExternalLink size={16} /></a></header>
        <div className="kd-player">
            {playing ? <div className="kd-frame" ref={frame} /> :
                <button key={id} onClick={() => start(id)} aria-label={'Play ' + current.title}>
                    {thumbnail(current)}<i><Play fill="currentColor" size={22} /></i>
                </button>}
            {failed && <a href={'https://www.youtube.com/watch?v=' + id} target="_blank" rel="noopener noreferrer">Watch on YouTube <ExternalLink size={16} /></a>}
        </div>
        <div className="kd-video-title"><small>{playing ? 'Selected video' : resume ? 'Continue watching · ' + timestamp(position.time) : 'Featured lesson'}</small>
            <h3>{current.title}</h3></div>
        <div className="kd-playlist">{videos.filter(video => video.id !== id).map(video =>
            <button key={video.id} onClick={() => start(video.id)}>
                <span>{thumbnail(video)}</span><strong>{video.title}</strong><Play size={13} />
            </button>)}</div>
    </section>;
}
