import { NextResponse } from 'next/server';
import { cccIdentity, cccLeaderboard, CccRequestError } from '@/lib/ccc-server';
import { isCccLocalPreview } from '@/lib/ccc-local-preview';

const reply = (data: unknown, status = 200) =>
    NextResponse.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } });

export async function GET(request: Request) {
    try {
        const user = await cccIdentity(request);
        if (!user) return reply({ error: 'Please sign in again.' }, 401);
        return reply(await cccLeaderboard(user.uid, new URL(request.url).searchParams.get('cursor'), isCccLocalPreview(request)));
    } catch (error) {
        if (error instanceof CccRequestError) return reply({ error: error.message }, error.status);
        console.error('[CCC leaderboard]', error);
        return reply({ error: 'CCC ranks could not be loaded. Please try again.' }, 503);
    }
}
