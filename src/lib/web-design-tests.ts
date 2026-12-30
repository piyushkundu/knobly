// M2-R5.1, section 16.5. Split the combined units into revision chapters.
export const WEB_CHAPTERS = [
    ['intro', 'Web Basics & Editors', 5],
    ['html', 'HTML & HTML5', 20],
    ['css', 'CSS', 20],
    ['w3', 'W3.CSS Framework', 15],
    ['js', 'JavaScript (JS)', 13],
    ['angular', 'AngularJS', 7],
    ['photo', 'Photoshop & Photo Editing', 12],
    ['publish', 'Web Publishing & Browsing', 8],
] as const;

export const WEB_SYLLABUS_URL = 'https://www.nielit.gov.in/sites/default/files/headquarter/pdf/20220905_5_1_revised_O_Level_IT.pdf#page=23';
export const WEB_GROUPS = [
    { kind: 'mock', label: 'Web Designing · Full Mock Tests', count: 100, minutes: 120 },
    { kind: 'chapter', label: 'Web Designing · Chapter Tests', count: 50, minutes: 60 },
] as const;

const number = (n: number) => String(n + 1).padStart(2, '0');
export const WEB_TESTS = WEB_GROUPS.flatMap(({ kind, count, minutes }) => {
    const papers = kind === 'mock'
        ? Array.from({ length: 5 }, (_, form) => ({
            key: 'mock', chapter: 'Full syllabus', form, title: 'Web Designing Full Mock ' + number(form),
        }))
        : WEB_CHAPTERS.flatMap(([key, chapter], index) => [0, 1].map(form => ({
            key, chapter, form, title: number(index) + ' · ' + chapter + ' · Set ' + (form + 1),
        })));
    return papers.map(({ key, form, chapter, title }, index) => ({
        id: 'olevel-m2-r51-' + key + '-' + (form + 1), title, chapter, kind, form, key,
        category: 'WEB DESIGN', mode: 'PRACTICE', is_active: true, serial_no: index + 1,
        question_count: count, total_marks: count, duration_minutes: minutes, xp_reward: count,
    }));
});

export type WebTest = typeof WEB_TESTS[number];
export const getWebTest = (id: string) => WEB_TESTS.find(test => test.id === id);
