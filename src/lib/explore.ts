export type Lesson = { id:string; title:string; minutes?:number; author?:string; topic?:string; language?:'hi'|'en'; keywords?:string; prompt?:string; hindi?:string };
export type Course = {
    id:string; name:string; label:string; cover?:string; notes:string; practice:string; items:Lesson[];
    quiz?:[string,string,string,string,number]; hindi?:string;
};
export type ExploreLaunch = {lesson:Lesson; course?:Course} | {challenge:true};

export async function latestCourses(signal:AbortSignal):Promise<Course[]> {
    const response=await fetch('/api/explore',{signal});
    const data=await response.json();
    return data.source==='youtube' && data.courses?.length ? data.courses : courses;
}

export const channelUrl='https://www.youtube.com/@knobly1/playlists';

// Public channel snapshot, in playlist order. Minutes are rounded for display.
function lessons(rows:string): Lesson[] {
    return rows.trim().split('\n').map(line=>{
        const [id,minutes,...words]=line.trim().split(' ');
        return {id, minutes:Number(minutes), title:words.join(' ')};
    });
}
export const courses:Course[]=[
    {id:'PL6a7BJHbosd7tIFLhvwZOlv1RvMqZueW9',cover:'/knobly/courses/python.webp',label:'Python',name:'Python for Beginners',notes:'/python/handwritten-notes',practice:'/python-lab',
    quiz:['Which type stores an ordered collection you can edit?','Tuple','List','Integer',1],
    hindi:'हर उदाहरण में पहले आउटपुट का अनुमान लगाएँ। फिर Python Lab में कोड चलाएँ और एक मान बदलकर दोबारा देखें।',
    items:lessons(`sUlahBo2Xik 39 Python fundamentals, tokens and input
OrRv_CSmakM 25 Decision making with if, else and nested if
vHKhQhW0koU 31 For and while loops
XIeiGNKMPt4 19 For loops and sequence types
_yYBKI0FW_I 34 Master Python lists
0vnEreix6bo 21 Python tuples
LD91noy6N7g 32 Dictionaries and key-value pairs
byPozp-Y2jo 54 Useful Python libraries
yxQD5vxJ8F0 24 User-defined functions
DccqnP9GAIg 29 File handling • read, write and append
AfKBg7lNqGo 16 Scope, modules and global variables
4KFRgYM3ul4 42 Getting started with NumPy`)},
    {id:'PL6a7BJHbosd4qJa97EFMDMx5fWk4GrbF5',cover:'/knobly/courses/writer.webp',label:'Writer',name:'Complete LibreOffice Writer',notes:'/it-tools',practice:'/mcq',
    quiz:['Which menu lets you add a hyperlink in Writer?','Insert','File','View',0],
    hindi:'Writer में एक छोटा दस्तावेज़ बनाएँ। वीडियो में दिखाए गए मेनू का इस्तेमाल करके टेक्स्ट और चित्र की सेटिंग बदलें।',
    items:lessons(`9JaW8zC_p2c 15 Introduction and File menu
twq544UU25U 13 Edit menu and Track Changes
7JZJw8UYl28 12 View menu
ROawZHMhoP0 16 Insert menu • Part 1
9h-LVFlQ_PM 12 Insert menu • Hyperlinks and bookmarks
-XL6BWSTo6c 10 Insert menu • Table of contents and index
ra3wOLKgAwc 11 Format menu and text effects
M5Ue6PS9lOk 15 Paragraphs and lists
B0ypPYhQWmc 10 Images, shapes and text wrapping`)},
    {id:'PL6a7BJHbosd42oYnZgh7GOX1EFi1G7Ki-',cover:'/knobly/courses/javascript.webp',label:'JavaScript',name:'JavaScript Basics Made Easy',notes:'/web-design/javascript/notes',practice:'/web-design/javascript/tasks',
    quiz:['Which operator checks both value and type?','==','=','===',2],
    hindi:'JavaScript में पहले इनपुट और अपेक्षित आउटपुट लिखें। फिर छोटे उदाहरण से ऑपरेटर, शर्त या लूप की जाँच करें।',
    items:lessons(`DuzmJBHi8Z8 17 JavaScript basics and variables
4tnBBHzeMag 15 Operators and data types
Dryh0uiu-zY 11 Comments, popups and if-else
stEE6BR_wSw 19 Complex conditions and loops
FaOItK7vVY8 15 For loops, Math and strings
P3EpiXZDnN8 15 Functions and HTML forms`)},
    {id:'PL6a7BJHbosd5ZncJPkUt59JXTPpOfOuOW',cover:'/knobly/courses/w3css.webp',label:'W3.CSS',name:'W3.CSS for O Level',notes:'/web-design/w3css/notes',practice:'/web-design/w3css/tasks',
    quiz:['Which W3.CSS class adds a padded container?','w3-container','w3-table','w3-hide',0],
    hindi:'एक ही HTML पेज पर अलग-अलग W3.CSS क्लास लगाएँ और छोटी स्क्रीन पर लेआउट जाँचें।',
    items:lessons(`l7Z4cWD39uc 19 Classes and responsive tables
omNiqlrKHMQ 10 Containers, panels and collapsibles
BDYUYfo2dvU 16 Lists and image effects
bmRiXouryd4 9 Responsive website layouts`)},
    {id:'PL6a7BJHbosd7BRqT6HB4gkrMzSI4JAGz7',cover:'/knobly/courses/css.webp',label:'CSS',name:'Complete CSS in Hindi',notes:'/web-design/css/notes',practice:'/web-design/css/tasks',
    quiz:['Which property adds space inside a border?','margin','padding','outline',1],
    hindi:'एक बॉक्स पर padding, border और margin बदलकर देखें। हर बदलाव के बाद उसके आकार और जगह की तुलना करें।',
    items:lessons(`aWgrMPoI9VY 13 Introduction to CSS
pOXl9wpXSTc 21 CSS selectors
YdNwEHpT-60 13 Border properties
F3RzXxgrWUw 13 Display • block and inline
92SRycH9ock 14 Flexbox alignment
rjsExLKPJk8 8 Faster HTML with Emmet in VS Code
GlSHMLIWsOc 14 Box model and shadows
9BdVo00ytCc 14 Box sizing and list styles
_FyuP29Z8js 12 Text and Google Fonts
KL2xihTYPDA 13 Navigation bars
fhMk6TeAs8Y 10 Background properties
_30fmyd1hTo 12 CSS positioning
zIl6rsCNH3I 15 Build a login page
IemUglUc5W8 14 Modern card design
Xdvm4lrjhKc 8 Table styling
EPGP5jpvesw 14 Image hover effects
MSzNONPmMMk 10 A 3D flip card
IQNzRz0iEww 11 Hover card project`)},
    {id:'PL6a7BJHbosd6ymfAtyRW2mTQRMuo26hdB',cover:'/knobly/courses/html.webp',label:'HTML',name:'HTML from Basics to Advanced',notes:'/html/notes',practice:'/html/tasks',
    quiz:['Which tag creates a hyperlink?','<img>','<p>','<a>',2],
    hindi:'HTML पेज का ढाँचा बनाएँ। एक-एक टैग जोड़ें और ब्राउज़र में उसका परिणाम जाँचें।',
    items:lessons(`B4bgsPLZbzE 7 HTML history and Notepad++ setup
WlO2BrnXn3s 19 Elements, tags and attributes
Vh8fJ0uOeSY 18 Text, images and horizontal rules
f3d60yVteU4 13 Marquee and comments
7grHYGfIqXQ 12 Tables and attributes
MiZSUfdcfBA 19 Frames and framesets
8C1CW2sASNs 12 Forms and input types
qJpdC1Ttqik 18 HTML5 tags and attributes
rjsExLKPJk8 8 Faster HTML with Emmet in VS Code`)},
];

