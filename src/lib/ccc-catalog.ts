export const CCC_SYLLABUS_URL = 'https://www.nielit.gov.in/sites/default/files/headquarter/pdf/20231006_CCC_Revised_Syllabus.pdf';
export const CCC_QUESTIONS_PER_TEST = 20;

const chapters = [
    ['computer', 'Computer Fundamentals'],
    ['os', 'Operating Systems & Files'],
    ['writer', 'Word Processing (Writer)'],
    ['calc', 'Spreadsheets (Calc)'],
    ['impress', 'Presentations (Impress)'],
    ['internet', 'Internet & Networking'],
    ['communication', 'Email, Social Media & e-Governance'],
    ['payments', 'Digital Payments & Banking'],
    ['safety', 'Cyber Safety'],
    ['future', 'Future Skills & AI'],
] as const;

export type CccTopic = typeof chapters[number][0];

export const CCC_TESTS = chapters.map(([topic, chapter], i) => ({
    id: `ccc-r4-${topic}`,
    title: `CCC Test ${String(i + 1).padStart(2, '0')} · ${chapter}`,
    topic,
    chapter,
    category: 'CCC',
    serial_no: i + 1,
    mode: 'PRACTICE',
    is_active: true,
    duration_minutes: 18,
    question_count: CCC_QUESTIONS_PER_TEST,
    total_marks: CCC_QUESTIONS_PER_TEST,
    xp_reward: CCC_QUESTIONS_PER_TEST,
}));

export const CCC_TOTAL_MARKS = CCC_TESTS.reduce((sum, test) => sum + test.total_marks, 0);

export function getCccTest(id: string) {
    return CCC_TESTS.find(test => test.id === id);
}
