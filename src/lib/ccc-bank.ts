import 'server-only';
import { basicsBank } from '@/data/ccc-basics-bank';
import { officeBank } from '@/data/ccc-office-bank';
import { future, safety } from '@/data/ccc-future-bank';
import { CCC_TESTS, type CccTopic } from './ccc-catalog';
import type { CccQuestionSource } from './ccc-question-types';
import type { PracticeQuestion } from './learning-practice';

const bank: Record<CccTopic, readonly CccQuestionSource[]> = { ...basicsBank, ...officeBank, safety, future };

export function cccQuestions(test: typeof CCC_TESTS[number], reveal = false) {
    return bank[test.topic].map(([english, hindi, options, correct, explanation], index) => {
        const id = `${test.id}-q${String(index + 1).padStart(2, '0')}`;
        return {
            id,
            question_text: `${english} | ${hindi}`,
            question_type: 'MCQ',
            chapter: test.chapter,
            marks: 1,
            ...(reveal ? { explanation } : {}),
            exam_options: options.map((option_text, i) => ({
                id: `${id}-${i + 1}`,
                option_text,
                is_correct: reveal && i === correct,
            })),
        };
    });
}

export const CCC_PRACTICE_POOL: PracticeQuestion[] = CCC_TESTS.flatMap(test =>
    cccQuestions(test, true).map(question => ({
        id: question.id,
        text: question.question_text,
        testId: test.id,
        testTitle: test.title,
        category: test.category,
        topic: test.chapter,
        explanation: question.explanation ?? '',
        options: question.exam_options.map(option => ({ id: option.id, text: option.option_text })),
        correctOptionId: question.exam_options.find(option => option.is_correct)!.id,
    })),
);
