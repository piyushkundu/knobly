'use client';

import { useEffect, useRef, useState } from 'react';
import { courses, latestCourses, findLessons, finished, freshJournal, hindiPicks, picks, readJournal, readProgress, timeLabel, type Course, type ExploreLaunch, type Lesson, type Progress } from '@/lib/explore';
import { ArrowRight, Bookmark, ChevronRight, Expand, ScanEye, Cloud, CloudFog, CloudLightning, CloudRain, CloudSnow, CloudSun, ExternalLink, MapPin, Moon, Play, Sun, Sunrise, Sunset, Youtube } from 'lucide-react';

export function clock12(time:string){
    if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))return ['--:--',''];
    const hour=Number(time.slice(0,2));
    return [String(hour%12||12).padStart(2,'0')+time.slice(2),hour>=12?'PM':'AM'];
}
export function Weather({ pending, retry, hour24, defaultCity, chooseCity, time, date, city, temp, icon, sunrise, sunset, locate, status }: {
    pending?:boolean; retry?:()=>void;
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
                {!temp&&pending&&<span className="kl-value kl-weather" role="status" aria-label="Loading weather"/>}
                {!temp&&retry&&<button className="kl-retry" onClick={retry}>Retry weather</button>}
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

type Video = Lesson & {duration?:string};
export interface Player {
    seekTo(seconds:number, allowSeekAhead:boolean):void;
    destroy(): void; getDuration(): number; getCurrentTime(): number; getPlayerState(): number;
}
type YouTube = { Player: new (el: HTMLElement, options: object) => Player };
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

const sections = ['For You', 'Playlists', 'Discover'] as const;
type PanelProps = {
    videos:Video[]; uid?:string; recent?:string[]; onExplore:(target?:ExploreLaunch)=>void;
};

function recentCourse(catalog:Course[], recent:string[]) {
    for (const name of recent) {
        const label = /web design|web studio/i.test(name) ? 'HTML' : /IT tools/i.test(name) ? 'Writer' : name;
        const match = catalog.find(c=>label.toLowerCase().startsWith(c.label.toLowerCase()));
        if (match) return match;
    }
}

function Preview({video,cover}:{video:Video;cover?:string}) {
    return <>
        <b className="kd-thumb-fallback" aria-hidden="true">K</b>
        <img loading="lazy" src={cover || 'https://i.ytimg.com/vi/'+video.id+'/mqdefault.jpg'} alt=""
            onLoad={e=>{e.currentTarget.dataset.loaded='true';}} onError={e=>{e.currentTarget.dataset.loaded='failed';}}/>
    </>;
}

export function VideoPanel({ videos, uid, recent=[], onExplore }:PanelProps) {
    const key = 'knobly-videos-v1:' + (uid || 'guest');
    const journalKey = 'knobly-explore-v1:' + (uid || 'guest');
    const [tab,setTab] = useState<typeof sections[number]>('For You');
    const [catalog,setCatalog] = useState(courses);
    const [active, select] = useState('');
    const [playing, play] = useState(false);
    const [failed, fail] = useState(false);
    const [progress, update] = useState<Progress>({positions:{}});
    const [journal,setJournal] = useState(freshJournal);
    const [temporary, warn] = useState(false);
    const frame = useRef<HTMLDivElement>(null);
    const saved = useRef(progress);
    const body = useRef<HTMLDivElement>(null);

    useEffect(() => {
        try {
            saved.current = readProgress(localStorage.getItem(key));
            update(saved.current);
            setJournal(readJournal(localStorage.getItem(journalKey)));
        } catch { warn(true); }
        const controller = new AbortController();
        latestCourses(controller.signal).then(data=>{
            if (!controller.signal.aborted) setCatalog(data);
        }).catch(()=>{ /* Keep the bundled playlists. */ });
        return ()=>controller.abort();
    }, [key,journalKey]);

    const {positions,last} = progress;
    const done = (v:Lesson) => finished(positions[v.id]) || journal.done.includes(v.id);
    const unfinished = (v:Lesson) => positions[v.id]?.time > 0 && !done(v);
    const preferred = recentCourse(catalog,recent);
    const recommendations = findLessons([...(preferred?.items || []),...videos],'');
    const library = findLessons([...recommendations,...catalog.flatMap(c=>c.items),...hindiPicks,...picks],'');
    const resume = library.find(v=>v.id===last && unfinished(v)) || library.find(unfinished);
    const current = library.find(v=>v.id===active) || resume || recommendations.find(v=>!done(v)) || library[0];
    const id = current.id;
    const position = positions[id];
    const bookmarked = journal.saved.includes(id);
    const course = catalog.find(c=>c.items.some(item=>item.id===id));
    const next = findLessons([...recommendations,...(course?.items || [])],'').filter(v=>v.id!==id && !done(v)).slice(0,5);
    const label = playing ? 'Now playing' : unfinished(current) ? 'Continue watching · '+timeLabel(position.time)
        : course && course===preferred ? 'For you · '+course.label : 'Featured lesson';

    useEffect(() => {
        const holder = frame.current;
        if (!playing || !holder) return;
        const target = document.createElement('div');
        holder.replaceChildren(target);
        let player: Player | undefined, disposed = false, timer: number | undefined;
        function remember() {
            if (!player?.getDuration) return;
            const duration = Math.round(player.getDuration());
            const time = player.getPlayerState() === 0 ? duration : Math.floor(player.getCurrentTime());
            if (!Number.isFinite(duration) || duration <= 0 || !Number.isFinite(time) || time < 1) return;
            if (saved.current.last === id && saved.current.positions[id]?.time === time) return;
            saved.current = { last:id, positions:{...saved.current.positions, [id]:{time,duration}} };
            if (!disposed) update(saved.current);
            try { localStorage.setItem(key, JSON.stringify(saved.current)); } catch { /* Optional */ }
        }
        playerAPI().then(api => {
            if (disposed) return;
            const previous = saved.current.positions[id];
            player = new api.Player(target, {
                videoId: id, width: '100%', height: '100%',
                playerVars: { autoplay: 1, playsinline: 1, rel: 0, origin: window.location.origin,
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
    // Include the final position captured when a tab change destroys the player.
    useEffect(()=>{update(saved.current);},[tab]);
    function switchTab(section:typeof tab) {
        if (tab===section) return;
        play(false);
        fail(false);
        setTab(section);
    }
    function start(nextId:string) {
        fail(false);
        select(nextId);
        play(true);
        body.current?.scrollTo(0,0);
    }
    function bookmark() {
        const updated = {...journal, saved:bookmarked ? journal.saved.filter(v=>v!==id) : [id,...journal.saved]};
        setJournal(updated);
        try { localStorage.setItem(journalKey,JSON.stringify(updated)); } catch { warn(true); }
    }
    function thumbnail(video:Video) {
        const point = positions[video.id];
        const duration = point?.duration ? timeLabel(point.duration) : video.duration || (video.minutes ? '≈ '+video.minutes+' min' : '');
        return <>
            <Preview video={video}/>
            {duration && <small>{duration}</small>}
            {point?.duration > 0 && <progress value={point.time} max={point.duration} aria-label="Watched" />}
        </>;
    }
    function playlist(c:Course) {
        const completed = c.items.filter(done).length;
        const first = c.items.find(v=>v.id===last && unfinished(v)) || c.items.find(unfinished) || c.items.find(v=>!done(v)) || c.items[0];
        if (!first) return null;
        return <button className="kd-pick" key={c.id} onClick={()=>onExplore({lesson:first,course:c})}>
            <span className="kd-cover"><Preview video={c.items[0]} cover={c.cover}/></span>
            <span className="kd-caption"><strong>{c.name}</strong>
                <small>{c.items.length} videos{completed>0 && ' · '+completed+' completed'}</small>
                <progress aria-label={c.label+' lessons completed'} value={completed} max={c.items.length}/>
            </span><ChevronRight size={15}/>
        </button>;
    }
    return <section className="kd-video" aria-label="Knobly video lessons">
        <header><h2><Youtube size={21} />Knobly Explore</h2>
            <a href="https://youtube.com/@knobly1" target="_blank" rel="noopener noreferrer" aria-label="Open Knobly on YouTube"><ExternalLink size={16} /></a></header>
        <div className="kd-video-tabs" role="group" aria-label="Video sections">
            {sections.map(name=><button key={name} aria-pressed={tab===name} onClick={()=>switchTab(name)}>{name}</button>)}
        </div>
        <div className="kd-video-body custom-scroll" key={tab} ref={body}>
            {tab==='For You' && <>
                <div className="kd-player">
                    {playing ? <div className="kd-frame" ref={frame} /> :
                        <button key={id} onClick={()=>start(id)} aria-label={'Play '+current.title}>
                            {thumbnail(current)}<i><Play fill="currentColor" size={22}/></i>
                        </button>}
                    {failed && <a href={'https://www.youtube.com/watch?v='+id} target="_blank" rel="noopener noreferrer">Watch on YouTube <ExternalLink size={16}/></a>}
                </div>
                <div className="kd-video-title">
                    <div><small>{label}</small><h3>{current.title}</h3></div>
                    <button aria-label={bookmarked?'Remove from saved':'Save for later'} title={bookmarked?'Remove from saved':'Save for later'}
                        aria-pressed={bookmarked} onClick={bookmark}><Bookmark size={16} fill={bookmarked?'currentColor':'none'}/></button>
                    <button aria-label="Open lesson in Explore" title="Open lesson in Explore" onClick={()=>onExplore({lesson:current,course})}><Expand size={16}/></button>
                </div>
                {temporary && <small role="status">Changes last for this visit only.</small>}
                <div className="kd-playlist">{next.map(video =>
                    <button key={video.id} onClick={()=>start(video.id)}>
                        <span>{thumbnail(video)}</span><strong>{video.title}</strong><Play size={13}/>
                    </button>)}</div>
            </>}
            {tab==='Playlists' && catalog.map(playlist)}
            {tab==='Discover' && <>
                <button className="kd-daily" onClick={()=>onExplore({challenge:true})}>
                    <ScanEye size={23}/><span><strong>Daily challenge</strong><small>Test your observation skills</small></span><ChevronRight size={16}/>
                </button>
                {[...hindiPicks,...picks].map(lesson=><button className="kd-pick" key={lesson.id} onClick={()=>onExplore({lesson})}>
                    <span className="kd-cover"><Preview video={lesson}/></span>
                    <span className="kd-caption"><small>{lesson.language==='hi'?'हिंदी':'English'} · {lesson.topic}{lesson.minutes && ' · '+lesson.minutes+' min'}</small>
                        <strong>{lesson.title}</strong><small>{lesson.author}</small></span>
                    <Play size={13}/>
                </button>)}
            </>}
        </div>
        <button className="kd-all-videos" onClick={()=>onExplore()}>Explore all videos <ArrowRight size={15}/></button>
    </section>;
}
