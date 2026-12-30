import 'server-only';
import { concepts, jsCode, ngCode, problems } from '@/data/web-design-concepts';
import { WEB_CHAPTERS, WEB_TESTS, type WebTest } from './web-design-tests';
import type { PracticeQuestion } from './learning-practice';

type Topic = keyof typeof concepts;
type Item = { prompt: string; choices: string[]; why: string; chapter: string };

// Keep option IDs and paper order stable across reloads, marking and review.
function shuffled<T>(items: readonly T[], key: string) {
    const copy = [...items];
    let state = 17;
    for (const c of key) state = (state * 31 + c.charCodeAt(0)) % 2147483647;
    for (let i = copy.length - 1; i > 0; i--) {
        state = state * 48271 % 2147483647;
        const j = state % (i + 1);
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
}

function context(key: Topic, group: number) {
    if (key === 'intro' && group === 8) return 'Notepad++ (Windows)';
    if (key === 'publish' && group === 8) return 'Chrome (Windows)';
    if (key === 'photo') return group >= 8 ? 'Photoshop (Windows)' : 'Photoshop';
    if (key === 'w3') return 'W3.CSS 4';
    if (key === 'angular') return 'AngularJS 1.x';
    return WEB_CHAPTERS.find(([id]) => id === key)![1];
}

function chapterSet(key: Topic, chapter: string, form: number): Item[] {
    const result: Item[] = [];
    const pairs = concepts[key].flat().length;
    const applied = problems[key];
    for (const [group, rows] of concepts[key].entries()) {
        const scope = context(key, group);
        // Both sets mix recognition and application, testing opposite directions.
        const reverse = (group + form) % 2 === 1;
        for (const [i, row] of rows.entries()) {
            const slot = Math.floor(result.length * applied.length / pairs);
            if (reverse && result.length === Math.ceil(slot * pairs / applied.length)) {
                const [english, hindi, correct, a, b, c, why] = applied[slot];
                result.push({ chapter, prompt: english + ' | ' + hindi, choices: [correct, a, b, c], why });
                continue;
            }
            const [term, en, hi] = row;
            const others = shuffled(rows.filter((_, j) => j !== i), key + term + form).slice(0, 3);
            const comparison = others[0];
            const prompt = reverse
                ? `${scope}: Which description matches ${term}? | ${scope} में ${term} का सही विवरण क्या है?`
                : `${scope}: Which option corresponds to “${en}”? | ${scope} में “${hi}” के लिए कौन सा विकल्प सही है?`;
            result.push({
                chapter, prompt,
                choices: [row, ...others].map(([name, meaning, hindi]) => reverse ? meaning + ' / ' + hindi : name),
                why: `${term} → ${en} (${hi}). Compare: ${comparison[0]} → ${comparison[1]} (${comparison[2]}).`,
            });
        }
    }
    const traces = key === 'js' ? jsCode : key === 'angular' ? ngCode : [];
    for (const [index, [code, answer, a, b, c, why]] of traces.entries()) {
        if (index % 2 !== form) continue;
        const prompt = key === 'js'
            ? `JavaScript: What is the value of the final expression? ${code} | आखिरी एक्सप्रेशन का मान क्या है? ${code}`
            : `AngularJS: What text is rendered? ${code} | AngularJS में क्या दिखाई देगा? ${code}`;
        result.push({ chapter, prompt, choices: [answer, a, b, c], why });
    }
    return result;
}

// Keep IDs and option order stable across chapter practice and full tests.
function prepare(key: Topic, chapter: string, form: number) {
    const test = WEB_TESTS.find(t => t.key === key && t.form === form)!;
    const items = chapterSet(key, chapter, form);
    if (items.length !== test.question_count) throw Error('Invalid M2 chapter: ' + key);
    const keys = shuffled(items.map((_, i) => i % 4), test.id + '-answers');
    return items.map(({ prompt, choices, why, chapter }, index) => {
        const id = test.id + '-q' + String(index + 1).padStart(3, '0');
        const options = shuffled(choices.slice(1), id);
        options.splice(keys[index], 0, choices[0]);
        return {
            id, question_text: prompt, chapter, marks: 1, question_type: 'MCQ',
            explanation: why,
            exam_options: options.map((option_text, i) => ({
                id: id + '-' + (i + 1), option_text, is_correct: i === keys[index],
            })),
        };
    });
}

// The five papers partition each chapter's pool by stride. Offset the
// second form so a term and its matching definition never share a mock.
const chapters = new Map(WEB_CHAPTERS.map(([key, chapter]) => {
    const forms = [0, 1].map(form => prepare(key, chapter, form));
    return [key, forms] as const;
}));

function paper(test: WebTest) {
    if (test.kind === 'chapter') return chapters.get(test.key as Topic)![test.form];
    return WEB_CHAPTERS.flatMap(([key, , quota]) => {
        const forms = chapters.get(key)!;
        return Array.from({ length: quota }, (_, slot) => {
            const side = slot % 2;
            const band = Math.floor(Math.floor(slot / 2) * 10 / Math.ceil(quota / 2));
            const position = (band * 5 + (test.form + 2 * side) % 5 + 3) % 50;
            return forms[side][position];
        });
    });
}

export function webQuestions(test: WebTest, reveal = false) {
    return shuffled(paper(test), test.id).map(({ explanation, exam_options, ...question }) => ({
        ...question,
        ...(reveal ? { explanation } : {}),
        exam_options: exam_options.map(o => ({ ...o, is_correct: reveal && o.is_correct })),
    }));
}

export const WEB_PRACTICE_POOL: PracticeQuestion[] = WEB_TESTS.filter(test => test.kind === 'chapter').flatMap(test =>
    webQuestions(test, true).map(q => ({
        id: q.id, testId: test.id, testTitle: test.title, category: test.category,
        text: q.question_text, topic: q.chapter, explanation: q.explanation ?? '',
        options: q.exam_options.map(o => ({ id: o.id, text: o.option_text })),
        correctOptionId: q.exam_options.find(o => o.is_correct)!.id,
    })),
);
