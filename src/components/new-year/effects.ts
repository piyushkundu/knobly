import { paint, star } from './sky';
import type { Theme } from './wishes';

const tau = Math.PI * 2;
const random = Math.random;
const amber = ['#ffb52e','#ffdc78','#fff1a6','#fffbee'];
const palettes = {
    cosmic: [...amber,'#9defff','#e3a3ff','#ff86b6'],
    gold: amber,
    festival: ['#ffea5f','#ff78aa','#34ebff','#ff642d','#a989ff','#fff'],
    code: ['#73ffb7','#02e3c1','#72e6ff','#acfffb'],
    future: ['#75dbff','#bbafff','#ff8ed5','#fff'],
    dawn: [...amber,'#ff6a99','#ff816a'],
};

type Particle = {
    x:number; y:number; vx:number; vy:number; age:number; life:number;
    color:string; size:number; kind:'spark'|'ribbon'|'star'|'dust';
};

// All emitters share one clock. Positions and velocities use CSS pixels and seconds.
export function setup(stage: HTMLDialogElement, theme:Theme, quiet:boolean) {
    const [base, canvas] = stage.querySelectorAll('canvas');
    const ctx=canvas.getContext('2d')!;
    const bg=base.getContext('2d')!;
    let w=0,h=0,compact=false;
    const palette=palettes[theme];
    const particles: Particle[]=[];
    let audio: AudioContext | undefined;
    function resize() {
        w=stage.clientWidth; h=stage.clientHeight;
        compact=w<650 || h<500;
        const scale=Math.min(devicePixelRatio,compact?1.5:1.25);
        for(const el of [base,canvas]) {
            el.width=w*scale;el.height=h*scale;
            el.getContext('2d')!.scale(scale,scale);
        }
        paint(bg,w,h,theme);
    }
    resize();
    const observer=new ResizeObserver(()=>{if(w!==stage.clientWidth||h!==stage.clientHeight) resize();});
    observer.observe(stage);

    // Short, opt-in noise bursts, no audio files or autoplay.
    function pop() {
        if (!audio || audio.state!=='running') return;
        const b=audio.createBuffer(1,Math.floor(audio.sampleRate*.17),audio.sampleRate);
        const a=b.getChannelData(0);
        for(let i=0;i<a.length;i++) a[i]=(random()*2-1)*.12*Math.exp(-6*i/a.length);
        const source=audio.createBufferSource();
        source.buffer=b;source.connect(audio.destination);source.start();
    }

    function burst(x:number,y:number,count:number,kind:Particle['kind'],speed:number,side=0) {
        const primary=palette[Math.floor(random()*palette.length)];
        const n=compact ? Math.ceil(count*.55) : count;
        for(let i=0;i<n;i++) {
            const angle=side ? -Math.PI/2+side*(.12+random()*.98) : i*tau/n;
            const v=speed*(.36+random()*.64);
            const color=kind==='spark'&&i%4!==0?primary:palette[Math.floor(random()*palette.length)];
            particles.push({x,y,vx:Math.cos(angle)*v,vy:Math.sin(angle)*v,age:0,
                life:(kind==='star'?.32:kind==='ribbon'?2.4:1.15)*(.65+random()*.72),
                size:(kind==='ribbon'?5:kind==='star'?6:1.8)*(.6+random()*.8),kind,color});
        }
        if(kind!=='star') pop();
    }

    function scatterSix() {
        const el=stage.querySelector('[data-six]') as SVGPathElement;
        const matrix=el.getScreenCTM();
        if(!matrix)return;
        const length=el.getTotalLength();
        for(let i=0;i<(compact?90:200);i++) {
            const p=el.getPointAtLength(random()*length).matrixTransform(matrix);
            particles.push({x:p.x,y:p.y,vx:(random()-.3)*w*.21,vy:-(random()+.1)*h*.29,
                age:0,life:.6+random()*.76,size:random()*2+.7,kind:'dust',color:amber[i%4]});
        }
    }

    const events: [number,()=>void][]=[[1.55,scatterSix]];
    for (const [t,x,y,r] of [[2.6,.19,.26,1],[2.95,.81,.21,.93],[3.4,.5,.12,.52],
        [4.7,.08,.43,.75],[5.2,.9,.37,.81],[6.3,.25,.19,.65],[7.25,.76,.24,1],[8.2,.13,.34,.75],[8.55,.88,.31,.66]]) {
        events.push([t,()=>burst(w*x,h*y,130,'spark',Math.min(w*.38,h*.36)*r)]);
    }
    for(const t of [3.15,6.95]){
        events.push([t,()=>{
            for (const side of [1,-1]) burst(side===1?0:w,h*.94,83,'ribbon',Math.min(h*1.94,w*2.3),side);
        }]);
    }
    events.sort((a,b)=>a[0]-b[0]);
    let last=0;
    function draw(time:number) {
        if(quiet)return;
        const dt=Math.min(.06,time-last);
        last=time;
        while(events.length&&time>=events[0][0])events.shift()![1]();
        ctx.clearRect(0,0,w,h);
        ctx.fillStyle='#ffefb9';
        for(let i=0;i<(compact?14:44);i++) {
            ctx.globalAlpha=.5+.5*Math.sin(i+time*3);
            star(ctx,(i*.618%1)*w,((i*.383+1-time*.006)%1)*h,2+i%5);
        }
        for(let i=particles.length-1;i>=0;i--){
            const p=particles[i];
            p.age+=dt;
            if(p.age>p.life||p.y>h+25){particles[i]=particles[particles.length-1];particles.pop();continue;}
            const ribbon=p.kind==='ribbon';
            const drag=Math.exp(-dt*(ribbon ? 1.32 : 1.65));
            p.vx*=drag;p.vy=p.vy*drag+(ribbon?h*.92:76)*dt;
            p.x+=p.vx*dt;p.y+=p.vy*dt;
            ctx.globalAlpha=Math.min(1,(1-p.age/p.life)*2);
            ctx.fillStyle=p.color;
            if(ribbon) {
                ctx.save();ctx.translate(p.x+Math.sin(i+p.age*7)*10,p.y);ctx.rotate(p.age*6+i);
                ctx.fillRect(-p.size,-p.size*.45,p.size*2,p.size*Math.sin(i+p.age*9));ctx.restore();
            } else if(p.kind==='spark'){
                ctx.strokeStyle=p.color;ctx.lineWidth=p.size*.82;
                ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x-p.vx*.065,p.y-p.vy*.065);ctx.stroke();
                if((i+Math.floor(time*12))%5===0)star(ctx,p.x,p.y,p.size*1.9);
            } else star(ctx,p.x,p.y,p.size);
        }
        ctx.globalAlpha=1;
    }
    return {
        draw,
        sparkle(x:number,y:number){if(!quiet&&particles.length<650)burst(x,y,4,'star',82);},
        balloon(x:number,y:number){burst(x,y,48,'spark',235);},
        sound(enable:boolean){
            if(!enable){void audio?.close(); audio=undefined;return;}
            audio=new AudioContext();
            void audio.resume().then(pop);
        },
        dispose(){observer.disconnect();void audio?.close();},
    };
}
