'use client';

import { useState } from 'react';
import { Eye, EyeOff, RotateCcw, SlidersHorizontal, Search } from 'lucide-react';

const sliders = [
    ['Brightness', 'रोशनी'], ['Contrast', 'हल्के और गहरे रंगों का अंतर'], ['Saturation', 'रंगों की तीव्रता'],
];

export function Workshop() {
    const [values, setValues] = useState([100, 100, 100]);
    const [showText, setShowText] = useState(true);
    const [original, setOriginal] = useState(false);
    return <section className="mt-6 grid items-center gap-5 rounded-2xl border border-white/15 bg-[#09152c] p-3 sm:p-5 md:grid-cols-[1.4fr_1fr] md:gap-7" aria-label="फोटो एडिटिंग का अभ्यास">
        <div className="min-w-0">
            <div className="mb-3 flex items-center justify-between text-sm">
                <span className="font-mono text-blue-100">mountains.psd</span>
                <button type="button" aria-pressed={original} className="rounded-lg bg-white/10 px-3 py-2 hover:bg-white/20"
                    onClick={() => setOriginal(!original)}>{original ? 'बदलाव देखें' : 'मूल चित्र देखें'}</button>
            </div>
            <div role="img" aria-label={'पहाड़ और झील का चित्र' + (showText && !original ? ' जिस पर Explore लिखा है' : '')} className="relative aspect-video overflow-hidden rounded-xl">
                <div className="absolute inset-0 bg-cover bg-center" style={{
                    backgroundImage: 'url(/practice-media/landscape.svg)',
                    filter: original ? 'none' : 'brightness(' + values[0] + '%) contrast(' + values[1] + '%) saturate(' + values[2] + '%)',
                }}/>
                {showText && !original && <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-slate-950/80 to-transparent p-4 pt-8 text-2xl font-extrabold tracking-[.12em] sm:text-4xl">EXPLORE</div>}
            </div>
            <button type="button" aria-pressed={showText} onClick={() => { setShowText(!showText); setOriginal(false); }}
                className="mt-2 flex min-h-11 w-full items-center gap-3 rounded-lg bg-[#182a47] px-3 text-sm text-blue-50">
                {showText ? <Eye size={18}/> : <EyeOff size={18}/>} Text Layer
                <span className="ml-auto text-sky-200">{showText ? 'छिपाएँ' : 'दिखाएँ'}</span>
            </button>
        </div>
        <div>
            <div className="mb-3 flex items-center gap-2 font-semibold"><SlidersHorizontal size={18} className="text-sky-300"/> खुद आज़माएँ
                <button type="button" className="ml-auto flex items-center gap-1 py-2 text-sm text-sky-200" onClick={() => {
                    setValues([100, 100, 100]); setShowText(true); setOriginal(false);
                }}><RotateCcw size={15}/> Reset</button>
            </div>
            {sliders.map(([name, help], i) => <label className="mb-2 block" key={name}>
                <span className="flex justify-between text-sm font-semibold">{name}<span className="font-mono text-sky-200">{values[i]}%</span></span>
                <input type="range" aria-label={name} min="0" max="200" value={values[i]} className="block h-7 w-full cursor-pointer accent-sky-400"
                    onChange={e => { const next = Number(e.target.value); setOriginal(false); setValues(values.map((v, j) => i === j ? next : v)); }}/>
                <span className="block text-xs text-blue-100">{help}</span>
            </label>)}
            <p className="mt-4 rounded-xl bg-sky-400/10 px-3 py-2 text-sm leading-6 text-sky-100" aria-live="polite">
                {original ? 'आप मूल चित्र देख रहे हैं। अपने बदलाव देखने के लिए “बदलाव देखें” दबाएँ।' :
                values[2] === 0 ? 'चित्र के रंग हट गए। यह Desaturation है। अब भी ग्रे के कई शेड दिखते हैं।' :
                'Saturation को 0 पर लाएँ। फिर Text Layer छिपाएँ। दोनों बदलावों का अंतर देखें।'}
            </p>
        </div>
    </section>;
}

const shortcuts: [string, string[][]][] = [
    ['Tools', [
        ['V','Move'], ['M','Rectangular / Elliptical Marquee'], ['L','Lasso समूह'], ['W','Object Selection / Quick Selection / Magic Wand'],
        ['C','Crop / Slice'], ['I','Eyedropper / Ruler'], ['K','Frame'], ['J','Spot Healing / Healing / Patch / Red Eye'],
        ['B','Brush / Pencil / Color Replacement'], ['S','Clone Stamp / Pattern Stamp'], ['Y','History Brush'], ['E','Eraser समूह'],
        ['G','Gradient / Paint Bucket'], ['O','Dodge / Burn / Sponge'], ['P','Pen'], ['T','Type / Type Mask'],
        ['A','Path Selection / Direct Selection'], ['U','Shape समूह'], ['H','Hand'], ['R','Rotate View'], ['Z','Zoom'], ['Q','Quick Mask चालू या बंद'],
    ]],
    ['File & Edit', [
        ['Ctrl N','New Document'], ['Ctrl O','Open'], ['Ctrl S','Save'], ['Ctrl Shift S','Save As'], ['Ctrl Alt S','Save a Copy'],
        ['Ctrl Alt Shift S','Save for Web (Legacy)'], ['Ctrl P','Print'], ['Ctrl W','Close Document'], ['Ctrl Q','Quit'],
        ['Ctrl Z','Undo'], ['Ctrl Shift Z','Redo'], ['Ctrl X','Cut'], ['Ctrl C','Copy'], ['Ctrl V','Paste'], ['Ctrl Shift C','Copy Merged'],
        ['Ctrl T','Free Transform'], ['Ctrl K','Preferences'], ['Ctrl Alt Shift K','Keyboard Shortcuts'],
    ]],
    ['Selection & Layers', [
        ['Ctrl A','Select All'], ['Ctrl D','Deselect'], ['Ctrl Shift D','Reselect'], ['Ctrl Shift I','Inverse Selection'],
        ['Shift F6','Feather'], ['Ctrl Alt R','Select and Mask'], ['Ctrl Shift N','New Layer'], ['Ctrl Alt Shift N','नई लेयर बिना डायलॉग'],
        ['Ctrl J','Layer via Copy'], ['Ctrl Shift J','Layer via Cut'], ['Ctrl G','Group Layers'], ['Ctrl Shift G','Ungroup Layers'],
        ['Ctrl E','Merge Layers / Merge Down'], ['Ctrl Shift E','Merge Visible'], ['Ctrl Alt G','Clipping Mask चालू या बंद'],
        ['Ctrl ]','लेयर एक स्तर ऊपर'], ['Ctrl [','लेयर एक स्तर नीचे'], ['F7','Layers Panel'],
    ]],
    ['Image & Color', [
        ['Ctrl Alt I','Image Size'], ['Ctrl Alt C','Canvas Size'], ['Ctrl L','Levels'], ['Ctrl M','Curves'], ['Ctrl U','Hue/Saturation'],
        ['Ctrl B','Color Balance'], ['Ctrl I','Invert रंग'], ['Ctrl Shift U','Desaturate'], ['Ctrl Shift L','Auto Tone'],
        ['Ctrl Alt Shift L','Auto Contrast'], ['Ctrl Shift B','Auto Color'], ['D','Default foreground और background रंग'],
        ['X','Foreground और background रंग आपस में बदलें'], ['Alt Backspace','Foreground रंग भरें'], ['Ctrl Backspace','Background रंग भरें'],
        ['Shift F5','Fill'], ['[','Brush छोटा'], [']','Brush बड़ा'],
    ]],
    ['View & Panels', [
        ['Ctrl +','Zoom In'], ['Ctrl -','Zoom Out'], ['Ctrl 0','Fit on Screen'], ['Ctrl 1','100% View'],
        ['Spacebar','दबाकर खींचने पर Hand Tool'], ['Ctrl R','Rulers'], ['Ctrl ;','Guides दिखाएँ या छिपाएँ'],
        ['Tab','सभी पैनल दिखाएँ या छिपाएँ'], ['F','Screen Modes बदलें'], ['F5','Brush Settings'], ['F6','Color Panel'], ['F8','Info Panel'],
    ]],
];

export function ShortcutList() {
    const [query, setQuery] = useState('');
    const term = query.toLowerCase().trim();
    const groups = shortcuts.map(([name, rows]) => ({name, rows: rows.filter(([key, label]) =>
        [key, key.split(' ').join('+'), name, label].some(value => value.toLowerCase().includes(term)))
    })).filter(group => group.rows.length);
    return <div className="mt-4">
        <label className="flex items-center gap-2 rounded-xl border border-slate-300 px-3 focus-within:ring-2 focus-within:ring-blue-500 dark:border-slate-600">
            <Search size={18}/><input type="search" value={query} onChange={e => setQuery(e.target.value)} aria-label="शॉर्टकट खोजें"
                placeholder="खोजें जैसे Crop, Ctrl+J या Layers" className="min-w-0 flex-1 bg-transparent py-3 outline-none"/>
        </label>
        <p className="mt-2 text-sm" aria-live="polite">{groups.length ? groups.reduce((n, g) => n + g.rows.length, 0) + ' shortcuts' : 'यह शॉर्टकट नहीं मिला। टूल का नाम लिखकर देखें।'}</p>
        {groups.map(({ name, rows }) => <details key={name + Boolean(term)} open={!!term || name === 'Tools'} className="mt-3 rounded-xl border border-slate-200 dark:border-slate-700">
            <summary className="cursor-pointer px-4 py-3 font-bold text-blue-800 dark:text-sky-200">{name} ({rows.length})</summary>
            <dl className="grid gap-x-6 px-4 pb-2 lg:grid-cols-2">{rows.map(([key, label]) => <div key={key} className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 py-3 text-sm dark:border-slate-700">
                <dt>{label}</dt><dd className="flex flex-wrap gap-1">{key.split(' ').map(k => <kbd className="rounded-md border border-b-2 border-slate-300 bg-slate-50 px-2 py-1 font-semibold text-slate-800" key={k}>{k}</kbd>)}</dd>
            </div>)}</dl>
        </details>)}
    </div>;
}
