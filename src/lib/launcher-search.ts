import type { KnoblyApp } from '@/types/app';
import { KNOBLY_PAGES } from './knobly-pages';
import { TASKS } from './html-task-list';

export type Catalog = {id:string; base:string; lessons:{id:string; title:string}[]}[];
const words:Record<string,string> = {
    पायथन:'python', पाइथन:'python', पाइथॉन:'python', लूप:'loop', लूप्स:'loop', loops:'loop',
    प्रश्न:'practice', सवाल:'practice', प्रैक्टिस:'practice', अभ्यास:'practice', questions:'practice',
    टेस्ट:'test', tests:'test', मॉक:'mock', सीसीसी:'ccc', ओ:'o', लेवल:'level', नोट्स:'notes',
    जावास्क्रिप्ट:'javascript', js:'javascript', एचटीएमएल:'html', टेबल:'table', tables:'table',
    वीडियो:'video', videos:'video', प्रैक्टिकल:'practical', कैलकुलेटर:'calculator', mcqs:'mcq',
    के:'', का:'', की:'', में:'', पर:'', for:'for', tasks:'practical', task:'practical'
};
function tokens(input:string){
    return input.toLowerCase().replace(/o[ -]?level/g,'olevel').split(/[^\p{L}\p{N}\p{M}]+/u).map(w=>words[w]??w).filter(Boolean).join(' ').replace(/o level/g,'olevel');
}
export function destinations(courses:Catalog,videos:{id:string;title:string}[]){
    const items:KnoblyApp[]=[];
    function add(link:string,name:string,type:string){
        items.push({id:link,name,link,type,category:'Main',color:'',icon:'',borderClass:''});
    }
    for(const [path,name] of Object.entries(KNOBLY_PAGES)){
        if(path!=='/') add(path,name,/test|mcq/.test(path)?'Practice & MCQs':path.includes('notes')?'Notes':'Lessons');
    }
    for(const c of courses){
        for(const l of c.lessons) add(c.base+'/learn/'+l.id,l.title,'Lessons');
        add(c.base+'/tasks',c.id==='javascript'?'JavaScript exercises':'Practice '+c.id.toUpperCase(),'Practicals');
    }
    for(const [id,task] of Object.entries(TASKS)) add('/html/tasks/'+id,task.title,'Practicals');
    add('/web-design/javascript/tasks#operators','JavaScript · Arithmetic operators','Practicals');
    add('/web-design/javascript/compiler?example=calculator','JavaScript calculator · Switch example','Practicals');
    add('/python/lists#mcq','Python Lists · 10 MCQs','Practice & MCQs');
    for(const video of videos) add('video:'+video.id,video.title,'Videos');
    return items;
}
export function searchItems(input:string,items:KnoblyApp[]){
    const term=tokens(input);
    const keys=term.split(' ');
    const seen=new Set<string>();
    const ranked=items.flatMap(item=>{
        const name=tokens(item.name);
        const path=item.link||'';
        const aliases=path==='/python/control-statements'?'loop for while':
            path==='/mcq'?'olevel mcq practice questions':path.includes('tasks')?'practical exercise':'';
        const text=tokens([item.name,item.type,path,item.category,aliases].join(' '));
        if(!term||!keys.every(key=>text.includes(key))||seen.has(path||item.id)) return [];
        seen.add(path||item.id);
        const quiz=keys.includes('practice')&&item.type==='Practice & MCQs';
        return [{item,score:quiz?4:name===term?3:name.startsWith(term)?2:name.includes(term)?1:0}];
    }).sort((a,b)=>b.score-a.score);
    const groups=new Map<string,KnoblyApp[]>();
    for(const {item} of ranked){
        const key=item.icon?'Apps':item.type;
        if(!groups.has(key)) groups.set(key,[]);
        groups.get(key)!.push(item);
    }
    return [...groups.values()].flat();
}
