import { NextResponse } from 'next/server';
import { authenticateUser } from '@/lib/user-api-auth';
import { readPracticeMistakes } from '@/lib/knobly-mistakes';

export const dynamic = 'force-dynamic';
const headers = { 'Cache-Control': 'private, no-store', Vary: 'Authorization' };

export async function GET(request: Request) {
    const caller = await authenticateUser(request);
    if ('response' in caller) {
        for (const [name, value] of Object.entries(headers)) caller.response.headers.set(name, value);
        return caller.response;
    }
    try {
        const questions = await readPracticeMistakes(caller.uid);
        return NextResponse.json({ questions }, { headers });
    } catch {
        return NextResponse.json({ error: 'Your mistake practice could not load. Please try again.' }, { status: 503, headers });
    }
}
