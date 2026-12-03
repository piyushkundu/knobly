import { NextRequest, NextResponse } from 'next/server';
import { getAdminAuth } from '@/lib/firebase-admin';
import { getCccPreviewAuth, isCccLocalPreview } from '@/lib/ccc-local-preview';
import type { LearningCourse } from '@/lib/learning-courses';
import { parseDailyBooks } from '@/lib/learning-practice';
import { practiceLocalPreview } from '@/lib/practice-local-preview';
import {
    getDailyOptions, getPracticeSession, InvalidDailyPreference, learningOverview, questionPool, setDailyBooks,
    setDailyPreference, setLearningPreference, startPractice, syncExamLearning, updatePractice,
} from '@/lib/learning-practice-server';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const reply = (data: unknown, status = 200) => NextResponse.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } });
const invalidTokens = new Set([
    'auth/argument-error', 'auth/invalid-argument', 'auth/invalid-id-token', 'auth/id-token-expired',
    'auth/id-token-revoked', 'auth/user-disabled', 'auth/user-not-found',
]);

function courseFor(value: unknown): LearningCourse | undefined {
    if (value === 'ccc' || value === 'olevel') return value;
    if (value == null) return undefined;
    throw new InvalidDailyPreference('Choose CCC or O Level.');
}

async function authenticate(req: NextRequest) {
    const token = req.headers.get('authorization')?.match(/^Bearer (.+)$/)?.[1];
    if (!token) return { response: reply({ error: 'Please sign in again.' }, 401) };
    try {
        const local = isCccLocalPreview(req);
        const auth = local ? getCccPreviewAuth() : getAdminAuth();
        const user = await auth.verifyIdToken(token);
        return { user, local: local ? practiceLocalPreview(user.uid, user.name || 'Student', token) : null };
    } catch (error) {
        if (error && typeof error === 'object' && 'code' in error && invalidTokens.has(String(error.code))) {
            return { response: reply({ error: 'Please sign in again.' }, 401) };
        }
        console.error('[practice authentication]', error);
        return { response: reply({ error: 'Daily practice is temporarily unavailable. Please try again later.' }, 503) };
    }
}

export async function GET(req: NextRequest) {
    const auth = await authenticate(req);
    if (auth.response) return auth.response;
    const { user, local } = auth;
    try {
        const query = req.nextUrl.searchParams;
        const course = courseFor(query.get('course'));
        const id = query.get('session');
        if (id !== null) {
            if (!/^[a-zA-Z0-9_-]{1,100}$/.test(id)) return reply({ error: 'Invalid practice session.' }, 400);
            const session = local ? local.review(id) : await getPracticeSession(user.uid, id);
            const matchesCourse = !course || !session?.course || session.course === course;
            if (!matchesCourse || session?.status !== 'completed') return reply({ error: 'Completed practice could not be found.' }, 404);
            return reply(session);
        }
        if (query.get('dailyOptions') === '1') {
            return reply(local ? await local.options(course) : await getDailyOptions(user.uid, course));
        }
        return reply(local ? await local.overview(course) : await learningOverview(user.uid, course));
    } catch (error) {
        if (error instanceof InvalidDailyPreference) return reply({ error: error.message }, 400);
        if (error instanceof Error && error.message === 'Practice session not found') {
            return reply({ error: 'Completed practice could not be found.' }, 404);
        }
        console.error('[practice overview]', error);
        return reply({ error: 'Learning progress could not be loaded. Please try again.' }, 503);
    }
}

export async function POST(req: NextRequest) {
    const auth = await authenticate(req);
    if (auth.response) return auth.response;
    const { user, local } = auth;
    try {
        const raw = await req.text();
        if (raw.length > 30_000) return reply({ error: 'Request too large' }, 413);
        const body = JSON.parse(raw);
        const course = courseFor(body.course);
        if (body.action === 'start' && ['daily', 'wrong', 'bookmarks'].includes(body.kind)) {
            return reply(local ? await local.start(body.kind, course) : await startPractice(user.uid, body.kind, body.fallback, course));
        }
        if (body.action === 'dailyBooks' || body.action === 'dailyPreference') {
            if (course === 'ccc' || (course && body.action === 'dailyPreference')) {
                return reply({ error: 'CCC Daily 10 always uses questions from CCC tests. O Level preferences use book selection.' }, 400);
            }
            try {
                if (body.action === 'dailyBooks') {
                    const books = parseDailyBooks(body.books);
                    if (!books) return reply({ error: 'Choose at least one O Level book.' }, 400);
                    return reply(local ? local.setBooks(books) : await setDailyBooks(user.uid, books));
                }
                if (local) return reply({ error: 'Choose books from the O Level dashboard.' }, 400);
                return reply(await setDailyPreference(user.uid, body.preference));
            } catch (error) {
                if (error instanceof InvalidDailyPreference) return reply({ error: error.message }, 400);
                console.error('[daily preference]', error);
                return reply({ error: 'Your Daily 10 focus could not be saved. Please try again.' }, 503);
            }
        }
        if (body.action === 'sync') {
            if (local) return reply(await local.sync(course));
            const { pool } = await questionPool();
            return reply(await syncExamLearning(user.uid, pool));
        }
        if (body.action === 'draft' || body.action === 'submit') {
            const submit = body.action === 'submit';
            return reply(local ? local.update(body.id, body.answers, body.index, submit, course)
                : await updatePractice(user.uid, body.id, body.answers, body.index, submit, user.name || 'Student', course));
        }
        if (body.action === 'bookmark' || body.action === 'goal') {
            if (local) return reply(await local.preference(body));
            await setLearningPreference(user.uid, body);
            return reply({ success: true });
        }
        return reply({ error: 'Unknown practice action' }, 400);
    } catch (error) {
        console.error('[practice action]', error);
        return reply({ error: error instanceof Error ? error.message : 'Practice could not be saved. Please try again.' }, 400);
    }
}
