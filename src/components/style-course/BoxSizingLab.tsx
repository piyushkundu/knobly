'use client';
import {useState} from 'react';
import {SlidersHorizontal} from 'lucide-react';
function Control({label,value,min=0,max,change}:{label:string;value:number;min?:number;max:number;change:(n:number)=>void}) {
  return <label className="vl-range"><span>{label}<output>{value}px</output></span><input aria-label={label} type="range" min={min} max={max} value={value} onChange={e=>change(Number(e.target.value))}/></label>;
}
export default function BoxSizingLab(){
  const [width,setWidth]=useState(300),[padding,setPadding]=useState(20),[border,setBorder]=useState(10),[margin,setMargin]=useState(16);
  const edges=2*padding+2*border;
  return <section className="sc-card vl-lab vl-sizing" aria-label="Content-box and border-box comparison">
    <div className="vl-heading"><span><SlidersHorizontal size={19}/></span><div><small>CHANGE A VALUE. SEE THE DIFFERENCE.</small><h2>Same width. Two different boxes.</h2></div><b><span/>Interactive</b></div>
    <p className="vl-intro">Dono boxes ki declared width same hai. Padding ya border badlein: blue content-box bahar se badhega; purple border-box ke andar content ki jagah badlegi.</p>
    <div className="vl-controls vl-sizing-controls"><Control label="Declared width" min={160} max={320} value={width} change={setWidth}/><Control label="Padding on each side" max={30} value={padding} change={setPadding}/><Control label="Border on each side" max={12} value={border} change={setBorder}/><Control label="Margin on each side" max={24} value={margin} change={setMargin}/></div>
    <div className="vl-sizing-legend"><span>Content</span><span>Padding</span><span>Border</span><span>Margin (outside)</span></div>
    <div className="vl-sizing-pair">{(['content-box','border-box'] as const).map(mode=>{
      const isContent=mode==='content-box',outer=isContent?width+edges:width,content=isContent?width:width-edges;
      return <article key={mode} className={`vl-sizing-card ${isContent?'':'vl-sizing-border'}`}>
        <header><h3><code>{mode}</code></h3><span>{isContent?'Width = content':'Width = content + padding + border'}</span></header>
        <div className="vl-sizing-scroll" role="region" aria-label={`${mode} box preview`} tabIndex={0}><div className="vl-sizing-canvas" style={{minWidth:outer+margin*2+24}}>
          <div className="vl-sizing-ruler" style={{width,marginLeft:margin+(isContent?padding+border:0)}}>Declared: {width}px</div>
          <div className="vl-sizing-margin" style={{padding:margin}}><div className="vl-sizing-box" data-testid={`sizing-${mode}`} style={{boxSizing:mode,width,height:120,padding,borderWidth:border,borderStyle:'solid',borderColor:isContent?'#2563eb':'#7c3aed'}}><div className="vl-sizing-content">Content<br/><strong>{content}px wide</strong></div></div></div>
          <div className="vl-sizing-ruler vl-sizing-total" style={{width:outer,marginLeft:margin}}>Outer box: {outer}px</div>
        </div></div>
        <dl><div><dt>Content width</dt><dd>{content}px</dd></div><div><dt>Outer width</dt><dd>{outer}px</dd></div><div><dt>Including both margins</dt><dd>{outer+margin*2}px</dd></div></dl>
        <p className="vl-sizing-formula">{isContent?`${width} + ${padding} × 2 + ${border} × 2 = ${outer}px outside`:`${width} − ${padding} × 2 − ${border} × 2 = ${content}px content`}</p>
      </article>;
    })}</div>
    <p className="vl-note">Orange margin dono boxes ke bahar hai. Zarurat ho to sirf preview ke andar horizontally scroll karein; yahan box ki actual pixel width dikhayi ja rahi hai.</p>
    <pre className="vl-code"><code>{`.box { width: ${width}px; height: 120px; padding: ${padding}px; border: ${border}px solid; margin: ${margin}px; }\n.content { box-sizing: content-box; }\n.border  { box-sizing: border-box; }`}</code></pre>
  </section>;
}
