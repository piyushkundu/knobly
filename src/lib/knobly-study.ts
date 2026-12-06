export type StudyMode = 'lesson' | 'mistakes' | 'prep' | 'quiz';
export type StudyCourse = 'CCC' | 'O Level';

export type StudyQuestion = {
    id: string;
    topic: string;
    prompt: string;
    options: string[];
    answer: number;
    explanation: string;
};

export type PracticeMistake = StudyQuestion & { previous: number; followUp: StudyQuestion };

type QuestionDraft = [prompt: string, options: string[], answer: number, explanation: string];
type Lesson = { title: string; summary: string; example: string; questions: StudyQuestion[]; path: string };

function lesson(id: string, path: string, title: string, summary: string, example: string, drafts: QuestionDraft[]): Lesson {
    return {
        title, path, summary, example,
        questions: drafts.map(([prompt, options, answer, explanation], index) => ({
            id: id + '-' + index, topic: title, prompt, options, answer, explanation,
        })),
    };
}

const lessons = {
    lists: lesson('lists', '/python/lists', 'Python Lists', 'A list keeps items in order and lets you change them. Indexing starts at 0. Slicing gives you part of a list, and methods such as append() let you add items.', 'scores = [72, 85, 90]\nscores.append(95)\nprint(scores[1:3])  # [85, 90]', [
        ['What does scores[0] return for [72, 85, 90]?', ['85', '90', '72', 'An error'], 2, 'Index 0 points to the first item, which is 72.'],
        ['What is [10, 20, 30, 40][1:3]?', ['[10, 20, 30]', '[20, 30]', '[20, 30, 40]', '[30]'], 1, 'The slice starts at index 1 and stops before index 3.'],
        ['Which line adds 7 at the end of numbers?', ['numbers.pop(7)', 'numbers.append(7)', 'numbers.remove(7)', 'numbers.sort(7)'], 1, 'append() adds one item to the end of the list.'],
    ]),
    python: lesson('python', '/python/fundamentals', 'Python Fundamentals', 'Variables give names to values. Python can work with numbers, strings and booleans. Functions such as print() and len() perform common operations.', 'name = "Asha"\nprint(len(name))  # 4', [
        ['What is the type of 12 in Python?', ['str', 'bool', 'int', 'list'], 2, 'Whole-number literals such as 12 are integers.'],
        ['What does len("Knobly") return?', ['5', '6', '7', 'The word itself'], 1, 'len() returns the number of characters in the string.'],
        ['Which statement assigns the number 8 to score?', ['score == 8', '8 = score', 'score = 8', 'score + 8'], 2, 'A single = assigns a value. == compares two values.'],
    ]),
    tuples: lesson('tuples', '/python/tuples', 'Python Tuples', 'A tuple stores ordered values. Its positions cannot be reassigned after creation. Like lists, tuples support indexing, slicing and unpacking.', 'point = (3, 7)\nx, y = point\nprint(y)  # 7', [
        ['Which expression creates a one-item tuple?', ['(5)', '[5]', '(5,)', '{5}'], 2, 'The trailing comma makes (5,) a tuple. (5) is just an integer in parentheses.'],
        ['Can you assign to point[0] when point is a tuple?', ['Yes, for numbers only', 'Yes, for strings only', 'Yes, if it has two items', 'No'], 3, 'Tuples are immutable. You can read an item by index but cannot replace it.'],
        ['What is y after x, y = (3, 7)?', ['3', '7', '(3, 7)', 'None'], 1, 'Unpacking assigns each value to the name in the matching position.'],
    ]),
    dictionary: lesson('dictionary', '/python/dictionary', 'Python Dictionaries', 'A dictionary pairs unique keys with values. Access a value by its key and use get() with a default when the key might be missing.', 'student = {"name": "Asha", "score": 85}\nprint(student.get("grade", "Pending"))  # Pending', [
        ['What is the key in {"score": 85}?', ['85', 'score', 'dict', '0'], 1, 'A dictionary pair is written as key: value.'],
        ['What does {"score": 85}.get("grade", 0) return?', ['85', '0', 'grade', 'KeyError'], 1, 'get() returns the supplied default when the key is absent.'],
        ['Which method gives key–value pairs?', ['values()', 'items()', 'keys()', 'append()'], 1, 'items() provides each key together with its value.'],
    ]),
    control: lesson('control', '/python/control-statements', 'Python Control Statements', 'Use if to choose what runs, for to go through an iterable, and while to repeat until a condition becomes false.', 'for number in range(3):\n    print(number)  # Prints 0, 1 and 2', [
        ['What is the last value in range(3)?', ['0', '1', '2', '3'], 2, 'range(3) goes from 0 up to, but not including, 3.'],
        ['Which keyword exits a loop immediately?', ['if', 'continue', 'else', 'break'], 3, 'break exits the nearest enclosing loop.'],
        ['Which keyword checks a second condition after if?', ['else', 'elif', 'for', 'return'], 1, 'elif tests another condition if the earlier condition was false.'],
    ]),
    functions: lesson('functions', '/python/functions', 'Python Functions', 'A function groups reusable instructions. Arguments provide values when you call it. return sends a result back to the caller.', 'def double(number):\n    return number * 2\n\nprint(double(6))  # 12', [
        ['Which keyword defines a function?', ['def', 'return', 'for', 'import'], 0, 'def introduces a function definition.'],
        ['What does double(6) return in the example?', ['6', '8', '12', 'None'], 2, 'The function multiplies its argument by two and returns the result.'],
        ['What does a Python function return without an explicit return value?', ['0', 'False', 'An empty string', 'None'], 3, 'Python returns None when a function ends without returning a value.'],
    ]),
    files: lesson('files', '/python/file-processing', 'Python File Processing', 'Use open() with a mode to read or write a file. A with block closes the file automatically. Read mode keeps the file unchanged.', 'with open("notes.txt", "r", encoding="utf-8") as file:\n    print(file.read())', [
        ['Which file mode opens an existing file for reading?', ['a', 'w', 'r', 'x'], 2, 'r is read mode. It does not overwrite the file.'],
        ['Why use with open(...) as file?', ['It changes the encoding', 'It closes the file automatically', 'It renames the file', 'It only reads the first line'], 1, 'The context manager closes the file when execution leaves the block.'],
        ['Which mode adds text at the end without clearing existing content?', ['a', 'w', 'r', 'x'], 0, 'Append mode adds content at the end of an existing file.'],
    ]),
    numpy: lesson('numpy', '/python/numpy', 'NumPy Arrays', 'A NumPy array stores values in a regular shape. It can apply arithmetic to many items at once, which is useful when working with tables and numerical data.', 'import numpy as np\nvalues = np.array([2, 4, 6])\nprint(values * 2)  # [4 8 12]', [
        ['What does the shape of a 2-row, 3-column array show?', ['(3, 2)', '(2, 3)', '(6,)', '(1, 6)'], 1, 'The first dimension is the number of rows and the second is the number of columns.'],
        ['What happens when an array [2, 4, 6] is multiplied by 2?', ['Each value doubles', 'The array is repeated twice', 'Only the first value doubles', 'The shape becomes 2 by 3'], 0, 'NumPy applies scalar multiplication to every element.'],
        ['What does ndarray.ndim count?', ['Individual values', 'Bytes', 'Dimensions', 'Columns only'], 2, 'ndim is the number of axes or dimensions.'],
    ]),
    html: lesson('html', '/html/elements', 'HTML Elements', 'HTML gives web content structure. Most elements use an opening and closing tag. Attributes add information, such as the destination of a link or an image description.', '<a href="/notes">Study notes</a>\n<img src="diagram.png" alt="Computer parts diagram">', [
        ['Which attribute sets a link’s destination?', ['src', 'class', 'href', 'alt'], 2, 'The href attribute on an anchor specifies its destination.'],
        ['Which element creates a paragraph?', ['<h1>', '<p>', '<ul>', '<img>'], 1, 'Use <p> for a paragraph of text.'],
        ['Which attribute gives an image a text alternative?', ['title', 'height', 'name', 'alt'], 3, 'alt provides a text alternative for readers who cannot see the image.'],
    ]),
    css: lesson('css', '/web-design/css', 'CSS', 'A CSS rule chooses elements with a selector and styles them with declarations. The box model separates content, padding, border and margin.', '.card {\n  box-sizing: border-box;\n  width: 200px;\n  padding: 12px;\n}', [
        ['Which selector matches elements with class="card"?', ['#card', 'card', '.card', '*card'], 2, 'A period introduces a CSS class selector.'],
        ['With border-box and width: 200px, what does the 200px include?', ['Content only', 'Content, padding and border', 'Only the margin', 'Padding and margin only'], 1, 'border-box includes content, padding and border in the declared width.'],
        ['Which property adds space outside an element’s border?', ['padding', 'outline', 'gap', 'margin'], 3, 'margin adds space outside the border. Padding is inside it.'],
    ]),
    iot: lesson('iot', '/iot/introduction', 'IoT Fundamentals', 'IoT connects devices so they can share readings and act on them. Sensors measure conditions. Actuators take physical actions, often based on those measurements.', 'A soil sensor measures moisture. A controller reads it and turns on a water pump when the soil gets too dry.', [
        ['Which device measures temperature?', ['A sensor', 'A relay', 'A motor', 'A speaker'], 0, 'A temperature sensor measures conditions in the environment.'],
        ['Which part turns a smart water pump on or off?', ['A display', 'An actuator or relay', 'A PDF file', 'A temperature chart'], 1, 'An actuator or relay changes the physical state of the pump.'],
        ['Why connect IoT devices to a network?', ['To remove sensors', 'To prevent automation', 'To exchange readings or commands', 'To turn every device into a server'], 2, 'A network lets devices send data and receive instructions.'],
    ]),
    it: lesson('it', '/olevel/chapter-1', 'IT Tools and Computer Fundamentals', 'Input devices send data to a computer. The processor works on that data and output devices present the result. RAM holds information in use and storage keeps files for later.', 'When you type a report, the keyboard sends input, the processor handles it, the monitor displays it, and the drive stores the saved file.', [
        ['Which device sends typed text into a computer?', ['Monitor', 'Keyboard', 'Speaker', 'Plotter'], 1, 'A keyboard sends keystrokes to the computer, so it is an input device.'],
        ['Which output device displays a document?', ['Scanner', 'Microphone', 'Monitor', 'Mouse'], 2, 'A monitor presents information visually.'],
        ['Which keeps a saved file after shutdown?', ['RAM', 'CPU register', 'Cache', 'SSD'], 3, 'An SSD is non-volatile storage. RAM and CPU cache normally lose their contents when power is removed.'],
    ]),
    ccc: lesson('ccc', '/ccc/chapter-1', 'CCC Computer Basics', 'Learn the difference between hardware and software, input and output devices, and temporary memory and permanent storage.', 'A scanner sends a paper image into the computer. A printer produces an output copy. The image file can be saved on a drive.', [
        ['Which of these is system software?', ['Operating system', 'Keyboard', 'Monitor', 'USB cable'], 0, 'An operating system manages hardware and provides services to applications.'],
        ['Which device converts paper documents into digital images?', ['Printer', 'Scanner', 'Speaker', 'Monitor'], 1, 'A scanner captures information from paper and sends it to the computer.'],
        ['Which memory normally loses data when power is switched off?', ['SSD', 'USB drive', 'RAM', 'DVD'], 2, 'RAM is volatile working memory.'],
    ]),
} satisfies Record<string, Lesson>;

