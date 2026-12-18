import data from '@/data/javascript-course.json';

export const base = '/web-design/javascript';

export interface Block {
    tag?: string;
    text?: string;
    hi?: string;
    code?: string;
    rows?: string[][];
    children?: Block[];
}

export interface Chapter {
    id: string;
    title: string;
    group: string;
    note: string;
    nodes: Block[];
}

function countExamples(nodes: Block[]): number {
    return nodes.reduce((total, node) => total + (node.code ? 1 : 0) + countExamples(node.children ?? []), 0);
}

export const chapters: Chapter[] = data;
export const library = chapters.map(({id, title, group, nodes}, index) => ({
    id, title, group, number: index + 1, examples: countExamples(nodes),
}));
export const groups = [...new Set(library.map(item => item.group))];
export const practice = chapters.filter(chapter => chapter.nodes.some(node => node.tag === 'practice'));

export function matchesChapter(item: typeof library[number], search: string) {
    return [item.title, item.group, item.id].join(' ').toLowerCase().includes(search.trim().toLowerCase());
}
