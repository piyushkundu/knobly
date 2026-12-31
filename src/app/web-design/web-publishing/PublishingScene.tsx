import styles from './publishing.module.css';

function Notice() {
    return <g>
        <rect width="86" height="106" rx="7" fill="#fff"/>
        <rect width="86" height="23" rx="6" fill="#0d9488"/>
        <circle cx="11" cy="11" r="3" fill="#99f6e4"/>
        <path d="M20 11H73" stroke="#ccfbf1" strokeWidth="4" strokeLinecap="round"/>
        <rect x="10" y="31" width="66" height="40" rx="5" fill="#dbeafe"/>
        <circle cx="61" cy="43" r="7" fill="#ffae47"/>
        <path d="M10 66L32 41 53 65 63 55 76 66V71H10Z" fill="#5285ee"/>
        <path d="M13 81H72M13 92H49" stroke="#879bc5" strokeWidth="5" strokeLinecap="round"/>
    </g>;
}

function Laptop() {
    return <g>
        <rect x="39" y="32" width="202" height="142" rx="12" fill="#111f42" stroke="url(#wp-metal)" strokeWidth="5"/>
        <rect x="49" y="43" width="182" height="119" rx="5" fill="url(#wp-screen)"/>
        <path d="M61 63h39M61 76h60M61 89h26M61 113h48M61 126h32" stroke="#72e9fa" strokeLinecap="round" strokeWidth="6"/>
        <path d="M70 101h40M70 139h31" stroke="#ffcf79" strokeLinecap="round" strokeWidth="6"/>
        <g transform="translate(135 50)"><g className={styles.arrive}><Notice/></g></g>
        <path d="M19 172H261Q259 188 240 188H40Q21 188 19 172" fill="url(#wp-metal)"/>
        <path d="M113 172H167L160 179H120Z" fill="#4a688f"/>
    </g>;
}

function Server({ uploaded }: { uploaded: boolean }) {
    return <g>
        <path d="M340 66L366 35H474L500 66Z" fill="url(#wp-metal)"/>
        {[0, 1, 2].map(i => <g key={i} transform={'translate(340 ' + (60 + 44 * i) + ')'}>
            <rect width="160" height="40" rx="9" fill="url(#wp-rack)" stroke="#9cbbff" strokeWidth="2"/>
            <rect x="9" y="9" width="89" height="22" rx="5" fill="#0a1935"/>
            <path d="M21 16V24M32 16V24M43 16V24M54 16V24M65 16V24M76 16V24M87 16V24" stroke="#5c7fb3" strokeWidth="4" strokeLinecap="round"/>
            <circle cx="119" cy="20" r="5" fill="#feb84a"/>
            <circle cx="140" cy="20" r="5" fill="#53f5ca"/>
        </g>)}
        {uploaded && <g className={styles.delivered}>
            <circle cx="475" cy="49" r="26" fill="#29d6ae" stroke="#073654" strokeWidth="5"/>
            <path d="M463 49l9 9 15-18" fill="none" stroke="#043250" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/>
        </g>}
    </g>;
}

function Directory() {
    return <g>
        <path d="M377 168a42 42 0 0 1-8-83 55 55 0 0 1 105 5 39 39 0 0 1-9 78Z" fill="url(#wp-metal)" stroke="#e8f7ff" strokeWidth="3"/>
        <g stroke="#174389" strokeWidth="4" fill="none">
            <circle cx="420" cy="108" r="36"/><ellipse cx="420" cy="108" rx="15" ry="36"/>
            <path d="M384 108h72M390 89h60M390 127h60"/>
        </g>
    </g>;
}

function Phone({ online }: { online: boolean }) {
    return <g>
        <rect x="647" y="12" width="106" height="182" rx="21" fill="#0b1831" stroke="url(#wp-metal)" strokeWidth="5"/>
        <rect x="655" y="21" width="90" height="164" rx="14" fill="url(#wp-screen)"/>
        <rect x="682" y="24" width="36" height="7" rx="4" fill="#0b1831"/>
        <rect x="682" y="174" width="36" height="4" rx="2" fill="#c9efff"/>
        {online ? <g transform="translate(657 48)"><g className={styles.delivered}><Notice/></g></g> :
            <g stroke="#95ffff" fill="none" strokeWidth="7" strokeLinecap="round">
                <path d="M671 94Q700 68 729 94M681 105Q700 88 719 105M691 116Q700 108 709 116"/>
                <circle cx="700" cy="127" r="2"/>
            </g>}
    </g>;
}

function Transfer({ from, to, query = false, delay = false }: { from: number; to: number; query?: boolean; delay?: boolean }) {
    const y = delay ? 151 : 90;
    const color = query ? '#ffd27a' : '#5ef6d4';
    return <g transform={'translate(' + from + ' ' + y + ') scale(' + (to < from ? -1 : 1) + ' 1)'}>
        <g transform={'scale(' + Math.abs(to - from) / 120 + ' 1)'}>
            <path d="M0 0H115M102 -13L115 0 102 13" stroke={color} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
            <g className={delay ? styles.reply : styles.packet}>
                <rect x="-19" y="-18" width="38" height="36" rx="7" fill={color} stroke="#0a1935" strokeWidth="3"/>
                {query ? <path d="M-10 -6L0 2 10 -6" fill="none" stroke="#71430e" strokeWidth="5" strokeLinecap="round"/> :
                    <path d="M-9 -6H9M-9 5H3" stroke="#07504c" strokeWidth="5" strokeLinecap="round"/>}
            </g>
        </g>
    </g>;
}

export function PublishingScene({ step }: { step: number }) {
    const dns = step === 2;
    return <div aria-hidden="true" className={styles.scene}>
        <svg viewBox="0 0 840 218" fill="none" width="840" height="218">
            <defs>
                <linearGradient id="wp-metal" x2="0" y2="1">
                    <stop stopColor="#f9fbff"/><stop offset="1" stopColor="#86acd9"/>
                </linearGradient>
                <linearGradient id="wp-rack" x2="0" y2="1">
                    <stop stopColor="#416aab"/><stop offset="1" stopColor="#173161"/>
                </linearGradient>
                <linearGradient id="wp-screen" x2="1" y2="1">
                    <stop stopColor="#285096"/><stop offset="1" stopColor="#15265b"/>
                </linearGradient>
                <radialGradient id="wp-halo">
                    <stop stopColor="#1ee9cc" stopOpacity=".48"/><stop offset="1" stopColor="#1ee9cc" stopOpacity="0"/>
                </radialGradient>
            </defs>
            <ellipse cx={[140,420,420,420,700][step]} cy="114" rx="154" ry="124" fill="url(#wp-halo)"/>
            {[140,420,700].map(x => <ellipse key={x} cx={x} cy="190" rx={x === 140 ? 128 : 90} ry="13" fill="#060f27" opacity=".55"/>)}
            <path d="M240 115H340M500 115H647" stroke="#7ab6e3" strokeWidth="4" strokeDasharray="5 11" opacity=".6"/>
            <Laptop/>
            {dns ? <Directory/> : <Server uploaded={step > 0}/>}
            <Phone online={step === 4}/>
            {step === 1 && <Transfer from={246} to={335}/>}
            {(dns || step === 3) && <Transfer from={638} to={513} query/>}
            {dns && <Transfer from={513} to={638} delay/>}
            {step === 4 && <Transfer from={510} to={638}/>}
        </svg>
        <div className={styles.labels}>
            <span>लैपटॉप</span><span>{dns ? 'DNS' : 'वेब सर्वर'}</span><span>दोस्त का फ़ोन</span>
        </div>
    </div>;
}