export type StudyTopic = keyof typeof lessons;
export const studyTopics = Object.entries(lessons).map(([id, item]) => ({ id: id as StudyTopic, title: item.title }));
export const getStudyLessonForTopic = (topic: StudyTopic): Lesson => lessons[topic];

export function getStudyLesson(page: string | null | undefined): Lesson | undefined {
    const exact = Object.values(lessons).find(item => item.path === page);
    if (exact) return exact;
    if (page === '/python' || page === '/python/handwritten-notes' || page === '/python/scope-module') return lessons.python;
    if (page === '/python/library-functions') return lessons.functions;
    if (page === '/html' || page === '/html/intro' || page === '/html/notes' || page === '/web-design') return lessons.html;
    if (page === '/web-design/css/learn/box-sizing') return lessons.css;
    if (page === '/iot' || page === '/iot/notes') return lessons.iot;
    if (page === '/ccc' || page === '/ccc/tests') return lessons.ccc;
    if (page === '/it-tools' || page === '/notes') return lessons.it;
}

export function suggestedStudyTopic(page: string | null | undefined): StudyTopic {
    const current = getStudyLesson(page);
    return studyTopics.find(topic => lessons[topic.id] === current)?.id ?? 'it';
}

export function getQuickQuestions(topic: StudyTopic, mixed = false) {
    const related: Partial<Record<StudyTopic, StudyTopic>> = {
        ccc: 'it', it: 'ccc', iot: 'it', css: 'html', html: 'css',
        lists: 'python', control: 'python', functions: 'python', python: 'lists', tuples: 'lists',
        dictionary: 'lists', files: 'python', numpy: 'lists',
    };
    const extra = related[topic];
    return mixed && extra ? [...lessons[topic].questions, ...lessons[extra].questions.slice(0, 2)] : lessons[topic].questions;
}

