'use client';

import { useState } from 'react';
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react';
import { questions } from './revision';

export function Questions() {
    const [index, setIndex] = useState(0);
    const [answers, setAnswers] = useState<Record<number, string>>({});
    const [finished, setFinished] = useState(false);
    const count = Object.keys(answers).length;
    const score = questions.filter((q, i) => q[2] === answers[i]).length;
    const [prompt, options, correct, reason] = questions[index];
    const answer = answers[index];

    if (finished) return <div aria-live="polite" className="mt-4 space-y-4">
        <h3 className="text-xl font-bold">आपका स्कोर {score} / {questions.length}</h3>
        {score === questions.length ? <p>शानदार! सभी उत्तर सही हैं।</p> :
            <div><p className="mb-2 font-semibold">इन सवालों को फिर से पढ़ें</p>
                {questions.map(([q, , key, why], i) => key !== answers[i] && <details className="border-t border-slate-200 py-3 dark:border-slate-700" key={q}>
                    <summary className="cursor-pointer font-medium">{i + 1}. {q}</summary>
                    <p>आपने चुना {answers[i]}। सही उत्तर <strong>{key}</strong> है। {why}</p>
                </details>)}
            </div>}
        <button type="button" className="flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-3 font-semibold text-white" onClick={() => {
            setFinished(false); setAnswers({}); setIndex(0);
        }}><RotateCcw size={16}/> दोबारा अभ्यास करें</button>
    </div>;

    return <div className="mt-5 space-y-4">
        <div className="flex flex-wrap justify-between gap-2 text-sm font-bold text-blue-800 dark:text-sky-300">
            <span>प्रश्न {index + 1} / {questions.length}</span><span>हल किए {count} · सही {score}</span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700"><div className="h-full bg-blue-600" style={{ width: (count * 100 / questions.length) + '%' }}/></div>
        <h3 className="text-lg font-semibold" aria-live="polite">{prompt}</h3>
        <div className="grid gap-3 sm:grid-cols-2">
            {options.map((option, i) => <button key={option} type="button" disabled={!!answer}
                className={'flex items-center gap-3 rounded-xl border p-3 text-left text-base leading-6 ' +
                    (!answer ? 'border-slate-300 hover:border-blue-500 dark:border-slate-600' :
                    option === correct ? 'border-emerald-500 bg-emerald-50 text-emerald-950' :
                    option === answer ? 'border-rose-500 bg-rose-50 text-rose-950' : 'border-slate-300 dark:border-slate-600')}
                onClick={() => setAnswers({ ...answers, [index]: option })}>
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-slate-100 font-bold text-slate-800">{'ABCD'[i]}</span>{option}
            </button>)}
        </div>
        <div aria-live="polite">{answer && <p className="rounded-xl bg-blue-50 p-4 text-blue-950 dark:bg-blue-950 dark:text-blue-100">
            <strong>{answer === correct ? 'बिल्कुल सही!' : 'आपने ' + answer + ' चुना। सही उत्तर ' + correct + ' है।'}</strong> {reason}
        </p>}</div>
        <div className="flex flex-wrap justify-between gap-2">
            <button type="button" onClick={() => setIndex(index - 1)} disabled={!index} className="flex items-center gap-1 rounded-xl border px-3 py-2 disabled:opacity-40"><ArrowLeft size={17}/> पिछला</button>
            <button type="button" onClick={() => index === questions.length - 1 ? setFinished(true) : setIndex(index + 1)} disabled={!answer}
                className="flex items-center gap-2 rounded-xl bg-blue-700 px-4 py-2 font-semibold text-white disabled:opacity-45">
                {index === questions.length - 1 ? 'परिणाम देखें' : 'अगला प्रश्न'} <ArrowRight size={17}/>
            </button>
        </div>
    </div>;
}