// Spoken Hindi lessons are separate from the Hindi study tips on English videos.
export const hindiPicks:Lesson[]=[
    {id:'R03jKvxzJYw',title:'Notice The World Like Never Before',author:'Him-eesh Madaan',topic:'Observation',language:'hi',minutes:30,
        keywords:'दुनिया को गौर से देखना ध्यान निरीक्षण हिमेश मदान himeesh madaan notice the world like never before',
        prompt:'पहली नज़र में आपने क्या देखा? वीडियो रोककर लिखें। अब दोबारा देखें और एक ऐसी चीज़ खोजें जो पहले छूट गई थी।'},
    {id:'Z9Npl7V2eqY',title:'The Social Dilemma explained - How tech giants are using users to make profit? #UPSC #IAS',author:'StudyIQ IAS',topic:'Mind',language:'hi',minutes:24,
        keywords:'social media technology attention सोशल मीडिया द सोशल डिलेमा स्टडी आईक्यू टेक कंपनियाँ मुनाफा',
        prompt:'किसी एक सोशल मीडिया ऐप का उदाहरण लें। कौन-सा फीचर आपको बार-बार ऐप खोलने के लिए प्रेरित करता है? इससे कंपनी को क्या फायदा हो सकता है?'},
    {id:'Lu9BDYBUQrk',title:'2027 Will Be Brutal. You Need To Be Ready!',author:'Dhruv Rathee',topic:'World',language:'hi',minutes:24,
        keywords:'ध्रुव राठी २०२७ भविष्य तैयारी बदलाव चुनौतियाँ future preparation',
        prompt:'वीडियो में 2027 के बारे में दिया गया एक अनुमान चुनें। उसके पक्ष में क्या सबूत दिए गए हैं और आप उसकी जाँच कैसे करेंगे?'},
    {id:'j7kjxjEACek',title:'How Generative AI Works | Machine Learning to Transformers in Hindi',author:'College Wallah',topic:'World',language:'hi',minutes:35,
        keywords:'tech technology artificial intelligence neural network ChatGPT एआई कृत्रिम बुद्धिमत्ता मशीन लर्निंग ट्रांसफॉर्मर',
        prompt:'किसी चैटबॉट को एक अधूरा वाक्य दें। एक शब्द बदलकर फिर से पूछें। दोनों जवाबों में क्या बदला?'},
    {id:'Kn4dK_kYUEo',title:'Basic Meditation Session | How to Meditate for Beginners',author:'Sandeep Maheshwari',topic:'Mind',language:'hi',minutes:39,
        keywords:'mindfulness focus attention ध्यान मेडिटेशन एकाग्रता संदीप माहेश्वरी',
        prompt:'वीडियो में बताए अभ्यास में आपका ध्यान कब भटका? उसे वापस लाने में किस बात से मदद मिली?'},
    {id:'V2qovpaTXgs',title:'ख़तरनाक ऐप्स और डेटा ब्रोकर्स का जाल',author:'DW Documentary हिन्दी',topic:'Observation',language:'hi',minutes:52,
        keywords:'technology privacy mobile data brokers dangerous apps permissions tracking डेटा प्राइवेसी ट्रैकिंग गोपनीयता ऐप्स',
        prompt:'अपने फ़ोन पर किसी एक ऐप की अनुमतियाँ देखें। उसके मुख्य काम के लिए कौन-सी अनुमति ज़रूरी है और किसकी ज़रूरत समझ नहीं आती?'},
    {id:'bJj8XEw-zCg',title:'How Social Media Destroys Your Life? | Science behind Addiction',author:'Dhruv Rathee',topic:'Observation',language:'hi',minutes:19,
        keywords:'technology smartphones focus distraction attention social media addiction सोशल मीडिया मोबाइल की लत ध्रुव राठी फोकस',
        prompt:'अगली बार फ़ोन उठाते समय लिखें कि आपने उसे क्यों खोला था। पाँच मिनट बाद आप किस ऐप पर थे?'},
    {id:'EkfbogAj_eE',title:'Mindfulness Meditation | निर्देशित ध्यान',author:'Dr. Madhusudan Singh Solanki',topic:'Mind',language:'hi',minutes:22,
        keywords:'guided meditation एकाग्रता माइंडफुलनेस ध्यान फोकस अध्ययन',
        prompt:'पढ़ाई के बीच ब्रेक में नोटिफिकेशन बंद करके यह अभ्यास आज़माएँ। ध्यान भटकने पर आपने सबसे पहले क्या महसूस किया?'},
];

