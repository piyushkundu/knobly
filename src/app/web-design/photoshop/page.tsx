import Link from 'next/link';
import { ArrowLeft, ArrowUpRight, BookOpen, ChevronRight, Home, Layers, Keyboard, MousePointer2, Palette, GraduationCap } from 'lucide-react';
import { metadataFor } from '@/lib/seo';
import { WEB_TESTS } from '@/lib/web-design-tests';
import { Workshop, ShortcutList } from './Workshop';
import { Questions } from './Questions';
import { questions } from './revision';

export const metadata = metadataFor('/web-design/photoshop');

const topics = [
    ['basics', 'Basics'], ['tools', 'Tools'], ['layers', 'Layers & Panels'], ['color', 'Color Modes'],
    ['adjustments', 'Editing'], ['shortcuts', 'Shortcuts'], ['exam', 'Exam Focus'], ['mcq', 'MCQ'],
];

const formats = [
    ['PSD', 'Photoshop Document', 'लेयर, टेक्स्ट और मास्क बचाकर रखें ताकि फिर बदलाव कर सकें। अधिकतम 30,000 px प्रति दिशा और 2 GB।'],
    ['PSB', 'Large Document Format', 'बहुत बड़े पोस्टर और बड़ी फ़ाइलों के लिए। चौड़ाई और ऊँचाई में से प्रत्येक 3,00,000 px तक हो सकती है।'],
    ['JPEG', 'Joint Photographic Experts Group', 'फ़ोटो छोटी करने के लिए। Lossy compression से कुछ जानकारी खोती है। पारदर्शिता नहीं बचती।'],
    ['PNG', 'Portable Network Graphics', 'लोगो और पारदर्शी चित्र के लिए। Lossless compression से पिक्सेल का विवरण बचता है।'],
    ['GIF', 'Graphics Interchange Format', 'छोटे ऐनिमेशन के लिए। एक रंग तालिका में अधिकतम 256 रंग।'],
    ['TIFF', 'Tagged Image File Format', 'उच्च गुणवत्ता वाले स्कैन और प्रिंट के लिए। बिना compression या lossless विकल्पों में भी सहेज सकते हैं।'],
];

