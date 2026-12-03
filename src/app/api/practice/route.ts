import { NextRequest, NextResponse } from 'next/server';
import { getAdminAuth } from '@/lib/firebase-admin';
import {
    getDailyOptions, InvalidDailyPreference, learningOverview, questionPool, setDailyPreference, setLearningPreference,
    startPractice, syncExamLearning, updatePractice,
} from '@/lib/learning-practice-server';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;
const reply = (data: unknown, status = 200) => NextResponse.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } });
const invalidTokens = new Set([
    'auth/argument-error', 'auth/invalid-argument', 'auth/invalid-id-token', 'auth/id-token-expired',
    'auth/id-token-revoked', 'auth/user-disabled', 'auth/user-not-found',
]);
async function identity(req: NextRequest) {
    const token = req.headers.get('authorization')?.match(/^Bearer (.+)$/)?.[1];
    if (!token) return null;
    const auth = getAdminAuth();
    try {
        return await auth.verifyIdToken(token);
    } catch (error) {
        if (error && typeof error === 'object' && 'code' in error && invalidTokens.has(String(error.code))) return null;
        throw error;
    }
}
async function authenticate(req: NextRequest) {
    try {
        const user = await identity(req);
        return user ? { user } : { response: reply({ error: 'Please sign in again.' }, 401) };
    } catch (error) {
        console.error('[practice authentication]', error);
        return { response: reply({ error: 'Daily practice is temporarily unavailable. Please try again later.' }, 503) };
    }
}
export async function GET(req: NextRequest) {
    const auth = await authenticate(req); if (auth.response) return auth.response;
    try {
        const dailyOptions = req.nextUrl.searchParams.get('dailyOptions') === '1';
        return reply(dailyOptions ? await getDailyOptions(auth.user.uid) : await learningOverview(auth.user.uid));
    }
    catch (error) { console.error('[practice overview]', error); return reply({ error: 'Learning progress could not be loaded. Please try again.' }, 503); }
}
export async function POST(req: NextRequest) {
    const auth = await authenticate(req); if (auth.response) return auth.response;
    const { user } = auth;
    try {
        const raw = await req.text(); if (raw.length > 30_000) return reply({ error: 'Request too large' }, 413);
        const body = JSON.parse(raw);
        if (body.action === 'start' && ['daily', 'wrong', 'bookmarks'].includes(body.kind)) {
            return reply(await startPractice(user.uid, body.kind, body.fallback));
        }
        if (body.action === 'dailyPreference') {
            try {
                return reply(await setDailyPreference(user.uid, body.preference));
            } catch (error) {
                if (error instanceof InvalidDailyPreference) return reply({ error: error.message }, 400);
                console.error('[daily preference]', error);
                return reply({ error: 'Your Daily 10 focus could not be saved. Please try again.' }, 503);
            }
        }
        if (body.action === 'sync') {
            const { pool } = await questionPool();
            return reply(await syncExamLearning(user.uid, pool));
        }
        if (['draft', 'submit'].includes(body.action)) return reply(await updatePractice(user.uid, body.id, body.answers, body.index, body.action === 'submit', user.name || 'Student'));
        if (['bookmark', 'goal'].includes(body.action)) { await setLearningPreference(user.uid, body); return reply({ success: true }); }
        return reply({ error: 'Unknown practice action' }, 400);
    } catch (error) {
        console.error('[practice action]', error);
        return reply({ error: error instanceof Error ? error.message : 'Practice could not be saved. Please try again.' }, 400);
    }
}
