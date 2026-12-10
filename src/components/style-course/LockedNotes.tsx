import { FileText, LockKeyhole } from 'lucide-react';

export default function LockedNotes({ full=false, notesUrl }: {full?:boolean; notesUrl?:string}) {
    const Title=full?'h1':'h2';
    if (notesUrl) {
        return <section className={full?'sc-card sc-notes-locked is-full':'sc-card sc-notes-locked'} aria-label="CSS handwritten notes">
            <div className="sc-notes-lock-icon"><FileText aria-hidden="true" size={26}/></div>
            <div><Title>Handwritten Notes</Title><p>Read the CSS handwritten notes for Chapter 4.</p></div>
            <a className="sc-primary" href={notesUrl} target="_blank" rel="noopener noreferrer">Open PDF <FileText aria-hidden="true" size={16}/></a>
        </section>;
    }
    return <section className={full?'sc-card sc-notes-locked is-full':'sc-card sc-notes-locked'} aria-label="Handwritten notes coming soon">
        <span className="sc-notes-lock-icon"><LockKeyhole size={full?31:22}/></span>
        <div><span className="sc-coming-soon">Coming Soon</span><Title>Handwritten Notes</Title><p>Notes abhi taiyar ho rahe hain. Tab tak illustrated lessons aur live examples se practice karein.</p></div>
        <button type="button" disabled><LockKeyhole size={14}/>Locked for now</button>
    </section>;
}
