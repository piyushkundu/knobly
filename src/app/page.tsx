'use client';
import LoadingView from '@/components/layout/LoadingView';
import {AppOptions} from '@/components/apps/AppOptions';
import MyProfile, { GuestProfile } from '@/components/apps/MyProfile';
import { updateStudent, useStudent, useSyncStatus } from '@/components/apps/StudentSync';
import { profilePicture, validProfile, type StudentProfile } from '@/lib/student-profile';
import Settings from '@/components/apps/Settings';
import {openAppMenu} from '@/components/apps/AppCard';
import {defaults, readSettings, settingsKey, workspaceShortcut, type Preferences} from '@/lib/workspace-settings';
import FocusKit from '@/components/apps/FocusKit';
import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { AnimatePresence, motion } from 'framer-motion';
import { collection, query, orderBy, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { KnoblyApp } from '@/types/app';
import { Navigation, Palette, WorkspaceHeader, WorkspacePopup, AskAI, CategoryIcon, type Section } from '@/components/apps/Workspace';
import type { ExploreLaunch } from '@/lib/explore';
import { Weather, VideoPanel } from '@/components/apps/MediaPanel';
import Activity from '@/components/apps/Activity';
import { Appearance, LayoutControls, ScrollFeedback } from '@/components/apps/LayoutControls';
import { IconFonts } from '@/components/apps/WorkspaceIcons';
import { moveApp, orderApps, readPreferences, type LauncherPrefs } from '@/lib/launcher-order';
import { Resources } from '@/components/apps/Resources';
import BootScreen from '@/components/layout/BootScreen';
import './workspace.css';
import LoginModal from '@/components/auth/LoginModal';
import { ClearRecent, menuPosition } from '@/components/apps/LauncherControls';
import AppGrid from '@/components/apps/AppGrid';
import dynamic from 'next/dynamic';
const Explore=dynamic(()=>import('@/components/apps/Explore'), {loading:()=><LoadingView kind="videos" />});
// ── Static Base Apps ──
const BASE_APPS: Record<string, KnoblyApp[]> = {
  Main: [
    { id: 'security', name: 'Cyber Security', type: 'Learn & Protect', link: '/cybersecurity', icon: 'ph-bold ph-shield-check', color: 'text-emerald-400', borderClass: 'border-emerald', category: 'Main' },
    { id: 'aiweb', name: 'AI Tools', type: 'Explore AI', link: '/ai', icon: 'ph-bold ph-robot', color: 'text-purple-400', borderClass: 'border-purple', category: 'Main' },
    { id: 'youtube', name: 'YouTube', type: 'Video Lessons', link: 'https://youtube.com/@knobly1', icon: 'ph-bold ph-youtube-logo', color: 'text-red-500', borderClass: 'border-red', category: 'Main' },
    { id: 'python-lab', name: 'Python Lab', type: 'Write & Run', link: '/python-lab', icon: 'ph-bold ph-terminal-window', color: 'text-indigo-400', borderClass: 'border-indigo', category: 'Main' },
    { id: 'c-lab', name: 'C Compiler', type: 'Code & Execute', link: '/c-lab', icon: 'ph-bold ph-terminal-window', color: 'text-green-500', borderClass: 'border-green', category: 'Main' },
    { id: 'html-compiler', name: 'Web Studio', type: 'HTML, CSS & JS', link: '/html/compiler', icon: 'ph-bold ph-code', color: 'text-orange-500', borderClass: 'border-orange', category: 'Main' },
    { id: 'test-journey', name: 'Test Centre', type: 'Mock Tests', link: '/dashboard', icon: 'ph-bold ph-trophy', color: 'text-amber-400', borderClass: 'border-amber', category: 'Main' },
    { id: 'top10-news', name: 'Tech News', type: 'Daily Updates', link: '/tech-news', icon: 'ph-bold ph-newspaper', color: 'text-rose-400', borderClass: 'border-rose', category: 'Main' },
    { id: 'topic-explainer', name: 'AI Tutor', type: 'Learn Any Topic', link: '__topic_explainer__', icon: 'ph-duotone ph-magic-wand', color: 'text-fuchsia-400', borderClass: 'border-fuchsia', category: 'Main' },
    { id: 'map-game', name: 'Geography', type: 'Map Challenge', link: 'https://createme.in', icon: 'ph-bold ph-map-trifold', color: 'text-emerald-500', borderClass: 'border-emerald', category: 'Main' },
    { id: 'typing-master', name: 'Typing Master', type: 'Speed & Accuracy', link: '/typing', icon: 'ph-bold ph-keyboard', color: 'text-teal-400', borderClass: 'border-cyan', category: 'Main' },
    { id: 'ubuntu-terminal', name: 'Linux Terminal', type: 'Ubuntu Practice', link: '/terminal', icon: 'ph-bold ph-terminal', color: 'text-orange-500', borderClass: 'border-orange', category: 'Main' },
  ],
  OLevel: [
    { id: 'syllabus', name: 'Syllabus', type: 'Info', link: '/syllabus', icon: 'ph-bold ph-list-bullets', color: 'text-gray-300', borderClass: 'border-slate', category: 'OLevel' },
    { id: 'it-tools', name: 'IT Tools', type: 'Module 1', link: '__it_tools__', icon: 'ph-bold ph-desktop', color: 'text-sky-400', borderClass: 'border-sky', category: 'OLevel' },
    { id: 'webdes', name: 'Web Design', type: 'Module 2', link: '__web_design__', icon: 'ph-bold ph-paint-brush', color: 'text-pink-400', borderClass: 'border-pink', category: 'OLevel' },
    { id: 'python', name: 'Python', type: 'Module 3', link: '/python', icon: 'ti ti-brand-python', color: 'text-yellow-400', borderClass: 'border-yellow', category: 'OLevel' },
    { id: 'iot', name: 'IoT', type: 'Module 4', link: '/iot', icon: 'ph-bold ph-wifi-high', color: 'text-orange-400', borderClass: 'border-orange', category: 'OLevel' },
    { id: 'olevel-resources', name: 'Study Links', type: 'Papers & MCQs', link: '/olevel/resources', icon: 'ph-bold ph-books', color: 'text-indigo-400', borderClass: 'border-indigo', category: 'OLevel' },
  ],
  CCC: [
    { id: 'notes', name: 'CCC Notes', type: 'Notes', link: '/notes', icon: 'ti ti-notes', color: 'text-cyan-300', borderClass: 'border-cyan', category: 'Main' },
    { id: 'mock-test', name: 'Mock Test', type: 'Practice', link: '/dashboard', icon: 'ph-bold ph-exam', color: 'text-blue-400', borderClass: 'border-blue', category: 'CCC' },
    { id: 'shortcuts', name: 'Shortcuts', type: 'Utility', link: '/shortcuts', icon: 'ph-bold ph-keyboard', color: 'text-slate-300', borderClass: 'border-slate', category: 'CCC' },
  ],
};
// ── IT Tools Module 1 — Chapter sub-items (shown as icon grid inside dashboard) ──
const IT_TOOLS_CHAPTERS: KnoblyApp[] = [
  { id: 'it-ch1', name: 'Chapter 1', type: 'Computer Intro', link: '/olevel/chapter-1', icon: 'ph-bold ph-monitor', color: 'text-blue-400', borderClass: 'border-blue', category: 'OLevel' },
  { id: 'it-ch2', name: 'Chapter 2', type: 'Coming Soon', link: '', icon: 'ph-bold ph-gear', color: 'text-purple-400', borderClass: 'border-purple', category: 'OLevel' },
  { id: 'it-ch3', name: 'Chapter 3', type: 'Coming Soon', link: '', icon: 'ph-bold ph-file-text', color: 'text-emerald-400', borderClass: 'border-emerald', category: 'OLevel' },
  { id: 'it-ch4', name: 'Chapter 4', type: 'Coming Soon', link: '', icon: 'ph-bold ph-table', color: 'text-orange-400', borderClass: 'border-orange', category: 'OLevel' },
  { id: 'it-ch5', name: 'Chapter 5', type: 'Coming Soon', link: '', icon: 'ph-bold ph-presentation-chart', color: 'text-red-400', borderClass: 'border-red', category: 'OLevel' },
  { id: 'it-ch6', name: 'Chapter 6', type: 'Coming Soon', link: '', icon: 'ph-bold ph-globe-simple', color: 'text-cyan-400', borderClass: 'border-cyan', category: 'OLevel' },
  { id: 'it-ch7', name: 'Chapter 7', type: 'Coming Soon', link: '', icon: 'ph-bold ph-envelope-simple', color: 'text-pink-400', borderClass: 'border-pink', category: 'OLevel' },
  { id: 'it-ch8', name: 'Chapter 8', type: 'Coming Soon', link: '', icon: 'ph-bold ph-wallet', color: 'text-indigo-400', borderClass: 'border-indigo', category: 'OLevel' },
  { id: 'it-ch9', name: 'Chapter 9', type: 'Coming Soon', link: '', icon: 'ph-bold ph-shield-check', color: 'text-amber-400', borderClass: 'border-amber', category: 'OLevel' },
  { id: 'it-handwritten', name: 'Handwritten', type: 'Reading', link: '/notes', icon: 'ph-bold ph-pen-nib', color: 'text-yellow-400', borderClass: 'border-yellow', category: 'OLevel' },
];
// ── Web Design Module 2 — Sub-items ──
const WEB_DESIGN_CHAPTERS: KnoblyApp[] = [
  { id: 'html', name: 'HTML', type: 'Structure', link: '/html', icon: 'ti ti-brand-html5', color: 'text-orange-500', borderClass: 'border-orange', category: 'OLevel' },
  { id: 'css', name: 'CSS', type: 'Style', link: '/web-design/css', icon: 'ti ti-brand-css3', color: 'text-blue-500', borderClass: 'border-blue', category: 'OLevel' },
  { id: 'js', name: 'JS', type: 'Scripting', link: '/web-design/javascript', icon: 'ti ti-brand-javascript', color: 'text-yellow-400', borderClass: 'border-yellow', category: 'OLevel' },
  { id: 'angularjs', name: 'AngularJS', type: 'Introduction · JavaScript framework', link: '/web-design/angularjs', icon: 'ph-bold ph-brackets-curly', color: 'text-red-400', borderClass: 'border-red', category: 'OLevel' },
  { id: 'w3css', name: 'W3.CSS', type: 'Framework', link: '/web-design/w3css', icon: 'ph-bold ph-layout', color: 'text-green-400', borderClass: 'border-green', category: 'OLevel' },
  { id: 'photoshop', name: 'Photoshop', type: 'Photo Editor · Tools · Shortcuts · MCQ', link: '/web-design/photoshop', icon: 'ph-bold ph-image', color: 'text-blue-400', borderClass: 'border-blue', category: 'OLevel' },
  { id: 'web-publishing', name: 'Web Publishing', type: 'Domain · Hosting · HTTP', link: '/web-design/web-publishing', icon: 'ph-bold ph-globe', color: 'text-cyan-400', borderClass: 'border-cyan', category: 'OLevel' },
];
const TABS = ['Main', 'OLevel', 'CCC', 'Favourites'] as const;
const WALLPAPER_OPTIONS = [
  {id:'aurora',label:'Aurora',thumbBg:'linear-gradient(140deg,#142c63,#23e4be,#745de5)'},
  {id:'mountains',label:'Mountains',thumbBg:'linear-gradient(155deg,#b0dffd 47%,#799ab9 48% 63%,#436188 64%)'},
  {id:'space',label:'Space',thumbBg:'radial-gradient(circle at 70% 35%,white 2%,#574596 4%,#090e30 75%)'},
  {id:'minimal',label:'Minimal',thumbBg:'linear-gradient(120deg,#e9edf5,#8793aa)'},
  {id:'dynamic',label:'Day / Night',thumbBg:'linear-gradient(110deg,#ffc58b,#819ae7,#1d225d)'},
  { id: 'default', label: 'Core', thumbClass: 'wallpaper-thumb-default', thumbBg: 'radial-gradient(circle at 15% 30%, #38bdf8 0%, transparent 55%), radial-gradient(circle at 85% 70%, #8b5cf6 0%, transparent 55%), radial-gradient(circle at 50% 50%, #1e3a5f 0%, #0f172a 100%)' },
  { id: 'ocean', label: 'Ocean', thumbClass: 'wallpaper-thumb-ocean', thumbBg: 'radial-gradient(circle at 10% 20%, #38bdf8 0%, transparent 50%), radial-gradient(circle at 90% 80%, #3b82f6 0%, transparent 50%), linear-gradient(135deg, #0c4a6e 0%, #1e40af 100%)' },
  { id: 'purple', label: 'Neon', thumbClass: 'wallpaper-thumb-purple', thumbBg: 'radial-gradient(circle at 15% 25%, #f472b6 0%, transparent 55%), radial-gradient(circle at 85% 75%, #818cf8 0%, transparent 55%), linear-gradient(135deg, #581c87 0%, #312e81 100%)' },
  { id: 'sunset', label: 'Sunset', thumbClass: 'wallpaper-thumb-sunset', thumbBg: 'radial-gradient(circle at 10% 25%, #fb7185 0%, transparent 55%), radial-gradient(circle at 90% 75%, #fdba74 0%, transparent 55%), linear-gradient(135deg, #9f1239 0%, #c2410c 100%)' },
  { id: 'matrix', label: 'Matrix', thumbClass: 'wallpaper-thumb-matrix', thumbBg: 'radial-gradient(circle at 15% 30%, #22c55e 0%, transparent 55%), radial-gradient(circle at 85% 70%, #2dd4bf 0%, transparent 55%), linear-gradient(135deg, #064e3b 0%, #065f46 100%)' },
];
const VIDEOS = [
  { id: '_yYBKI0FW_I', title: 'Master Python Lists in ONE Video!', views: 'Featured' },
  { id: 'rlAaZruWkK0', title: 'O-Level Python Practical Exam', views: 'Featured' },
  { id: 'XIeiGNKMPt4', title: 'Python For Loop Explained 🔥', views: 'Featured' },
  { id: 'vHKhQhW0koU', title: 'Master Python Loops: For & While Loop', views: 'Featured' },
  { id: 'OrRv_CSmakM', title: 'Python Decision Making Made Easy', views: 'Featured' },
  { id: 'sUlahBo2Xik', title: 'Python Fundamentals Part 1', views: 'Featured' },
  { id: 'I2T6Fztf590', title: 'Create & Format Tables in LibreOffice Writer', views: 'Featured' },
];
const studyLinks = [
  ['O Level syllabus', '/syllabus'], ['IT Tools', '/it-tools'], ['Web Design', '/web-design'],
  ['HTML', '/html'], ['CSS', '/web-design/css'], ['W3.CSS', '/web-design/w3css'],
  ['JavaScript', '/web-design/javascript'], ['Python', '/python'], ['IoT', '/iot'],
  ['CCC', '/ccc'], ['MCQ practice', '/mcq'], ['Handwritten notes', '/notes'],
];
function StudyLinks() {
  return <nav className="kw-study" aria-label="Study resources">
    {studyLinks.map(([label, href]) => <a key={href} href={href}>{label}</a>)}
  </nav>;
}
export default function HomePage() {
  const router = useRouter();
  const { user, loading: accountPending, isAdmin, logout, createUserId, getUserIdForCurrentUser } = useAuth();
  const { isDark, toggleTheme, wallpaper, setWallpaper } = useTheme();
  // Keep the public resource links available during hydration.
  const [iconMode, setIcons] = useState('circular');
  const [iconSize, setIconSize] = useState('medium');
  const [avatar, setAvatar] = useState('mascot');
  const avatarKey = 'knobly-avatar:' + (user?.uid || 'guest');
  useEffect(() => {
    try {
      const shape = localStorage.getItem('knobly-icons');
      const size = localStorage.getItem('knobly-icon-size');
      setIcons(shape && ['squircle','borderless','minimal'].includes(shape) ? shape : 'circular');
      setIconSize(size === 'small' || size === 'large' ? size : 'medium');
      const value = localStorage.getItem(avatarKey);
      setAvatar(value && ['initial','robot','world'].includes(value) ? value : 'mascot');
    } catch { /* retain defaults */ }
  }, [avatarKey]);
  const student = useStudent(user?.uid);
  const syncStatus = useSyncStatus(user?.uid || '');
  const [guestInfo, setGuestInfo] = useState<StudentProfile>({});
  const picture = user ? profilePicture(student.photo || (user.photoURL ? 'account' : avatar), user.photoURL)
    : profilePicture(guestInfo.photo || avatar, null);
  const [bootChecked, setBootChecked] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  useEffect(() => {
    const preference = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const syncMotion = () => setReduceMotion(!!preference?.matches);
    syncMotion();
    preference?.addEventListener('change', syncMotion);
    setBootChecked(true);
    return () => preference?.removeEventListener('change', syncMotion);
  }, []);
  const [activeNav, setActiveNav] = useState<Section>('home');
  const [palette, setPalette] = useState(false);
  const [unread, setUnread] = useState(false);
  const [focus, setFocus] = useState(false);
  const [solar, setSolar] = useState({ sunrise: '', sunset: '' });
  const [alphabetical, setAlphabetical] = useState(false);
  const [groups, setGroups] = useState<Record<string, string>>({});
  const [activeTab, setActiveTab] = useState<string>('Main');
  const [searchQuery, setSearchQuery] = useState('');
  // ── Modals ──
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showNotifPanel, setShowNotifPanel] = useState(false);
  // ── Data ──
  const [globalApps, setGlobalApps] = useState<KnoblyApp[]>([]);
  const [guestFavourites, setFavourites] = useState<string[]>([]);
  const favourites = useMemo(() => user ? student.favourites || [] : guestFavourites,
    [user, student.favourites, guestFavourites]);
  const [hiddenApps, setHiddenApps] = useState<string[]>([]);
  const [recentApps, setRecentApps] = useState<KnoblyApp[]>([]);
  // ── Clock ──
  const [currentTime, setCurrentTime] = useState('');
  const [dateString, setDateString] = useState('');
  const [greeting, setGreeting] = useState('');
  // ── Weather ──
  const [coords, setCoords] = useState<{lat: number; lon: number}>();
  const [weatherStatus, setWeatherStatus] = useState('');
  const locate = () => {
    if (!navigator.geolocation) { chooseCity('New Delhi');setWeatherStatus('Location unavailable');return; }
    setWeatherStatus('Locating…');
    navigator.geolocation.getCurrentPosition(({coords}) => {
      setWeatherStatus('Updating…');
      setCoords({lat: Number(coords.latitude.toFixed(2)), lon: Number(coords.longitude.toFixed(2))});
    }, err => {chooseCity('New Delhi');setWeatherStatus(err.code === 1 ? 'Location blocked' : 'Location unavailable');}, {timeout: 8000});
  };
  const [weatherTemp, setWeatherTemp] = useState<string | null>(null);
  const [weatherIcon, setWeatherIcon] = useState('ph-cloud-sun');
  const [weatherCity, setWeatherCity] = useState('New Delhi');
  const [nearby,setNearby]=useState('');
  const [forecastState, setForecastState] = useState<'pending'|'ready'|'failed'>('pending');
  const [forecastAttempt, retryForecast] = useState(0);
  const [forecastReady, setForecastReady] = useState(false);
  function chooseCity(name:string){
    setNearby('');setCoords(undefined);setWeatherCity(name);setWeatherStatus('');
    try{localStorage.setItem('knobly-city',name);}catch{}
  }
  useEffect(()=>{
    try{setWeatherCity(localStorage.getItem('knobly-city')||'New Delhi');}catch{}
    setForecastReady(true);
  },[]);
  // ── YouTube ──
  const [myVideos, setMyVideos] = useState(VIDEOS);
  // ── Settings ──
  const [activeSettingsTab, setActiveSettingsTab] = useState('');
  const [prefs, setPrefs] = useState<LauncherPrefs>(() => readPreferences(null));
  const [arranging, setArranging] = useState(false);
  const [settings, setSettings] = useState<Preferences>(defaults);
  const updateSettings = (patch: Partial<Preferences>) => {
    const next = {...settings,...patch};
    setSettings(next);
    try {
      localStorage.setItem(settingsKey,JSON.stringify(next));
      if ('hindi' in patch) localStorage.setItem('kd-hindi',String(next.hindi));
      if ('font' in patch) localStorage.setItem('kd-font',next.font==='small'?'14':next.font==='large'?'20':'0');
      window.dispatchEvent(new Event('knobly-preferences'));
    } catch { notice('Changed for this session only'); }
  };
  const performanceMode = !['reduced','battery'].includes(settings.motion);
  const [lightDevice,setLightDevice]=useState(false);
  const [clicks,sound]=useState(false);
  const [announcement,notice]=useState('');
  useEffect(()=>{
    const sync = ()=>setSettings(readSettings(localStorage));
    window.addEventListener('knobly-ai-language',sync);
    return ()=>window.removeEventListener('knobly-ai-language',sync);
  },[]);
  const lite = settings.motion === 'auto' ? lightDevice : settings.motion !== 'smooth';
  const animate = performanceMode && !reduceMotion;
  useEffect(()=>{
    if(!settings.reminders) return;
    const remind=()=>{
      const now = new Date();
      const today=now.toDateString();
      try {
        if (!document.hidden && now.toTimeString().slice(0,5)===settings.reminders && localStorage.getItem('knobly-reminded')!==today) {
          localStorage.setItem('knobly-reminded',today);
          notice('Study reminder · Time for your daily practice');
          setUnread(true);
        }
      } catch { /* storage unavailable */ }
    };
    remind();
    const timer = window.setInterval(remind,20000);
    document.addEventListener('visibilitychange',remind);
    return ()=>{clearInterval(timer);document.removeEventListener('visibilitychange',remind);};
  },[settings.reminders]);
  useEffect(()=>{
    const device=navigator as Navigator & {deviceMemory?:number;connection?:{saveData?:boolean}};
    setLightDevice((device.deviceMemory||8)<=4 || (device.hardwareConcurrency||8)<=4 || !!device.connection?.saveData);
    try { sound(localStorage.getItem('knobly-click')==='on'); } catch {}
  },[]);
  useEffect(()=>{
    if(!announcement)return;
    const timer=setTimeout(()=>notice(''),announcement.startsWith('Study reminder')?10000:2200);
    return ()=>clearTimeout(timer);
  },[announcement]);
  useEffect(()=>{
    if(!clicks || !window.AudioContext)return;
    let ctx:AudioContext|undefined;
    function click(event:MouseEvent){
      if(!event.isTrusted || !(event.target as Element).closest('.kd-shell button'))return;
      try{
        ctx??=new AudioContext();
        if(ctx.state==='suspended')void ctx.resume();
        const buffer=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.024),ctx.sampleRate);
        const samples=buffer.getChannelData(0);
        for(let n=0;n<samples.length;n++) samples[n]=(Math.random()-.5)*.055*Math.exp(-8*n/samples.length);
        const source=ctx.createBufferSource();
        source.buffer=buffer;source.connect(ctx.destination);source.start();
      }catch{ /* Sound is optional. */ }
    }
    document.addEventListener('click',click,true);
    return ()=>{document.removeEventListener('click',click,true);void ctx?.close();};
  },[clicks]);
  const [appsFilter, setAppsFilter] = useState<'all' | 'hidden'>('all');
  // ── User / Profile ──
  const [userName, setUserName] = useState('');
  const [userIdInput, setUserIdInput] = useState('');
  const [userIdPassword, setUserIdPassword] = useState('');
  const [userIdStatus, setUserIdStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [userIdMsg, setUserIdMsg] = useState('');
  const [existingUserId, setExistingUserId] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    setUserIdInput(''); setUserIdPassword(''); setUserIdStatus('idle'); setUserIdMsg('');
    setExistingUserId(null);
    if (user) getUserIdForCurrentUser().then(id => { if (live) setExistingUserId(id); }).catch(() => {});
    return () => { live = false; };
  }, [user, getUserIdForCurrentUser]);
  // ── Topic Explainer Modal ──
  const [showTopicExplainer, setShowTopicExplainer] = useState(false);
  const [teSubject, setTeSubject] = useState('');
  const [teTopic, setTeTopic] = useState('');
  const [teLang, setTeLang] = useState<'en' | 'hi'>('hi');
  // ── Notes ──
  const [guestNotes, setNotesText] = useState('');
  const notesText = user ? student.notes || '' : guestNotes;
  const [showNotesModal, setShowNotesModal] = useState(false);
  // ── IT Tools & Web Design Chapter View ──
  const [showITToolsChapters, setShowITToolsChapters] = useState(false);
  const [showWebDesignChapters, setShowWebDesignChapters] = useState(false);
  // ── State Persistence (For Browser Back) ──
  const [isStateLoaded, setIsStateLoaded] = useState(false);
  // ── Context Menus ──
  const [showContextMenu, setShowContextMenu] = useState(false);
  const [contextMenuPos, setContextMenuPos] = useState({ x: 0, y: 0, origin: 'top left' });
  const [showAppContextMenu, setShowAppContextMenu] = useState(false);
  const [appContextPos, setAppContextPos] = useState({ x: 0, y: 0, origin: 'top left' });
  const [contextApp, setContextApp] = useState<KnoblyApp | null>(null);
  // ── Uptime ──
  const [uptimeString, setUptimeString] = useState('Just now');
  // ── Mobile detect ──
  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setCurrentTime(now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }));
      setDateString(now.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' }));
      const hour = now.getHours();
      setGreeting(hour < 5 || hour >= 22 ? 'Good night' : hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening');
    };
    updateClock();
    const interval = setInterval(updateClock, 10000);
    return () => clearInterval(interval);
  }, []);
  // ── Load favourites, hidden, userName, notes, recentApps from localStorage ──
  useEffect(() => {
    try {
      const savedFavs = localStorage.getItem('knobly-favourites');
      const savedHidden = localStorage.getItem('knobly-hidden');
      const savedName = localStorage.getItem('knobly-guest-name');
      const savedNotes = localStorage.getItem('knobly-notes');
      const savedRecent = localStorage.getItem('knobly-recent-apps');
      if (savedFavs) setFavourites(JSON.parse(savedFavs));
      if (savedHidden) setHiddenApps(JSON.parse(savedHidden));
      if (savedName) setUserName(savedName);
      try {
        const saved = JSON.parse(sessionStorage.getItem('knobly-guest-profile') || '{}');
        if (validProfile(saved)) setGuestInfo(saved);
      } catch { /* Keep the existing browser avatar. */ }
      if (savedNotes) setNotesText(savedNotes);
      if (savedRecent) setRecentApps(JSON.parse(savedRecent));
      // Load session state for navigation
      const savedTab = sessionStorage.getItem('knobly-active-tab');
      const savedNav = sessionStorage.getItem('knobly-active-nav');
      const savedITTools = sessionStorage.getItem('knobly-it-tools-view');
      const savedWebDesign = sessionStorage.getItem('knobly-web-design-view');
      if (savedTab && TABS.some(tab => tab === savedTab)) setActiveTab(savedTab);
      if (savedNav && ['home', 'apps', 'settings', 'stats', 'youtube'].includes(savedNav)) setActiveNav(savedNav as Section);
      setUnread(!!savedRecent && localStorage.getItem('knobly-unread') !== '0');
      setSettings(readSettings(localStorage));
      setAlphabetical(localStorage.getItem('knobly-sort') === 'az');
      setPrefs(readPreferences(localStorage.getItem('knobly-layout-v1')));
      try { setGroups(JSON.parse(localStorage.getItem('knobly-groups') || '{}') || {}); } catch { /* use defaults */ }
      if (savedITTools === 'true') setShowITToolsChapters(true);
      if (savedWebDesign === 'true') setShowWebDesignChapters(true);
    } catch { /* Defaults remain available if storage is unavailable or invalid. */ }
    // An explicit course URL takes precedence over the last tab in this session.
    if (window.location?.pathname === '/web-design') {
      setActiveNav('home');
      setActiveTab('OLevel');
      setShowITToolsChapters(false);
      setShowWebDesignChapters(true);
    }
    const openProfile = () => {
      if (window.location?.hash === '#my-profile') {
        setActiveNav('settings');
        setActiveSettingsTab('profile');
      }
    };
    openProfile();
    window.addEventListener('hashchange',openProfile);
    setIsStateLoaded(true);
    return () => window.removeEventListener('hashchange',openProfile);
  }, []);
  // ── Save navigation state to sessionStorage ──
  useEffect(() => {
    if (isStateLoaded) try {
      sessionStorage.setItem('knobly-active-tab', activeTab);
      sessionStorage.setItem('knobly-active-nav', activeNav);
      sessionStorage.setItem('knobly-it-tools-view', showITToolsChapters.toString());
      sessionStorage.setItem('knobly-web-design-view', showWebDesignChapters.toString());
      if (!showWebDesignChapters && window.location?.pathname === '/web-design') {
        router.replace('/', { scroll: false });
      }
    } catch { /* navigation still works in memory */ }
  }, [activeTab, activeNav, showITToolsChapters, showWebDesignChapters, isStateLoaded, router]);
  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setArranging(false);
        setShowAppContextMenu(false);
        setShowContextMenu(false);
        setShowNotifPanel(false);
      }
      if (showLoginModal || showTopicExplainer || showNotesModal || !bootChecked) return;
      const action = workspaceShortcut(event, settings.singleKeys);
      if (!action || document.querySelector('dialog[open], [aria-modal="true"]')) return;
      event.preventDefault();
      if (action === 'options') {
        const button = (event.target as HTMLElement).closest('button.kw-app-open');
        if (button) openAppMenu(button);
        return;
      }
      closeAllContextMenus();
      setShowNotifPanel(false);
      setPalette(action === 'search');
      if (action !== 'search') go(action);
    }
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, [bootChecked, showLoginModal, showTopicExplainer, showNotesModal, settings.singleKeys]);
  // ── Uptime tracker ──
  useEffect(() => {
    const bootTime = Date.now();
    const interval = setInterval(() => {
      const diffSec = Math.floor((Date.now() - bootTime) / 1000);
      const hours = Math.floor(diffSec / 3600);
      const minutes = Math.floor((diffSec % 3600) / 60);
      if (hours === 0 && minutes === 0) setUptimeString('Just now');
      else if (hours === 0) setUptimeString(`${minutes} min`);
      else setUptimeString(`${hours}h ${minutes}m`);
    }, 10000);
    return () => clearInterval(interval);
  }, []);
  // ── Performance mode toggle on body ──
  useEffect(() => {
    document.body.classList.toggle('low-perf-mode', !performanceMode);
    if (isStateLoaded) try { localStorage.setItem('knobly-motion', performanceMode ? 'on' : 'off'); } catch { /* session only */ }
    return () => { document.body.classList.toggle('low-perf-mode', false); };
  }, [performanceMode, isStateLoaded]);
  // ── Fetch weather ──
  useEffect(() => {
    if(!forecastReady)return;
    const controller=new AbortController();
    setForecastState('pending');
    setWeatherTemp(null);
    setSolar({sunrise:'',sunset:''});
    setWeatherIcon('ph-cloud-sun');
    const refresh = async () => {
      try {
        const res = coords
          ? await fetch('/api/weather',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(coords),signal:controller.signal})
          : await fetch('/api/weather?city='+encodeURIComponent(weatherCity),{signal:controller.signal});
        const data = await res.json();
        if(controller.signal.aborted)return;
        if(!res.ok || !Number.isFinite(data.temp)){
          setForecastState('failed');
          if(coords){chooseCity('New Delhi');setWeatherStatus('Location unavailable');}
          else setWeatherTemp(null);
          return;
        }
        if(Number.isFinite(data.temp)){
          if(coords)setNearby(data.city||'My location');
          setForecastState('ready');
          setWeatherTemp(data.temp+'°C');
          setWeatherStatus('');
          setSolar({sunrise:data.sunrise||'',sunset:data.sunset||''});
          const code = parseInt(data.code);
          if (code === 0) setWeatherIcon('ph-sun');
          else if (code <= 3) setWeatherIcon('ph-cloud-sun');
          else if (code <= 49) setWeatherIcon('ph-cloud-fog');
          else if (code <= 69) setWeatherIcon('ph-cloud-rain');
          else if (code <= 79) setWeatherIcon('ph-cloud-snow');
          else if (code <= 99) setWeatherIcon('ph-cloud-lightning');
          else setWeatherIcon('ph-cloud');
        }
      } catch {
        if(controller.signal.aborted)return;
        setForecastState('failed');
        if(coords){chooseCity('New Delhi');setWeatherStatus('Location unavailable');}
      }
    };
    void refresh();
    const timer=setInterval(()=>{if(!document.hidden)void refresh();},1200000);
    return ()=>{controller.abort();clearInterval(timer);};
  },[coords,weatherCity,forecastReady,forecastAttempt]);
  // ── Load global apps from Firestore (one-time fetch) ──
  // Using getDocs instead of onSnapshot to avoid WebChannel state corruption
  // that causes "INTERNAL ASSERTION FAILED: Unexpected state" during SPA navigation.
  useEffect(() => {
    let mounted = true;
    const fetchGlobalApps = async () => {
      try {
        const q = query(collection(db, 'global_apps'), orderBy('name'));
        const snap = await getDocs(q);
        if (!mounted) return;
        const apps = snap.docs.map((d) => ({ id: d.id, ...d.data() } as KnoblyApp));
        setGlobalApps(apps);
      } catch {
        // Silently ignore Firestore errors (permissions, init, etc.)
      }
    };
    fetchGlobalApps();
    return () => { mounted = false; };
  }, []);
  // ── Load videos from Firestore ──
  useEffect(() => {
    let mounted = true;
    const fetchVideos = async () => {
      try {
        const q = query(collection(db, 'videos'), orderBy('created_at', 'desc'));
        const snapshot = await getDocs(q);
        if (!mounted) return;
        if (!snapshot.empty) {
          const firestoreVids = snapshot.docs.map(doc => {
            const v = doc.data();
            return { id: v.youtube_id, title: v.title, views: v.views || 'Video', duration: typeof v.duration === 'string' ? v.duration : undefined };
          });
          // Merge: Firestore videos first, then add any hardcoded VIDEOS not already present
          const merged = Array.from(new Map([...firestoreVids, ...VIDEOS].filter(v => /^[\w-]{11}$/.test(v.id) && typeof v.title === 'string').map(v => [v.id, v])).values());
          setMyVideos(merged);
        }
      } catch { /* silently ignore permission errors */ }
    };
    fetchVideos();
    return () => { mounted = false; };
  }, []);
  // ── Derived: all apps merged ──
  const { allApps, allAppsList, catalogue } = useMemo(() => {
    const allApps = Object.fromEntries(Object.entries(BASE_APPS).map(([key, apps]) => [key, [...apps]]));
    globalApps.forEach((app) => {
      const cat = app.category || 'Main';
      if (!allApps[cat]) allApps[cat] = [];
      if (!allApps[cat].some((a) => a.id === app.id)) allApps[cat].push(app);
    });
    const allAppsList = Object.values(allApps).flat();
    const catalogue = Array.from(new Map([...allAppsList, ...IT_TOOLS_CHAPTERS, ...WEB_DESIGN_CHAPTERS]
      .filter(app => app.link).map(app => [app.id, app])).values());
    return { allApps, allAppsList, catalogue };
  }, [globalApps]);
  const hiddenAppsSet = useMemo(() => new Set(hiddenApps), [hiddenApps]);
  const visible = useMemo(() => catalogue.filter(app => !hiddenAppsSet.has(app.id)), [catalogue, hiddenAppsSet]);

  // Cache the ordered lists, not hidden copies of the grids or their timers.
  const homeLists = useMemo(() => {
    const lists = new Map<string, KnoblyApp[]>();
    for (const tab of TABS) {
      const items = tab === 'Favourites'
        ? visible.filter(app => favourites.includes(app.id))
        : visible.filter(app => (groups[app.id] ? groups[app.id] === tab : allApps[tab]?.includes(app))
          || (tab === 'Main' && prefs.pinned.includes(app.id)));
      lists.set(tab, orderApps(items, prefs, tab, alphabetical));
    }
    return lists;
  }, [allApps, visible, groups, favourites, prefs, alphabetical]);
  // ── Actions ──
  const handleAppClick = (app: KnoblyApp) => {
    if(app.id==='youtube'){go('youtube');return;}
    if(app.link?.startsWith('video:')){
      go('youtube'); pickVideo(app.link.slice(6)); return;
    }
    // Intercept Topic Explainer
    if (app.link === '__topic_explainer__') {
      setShowTopicExplainer(true);
      return;
    }
    // Intercept IT Tools — show chapters grid
    if (app.link === '__it_tools__') {
      setSearchQuery('');
      setShowITToolsChapters(true);
      setShowWebDesignChapters(false);
      return;
    }
    // Intercept Web Design — show chapters grid
    if (app.link === '__web_design__' || app.link === '/web-design') {
      go('home');
      setActiveTab('OLevel');
      setShowWebDesignChapters(true);
      return;
    }
    // IT Tools chapter items — Coming Soon ones have no link
    if (app.id.startsWith('it-ch') || app.id === 'it-handwritten') {
      if (!app.link) return; // Coming Soon — do nothing
    }
    if (!app.link) return;
    localStorage.setItem('knobly-unread', '1');
    setUnread(true);
    // Track recent apps & persist
    setRecentApps(prev => {
      const filtered = prev.filter(a => a.id !== app.id);
      const updated = [app, ...filtered].slice(0, 8);
      localStorage.setItem('knobly-recent-apps', JSON.stringify(updated));
      return updated;
    });
    // Navigate directly
    const link = app.link || (app.id === 'notes' ? '/notes' : '');
    if (link) {
      if (link.startsWith('http')) window.open(link, '_blank', 'noopener,noreferrer');
      else router.push(link);
    }
  };
  const toggleFavourite = (appId: string) => {
    const message = favourites.includes(appId) ? 'Removed from favourites' : 'Added to favourites';
    const newFavs = favourites.includes(appId) ? favourites.filter((f) => f !== appId) : [...favourites, appId];
    if (user) {
      if (!updateStudent(user.uid, { favourites: newFavs })) notice('Could not save favourites');
      else notice(message);
      return;
    }
    setFavourites(newFavs);
    try {
      localStorage.setItem('knobly-favourites', JSON.stringify(newFavs));
      notice(message);
    } catch { notice('Changed for this session only'); }
  };
  const toggleAppVisibility = (app: KnoblyApp) => {
    const key = app.id || app.name;
    const newHidden = hiddenAppsSet.has(key) ? hiddenApps.filter(h => h !== key) : [...hiddenApps, key];
    setHiddenApps(newHidden);
    localStorage.setItem('knobly-hidden', JSON.stringify(newHidden));
  };
  const saveNotes = (text: string) => {
    if (user) {
      if (!updateStudent(user.uid, { notes: text })) notice('Could not save notes');
      return;
    }
    setNotesText(text);
    localStorage.setItem('knobly-notes', text);
  };
  const handleContextMenu = (e: React.MouseEvent, app: KnoblyApp) => {
    e.preventDefault();
    e.stopPropagation();
    if (!app.link) return;
    setContextApp(app);
    setShowAppContextMenu(true);
    setShowContextMenu(false);
    const pos=menuPosition(e,358);
    setAppContextPos({...pos,x:Math.max(6,Math.min(pos.x,window.innerWidth-254))});
  };
  const handleGlobalRightClick = (e: React.MouseEvent) => {
    // If the right-click is on an app card, don't show global menu
    const target = e.target as HTMLElement;
    if (target.closest('.glass-card') || target.closest('.app-card')) return;
    e.preventDefault();
    setShowContextMenu(true);
    setShowAppContextMenu(false);
    setContextMenuPos(menuPosition(e, 245));
  };
  const closeAllContextMenus = () => {
    setShowContextMenu(false);
    setShowAppContextMenu(false);
  };
  const refreshPage = () => { closeAllContextMenus(); window.location.reload(); };
  const changeWallpaper = () => {
    closeAllContextMenus();
    setActiveNav('settings');
    setActiveSettingsTab('appearance');
  };
  const sortApps = () => {
    closeAllContextMenus();
    setAlphabetical(!alphabetical);
    localStorage.setItem('knobly-sort', alphabetical ? 'default' : 'az');
  };
  const addAppToGroup = (targetGroup: string) => {
    if (!contextApp) return;
    const updated = { ...groups, [contextApp.id]: targetGroup };
    setGroups(updated);
    localStorage.setItem('knobly-groups', JSON.stringify(updated));
    closeAllContextMenus();
    go('home');
    setActiveTab(targetGroup);
  };
  function go(section: Section) {
    pickVideo('');
    setLaunch(undefined);
    if (section === 'settings') setActiveSettingsTab('');
    setActiveNav(section);
    setArranging(false);
    setShowITToolsChapters(false);
    setShowWebDesignChapters(false);
    setShowNotifPanel(false);
    setSearchQuery('');
    setAppsFilter('all');
  }
  const auth = () => { if (user) void logout(); else setShowLoginModal(true); };
  const recent = recentApps.map(app => visible.find(a => a.id === app.id)
    || (app.id?.startsWith('/') && studyLinks.some(([, path]) => path === app.id)
      ? { ...app, link: app.id, name: studyLinks.find(([, path]) => path === app.id)![0] } : undefined))
    .filter((a): a is KnoblyApp => !!a);
  const home = activeNav === 'home' && !showITToolsChapters && !showWebDesignChapters;
  const scope = showITToolsChapters ? 'it' : showWebDesignChapters ? 'web' : activeNav === 'apps' ? 'apps' : activeTab;
  const source = showITToolsChapters ? IT_TOOLS_CHAPTERS : showWebDesignChapters ? WEB_DESIGN_CHAPTERS : null;
  const cards = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!source && activeNav !== 'apps' && !q) return homeLists.get(activeTab) ?? [];
    const items = source
      ? source.filter(app => !hiddenAppsSet.has(app.id))
      : activeNav === 'apps' && appsFilter === 'hidden'
        ? catalogue.filter(app => hiddenAppsSet.has(app.id))
        : q ? visible : allAppsList.filter(app => !hiddenAppsSet.has(app.id));
    const matches = q && !source ? items.filter(app =>
      [app.name, app.type, app.id, app.link].some(value => value?.toLowerCase().includes(q))) : items;
    return orderApps(matches, prefs, scope, alphabetical);
  }, [searchQuery, source, activeNav, homeLists, activeTab, appsFilter, catalogue, hiddenAppsSet,
    visible, allAppsList, prefs, scope, alphabetical]);
  const favCount = visible.filter(app => favourites.includes(app.id)).length;
  const editable = !(activeNav === 'apps' && appsFilter === 'hidden') && !searchQuery && cards.length > 0;
  const savePrefs = (next: LauncherPrefs) => {
    setPrefs(next);
    try { localStorage.setItem('knobly-layout-v1', JSON.stringify(next)); } catch { /* Keep current settings in memory. */ }
  };
  const pin = (id: string) => savePrefs({ ...prefs, pinned: prefs.pinned.includes(id)
      ? prefs.pinned.filter(item => item !== id) : [...prefs.pinned, id] });
  const gridControls = {
    layoutMode: prefs.layout, smoothLayout: animate && !lite && !searchQuery,
    minimal: iconMode === 'minimal',
    pinned: prefs.pinned, arranging: arranging && editable,
    onMove: (from: string, to: string) => {
      const next = moveApp(prefs, scope, cards.map(app => app.id), from, to);
      if (next === prefs) return;
      savePrefs(next);
      if (alphabetical) { setAlphabetical(false); localStorage.setItem('knobly-sort', 'default'); }
    },
  };
  const controls = <LayoutControls layout={prefs.layout} choose={layout => savePrefs({ ...prefs, layout })}
    arranging={arranging} edit={setArranging} editable={editable} />;
  const weather = <Weather pending={forecastState==='pending'} retry={forecastState==='failed'?()=>retryForecast(n=>n+1):undefined} hour24={settings.time==='24'} chooseCity={chooseCity} locate={locate} status={weatherStatus} time={currentTime} date={dateString} defaultCity={!coords&&weatherCity==='New Delhi'} city={coords?nearby||'My location':weatherCity}
    temp={weatherTemp} icon={weatherIcon} {...solar} />;
  const [chosenVideo,pickVideo]=useState('');
  const [launch,setLaunch]=useState<ExploreLaunch>();
  const videos = <VideoPanel key={user?.uid || 'guest'} videos={myVideos} uid={user?.uid}
    recent={recent.map(app=>app.name)} onExplore={target=>{go('youtube');setLaunch(target);}} />;
  useEffect(()=>{
    if(!isStateLoaded || typeof location==='undefined')return;
    const id=new URLSearchParams(location.search).get('open');
    if(id==='videos'){go('youtube');return;}
    const target=BASE_APPS.Main.concat(BASE_APPS.OLevel).find(a=>a.id===id && a.link?.startsWith('__'));
    if(target){go('home');handleAppClick(target);history.replaceState(history.state,'','/');}
  },[isStateLoaded]);
  // ── Boot Screen ──
  return <>
    <BootScreen ready={bootChecked && isStateLoaded} animate={animate} />
    {!bootChecked ? <main className="kw-launch-intro">
      <h1>Knobly Web · NIELIT O Level and CCC</h1>
      <p>Explore programming lessons, revision notes, practice questions and coding labs.</p>
      <StudyLinks />
    </main> :
    <div
      className="theme-adaptive kd-shell" data-icons={iconMode} data-icon-size={iconSize} data-layout={prefs.layout} data-wallpaper={wallpaper} data-motion={animate} data-lite={lite} data-text-size={settings.font} data-power={settings.motion} data-hour={Number(currentTime.slice(0,2))>=18 || Number(currentTime.slice(0,2))<6?'night':'day'} data-dark={isDark} data-focus={focus}
      onClick={closeAllContextMenus}
      onContextMenu={handleGlobalRightClick}
    >
      {/* ══════ GLOBAL CONTEXT MENU ══════ */}
      {showContextMenu && (
        <div
          className="context-menu kw-menu"
          style={{ top: contextMenuPos.y, left: contextMenuPos.x, transformOrigin: contextMenuPos.origin }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="ctx-item cursor-pointer" onClick={refreshPage}>
            <i className="ph-bold ph-arrow-clockwise" /> Refresh System
          </div>
          <div className="ctx-item cursor-pointer" onClick={() => { closeAllContextMenus(); toggleTheme(); }}>
            <i className={`ph-bold ${!isDark ? 'ph-moon-stars' : 'ph-sun'}`} />
            {!isDark ? 'Dark Mode' : 'Light Mode'}
          </div>
          <div className="ctx-separator" />
          <div className="ctx-item cursor-pointer" onClick={changeWallpaper}>
            <i className="ph-bold ph-image" /> Change Wallpaper
          </div>
          <div className="ctx-item cursor-pointer" onClick={sortApps}>
            <i className="ph-bold ph-list-dashes" /> {alphabetical ? 'Default order' : 'Sort A–Z'}
          </div>
          <div className="ctx-separator" />
          <div
            className="ctx-item cursor-pointer"
            style={{ color: user ? '#ef4444' : '#22d3ee' }}
            onClick={() => {
              closeAllContextMenus();
              auth();
            }}
          >
            <i className={`ph-bold ${user ? 'ph-sign-out' : 'ph-sign-in'}`} />
            {user ? 'Log Out' : 'Login / Sign Up'}
          </div>
        </div>
      )}
      {/* ══════ APP CONTEXT MENU ══════ */}
      {showAppContextMenu && contextApp && <AppOptions key={contextApp.id} app={contextApp} position={appContextPos}
        favourite={favourites.includes(contextApp.id)} pinned={prefs.pinned.includes(contextApp.id)} hidden={hiddenAppsSet.has(contextApp.id)}
        save={()=>toggleFavourite(contextApp.id)} pin={()=>pin(contextApp.id)} move={addAppToGroup}
        hide={()=>toggleAppVisibility(contextApp)} close={closeAllContextMenus} announce={notice}/>}
      {announcement && <div role="status" className="kd-app-notice">{announcement}</div>}
      <IconFonts />
      <ScrollFeedback />
      <Navigation section={activeNav} go={go} loggedIn={!!user} auth={auth} animate={animate} />
      {palette && <Palette videos={myVideos} close={() => setPalette(false)} apps={visible} links={studyLinks} recent={recent}
        choose={app => { if(!app.link?.startsWith('video:')) go('home'); handleAppClick(app); }} />}
      <main className="kd-main">
        <WorkspaceHeader animate={animate} singleKeys={settings.singleKeys} section={activeNav} date={dateString} greeting={greeting} name={user ? student.name || user.displayName || 'Student' : userName || 'Guest'}
          picture={picture} isDark={isDark} theme={toggleTheme} search={() => setPalette(true)}
          unread={settings.badges && unread && (!!recent.length || !!settings.reminders)} noticesOpen={showNotifPanel}
          notices={() => { setShowNotifPanel(!showNotifPanel); setUnread(false); localStorage.setItem('knobly-unread', '0'); }}
          focus={focus} toggleFocus={() => setFocus(!focus)} loggedIn={!!user} auth={auth}
          profile={() => { go('settings'); setActiveSettingsTab('profile'); }}
          notes={() => setShowNotesModal(true)} />
        {focus && <FocusKit notes={()=>setShowNotesModal(true)} />}
        {/* ══════ NOTIFICATION PANEL ══════ */}
        {showNotifPanel && <div className="fixed inset-0 z-40" onClick={() => setShowNotifPanel(false)} />}
        <AnimatePresence initial={false}>
          {showNotifPanel && (
            <WorkspacePopup animate={animate} className={`kw-notices absolute top-16 right-4 md:right-8 z-50 w-80 max-h-[70vh] overflow-y-auto rounded-2xl shadow-2xl border ${isDark ? 'border-white/10' : 'border-gray-200'}`}
              style={{ background: isDark ? 'linear-gradient(145deg, rgba(15,23,42,0.98), rgba(20,16,50,0.98))' : 'rgba(255,255,255,0.98)', backdropFilter: 'blur(20px)' }}>
              {/* Header */}
              <div className={`flex items-center justify-between p-4 border-b ${isDark ? 'border-white/5' : 'border-gray-100'}`}>
                <h3 className={`text-sm font-bold flex items-center gap-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  <i className="ph-bold ph-bell-simple text-cyan-500" /> Notifications
                </h3>
                {recent.length > 0 && (
                  <ClearRecent onClear={() => { setRecentApps([]); localStorage.removeItem('knobly-recent-apps'); }} />
                )}
              </div>
              {/* Recent Apps Section */}
              {recent.length > 0 && (
                <div className="p-3">
                  <div className={`text-[9px] font-bold uppercase tracking-widest mb-2 px-1 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Recent Apps</div>
                  <div className="flex flex-col gap-1">
                    {recent.map(app => (
                      <button key={app.id} onClick={() => { handleAppClick(app); setShowNotifPanel(false); }}
                        className={`flex items-center gap-3 px-3 py-2 rounded-xl transition-all text-left group ${isDark ? 'hover:bg-white/5' : 'hover:bg-gray-50'}`}>
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center border ${isDark ? 'border-white/10 bg-white/5' : 'border-gray-200 bg-gray-50'} ${app.color}`}>
                          <i className={`${app.icon} text-sm`} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className={`text-xs font-semibold truncate ${isDark ? 'text-gray-200' : 'text-gray-800'}`}>{app.name}</div>
                          <div className={`text-[9px] ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>{app.type}</div>
                        </div>
                        <i className={`ph-bold ph-arrow-right text-[10px] group-hover:text-cyan-400 transition-colors ${isDark ? 'text-gray-600' : 'text-gray-300'}`} />
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {/* System Notifications */}
              <div className={`p-3 border-t ${isDark ? 'border-white/5' : 'border-gray-100'}`}>
                <div className={`text-[9px] font-bold uppercase tracking-widest mb-2 px-1 ${isDark ? 'text-gray-500' : 'text-gray-600'}`}>System</div>
                <div className={`flex items-start gap-3 px-3 py-2 rounded-xl border ${isDark ? 'bg-cyan-500/5 border-cyan-500/10' : 'bg-cyan-50 border-cyan-100'}`}>
                  <i className={`ph-fill ph-info ${isDark ? 'text-cyan-400' : 'text-cyan-700'} text-base mt-0.5`} />
                  <div>
                    <div className={`text-xs font-semibold ${isDark ? 'text-gray-200' : 'text-gray-800'}`}>Welcome to Knobly Web!</div>
                    <div className={`text-[10px] mt-0.5 ${isDark ? 'text-gray-400' : 'text-gray-700'}`}>Explore courses, practice MCQs, and learn with KnoblyAI assistant.</div>
                  </div>
                </div>
              </div>
              {recent.length === 0 && (
                <div className="p-6 text-center">
                  <i className={`ph-bold ph-bell-slash text-2xl mb-2 ${isDark ? 'text-gray-600' : 'text-gray-300'}`} />
                  <div className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>No recent activity</div>
                </div>
              )}
            </WorkspacePopup>
          )}
        </AnimatePresence>
        {/* ── Settings Panel ── */}
        {activeNav === 'settings' && (
          <Settings active={activeSettingsTab} choose={setActiveSettingsTab}
            settings={settings} update={updateSettings} user={user} notice={notice}
            location={weatherCity} chooseCity={chooseCity} locate={locate} status={weatherStatus}
            layout={prefs.layout} changeLayout={layout=>savePrefs({...prefs,layout})}
            apps={allApps} hidden={hiddenAppsSet} toggleApp={toggleAppVisibility}
            openStats={()=>go('stats')} clearApps={()=>{setRecentApps([]);setUnread(false);}}
            clicks={clicks} sound={on=>{
              sound(on);
              try { localStorage.setItem('knobly-click',on?'on':'off'); } catch { notice('Changed for this session only'); }
            }}>
                {activeSettingsTab === 'profile' && (
                  <div className="flex flex-col gap-3">
                    {accountPending ? <LoadingView kind="profile" /> : !user ? (
                      <GuestProfile profile={{...guestInfo,name:userName}} picture={picture} avatar={avatar}
                        signIn={()=>setShowLoginModal(true)}
                        saveGuest={draft=>{
                          const {name, ...details} = draft;
                          const next = {...guestInfo,...details};
                          setUserName(name || '');
                          setGuestInfo(next);
                          try {
                            localStorage.setItem('knobly-guest-name',name || '');
                            sessionStorage.setItem('knobly-guest-profile',JSON.stringify(next));
                          } catch { notice('Changes will only last until reload'); }
                        }}
                        savePhoto={photo=>{
                          const preset = !photo.startsWith('data:');
                          const next = {...guestInfo, photo:preset ? undefined : photo};
                          setGuestInfo(next);
                          if (preset) setAvatar(photo);
                          try {
                            sessionStorage.setItem('knobly-guest-profile',JSON.stringify(next));
                            if (preset) localStorage.setItem(avatarKey,photo);
                          } catch { notice('Photo will only last until reload'); }
                          return true;
                        }}/>
                    ) : (
                      <div className="flex flex-col gap-4">
                        <MyProfile key={user.uid} user={user} profile={student} avatar={avatar} picture={picture} username={existingUserId} admin={isAdmin}/>
                        <details className="kp-login">
                          <summary>User ID &amp; password</summary>
                          {existingUserId ? (
                            <div className="flex flex-col gap-2">
                              <div className="theme-fixed flex items-center gap-2 bg-emerald-900/20 border border-emerald-500/20 p-3 rounded-lg">
                                <i className="ph-bold ph-check-circle text-emerald-400 text-lg" />
                                <div>
                                  <div className="text-emerald-300 text-xs font-bold">User ID Active</div>
                                  <div className="text-white font-mono text-sm mt-0.5">@{existingUserId}</div>
                                </div>
                              </div>
                              <p className="text-gray-400 text-[10px]">Aap is User ID aur password se bhi login kar sakte ho. Google se bhi login hota rahega.</p>
                            </div>
                          ) : (
                            <div className="flex flex-col gap-3">
                              <p className="text-gray-400 text-[10px]">Apna unique User ID aur password banao. Isse aap Google ke alawa bhi login kar sakte ho.</p>
                              <div className="flex flex-col gap-1">
                                <label className="text-[9px] uppercase text-gray-400 tracking-wider font-bold">User ID</label>
                                <div className="flex items-center gap-1 rounded-lg overflow-hidden border border-white/10 bg-black/40">
                                  <span className="text-gray-500 text-xs pl-2.5">@</span>
                                  <input
                                    type="text"
                                    value={userIdInput}
                                    onChange={e => setUserIdInput(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
                                    className="flex-1 bg-transparent text-sm text-white p-2 focus:outline-none font-mono"
                                    placeholder="my_username"
                                    maxLength={20}
                                    autoComplete="off"
                                  />
                                </div>
                                <span className="text-[9px] text-gray-500">Sirf a-z, 0-9, _ allowed. Min 3 characters.</span>
                              </div>
                              <div className="flex flex-col gap-1">
                                <label className="text-[9px] uppercase text-gray-400 tracking-wider font-bold">Password</label>
                                <input
                                  type="password"
                                  value={userIdPassword}
                                  onChange={e => setUserIdPassword(e.target.value)}
                                  className="rounded-lg p-2 text-sm bg-black/40 text-white border border-white/10 focus:outline-none focus:border-cyan-400"
                                  placeholder="Min 6 characters"
                                  autoComplete="new-password"
                                />
                              </div>
                              {userIdMsg && (
                                <div className={`text-[10px] p-2 rounded-lg border ${userIdStatus === 'error' ? 'bg-red-500/10 border-red-500/30 text-red-400'
                                  : userIdStatus === 'success' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                                    : 'bg-blue-500/10 border-blue-500/30 text-blue-400'
                                  }`}>{userIdMsg}</div>
                              )}
                              <button
                                onClick={async () => {
                                  setUserIdStatus('loading');
                                  setUserIdMsg('Creating User ID...');
                                  try {
                                    await createUserId(userIdInput, userIdPassword);
                                    setUserIdStatus('success');
                                    setUserIdMsg('✅ User ID ban gaya! Ab aap is ID se bhi login kar sakte ho.');
                                    setExistingUserId(userIdInput.trim().toLowerCase());
                                    setUserIdInput('');
                                    setUserIdPassword('');
                                  } catch (err: any) {
                                    setUserIdStatus('error');
                                    setUserIdMsg(err.message || 'Error creating User ID');
                                  }
                                }}
                                aria-busy={userIdStatus === 'loading'}
                                disabled={userIdStatus === 'loading' || userIdInput.length < 3 || userIdPassword.length < 6}
                                className="kw-progress w-full py-2.5 rounded-xl font-bold text-xs transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                                style={{ background: 'linear-gradient(135deg, #06b6d4, #3b82f6)', color: '#fff' }}
                              >
                                {userIdStatus === 'loading' ? 'Creating...' : 'Create User ID'}
                              </button>
                            </div>
                          )}
                        </details>
                        <button onClick={logout} className="kp-signout">Sign out</button>
                      </div>
                    )}
                  </div>
                )}
              {(activeSettingsTab === 'appearance' || !activeSettingsTab) && (
                    <Appearance iconMode={iconMode} iconSize={iconSize} wallpapers={WALLPAPER_OPTIONS} font={settings.font} setFont={font=>updateSettings({font})} chooseSize={size => {
                      setIconSize(size);
                      try { localStorage.setItem('knobly-icon-size', size); } catch { notice('Changed for this session only'); }
                    }} chooseIcons={mode => {
                      setIcons(mode);
                      try { localStorage.setItem('knobly-icons',mode); } catch { notice('Changed for this session only'); }
                    }} />
              )}
          </Settings>
        )}
        {activeNav === 'stats' && <Activity uid={user?.uid} recent={recent} open={handleAppClick}
          clear={() => { setRecentApps([]); setUnread(false); localStorage.removeItem('knobly-recent-apps'); }}
          total={allAppsList.length} favourites={favCount} hidden={hiddenApps.length} uptime={uptimeString}
          visuals={animate} dark={isDark} wallpaper={wallpaper} />}
        {activeNav === 'youtube' && <Explore animate={animate && !lite} launch={launch} key={(user?.uid||'guest')+chosenVideo} initial={chosenVideo} videos={myVideos} uid={user?.uid}/>}
        {/* ── Home / Apps Content ── */}
        {(activeNav === 'home' || activeNav === 'apps') && (
          <motion.div
            key={`nav-${activeNav}`}
            initial={animate ? { y: lite ? 0 : 9, opacity: .65 } : false}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: animate ? (lite ? .15 : .2) : 0, ease: [.2,.8,.25,1] }}
            className="kd-content"
          >
            {home && !focus && <div className="kd-compact-weather">{weather}</div>}
            {activeNav === 'home' && (
              <div className="kd-tabrow">
                <nav aria-label="App categories" className="kd-tabs">
                  {TABS.map(tab => <button key={tab} aria-pressed={activeTab === tab}
                    onClick={() => { setActiveTab(tab); setArranging(false); setShowITToolsChapters(false); setShowWebDesignChapters(false); }}>
                    {activeTab === tab && <motion.span aria-hidden="true" className="kd-pill"
                      layoutId={animate ? 'launcher-active-category' : undefined}
                      transition={{ duration: lite ? .15 : .2, ease: [.2,.8,.25,1] }} />}
                    <span><CategoryIcon name={tab} />{tab === 'OLevel' ? 'O Level' : tab}
                      {tab === 'Favourites' && <b className="kd-count" key={favCount}>{favCount}</b>}</span>
                  </button>)}
                </nav>
                {controls}
              </div>
            )}
            {activeNav === 'apps' && <div className="kd-app-tools">
              <input type="search" aria-label="Search all apps" id="kw-app-search" value={searchQuery}
                onChange={e => { setSearchQuery(e.target.value); setArranging(false); setShowWebDesignChapters(false); setShowITToolsChapters(false); }}
                placeholder="Filter apps…" />
              <nav className="kd-tabs" aria-label="App visibility">
                {(['all', 'hidden'] as const).map(filter => <button key={filter} aria-pressed={appsFilter === filter}
                  onClick={() => { setAppsFilter(filter); setArranging(false); setShowITToolsChapters(false); setShowWebDesignChapters(false); }}>
                  {filter === 'all' ? 'All apps' : 'Hidden'}</button>)}
              </nav>
            </div>}
            {/* App Grid */}
            {activeNav === 'apps' && appsFilter === 'hidden' && <p className="kd-hint">Select a hidden app to restore it.</p>}
            {activeNav === 'apps' && <div className="kd-all-layout">{controls}</div>}
            <div className="kd-grid-wrap">
              {!searchQuery && showITToolsChapters ? (
                /* ── IT Tools Chapters Sub-Grid ── */
                <motion.div
                  key="it-tools-chapters"
                  initial={animate ? { opacity: .5, y: 8 } : false}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: animate ? .2 : 0 }}
                >
                  {/* Back header */}
                  <div className="flex items-center gap-3 mb-4 px-1">
                    <button
                      aria-label="Back from IT Tools" onClick={() => { setArranging(false); setShowITToolsChapters(false); }}
                      className="w-8 h-8 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-gray-400 hover:text-cyan-300 hover:bg-white/10 transition-all active-press"
                    >
                      <i className="ph-bold ph-arrow-left text-sm" />
                    </button>
                    <div>
                      <div className="text-xs font-bold text-white flex items-center gap-2">
                        <i className="ph-bold ph-desktop text-sky-400" /> IT Tools
                      </div>
                      <div className="text-[9px] text-gray-500 uppercase tracking-[0.16em]">Module 1 · M1-R5 · 9 Chapters</div>
                    </div>
                  </div>
                  <AppGrid
                    {...gridControls}
                    apps={cards}
                    favourites={favourites}
                    activeNav={activeNav}
                    performanceMode={animate}
                    onAppClick={handleAppClick}
                    onAppContextMenu={handleContextMenu}
                  />
                </motion.div>
              ) : !searchQuery && showWebDesignChapters ? (
                /* ── Web Design Chapters Sub-Grid ── */
                <motion.div
                  key="web-design-chapters"
                  initial={animate ? { opacity: .5, y: 8 } : false}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: animate ? .2 : 0 }}
                >
                  {/* Back header */}
                  <div className="flex items-center gap-3 mb-4 px-1">
                    <button
                      aria-label="Back from Web Design" onClick={() => { setArranging(false); setShowWebDesignChapters(false); }}
                      className="w-8 h-8 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-gray-400 hover:text-cyan-300 hover:bg-white/10 transition-all active-press"
                    >
                      <i className="ph-bold ph-arrow-left text-sm" />
                    </button>
                    <div>
                      <div className="text-xs font-bold text-white flex items-center gap-2">
                        <i className="ph-bold ph-paint-brush text-pink-400" /> Web Design
                      </div>
                      <div className="text-[9px] text-gray-500 uppercase tracking-[0.16em]">Module 2 · M2-R5 · Web Technologies</div>
                    </div>
                  </div>
                  <AppGrid
                    {...gridControls}
                    apps={cards}
                    favourites={favourites}
                    activeNav={activeNav}
                    performanceMode={animate}
                    onAppClick={handleAppClick}
                    onAppContextMenu={handleContextMenu}
                  />
                </motion.div>
              ) : (
                /* ── Normal App Grid ── */
                <>
                  <div>
                      {!(activeNav === 'home' && activeTab === 'Favourites' && !searchQuery && !cards.length) && <AppGrid
                        {...gridControls}
                        apps={cards}
                        favourites={favourites}
                        activeNav={activeNav}
                        performanceMode={animate}
                        onAppClick={activeNav === 'apps' && appsFilter === 'hidden' ? toggleAppVisibility : handleAppClick}
                        onAppContextMenu={handleContextMenu}
                      />}
                  </div>
                  {activeTab === 'Favourites' && !searchQuery && !cards.length && activeNav === 'home' && (
                    <div className="kd-save-first">
                      <strong>Keep your favourite apps here</strong>
                      <p>Right-click or hold an app and choose Add to Favourites.</p>
                      <button onClick={() => setActiveTab('Main')}>Explore apps</button>
                    </div>
                  )}
                </>
              )}
              {home && !focus && settings.quick && <>
                <Resources links={studyLinks} used={recent} launch={handleAppClick} />
              </>}
            </div>
          </motion.div>
        )}
      </main>
      {!focus && activeNav !== 'youtube' && activeNav !== 'settings' && <aside className="kd-rail" aria-label="Learning tools">
        {weather}
        {videos}
        <AskAI />
      </aside>}
      {/* ══════ MODALS ══════ */}
      <LoginModal isOpen={showLoginModal} onClose={() => setShowLoginModal(false)} />
      {/* ══════ TOPIC EXPLAINER MODAL ══════ */}
      <AnimatePresence>
        {showTopicExplainer && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: animate ? .2 : 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center"
          >
            {/* Backdrop */}
            <div className="theme-fixed absolute inset-0 bg-black/70 backdrop-blur-md" onClick={() => setShowTopicExplainer(false)} />
            <motion.div
              initial={{ scale: 0.92, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.92, opacity: 0, y: 20 }}
              transition={{ duration: animate ? .2 : 0, ease: [0.34, 1.56, 0.64, 1] }}
              className="pointer-events-auto relative w-[92%] max-w-md z-50 rounded-3xl overflow-hidden"
              style={{
                background: isDark
                  ? 'linear-gradient(145deg, rgba(15,10,30,0.97), rgba(20,16,50,0.97))'
                  : 'linear-gradient(145deg, rgba(255,255,255,0.98), rgba(245,243,255,0.98))',
                border: `1px solid ${isDark ? 'rgba(139,92,246,0.25)' : 'rgba(139,92,246,0.15)'}`,
                boxShadow: isDark
                  ? '0 24px 80px rgba(0,0,0,0.6), 0 0 40px rgba(139,92,246,0.15), inset 0 1px 0 rgba(255,255,255,0.05)'
                  : '0 24px 60px rgba(0,0,0,0.15), 0 0 30px rgba(139,92,246,0.08)',
              }}
            >
              {/* Animated top bar */}
              <div style={{
                height: 3,
                background: 'linear-gradient(90deg, #8b5cf6, #38bdf8, #ec4899, #8b5cf6)',
                backgroundSize: '300% 100%',
                animation: 'gradientSlide 4s linear infinite',
              }} />
              {/* Header */}
              <div className="px-6 pt-5 pb-3 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl flex items-center justify-center"
                    style={{
                      background: isDark
                        ? 'linear-gradient(135deg, rgba(217,70,239,0.2), rgba(168,85,247,0.15))'
                        : 'linear-gradient(135deg, rgba(217,70,239,0.1), rgba(168,85,247,0.08))',
                      border: `1px solid ${isDark ? 'rgba(217,70,239,0.3)' : 'rgba(217,70,239,0.2)'}`,
                      boxShadow: '0 0 20px rgba(217,70,239,0.15)',
                    }}
                  >
                    <i className="ph-duotone ph-magic-wand text-xl" style={{ color: '#e879f9' }} />
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold" style={{ color: isDark ? '#f1f5f9' : '#1e293b' }}>
                      Topic Explainer
                    </h3>
                    <p className="text-[10px] font-medium" style={{ color: isDark ? '#64748b' : '#94a3b8' }}>
                      AI-powered detailed explanation
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowTopicExplainer(false)}
                  className="w-8 h-8 rounded-full flex items-center justify-center transition-all"
                  style={{
                    background: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)',
                    border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'}`,
                    color: isDark ? '#9ca3af' : '#6b7280',
                  }}
                >
                  <i className="ph-bold ph-x text-sm" />
                </button>
              </div>
              {/* Body */}
              <div className="px-6 pb-6 flex flex-col gap-4">
                {/* Subject (Optional) */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[9px] font-bold uppercase tracking-[0.18em]" style={{ color: isDark ? '#64748b' : '#94a3b8' }}>
                    Subject <span style={{ color: isDark ? '#475569' : '#cbd5e1', fontWeight: 500, textTransform: 'none' }}>(optional)</span>
                  </label>
                  <input
                    type="text"
                    value={teSubject}
                    onChange={(e) => setTeSubject(e.target.value)}
                    placeholder="e.g. Python, Computer Science, Physics..."
                    className="w-full rounded-xl px-4 py-2.5 text-sm font-medium focus:outline-none transition-all"
                    style={{
                      background: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)',
                      border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'}`,
                      color: isDark ? '#e2e8f0' : '#1e293b',
                    }}
                    onFocus={(e) => { e.currentTarget.style.borderColor = '#8b5cf6'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(139,92,246,0.12)'; }}
                    onBlur={(e) => { e.currentTarget.style.borderColor = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'; e.currentTarget.style.boxShadow = 'none'; }}
                  />
                </div>
                {/* Topic (Required) */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[9px] font-bold uppercase tracking-[0.18em]" style={{ color: isDark ? '#64748b' : '#94a3b8' }}>
                    Topic <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <input
                    type="text"
                    value={teTopic}
                    onChange={(e) => setTeTopic(e.target.value)}
                    placeholder="e.g. What is a Tuple, CPU Architecture..."
                    className="w-full rounded-xl px-4 py-2.5 text-sm font-medium focus:outline-none transition-all"
                    style={{
                      background: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)',
                      border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'}`,
                      color: isDark ? '#e2e8f0' : '#1e293b',
                    }}
                    onFocus={(e) => { e.currentTarget.style.borderColor = '#8b5cf6'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(139,92,246,0.12)'; }}
                    onBlur={(e) => { e.currentTarget.style.borderColor = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'; e.currentTarget.style.boxShadow = 'none'; }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && teTopic.trim()) {
                        const fullTopic = teSubject.trim() ? `${teTopic.trim()} (${teSubject.trim()})` : teTopic.trim();
                        const slug = fullTopic.toLowerCase().replace(/[^a-z0-9\s]/gi, '').replace(/\s+/g, '-').slice(0, 80);
                        setShowTopicExplainer(false);
                        router.push(`/ai/topic/${slug}?lang=${teLang}`);
                        setTeTopic('');
                        setTeSubject('');
                      }
                    }}
                  />
                </div>
                {/* Language Selector */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[9px] font-bold uppercase tracking-[0.18em]" style={{ color: isDark ? '#64748b' : '#94a3b8' }}>
                    Language
                  </label>
                  <div className="flex gap-2">
                    {[
                      { id: 'hi' as const, label: 'हिंदी', sub: 'Hindi' },
                      { id: 'en' as const, label: 'English', sub: 'English' },
                    ].map((l) => (
                      <button
                        key={l.id}
                        onClick={() => setTeLang(l.id)}
                        className="flex-1 rounded-xl px-3 py-2.5 text-center transition-all"
                        style={{
                          background: teLang === l.id
                            ? (isDark ? 'linear-gradient(135deg, rgba(139,92,246,0.2), rgba(56,189,248,0.12))' : 'linear-gradient(135deg, rgba(139,92,246,0.12), rgba(56,189,248,0.08))')
                            : (isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)'),
                          border: `1.5px solid ${teLang === l.id ? '#8b5cf6' : (isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)')}`,
                          boxShadow: teLang === l.id ? '0 0 12px rgba(139,92,246,0.15)' : 'none',
                          cursor: 'pointer',
                        }}
                      >
                        <div className="text-sm font-bold" style={{ color: teLang === l.id ? (isDark ? '#c4b5fd' : '#7c3aed') : (isDark ? '#94a3b8' : '#64748b') }}>
                          {l.label}
                        </div>
                        <div className="text-[9px] font-medium mt-0.5" style={{ color: isDark ? '#475569' : '#94a3b8' }}>
                          {l.sub}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
                {/* Submit Button */}
                <button
                  onClick={() => {
                    if (!teTopic.trim()) return;
                    const fullTopic = teSubject.trim() ? `${teTopic.trim()} (${teSubject.trim()})` : teTopic.trim();
                    const slug = fullTopic.toLowerCase().replace(/[^a-z0-9\s]/gi, '').replace(/\s+/g, '-').slice(0, 80);
                    setShowTopicExplainer(false);
                    router.push(`/ai/topic/${slug}?lang=${teLang}`);
                    setTeTopic('');
                    setTeSubject('');
                  }}
                  disabled={!teTopic.trim()}
                  className="w-full py-3 rounded-xl font-bold text-sm tracking-wide transition-all relative overflow-hidden group"
                  style={{
                    background: teTopic.trim()
                      ? 'linear-gradient(135deg, #8b5cf6, #6366f1, #38bdf8)'
                      : (isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)'),
                    color: teTopic.trim() ? '#fff' : (isDark ? '#475569' : '#94a3b8'),
                    cursor: teTopic.trim() ? 'pointer' : 'not-allowed',
                    boxShadow: teTopic.trim() ? '0 8px 30px rgba(139,92,246,0.3), 0 0 20px rgba(56,189,248,0.15)' : 'none',
                    border: 'none',
                  }}
                >
                  <span className="relative z-10 flex items-center justify-center gap-2">
                    <i className="ph-bold ph-sparkle" />
                    Explain with AI
                  </span>
                </button>
                {/* Privacy note */}
                <p className="text-[9px] text-center font-medium" style={{ color: isDark ? '#374151' : '#d1d5db' }}>
                  Powered by KnoblyAI • Sarvam + Groq Engine
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      {/* ══════ NOTES MODAL ══════ */}
      {showNotesModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center">
          <div className="theme-fixed absolute inset-0 bg-black/80 backdrop-blur-md" onClick={() => setShowNotesModal(false)} />
          <div className="theme-panel pointer-events-auto relative w-[90%] max-w-lg bg-[#0f172a] border border-white/10 rounded-3xl p-6 shadow-2xl z-50">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-white uppercase tracking-wider">Quick Notes</h3>
              <button onClick={() => setShowNotesModal(false)} className="text-gray-400 hover:text-white"><i className="ph-bold ph-x text-xl" /></button>
            </div>
            <textarea
              value={notesText} maxLength={user ? 30000 : undefined}
              onChange={(e) => saveNotes(e.target.value)}
              className="w-full h-48 bg-black/30 border border-white/10 rounded-xl p-3 text-sm text-white resize-none focus:outline-none focus:border-cyan-400 placeholder-gray-500"
              placeholder="Write your notes here..."
            />
            <div className="text-[9px] text-emerald-400 mt-2 uppercase tracking-[0.16em]">{user ? syncStatus : 'Saved on this device'}</div>
          </div>
        </div>
      )}
    </div>}
  </>;
}
