import LoadingView from '@/components/layout/LoadingView';
import type { Metadata } from 'next';
import { Suspense } from 'react';

export const metadata: Metadata = {
    title: 'Dashboard | Knobly Web',
    description: 'Test management dashboard - view tests, scores, and leaderboard',
};

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    return <Suspense fallback={<LoadingView kind="dashboard" full/>}>{children}</Suspense>;
}
