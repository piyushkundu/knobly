import Link from 'next/link';
import {base, practice} from '@/lib/javascript-course';
import LessonContent from '@/components/javascript-course/LessonContent';
import Playground from '@/components/javascript-course/Playground';

export default function Exercises() {
    return <main className="sc-main">
        <Link href={base} className="sc-back">← Course overview</Link>
        <h1>JavaScript Practice Exercises</h1>
        <p>Choose a question and try your answer in the editor below each set.
            <span className="js-hindi" lang="hi">कोई सवाल चुनें और हर सेट के नीचे दिए गए एडिटर में अपना कोड चलाएँ।</span>
        </p>
        <nav className="js-task-links" aria-label="Jump to practice set">
            {practice.map(({id, title}, index) => <a key={id} href={'#' + id}>
                {index + 1}. {title.replace(/^JavaScript /, '')}
            </a>)}
        </nav>
        {practice.map(({id, title, nodes}, index) => <section key={id} id={id} className="sc-card js-task">
            <div className="sc-kicker">Practice set {index+1}</div><h2>{title}</h2>
            <div className="sc-reading"><LessonContent nodes={nodes.filter(node => node.tag === 'practice')}/></div>
            <details><summary className="js-summary">Open practice editor <span lang="hi">· एडिटर खोलें</span></summary><Playground standalone source="// Write your answer here"/></details>
            <Link className="sc-back" href={base + '/learn/' + id} prefetch={false}>Review chapter →</Link>
        </section>)}
    </main>;
}
