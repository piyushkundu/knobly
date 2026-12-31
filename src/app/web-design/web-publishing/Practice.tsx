'use client';

import { useState } from 'react';
import { ArrowRight, CheckCircle2, CloudUpload, FileCode2, Globe2, Laptop, RotateCcw, Server } from 'lucide-react';

const steps = [
    { icon: Laptop, title: 'Local file', address: 'file:///school/notice.html', action: 'Upload करें',
        note: 'अभी नोटिस आपके लैपटॉप पर है। दोस्त के फ़ोन पर यही पता डालने से यह फ़ाइल नहीं खुलेगी।' },
    { icon: CloudUpload, title: 'Web hosting', address: 'public_html/notice.html', action: 'लिंक खोलें',
        note: 'फ़ाइल अब सर्वर के सार्वजनिक फ़ोल्डर में है। मान लीजिए स्कूल का डोमेन पहले से इस होस्ट से जुड़ा है।' },
    { icon: Server, title: 'HTTP request', address: 'https://school.example/notice.html', action: 'जवाब देखें',
        note: 'दोस्त का ब्राउज़र DNS से सर्वर का पता लगाकर सुरक्षित कनेक्शन पर notice.html माँगता है।' },
    { icon: Globe2, title: 'HTTP response', address: 'https://school.example/notice.html', action: 'फिर से देखें',
        note: 'सर्वर ने 200 OK के साथ HTML भेजा। अब आपके दोस्त को भी फ़ोन पर नोटिस दिख रहा है।' },
];

export function PublishingDemo() {
    const [step, setStep] = useState(0);
    const { icon: Icon, title, address, action, note } = steps[step];
    return <section aria-label="वेबसाइट पब्लिश करने का डेमो" className="min-w-0 rounded-2xl bg-white p-4 text-slate-900 shadow-xl sm:p-5">
        <div aria-live="polite" aria-atomic="true">
            <div className="flex items-center gap-2 text-base font-bold">
                <Icon size={20} className="text-teal-700"/>{title}
                <span className="ml-auto text-xs text-slate-600">Demo · {step + 1} / {steps.length}</span>
            </div>
            <div className="my-3 overflow-hidden rounded-xl border border-slate-200">
                <div className="flex items-center gap-1 bg-slate-100 p-2">
                    {['bg-rose-400','bg-amber-400','bg-teal-500'].map(color => <span key={color} className={'size-2 shrink-0 rounded-full ' + color}/>)}
                    <code className="ml-1 break-all rounded-md bg-white px-2 py-1 text-xs text-slate-700">{address}</code>
                </div>
                <div className="flex min-h-20 items-center justify-center gap-3 bg-teal-50 p-3">
                    {step === 2 ? <code className="text-sm font-bold text-teal-900">GET /notice.html</code> :
                    step === 1 ? <><FileCode2 className="text-teal-700"/><ArrowRight size={16}/><Server className="text-teal-700"/><strong className="text-sm">Uploaded</strong></> :
                    <div className="text-center leading-6">
                        <div className="text-xs font-bold tracking-widest text-teal-800">{step === 3 ? '200 OK · ONLINE' : 'SCHOOL NOTICE'}</div>
                        <strong>शनिवार को कंप्यूटर प्रदर्शनी</strong>
                    </div>}
                </div>
            </div>
            <p className="min-h-20 text-[15px] leading-6 text-slate-700">{note}</p>
        </div>
        <button type="button" className="mt-2 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-3 text-sm font-semibold text-white hover:bg-teal-800"
            onClick={() => setStep((step + 1) % steps.length)}>
            {action}{step === steps.length - 1 ? <RotateCcw size={16}/> : <ArrowRight size={16}/>}
        </button>
    </section>;
}

const questions = [
    { prompt: 'एक सर्वर पर कई स्कूलों की वेबसाइट हैं। यह कौन सी होस्टिंग है?', options: ['Reseller', 'Shared', 'Dedicated'], answer: 1,
        why: 'Shared Hosting में कई वेबसाइट एक ही सर्वर के संसाधन बाँटती हैं।' },
    { prompt: 'वेब सर्वर किस इंटरफ़ेस से बाहरी प्रोग्राम चला सकता है?', options: ['CGI', 'HTML', 'SGML'], answer: 0,
        why: 'CGI प्रोग्राम को अनुरोध की जानकारी देने और उसका आउटपुट लेने का तरीका है।' },
    { prompt: 'HTTP की हर रिक्वेस्ट अलग से समझी जा सकती है। इसे क्या कहते हैं?', options: ['Stateful', 'Indexing', 'Stateless'], answer: 2,
        why: 'Stateless में पिछली रिक्वेस्ट को याद रखना ज़रूरी नहीं है।' },
    { prompt: 'सर्च इंजन पेज की जानकारी अपनी सूची में किस चरण में रखता है?', options: ['Crawling', 'Indexing', 'Retrieval'], answer: 1,
        why: 'Crawler पेज खोजता है। Indexing में जानकारी व्यवस्थित होती है। Retrieval में परिणाम मिलते हैं।' },
    { prompt: 'साधारण HTTP का डिफ़ॉल्ट पोर्ट क्या है?', options: ['80', '443', '21'], answer: 0,
        why: 'HTTP का पोर्ट 80, HTTPS का 443 और FTP के कंट्रोल कनेक्शन का 21 है।' },
];

export function QuickQuiz() {
    const [answers, setAnswers] = useState<number[]>([]);
    const done = answers.length === questions.length;
    const [current, setCurrent] = useState(0);
    const question = questions[current];
    const selected = answers[current];
    const score = answers.filter((choice, i) => choice === questions[i].answer).length;
    return <div className="mt-4 space-y-4">
        <div aria-live="polite">
            <p className="text-sm font-bold text-teal-700 dark:text-teal-300">प्रश्न {current + 1} / {questions.length}</p>
            <p className="mt-1 text-lg font-semibold">{question.prompt}</p>
        </div>
        <div className="grid gap-2 sm:grid-cols-3">
            {question.options.map((option, i) => <button type="button" key={option} disabled={selected !== undefined}
                onClick={() => setAnswers([...answers, i])}
                className={'flex min-h-12 items-center justify-center gap-2 rounded-xl border px-2 font-semibold ' +
                    (selected === undefined ? 'border-slate-300 hover:border-teal-500 dark:border-slate-600' :
                    i === question.answer ? 'border-teal-600 bg-teal-50 text-teal-900' :
                    i === selected ? 'border-rose-500 bg-rose-50 text-rose-900' : 'border-transparent opacity-60')}>
                {selected !== undefined && i === question.answer && <CheckCircle2 size={17}/>}{option}
            </button>)}
        </div>
        <div aria-live="polite">
            {selected !== undefined && <p><strong>{selected === question.answer ? 'बिल्कुल सही!' : 'सही उत्तर ' + question.options[question.answer] + ' है।'}</strong> {question.why}
                {done && <span className="block font-bold">आपके सही उत्तर {score} / {questions.length}</span>}</p>}
        </div>
        {selected !== undefined && <button type="button" className="rounded-xl bg-teal-700 px-5 py-2 font-semibold text-white hover:bg-teal-800"
            onClick={() => { if (done) setAnswers([]); setCurrent(done ? 0 : current + 1); }}>
            {done ? 'दोबारा अभ्यास करें' : 'अगला प्रश्न'}
        </button>}
    </div>;
}
