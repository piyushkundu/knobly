import { CCC_TESTS, getCccTest } from './ccc-catalog';
import type { ExamOutcome } from './exam-transition';

export type CccResponses = Record<string, { option_id: string }>;

export function scoreCccAttempt(
    questions: { id: string; exam_options: { id: string; is_correct: boolean }[] }[],
    responses: CccResponses,
    statusType: string,
): ExamOutcome {
    let correctCount = 0;
    let wrongCount = 0;
    for (const question of questions) {
        const selected = question.exam_options.find(option => option.id === responses[question.id]?.option_id);
        if (selected?.is_correct) correctCount++;
        else if (selected) wrongCount++;
    }
    const total = questions.length;
    return {
        score: correctCount,
        total,
        accuracy: Math.round(100 * correctCount / (total || 1)),
        pointsEarned: correctCount,
        statusType,
        correctCount,
        wrongCount,
        skippedCount: total - correctCount - wrongCount,
    };
}

export function cccBestScores(previous: Record<string, number> | undefined, id: string, score: number) {
    const test = getCccTest(id);
    if (!test) throw new Error('Unknown CCC test.');
    const best: Record<string, number> = {};
    for (const item of CCC_TESTS) {
        const value = previous?.[item.id];
        if (typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= item.total_marks) {
            best[item.id] = value;
        }
    }
    best[id] = Math.max(best[id] ?? 0, score);
    return {
        best,
        score: Object.values(best).reduce((sum, marks) => sum + marks, 0),
        completed: Object.keys(best).length,
    };
}