export function practiceFollowUp(question: StudyQuestion): StudyQuestion {
    const text = question.prompt.toLowerCase();
    // Match a narrower concept before a broader subject.
    const matches: [RegExp, StudyTopic, number][] = [
        [/\bslic(?:e|ing)\b|स्लाइस/u, 'lists', 1],
        [/\bappend\(\)|\badd.*(?:end|list)\b/u, 'lists', 2],
        [/\bpython\b.*\b(?:list|index)\b/u, 'lists', 0],
        [/\b(?:input device|scanner)\b|इनपुट डिवाइस/u, 'it', 0],
        [/\b(?:output device|monitor|printer)\b|आउटपुट डिवाइस/u, 'it', 1],
        [/\b(?:ssd|ram|non.volatile|storage device)\b|स्टोरेज/u, 'it', 2],
        [/\boperating system\b|ऑपरेटिंग सिस्टम/u, 'ccc', 0],
        [/\b(?:href|anchor tag)\b/u, 'html', 0],
        [/\b(?:box.sizing|border.box|padding)\b/u, 'css', 1],
        [/\b(?:sensor|temperature)\b|सेंसर/u, 'iot', 0],
    ];
    const match = matches.find(([pattern]) => pattern.test(text));
    const candidate = match ? lessons[match[1]].questions[match[2]] : undefined;
    if (candidate && candidate.prompt.toLowerCase() !== text && !text.includes(candidate.prompt.toLowerCase())) {
        return { ...candidate, id: question.id + '-follow-up' };
    }

    // Turn an unmatched question into a short correction check with fresh choices.
    const correct = question.options[question.answer];
    const distractors = question.options.filter((option, index) => index !== question.answer && option !== correct).slice(0, 2);
    return {
        id: question.id + '-follow-up',
        topic: question.topic,
        prompt: 'Which revision note captures the correct idea from the previous question?',
        options: [...distractors.map(option => 'Remember: ' + option), 'Remember: ' + correct],
        answer: distractors.length,
        explanation: question.explanation,
    };
}

