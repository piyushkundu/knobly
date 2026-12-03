'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import type { LearningCourse, LearningSubject } from '@/lib/learning-courses';
import type { DailyBooks, PracticeQuestion, PracticeSession } from '@/lib/learning-practice';
export type StudentSession = Omit<PracticeSession, 'questions'> & {
    questions: (Omit<PracticeQuestion, 'correctOptionId'> & { correctOptionId?: string })[];
    localPreview?: boolean;
};
export interface DailyPracticeSettings {
    books: DailyBooks;
    bookOptions: { id: LearningSubject; label: string; count: number }[];
    todayBooks: DailyBooks | null;
    localPreview?: boolean;
}

export interface DailyShortage {
    needsQuestions: true;
    course: LearningCourse;
    books?: DailyBooks;
    available: number;
    required: number;
    localPreview?: boolean;
}

export type PracticeStartReply = StudentSession | DailyShortage | {
    preparing: true;
    analysed: number;
    remaining: number;
};

export interface LearningOverview {
    day: string; week: string; weeklyGoal: number; bookmarks: string[]; streak: number; completedDays: string[];
    wrongCount: number; analysedAttempts: number; analysedAt: string | null;
    topics: { topic: string; testId: string; category: string; seen: number; wrong: number; correct: number; accuracy: number }[];
    course?: LearningCourse;
    dailyBooks?: DailyBooks;
    localPreview?: boolean;
    daily: { id: string; status: string; total: number; answered: number; score?: number; books?: DailyBooks } | null;
    recent: { id: string; kind: string; day: string; status: string; score?: number; total: number; answered: number; createdAt: string; course?: LearningCourse }[];
    weekly: { id: string; name: string; score: number; days: string[]; rank?: number }[];
    ownWeekly: { score: number; days: string[]; rank?: number };
}
export async function practiceRequest<T>(user: User, body?: Record<string, unknown>, search?: URLSearchParams): Promise<T> {
    const token = await user.getIdToken();
    const response = await fetch(search ? '/api/practice?' + search.toString() : '/api/practice', { method: body ? 'POST' : 'GET', cache: 'no-store',
        headers: { Authorization: 'Bearer ' + token, ...(body ? { 'Content-Type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
    const data = await response.json();
    if (!response.ok) throw Error(data.error || 'Please try again.');
    return data as T;
}
export function useLearning(user: User | null, course?: LearningCourse) {
    const [stored, setStored] = useState<{ key: string; value: LearningOverview } | null>(null);
    const [request, setRequest] = useState({ key: '', loading: false, error: '' });
    const key = user ? user.uid + ':' + (course ?? 'all') : '';
    const currentKey = useRef(key);
    currentKey.current = key;
    const version = useRef(0);
    const setData = useCallback((value: LearningOverview) => {
        if (key && currentKey.current === key) setStored({ key, value });
    }, [key]);
    const refresh = useCallback(async () => {
        if (!user || currentKey.current !== key) return;
        const requestVersion = ++version.current;
        const isCurrent = () => currentKey.current === key && version.current === requestVersion;
        setRequest({ key, loading: true, error: '' });
        try {
            const value = await practiceRequest<LearningOverview>(user, undefined, course ? new URLSearchParams({ course }) : undefined);
            if (!isCurrent()) return;
            setData(value);
            setRequest({ key, loading: false, error: '' });
        } catch (err) {
            if (isCurrent()) setRequest({ key, loading: false, error: err instanceof Error ? err.message : 'Progress could not be loaded.' });
        }
    }, [user, course, key, setData]);
    useEffect(() => {
        if (user) void refresh();
        else setStored(null);
        return () => { version.current++; };
    }, [user, refresh]);
    const data = stored?.key === key ? stored.value : null;
    const loading = request.key === key ? request.loading : Boolean(user);
    const error = request.key === key ? request.error : '';
    return { data, loading, error, refresh, setData };
}
