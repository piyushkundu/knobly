import Link from 'next/link';
import { ArrowLeft, ArrowUpRight, BookOpen, ChevronRight, Globe2, Home, Layers, Search, Server, Users, Wrench, type LucideIcon } from 'lucide-react';
import { metadataFor } from '@/lib/seo';
import { WEB_TESTS } from '@/lib/web-design-tests';
import { PublishingDemo, QuickQuiz } from './Practice';

export const metadata = metadataFor('/web-design/web-publishing');

const sections = [
    ['publish', 'Publishing'], ['hosting', 'Hosting'], ['markup', 'HTML & CGI'],
    ['protocols', 'Protocols'], ['http', 'HTTP'], ['search', 'Search'], ['practice', 'Quiz'],
];

const plan = [
    ['Domain name & registration', 'स्कूल से मिलता-जुलता छोटा नाम चुनें, जिसकी स्पेलिंग याद रहे। अपनी पसंद का डोमेन उपलब्ध हो तो उसे रजिस्ट्रार से दर्ज कराएँ। बेवजह हाइफ़न लगाने से नाम याद रखना मुश्किल हो सकता है।'],
    ['Server platform', 'फ़ाइलों के लिए जगह, अच्छी गति और ज़रूरी सॉफ़्टवेयर वाला होस्ट चुनें। सर्वर पर Linux या Windows चल सकता है। Apache और IIS वेब सर्वर सॉफ़्टवेयर के उदाहरण हैं।'],
    ['Design & development', 'HTML में नोटिस लिखें और CSS से सजाएँ। फ़ोन पर जाँचें। होस्ट के फ़ाइल मैनेजर या SFTP से पेज और चित्र अपलोड करें। डोमेन को होस्ट से जोड़कर लिंक खोलें।'],
    ['Promotion', 'नोटिस का सही शीर्षक लिखें और स्कूल के होम पेज पर उसका लिंक लगाएँ। अब विद्यार्थी उसे आसानी से खोज पाएँगे।'],
    ['Maintenance', 'प्रदर्शनी की तारीख बदले तो नोटिस अपडेट करें। पुराने लिंक जाँचें और फ़ाइलों की बैकअप कॉपी रखें।'],
];

const hosting: [LucideIcon, string, string, string][] = [
    [Globe2, 'Free Hosting', 'बिना शुल्क वेबसाइट रखने की सुविधा। जगह या सुविधाएँ सीमित हो सकती हैं और विज्ञापन दिख सकते हैं।', 'कक्षा का छोटा प्रोजेक्ट'],
    [Users, 'Shared Hosting', 'एक सर्वर की मेमोरी और प्रोसेसर जैसी सुविधाएँ कई वेबसाइट मिलकर इस्तेमाल करती हैं।', 'कम ट्रैफ़िक वाली स्कूल साइट'],
    [Layers, 'Reseller Hosting', 'आप होस्टिंग कंपनी से संसाधन लेते हैं और उनके छोटे प्लान बनाकर अपने ग्राहकों को बेचते हैं।', 'कई स्कूलों को होस्टिंग बेचने वाली एजेंसी'],
    [Wrench, 'Managed Hosting', 'होस्टिंग कंपनी तय प्लान के अनुसार अपडेट, निगरानी और बैकअप जैसे काम सँभालती है।', 'ऐसा स्कूल जिसके पास सर्वर टीम नहीं है'],
];

const concepts = [
    ['SGML', 'Standard Generalized Markup Language', 'इलेक्ट्रॉनिक दस्तावेज़ की बनावट बताने वाली मार्कअप भाषाओं के नियम तय करने का मानक। इसे 1986 में ISO 8879 के रूप में मान्यता मिली।'],
    ['HTML', 'HyperText Markup Language', 'वेब पेज पर शीर्षक, पैराग्राफ और लिंक की बनावट तय करती है। जैसे नोटिस का शीर्षक लिखने के लिए <h1> टैग।'],
    ['CGI', 'Common Gateway Interface', 'वेब सर्वर और बाहरी प्रोग्राम के बीच जानकारी देने और परिणाम लेने का तरीका। प्रोग्राम Perl, Shell, C या C++ में भी लिखा जा सकता है।'],
];