const toolGroups = [
    { title: 'Selection और Crop', rows: [
        ['M', 'Marquee', 'आयताकार भाग के लिए Rectangular और गोल या अंडाकार भाग के लिए Elliptical। Single Row एक पिक्सेल ऊँची पंक्ति और Single Column एक पिक्सेल चौड़ा स्तंभ चुनता है।'],
        ['L', 'Lasso', 'हाथ से सीमा खींचें। Polygonal Lasso सीधी भुजाएँ बनाता है और Magnetic Lasso वस्तु के किनारों को पकड़ने की कोशिश करता है।'],
        ['W', 'Magic Wand', 'क्लिक किए रंग से मिलते पिक्सेल चुनता है। अधिक Tolerance पर अधिक रंग शामिल हो सकते हैं। Contiguous चालू हो तो जुड़े हुए पिक्सेल चुने जाते हैं।'],
        ['W', 'Quick / Object Selection', 'Quick Selection में ब्रश घुमाकर चयन बढ़ाएँ। Object Selection चित्र में वस्तु पहचानने में मदद करता है।'],
        ['V', 'Move', 'लेयर या चुने हुए पिक्सेल की जगह बदलें। यह Marquee जैसा नया चयन नहीं बनाता।'],
        ['C', 'Crop', 'फ़ोटो का फ़्रेम तय करें। Delete Cropped Pixels बंद रखने पर सामान्य लेयर के बाहर के भाग बाद में भी मिल सकते हैं।'],
    ] },
    { title: 'Paint, Fill और Erase', rows: [
        ['B', 'Brush और Pencil', 'Brush से मुलायम या कठोर किनारे वाला रंग लगाएँ। Pencil कठोर किनारे वाली रेखा बनाता है। Color Replacement से चुना रंग बदलें।'],
        ['G', 'Gradient / Paint Bucket', 'Gradient में रंग धीरे-धीरे बदलते हैं। Paint Bucket मिलते रंगों वाले क्षेत्र में रंग या पैटर्न भरता है।'],
        ['E', 'Eraser', 'सामान्य खुली लेयर पर पिक्सेल मिटने से पारदर्शिता आती है। Background Eraser नमूने के रंग को और Magic Eraser मिलते रंगों को मिटाता है।'],
        ['I', 'Eyedropper', 'चित्र से रंग का नमूना लें। जैसे पोस्टर की हेडिंग को उसी नीले रंग में लिखना जो झील में दिख रहा है।'],
        ['O', 'Dodge / Burn / Sponge', 'Dodge किसी हिस्से को हल्का, Burn गहरा करता है। Sponge से रंग की तीव्रता बदलती है।'],
    ] },
    { title: 'Retouch और Repair', rows: [
        ['J', 'Spot Healing Brush', 'छोटे दाग पर क्लिक करें। आसपास की जानकारी लेकर टूल उसे ठीक करता है।'],
        ['J', 'Healing Brush', 'Alt दबाकर साफ़ जगह से नमूना लें। दाग पर पेंट करने से बनावट आसपास की रोशनी और रंग से मिल जाती है।'],
        ['J', 'Patch / Red Eye', 'Patch में खराब हिस्सा चुनकर साफ़ हिस्से की मदद से सुधारें। Red Eye से फ़्लैश के कारण आँख में दिखती लाल चमक हटाएँ।'],
        ['S', 'Clone Stamp', 'Alt-क्लिक से स्रोत चुनें। दूसरी जगह पेंट करने पर उसके पिक्सेल कॉपी होते हैं। Healing की तरह रंग अपने आप नहीं मिलते।'],
        ['', 'Blur / Sharpen / Smudge', 'Blur किनारे नरम करता है। Sharpen किनारों का अंतर बढ़ाता है। Smudge गीले रंग पर उँगली फेरने की तरह रंग खींचता है।'],
    ] },
    { title: 'Text, Shape और Transform', rows: [
        ['T', 'Type और Type Mask', 'Horizontal और Vertical Type से आड़ा या खड़ा टेक्स्ट लिखें। इन्हीं के Type Mask विकल्प अक्षरों के आकार का चयन बनाते हैं।'],
        ['U', 'Shape', 'Rectangle, Rounded Rectangle, Ellipse, Polygon, Line और Custom Shape से आकृतियाँ बनती हैं। नए संस्करणों में Rectangle का corner radius बदलकर भी कोने गोल करते हैं।'],
        ['P', 'Pen', 'Anchor points से सीधी और घुमावदार रेखाओं का Path बनता है। इससे वस्तु की सटीक सीमा बना सकते हैं।'],
        ['Ctrl T', 'Free Transform', 'Scale से आकार बदलें, Rotate से घुमाएँ, Skew से तिरछा करें और Flip से दर्पण जैसा उलटें। Enter से स्वीकार और Esc से रद्द करें।'],
    ] },
];

const panels = [
    ['Tools / Toolbar', 'चुनने, पेंट करने, लिखने और सुधारने के टूल।'],
    ['Options Bar', 'चुने हुए टूल के विकल्प। जैसे Magic Wand का Tolerance।'],
    ['Navigator', 'ज़ूम बदलें और पूरे चित्र में वर्तमान दृश्य की जगह देखें।'],
    ['Info', 'Pointer की स्थिति, RGB मान, चयन की चौड़ाई और ऊँचाई। Ruler के साथ कोण और दूरी भी।'],
    ['Brushes / Brush Settings', 'ब्रश का आकार, किनारे का कड़ापन, बनावट और दूरी तय करें।'],
    ['Layers', 'नई लेयर बनाएँ, क्रम बदलें, छिपाएँ, जोड़ें, लिंक या ग्रुप करें।'],
    ['History', 'हाल के बदलावों की सूची देखें और उपलब्ध पुरानी अवस्था पर जाएँ। फ़ाइल बंद करने के बाद इस सूची पर निर्भर न रहें।'],
];

