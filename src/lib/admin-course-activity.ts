import type { LearningCourse } from './learning-courses';

export type CourseActivityView = 'ranks' | 'daily';
export type CourseActivityWeek = 'current' | 'previous';

export type ActivityEntry = {
    id: string;
    rank: number;
    name: string;
    score: number;
    completed: number;
    days?: string[];
    streak?: number;
};

export type CourseActivitySnapshot = {
    course: LearningCourse;
    view: CourseActivityView;
    total: number;
    rows: ActivityEntry[];
    weekDays?: string[];
    activeToday?: number;
};
