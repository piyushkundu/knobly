import { NextResponse } from 'next/server';
import { cccIdentity, CccRequestError, cccPaper, cccReview, startCccAttempt, submitCccAttempt } from '@/lib/ccc-server';

const reply = (data: unknown, status = 200) =>
    NextResponse.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } });

function failure(error: unknown) {
    if (error instanceof CccRequestError) return reply({ error: error.message }, error.status);
    console.error('[CCC exam]', error);
    return reply({ error: 'The CCC test service is unavailable. Please try again.' }, 503);
}

export async function GET(request: Request) {
    const user = await cccIdentity(request);
    if (!user) return reply({ error: 'Please sign in again.' }, 401);
    const params = new URL(request.url).searchParams;
    try {
        const review = params.get('review');
        return reply(review ? await cccReview(user.uid, review) : cccPaper(params.get('test') || ''));
    } catch (error) {
        return failure(error);
    }
}

export async function POST(request: Request) {
    const user = await cccIdentity(request);
    if (!user) return reply({ error: 'Please sign in again.' }, 401);
    const raw = await request.text();
    if (raw.length > 5_000) return reply({ error: 'Request too large.' }, 413);
    let body;
    try { body = JSON.parse(raw); } catch { return reply({ error: 'Invalid request.' }, 400); }
    try {
        if (body?.action === 'start') return reply(await startCccAttempt(user.uid, body.testId, body.order));
        if (body?.action === 'submit') return reply(await submitCccAttempt(user.uid, user.name, body.attemptId, body.auto === true));
        return reply({ error: 'Unknown CCC test action.' }, 400);
    } catch (error) {
        return failure(error);
    }
}
