import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin-api-auth';
import { getAdminDb } from '@/lib/firebase-admin';
import { currentStreak, indiaDay, weekOf } from '@/lib/learning-practice';
import type { CourseActivitySnapshot } from '@/lib/admin-course-activity';

const ROW_LIMIT = 500;
const DAY_MS = 86_400_000;

function reply(data: CourseActivitySnapshot | { error: string }, status = 200) {
    return NextResponse.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } });
}

function nonnegative(value: unknown): number {
    return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, value) : 0;
}

function studentName(value: unknown): string {
    return typeof value === 'string' && !value.includes('@') && value.replace(/\D/g, '').length < 8
        ? value.replace(/\s+/g, ' ').trim().slice(0, 80) || 'Student'
        : 'Student';
}

export async function GET(request: Request) {
    const denied = await requireAdmin(request);
    if (denied) return denied;

    try {
        const db = getAdminDb();
        const query = new URL(request.url).searchParams;
        const course = query.get('course');
        const view = query.get('view');
        const period = query.get('week') ?? 'current';
        if ((course !== 'ccc' && course !== 'olevel') || (view !== 'ranks' && view !== 'daily')
            || (view === 'ranks' && course !== 'ccc') || (period !== 'current' && period !== 'previous')) {
            return reply({ error: 'Invalid course activity filter.' }, 400);
        }

        const now = Date.now();
        const today = indiaDay(now);
        const monday = weekOf(indiaDay(period === 'previous' ? now - 7 * DAY_MS : now));
        const weekDays = Array.from({ length: 7 }, (_, index) =>
            new Date(Date.parse(monday + 'T00:00:00Z') + index * DAY_MS).toISOString().slice(0, 10));
        // A single weekly entry is recorded per student and course by learning-practice-server.ts.
        const weekly = view === 'daily'
            ? db.collection('practice_weeks').doc(course === 'ccc' ? 'ccc_' + monday : monday).collection('entries')
            : null;
        const board = (weekly ?? db.collection('ccc_ranked_scores')).orderBy('score', 'desc');
        const [page, count, todayCount] = await Promise.all([
            board.select('name', 'score', 'completed', 'days', 'streak').limit(ROW_LIMIT).get(),
            board.count().get(),
            period === 'current' ? weekly?.where('days', 'array-contains', today).count().get() : undefined,
        ]);

        const activeDays = new Set(weekDays);
        const asOf = period === 'current' ? today : weekDays[6];
        let rank = 0;
        let lastScore: number | undefined;
        const rows = page.docs.map((doc, index) => {
            const score = nonnegative(doc.get('score'));
            if (score !== lastScore) rank = index + 1;
            lastScore = score;
            const entry = { id: String(index + 1), rank, name: studentName(doc.get('name')), score };
            if (view === 'ranks') return { ...entry, completed: nonnegative(doc.get('completed')) };

            const savedDays: unknown = doc.get('days');
            const days = Array.isArray(savedDays)
                ? [...new Set(savedDays.filter((value): value is string => typeof value === 'string' && activeDays.has(value)))]
                : [];
            const streak = currentStreak(days, asOf);
            return { ...entry, completed: days.length, days, streak: streak ? Math.max(streak, nonnegative(doc.get('streak'))) : 0 };
        });
        return reply({
            course, view, total: count.data().count, rows,
            ...(view === 'daily' && { weekDays, activeToday: todayCount?.data().count }),
        });
    } catch (error) {
        console.error('[Admin course activity]', error);
        return reply({ error: 'Course activity could not be loaded. Please try again.' }, 503);
    }
}
