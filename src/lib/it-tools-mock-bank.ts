import 'server-only';
import { itToolsFoundations } from '@/data/it-tools-foundations-bank';
import { itToolsOffice } from '@/data/it-tools-office-bank';
import { itToolsDigital } from '@/data/it-tools-digital-bank';
import { IT_TOOLS_MOCK_COUNT, IT_TOOLS_MOCKS, type ItToolsMock } from './it-tools-mocks';
import type { ItToolsQuestionRow, ItToolsTopic } from './it-tools-question-types';
import type { PracticeQuestion } from './learning-practice';

const questionsByPaper: ItToolsQuestionRow[][] = Array.from({ length: IT_TOOLS_MOCK_COUNT }, () => []);
const topicTotals = new Map<ItToolsTopic, number>();
const bank: readonly ItToolsQuestionRow[] = [...itToolsFoundations, ...itToolsOffice, ...itToolsDigital];

for (const question of bank) {
    const topic = question[0];
    const previous = topicTotals.get(topic) ?? 0;
    questionsByPaper[previous % IT_TOOLS_MOCK_COUNT].push(question);
    topicTotals.set(topic, previous + 1);
}

export function itToolsMockQuestions(test: ItToolsMock, reveal = false) {
    return questionsByPaper[test.mockIndex].map(([topic, english, hindi, correct, ...choices], index) => {
        const id = `${test.id}-q${String(index + 1).padStart(3, '0')}`;
        const [wrong1, wrong2, wrong3, explanation] = choices;
        const options = [wrong1, wrong2, wrong3];
        const correctIndex = (index + test.mockIndex) % 4;
        options.splice(correctIndex, 0, correct);
        return {
            id, question_text: `${english} | ${hindi}`, question_type: 'MCQ', chapter: topic, marks: 1,
            ...(reveal ? { explanation } : {}),
            exam_options: options.map((option_text, optionIndex) => ({
                id: `${id}-${optionIndex + 1}`, option_text, is_correct: reveal && optionIndex === correctIndex,
            })),
        };
    });
}

export const IT_TOOLS_MOCK_PRACTICE_POOL: PracticeQuestion[] = IT_TOOLS_MOCKS.flatMap(test =>
    itToolsMockQuestions(test, true).map(question => ({
        id: question.id, testId: test.id, testTitle: test.title, category: test.category,
        text: question.question_text, topic: question.chapter, explanation: question.explanation ?? '',
        options: question.exam_options.map(option => ({ id: option.id, text: option.option_text })),
        correctOptionId: question.exam_options.find(option => option.is_correct)!.id,
    })),
);
