'use client';

import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { ArrowDown, Award, Trophy } from 'lucide-react';
import { CCC_TESTS, CCC_TOTAL_MARKS } from '@/lib/ccc-catalog';
import styles from './ccc-dashboard.module.css';

interface RankEntry {
    rank: number;
    name: string;
    score: number;
    completed: number;
    isYou: boolean;
}

interface RankPage {
    entries: RankEntry[];
    nextCursor: string | null;
    yourEntry: RankEntry | null;
    preview?: boolean;
}

async function fetchRanks(user: User, cursor: string | null, signal: AbortSignal): Promise<RankPage> {
    const token = await user.getIdToken();
    const url = cursor ? '/api/ccc/leaderboard?cursor=' + encodeURIComponent(cursor) : '/api/ccc/leaderboard';
    const response = await fetch(url, {
        headers: { Authorization: 'Bearer ' + token },
        cache: 'no-store',
        signal,
    });
    if (!response.ok) throw new Error('Unable to load CCC ranks.');
    return response.json();
}

function RankRow({ entry }: { entry: RankEntry }) {
    return (
        <li className={styles.rankRow} data-you={entry.isYou || undefined} data-place={entry.rank <= 3 ? entry.rank : undefined}>
            <span className={styles.position} aria-label={'Rank ' + entry.rank}>
                {entry.rank <= 3 && <Award size={13} aria-hidden="true" />}
                #{entry.rank}
            </span>
            <div className={styles.identity}>
                <strong>{entry.name}{entry.isYou && <span className={styles.you}>You</span>}</strong>
                <small>{entry.completed} of {CCC_TESTS.length} tests completed</small>
            </div>
            <span className={styles.score}><strong>{entry.score}</strong><small> / {CCC_TOTAL_MARKS}</small></span>
        </li>
    );
}

function CccRanks({ user, embedded = false }: { user: User; embedded?: boolean }) {
    const [pages, setPages] = useState<RankPage[]>([]);
    const [request, setRequest] = useState<{ cursor: string | null }>({ cursor: null });
    const [loading, setLoading] = useState(true);
    const [hasError, setHasError] = useState(false);

    useEffect(() => {
        const controller = new AbortController();
        void fetchRanks(user, request.cursor, controller.signal).then(page => {
            if (controller.signal.aborted) return;
            setPages(previous => request.cursor ? [...previous, page] : [page]);
            setLoading(false);
        }).catch(() => {
            if (controller.signal.aborted) return;
            setHasError(true);
            setLoading(false);
        });
        return () => controller.abort();
    }, [request, user]);

    function load(cursor: string | null) {
        setHasError(false);
        setLoading(true);
        setRequest({ cursor });
    }

    const latestPage = pages[pages.length - 1];
    const entries = pages.flatMap(page => page.entries);
    const nextCursor = latestPage?.nextCursor;
    const yourEntry = latestPage?.yourEntry;

    return (
        <div className={styles.ranks} data-embedded={embedded || undefined}>
            {latestPage?.preview && <p className={styles.status}>Local preview rankings</p>}
            {latestPage && (
                <div className={styles.yourRank}>
                    <Award size={17} aria-hidden="true" />
                    <div>
                        <strong>{yourEntry ? 'Your CCC rank is #' + yourEntry.rank : 'My rank'}</strong>
                        <small>{yourEntry ? yourEntry.score + '/' + CCC_TOTAL_MARKS + ' points · ' + yourEntry.completed + '/' + CCC_TESTS.length + ' tests completed' : 'No rank yet'}</small>
                    </div>
                </div>
            )}
            {entries.length > 0 && (
                <ol className={styles.rankList} aria-label="CCC student rankings">
                    {entries.map((entry, index) => <RankRow key={entry.rank + '-' + index} entry={entry} />)}
                </ol>
            )}
            {loading && !latestPage && <div role="status" className="kl-rank-state"><span>Loading CCC ranks…</span><div aria-hidden="true" className="kl-rank-lines">{[1,2,3,4].map(n=><div key={n}><i className="kl-value"/><i className="kl-value"/><i className="kl-value"/></div>)}</div></div>}
            {hasError && (
                <div className={styles.status} role="alert">
                    CCC ranks could not load.
                    <button type="button" className={styles.rankButton} onClick={() => load(request.cursor)}>Retry</button>
                </div>
            )}
            {!loading && !hasError && entries.length === 0 && <p className={styles.status}>Finish a CCC test to join the leaderboard.</p>}
            {!hasError && nextCursor && (
                <button type="button" className={styles.rankButton} disabled={loading} onClick={() => load(nextCursor)}>
                    {loading ? 'Loading more students…' : 'Show more students'} <ArrowDown size={15} aria-hidden="true" />
                </button>
            )}
        </div>
    );
}

export default function CccLeaderboard({ user, embedded = false }: { user: User; embedded?: boolean }) {
    if (embedded) return <CccRanks key={user.uid} user={user} embedded />;
    return (
        <section id="ccc-leaderboard" className={styles.board} aria-labelledby="ccc-leaderboard-title">
            <header className={styles.boardHeader}>
                <span className={styles.trophy}><Trophy size={22} aria-hidden="true" /></span>
                <div>
                    <h2 id="ccc-leaderboard-title">CCC Leaderboard</h2>
                    <p>The best score from each CCC test counts toward your rank.</p>
                </div>
            </header>
            <CccRanks key={user.uid} user={user} />
        </section>
    );
}
