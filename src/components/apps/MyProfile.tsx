'use client';

import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { collection, getDocs, limit, query, where } from 'firebase/firestore';
import { ArrowRight, Bookmark, BookOpen, ChevronRight, ClipboardCheck, Clock3, CloudCheck, CloudOff, Target, LogIn,
    Flame, GraduationCap, Pencil, RefreshCw, RotateCcw, Star } from 'lucide-react';
import { db } from '@/lib/firebase';
import { useAuth } from '@/context/AuthContext';
import { useLearning } from '@/components/learning/useLearning';
import { readLog, streak, studyDay, studyKey } from '@/lib/study-activity';
import { subjects, profilePicture, type StudentProfile } from '@/lib/student-profile';
import { KNOBLY_PAGES } from '@/lib/knobly-pages';
import ProfilePhoto from './ProfilePhoto';
import { retrySync, updateStudent, useSyncStatus } from './StudentSync';
import './my-profile.css';

type Props = {
    user: User; profile: StudentProfile; picture: string | null; avatar: string;
    username: string | null; admin: boolean;
};

function Editor({ user, profile, close, saveGuest }: { user?: User; profile: StudentProfile; close: () => void; saveGuest?: (draft: StudentProfile) => void }) {
    const { changeDisplayName } = useAuth();
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);
    const [dirty, setDirty] = useState(false);
    useEffect(() => {
        if (!dirty) return;
        const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = true; };
        window.addEventListener('beforeunload', warn);
        return () => window.removeEventListener('beforeunload', warn);
    }, [dirty]);
    return <form className="kp-box kp-editor" onChange={()=>setDirty(true)} onSubmit={async event=>{
        event.preventDefault();
        if (saving) return;
        const entries = new FormData(event.currentTarget);
        const text = (key: string) => String(entries.get(key) || '').trim();
        const name = text('name');
        if (!name) { setError('Enter your name.'); return; }
        setSaving(true);
        try {
            const draft = { name, course: text('course'), institute: text('institute'), session: text('session'), bio: text('bio') };
            if (!user) { saveGuest?.(draft); close(); return; }
            if (name !== user.displayName) await changeDisplayName(name);
            if (!updateStudent(user.uid, draft)) {
                setError('Could not save all details. Check browser storage.'); return;
            }
            close();
        } catch { setError('Could not update your name. Check your connection and try again.'); }
        finally { setSaving(false); }
    }}>
        <label>Display name<input name="name" required autoComplete="name" maxLength={user ? 50 : 20} defaultValue={profile.name || user?.displayName || ''}/></label>
        <label>Course<select name="course" defaultValue={profile.course || ''}>
            <option value="">Select course</option>{subjects.map(item=><option key={item}>{item}</option>)}
        </select></label>
        <label>Institute<input name="institute" maxLength={90} defaultValue={profile.institute} placeholder="Optional"/></label>
        <label>Exam session<input name="session" maxLength={32} defaultValue={profile.session} placeholder="e.g. July 2027"/></label>
        <label>About me<textarea name="bio" rows={2} maxLength={160} defaultValue={profile.bio} placeholder="What are you learning?"/></label>
        <small>{user ? 'Your display name can appear in rankings. The other details are for your account.' : 'Your name stays in this browser. Other guest details are only kept in this tab.'}</small>
        {error && <p role="alert">{error}</p>}
        <div className="kp-line"><button type="button" disabled={saving} onClick={close}>Cancel</button>
            <button className="kp-action" disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</button></div>
    </form>;
}

function AccountSummary({ user, profile }: Pick<Props,'user'|'profile'>) {
    const course = profile.course === 'CCC' ? 'ccc' : 'olevel';
    const { data, loading } = useLearning(user, course);
    const [points, setPoints] = useState<number | null>(null);
    const [tests, setTests] = useState<number | null>(null);
    const [error, setError] = useState(false);
    useEffect(()=>{
        let alive = true;
        const owner = where('user_id','==',user.uid);
        getDocs(query(collection(db, 'exam_user_state'), owner, limit(1))).then(snapshot=>{
            const state = snapshot.docs[0]?.data();
            if (alive) setPoints(state?.total_points || state?.total_xp || 0);
        }).catch(()=>{ if (alive) setError(true); });
        getDocs(query(collection(db, 'exam_attempts'), owner)).then(snapshot=>{
            const ids = new Set(snapshot.docs.map(item=>item.data())
                .filter(a=>a.test_id && ['SUBMITTED','AUTO_SUBMITTED'].includes(a.status)).map(a=>a.test_id));
            if (alive) setTests(ids.size);
        }).catch(()=>{ if (alive) setError(true); });
        return ()=>{ alive = false; };
    },[user]);
    useSyncStatus(user.uid);
    const href = '/practice?course=' + course;
    return <LearningSummary uid={user.uid} points={points} tests={tests} error={error}>
        <section className="kp-box">
            <strong>{course==='ccc'?'CCC':'O Level'} revision</strong>
            <a className="kp-row" href={href+'&mode=wrong'}><RotateCcw size={17}/>Wrong answers<b>{data?.wrongCount ?? (loading?<i className="kl-value" aria-label="Loading" role="status"/>:'')}</b><ChevronRight size={15}/></a>
            <a className="kp-row" href={href+'&mode=bookmarks'}><Bookmark size={17}/>Bookmarks<b>{data?.bookmarks.length ?? (loading?<i className="kl-value" aria-label="Loading" role="status"/>:'')}</b><ChevronRight size={15}/></a>
            <a className="kp-link" href={'/dashboard?course='+course}>Full dashboard <ArrowRight size={16}/></a>
        </section>
    </LearningSummary>;
}