const protocols = [
    ['Stateless', 'हर अनुरोध अपने आप में समझा जा सकता है। HTTP में पिछले अनुरोध की जानकारी रखना ज़रूरी नहीं है।'],
    ['Stateful', 'अगले काम के लिए पिछले काम की जानकारी रखी जाती है। FTP में सर्वर याद रखता है कि आपने कौन सा फ़ोल्डर चुना था।'],
    ['Connectionless', 'पहले कनेक्शन बनाए बिना डेटा भेजा जा सकता है। जैसे UDP में अलग-अलग संदेश भेजना।'],
    ['Connection-oriented', 'डेटा भेजने से पहले कनेक्शन बनता है। जैसे TCP में। FTP फ़ाइल भेजने के लिए TCP का इस्तेमाल करता है।'],
];

const search = [
    ['Crawling', 'Crawler या Spider स्कूल के होम पेज से लिंक पाकर नोटिस का पेज खोलता है।'],
    ['Indexing', 'सर्च इंजन पेज पढ़ता है और उसकी जानकारी अपने इंडेक्स में रख सकता है।'],
    ['Retrieval', '“स्कूल कंप्यूटर प्रदर्शनी” खोजने पर इंडेक्स से मिलते-जुलते परिणाम क्रम में दिखते हैं।'],
];

const panel = 'scroll-mt-6 rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-900 sm:p-7';
const title = 'text-xl font-bold leading-relaxed text-slate-950 dark:text-white sm:text-2xl';
const accent = 'text-teal-800 dark:text-teal-300';
const practice = WEB_TESTS.filter(test => test.key === 'publish');