const modes = [
    ['RGB', 'Red · Green · Blue', 'स्क्रीन पर प्रकाश के रंग जुड़ते हैं। 8 बिट प्रति चैनल में हर मान 0 से 255 तक है। तीनों 0 पर काला और तीनों 255 पर सफ़ेद।', ['#ef4444','#22c55e','#3b82f6']],
    ['CMYK', 'Cyan · Magenta · Yellow · Key', 'चार रंग की स्याही से छपाई के लिए। K काली स्याही की प्लेट को दर्शाता है। प्रिंट के लिए प्रिंटर का सही प्रोफ़ाइल चुनें।', ['#00bddf','#e12497','#facc15','#111827']],
    ['Bitmap', '1 bit per pixel', 'हर पिक्सेल या तो काला है या सफ़ेद। बीच में ग्रे नहीं है। जैसे एक रंग की मुहर।', ['#000','#fff']],
    ['Grayscale', '8 bit · 256 levels', 'काले से सफ़ेद तक ग्रे के 256 स्तर। गिनती 0 से शुरू होती है और 255 पर खत्म होती है।', ['#000','#424957','#858c98','#c1c5cc','#fff']],
] as const;

const edits = [
    ['Brightness और Contrast', 'रोशनी कम हो तो Brightness बढ़ाएँ। चित्र फीका और सपाट दिखे तो हल्के व गहरे भागों का अंतर Contrast से बदलें।'],
    ['Levels, Curves और Auto', 'Levels में काला, मध्य टोन और सफ़ेद बिंदु बदलें। Curves से अलग-अलग टोन का बारीक नियंत्रण मिलता है। Auto Tone (पहले Auto Levels), Auto Contrast और Auto Color स्वतः सुधार के विकल्प हैं।'],
    ['Hue और Saturation', 'Hue से रंग बदलता है, जैसे नीले से हरा। Saturation उसका चटखपन बदलता है। Desaturate करने पर रंग हटता है पर दस्तावेज़ का Color Mode ज़रूरी नहीं बदलता।'],
    ['Toning और Color Balance', 'सर्द दृश्य को नीली या गर्म दृश्य को नारंगी रंगत दें। Shadows गहरे, Midtones बीच के और Highlights सबसे चमकीले हिस्से हैं।'],
    ['Filters', 'Gaussian Blur से बैकग्राउंड नरम करें। Unsharp Mask से किनारे उभारें। Add Noise से दाने जैसा प्रभाव मिलता है। Smart Object पर समर्थित Smart Filter बाद में बदल सकते हैं।'],
];

const references = [
    ['NIELIT · M2-R5.1 Unit 7', 'https://nva.nielit.gov.in/prospectus/IT42.pdf#page=3'],
    ['July 2022 · Set 1', 'https://www.nielit.gov.in/sites/default/files/headquarter/education/question/JUL2022/M2-R5-Set1.pdf#page=8'],
    ['July 2022 · Set 2', 'https://www.nielit.gov.in/sites/default/files/headquarter/education/question/JUL2022/M2-R5-Set2.pdf#page=7'],
    ['Adobe · Shortcuts', 'https://helpx.adobe.com/content/dam/help/en/photoshop/using/default-keyboard-shortcuts/photoshop-keyboard-shortcuts.pdf'],
    ['Adobe · Color Modes', 'https://helpx.adobe.com/photoshop/desktop/adjust-color/choose-colors/color-modes-in-photoshop.html'],
    ['Adobe · File Formats', 'https://helpx.adobe.com/photoshop/desktop/save-and-export/export-files-to-different-formats/image-file-formats-supported-in-photoshop.html'],
    ['Adobe · Photoshop History', 'https://blog.adobe.com/en/publish/2015/02/25/adobe-explains-it-all-photoshop'],
];

const panel = 'scroll-mt-5 rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-900 sm:p-7';
const heading = 'mb-3 flex items-center gap-3 text-xl font-bold leading-snug text-slate-950 dark:text-white sm:text-2xl [&>svg]:shrink-0 [&>svg]:text-sky-600 dark:[&>svg]:text-sky-300';
const accent = 'font-bold text-blue-800 dark:text-sky-300';
const inset = 'rounded-2xl bg-slate-50 p-4 dark:bg-slate-800';

function Notes({ items }: { items: string[][] }) {
    return <dl className="divide-y divide-slate-200 dark:divide-slate-700">{items.map(([name, text]) =>
        <div key={name} className="grid gap-1 py-3 sm:grid-cols-[1fr_2.5fr] sm:gap-4">
            <dt className={accent}>{name}</dt><dd>{text}</dd>
        </div>)}</dl>;
}

