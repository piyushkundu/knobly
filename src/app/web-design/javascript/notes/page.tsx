import Link from 'next/link';
import {base, chapters} from '@/lib/javascript-course';

export default function Notes() {
    return <main className="sc-main">
        <Link href={base} className="sc-back">← Course overview</Link>
        <h1>JavaScript Revision Notes</h1>
        <div className="sc-chapter-grid">
            {chapters.map(({id, title, note}, i) => <Link className="sc-card js-note" href={base + '/learn/' + id} key={id} prefetch={false}>
                <h2>{i+1}. {title}</h2><p lang="hi">{note}</p><span className="sc-back">Read chapter →</span>
            </Link>)}
        </div>
    </main>;
}
