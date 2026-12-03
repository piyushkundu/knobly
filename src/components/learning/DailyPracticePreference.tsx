'use client';

import { useId, useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import type { User } from 'firebase/auth';
import { dailyPreferenceLabel, MIXED_DAILY, sameDailyPreference, type DailyPreference, type DailyScopeOption } from '@/lib/learning-practice';
import { practiceRequest, type DailyPracticeSettings } from './useLearning';
import styles from './daily-preference.module.css';

type Props = {
    user: User | null;
    preference?: DailyPreference;
    todayPreference?: DailyPreference;
    onSaved?: (preference: DailyPreference, lockedForToday: boolean) => void;
};

function scopeKey(preference: DailyPreference) {
    return JSON.stringify([preference.mode, preference.course, preference.subject, preference.topic?.toLowerCase()]);
}

function focusLabel(preference: DailyPreference) {
    const name = dailyPreferenceLabel(preference);
    if (!preference.course || preference.mode === 'mixed' || preference.mode === 'course') return name;
    const parts = [dailyPreferenceLabel({ mode: 'course', course: preference.course })];
    if (preference.mode === 'topic' && preference.subject) {
        parts.push(dailyPreferenceLabel({ mode: 'subject', course: preference.course, subject: preference.subject }));
    }
    return [...new Set([...parts, name])].join(' · ');
}

function ScopeFields({ available, selected, onSelect, id }: {
    available: DailyScopeOption[];
    selected: DailyPreference;
    onSelect: (preference: DailyPreference) => void;
    id: string;
}) {
    const courses = available.filter(option => option.preference.mode === 'course');
    const subjects = available.filter(option => option.preference.mode === 'subject' &&
        option.preference.course === selected.course);
    const topics = available.filter(option => option.preference.mode === 'topic' &&
        option.preference.course === selected.course &&
        option.preference.subject === selected.subject);
    const selectedOption = available.find(option => sameDailyPreference(option.preference, selected));

    function selectCourse(value: string) {
        const option = courses.find(item => item.preference.course === value);
        onSelect(option?.preference ?? MIXED_DAILY);
    }

    function selectSubject(value: string) {
        const option = subjects.find(item => item.preference.subject === value);
        if (option) onSelect(option.preference);
        else selectCourse(selected.course ?? '');
    }

    function selectTopic(value: string) {
        const option = topics.find(item => scopeKey(item.preference) === value);
        if (option) onSelect(option.preference);
        else selectSubject(selected.subject ?? '');
    }

    return <div className={styles.fields}>
        <label htmlFor={id + '-course'}>
            Course
            <select id={id + '-course'} value={selected.course ?? ''} onChange={e => selectCourse(e.target.value)}>
                <option value="">Mixed · all active tests</option>
                {courses.map(option => <option key={option.preference.course} value={option.preference.course}>{option.label}</option>)}
                {selected.course && !courses.some(option => option.preference.course === selected.course) &&
                    <option value={selected.course}>{dailyPreferenceLabel({ mode: 'course', course: selected.course })} · unavailable</option>}
            </select>
        </label>
        {selected.course && (subjects.length > 0 || selected.subject) &&
            <label htmlFor={id + '-subject'}>
                Subject
                <select id={id + '-subject'} value={selected.subject ?? ''} onChange={e => selectSubject(e.target.value)}>
                    <option value="">All subjects</option>
                    {subjects.map(option => <option key={option.preference.subject} value={option.preference.subject}>{option.label}</option>)}
                    {selected.subject && !subjects.some(option => option.preference.subject === selected.subject) &&
                        <option value={selected.subject}>{dailyPreferenceLabel({ ...selected, mode: 'subject' })} · unavailable</option>}
                </select>
            </label>}
        {selected.course && (topics.length > 0 || selected.topic) &&
            <label htmlFor={id + '-topic'}>
                Topic
                <select id={id + '-topic'} value={selected.mode === 'topic' ? scopeKey(selected) : ''} onChange={e => selectTopic(e.target.value)}>
                    <option value="">All topics</option>
                    {topics.map(option => <option key={scopeKey(option.preference)} value={scopeKey(option.preference)}>{option.label}</option>)}
                    {selected.mode === 'topic' && !selectedOption &&
                        <option value={scopeKey(selected)}>{dailyPreferenceLabel(selected)} · unavailable</option>}
                </select>
            </label>}
        {selectedOption && <p className={styles.count} aria-live="polite">{selectedOption.count} available {selectedOption.count === 1 ? 'question' : 'questions'}</p>}
        {!selectedOption && selected.mode !== 'mixed' && <p className={styles.count} aria-live="polite">No active questions for this saved focus. Choose another focus to change it.</p>}
    </div>;
}

function PreferenceEditor({ user, preference, todayPreference, onSaved }: Omit<Props, 'user'> & { user: User }) {
    const editorId = useId();
    const [expanded, setExpanded] = useState(false);
    const [data, setData] = useState<DailyPracticeSettings | null>(null);
    const [selected, setSelected] = useState<DailyPreference>(MIXED_DAILY);
    const [latest, setLatest] = useState<DailyPreference | null>(null);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [status, setStatus] = useState('');
    const saved = latest ?? preference;
    const today = data?.today ?? todayPreference;
    const showToday = saved && today && !sameDailyPreference(saved, today);

    async function open() {
        setExpanded(true);
        setLoading(true);
        setError('');
        setStatus('');
        try {
            const current = await practiceRequest<DailyPracticeSettings>(user, undefined, new URLSearchParams({ dailyOptions: '1' }));
            setData(current);
            setSelected(current.preference);
            setLatest(current.preference);
        } catch (err) {
            setData(null);
            setError(err instanceof Error ? err.message : 'Daily 10 choices could not be loaded.');
        } finally {
            setLoading(false);
        }
    }

    async function save() {
        setSaving(true);
        setError('');
        try {
            const result = await practiceRequest<{ preference: DailyPreference; lockedForToday: boolean }>(
                user, { action: 'dailyPreference', preference: selected },
            );
            setLatest(result.preference);
            setExpanded(false);
            setStatus(result.lockedForToday ? 'Saved for tomorrow. Today’s set stays as it is.' : 'Focus saved for your next set.');
            onSaved?.(result.preference, result.lockedForToday);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Your focus could not be saved.');
        } finally {
            setSaving(false);
        }
    }

    const canSave = Boolean(data && !sameDailyPreference(data.preference, selected) &&
        (selected.mode === 'mixed' || data.options.some(option => option.count > 0 && sameDailyPreference(option.preference, selected))));

    return <div className={styles.panel}>
        <div className={styles.summary}>
            <div><small>Daily 10 focus</small><strong>{saved ? focusLabel(saved) : 'Open to view your saved focus'}</strong></div>
            <button type="button" className={styles.secondary} aria-expanded={expanded} aria-controls={editorId}
                disabled={saving || loading} onClick={() => {
                    if (expanded) setExpanded(false);
                    else void open();
                }}>
                <SlidersHorizontal size={15} aria-hidden="true"/>{expanded ? 'Close' : 'Change focus'}
            </button>
        </div>
        {showToday && <p className={styles.status}>Today’s set · {focusLabel(today)}</p>}
        {status && <p role="status" className={styles.status}>{status}</p>}
        <div id={editorId} hidden={!expanded} className={styles.editor}>
            {loading && <p role="status" className={styles.status}>Finding available questions…</p>}
            {error && <p role="alert" className={styles.error}>{error}</p>}
            {!loading && !data && error && <button type="button" className={styles.secondary} onClick={() => void open()}>Retry</button>}
            {!loading && data && <form onSubmit={event => { event.preventDefault(); if (canSave && !saving) void save(); }}>
                <fieldset disabled={saving} className={styles.fieldset}>
                    <legend className={styles.srOnly}>Choose a Daily 10 focus</legend>
                    <ScopeFields id={editorId} available={data.options} selected={selected} onSelect={setSelected}/>
                    {today && <p className={styles.status}>Today’s set is ready. Any new focus starts tomorrow, India time.</p>}
                    <button type="submit" className={styles.primary} disabled={!canSave || saving}>{saving ? 'Saving…' : 'Save focus'}</button>
                </fieldset>
            </form>}
        </div>
    </div>;
}

export default function DailyPracticePreference({ user, ...props }: Props) {
    if (!user) return null;
    return <PreferenceEditor key={user.uid} user={user} {...props}/>;
}
