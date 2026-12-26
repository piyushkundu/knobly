import { lessons, courseBase } from '@/lib/course-seo';

export const dynamic = 'force-static';

export function GET() {
    return Response.json((['css', 'w3css', 'javascript'] as const).map(id => ({
        id, base: courseBase(id),
        lessons: lessons(id).map(lesson => ({ id: lesson.id, title: lesson.title.replace(/^\d+\.\s*/, '') })),
    })));
}
