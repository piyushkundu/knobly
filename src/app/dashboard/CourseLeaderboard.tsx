'use client';

import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { Award, Flame, Trophy, Zap } from 'lucide-react';
import { LEARNING_COURSE_LABELS, type LearningCourse } from '@/lib/learning-courses';
import CccLeaderboard from './CccLeaderboard';
import type { LeaderRow } from './useDashboard';
import styles from './dashboard.module.css';
import cccStyles from './ccc-dashboard.module.css';

type WeeklyScore = {
    score: number;
    days: string[];
    rank?: number;
    streak?: number;
};

type WeeklyRank = WeeklyScore & {
    id: string;
    name: string;
};

type CourseLeaderboardProps = {
    course: LearningCourse;
    user: User;
    rows: LeaderRow[];
    ownRank: LeaderRow | null;
    getRankForPoints: (points: number, isLegend?: boolean) => { name: string; icon: string };
    weekly?: WeeklyRank[];
    ownWeekly?: WeeklyScore;
    streak?: number;
    weeklyLoading?: boolean;
    weeklyError?: string;
    onWeeklyRetry?: () => void;
};

function WeeklyStats({ days, streak }: { days: number; streak?: number }) {
    return <span className={styles.weeklyRankStats}>
        <span>{days} practice {days === 1 ? 'day' : 'days'}</span>
        {streak !== undefined && <span><Flame size={11} aria-hidden="true" />{streak} day streak</span>}
    </span>;
}

function WeeklyLeaderboard({ course, uid, weekly = [], ownWeekly, streak, loading, error, onRetry }: {
    course: LearningCourse;
    uid: string;
    weekly?: WeeklyRank[];
    ownWeekly?: WeeklyScore;
    streak?: number;
    loading?: boolean;
    error?: string;
    onRetry?: () => void;
}) {
    if (loading) return <div role="status" className="kl-rank-state"><span>Loading weekly ranks…</span><div aria-hidden="true" className="kl-rank-lines">{[1,2,3,4].map(n=><div key={n}><i className="kl-value"/><i className="kl-value"/><i className="kl-value"/></div>)}</div></div>;
    if (error) return <p className={styles.empty} role="alert">Weekly ranks could not load. {onRetry && <button type="button" className={cccStyles.rankButton} onClick={onRetry}>Retry</button>}</p>;
    const ownListed = weekly.find(row => row.id === uid);
    const own = ownWeekly ?? ownListed;
    const ownPosition = own?.rank ?? ownListed?.rank;

    return <>
        <div className={cccStyles.yourRank}>
            <Award size={17} aria-hidden="true" />
            <div>
                <strong>{ownPosition ? 'My weekly rank #' + ownPosition : 'My weekly rank'}</strong>
                {own?.days.length ? <>
                    <small>{own.score} correct answers</small>
                    <WeeklyStats days={own.days.length} streak={streak ?? own.streak} />
                </> : <small>Complete a Daily 10 set this week to join.</small>}
            </div>
        </div>
        {weekly.length ? <ol className={styles.leaderList} aria-label={LEARNING_COURSE_LABELS[course] + ' weekly practice rankings'}>
            {weekly.map((row, index) => {
                const position = row.rank ?? index + 1;
                const isYou = row.id === uid;
                return (
                    <li key={row.id} className={styles.leaderEntry} data-place={position <= 3 ? position : undefined} data-you={isYou || undefined}>
                        <div className={styles.leaderAvatar} aria-hidden="true">
                            <span><Flame size={19}/></span>
                            {position <= 3 && <b>{['🥇', '🥈', '🥉'][position - 1]}</b>}
                        </div>
                        <div className={styles.leaderIdentity}>
                            <strong>{row.name}{isYou && <span className={styles.youBadge}>YOU</span>}</strong>
                            <WeeklyStats days={row.days.length} streak={isYou ? streak ?? row.streak : row.streak}/>
                        </div>
                        <div className={styles.leaderScore}><strong><Zap size={12} aria-hidden="true"/>{row.score}</strong><small>correct</small></div>
                        <span className={styles.leaderPosition} aria-label={'Rank ' + position}>#{position}</span>
                    </li>
                );
            })}
        </ol> : <p className={styles.empty}>No Daily 10 scores for this course yet this week.</p>}
    </>;
}

function OLevelExamRanks({ user, rows, ownRank, getRankForPoints }: Pick<CourseLeaderboardProps, 'user' | 'rows' | 'ownRank' | 'getRankForPoints'>) {
    const myRank = ownRank?.user_id === user.uid ? ownRank : null;
    return (
        <>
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
        </>
    );
}

export default function CourseLeaderboard({ course, user, rows, ownRank, getRankForPoints, weekly, ownWeekly, streak, weeklyLoading, weeklyError, onWeeklyRetry }: CourseLeaderboardProps) {
    const [league, setLeague] = useState<'exam' | 'weekly'>('exam');
    useEffect(()=>{
        if(typeof location!=='undefined' && location.hash==='#weekly'){
            setLeague('weekly');
            document.getElementById('weekly')?.scrollIntoView();
        }
    },[]);
    const ccc = course === 'ccc';
    const label = LEARNING_COURSE_LABELS[course];
    const boardId = ccc ? 'ccc-leaderboard' : 'leaderboard';
    const titleId = boardId + '-title';
    return (
        <section id={boardId} className={styles.card + ' ' + styles.leaderboardCard + (ccc ? ' ' + styles.cccCourseBoard : '')} aria-labelledby={titleId}>
            <header className={styles.leaderboardHeader}>
                <div className={styles.trophyTile}><Trophy size={25} aria-hidden="true" /></div>
                <h2 id={titleId}>{label} Leaderboard</h2>
            </header>
            <div className={styles.leaderboardBody}>
                <div className={styles.leagueTabs} role="group" aria-label={label + ' ranking period'}>
                    <button type="button" aria-pressed={league === 'exam'} onClick={() => setLeague('exam')}>Exam ranks</button>
                    <button type="button" aria-pressed={league === 'weekly'} onClick={() => setLeague('weekly')}>This week</button>
                </div>
                <p className={styles.caption}>{league === 'weekly' ? 'Daily 10 rankings use correct answers from this week.' : ccc ? 'The best score from each CCC test counts toward your rank.' : 'Ranks use exam points earned on first completed attempts.'}</p>
                {league === 'weekly' ? <WeeklyLeaderboard course={course} uid={user.uid} weekly={weekly} ownWeekly={ownWeekly} streak={streak} loading={weeklyLoading} error={weeklyError} onRetry={onWeeklyRetry}/>
                    : ccc ? <CccLeaderboard user={user} embedded /> : <OLevelExamRanks user={user} rows={rows} ownRank={ownRank} getRankForPoints={getRankForPoints}/>}
            </div>
        </section>
    );
}
