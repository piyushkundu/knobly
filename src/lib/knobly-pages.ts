// Only verified learning destinations may become assistant navigation actions.
export const KNOBLY_PAGES = {
    '/': 'Knobly home',
    '/dashboard': 'Student dashboard, Daily 10, progress and leaderboards (sign-in required)',
    '/dashboard?course=ccc#tests': 'CCC chapter and mock tests (sign-in required)',
    '/dashboard?course=olevel#tests': 'O Level practice and mock tests (sign-in required)',
    '/ai': 'AI learning area',
    '/python': 'Python course',
    '/python/handwritten-notes': 'Python handwritten notes and PDF downloads',
    '/python/fundamentals': 'Python fundamentals',
    '/python/lists': 'Python Lists lesson',
    '/python/tuples': 'Python Tuples lesson',
    '/python/dictionary': 'Python Dictionary lesson',
    '/python/file-processing': 'Python file processing and file handling',
    '/python/numpy': 'NumPy',
    '/python/functions': 'User-defined functions',
    '/python/library-functions': 'Python library functions',
    '/python/scope-module': 'Scope and modules',
    '/python/control-statements': 'Python control statements',
    '/python-lab': 'Python practice lab',
    '/html': 'HTML course',
    '/html/intro': 'Introduction to HTML',
    '/html/elements': 'HTML elements',
    '/html/notes': 'Available HTML handwritten notes and PDF link',
    '/html/tasks': 'HTML coding exercises',
    '/web-compiler': 'Web compiler',
    '/web-design': 'Web Design course',
    '/web-design/css': 'CSS course, examples and exercises',
    '/web-design/css/learn/box-sizing': 'CSS box-sizing lesson',
    '/web-design/javascript': 'JavaScript course',
    '/web-design/angularjs': 'AngularJS introduction · JavaScript framework, directives and expressions',
    '/web-design/photoshop': 'Photoshop · Photo Editor, layers, tools, shortcuts and MCQs · फोटोशॉप',
    '/web-design/web-publishing': 'Web Publishing · Domain, web hosting, CGI, HTTP and search engines',
    '/web-design/w3css': 'W3.CSS course',
    '/cybersecurity': 'Cybersecurity course',
    '/iot': 'IoT course',
    '/iot/introduction': 'Introduction to IoT',
    '/iot/things-connections': 'IoT things and connections',
    '/iot/sensors': 'IoT sensors',
    '/iot/applications': 'IoT applications',
    '/iot/security': 'IoT security',
    '/iot/soft-skills': 'IoT Soft Skills lesson; separate handwritten notes are coming soon',
    '/iot/notes': 'IoT handwritten notes for Chapters 1 to 5',
    '/ccc': 'CCC course',
    '/ccc/chapter-1': 'CCC Chapter 1',
    '/ccc/tests': 'CCC tests and mock exams',
    '/mcq': 'MCQ practice',
    '/notes': 'General Study Notes',
    '/it-tools': 'O Level IT Tools and Network Basics',
    '/olevel/chapter-1': 'O Level IT Tools Chapter 1',
    '/shortcuts': 'Computer keyboard shortcuts',
    '/syllabus': 'Course syllabus',
    '/typing': 'Typing Studio',
} as const;

export type KnoblyPage = keyof typeof KNOBLY_PAGES;

export const KNOBLY_PAGE_CONTEXT: Partial<Record<KnoblyPage, { title: string; notes?: KnoblyPage; practice?: KnoblyPage }>> = {
    '/web-design/photoshop': { title: 'Photoshop · Photo Editor', notes: '/web-design/photoshop' },
    '/web-design/web-publishing': { title: 'Web Publishing', notes: '/web-design/web-publishing' },
    '/web-design/angularjs': { title: 'AngularJS Introduction', notes: '/web-design/angularjs' },
    '/python/lists': { title: 'Python Lists', notes: '/python/handwritten-notes', practice: '/python/lists' },
    '/iot/notes': { title: 'IoT Handwritten Notes', notes: '/iot/notes', practice: '/mcq' },
    '/html/elements': { title: 'HTML Elements', notes: '/html/notes', practice: '/html/tasks' },
    '/web-design/css': { title: 'CSS', notes: '/html/notes', practice: '/web-design/css' },
};

export function getKnoblyContext(path: unknown) {
    if (!isKnoblyPage(path)) return null;
    const specific = KNOBLY_PAGE_CONTEXT[path];
    if (specific) return specific;
    const title = KNOBLY_PAGES[path];
    if (path === '/python' || path.startsWith('/python/')) return { title, notes: '/python/handwritten-notes', practice: '/mcq' } as const;
    if (path === '/iot' || path.startsWith('/iot/')) return { title, notes: '/iot/notes', practice: '/mcq' } as const;
    if (path === '/ccc' || path.startsWith('/ccc/')) return { title, practice: '/ccc/tests' } as const;
    if (path === '/html' || path.startsWith('/html/') || path.startsWith('/web-design')) return { title, notes: '/html/notes', practice: '/html/tasks' } as const;
    return { title, notes: '/notes', practice: '/mcq' } as const;
}

export function isKnoblyPage(path: unknown): path is keyof typeof KNOBLY_PAGES {
    return typeof path === 'string' && Object.hasOwn(KNOBLY_PAGES, path);
}
