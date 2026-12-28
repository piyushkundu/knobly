import LoadingView from '@/components/layout/LoadingView';
import { Suspense } from 'react';
import PracticeClient from '@/components/learning/PracticeClient';
export default function PracticePage() {
    return <Suspense fallback={<LoadingView kind="exam" full/>}><PracticeClient/></Suspense>;
}
