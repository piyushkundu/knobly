'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowDownLeft, ArrowRight, ArrowUp, BookOpen, Check, Clipboard, Compass, FileText, FolderSearch, Maximize2, MessageCircle, Minus, Plus, X } from 'lucide-react';
import { AI_LIMITS, buildAIChatHistory } from '@/lib/ai-limits';
import { getKnoblyContext, isKnoblyPage } from '@/lib/knobly-pages';
import type { KnoblyResource } from '@/lib/knobly-resources';
import { interpretStudyRequest } from '@/lib/knobly-study';
import KnoblyMascot from './KnoblyMascot';
import { KnoblyStudy, type StudySelection } from './KnoblyStudy';
import { SafeAIContent } from './SafeAIContent';
import styles from './KnoblyAI.module.css';

type Message = {
    role: 'user' | 'assistant';
    content: string;
    resources?: KnoblyResource[];
    explanation?: string;
    related?: string[];
    failed?: boolean;
};

function parseReply(reply: string, resources: KnoblyResource[] = []) {
    const intentText = reply.match(/\[INTENT\]([\s\S]*?)\[\/INTENT\]/)?.[1];
    const options = reply.match(/\[NAV_OPTIONS\]([\s\S]*?)\[\/NAV_OPTIONS\]/)?.[1] ?? '';
    let explanation: string | undefined;
    let path: string | undefined;
    if (intentText) {
        try {
            const intent = JSON.parse(intentText);
            if (intent?.intent === 'navigate' && isKnoblyPage(intent.path)) path = intent.path;
            if (intent?.intent === 'explain' && typeof intent.slug === 'string' && /^[a-z0-9-]{1,120}$/.test(intent.slug)) {
                explanation = '/ai/topic/' + intent.slug + '?lang=' + (intent.lang === 'hi' ? 'hi' : 'en');
            }
        } catch { /* A text answer remains usable if its action is malformed. */ }
    }
    const verified = options.trim().split('\n').flatMap(line => {
        const [destination, title] = line.split('|').map(part => part.trim());
        return isKnoblyPage(destination) && title ? [{ path: destination, title, detail: '', status: 'Available' as const }] : [];
    });
    const related = reply.match(/\[RELATED\]([\s\S]*?)\[\/RELATED\]/)?.[1].split('|').map(part => part.trim()).filter(Boolean).slice(0, 3);
    const content = reply.replace(/\[(INTENT|NAV_OPTIONS|RELATED)\][\s\S]*?\[\/\1\]/g, '').trim();
    return { content, resources: [...resources, ...verified].slice(0, 6), explanation, related, path };
}

function Portrait({ size }: { size: 'small' | 'large' | 'message' }) {
    return <span className={styles.portrait} data-size={size} aria-hidden="true" />;
}

