import type { Theme } from './wishes';

const skies = {
    cosmic: ['#040920','#271766','#090827','#5961ff','#d047e4'],
    festival: ['#240a52','#a62685','#280f5b','#ff7673','#945eff'],
    code: ['#010e1c','#053d47','#020e20','#0de4b2','#2463ff'],
    gold: ['#080605','#25160e','#0e0804','#ee9b25','#af4908'],
    future: ['#010723','#172d73','#070722','#2064ff','#ac47ff'],
    dawn: ['#28206b','#cc5176','#220e36','#ff924b','#ff4a89'],
};
const tau = 2 * Math.PI;
type Brush = CanvasRenderingContext2D;

export function star(c:Brush, x:number, y:number, r:number) {
    c.beginPath();
    c.moveTo(x,y-r);
    c.quadraticCurveTo(x,y,x+r*.75,y);
    c.quadraticCurveTo(x,y,x,y+r);
    c.quadraticCurveTo(x,y,x-r*.75,y);
    c.quadraticCurveTo(x,y,x,y-r);
    c.fill();
}

// Paint the detailed backdrop only at mount or resize.
export function paint(c:Brush,w:number,h:number,theme:Theme) {
    const [top,mid,bottom,light,accent] = skies[theme];
    const sky = c.createLinearGradient(0,0,0,h);
    sky.addColorStop(0,top); sky.addColorStop(.54,mid); sky.addColorStop(1,bottom);
    c.fillStyle=sky;
    c.fillRect(0,0,w,h);
    const rand = Math.random;
    const glow = (x:number,y:number,rx:number,ry:number,color:string) => {
        c.save();
        c.translate(x,y); c.scale(rx,ry);
        const g=c.createRadialGradient(0,0,0,0,0,1);
        g.addColorStop(0,color); g.addColorStop(1,'transparent');
        c.fillStyle=g; c.fillRect(-1,-1,2,2);
        c.restore();
    };
    c.globalCompositeOperation='lighter';
    glow(0,.38*h,w*.48,h*.49,light+'50');
    glow(w,.55*h,w*.49,h*.56,accent+'5c');
    if(theme==='cosmic'||theme==='festival') {
        c.save();
        c.translate(w*.5,h*.5); c.rotate(-.38);
        const span = Math.hypot(w,h);
        for(let i=0;i<150;i++){
            const x=(rand()-.5)*span;
            glow(x,Math.sin(x*.008)*32+(rand()-.5)*150,35+rand()*150,18+rand()*60,(rand()>.55?accent:light)+'18');
        }
        for(let i=0;i<span*1.5;i++) {
            const x=(rand()-.5)*span;
            c.fillStyle='rgba(255,238,234,'+rand()*.55+')';
            c.fillRect(x,Math.sin(x*.008)*32+(rand()+rand()-1)*115,1,1);
        }
        c.restore();
    }
    const gold=theme==='gold';
    for(let i=0;i<Math.min(w*h/950,1650);i++){
        const x=rand()*w, y=rand()*h;
        c.globalAlpha=.18+rand()*.78;
        c.fillStyle=gold?'#ffd88a':'#fff9ea';
        if(i%26===0) {
            star(c,x,y,rand()*6+2);
            glow(x,y,11,11,'#ffe0b53d');
        } else {
            c.beginPath(); c.arc(x,y,.2+rand()*.9,0,tau); c.fill();
        }
    }
    c.globalAlpha=1;
    c.globalCompositeOperation='source-over';
    if(theme==='code'){
        c.strokeStyle='#4dffdb30';
        c.lineWidth=1;
        c.beginPath();
        for(let i=-28;i<=28;i++){
            c.moveTo(w/2+i*w*.025,h*.72); c.lineTo(w/2+i*w*.12,h);
        }
        for(let i=0;i<=18;i++){
            const y=h*(.72+.28*(i/18)**2);
            c.moveTo(0,y); c.lineTo(w,y);
        }
        c.stroke();
        c.font='13px monospace';
        for(let x=8;x<w;x+=21) {
            if(x>w*.29 && x<w*.71) continue;
            const y0=rand()*h*.62;
            for(let i=0;i<20;i++) {
                c.fillStyle='rgba(75,255,204,'+((20-i)/48)+')';
                c.fillText(rand()>.5?'0':'1',x,y0-i*17);
            }
        }
    }
    if(theme==='gold'||theme==='cosmic'||theme==='festival'){
        for(let k=0;k<2;k++) {
            c.save();
            if(k){ c.translate(w,0); c.scale(-1,1); }
            for(let i=0;i<44;i++){
                c.beginPath(); c.moveTo(-3,h*(.55+i*.007));
                c.bezierCurveTo(w*.22,h*(1.1-i*.006),w*.63,h*(.7+i*.009),w*1.1,h*(1.08-i*.01));
                c.strokeStyle=(gold?'#ffcf72':k?'#fface1':'#b8c5ff')+(i%11===0?'60':'19');
                c.lineWidth=i%11===0?1.3:.65;
                c.stroke();
            }
            c.restore();
        }
    }
    if(theme==='future') {
        const radius=w*1.1;
        const edge=h*.73+radius;
        const planet=c.createRadialGradient(w*.5,edge,0,w*.5,edge,radius);
        planet.addColorStop(0,'#000117'); planet.addColorStop(.95,'#02071f');
        planet.addColorStop(.993,'#1058a1'); planet.addColorStop(1,'#98faff');
        c.fillStyle=planet; c.shadowBlur=38; c.shadowColor='#28b9ff';
        c.beginPath(); c.arc(w*.5,edge,radius,0,tau);c.fill(); c.shadowBlur=0;
        for(let i=0;i<600;i++){
            const x=rand()*w;
            const y=edge-Math.sqrt(radius**2-(x-w*.5)**2)+rand()**3*h*.11;
            c.fillStyle=rand()>.5?'#ffdfa899':'#5dcdff99'; c.fillRect(x,y,rand()*3,1);
        }
    }
    if(theme==='dawn') {
        const x=w*.76, y=h*.62;
        c.globalCompositeOperation='lighter';
        glow(x,y,w*.65,h*.47,'#ffa23cd9'); glow(x,y,h*.24,h*.24,'#ff912aff');
        c.fillStyle='#fff8b6';c.beginPath();c.arc(x,y,h*.086,0,tau);c.fill();
        c.globalCompositeOperation='source-over';
        ['#c95c73','#96316a','#52205c','#280f42','#140a29'].forEach((color,i)=>{
            c.beginPath(); c.moveTo(0,h);
            for(let j=0;j<=50;j++){
                const u=j/50;
                c.lineTo(w*u,h*(.64+i*.056-.12*Math.abs(2*u-1)+.035*Math.sin(j*.42+i*1.6)+rand()*.038));
            }
            c.lineTo(w,h);c.fillStyle=color;c.fill();
        });
    }
    glow(w/2,h*.57,w*.54,h*.62,theme==='dawn'?'#120522e8':'#0202149e');
}
