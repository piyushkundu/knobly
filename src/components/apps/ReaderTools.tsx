'use client';
import { useAuth } from '@/context/AuthContext';
import { useStudent, updateStudent } from './StudentSync';
import {useEffect, useRef, useState} from 'react';
import {BookOpen, Bookmark, Highlighter, X} from 'lucide-react';
import {KNOBLY_PAGES} from '@/lib/knobly-pages';
import {getStudyLesson} from '@/lib/knobly-study';
import FocusKit from './FocusKit';

const hindi:Record<string,string>={
    lists:'List में कई मान एक क्रम में रहते हैं। पहली वस्तु का index 0 है। append से अंत में नया मान जोड़ें।',
    fundamentals:'Python में variable किसी मान को नाम देता है। print() से परिणाम देखें और type() से उसका प्रकार जाँचें।',
    tuples:'Tuple क्रम में मान रखता है। बनने के बाद उसके किसी स्थान का मान बदला नहीं जा सकता।',
    dictionary:'Dictionary में हर key का एक मान होता है। जैसे student["name"] से विद्यार्थी का नाम मिलेगा।',
    'control-statements':'if शर्त जाँचता है। for एक क्रम पर चलता है और while तब तक दोहराता है जब तक शर्त सही है।',
    'file-processing':'फ़ाइल पढ़ने के लिए r और अंत में लिखने के लिए a मोड चुनें। with से काम के बाद फ़ाइल बंद हो जाती है।',
    functions:'def से फ़ंक्शन बनाएँ। इनपुट को पैरामीटर में लें और return से परिणाम वापस दें।',
    'library-functions':'किसी मॉड्यूल का फ़ंक्शन इस्तेमाल करने से पहले उसे import करें। जैसे math.sqrt(25) का परिणाम 5 है।',
    'scope-module':'फ़ंक्शन के अंदर बने नाम आम तौर पर उसी के अंदर उपलब्ध होते हैं। मॉड्यूल से कोड दोबारा इस्तेमाल कर सकते हैं।',
    numpy:'NumPy array पर एक ही क्रिया कई मानों पर साथ हो सकती है। shape से हर आयाम की लंबाई देखें।',
    html:'HTML में टैग सामग्री की संरचना तय करते हैं। शीर्षक के लिए h1 और अनुच्छेद के लिए p का इस्तेमाल करें।',
    css:'CSS में selector तत्व चुनता है। हर declaration में property और उसका मान होता है, जैसे color: blue।',
    javascript:'JavaScript से वेब पेज पर क्रियाएँ जोड़ते हैं। उदाहरण को चलाकर एक मान बदलें और परिणाम की तुलना करें।',
    iot:'IoT में सेंसर डेटा लेते हैं। नियंत्रक उस डेटा के आधार पर निर्णय लेकर उपकरण को निर्देश देता है।',
    ccc:'कंप्यूटर इनपुट लेता है, प्रोसेस करता है और आउटपुट देता है। कीबोर्ड इनपुट और मॉनिटर आउटपुट का उदाहरण है।',
    olevel:'फ़ाइल, फ़ोल्डर और ऑपरेटिंग सिस्टम के काम समझें। फ़ाइल को कॉपी करने और स्थान बदलने का अंतर आज़माएँ।'
};
function read<T>(key:string,fallback:T):T {
    try{return JSON.parse(localStorage.getItem(key)||'null')??fallback;} catch{return fallback;}
}
function save(key:string,value:unknown){
    try{localStorage.setItem(key,JSON.stringify(value)); return true;}catch{return false;}
}
function article(path:string){
    const id=path.split('/').pop()!;
    return (path.includes('/learn/')?document.getElementById('chapter-'+id)||document.getElementById(id):null)
        ||document.querySelector<HTMLElement>('main:not(.kd-main)')||document.querySelector<HTMLElement>('article');
}
function findText(element:HTMLElement,quote:string){
    const walker=document.createTreeWalker(element,NodeFilter.SHOW_TEXT);
    const nodes:Text[]=[];
    let full='',node;
    while((node=walker.nextNode())){nodes.push(node as Text);full+=node.textContent;}
    const index=full.indexOf(quote);
    if(index<0)return;
    const range=new Range();
    let n=0;
    for(const t of nodes){
        if(n<=index && n+t.length>index)range.setStart(t,index-n);
        if(n+t.length>=index+quote.length){range.setEnd(t,index+quote.length-n);return range;}
        n+=t.length;
    }
}
type RecordData={top:number;marked:boolean;quotes:string[];title:string};
const empty:RecordData={top:0,marked:false,quotes:[],title:''};
export default function ReaderTools({path}:{path:string}){
    const [current,setCurrent]=useState(path);
    const [focus,quiet]=useState(false);
    const [font,size]=useState(0);
    const [hi,hindiMode]=useState(false);
    const [notes,takeNotes]=useState(false);
    const [note,write]=useState('');
    const { user, loading } = useAuth();
    const student = useStudent(user?.uid);
    const [status,message]=useState('');
    useEffect(()=>{setCurrent(path);},[path]);
    useEffect(()=>{
        function check(){if(location.pathname.startsWith('/web-design/')&&location.pathname.includes('/learn/'))setCurrent(location.pathname);}
        window.addEventListener('scroll',check,{passive:true});
        const timer=window.setInterval(check,650);
        size(read('kd-font',0));hindiMode(read('kd-hindi',false));
        try{write(localStorage.getItem('knobly-notes')||'');}catch{}
        return ()=>{window.removeEventListener('scroll',check);clearInterval(timer);};
    },[]);
    useEffect(()=>{
        const root=document.documentElement;
        root.toggleAttribute('data-quiet',focus);
        if(font)root.style.setProperty('--kd-text',font+'px');
        return ()=>{root.removeAttribute('data-quiet');root.style.removeProperty('--kd-text');};
    },[focus,font]);
    return <>
        {focus&&<div className="kd-desk"><FocusKit notes={()=>takeNotes(!notes)}/>
            <button onClick={()=>{quiet(false);takeNotes(false);}}>Exit focus</button>
            {notes&&<><textarea aria-label="Quick notes" placeholder="Quick notes" disabled={loading} maxLength={user ? 30000 : undefined} value={user ? student.notes || '' : note} onChange={e=>{
                if (user) { message(updateStudent(user.uid,{notes:e.target.value}) ? '' : 'Notes not saved'); return; }
                write(e.target.value);try{localStorage.setItem('knobly-notes',e.target.value);message('');}catch{message('Notes not saved');}
            }}/>{status}</>}
        </div>}
        <Chapter key={current} path={current} focus={focus} quiet={quiet} font={font} size={v=>{size(v);save('kd-font',v);}}
            hi={hi} hindiMode={v=>{hindiMode(v);save('kd-hindi',v);}}/>
    </>;
}
type Props={path:string;focus:boolean;quiet:(v:boolean)=>void;font:number;size:(v:number)=>void;hi:boolean;hindiMode:(v:boolean)=>void};
function Chapter({path,focus,quiet,font,size,hi,hindiMode}:Props){
    const key='kd-reading:'+path;
    const [record,set]=useState(()=>read(key,empty));
    const [savedTop]=useState(record.top);
    const [percent,progress]=useState(0);
    const [minutes,time]=useState(1);
    const [status,report]=useState('');
    const [quote,select]=useState('');
    const [summary,describe]=useState({en:'',hi:''});
    const [links,chapters]=useState<string[]>([]);
    const dialog=useRef<HTMLDialogElement>(null);
    const base=path.split('/learn/')[0];
    const web=base!==path;
    const subject=path.split('/')[1];
    const id=path.split('/').pop()!;
    const compiler=web?base+'/compiler?lesson='+encodeURIComponent(id):subject==='python'?'/python-lab':subject==='html'?'/html/compiler':'';
    function patch(changes:Partial<RecordData>){
        const next={...read(key,empty),...changes};set(next);
        if(!save(key,next))report('Unable to save on this device.');
    }
    useEffect(()=>{
        const el=article(path);
        if(!el)return;
        el.dataset.reading='';
        const title=el.querySelector('h1:not(.sr-only),h2')?.textContent?.trim()||document.title.split('|')[0];
        const text=el.innerText;
        time(Math.max(1,Math.ceil(text.split(/\s+/).length/200)));
        const info=getStudyLesson(path)||getStudyLesson(base)||getStudyLesson('/'+subject);
        const intro=el.querySelector('p:not([lang=hi])')?.textContent?.trim().slice(0,380);
        describe({en:(!web&&info?.summary)||intro||info?.summary||title,
            hi:el.querySelector('[lang=hi]')?.textContent?.trim().slice(0,420)||hindi[id]||hindi[subject]||hindi[base.split('/').pop()!]||hindi.css});
        const previous=read<{title:string;path:string}[]>('kd-chapters',[]);
        save('kd-chapters',[{path,title},...(Array.isArray(previous)?previous.filter(x=>x?.path!==path):[])].slice(0,8));
        patch({title});
        chapters(web?Array.from(document.querySelectorAll<HTMLElement>('.sc-reading-stream > article,article.js-lesson')).map(a=>base+'/learn/'+(a.classList.contains('js-lesson')?a.id:a.id.replace(/^chapter-/,''))):
            Object.keys(KNOBLY_PAGES).filter(p=>p.startsWith('/'+subject+'/')&&!/notes|tasks|tests/.test(p)));
        let timer=0;
        function scroll(){
            const rect=el!.getBoundingClientRect();
            const offset=Math.max(0,Math.round(-rect.top+80));
            progress(Math.min(100,Math.round(100*offset/Math.max(1,rect.height-innerHeight+80))));
            clearTimeout(timer);
            if(offset>0 && offset<rect.height)timer=window.setTimeout(()=>save(key,{...read(key,empty),top:offset}),250);
        }
        function selection(){
            const s=window.getSelection();
            if(s?.anchorNode&&el!.contains(s.anchorNode)&&el!.contains(s.focusNode))select(s.toString().trim().slice(0,700));
        }
        document.addEventListener('selectionchange',selection);
        window.addEventListener('scroll',scroll,{passive:true});
        window.addEventListener('resize',scroll);
        scroll();clearTimeout(timer);
        return ()=>{delete el.dataset.reading;clearTimeout(timer);document.removeEventListener('selectionchange',selection);
            window.removeEventListener('scroll',scroll);window.removeEventListener('resize',scroll);};
    },[path]);
    useEffect(()=>{
        const el=article(path);
        if(!el||!('highlights' in CSS)||typeof Highlight==='undefined')return;
        const ranges=record.quotes.flatMap(text=>findText(el,text)||[]);
        CSS.highlights.set('knobly',new Highlight(...ranges));
        return ()=>{CSS.highlights.delete('knobly');};
    },[record.quotes,path]);
    function offline(){
        const el=article(path);
        if(!el)return;
        const ok=save('kd-offline',{...read('kd-offline',{}),[path]:{title:record.title,text:el.innerText}});
        if(!ok){report('Storage full or unavailable.');return;}
        report('Text saved. Checking offline access…');
        navigator.serviceWorker?.getRegistration().then(reg=>report(reg?.active?'Saved to offline notebook':'Saved locally. Open the notebook online first.')).catch(()=>report('Text saved locally only.'));
        if(!navigator.serviceWorker)report('Text saved locally. Offline access unavailable.');
    }
    const i=links.indexOf(path);
    const quiz=web?base+'/quiz':subject==='ccc'?'/ccc/tests':undefined;
    const question=(getStudyLesson(path)||getStudyLesson('/'+subject))?.questions[0];
    const [answer,choose]=useState<number>();
    return <>
        <div className="kd-progress" style={{width:percent+'%'}}/>
        <button className="kd-read" aria-label="Reading tools" onMouseDown={e=>e.preventDefault()} onClick={()=>dialog.current?.showModal()}>
            <BookOpen size={16}/> {percent}% · {minutes} min {record.marked&&<Bookmark size={14} fill="currentColor"/>}
        </button>
        <dialog ref={dialog} className="kd-reader" aria-label="Reading tools" onClick={e=>{if(e.target===dialog.current)dialog.current.close();}}>
            <div>
                <header><b>Reading tools</b><button aria-label="Close reading tools" onClick={()=>dialog.current?.close()}><X size={18}/></button></header>
                <h2>{record.title}</h2>
                <div className="kd-actions">
                    <button aria-pressed={record.marked} onClick={()=>patch({marked:!record.marked})}><Bookmark size={15}/>{record.marked?'Bookmarked':'Bookmark'}</button>
                    <button onClick={()=>{quiet(!focus);dialog.current?.close();}}>{focus?'Exit focus':'Focus mode'}</button>
                    {savedTop>100&&<button onClick={()=>{dialog.current?.close();window.scrollBy(0,(article(path)?.getBoundingClientRect().top||0)+savedTop-80);}}>Resume reading</button>}
                </div>
                <div className="kd-actions">
                    <button aria-label="Smaller text" disabled={font===14} onClick={()=>size(Math.max(14,(font||16)-2))}>A−</button>
                    <button onClick={()=>size(0)}>{font?font+' px':'Default'}</button>
                    <button aria-label="Larger text" disabled={font===26} onClick={()=>size(Math.min(26,(font||16)+2))}>A+</button>
                    <button aria-pressed={!hi} onClick={()=>hindiMode(false)}>English</button>
                    <button aria-pressed={hi} onClick={()=>hindiMode(true)}>हिन्दी</button>
                </div>
                <p lang={hi?'hi':'en'}>{hi?'संक्षेप में · '+summary.hi:'In brief · '+summary.en}</p>
                <div className="kd-actions">
                    <button disabled={!quote||record.quotes.includes(quote)} onClick={()=>patch({quotes:[...record.quotes,quote]})}><Highlighter size={15}/>Highlight</button>
                    <button onClick={offline}>Save offline</button><a href="/study-offline.html">Notebook ↗</a>
                </div>
                <small role="status">{status||'Select lesson text before opening tools to highlight it.'}</small>
                {record.quotes.map(text=><div className="kd-quote" key={text}>
                    <button onClick={()=>{const el=article(path);if(el){const range=findText(el,text);if(range){dialog.current?.close();window.scrollBy(0,range.getBoundingClientRect().top-innerHeight/3);}}}}>{text}</button>
                    <button aria-label="Remove highlight" onClick={()=>patch({quotes:record.quotes.filter(x=>x!==text)})}>×</button></div>)}
                {!quiz&&question&&<details><summary>Quick quiz · {question.topic}</summary>
                    <p>{question.prompt}</p>
                    <div className="kd-actions">{question.options.map((x,k)=><button key={k} aria-pressed={answer===k} onClick={()=>{choose(k);window.dispatchEvent(new Event(k===question.answer?'knobly-right':'knobly-revise'));}}>{x}</button>)}</div>
                    {answer!==undefined&&<p>{answer===question.answer?'Correct! ':'Try again. '}{question.explanation}</p>}
                </details>}
                <div className="kd-actions">
                    {i>0&&<a href={links[i-1]}>← Previous</a>}
                    {compiler&&<a href={compiler}>Run code ↗</a>}
                    {quiz&&<a href={quiz}>Course quiz</a>}
                    {i>=0&&links[i+1]&&<a href={links[i+1]}>Next →</a>}
                </div>
            </div>
        </dialog>
    </>;
}