export default function KnoblyAI() {
    const router = useRouter();
    const pathname = usePathname();
    const hidden = Boolean(pathname?.startsWith('/test/') || pathname?.startsWith('/review/') ||
        pathname?.includes('/compiler') || pathname?.startsWith('/html/tasks') ||
        pathname?.startsWith('/web-design/css/tasks/') || pathname?.startsWith('/web-design/w3css/tasks/') ||
        pathname === '/python-lab' || pathname === '/c-lab' || pathname === '/typing' ||
        pathname === '/test-preview' || pathname === '/exam-screens-preview' || pathname === '/review-preview' || pathname === '/practice' ||
        pathname === '/admin' || pathname?.startsWith('/admin/') || pathname === '/superadmin' || pathname?.startsWith('/superadmin/'));

    const context = getKnoblyContext(pathname);
    const [open, setOpen] = useState(false);
    const [minimized, setMinimized] = useState(false);
    const [wide, setWide] = useState(false);
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [isDark, setIsDark] = useState(false);
    const [copied, setCopied] = useState<number | null>(null);
    const [study, setStudy] = useState<StudySelection>();
    const panelRef = useRef<HTMLElement>(null);
    const launcherRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLTextAreaElement>(null);
    const logRef = useRef<HTMLDivElement>(null);
    const requestRef = useRef<AbortController | null>(null);

    const openChat = useCallback(() => {
        setMinimized(false);
        setOpen(true);
    }, []);

    useEffect(() => {
        if (hidden) return;
        const check = () => setIsDark(document.documentElement.classList.contains('dark'));
        check();
        const observer = new MutationObserver(check);
        observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
        return () => observer.disconnect();
    }, [hidden]);

    useEffect(() => {
        if (hidden) return;
        const toggle = () => {
            setMinimized(false);
            setOpen(previous => !previous);
        };
        window.addEventListener('toggle-knobly-ai', toggle);
        return () => window.removeEventListener('toggle-knobly-ai', toggle);
    }, [hidden]);

    useEffect(() => {
        if (hidden || !open) return;
        const outside = (event: MouseEvent) => {
            const target = event.target as HTMLElement;
            if (target.closest?.('[data-knobly-toggle]')) return;
            if (panelRef.current && !panelRef.current.contains(target) && !launcherRef.current?.contains(target)) setOpen(false);
        };
        const escape = (event: KeyboardEvent) => {
            if (event.key === 'Escape') setOpen(false);
        };
        document.addEventListener('mousedown', outside);
        document.addEventListener('keydown', escape);
        return () => {
            document.removeEventListener('mousedown', outside);
            document.removeEventListener('keydown', escape);
        };
    }, [hidden, open]);

    useEffect(() => {
        if (hidden || !open || minimized) return;
        const timer = setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 110);
        return () => clearTimeout(timer);
    }, [hidden, open, minimized]);

    useEffect(() => {
        if (hidden || !open || minimized || study || !logRef.current) return;
        logRef.current.scrollTop = logRef.current.scrollHeight;
    }, [hidden, open, minimized, loading, messages, study]);

    const navigate = useCallback((path: string) => {
        if (!isKnoblyPage(path) && !/^\/ai\/topic\/[a-z0-9-]{1,120}\?lang=(?:en|hi)$/.test(path)) return;
        if (path !== pathname) router.push(path);
    }, [pathname, router]);

    async function send(prompt = input) {
        const question = prompt.trim();
        if (!question || question.length > AI_LIMITS.chatMessage) return;
        const requestedStudy = interpretStudyRequest(question);
        if (requestedStudy) {
            setInput('');
            setStudy(requestedStudy);
            return;
        }
        if (requestRef.current) return;
        const controller = new AbortController();
        requestRef.current = controller;
        const userMessage: Message = { role: 'user', content: question };
        setInput('');
        setCopied(null);
        setMessages(previous => [...previous, userMessage]);
        setLoading(true);
        try {
            const history = buildAIChatHistory([...messages, userMessage].filter(message => !message.failed));
            const response = await fetch('/api/ai/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ messages: history.map(({ role, content }) => ({ role, content })), page: pathname }),
                signal: controller.signal,
            });
            const data = await response.json();
            if (controller.signal.aborted) return;
            if (!response.ok || typeof data.reply !== 'string') {
                setMessages(previous => [...previous, { role: 'assistant', content: 'Knobly couldn’t answer right now. Please try again.', failed: true }]);
                return;
            }
            const result = parseReply(data.reply, Array.isArray(data.resources) ? data.resources : undefined);
            setMessages(previous => [...previous, {
                role: 'assistant',
                content: result.content,
                resources: result.resources,
                explanation: result.explanation,
                related: result.related,
            }]);
            const destination = isKnoblyPage(data.openPath) ? data.openPath : result.path;
            if (destination) navigate(destination);
        } catch {
            if (!controller.signal.aborted) {
                setMessages(previous => [...previous, { role: 'assistant', content: 'The connection was interrupted. Please try again.', failed: true }]);
            }
        } finally {
            if (requestRef.current === controller) {
                requestRef.current = null;
                setLoading(false);
            }
        }
    }

    function newChat() {
        requestRef.current?.abort();
        requestRef.current = null;
        setLoading(false);
        setMessages([]);
        setInput('');
        setCopied(null);
        setStudy(undefined);
        inputRef.current?.focus();
    }

    async function copy(text: string, index: number) {
        try {
            await navigator.clipboard.writeText(text);
            setCopied(index);
        } catch {
            setCopied(null);
        }
    }

    if (hidden) return null;
    const shortcuts = [
        { label: 'Explain this lesson', text: 'Explain this page in simple words', icon: MessageCircle, visible: Boolean(context && pathname !== '/') },
        { label: 'Find notes', text: context?.notes && pathname !== '/' ? 'Find notes for this page' : 'Find notes', icon: FolderSearch, visible: true },
        { label: 'Practice questions', text: context?.practice && pathname !== '/' ? 'Find practice questions for this page' : 'Find practice questions', icon: BookOpen, visible: true },
        { label: 'What’s coming soon?', text: 'What is coming soon?', icon: Compass, visible: !context || pathname === '/' },
    ];

    return (
        <>
            <div ref={launcherRef}><KnoblyMascot page={pathname ?? '/'} open={open} onOpen={openChat} /></div>
            {open && (
                <aside ref={panelRef} className={styles.panel} data-wide={wide} data-minimized={minimized} data-theme={isDark ? 'dark' : 'light'} aria-label="Knobly chat">
                    <header className={styles.header}>
                        <Portrait size="small" />
                        <div className={styles.brand}><strong>Knobly</strong><span>Study assistant</span></div>
                        <div className={styles.controls}>
                            <button type="button" onClick={newChat} disabled={!messages.length && !study} aria-label="New chat" title="New chat"><Plus size={17} /></button>
                            <button type="button" onClick={() => { setMinimized(false); setWide(!wide); }} aria-label={wide ? 'Compact chat' : 'Expand chat'} title={wide ? 'Compact chat' : 'Expand chat'}>
                                {wide ? <ArrowDownLeft size={16} /> : <Maximize2 size={16} />}
                            </button>
                            <button type="button" onClick={() => setMinimized(!minimized)} aria-label={minimized ? 'Restore chat' : 'Minimize chat'} title={minimized ? 'Restore chat' : 'Minimize chat'}>
                                {minimized ? <Maximize2 size={15} /> : <Minus size={17} />}
                            </button>
                            <button type="button" onClick={() => setOpen(false)} aria-label="Close chat" title="Close chat"><X size={19} /></button>
                        </div>
                    </header>
                    {!minimized && (
                        <>
                            {context && pathname !== '/' && <div className={styles.context}><BookOpen size={15} /><span>Current page</span><strong>{context.title}</strong></div>}
                            <nav className={styles.studyTabs} aria-label="Study tools">
                                {([
                                    ['lesson', 'Study this page'], ['mistakes', 'My mistakes'], ['prep', 'Exam prep'], ['quiz', 'Quick quiz'],
                                ] as const).map(([mode, label]) => (
                                    <button type="button" key={mode} aria-pressed={study?.mode === mode}
                                        onClick={() => setStudy(study?.mode === mode ? undefined : { mode })}>{label}</button>
                                ))}
                            </nav>
                            {study ? <div className={styles.scroll}>
                                <KnoblyStudy key={study.mode} selection={study} page={pathname} onBack={() => setStudy(undefined)} onNavigate={navigate} />
                            </div> : <>
                            <div className={styles.scroll} ref={logRef} role="log" aria-label="Conversation" aria-relevant="additions">
                                {!messages.length && (
                                    <>
                                        <div className={styles.welcome}>
                                            <div><h2>What are we learning today?</h2><p>Understand a topic, find notes, or start practicing.</p></div>
                                            <Portrait size="large" />
                                        </div>
                                        <div className={styles.shortcuts}>
                                            {shortcuts.filter(item => item.visible).map(({ label, text, icon: Icon }) => (
                                                <button type="button" key={label} onClick={() => void send(text)}>
                                                    <span className={styles.shortcutIcon}><Icon size={16} /></span><span>{label}</span><ArrowRight size={15} />
                                                </button>
                                            ))}
                                        </div>
                                    </>
                                )}
                                {messages.map((message, index) => (
                                    <article key={index} className={styles.message} data-role={message.role}>
                                        {message.role === 'assistant' && <div className={styles.byline}><Portrait size="message" /><strong>Knobly</strong></div>}
                                        <div className={styles.bubble}>
                                            {message.role === 'user' ? <p>{message.content}</p> : message.content && <SafeAIContent content={message.content} isDark={isDark} />}
                                            {message.resources?.length ? (
                                                <div className={styles.resources}>
                                                    {message.resources.map(({ title, detail, status, path }) => (
                                                        <div className={styles.resource} key={title + (path ?? '')}>
                                                            <div><strong>{title}</strong><span className={styles.status} data-soon={status === 'Coming soon'}>{status}</span></div>
                                                            {detail && <p>{detail}</p>}
                                                            {isKnoblyPage(path) && status === 'Available' && <button type="button" onClick={() => navigate(path)}>Open <ArrowRight size={14} /></button>}
                                                        </div>
                                                    ))}
                                                </div>
                                            ) : null}
                                            {message.explanation && <button className={styles.action} type="button" onClick={() => navigate(message.explanation!)}><FileText size={14} /> View full explanation</button>}
                                            {message.related?.length ? <div className={styles.related}>{message.related.map(topic => <button type="button" key={topic} disabled={loading} onClick={() => void send(topic)}>{topic}</button>)}</div> : null}
                                        </div>
                                        {message.role === 'assistant' && message.content && !message.failed && (
                                            <button type="button" className={styles.copy} onClick={() => void copy(message.content, index)}>
                                                {copied === index ? <Check size={13} /> : <Clipboard size={13} />}{copied === index ? 'Copied' : 'Copy reply'}
                                            </button>
                                        )}
                                    </article>
                                ))}
                                {loading && <div className={styles.pending} role="status"><Portrait size="message" /> Knobly is looking into it<span>…</span></div>}
                            </div>
                            <form className={styles.composer} onSubmit={event => { event.preventDefault(); void send(); }}>
                                <div className={styles.inputWrap}>
                                    <textarea
                                        ref={inputRef}
                                        value={input}
                                        rows={2}
                                        aria-label="Ask Knobly"
                                        placeholder="Ask about a lesson, notes, or a test"
                                        maxLength={AI_LIMITS.chatMessage}
                                        onChange={event => setInput(event.target.value)}
                                        onKeyDown={event => {
                                            if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                                                event.preventDefault();
                                                void send();
                                            }
                                        }}
                                    />
                                    <button type="submit" disabled={loading || !input.trim()} aria-label="Send message"><ArrowUp size={20} /></button>
                                </div>
                                <p>Check important answers against your course material.</p>
                            </form>
                            </>}
                        </>
                    )}
                </aside>
            )}
        </>
    );
}
