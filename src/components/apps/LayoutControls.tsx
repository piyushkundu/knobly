'use client';

import { useEffect } from 'react';
import { Bot, Check, Grid2X2, Grid3X3, List, Move, Monitor, Moon, Sun } from 'lucide-react';
import { accents, useTheme } from '@/context/ThemeContext';
import type { Layout } from '@/lib/launcher-order';
import { Glyph } from './WorkspaceIcons';

export function LayoutControls({ layout, choose, arranging, edit, editable }: {
    layout: Layout; choose: (layout: Layout) => void; arranging: boolean; edit: (on: boolean) => void; editable: boolean;
}) {
    return <div className="kd-layout-controls" role="group" aria-label="App layout">
        {([
            ['grid', 'Grid view', 'squares-four', Grid2X2],
            ['compact', 'Compact view', 'grid-nine', Grid3X3],
            ['list', 'List view', 'list-bullets', List],
        ] as const).map(([key, label, icon, Icon]) =>
            <button type="button" key={key} title={label} aria-label={label} aria-pressed={layout === key} onClick={() => choose(key)}>
                <Glyph name={icon}><Icon /></Glyph>
            </button>)}
        {editable && <button className="kd-arrange" type="button" aria-pressed={arranging}
            title={arranging ? 'Save order' : 'Arrange apps'} onClick={() => edit(!arranging)}>
            {arranging ? <Check /> : <Move />} {arranging ? 'Done' : 'Arrange'}
        </button>}
    </div>;
}

export function Appearance({ iconMode, chooseIcons, iconSize, chooseSize, wallpapers=[], font, setFont }: {
    wallpapers?: {id:string;label:string;thumbBg:string}[]; font?:string; setFont?:(font:string)=>void;
    iconMode: string; chooseIcons: (mode: string) => void;
    iconSize: string; chooseSize: (size: string) => void;
}) {
    const { mode, setMode, accent, setAccent, wallpaper, setWallpaper } = useTheme();
    return <section className="kd-appearance ks-appearance">
        <h3>Theme</h3>
        <div role="group" className="ks-themes" aria-label="Theme">
            {([['system', Monitor], ['light', Sun], ['dark', Moon]] as const).map(([key, Icon]) =>
                <button key={key} type="button" aria-pressed={mode === key} onClick={() => setMode(key)}>
                    <span aria-hidden className="ks-window" data-theme={key}><i/><i/><i/></span>
                    <span><Icon size={15} />{key === 'system' ? 'Automatic' : key === 'light' ? 'Light' : 'Dark'}{mode === key && <Check size={15}/>}</span>
                </button>)}
        </div>
        <div className="ks-icon-area"><div>
        <h3>App icons</h3>
        <div role="group" aria-label="App icons">
            {['Circular', 'Squircle', 'Borderless', 'Minimal'].map(label => {
                const shape = label.toLowerCase();
                return <button type="button" key={shape} aria-pressed={iconMode === shape} onClick={() => chooseIcons(shape)}>
                    <span data-sample={shape} aria-hidden>{shape === 'minimal' ? <Bot size={20}/> :
                        <img width="21" height="21" alt="" src="/knobly/icons/robot.webp"/>}</span>{label}
                </button>;
            })}
        </div>
        <h3>Icon size</h3>
        <div role="group" aria-label="Icon size">
            {['Small', 'Medium', 'Large'].map((label, index) =>
                <button type="button" key={label} aria-pressed={iconSize === label.toLowerCase()} onClick={() => chooseSize(label.toLowerCase())}>
                    <span className="kd-size-dot" style={{width: 9 + index * 3}} aria-hidden />{label}
                </button>)}
        </div>
        </div>
        <div className="ks-preview" aria-label="Live icon preview" data-shape={iconMode} data-size={iconSize}>
            <span>{iconMode==='minimal'?<Bot size={34}/>:<img alt="" src="/knobly/icons/robot.webp" />}</span>
            <strong>AI Tools</strong>
        </div></div>
        <div className="kd-icon-defaults">
            <span>Default icons · Circular, Medium</span>
            <button type="button" disabled={iconMode === 'circular' && iconSize === 'medium'}
                onClick={() => { chooseIcons('circular'); chooseSize('medium'); }}>
                Reset icons
            </button>
        </div>
        {setFont && <><h3>Text size</h3>
            <div role="group" aria-label="Text size">
                {['Small','Default','Large'].map((name,i)=><button type="button" key={name}
                    aria-pressed={font===name.toLowerCase()} onClick={()=>setFont(name.toLowerCase())}>
                    <b aria-hidden style={{fontSize:12+i*3}}>A</b>{name}</button>)}
            </div></>}
        <h3>Workspace colour</h3>
        <div role="group" aria-label="Workspace colour">
            {accents.map(name => <button key={name} type="button" data-swatch={name}
                aria-pressed={accent === name} onClick={() => setAccent(name)}>
                <i>{accent === name && <Check size={13} strokeWidth={3} />}</i>{name}
            </button>)}
        </div>
        <h3>Wallpaper</h3>
        <div role="group" className="ks-walls" aria-label="Wallpaper">
            {wallpapers.map(w=><button key={w.id} type="button" aria-pressed={wallpaper===w.id} onClick={()=>setWallpaper(w.id)}>
                <span style={{background:w.thumbBg}}>{wallpaper===w.id && <Check size={16}/>}</span>{w.label}
            </button>)}
        </div>
        <button type="button" onClick={()=>{setMode('system');setAccent('Blue');setWallpaper('default');chooseIcons('circular');chooseSize('medium');setFont?.('default');}}>Reset appearance</button>
    </section>;
}

// Scroll activity is handled without React rerenders during a gesture.
export function ScrollFeedback() {
    useEffect(() => {
        const timers = new Map<HTMLElement, number>();
        const reveal = (event: Event) => {
            const node = event.target;
            if (!(node instanceof HTMLElement) || !node.closest('.kd-shell')) return;
            node.classList.add('kd-scrolling');
            window.clearTimeout(timers.get(node));
            timers.set(node, window.setTimeout(() => {
                node.classList.remove('kd-scrolling');
                timers.delete(node);
            }, 750));
        };
        document.addEventListener('scroll', reveal, true);
        return () => {
            document.removeEventListener('scroll', reveal, true);
            timers.forEach((timer, node) => { clearTimeout(timer); node.classList.remove('kd-scrolling'); });
        };
    }, []);
    return null;
}
