import type { CSSProperties } from 'react';
import type { Theme } from './wishes';
import s from './celebration.module.css';

const two='M4 51C4 -12 104 -14 104 44C104 70 83 85 62 102L41 120H105V147H3V124L56 77C68 66 74 57 74 46C74 24 35 21 34 51Z';
const zero='M55 3C91 3 108 32 108 76C108 122 90 150 55 150C19 150 2 122 2 76C2 32 19 3 55 3ZM55 31C39 31 33 48 33 76C33 105 39 122 55 122C70 122 77 105 77 76C77 48 70 31 55 31Z';
const six='M104 40L75 44C69 19 34 24 33 68C55 46 108 54 108 101C108 164 2 174 2 82C2 -12 87 -17 104 40ZM55 82C25 82 26 125 55 125C84 125 84 82 55 82Z';
const seven='M4 6H108V30L49 147H15L71 34H4Z';

export function Year({theme}:{theme:Theme}) {
    const cool=theme==='code'||theme==='future';
    return <svg className={s.year} viewBox="-6 -7 481 173" aria-hidden="true">
        <defs>
            <linearGradient id="ny-metal" x1="0" x2="0.28" y1="0" y2="1">
                {(cool?['#fff','#b5feff','#60dbfe','#fff','#79ebff','#3791d9']:['#fffbe0','#ffe29a','#ffbd45','#fff2b7','#ffe492','#df881d']).map((v,i)=>
                    <stop key={i} offset={[0,.26,.5,.55,.8,1][i]} stopColor={v}/>)}
            </linearGradient>
            <linearGradient id="ny-edge" x2="0" y2="1">
                <stop stopColor="white"/><stop offset=".48" stopColor={cool?'#138ab7':'#b06a1c'}/><stop offset=".58" stopColor="white"/><stop offset="1" stopColor={cool?'#92e8ff':'#ffe08f'}/>
            </linearGradient>
        </defs>
        <g fillRule="evenodd" fill="url(#ny-metal)" stroke="url(#ny-edge)" strokeWidth="1.8" strokeLinejoin="round">
            <path d={two}/><path d={zero} x="119" transform="translate(119)"/><path d={two} transform="translate(238)"/>
            <g transform="translate(357)">
                <path data-six="" className={s.six} d={six}/>
                <path className={s.seven} d={seven}/>
            </g>
        </g>
        {[[28,24],[204,114],[308,10],[384,119]].map(([x,y])=>
            <g key={x} transform={'translate('+x+' '+y+')'}><path className={s.glint} fill="white" d="M0 -20 Q1 -1 16 0 Q1 1 0 20 Q-1 1 -16 0 Q-1 -1 0 -20"/></g>)}
    </svg>;
}

export function Balloons({theme,pop}:{theme:Theme;pop:(x:number,y:number)=>void}) {
    const colors=theme==='gold'?[40,27,45]:theme==='code'?[158,190,205]:theme==='future'?[203,258,183]:[339,42,222,276,12,176];
    return <div className={s.balloons} aria-hidden="true">
        {[0,1,2,3,4,5,6,7].map(i=><span key={i} className={s.balloon}
            style={{'--hue':colors[i%colors.length], '--delay':[3.05,3.24,3.64,3.76,4.21,4.68,5.98,6.16][i]+'s',
                '--size':[1,.95,.7,.8,1.24,1.14,.58,.62][i], '--duration':[6.7,6.5,5,5.3,7,7.2,4.2,4.7][i]+'s'} as CSSProperties}
            onClick={e=>{const b=e.currentTarget.getBoundingClientRect();pop(b.x+b.width/2,b.y+b.height/2);e.currentTarget.hidden=true;}}>
            <svg viewBox="0 0 100 144"><path d="M50 0C76 38 14 45 44 79S30 114 55 141" stroke="currentColor" fill="none" strokeWidth="1.3"/></svg>
        </span>)}
    </div>;
}

export function Rocket(){
    return <svg className={s.rocket} viewBox="0 0 110 245" aria-hidden="true">
        <defs><linearGradient id="ny-hull"><stop stopColor="#8c96fd"/><stop offset=".38" stopColor="#fff"/><stop offset="1" stopColor="#4dbaff"/></linearGradient>
        <linearGradient id="ny-burn" x2="0" y2="1"><stop stopColor="#fff"/><stop offset=".2" stopColor="#68fdff"/><stop offset="1" stopColor="#3a72ff" stopOpacity="0"/></linearGradient></defs>
        <path fill="url(#ny-burn)" d="M42 106L55 240L68 106Z"/>
        <path fill="#6676ff" d="M37 64Q8 80 16 120L38 100H72L94 120Q102 80 73 64ZM31 96H78L70 111H40Z"/>
        <path fill="url(#ny-hull)" d="M55 2Q18 40 34 99H76Q92 40 55 2"/>
        <circle cx="55" cy="53" r="14" fill="#254ea5" stroke="#daeaff" strokeWidth="4"/>
        <path fill="#49dcff" d="M46 52Q47 42 59 45Z"/>
    </svg>;
}
