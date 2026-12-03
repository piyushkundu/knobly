import type { Metadata } from 'next';
import { Suspense } from 'react';

export const metadata: Metadata = {
    title: 'Dashboard | Knobly Web',
    description: 'Test management dashboard - view tests, scores, and leaderboard',
};

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    return <Suspense fallback={<p role="status" className="p-8 text-center">Loading your learning space…</p>}>{children}</Suspense>;
}
