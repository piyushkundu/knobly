import { notFound } from 'next/navigation';
import Reader from '@/components/javascript-course/Reader';
import { library } from '@/lib/javascript-course';

type Props = {params: Promise<{slug: string}>};

export async function generateMetadata({params}: Props) {
    const {slug} = await params;
    const lesson = library.find(item => item.id === slug);
    return {title: lesson ? lesson.title + ' | JavaScript' : 'JavaScript'};
}

export default async function Page({params}: Props) {
    const {slug} = await params;
    if (!library.some(item => item.id === slug)) notFound();
    return <Reader initialId={slug}/>;
}
