import type { ReactNode } from 'react';

type Shape = 'page' | 'home' | 'videos' | 'film' | 'profile' | 'dashboard' | 'ranks' | 'news' | 'exam' | 'code' | 'courses' | 'notes';

const labels: Record<Shape, string> = {
    page: 'Loading page', home: 'Opening Knobly', videos: 'Opening Explore',
    film: 'Opening lesson', profile: 'Loading profile', dashboard: 'Loading your learning space',
    ranks: 'Loading results', news: 'Loading tech news', exam: 'Preparing questions',
    code: 'Preparing editor', courses: 'Loading courses', notes: 'Loading notes',
};

function Lines({ widths }: { widths: number[] }) {
    return <div className="kl-lines">{widths.map((width, i) =>
        <i key={i} style={{ width: width + '%' }} />
    )}</div>;
}

function Rows({ count }: { count: number }) {
    return <div className="kl-rows">{Array.from({ length: count }, (_, i) =>
        <div className="kl-row" key={i}><i className="kl-dot" />
            <Lines widths={[55 + (i % 3) * 9, 33]} /><i className="kl-chip" />
        </div>
    )}</div>;
}

function Grid({ images = false }: { images?: boolean }) {
    return <div className="kl-grid">{Array.from({ length: images ? 8 : 6 }, (_, i) =>
        <div key={i} className="kl-card">
            <i className={images ? 'kl-media' : 'kl-icon'} />
            <Lines widths={[i % 2 ? 74 : 89, 46]} />
        </div>
    )}</div>;
}

function Placeholder({ kind }: { kind: Shape }) {
    switch (kind) {
        case 'home': return <div className="kl-apps">{Array.from({ length: 12 }, (_, i) =>
            <div key={i}><i className="kl-dot" /><i className="kl-chip" /></div>
        )}</div>;
        case 'videos': return <><i className="kl-title" /><Grid images /></>;
        case 'film': return <><i className="kl-media" /><Lines widths={[60, 32]} /></>;
        case 'ranks': return <Rows count={4} />;
        case 'profile': return <><div className="kl-row"><i className="kl-dot" /><Lines widths={[45, 70]} /></div><Rows count={3} /></>;
        case 'dashboard': return <><i className="kl-title" /><i className="kl-banner" />
            <div className="kl-metrics">{[1,2,3,4].map(n => <Lines key={n} widths={[34, 80]} />)}</div>
            <Rows count={5} /></>;
        case 'news': return <><i className="kl-title" /><div className="kl-lead"><i className="kl-media" />
            <Lines widths={[48, 96, 80, 58]} /></div><Grid images /></>;
        case 'exam': return <><i className="kl-title" /><Lines widths={[96, 72]} />
            {[81, 68, 90, 64].map(width => <div className="kl-row" key={width}><i className="kl-dot" /><Lines widths={[width]} /></div>)}</>;
        case 'code': return <Lines widths={[49, 33, 62, 39, 53, 28, 72, 44, 20]} />;
        case 'courses': return <><i className="kl-title" /><Grid /></>;
        case 'notes': return <><i className="kl-title" /><Lines widths={[100, 96, 92, 70]} />
            <i className="kl-banner" /><Lines widths={[93, 98, 82, 53]} /></>;
        default: return <><i className="kl-title" /><Lines widths={[65, 46]} /><Rows count={4} /></>;
    }
}

// The status is announced once. Decorative blocks never enter the accessibility tree.
export default function LoadingView({ kind = 'page', label, full = false }: {
    kind?: Shape; label?: ReactNode; full?: boolean;
}) {
    return <div className="kl-loading" data-kind={kind} data-full={full} role="status">
        <span className="kl-status">{label ?? labels[kind]}</span>
        <div aria-hidden="true" className="kl-shapes"><Placeholder kind={kind} /></div>
    </div>;
}
