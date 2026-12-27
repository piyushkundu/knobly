export type Lesson = { id:string; title:string; minutes?:number; author?:string; topic?:string; language?:'hi'; keywords?:string; prompt?:string; hindi?:string };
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
    {id:'R03jKvxzJYw',title:'Notice The World Like Never Before',author:'Him-eesh Madaan',topic:'Observation',language:'hi',
        keywords:'दुनिया को गौर से देखना ध्यान निरीक्षण हिमेश मदान himeesh madaan notice the world like never before',
        prompt:'पहली नज़र में आपने क्या देखा? वीडियो रोककर लिखें। अब दोबारा देखें और एक ऐसी चीज़ खोजें जो पहले छूट गई थी।'},
    {id:'g8RMeCavv_8',title:'क्या हम अपनी आँखों पर हमेशा भरोसा कर सकते हैं?',author:'Vigyan Tv India',topic:'Observation',language:'hi',
        keywords:'optical illusions vision नजर नज़र का भ्रम दृष्टिभ्रम विज्ञान',
        prompt:'किसी एक चित्र को रोकें। पहले अपना अनुमान लिखें, फिर बताई गई तरकीब से उसे जाँचें।'},
    {id:'OMnri4KoRYg',title:'जासूस की नज़र से देखें — क्या छूट गया?',author:'Himanshu Sharma Podcast',topic:'Observation',language:'hi',
        keywords:'what detectives notice that you don’t observation skills test detective training जासूस बारीकियाँ',
        prompt:'एक दृश्य में तीन सुराग ढूँढें। आपने जो देखा और उससे जो अंदाज़ा लगाया, दोनों अलग-अलग लिखें।'},
    {id:'FZF1RrUcw0Q',title:'ध्यान और याददाश्त के लिए 3 दिमागी खेल',author:'Him-eesh Madaan',topic:'Mind',language:'hi',
        keywords:'3 brain games to increase your mind power memory focus him eesh himeesh madaan हिमेश मदान',
        prompt:'पहले खेल को खुद आज़माएँ। दूसरी बार आपने किस बात पर ज़्यादा ध्यान दिया?'},
];
export const picks:Lesson[]=[
    {id:'vJG698U2Mvo',title:'Selective attention test',author:'Daniel Simons',topic:'Observation',prompt:'Watch once without pausing. What did you count, and what else did you notice?',hindi:'पहली बार बिना रोके देखें। गिनती पर ध्यान देते हुए आपने और क्या देखा?'},
    {id:'7yDmGnA8Hw0',title:'Can you solve the bridge riddle?',author:'TED-Ed',topic:'Observation',prompt:'Pause at the puzzle. Draw the bridge and mark who is carrying the torch each time.',hindi:'पहेली पर रुकें। हर बार पुल पार करने के बाद मशाल किस तरफ है, यह लिखें।'},
    {id:'ZC98ZK6Ivug',title:'Can you solve this SAT question?',author:'Veritasium',topic:'Observation',prompt:'Sketch your first answer before you hear the explanation. Which detail changes it?',hindi:'समझने से पहले अपना अनुमान बनाकर देखें। किस बारीकी से उत्तर बदलता है?'},
    {id:'PB2OegI6wvI',title:'How reliable is your memory?',author:'Elizabeth Loftus · TED',topic:'Mind',prompt:'Which parts of a memory did you observe, and which did you hear about later?',hindi:'किसी घटना में आपने खुद क्या देखा था और बाद में क्या सुना था?'},
    {id:'dItUGF8GdTw',title:'5 tips to improve your critical thinking',author:'TED-Ed',topic:'Mind',prompt:'Pick a claim you read today. What evidence would make you change your mind?',hindi:'आज पढ़ी गई किसी बात को चुनें। कौन सा प्रमाण आपकी राय बदल सकता है?'},
    {id:'c0KYU2j0TM4',title:'The power of introverts',author:'Susan Cain · TED',topic:'Mind',prompt:'When do you think most clearly on your own? When does a group help?',hindi:'आप अकेले कब बेहतर सोचते हैं और समूह से कब मदद मिलती है?'},
    {id:'KJboCFa4iVQ',title:'The genius of Leonardo da Vinci',author:'CBS Sunday Morning',topic:'Great minds',prompt:'Sketch a familiar object twice. Add five details you missed the first time.',hindi:'एक चीज़ का चित्र दो बार बनाइए। दूसरी बार पाँच नई बारीकियाँ जोड़िए।'},
    {id:'h8GqaAp3cGs',title:'Einstein’s twin paradox explained',author:'Amber Stuver · TED-Ed',topic:'Great minds',prompt:'Draw a timeline for each twin. Mark where their journeys differ.',hindi:'दोनों जुड़वाँ की अलग समयरेखा बनाएँ। उनकी यात्रा कहाँ बदलती है?'},
    {id:'iG9CE55wbtY',title:'Do schools kill creativity?',author:'Ken Robinson · TED',topic:'Great minds',prompt:'How could you teach your last lesson using a completely different medium?',hindi:'अपना पिछला पाठ किसी दूसरे माध्यम से कैसे सिखाएँगे?'},
    {id:'MFzDaBzBlL0',title:'The backwards brain bicycle',author:'Smarter Every Day',topic:'World',prompt:'Try writing your name with your other hand. What changes?',hindi:'दूसरे हाथ से अपना नाम लिखने की कोशिश करें। क्या बदला?'},
    {id:'WUvTyaaNkzM',title:'The essence of calculus',author:'3Blue1Brown',topic:'World',prompt:'Sketch a curved shape. How could small rectangles help you estimate its area?',hindi:'एक वक्र आकृति बनाकर छोटे आयतों की मदद से क्षेत्रफल का अनुमान लगाएँ।'},
    {id:'I7wfDenj6CQ',title:'How does your brain respond to pain?',author:'Karen D. Davis · TED-Ed',topic:'World',prompt:'After watching, draw the path of a signal in your own words.',hindi:'वीडियो देखकर संकेत किस रास्ते से जाता है, उसका चित्र बनाएँ।'},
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
        const text=[item.title,item.topic,item.author,item.keywords,item.language==='hi'?'Hindi हिंदी हिन्दी':''].join(' ').toLowerCase();
        if(seen.has(item.id)||!words.every(word=>text.includes(word)))return false;
        seen.add(item.id);return true;
    });
}

