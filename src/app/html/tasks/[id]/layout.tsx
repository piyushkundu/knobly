import type { ReactNode } from 'react';
import { TaskTargetProvider } from '@/components/html/TaskTargetFrame';
import { TASKS } from '@/lib/html-task-list';
import { readTaskTarget } from '@/lib/task-target';

export default async function TaskLayout({ children, params }: {
    children: ReactNode;
    params: Promise<{ id: string }>;
}) {
    const { id } = await params;
    const task = Object.prototype.hasOwnProperty.call(TASKS, id) ? TASKS[id] : null;
    const target = task ? await readTaskTarget('/html-tasks/' + task.file) : null;
    return <TaskTargetProvider target={target}>{children}</TaskTargetProvider>;
}