export default function Photoshop() {
    return <div className="min-h-screen bg-slate-50 text-slate-700 dark:bg-[#090f1f] dark:text-slate-200">
        <nav aria-label="Breadcrumb" className="mx-auto flex max-w-5xl items-center gap-2 px-4 py-4 text-sm font-semibold sm:px-6">
            <Link href="/" aria-label="Knobly home" className="p-2"><Home size={18}/></Link><ChevronRight size={14}/>
            <Link href="/web-design" className="py-2 hover:underline">Web Design</Link><ChevronRight size={14}/>
            <span aria-current="page" className={accent}>Photoshop</span>
        </nav>
        <main lang="hi" className="mx-auto max-w-5xl space-y-6 px-4 pb-32 text-base leading-8 sm:px-6">
            <header className="rounded-3xl bg-linear-to-br from-[#07162f] via-[#102e60] to-[#17607f] p-4 text-white sm:p-8">
                <div className="flex items-center gap-3">
                    <span aria-hidden className="grid size-14 shrink-0 place-items-center rounded-2xl border border-sky-400/50 bg-[#061f42] text-3xl font-bold text-sky-300">Ps</span>
                    <div><p className="text-xs font-bold tracking-wider text-sky-200">O LEVEL · M2-R5.1 · UNIT 07</p>
                    <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Photoshop</h1></div>
                </div>
                <p className="mt-3 leading-7 text-blue-50">Photo Editor की मदद से हम चित्र का रंग, रोशनी और आकार बदल सकते हैं। नीचे स्लाइडर चलाकर देखिए कि एक ही चित्र में कितना फ़र्क आ सकता है।</p>
                <Workshop/>
            </header>
            <nav aria-label="पाठ के विषय" className="flex flex-wrap gap-2">
                {topics.map(([id, label]) => <a key={id} href={'#' + id} className="rounded-full border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold hover:border-sky-500 dark:border-slate-700 dark:bg-slate-900">{label}</a>)}
            </nav>

            <section id="basics" className={panel}>
                <h2 className={heading}><BookOpen/> Photoshop क्या है?</h2>
                <p>Adobe Photoshop मुख्य रूप से एक <strong>Raster Image Editor</strong> है। फ़ोटो को बहुत ज़ूम करें तो छोटे रंगीन बिंदु दिखेंगे। इन्हें Pixel कहते हैं। Photoshop से हम पिक्सेल सुधार सकते हैं, बैकग्राउंड बदल सकते हैं और टेक्स्ट जोड़कर पोस्टर बना सकते हैं।</p>
                <p className="my-4 rounded-xl bg-sky-50 p-4 text-sky-950 dark:bg-sky-950 dark:text-sky-100"><strong>इतिहास</strong> · Thomas Knoll और John Knoll ने 1988 में Photoshop विकसित किया। Adobe ने 19 फ़रवरी 1990 को Macintosh के लिए Photoshop 1.0 जारी किया। आज इसका डेस्कटॉप संस्करण Windows और macOS पर मिलता है।</p>
                <h3 className="mb-3 text-lg font-bold">कौन सी फ़ाइल कहाँ इस्तेमाल करें?</h3>
                <div className="grid gap-3 sm:grid-cols-2">{formats.map(([name, full, text]) => <article key={name} className={inset}>
                    <h4 className={accent}>{name}</h4><p lang="en" className="mb-2 text-sm font-semibold">{full}</p><p>{text}</p>
                </article>)}</div>
                <p className="mt-4"><strong>उदाहरण</strong> · पोस्टर की मूल फ़ाइल <code>poster.psd</code> रखें। वेबसाइट के लिए फ़ोटो JPEG में और बिना बैकग्राउंड का लोगो PNG में निकालें।</p>
            </section>

            <section id="tools" className={panel}>
                <h2 className={heading}><MousePointer2/> किस काम में कौन सा Tool?</h2>
                <p>एक ही कुंजी कई टूल में दिख सकती है। Toolbar में आइकन को दबाकर रखें और उसके समूह में से सही टूल चुनें।</p>
                {toolGroups.map(({title, rows}) => <div key={title} className="mt-5">
                    <h3 className="rounded-xl bg-indigo-50 px-4 py-2 text-lg font-bold text-indigo-950 dark:bg-indigo-950 dark:text-indigo-100">{title}</h3>
                    <dl className="divide-y divide-slate-200 dark:divide-slate-700">{rows.map(([key, name, text]) =>
                        <div key={name} className="grid gap-1 py-4 sm:grid-cols-[1fr_2fr] sm:gap-4">
                            <dt className={accent}>{key && <kbd className="mr-2 inline-block rounded-lg bg-slate-100 px-2 py-1 text-sm text-slate-800">{key}</kbd>}{name}</dt>
                            <dd>{text}</dd>
                        </div>)}</dl>
                </div>)}
            </section>

            <section id="layers" className={panel}>
                <h2 className={heading}><Layers/> Layers और Panels</h2>
                <p>पारदर्शी शीटों की कल्पना करें। नीचे पहाड़ की फ़ोटो रखें और ऊपर की शीट पर नाम लिखें। अब नाम की शीट हटाने पर भी फ़ोटो बची रहेगी। इसी तरह हर Layer का काम अलग रखा जा सकता है।</p>
                <div className="my-4 grid gap-3 sm:grid-cols-2">
                    <div className={inset}><h3 className={accent}>Opacity और Layer Mask</h3>Opacity पूरी लेयर की दृश्यता बदलती है। Mask में काला रंग हिस्सा छिपाता है, सफ़ेद दिखाता है और ग्रे आंशिक रूप से दिखाता है।</div>
                    <div className={inset}><h3 className={accent}>Group, Merge और Flatten</h3>Group में लेयर अलग रहती हैं। Merge चुनी हुई लेयर को मिलाता है। Flatten में दिखाई दे रही लेयर एक बैकग्राउंड में मिलती हैं और छिपी लेयर हट सकती हैं।</div>
                </div>
                <p>पुराने नोट्स में Panel को <strong>Palette</strong> भी कहा जाता है। ज़रूरी पैनल <strong>Window</strong> मेन्यू से खोल सकते हैं।</p>
                <Notes items={panels}/>
            </section>

            <section id="color" className={panel}>
                <h2 className={heading}><Palette/> Color Modes</h2>
                <div className="grid gap-3 sm:grid-cols-2">{modes.map(([name, full, text, colors]) => <article key={name} className={inset}>
                    <div className="mb-2 flex items-center justify-between"><h3 className={accent}>{name}</h3>
                        <div className="flex -space-x-1" aria-hidden>{colors.map(color => <span key={color} style={{backgroundColor:color}} className="size-6 rounded-full border border-slate-300"/>)}</div>
                    </div><p className="mb-2 text-sm font-semibold">{full}</p>{text}
                </article>)}</div>
                <p className="mt-4"><strong>याद रखें</strong> · 8-bit में 2⁸ = 256 मान होते हैं। RGB में प्रति चैनल 8 बिट हों तो तीन चैनलों से कुल 24 बिट और 1,67,77,216 संभावित रंग मिलते हैं।</p>
            </section>

            <section id="adjustments" className={panel}>
                <h2 className={heading}>रंग, रोशनी और फ़िल्टर</h2>
                <Notes items={edits}/>
                <h3 className="mt-4 text-lg font-bold">चार काम खुद करके देखें</h3>
                <p>पहले Ctrl + J से लेयर की कॉपी बनाकर उस पर काम करें।</p>
                <ol className="mt-2 list-decimal space-y-2 pl-6">
                    <li><strong>बैकग्राउंड बदलें।</strong> Object Selection से व्यक्ति चुनें। Layer Mask लगाएँ और नई फ़ोटो नीचे की लेयर में रखें।</li>
                    <li><strong>अनचाही चीज़ हटाएँ।</strong> छोटे धब्बे पर Spot Healing चलाएँ। बड़े भाग के लिए Patch में चयन बनाकर साफ़ जगह की ओर खींचें।</li>
                    <li><strong>कपड़े का रंग बदलें।</strong> केवल शर्ट चुनें। Hue/Saturation Adjustment Layer बनाकर Hue बदलें। मास्क की वजह से बाकी चित्र वैसा रहेगा।</li>
                    <li><strong>झुर्रियाँ हल्की करें।</strong> Healing Brush से पास की त्वचा का नमूना लेकर हल्के स्ट्रोक लगाएँ। कॉपी की Opacity घटाकर मूल बनावट वापस लाएँ।</li>
                </ol>
                <div className={'mt-4 ' + inset}>
                    <h3 className={accent}>Image Size, Canvas Size और Resolution</h3>
                    <p>Image Size में Resample चालू हो तो पिक्सेल की संख्या बदल सकती है। Canvas Size चित्र को खींचे बिना उसके चारों ओर जगह जोड़ता या घटाता है। Zoom केवल देखने का आकार बदलता है।</p>
                    <p className="mt-2">PPI का अर्थ Pixels Per Inch है। 6 × 4 इंच के लिए 300 PPI पर 6 × 300 और 4 × 300 यानी <strong>1800 × 1200 px</strong> चाहिए। DPI प्रिंटर के Dots Per Inch को कहते हैं।</p>
                </div>
            </section>

            <section id="shortcuts" className={panel}>
                <h2 className={heading}><Keyboard/> Photoshop Shortcuts · Windows</h2>
                <p>डेस्कटॉप की डिफ़ॉल्ट कुंजियाँ दी गई हैं। एक साथ दिख रही कुंजियाँ साथ दबाएँ। एक समूह में टूल बदलने के लिए डिफ़ॉल्ट सेटिंग पर Shift के साथ उसकी कुंजी दबाएँ। जैसे Shift + L।</p>
                <p className="mt-2">अपने संस्करण में <strong>Edit → Keyboard Shortcuts</strong> से जाँचें। नए संस्करणों में Ctrl + Z से कई बार Undo कर सकते हैं। पुराने Legacy Undo में पीछे जाने के लिए Ctrl + Alt + Z मिलता है।</p>
                <ShortcutList/>
            </section>

            <section id="exam" className={panel}>
                <h2 className={heading}><GraduationCap/> परीक्षा से पहले क्या दोहराएँ?</h2>
                <p>NIELIT के M2-R5.1 में Unit 7 का नाम <strong>Photo Editor</strong> है। Selection, Paint, Transform, Text, Layers, Brightness, Contrast, रंग, टोन और Filters को उदाहरण के साथ समझें।</p>
                <div className="my-4 grid gap-3 sm:grid-cols-2">
                    <div className={inset}><h3 className={accent}>जुलाई 2022 · Set 1</h3>Selection Tool की पहचान, नई लेयर की जगह और Color Balance की तीन टोन दोहराएँ।</div>
                    <div className={inset}><h3 className={accent}>जुलाई 2022 · Set 2</h3>History Panel, Photoshop की फ़ाइल एक्सटेंशन और चित्र पर नाम लिखने वाला टूल याद रखें।</div>
                </div>
                <p>पहले इन जोड़ियों का अंतर बोलकर देखें। Move और Marquee, Crop और Resize, Ctrl + I और Ctrl + Shift + I, PSD और PSB, Bitmap और Grayscale।</p>
                <details className="mt-4"><summary className="cursor-pointer font-semibold">सिलेबस, पुराने पेपर और Adobe के संदर्भ</summary>
                    <ul>{references.map(([name, href]) => <li key={href}><a className={'inline-flex items-center gap-1 py-1 hover:underline ' + accent} href={href} target="_blank" rel="noopener noreferrer">{name}<ArrowUpRight size={15}/></a></li>)}</ul>
                </details>
            </section>

            <section id="mcq" className={panel}>
                <h2 className={heading}>{questions.length} महत्वपूर्ण MCQ</h2>
                <p>ये सिलेबस और पुराने पेपर के विषयों पर बने अभ्यास प्रश्न हैं। विकल्प चुनें और उत्तर का कारण पढ़ें।</p>
                <Questions/>
            </section>
            <div className="grid gap-3 sm:grid-cols-2">
                {WEB_TESTS.filter(test => test.key === 'photo').map(test =>
                    <Link key={test.id} prefetch={false} href={'/test/' + test.id} className="flex items-center justify-between rounded-2xl bg-blue-900 px-5 py-4 text-white hover:bg-blue-800">
                        <span><strong>Photoshop · Practice Set {test.form + 1}</strong><span className="block text-sm text-blue-100">{test.question_count} प्रश्न · {test.duration_minutes} मिनट</span></span><ArrowUpRight size={18}/>
                    </Link>)}
            </div>
            <Link href="/web-design" className={'inline-flex items-center gap-2 hover:underline ' + accent}><ArrowLeft size={17}/> Web Design के सभी पाठ</Link>
        </main>
    </div>;
}
