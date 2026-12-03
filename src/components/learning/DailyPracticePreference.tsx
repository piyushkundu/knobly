'use client';

import { useId, useState } from 'react';
import { BookOpen, SlidersHorizontal } from 'lucide-react';
import type { User } from 'firebase/auth';
import { OLE_LEVEL_SUBJECTS } from '@/lib/learning-courses';
import { DEFAULT_DAILY_BOOKS, type DailyBooks } from '@/lib/learning-practice';
import { practiceRequest, type DailyPracticeSettings } from './useLearning';
import styles from './daily-preference.module.css';

type Props = {
    user: User | null;
    books?: DailyBooks;
    todayBooks?: DailyBooks;
    onSaved?: (books: DailyBooks, lockedForToday: boolean) => void;
};

function sameBooks(left: DailyBooks, right: DailyBooks) {
    return left.length === right.length && left.every(book => right.includes(book));
}

export function dailyBooksLabel(books: DailyBooks) {
    const labels = OLE_LEVEL_SUBJECTS.filter(book => books.includes(book.id)).map(book => book.label);
    return labels.length ? labels.join(' · ') : 'O Level';
}

function BookEditor({ user, books, todayBooks, onSaved }: Omit<Props, 'user'> & { user: User }) {
    const editorId = useId();
    const [expanded, setExpanded] = useState(false);
    const [settings, setSettings] = useState<DailyPracticeSettings | null>(null);
    const [selected, setSelected] = useState<DailyBooks>(DEFAULT_DAILY_BOOKS);
    const [latest, setLatest] = useState<DailyBooks | null>(null);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [status, setStatus] = useState('');
    const saved = latest ?? books;
    const today = settings?.todayBooks ?? todayBooks;
    const changed = saved && today && !sameBooks(saved, today);
    const total = settings?.bookOptions.reduce((sum, book) => sum + (selected.includes(book.id) ? book.count : 0), 0);
    const canSave = Boolean(settings && selected.length && !sameBooks(settings.books, selected));

    async function open() {
        setExpanded(true);
        setLoading(true);
        setError('');
        setStatus('');
        try {
            const current = await practiceRequest<DailyPracticeSettings>(user, undefined, new URLSearchParams({
                dailyOptions: '1', course: 'olevel',
            }));
            setSettings(current);
            setSelected(current.books);
            setLatest(current.books);
        } catch (err) {
            setSettings(null);
            setError(err instanceof Error ? err.message : 'Could not load your O Level books.');
        } finally {
            setLoading(false);
        }
    }

    async function save() {
        setSaving(true);
        setError('');
        try {
            const result = await practiceRequest<{ books: DailyBooks; lockedForToday: boolean }>(
                user, { action: 'dailyBooks', course: 'olevel', books: selected },
            );
            setLatest(result.books);
            setExpanded(false);
            setStatus(result.lockedForToday ? 'Books saved for tomorrow.' : 'Books saved for your next set.');
            onSaved?.(result.books, result.lockedForToday);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Could not save your O Level books.');
        } finally {
            setSaving(false);
        }
    }

    return <div className={styles.panel}>
        <div className={styles.summary}>
            <div><small>Daily 10 books</small><strong>{saved ? dailyBooksLabel(saved) : 'Open to view your books'}</strong></div>
            <button type="button" className={styles.secondary} aria-expanded={expanded} aria-controls={editorId}
                disabled={saving || loading} onClick={() => expanded ? setExpanded(false) : void open()}>
                <SlidersHorizontal size={15} aria-hidden="true"/>{expanded ? 'Close' : 'Change books'}
            </button>
        </div>
        {changed && <p className={styles.status}>Today’s set · {dailyBooksLabel(today)}</p>}
        {status && <p role="status" className={styles.status}>{status}</p>}
        <div id={editorId} hidden={!expanded} className={styles.editor}>
            {loading && <p role="status" className={styles.status}>Loading your books…</p>}
            {error && <p role="alert" className={styles.error}>{error}</p>}
            {!loading && !settings && error && <button type="button" className={styles.secondary} onClick={() => void open()}>Retry</button>}
            {!loading && settings && <form onSubmit={event => { event.preventDefault(); if (canSave && !saving) void save(); }}>
                <fieldset disabled={saving} className={styles.fieldset}>
                    <legend className={styles.legend}><BookOpen size={14} aria-hidden="true"/>Choose one or more O Level books</legend>
                    <div className={styles.fields}>
                        {settings.bookOptions.map(book => {
                            const checked = selected.includes(book.id);
                            return <label key={book.id} className={styles.book}>
                                <input type="checkbox" checked={checked} onChange={event => {
                                    const next = event.target.checked ? [...selected, book.id] : selected.filter(id => id !== book.id);
                                    setSelected(next);
                                }}/>
                                <span>{book.label}</span>
                                <small>{book.count} {book.count === 1 ? 'question' : 'questions'}</small>
                            </label>;
                        })}
                    </div>
                    <p className={styles.status} aria-live="polite">{selected.length
                        ? `${total} available · ${total !== undefined && total < 10 ? 'Choose enough books to reach 10.' : 'Your questions come from the selected books.'}`
                        : 'Select at least one book.'}</p>
                    {today && <p className={styles.status}>Changes apply to tomorrow’s O Level set, India time.</p>}
                    {settings.localPreview && <p className={styles.status}>Local Daily 10 preview · Practice on this device/session</p>}
                    <button type="submit" className={styles.primary} disabled={!canSave || saving}>{saving ? 'Saving…' : 'Save books'}</button>
                </fieldset>
            </form>}
        </div>
    </div>;
}

export default function DailyPracticePreference({ user, ...props }: Props) {
    if (!user) return null;
    return <BookEditor key={user.uid} user={user} {...props}/>;
}
