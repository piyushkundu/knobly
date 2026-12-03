import 'server-only';
import { basicsBank } from '@/data/ccc-basics-bank';
import { officeBank } from '@/data/ccc-office-bank';
import { future, safety } from '@/data/ccc-future-bank';
import { CCC_CHAPTER_TESTS, CCC_MOCK_COUNT, type CCC_TESTS, type CccTopic } from './ccc-catalog';
import type { CccQuestionSource } from './ccc-question-types';
import type { PracticeQuestion } from './learning-practice';

const bank: Record<CccTopic, readonly CccQuestionSource[]> = { ...basicsBank, ...officeBank, safety, future };

function chapterQuestions(test: typeof CCC_CHAPTER_TESTS[number], reveal: boolean) {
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

export function cccQuestions(test: typeof CCC_TESTS[number], reveal = false) {
    if (test.kind === 'chapter') return chapterQuestions(test, reveal);
    // Take a different ten questions per topic for every mock. Keep the
    // chapter question IDs so bookmarks and mistake history follow the question.
    return CCC_CHAPTER_TESTS.flatMap(chapter => chapterQuestions(chapter, reveal)
        .filter((_, index) => index % CCC_MOCK_COUNT === test.mockIndex));
}

export const CCC_PRACTICE_POOL: PracticeQuestion[] = CCC_CHAPTER_TESTS.flatMap(test =>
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
