'use client';

import { useRef, useState } from 'react';
import { Check, Copy, FileCode2 } from 'lucide-react';

export function BindingDemo() {
    const [name, setName] = useState('Asha');
    return <div className="min-w-0 rounded-2xl bg-white p-4 text-slate-900 shadow-lg sm:p-6">
        <label htmlFor="demo-name" className="block text-[17px] font-bold">नाम बदलकर देखिए</label>
        <div className="mt-3 flex items-center gap-3 rounded-xl border border-rose-200 bg-rose-50/50 px-3 focus-within:ring-2 focus-within:ring-rose-500">
            <code className="text-xs font-bold text-rose-800">ng-model</code>
            <input id="demo-name" value={name} maxLength={48} autoComplete="off" placeholder="अपना नाम लिखें"
                className="min-w-0 flex-1 border-l border-rose-200 bg-transparent py-3 pl-3 text-base outline-none"
                onChange={event => setName(event.target.value)} />
        </div>
        <div className="mt-2 flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-3">
            <code className="text-xs font-bold text-emerald-800">ng-bind</code>
            <output htmlFor="demo-name" className="min-w-0 flex-1 wrap-anywhere border-l border-emerald-200 pl-3 font-bold text-emerald-900">{name || '—'}</output>
        </div>
        <p lang="hi" className="mt-3 text-sm leading-6 text-slate-600">ऊपर नाम लिखते ही नीचे वही नाम दिखाई देता है। पेज को रीफ्रेश नहीं करना पड़ता।</p>
    </div>;
}

export function Program({ source }: { source: string }) {
    const [status, setStatus] = useState('Copy code');
    const code = useRef<HTMLElement>(null);
    async function copy() {
        try {
            await navigator.clipboard.writeText(source);
            setStatus('Copied');
        } catch {
            const selection = window.getSelection();
            if (code.current && selection) {
                selection.selectAllChildren(code.current);
                setStatus('Selected · Copy manually');
            } else setStatus('Copy manually');
        }
    }
    return <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-700 bg-[#101b32] text-slate-100">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-white/5 px-4 py-2 text-sm">
            <span className="flex items-center gap-2"><FileCode2 size={17} className="text-rose-300"/>first-angularjs.html</span>
            <button type="button" onClick={copy} onBlur={() => setStatus('Copy code')} aria-live="polite"
                className="flex min-h-10 items-center gap-2 rounded-lg bg-white/10 px-3 font-semibold hover:bg-white/20">
                {status === 'Copied' ? <Check size={15}/> : <Copy size={15}/>}{status}
            </button>
        </div>
        <pre tabIndex={0} aria-label="AngularJS HTML program" className="overflow-x-auto p-4 text-[13px] leading-6 sm:p-5 sm:text-sm">
            <code ref={code}>{source.split(/(ng-(?:app|model|bind)|\{\{.*?\}\})/g).map((part, index) =>
                index % 2 ? <span className="font-semibold text-rose-300" key={index}>{part}</span> : part)}</code>
        </pre>
    </div>;
}
