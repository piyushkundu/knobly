'use client';

import { useEffect, useRef, useState } from 'react';
import { Copy, Play, RotateCcw, X } from 'lucide-react';
import { createPreviewConsoleBridge, readPreviewConsoleEvent } from '@/lib/preview-sandbox';
import { prepareExample } from './examples';

function Preview({code, html, replies, confirm}: {code: string; html: string; replies: string; confirm: boolean}) {
    const frame = useRef<HTMLIFrameElement>(null);
    const [lines, setLines] = useState<{level: string; message: string}[]>([]);

    useEffect(() => {
        const output = frame.current;
        if (!output) return;
        let count = 0;
        function receive(event: MessageEvent) {
            if (count >= 100) return;
            const entry = readPreviewConsoleEvent(event, frame.current?.contentWindow ?? null);
            if (entry) {
                count++;
                setLines(previous => [...previous, entry]);
            }
        }
        window.addEventListener('message', receive);
        // Sandboxed frames cannot reliably open native dialogs. Use the learner's supplied responses.
        const inputs = JSON.stringify(replies ? replies.split(',').map(value => value.trim()) : []).replaceAll('<', '\\u003c');
        const dialogs = `(() => {
            const queue = ${inputs};
            window.alert = message => console.log("Alert:", message);
            window.confirm = message => { console.log(message, ${confirm}); return ${confirm}; };
            window.prompt = (message, fallback) => {
                const value = queue.shift() ?? fallback ?? null;
                console.log(message, value);
                return value;
            };
        })();`;
        const documentText = `<!doctype html><meta charset="utf-8">
            <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; form-action 'none'; base-uri 'none'">
            <style>body{font:16px/1.6 system-ui;color:#172033;margin:14px}button,input{padding:6px 10px;margin:4px;max-width:90%}button{cursor:pointer}</style>
            <body><script>${createPreviewConsoleBridge(window.location.origin)}${dialogs}</script>
            ${html}<script>\n${code.replace(/<\/script/gi, '<\\/script')}\n</script></body>`;
        const request = requestAnimationFrame(() => { output.srcdoc = documentText; });
        return () => {
            cancelAnimationFrame(request);
            window.removeEventListener('message', receive);
        };
    }, [code, html, replies, confirm]);

    return <div className="js-results">
        <iframe ref={frame} title="JavaScript output" sandbox="allow-scripts" referrerPolicy="no-referrer"
            hidden={!html && !/\bdocument\b/.test(code)}/>
        <div role="log" aria-label="Console output">
            {lines.length ? lines.map((line, i) => <div key={i} className={'js-' + line.level}>{line.message}</div>) : 'No console output'}
            {lines.length >= 100 && <div>Showing the first 100 messages.</div>}
        </div>
    </div>;
}

export default function Playground({source, standalone = false}: {source: string; standalone?: boolean}) {
    const initial = prepareExample(source);
    const [code, setCode] = useState(initial.code);
    const [html, setHtml] = useState(initial.html);
    const [replies, setReplies] = useState(code.includes('targetNumber') ? 'secret123, 50, 75' : 'Knobly');
    const [confirm, setConfirm] = useState(true);
    const [open, setOpen] = useState(standalone);
    const [copyLabel, setCopyLabel] = useState('Copy');
    const [run, setRun] = useState<{id: number; code: string; html: string; replies: string; confirm: boolean}>();
    const invalid = source.startsWith('// Invalid variable');
    async function copy() {
        try {
            await navigator.clipboard.writeText(open ? (html ? html + '\n<script>\n' + code + '\n</script>' : code) : source);
            setCopyLabel('Copied');
        } catch { setCopyLabel('Select and copy'); }
        setTimeout(() => setCopyLabel('Copy'), 1800);
    }
    return <div className="sc-code js-editor">
        <div className="sc-code-bar">
            <span>{initial.html ? 'HTML + JS' : 'JavaScript'}</span>
            <button onClick={copy}><Copy size={13}/>{copyLabel}</button>
            {open && <button aria-label="Reset code" onClick={() => {setCode(initial.code);setHtml(initial.html);setRun(undefined);}}><RotateCcw size={14}/></button>}
            {!standalone && <button onClick={() => {setOpen(!open);setRun(undefined);}}>
                {open ? <><X size={14}/>Close</> : <><Play size={13}/>Try it</>}
            </button>}
        </div>
        {!open ? <pre><code>{source}</code></pre> : <>
            {invalid && <p>These names are deliberately invalid. Fix them before running the example.</p>}
            {!standalone && (initial.code !== source || initial.html) && <p>Editable version with sample inputs or setup. Close to see the original.</p>}
            {(standalone || initial.html) && <label>HTML<textarea aria-label="HTML editor" spellCheck={false} rows={standalone ? 3 : 6} value={html} onChange={event => setHtml(event.target.value)}/></label>}
            <label>JavaScript<textarea aria-label="JavaScript editor" spellCheck={false} rows={standalone ? 13 : Math.min(19, Math.max(4, code.split('\n').length + 1))} value={code} onChange={event => setCode(event.target.value)}/></label>
            {code.includes('prompt(') && <label>Prompt replies, separated by commas. An empty queue uses the default or Cancel.
                <input aria-label="Prompt replies" value={replies} onChange={event => setReplies(event.target.value)}/></label>}
            {code.includes('confirm(') && <label><input type="checkbox" checked={confirm} onChange={event => setConfirm(event.target.checked)}/> Choose OK for confirm</label>}
            <div className="sc-code-bar"><span>Output</span><button className="js-run" onClick={() => setRun({id: (run?.id ?? 0)+1, code, html, replies, confirm})}><Play size={13}/>Run code</button></div>
            {run && <Preview key={run.id} {...run}/>}
        </>}
    </div>;
}