function LearningSummary({uid, points, tests, error, children}:{
    uid?: string; points?: number | null; tests?: number | null; error?: boolean; children: React.ReactNode;
}) {
    const log = readLog(studyKey(uid)), today = new Date();
    const minutes = Math.floor((log.days[studyDay(today)] || 0) / 60);
    const days = streak(log.days, today);
    const path = log.last.split('#')[0];
    const title = KNOBLY_PAGES[path as keyof typeof KNOBLY_PAGES] ||
        path.split('/').filter(Boolean).slice(-2).join(' · ').replaceAll('-', ' ') || 'Explore the syllabus';
    return <>
        <div className="kp-stats">
            <div><Flame color="#ea721b"/><strong>{days} {days===1?'day':'days'}</strong><small>Study streak</small></div>
            {uid ? <>
            <div><Star color="#4780ef"/><strong>{points ?? (uid && !error ? <i className="kl-value" role="status" aria-label="Loading"/> : '—')}</strong><small>Exam points</small></div>
            <div><ClipboardCheck color="#0faf96"/><strong>{tests ?? (uid && !error ? <i className="kl-value" role="status" aria-label="Loading"/> : '—')}</strong><small>Tests completed</small></div>
            </> : <>
                <div><Clock3 color="#4780ef"/><strong>{minutes} min</strong><small>Studied today</small></div>
                <div><Target color="#0f9881"/><strong>{log.goal} min</strong><small>Daily goal</small></div>
            </>}
        </div>
        {error && <small>Some test results are unavailable. Open the dashboard to try again.</small>}
        <div className="kp-grid">
            <section className="kp-box">
                <strong>{log.last ? 'Continue learning' : 'Start learning'}</strong>
                <div className="kp-title"><BookOpen size={19}/>{title}</div>
                <small>Today’s goal · {minutes} of {log.goal} min</small>
                <progress value={Math.min(minutes,log.goal)} max={log.goal}/>
                <a className="kp-action" href={log.last || '/syllabus'}>{log.last ? 'Resume lesson' : 'View syllabus'} <ArrowRight size={16}/></a>
            </section>
            {children}
        </div>
    </>;
}

function ProfileCard({user,profile,picture,avatar,username,admin,saveGuest,savePhoto}: Omit<Props,'user'|'username'|'admin'> & {
    user?: User; username?: string | null; admin?: boolean; saveGuest?: (draft: StudentProfile)=>void; savePhoto: (photo:string)=>boolean;
}) {
    const [editing, edit] = useState(false);
    const name = profile.name || user?.displayName || (user ? 'Student' : 'Guest');
    const info = [profile.course, profile.institute, profile.session].filter(Boolean).join(' · ');
    return <>
        <div className="kp-hero">
            <ProfilePhoto original={user?.photoURL || null} name={name} source={picture}
                value={profile.photo || (user?.photoURL?'account':avatar)} save={savePhoto}/>
            <div className="kp-identity">
                <strong>{name}</strong>
                {username && <span>@{username}</span>}
                <small>{user ? user.email : 'Guest profile on this browser'}{admin && ' · Administrator'}</small>
                {info && <span><GraduationCap size={17}/> {info}</span>}
                {profile.bio && <p>{profile.bio}</p>}
            </div>
            {!editing && <button className="kp-edit" onClick={()=>edit(true)}><Pencil size={15}/> Edit profile</button>}
        </div>
        {editing && <Editor user={user} profile={profile} saveGuest={saveGuest} close={()=>edit(false)}/>}
        <div className="kp-presets">
            <strong>Profile picture</strong>
            <div role="group" aria-label="Choose an avatar">
                {['mascot','robot','world','initial'].map(id=>{
                    const url = profilePicture(id,null);
                    return <button key={id} aria-pressed={(profile.photo || (user?.photoURL?'account':avatar))===id}
                        aria-label={id==='mascot'?'Knobly character':id} onClick={()=>savePhoto(id)}>
                        {url ? <img alt="" src={url}/> : name[0].toUpperCase()}
                    </button>;
                })}
            </div>
        </div>
    </>;
}

export function GuestProfile({profile, picture, avatar, saveGuest, savePhoto, signIn}: {
    profile:StudentProfile; picture:string|null; avatar:string; saveGuest:(draft:StudentProfile)=>void;
    savePhoto:(value:string)=>boolean; signIn:()=>void;
}) {
    return <div className="kp">
        <ProfileCard {...{profile, picture, avatar, saveGuest, savePhoto}}/>
        <LearningSummary>
            <section className="kp-box kp-connect">
                <strong>Your student account</strong>
                <p>Sign in to see test scores, revise mistakes and sync your progress across devices.</p>
                <button className="kp-action" onClick={signIn}><LogIn size={16}/>Sign in to Knobly</button>
            </section>
        </LearningSummary>
        <small>Guest activity stays on this device. Uploaded photos are only kept in this tab.</small>
    </div>;
}

export default function MyProfile(props: Props) {
    const {user,profile} = props;
    const status = useSyncStatus(user.uid);
    return <div className="kp">
        <ProfileCard {...props} savePhoto={photo=>updateStudent(user.uid,{photo})}/>
        <AccountSummary user={user} profile={profile}/>
        <div className="kp-sync">
            {status.startsWith('Synced') ? <CloudCheck size={18}/> : status.includes('unavailable') ? <CloudOff size={18}/> : null}
            <span role="status">{status}</span>
            <button onClick={retrySync} disabled={status==='Syncing…'}><RefreshCw size={14}/> Sync now</button>
        </div>
    </div>;
}