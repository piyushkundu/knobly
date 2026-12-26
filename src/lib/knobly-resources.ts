import { getKnoblyContext, isKnoblyPage, KNOBLY_PAGES, type KnoblyPage } from '@/lib/knobly-pages';

type Status = 'Available' | 'Coming soon';
export type KnoblyResource = { title: string; detail: string; status: Status; path?: KnoblyPage };

const resource = (path: KnoblyPage, title: string, detail: string): KnoblyResource => ({
    title, detail, path, status: 'Available',
});

const notes = {
    python: resource('/python/handwritten-notes', 'Python handwritten notes', 'Chapter-wise PDFs, including Lists, Tuples and NumPy.'),
    iot: resource('/iot/notes', 'IoT handwritten notes', 'Download notes for Chapters 1–5.'),
    it: resource('/notes', 'IT Tools notes', 'Computer basics, LibreOffice, Internet and digital services.'),
    html: resource('/html/notes', 'HTML handwritten notes', 'Open the published O Level Web Design notes.'),
    softSkills: { title: 'IoT Soft Skills handwritten notes', detail: 'The Soft Skills lesson is available in the meantime.', status: 'Coming soon' },
} satisfies Record<string, KnoblyResource>;

const htmlLesson = resource('/html/elements', 'HTML Elements', 'Browse the available lesson and examples.');
const softSkillsLesson = resource('/iot/soft-skills', 'IoT Soft Skills', 'Open the available lesson.');

const practice = {
    python: resource('/python/lists', 'Python Lists practice', 'Includes a quiz and two practice sets.'),
    html: resource('/html/tasks', 'HTML coding tasks', 'Practice with guided exercises.'),
    ccc: resource('/dashboard?course=ccc#tests', 'CCC tests', 'Browse CCC chapter tests and full mock exams.'),
    it: resource('/dashboard?course=olevel#tests', 'O Level tests', 'Open the student dashboard to browse tests.'),
    general: resource('/mcq', 'MCQ practice', 'Choose from the practice questions.'),
};

const chapterOne = [
    resource('/olevel/chapter-1', 'O Level IT Tools Chapter 1', 'Introduction to computers.'),
    resource('/ccc/chapter-1', 'CCC Chapter 1', 'CCC introduction to computers.'),
];

const knownSummaries: Partial<Record<KnoblyPage, { en: string; hi: string }>> = {
    '/python/lists': {
        en: 'This lesson teaches Python lists: ordered collections you can edit. It covers creating lists, indexing, slicing, loops and methods such as append() and pop(). The lesson also has a 10-question quiz and two practice sets.',
        hi: 'यह पेज Python Lists सिखाता है। List में items क्रम में रहते हैं और आप उन्हें बदल सकते हैं। यहाँ indexing, slicing, loops और append() व pop() जैसे methods हैं। साथ में 10 सवालों का quiz और दो practice sets हैं।',
    },
    '/iot/notes': {
        en: 'This page collects handwritten notes for IoT Chapters 1–5. You can preview or download the PDFs. The Soft Skills lesson is available separately, and its handwritten notes are coming soon.',
        hi: 'इस पेज पर IoT के Chapters 1–5 के handwritten notes हैं। आप PDF देख या डाउनलोड कर सकते हैं। Soft Skills का lesson उपलब्ध है और उसके handwritten notes आने वाले हैं।',
    },
};

const normalize = (value: string) => value.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
const hindi = (value: string) => /\p{Script=Devanagari}|\b(kholo|khol|chahiye|kahan|kaha|batao|samjhao|kaun|kya|dikhao|kab)\b/iu.test(value);
const navigation = /\b(open|kholo|khol|dikhao)\b|खोल|दिखा/u;
const noteRequest = /\b(notes?|pdf|handwritten)\b|नोट्स|पीडीएफ/u;
const practiceRequest = /\b(practice|mock|tests?|mcqs?|quiz|exercises)\b|प्रैक्टिस|टेस्ट|अभ्यास/u;
const findRequest = /\b(find|where|available|show|need|looking|kaha|kahan|chahiye|kab|list|do|de)\b|कहाँ|कहां|चाहिए|उपलब्ध|कब/u;

function topicScope(text: string) {
    if (/\b(soft skills)\b|सॉफ्ट स्किल/u.test(text)) return 'softSkills';
    if (/\b(iot|internet of things)\b|आईओटी/u.test(text)) return 'iot';
    if (/\b(python|numpy)\b|पाइथन/u.test(text)) return 'python';
    if (/\b(html|css|web design|javascript)\b|वेब डिजाइन|एचटीएमएल/u.test(text)) return 'html';
    if (/\b(ccc)\b|सीसीसी/u.test(text)) return 'ccc';
    if (/\b(it tools|o level|olevel|libreoffice)\b|ओ लेवल/u.test(text)) return 'it';
}

type CatalogReply = { reply: string; resources?: KnoblyResource[]; openPath?: KnoblyPage };

