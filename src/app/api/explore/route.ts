import { courses, type Course, type Lesson } from '@/lib/explore';

type Entry={id:string;snippet:{title:string;resourceId?:{videoId:string}}};
async function collect(endpoint:string, params:Record<string,string>, key:string){
    const entries:Entry[]=[];
    let token='';
    do{
        const query=new URLSearchParams({part:'snippet',maxResults:'50',...params,...(token?{pageToken:token}:{})});
        const response=await fetch('https://youtube.googleapis.com/youtube/v3/'+endpoint+'?'+query,{
            headers:{'X-Goog-Api-Key':key}, signal:AbortSignal.timeout(6500), next:{revalidate:21600},
        });
        if(!response.ok) throw Error('Channel unavailable');
        const data=await response.json();
        entries.push(...data.items);
        token=data.nextPageToken;
    }while(token);
    return entries;
}

async function channelCourses(key:string){
    const [channel]=await collect('channels',{forHandle:'knobly1'},key);
    const lists=await collect('playlists',{channelId:channel.id},key);
    const output:Course[]=[];
    for(const list of lists){
        const course=courses.find(c=>c.id===list.id);
        const rows=await collect('playlistItems',{playlistId:list.id},key);
        const items:Lesson[]=[];
        for(const {snippet} of rows){
            const id=snippet.resourceId?.videoId;
            if(!id||!/^[-\w]{11}$/.test(id)||/^(deleted|private) video$/i.test(snippet.title))continue;
            items.push({id,title:snippet.title,minutes:course?.items.find(l=>l.id===id)?.minutes});
        }
        if(items.length) output.push({
            ...(course||{id:list.id,label:'Knobly',notes:'',practice:''}),
            name:list.snippet.title,items,
        });
    }
    return output;
}
let cached:{value:Course[];until:number}|undefined;
let pending:Promise<Course[]>|undefined;
export async function GET(){
    const key=process.env.YOUTUBE_API_KEY;
    if(!key)return Response.json({source:'snapshot'});
    if(!cached||Date.now()>cached.until){
        pending ??= channelCourses(key).then(value=>{
            if(value.length)cached={value,until:Date.now()+21600000};
            return value;
        }).catch(()=>[]).finally(()=>{pending=undefined;});
        await pending;
    }
    return Response.json(cached?{source:'youtube',courses:cached.value}:{source:'snapshot'});
}
