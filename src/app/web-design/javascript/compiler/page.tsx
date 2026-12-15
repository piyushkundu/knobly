import Link from 'next/link';
import Playground from '@/components/javascript-course/Playground';
import { base } from '@/lib/javascript-course';

export default function Compiler() {
    return <main className="sc-main">
        <Link className="sc-back" href={base}>← Course overview</Link>
        <h1>JavaScript Compiler</h1>
        <p>Write HTML and JavaScript below, then run your code. Alerts appear in the console. Use sample values for prompts.</p>
        <Playground standalone source={'const message = "Hello, JavaScript!";\nconsole.log(message);'}/>
        <Link className="sc-secondary" href="/html/compiler">Open the full HTML, CSS &amp; JS compiler</Link>
    </main>;
}
