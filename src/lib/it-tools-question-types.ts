export type ItToolsTopic =
    | 'Computer Fundamentals'
    | 'Operating Systems'
    | 'LibreOffice Writer'
    | 'LibreOffice Calc'
    | 'LibreOffice Impress'
    | 'Internet and Networking'
    | 'Digital Communication and e-Governance'
    | 'Digital Financial Tools'
    | 'Cyber Safety'
    | 'Future Skills';

export type ItToolsQuestionRow = readonly [
    topic: ItToolsTopic,
    english: string,
    hindi: string,
    correct: string,
    wrong1: string,
    wrong2: string,
    wrong3: string,
    explanation: string,
];
