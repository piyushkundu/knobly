import { NextResponse } from 'next/server';
import { cccIdentity, CccRequestError, cccPaper, cccPreviewHistory, cccReview, resumeCccAttempt, saveCccPreviewAnswer, startCccAttempt, submitCccAttempt } from '@/lib/ccc-server';
import { isCccLocalPreview } from '@/lib/ccc-local-preview';

const reply = (data: unknown, status = 200) =>
    NextResponse.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } });

function failure(error: unknown) {
    if (error instanceof CccRequestError) return reply({ error: error.message }, error.status);
    console.error('[CCC exam]', error);
    return reply({ error: 'The CCC test service is unavailable. Please try again.' }, 503);
}

export async function GET(request: Request) {
    try {
        const params = new URL(request.url).searchParams;
        const preview = isCccLocalPreview(request);
        if (params.has('history') && !preview) return reply({ attempts: [] });
        const user = await cccIdentity(request);
        if (!user) return reply({ error: 'Please sign in again.' }, 401);
        if (params.has('history')) return reply({ attempts: cccPreviewHistory(user.uid) });
        const review = params.get('review');
        if (review) return reply({ ...await cccReview(user.uid, review, preview), preview });
        const resume = params.get('resume');
        if (resume) return reply(await resumeCccAttempt(user.uid, resume, preview));
        return reply({ ...cccPaper(params.get('test') || ''), preview });
    } catch (error) {
        return failure(error);
    }
}

export async function POST(request: Request) {
    try {
        const user = await cccIdentity(request);
        if (!user) return reply({ error: 'Please sign in again.' }, 401);
        const preview = isCccLocalPreview(request);
        const raw = await request.text();
        if (raw.length > 12_000) return reply({ error: 'Request too large.' }, 413);
        let body;
        try { body = JSON.parse(raw); } catch { return reply({ error: 'Invalid request.' }, 400); }
        if (body?.action === 'start') return reply(await startCccAttempt(user.uid, body.testId, body.order, preview));
        if (body?.action === 'submit') return reply(await submitCccAttempt(user.uid, user.name, body.attemptId, body.auto === true, preview));
        if (preview && body?.action === 'answer') {
            saveCccPreviewAnswer(user.uid, body.attemptId, body.questionId, body.optionId);
            return reply({ ok: true });
        }
        return reply({ error: 'Unknown CCC test action.' }, 400);
    } catch (error) {
        return failure(error);
    }
}
