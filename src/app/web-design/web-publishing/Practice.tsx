'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from 'lucide-react';
import { PublishingScene } from './PublishingScene';
import styles from './publishing.module.css';

const steps = [
    { label: 'File', title: 'फ़ाइल अभी सिर्फ़ आपके लैपटॉप पर है', address: 'file:///school/notice.html',
        note: 'आपने HTML में लिखा “शनिवार को कंप्यूटर प्रदर्शनी”। दोस्त के फ़ोन में यह फ़ाइल नहीं है। उसे नोटिस कैसे दिखाएँगे?' },
    { label: 'Upload', title: 'वेब सर्वर पर एक कॉपी रखें', address: 'notice.html → public_html/notice.html',
        note: 'आपने फ़ाइल को स्कूल के वेब सर्वर पर अपलोड किया। अब उसका सार्वजनिक लिंक दोस्त को भेज सकते हैं। आपका लैपटॉप बंद हो जाए, तब भी पेज खुलेगा।' },
    { label: 'DNS', title: 'डोमेन से सर्वर का पता खोजें', address: 'school.example → 192.0.2.10',
        note: 'दोस्त ने लिंक खोला। फ़ोन ने DNS से पूछा कि school.example किस IP पते पर है। जवाब में सर्वर का पता मिला।' },
    { label: 'Request', title: 'फ़ोन ने सर्वर से नोटिस माँगा', address: 'GET /notice.html',
        note: 'ब्राउज़र ने सर्वर से सुरक्षित कनेक्शन बनाया और notice.html माँगा। इसे HTTP Request कहते हैं। GET का मतलब है कि ब्राउज़र यह पेज लेना चाहता है।' },
    { label: 'Response', title: 'दोस्त के फ़ोन पर नोटिस खुल गया', address: '200 OK · https://school.example/notice.html',
        note: 'सर्वर ने 200 OK के साथ HTML भेजा। यह HTTP Response है। ब्राउज़र ने HTML पढ़ा और स्क्रीन पर दिखाया “शनिवार को कंप्यूटर प्रदर्शनी”।' },
];

export function PublishingDemo() {
    const [step, setStep] = useState(0);
    const [mode, setMode] = useState<'manual' | 'playing' | 'paused'>('manual');
    const playing = mode === 'playing';
    const last = step === steps.length - 1;
    const current = steps[step];

    useEffect(() => {
        if (!playing) return;
        const timer = window.setTimeout(() => {
            if (last) setMode('manual');
            else setStep(step + 1);
        }, last ? 4000 : 8500);
        return () => window.clearTimeout(timer);
    }, [playing, step, last]);

    function jump(index: number) {
        setMode('manual');
        setStep(index);
    }

    function toggle() {
        if (playing) return setMode('paused');
        if (mode === 'manual') setStep(last ? 0 : step + 1);
        setMode('playing');
    }

    return <section aria-label="वेब पब्लिशिंग ऐनिमेशन" className={styles.demo} data-paused={mode === 'paused'}>
        <div className={styles.stage}>
            <div className={styles.address}><span aria-hidden="true"/><code>{current.address}</code></div>
            <PublishingScene key={step} step={step}/>
        </div>
        <div className={styles.panel}>
            <div className={styles.chapters} role="group" aria-label="चरण चुनें">
                {steps.map(({ label }, i) => <button key={label} type="button" aria-current={i === step ? 'step' : undefined}
                    data-complete={i < step} onClick={() => jump(i)}>
                    <span>{i + 1}</span>{label}
                </button>)}
            </div>
            <div className={styles.explanation} aria-live="polite" aria-atomic="true">
                <h2>{current.title}</h2>
                <p>{current.note}</p>
            </div>
            <div className={styles.controls}>
                <button type="button" onClick={() => jump(step - 1)} disabled={!step} aria-label="पिछला चरण"><ChevronLeft/></button>
                <button type="button" onClick={toggle} className={styles.play}>
                    {playing ? <><Pause/>रोकें</> : last && mode === 'manual' ? <><RotateCcw/>फिर से चलाएँ</> :
                        <><Play/>{mode === 'paused' ? 'जारी रखें' : 'ऐनिमेशन चलाएँ'}</>}
                </button>
                <button type="button" onClick={() => jump(step + 1)} disabled={last} aria-label="अगला चरण"><ChevronRight/></button>
            </div>
        </div>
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