export const picks:Lesson[]=[
    {id:'UQzvNIIMayo',title:'How to Tame Your Wandering Mind',author:'Amishi Jha · TED',topic:'Observation',language:'en',minutes:18,
        keywords:'attention neuroscience mindfulness meditation focus distraction ध्यान एकाग्रता',
        prompt:'When you lose track of a paragraph, what is the first sign? Try noticing it while reading code.',
        hindi:'कोड पढ़ते समय ध्यान भटकने का पहला संकेत क्या होता है?'},
    {id:'zjkBMFhNj_g',title:'Intro to Large Language Models',author:'Andrej Karpathy',topic:'Great minds',language:'en',minutes:60,
        keywords:'AI artificial intelligence LLM training neural networks ChatGPT technology एआई भाषा मॉडल',
        prompt:'Sketch the difference between training a model and using it to answer a question.',
        hindi:'मॉडल को सिखाने और उससे जवाब लेने के बीच का अंतर चित्र बनाकर समझाएँ।'},
    {id:'3nwwKbM_vJc',title:'Mindfulness with Jon Kabat-Zinn',author:'Google',topic:'Mind',language:'en',minutes:72,
        keywords:'meditation focus attention guided practice mindfulness at work ध्यान मेडिटेशन फोकस',
        prompt:'During the guided practice, notice the urge to check a screen. What brought your attention back?',
        hindi:'अभ्यास के दौरान स्क्रीन देखने की इच्छा कब हुई? ध्यान वापस कैसे आया?'},
    {id:'_Pqfjer8-O4',title:'How Do Transistors Build into a CPU?',author:'Branch Education',topic:'World',language:'en',minutes:27,
        keywords:'technology computer hardware electronics logic gates processors chips कंप्यूटर प्रोसेसर सीपीयू',
        prompt:'Trace the path from a transistor to a logic gate. How do gates work together to add two bits?',
        hindi:'ट्रांजिस्टर से लॉजिक गेट तक का चित्र बनाएँ। दो बिट जोड़ने में गेट कैसे काम करते हैं?'},
    {id:'C74amJRp730',title:'How a Handful of Tech Companies Control Billions of Minds Every Day',author:'Tristan Harris · TED',topic:'Observation',language:'en',minutes:17,
        keywords:'technology attention social media design notifications algorithms सोशल मीडिया नोटिफिकेशन',
        prompt:'Choose one app. What does its design encourage you to do after finishing a video?',
        hindi:'वीडियो खत्म होने के बाद ऐप आपको आगे क्या करने के लिए प्रेरित करता है?'},
    {id:'1D9iWyXKqic',title:'Train Your Focus in 12 Minutes',author:'Jim Kwik & Amishi Jha',topic:'Mind',language:'en',minutes:25,
        keywords:'mindfulness meditation attention brain concentration memory focus ध्यान याददाश्त एकाग्रता',
        prompt:'Pick one attention exercise from the interview. How could you use it before a programming session?',
        hindi:'इंटरव्यू से एक अभ्यास चुनें। कोडिंग शुरू करने से पहले इसे कैसे आज़माएँगे?'},
    {id:'eMlx5fFNoYc',title:'Attention in Transformers, Step by Step',author:'3Blue1Brown',topic:'World',language:'en',minutes:26,
        keywords:'AI technology neural networks deep learning GPT language models एआई ट्रांसफॉर्मर',
        prompt:'Use the word “bank” in two different sentences. Which nearby words help a model infer its meaning?',
        hindi:'दो वाक्यों में “कल” लिखें। कौन-से शब्द बताते हैं कि बात बीते दिन की है या आने वाले दिन की?'},
    {id:'WXuK6gekU1Y',title:'AlphaGo | The Movie',author:'Google DeepMind',topic:'Great minds',language:'en',minutes:90,
        keywords:'AI artificial intelligence reinforcement learning Lee Sedol games technology एआई रणनीति',
        prompt:'Choose a surprising move. How did the experts interpret it at first, and what changed later?',
        hindi:'कोई चौंकाने वाली चाल चुनें। उसे लेकर विशेषज्ञों की राय कैसे बदली?'},
    {id:'IZpczNS-ky0',title:'Deep Work | How to Focus and Resist Distractions',author:'Cal Newport · The Inforium',topic:'Mind',language:'en',minutes:65,
        keywords:'programming attention productivity digital distraction concentration coding फोकस पढ़ाई एकाग्रता',
        prompt:'Plan one uninterrupted coding session. What will you finish, and which interruptions will you remove?',
        hindi:'कोडिंग के लिए एक काम तय करें और लिखें कि इस दौरान कौन-सी रुकावटें दूर करेंगे।'},
    {id:'TqLK5bLGnyY',title:'The AI Dilemma',author:'Center for Humane Technology',topic:'Observation',language:'en',minutes:42,
        keywords:'technology generative AI ethics risks artificial intelligence Tristan Harris Aza Raskin एआई जोखिम',
        prompt:'Pick one AI risk discussed in the talk. What evidence would help you distinguish a demonstration from a prediction?',
        hindi:'वीडियो में एआई से जुड़ा एक जोखिम चुनें। कौन-सी बात प्रयोग में दिखाई गई और कौन-सी भविष्यवाणी है?'},
    {id:'d95J8yzvjbQ',title:'The Thinking Game | Inside Google DeepMind',author:'Google DeepMind',topic:'Great minds',language:'en',minutes:84,
        keywords:'technology AI artificial intelligence science Demis Hassabis research एआई वैज्ञानिक',
        prompt:'Find a point where an experiment failed. What did the research team change before trying again?',
        hindi:'जब कोई प्रयोग असफल हुआ, तो टीम ने अगली कोशिश से पहले क्या बदला?'},
    {id:'Le122vas9aM',title:'AI Supremacy | The Race Between China, the USA and Europe',author:'DW Documentary',topic:'World',language:'en',minutes:89,
        keywords:'artificial intelligence technology global AI development data एआई तकनीक दुनिया',
        prompt:'Compare two approaches to building AI. What role do data, computing power and public policy play?',
        hindi:'दो देशों में एआई के विकास की तुलना करें। डेटा, कंप्यूटिंग क्षमता और नीतियों की क्या भूमिका है?'},
];

