import Link from 'next/link';
import { ArrowLeft, Braces, CheckCircle2, ChevronRight, Home, Lightbulb, PencilLine, Play, TextCursorInput } from 'lucide-react';
import { metadataFor } from '@/lib/seo';
import { BindingDemo, Program } from './Example';

export const metadata = metadataFor('/web-design/angularjs');

const program = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>First AngularJS Program</title>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/angular.js/1.8.3/angular.min.js"></script>
</head>
<body>
  <div ng-app="">
    <label>Name: <input type="text" ng-model="name"></label>
    <p ng-bind="name"></p>
    <p>My first expression: {{ 5 + 5 }}</p>
  </div>
</body>
</html>`;

const directives = [
    { name: 'ng-app', icon: Play, tone: 'bg-indigo-100 text-indigo-800', example: '<div ng-app="">',
        note: 'बताता है कि AngularJS ऐप कहाँ से शुरू होगा। यहाँ div ऐप का root element है।' },
    { name: 'ng-model', icon: TextCursorInput, tone: 'bg-rose-100 text-rose-800', example: '<input ng-model="name">',
        note: 'इनपुट और डेटा को दोनों दिशाओं में जोड़ता है। नाम लिखने पर name बदलता है और name बदलने पर इनपुट।' },
    { name: 'ng-bind', icon: PencilLine, tone: 'bg-emerald-100 text-emerald-800', example: '<p ng-bind="name"></p>',
        note: 'name की मौजूदा वैल्यू को पैराग्राफ में टेक्स्ट की तरह दिखाता है। वैल्यू बदलते ही टेक्स्ट भी बदल जाता है।' },
];

const panel = 'rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-900 sm:p-6';
const heading = 'text-xl font-bold leading-relaxed text-slate-950 dark:text-white sm:text-2xl';

export default function AngularIntro() {
    return <div className="min-h-screen bg-slate-50 text-slate-700 dark:bg-[#090f1f] dark:text-slate-200">
        <nav aria-label="Breadcrumb" className="mx-auto flex max-w-5xl items-center gap-2 px-4 py-4 text-sm font-semibold sm:px-6">
            <Link href="/" aria-label="Knobly home" className="p-2 hover:text-rose-500"><Home size={18}/></Link>
            <ChevronRight size={15} aria-hidden="true"/>
            <Link href="/web-design" className="py-2 hover:text-rose-500">Web Design</Link>
            <ChevronRight size={15} aria-hidden="true"/>
            <span aria-current="page" className="text-rose-700 dark:text-rose-300">AngularJS</span>
        </nav>
        <main lang="hi" className="mx-auto max-w-5xl space-y-8 px-4 pb-32 text-base leading-8 sm:px-6">
            <header className="grid grid-cols-1 items-center gap-6 rounded-3xl bg-linear-to-br from-[#141d40] via-[#30204c] to-[#941840] p-5 text-white sm:p-8 md:grid-cols-[1.2fr_1fr] lg:gap-10">
                <div>
                    <div className="flex items-center gap-2 text-xs font-bold tracking-widest text-rose-200">
                        <Braces size={21}/> NIELIT O LEVEL · M2-R5.1
                    </div>
                    <h1 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">AngularJS <span className="text-rose-200">Introduction</span></h1>
                    <p lang="hi" className="mt-4 text-slate-100">AngularJS एक open-source JavaScript framework है। यह HTML को ऐप के डेटा से जोड़ता है। डेटा बदलते ही स्क्रीन पर नई वैल्यू दिखने लगती है। इसे <strong>Data Binding</strong> कहते हैं।</p>
                </div>
                <BindingDemo/>
            </header>
            <section>
                <h2 className={heading}>तीन ज़रूरी Directives</h2>
                <p className="mb-4 mt-1">Directive एक निर्देश है जो AngularJS को बताता है कि किसी HTML element पर क्या करना है।</p>
                <div className="grid gap-4 md:grid-cols-3">
                    {directives.map(({ name, icon: Icon, tone, note, example }) => <div key={name} className={panel + ' flex min-w-0 flex-col gap-3'}>
                        <h3 className="flex items-center gap-3 font-mono text-lg font-bold"><span className={tone + ' rounded-xl p-2.5'}><Icon size={19}/></span>{name}</h3>
                        <p className="flex-1">{note}</p>
                        <code className="break-words rounded-lg bg-slate-100 px-3 py-2 text-[13px] leading-6 text-slate-800 dark:bg-slate-800 dark:text-slate-100">{example}</code>
                    </div>)}
                </div>
            </section>
            <section className="grid gap-5 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
                <div className="min-w-0">
                    <h2 className={heading + ' mb-4'}>पहला AngularJS प्रोग्राम</h2>
                    <Program source={program}/>
                </div>
                <div className="space-y-4 lg:pt-[55px]">
                    <div className={panel}>
                        <h3 className="text-lg font-bold">इसे कैसे चलाएँ?</h3>
                        <ol className="mt-2 list-decimal space-y-1 pl-5 marker:font-bold marker:text-rose-600 dark:marker:text-rose-300">
                            <li>कोड कॉपी करके Notepad में पेस्ट करें।</li>
                            <li>फ़ाइल को <strong>first-angularjs.html</strong> नाम से सेव करें। Save as type में <strong>All Files</strong> चुनें।</li>
                            <li>इंटरनेट चालू रखकर फ़ाइल ब्राउज़र में खोलें। ऊपर का script टैग AngularJS लोड करता है।</li>
                        </ol>
                    </div>
                    <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-100">
                        <h3 className="flex items-center gap-2 font-bold"><CheckCircle2 size={18}/> Asha लिखने पर आउटपुट</h3>
                        <samp className="mt-2 block text-sm leading-7">Asha<br/>My first expression: 10</samp>
                    </div>
                </div>
            </section>
            <section className="grid gap-4 sm:grid-cols-2">
                <div className={panel}>
                    <h2 className={heading}>Expression</h2>
                    <p className="mt-2">HTML में दोहरे घुँघराले कोष्ठकों <code>{'{{ }}'}</code> के बीच गणना या वैरिएबल लिख सकते हैं। AngularJS उसका परिणाम दिखाता है।</p>
                    <p className="mt-3 font-mono font-bold text-rose-700 dark:text-rose-300">{'{{ 5 + 5 }} → 10'}</p>
                    <p><code>{'{{ name }}'}</code> भी ऊपर वाले <code>ng-bind="name"</code> की तरह नाम दिखाता है।</p>
                </div>
                <div className={panel}>
                    <h2 className={heading}>Module</h2>
                    <p className="mt-2">Module ऐप के अलग-अलग हिस्सों को एक नाम के तहत जोड़ता है। उदाहरण के लिए, यह JavaScript कोड नया मॉड्यूल बनाता है।</p>
                    <code className="my-3 block break-words text-sm font-bold text-rose-700 dark:text-rose-300">angular.module("myApp", [])</code>
                    <p>इसे HTML से जोड़ने के लिए <code>ng-app="myApp"</code> लिखते हैं। पहले प्रोग्राम में अलग से मॉड्यूल नहीं बनाया गया है।</p>
                </div>
            </section>
            <section className={panel}>
                <h2 className={heading + ' flex items-center gap-3'}><Lightbulb className="shrink-0 text-amber-500"/>परीक्षा के लिए याद रखें</h2>
                <ul className="mt-3 list-disc space-y-2 pl-5 marker:text-rose-500">
                    <li><strong>फायदा</strong> — डेटा बदलने पर स्क्रीन अपडेट करने के लिए बार-बार JavaScript कोड नहीं लिखना पड़ता।</li>
                    <li><strong>SPA (Single Page Application)</strong> में पूरा पेज दोबारा लोड किए बिना उसका एक हिस्सा बदलता है। AngularJS ऐसे ऐप बनाने में मदद करता है।</li>
                    <li><strong>सीमा</strong> — ब्राउज़र में JavaScript बंद हो तो AngularJS काम नहीं करता। लॉगिन और अनुमति की जाँच सर्वर पर भी करनी होती है।</li>
                    <li><strong>अंतर</strong> — <code>ng-model</code> इनपुट को डेटा से जोड़ता है और <code>ng-bind</code> डेटा को टेक्स्ट के रूप में दिखाता है।</li>
                </ul>
                <p className="mt-4 border-t border-slate-200 pt-4 text-sm leading-6 dark:border-slate-700">इस पाठ में AngularJS 1.x पढ़ाया गया है। इसका आधिकारिक सपोर्ट जनवरी 2022 में समाप्त हुआ। आधुनिक Angular एक अलग framework है।</p>
            </section>
            <Link href="/web-design" className="inline-flex items-center gap-2 font-semibold text-rose-700 dark:text-rose-300"><ArrowLeft size={18}/>Web Design पर वापस जाएँ</Link>
        </main>
    </div>;
}