export default function WebPublishing() {
    return <div className="min-h-screen bg-slate-50 text-slate-700 dark:bg-[#090f1f] dark:text-slate-200">
        <nav aria-label="Breadcrumb" className="mx-auto flex max-w-5xl items-center gap-2 px-4 py-4 text-sm font-semibold sm:px-6">
            <Link href="/" aria-label="Knobly home" className="p-2"><Home size={18}/></Link>
            <ChevronRight size={14}/>
            <Link href="/web-design" className="py-2 hover:underline">Web Design</Link>
            <ChevronRight size={14}/>
            <span aria-current="page" className={accent}>Web Publishing</span>
        </nav>
        <main lang="hi" className="mx-auto max-w-5xl space-y-6 px-4 pb-32 text-base leading-8 sm:px-6">
            <header className="grid grid-cols-1 items-center gap-6 rounded-3xl bg-linear-to-br from-[#0b1837] via-[#10385a] to-[#087969] p-5 text-white sm:p-8 md:grid-cols-[1.2fr_1fr] lg:gap-10">
                <div>
                    <div className="flex items-center gap-2 text-xs font-bold tracking-widest text-teal-200"><Globe2 size={20}/> O LEVEL · M2-R5.1 · CHAPTER 08</div>
                    <h1 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">Web <span className="text-teal-200">Publishing</span></h1>
                    <p className="mt-4 text-lg font-semibold">आपके लैपटॉप का नोटिस दोस्त के फ़ोन पर कैसे खुलेगा?</p>
                    <p className="mt-2 text-slate-100">वेब पेज को सर्वर पर रखकर इंटरनेट के ज़रिए लोगों तक पहुँचाने की प्रक्रिया को <strong>Web Publishing</strong> कहते हैं।</p>
                    <p className="mt-4 text-sm leading-6 text-teal-100">डेमो में “Upload करें” से शुरू करें। यह सिर्फ़ अभ्यास है, कोई फ़ाइल बाहर नहीं भेजी जाती।</p>
                </div>
                <PublishingDemo/>
            </header>

            <nav aria-label="पाठ के विषय" className="flex flex-wrap gap-2">
                {sections.map(([id, label]) => <a key={id} href={'#' + id} className="rounded-full border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold hover:border-teal-500 hover:text-teal-700 dark:border-slate-700 dark:bg-slate-900 dark:hover:text-teal-300">{label}</a>)}
            </nav>

            <section id="publish" className={panel}>
                <h2 className={title}>वेबसाइट पब्लिश करने के पाँच चरण</h2>
                <p className="mt-2">शुरुआत के लिए एक <strong>कोड एडिटर</strong>, <strong>इंटरनेट कनेक्शन</strong> और वेबसाइट रखने के लिए <strong>वेब सर्वर</strong> चाहिए।</p>
                <ol className="mt-5 space-y-5">
                    {plan.map(([name, text], i) => <li key={name} className="flex items-start gap-3 sm:gap-4">
                        <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-xl bg-teal-100 text-sm font-bold text-teal-900">0{i + 1}</span>
                        <div><h3 className={'font-bold ' + accent}>{name}</h3><p>{text}</p></div>
                    </li>)}
                </ol>
            </section>

            <section id="hosting" className="scroll-mt-6">
                <h2 className={title}>Domain और Web Hosting में क्या अंतर है?</h2>
                <p className="mt-2">स्कूल का पता उसका <strong>डोमेन</strong> समझिए और नोटिस रखने की जगह उसकी <strong>होस्टिंग</strong>। होस्टिंग सेवा वेबसाइट की फ़ाइलें रखती है और वेब सर्वर उन्हें ब्राउज़र तक पहुँचाता है।</p>
                <div className="my-5 flex flex-wrap justify-center gap-1 rounded-2xl bg-slate-950 px-2 py-4 font-mono text-[min(4vw,1rem)] text-white sm:p-6 sm:text-xl">
                    {[['https://', 'Protocol', 'text-sky-300'], ['school.example', 'Domain', 'text-teal-300'], ['/notice.html', 'Path', 'text-amber-300']].map(([value, label, color]) =>
                        <div key={label} className={'flex flex-col text-center ' + color}><strong>{value}</strong><span className="mt-1 font-sans text-xs font-medium">{label}</span></div>)}
                </div>
                <h3 className="mb-3 flex items-center gap-2 text-lg font-bold"><Server className={accent} size={20}/>होस्टिंग के चार प्रकार</h3>
                <div className="grid gap-4 sm:grid-cols-2">
                    {hosting.map(([Icon, name, text, example]) => <article key={name} className={panel}>
                        <h4 className={'flex items-center gap-3 text-lg font-bold ' + accent}><Icon size={21}/>{name}</h4>
                        <p className="my-2">{text}</p>
                        <p className="border-t border-slate-200 pt-3 text-sm leading-6 dark:border-slate-700"><strong>उदाहरण</strong> · {example}</p>
                    </article>)}
                </div>
            </section>

            <section id="markup" className={panel}>
                <h2 className={title}>SGML, HTML और CGI के काम</h2>
                <dl className="divide-y divide-slate-200 dark:divide-slate-700">
                    {concepts.map(([term, full, text]) => <div key={term} className="py-4">
                        <dt className="font-semibold"><strong className={accent}>{term}</strong> · {full}</dt>
                        <dd>{text}</dd>
                    </div>)}
                </dl>
                <div className="rounded-2xl bg-indigo-50 p-4 text-indigo-950 dark:bg-indigo-950 dark:text-indigo-100">
                    <h3 className="font-bold">जब विद्यार्थी फ़ॉर्म भरता है</h3>
                    <p>मान लीजिए प्रदर्शनी के लिए नाम दर्ज करना है। HTML फ़ॉर्म दिखाता है। फ़ॉर्म भेजने पर सर्वर CGI के ज़रिए प्रोग्राम चलाता है। प्रोग्राम नाम डेटाबेस में रखकर जवाब बनाता है। सर्वर उसे ब्राउज़र को लौटाता है और विद्यार्थी को “नाम दर्ज हो गया” दिखता है।</p>
                </div>
            </section>

            <section id="protocols" className={panel}>
                <h2 className={title}>Document Interchange और Protocols</h2>
                <p className="mt-2">दो कंप्यूटर आपस में दस्तावेज़ बाँटते हैं। दोनों को उसका फ़ॉर्मैट और उसे भेजने का तरीका समझ आना चाहिए। नेटवर्क पर जानकारी भेजने और पाने के नियमों को <strong>प्रोटोकॉल</strong> कहते हैं।</p>
                {['क्या पिछली बात याद रहती है?', 'क्या पहले कनेक्शन बनता है?'].map((question, index) => <div key={question} className="mt-5">
                    <h3 className="mb-2 font-bold">{question}</h3>
                    <div className="grid gap-3 sm:grid-cols-2">
                        {protocols.slice(index * 2, index * 2 + 2).map(([name, text]) => <div key={name} className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800">
                            <h4 className={'font-bold ' + accent}>{name}</h4><p>{text}</p>
                        </div>)}
                    </div>
                </div>)}
                <p className="mt-4 border-l-4 border-amber-400 pl-4"><strong>याद रखें</strong> · HTTP stateless है। फिर भी एक ही कनेक्शन पर कई अनुरोध भेजे जा सकते हैं। हर जवाब के बाद कनेक्शन टूटना ज़रूरी नहीं है।</p>
            </section>

            <section id="http" className={panel}>
                <h2 className={title}>HTTP से पेज कैसे खुलता है?</h2>
                <p className="mt-2"><strong>HTTP (Hypertext Transfer Protocol)</strong> के ज़रिए ब्राउज़र और सर्वर HTML, चित्र और दूसरी फ़ाइलों के लिए अनुरोध और जवाब भेजते हैं। DNS डोमेन से सर्वर का IP पता खोजने में मदद करता है।</p>
                <div className="my-4 grid gap-3 sm:grid-cols-2">
                    <div className="rounded-2xl bg-sky-50 p-4 text-sky-950 dark:bg-sky-950 dark:text-sky-100">
                        <h3 className="font-bold">Request · ब्राउज़र से सर्वर</h3>
                        <code className="font-bold">GET /notice.html</code>
                        <p>ब्राउज़र यानी क्लाइंट नोटिस माँगता है। सर्वर अनुरोध पढ़कर फ़ाइल खोजता है या प्रोग्राम चलाता है।</p>
                    </div>
                    <div className="rounded-2xl bg-teal-50 p-4 text-teal-950 dark:bg-teal-950 dark:text-teal-100">
                        <h3 className="font-bold">Response · सर्वर से ब्राउज़र</h3>
                        <code className="font-bold">200 OK</code>
                        <p>फ़ाइल मिलने पर सर्वर उसे भेजता है। ब्राउज़र HTML पढ़कर नोटिस दिखाता है। पेज न मिले तो 404 Not Found आ सकता है।</p>
                    </div>
                </div>
                <p>पोर्ट नंबर बताता है कि किस सेवा से बात करनी है। FTP (File Transfer Protocol) फ़ाइलों के आदान-प्रदान के लिए है। HTTPS में HTTP संदेश TLS से सुरक्षित रहते हैं।</p>
                <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
                    {[['HTTP', '80'], ['HTTPS', '443'], ['FTP control', '21']].map(([name, port]) => <div key={name} className="rounded-xl bg-slate-100 px-1 py-3 dark:bg-slate-800">
                        <dt className="text-xs font-semibold">{name}</dt><dd className={'text-xl font-bold ' + accent}>{port}</dd>
                    </div>)}
                </dl>
                <p className="mt-1 text-center text-sm">डिफ़ॉल्ट पोर्ट नंबर</p>
            </section>

            <section id="search" className={panel}>
                <h2 className={title}>सर्च में नोटिस कैसे मिलेगा?</h2>
                <p className="mt-2">विद्यार्थी जब किसी <strong>Search Engine</strong> में कुछ शब्द यानी keywords लिखता है तो उसे संबंधित पेज मिलते हैं। वेबसाइट पब्लिश होते ही उसका सर्च में आना तय नहीं है।</p>
                <ol className="my-5 grid gap-3 md:grid-cols-3">
                    {search.map(([name, text], i) => <li key={name} className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800">
                        <h3 className={'font-bold ' + accent}>{i + 1}. {name}</h3>{text}
                    </li>)}
                </ol>
                <h3 className="flex items-center gap-2 font-bold"><Search size={18}/>Meta Search Engine</h3>
                <p>यह एक ही सवाल कई सर्च इंजनों को भेजकर उनके परिणाम एक जगह दिखाता है। जैसे आप एक ही किताब को कई पुस्तकालयों की सूचियों में एक साथ खोजें।</p>
            </section>

            <section id="practice" className={panel}>
                <h2 className={title}>अपनी समझ जाँचें</h2>
                <QuickQuiz/>
            </section>
            <section>
                <h2 className={title}>Web Publishing &amp; Browsing · Chapter Tests</h2>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    {practice.map(test => <Link key={test.id} prefetch={false} href={'/test/' + test.id} className="flex items-center gap-4 rounded-2xl bg-slate-900 p-5 text-white hover:bg-teal-800 dark:bg-slate-800 dark:hover:bg-teal-800">
                        <BookOpen className="text-teal-300"/><span><strong>Practice Set {test.form + 1}</strong>
                        <span className="block text-sm text-slate-200">{test.question_count} प्रश्न · {test.duration_minutes} मिनट</span></span>
                        <ArrowUpRight className="ml-auto" size={20}/>
                    </Link>)}
                </div>
            </section>
            <Link href="/web-design" className={'inline-flex items-center gap-2 font-semibold hover:underline ' + accent}><ArrowLeft size={17}/> Web Design के सभी पाठ</Link>
        </main>
    </div>;
}
