export type CccQuestionSource = readonly [
    english: string,
    hindi: string,
    options: readonly [string, string, string, string],
    correctIndex: 0 | 1 | 2 | 3,
    explanation: string,
];