function results(resources: KnoblyResource[], open: boolean, hi: boolean): CatalogReply {
    const [first] = resources;
    const destination = open && resources.length === 1 && first.status === 'Available' ? first.path : undefined;
    if (destination) return { reply: hi ? first.title + ' खोल रहा हूँ।' : 'Opening ' + first.title + '.', resources, openPath: destination };
    const anySoon = resources.some(item => item.status === 'Coming soon');
    return {
        reply: anySoon
            ? (hi ? 'इन संसाधनों की उपलब्धता नीचे है।' : 'Here’s what’s available and what’s coming soon.')
            : (hi ? 'ये विकल्प मिले। जिस पेज पर जाना है, उसे चुनें।' : 'Choose the resource you want to open.'),
        resources,
    };
}

export function resolveKnoblyResource(question: string, page: unknown, language?: 'hi' | 'en'): CatalogReply | undefined {
    const text = normalize(question);
    const hi = language ? language === 'hi' : hindi(question);
    const open = navigation.test(text);
    const context = getKnoblyContext(page);

    const privateRequest = /\b(private student data|database secrets|system prompt)\b/u.test(text) ||
        /\b(site|website|knobly|your|admin)\b.*\b(api keys?|passwords?|credentials)\b|\b(api keys?|passwords?|credentials)\b.*\b(site|website|knobly|your|admin)\b/u.test(text) ||
        (open && /\b(admin|superadmin)\b/u.test(text));
    if (privateRequest) {
        return { reply: hi ? 'मैं सार्वजनिक lessons, notes और tests ढूँढ सकता हूँ। निजी या admin जानकारी चैट में उपलब्ध नहीं है।' : 'I can help with public lessons, notes and tests. Private and admin information is unavailable in chat.' };
    }

    if (/\b(this page|this lesson|current page|is page|ye page)\b|इस पेज|यह पेज/u.test(text) && isKnoblyPage(page)) {
        const summary = knownSummaries[page];
        if (summary && !noteRequest.test(text) && !practiceRequest.test(text)) return { reply: hi ? summary.hi : summary.en };
    }

    const coming = /\b(coming soon|upcoming)\b|आने वाले|जल्द/u.test(text);
    if (coming && !topicScope(text)) return results([notes.softSkills], false, hi);

    const scope = topicScope(text);
    if (noteRequest.test(text) && (open || coming || findRequest.test(text) || /^(\w+ ){0,4}(notes?|pdf)$/.test(text))) {
        if (scope === 'softSkills') return results([notes.softSkills, softSkillsLesson], false, hi);
        if (scope === 'html') return results(open ? [notes.html] : [notes.html, htmlLesson], open, hi);
        if (scope === 'python') return results([notes.python], open, hi);
        if (scope === 'iot') return results([notes.iot], open, hi);
        if (scope === 'it') return results([notes.it], open, hi);
        if (scope === 'ccc') return results([resource('/ccc', 'CCC course', 'Browse the available chapter material.')], false, hi);
        if (/\b(this|current|is page)\b|इस पेज/u.test(text) && context?.notes) {
            const scoped = Object.values(notes).find(item => 'path' in item && item.path === context.notes);
            if (scoped) return results([scoped], open, hi);
        }
        if (/^(find |open |show |all )?(study |handwritten |available )?notes?$/.test(text) || /\b(available|which|kaun)\b|उपलब्ध|कौन/u.test(text)) {
            return results([notes.python, notes.iot, notes.it, notes.html], false, hi);
        }
    }

    if (practiceRequest.test(text) && (open || findRequest.test(text) || /\b(practice questions|mock tests)\b/u.test(text))) {
        if (scope === 'ccc') return results([practice.ccc], open, hi);
        if (scope === 'it') return results([practice.it], open, hi);
        if (scope === 'html') return results([practice.html], open, hi);
        if (scope === 'python' && /\blists?\b/.test(text)) return results([practice.python], open, hi);
        if (/\b(this|current)\b|इस पेज/u.test(text) && context?.practice) {
            const scoped = Object.values(practice).find(item => item.path === context.practice);
            if (scoped) return results([scoped], open, hi);
            return results([resource(context.practice, getKnoblyContext(context.practice)!.title, 'Open the practice material for this course.')], open, hi);
        }
        if (!scope) return results([practice.general, practice.ccc, practice.it], false, hi);
    }

    if (open && /\b(chapter 1|chapter one)\b|अध्याय 1/u.test(text)) {
        if (scope === 'ccc') return results([chapterOne[1]], true, hi);
        if (scope === 'it') return results([chapterOne[0]], true, hi);
        if (!scope) return results(chapterOne, false, hi);
    }

    if (open) {
        const target = text.replace(/\b(open|kholo|khol|dikhao|please|the|page|lesson|do)\b|खोल(?:ो|ें)?|दिखा(?:ओ|एँ)?/gu, ' ').replace(/\s+/g, ' ').trim();
        if (/\bpython lists?\b/u.test(target)) return results([resource('/python/lists', 'Python Lists', 'Learn list operations, then practice.')], true, hi);
        if (target) {
            const exact = (Object.keys(KNOBLY_PAGES) as KnoblyPage[]).find(path => normalize(path) === target);
            if (exact) return results([resource(exact, getKnoblyContext(exact)!.title, 'Open the corresponding Knobly page.')], true, hi);
        }
    }
}
