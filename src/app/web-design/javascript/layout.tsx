import type { Metadata } from 'next';
import CourseShell from '@/components/style-course/CourseShell';
import '@/components/style-course/style-course.css';
import '@/components/style-course/style-course-premium.css';
import './javascript.css';

export const metadata: Metadata = {
    title: 'JavaScript Course, Examples & Practice',
    description: 'Learn JavaScript with English lessons, Hindi revision notes, editable examples, practice questions and a quiz.',
};

export default function JavaScriptLayout({children}: {children: React.ReactNode}) {
    return <CourseShell course="javascript">{children}</CourseShell>;
}