export type Point={time:number;duration:number};
export type Progress={last?:string;positions:Record<string,Point>};
export type Journal={
    saved:string[]; done:string[]; notes:Record<string,{time:number;text:string}[]>;
    scores:Record<string,number>; quizzes:Record<string,boolean>;
};
export const freshJournal=():Journal=>({saved:[],done:[],notes:{},scores:{},quizzes:{}});
export function readJournal(raw:string|null):Journal {
    const empty=freshJournal();
    try{
        const data=JSON.parse(raw||'{}');
        for(const name of ['saved','done'] as const) if(Array.isArray(data[name]))
            empty[name]=data[name].filter((id:unknown)=>typeof id==='string' && /^[\w-]{11}$/.test(id));
        for(const [id,notes] of Object.entries(data.notes||{})) if(Array.isArray(notes)&&/^[\w-]{11}$/.test(id))
            empty.notes[id]=notes.filter(n=>typeof n?.text==='string' && Number.isFinite(n.time) && n.time>=0);
        for(const [id,score] of Object.entries(data.scores||{}))if(typeof score==='number' && score>=0 && score<=100)empty.scores[id]=score;
        for(const [id,result] of Object.entries(data.quizzes||{}))if(typeof result==='boolean')empty.quizzes[id]=result;
    }catch{/* Damaged storage should not block watching. */}
    return empty;
}
export function readProgress(raw:string|null):Progress {
    const positions:Progress['positions']={};
    try{
        const data=JSON.parse(raw||'{}');
        for(const [id,p] of Object.entries<Point>(data.positions||{})){
            if(/^[\w-]{11}$/.test(id)&&Number.isFinite(p?.time)&&Number.isFinite(p?.duration)&&p.time>=0&&p.duration>0)
                positions[id]={time:Math.min(p.time,p.duration),duration:p.duration};
        }
        return {last:typeof data.last==='string'?data.last:undefined,positions};
    }catch{return {positions};}
}
export const finished=(point?:Point)=>!!point && point.time>0 && point.time>=point.duration-3;
export function timeLabel(seconds:number){
    return Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0');
}
export function findLessons(lessons:Lesson[],term:string){
    const seen=new Set<string>();
    const words=term.toLowerCase().trim().split(/\s+/);
    return lessons.filter(item=>{
        const text=[item.title,item.topic,item.author,item.keywords,item.language==='hi'?'Hindi हिंदी हिन्दी':item.language==='en'?'English अंग्रेजी अंग्रेज़ी':''].join(' ').toLowerCase();
        if(seen.has(item.id)||!words.every(word=>text.includes(word)))return false;
        seen.add(item.id);return true;
    });
}