export function createExamPlan(course: StudyCourse, topic: StudyTopic, minutes: number) {
    const total = Number.isFinite(minutes) ? Math.min(120, Math.max(5, Math.round(minutes))) : 15;
    const review = Math.round(total * .4);
    const practice = Math.round(total * .4);
    const selected = course === 'CCC' ? 'ccc' : topic;
    const notesPath = selected === 'python' ? '/python/handwritten-notes'
        : selected === 'iot' ? '/iot/notes' : selected === 'css' ? '/html/notes'
            : selected === 'ccc' ? '/ccc' : '/notes';
    return {
        total, topic: selected, title: lessons[selected].title, notesPath,
        testPath: course === 'CCC' ? '/dashboard?course=ccc#tests' : '/dashboard?course=olevel#tests',
        steps: [
            { minutes: review, label: 'Revise the basics', detail: 'Read the recap and work through one example.' },
            { minutes: practice, label: 'Do a practice round', detail: 'Answer five questions in chat.' },
            { minutes: total - review - practice, label: 'Review your answers', detail: 'Revisit missed topics before opening a full test.' },
        ],
    };
}

export function interpretStudyRequest(text: string): { mode: StudyMode; course?: StudyCourse; minutes?: number } | undefined {
    const question = text.trim();
    if (/\b(?:my mistakes|my wrong answers|meri galti|mere galat)\b|मेरी गलत|मेरे गलत/iu.test(question)) return { mode: 'mistakes' };
    if (/\b(?:exam prep|revision plan|study plan|exam ki taiyari)\b|परीक्षा की तैयारी|रिवीजन प्लान|(?:^|\b)\d{1,3}\s*(?:min(?:ute)?s?\b|मिनट)/iu.test(question)) {
        const duration = question.match(/(\d{1,3})\s*(?:min(?:ute)?s?\b|मिनट)/iu);
        const course = /\bCCC\b|सीसीसी/iu.test(question) ? 'CCC' : /\bO[\s-]*Level\b|ओ लेवल/iu.test(question) ? 'O Level' : undefined;
        return { mode: 'prep', course, minutes: duration ? Number(duration[1]) : undefined };
    }
    if (/^(?:start |give me (?:a )?|start a )?(?:quick )?quiz[.!]?$/iu.test(question) || /क्विज़ शुरू|क्विज शुरू/u.test(question)) return { mode: 'quiz' };
    if (/study this page|learn this page|इस पेज से पढ़ो/iu.test(question)) return { mode: 'lesson' };
}
