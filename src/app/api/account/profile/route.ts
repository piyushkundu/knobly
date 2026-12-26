import { authenticateUser } from '@/lib/user-api-auth';
import { getAdminDb } from '@/lib/firebase-admin';
import { combineTime, mergeProfile, validCounters, validProfile } from '@/lib/student-profile';

const reply = (data: unknown, status = 200) => Response.json(data, {
    status, headers: { 'Cache-Control': 'private, no-store' },
});

export async function POST(request: Request) {
    const caller = await authenticateUser(request);
    if ('response' in caller) return caller.response;
    if (Number(request.headers.get('content-length')) > 600000) return reply({}, 413);
    const body = await request.json().catch(() => null);
    if (!body || Object.keys(body).some(key => !['device','patch','time'].includes(key)) ||
        typeof body.device !== 'string' || !/^[a-f0-9-]{36}$/.test(body.device) ||
        !validProfile(body.patch) || !validCounters(body.time)) return reply({}, 400);
    const { patch, device, time } = body;
    try {
        const db = getAdminDb();
        const ref = db.collection('student_workspaces').doc(caller.uid);
        const origin = ref.collection('devices').doc(device);
        const result = await db.runTransaction(async tx => {
            const [main, previous] = await tx.getAll(ref, origin);
            const stored = main.data() || {};
            const checkpoint = previous.data()?.days || {};
            const { totals, seen } = combineTime(stored.days || {}, checkpoint, time);
            const updated = mergeProfile(stored.profile || {}, patch);
            if (!validProfile(updated) || !validCounters(totals)) return null;
            const addedTime = Object.keys(time).some(day => seen[day] !== checkpoint[day]);
            if (addedTime) tx.set(origin, { days: seen });
            if (addedTime || Object.keys(patch).length) tx.set(ref, { profile: updated, days: totals });
            // Keep only the existing display name public. Pictures and notes stay private.
            if (patch.name) {
                tx.set(db.collection('profiles').doc(caller.uid), { full_name: patch.name }, { merge: true });
                tx.set(db.collection('users').doc(caller.uid), { displayName: patch.name }, { merge: true });
            }
            return { profile: updated, days: totals, seen };
        });
        return result ? reply(result) : reply({}, 400);
    } catch {
        return reply({ error: 'Account sync is unavailable.' }, 503);
    }
}