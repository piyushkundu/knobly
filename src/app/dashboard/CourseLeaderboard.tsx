'use client';

import type { User } from 'firebase/auth';
import { Award, Trophy, Zap } from 'lucide-react';
import type { LearningCourse } from '@/lib/learning-courses';
import CccLeaderboard from './CccLeaderboard';
import type { LeaderRow } from './useDashboard';
import styles from './dashboard.module.css';
import cccStyles from './ccc-dashboard.module.css';

type CourseLeaderboardProps = {
    course: LearningCourse;
    user: User;
    rows: LeaderRow[];
    ownRank: LeaderRow | null;
    getRankForPoints: (points: number, isLegend?: boolean) => { name: string; icon: string };
};

export default function CourseLeaderboard({ course, user, rows, ownRank, getRankForPoints }: CourseLeaderboardProps) {
    if (course === 'ccc') return <CccLeaderboard user={user} />;

    const myRank = ownRank?.user_id === user.uid ? ownRank : null;
    return (
        <section id="leaderboard" className={styles.card + ' ' + styles.leaderboardCard} aria-labelledby="olevel-leaderboard-title">
            <header className={styles.leaderboardHeader}>
                <div className={styles.trophyTile}><Trophy size={25} aria-hidden="true" /></div>
                <h2 id="olevel-leaderboard-title">O Level Leaderboard</h2>
            </header>
            <div className={styles.leaderboardBody}>
                <div className={cccStyles.yourRank}>
                    <Award size={17} aria-hidden="true" />
                    <div>
                        <strong>{myRank ? 'My rank #' + myRank.track_rank : 'My rank'}</strong>
                        <small>{myRank ? myRank.total_xp + ' exam points' : 'No rank yet'}</small>
                    </div>
                </div>
                {rows.length > 0 ? (
                    <ol className={styles.leaderList} aria-label="O Level exam rankings">
                        {rows.slice(0, 10).map(row => {
                            const position = row.track_rank;
                            const rank = getRankForPoints(row.total_xp, position === 1 && row.total_xp >= 800);
                            const isYou = row.user_id === user.uid;
                            return (
                                <li key={row.id} className={styles.leaderEntry} data-place={position <= 3 ? position : undefined} data-you={isYou || undefined}>
                                    <div className={styles.leaderAvatar} aria-hidden="true">
                                        <span>{rank.icon}</span>
                                        {position <= 3 && <b>{['🥇', '🥈', '🥉'][position - 1]}</b>}
                                    </div>
                                    <div className={styles.leaderIdentity}>
                                        <strong>{row.full_name}{isYou && <span className={styles.youBadge}>YOU</span>}</strong>
                                        <small>{rank.name}</small>
                                    </div>
                                    <div className={styles.leaderScore}><strong><Zap size={12} aria-hidden="true" />{row.total_xp}</strong><small>points</small></div>
                                    <span className={styles.leaderPosition} aria-label={'Rank ' + position}>#{position}</span>
                                </li>
                            );
                        })}
                    </ol>
                ) : <p className={styles.empty}>Your class rankings will appear here.</p>}
            </div>
        </section>
    );
}
