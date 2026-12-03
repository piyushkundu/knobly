export const IT_TOOLS_SYLLABUS_URL = 'https://www.nielit.gov.in/sites/default/files/headquarter/pdf/20220905_5_1_revised_O_Level_IT.pdf#page=15';
export const IT_TOOLS_MOCK_COUNT = 5;
export const IT_TOOLS_MOCK_QUESTIONS = 100;
export const IT_TOOLS_MOCK_MINUTES = 120;

export const IT_TOOLS_MOCKS = Array.from({ length: IT_TOOLS_MOCK_COUNT }, (_, mockIndex) => ({
    id: `olevel-m1-r51-mock-${mockIndex + 1}`,
    title: `IT Tools Full Mock ${String(mockIndex + 1).padStart(2, '0')}`,
    category: 'IT TOOLS',
    chapter: 'Full syllabus',
    mode: 'PRACTICE',
    mockIndex,
    serial_no: mockIndex + 1,
    is_active: true,
    question_count: IT_TOOLS_MOCK_QUESTIONS,
    duration_minutes: IT_TOOLS_MOCK_MINUTES,
    total_marks: IT_TOOLS_MOCK_QUESTIONS,
    xp_reward: IT_TOOLS_MOCK_QUESTIONS,
}));

export type ItToolsMock = typeof IT_TOOLS_MOCKS[number];

export function getItToolsMock(id: string) {
    return IT_TOOLS_MOCKS.find(test => test.id === id);
}
