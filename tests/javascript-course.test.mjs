import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

const read = file => readFileSync(new URL('../src/' + file, import.meta.url), 'utf8');
const chapters = JSON.parse(read('data/javascript-course.json'));
const helpers = {};
vm.runInNewContext(ts.transpileModule(read('components/javascript-course/examples.ts'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText, { exports: helpers });

function flatten(nodes) {
    return nodes.flatMap(node => [node, ...flatten(node.children ?? [])]);
}

const blocks = chapters.flatMap(chapter => flatten(chapter.nodes));
const examples = blocks.filter(node => node.code).map(node => node.code);

test('source chapters, nested practice questions and existing Knobly topics remain accessible', () => {
    const ids = chapters.map(chapter => chapter.id);
    assert.equal(new Set(ids).size, 29);
    assert.equal(ids.length, 29);
    for (const id of ['variable-quiz', 'switch-statements', 'string-functions', 'user-functions',
        'javascript-events', 'this-keyword', 'dom-manipulation', 'es6-features']) assert.ok(ids.includes(id));
    assert.equal(blocks.filter(node => node.tag === 'practice').length, 13);
    assert.equal(examples.length, 45);
    assert.equal(blocks.filter(node => node.rows).length, 11);
    for (const chapter of chapters) assert.match(chapter.note, /[\u0900-\u097f]/);
    for (const {rows} of blocks.filter(node => node.rows)) {
        assert.ok(rows.every(row => row.length === rows[0].length));
    }
});

test('every practice question has English and Hindi together, including older sets', () => {
    const sizes = {};
    for (const {id, nodes} of chapters) {
        const practice = nodes.find(node => node.tag === 'practice');
        if (!practice) continue;
        const lists = practice.children.filter(node => node.tag === 'ol');
        sizes[id] = lists[0].children.length;
        for (const list of lists) {
            for (const item of list.children) {
                const prompt = item.hi ? item : item.children?.find(child => child.hi);
                assert.match(prompt?.text ?? '', /[A-Za-z]/, id);
                assert.match(prompt?.hi ?? '', /[\u0900-\u097f]/, id);
            }
        }
    }
    assert.deepEqual(sizes, {
        'variable-practice': 6, 'variable-quiz': 4, operators: 10, 'conditional-operator': 13,
        'if-statement': 12, 'if-else-statement': 14, 'else-if-statement': 11, 'complex-conditions': 4,
        'while-loops': 5, 'switch-statements': 4, functions: 4, 'string-functions': 4, 'user-functions': 3,
    });
});

test('conditional exercises keep their sample results behind the answer control', () => {
    for (const id of ['conditional-operator', 'if-statement', 'if-else-statement', 'else-if-statement']) {
        const practice = chapters.find(c => c.id === id).nodes.find(node => node.tag === 'practice');
        for (const question of practice.children.find(node => node.tag === 'ol').children) {
            const answer = question.children.find(node => node.tag === 'answer');
            assert.match(answer.text, /.+ → .+/, question.text);
        }
    }
});

test('all JavaScript quiz questions and explanations include Hindi', () => {
    const source = read('app/web-design/javascript/quiz/page.tsx');
    const quiz = {};
    const compiled = ts.transpileModule(source, {
        compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React, target: ts.ScriptTarget.ES2022 },
    }).outputText;
    vm.runInNewContext(compiled, {
        exports: quiz, require: () => ({}), React: { createElement: (_, props) => props },
    });
    const { questions } = quiz.default();
    assert.equal(questions.length, 12);
    for (const item of questions) {
        assert.match(item.questionHi, /[\u0900-\u097f]/);
        assert.match(item.explanationHi, /[\u0900-\u097f]/);
        assert.ok(item.options[item.correctAnswer]);
    }
});

test('arithmetic practice has ten questions with matching sample outputs', () => {
    const chapter = chapters.find(item => item.id === 'operators');
    const set = chapter.nodes.find(node => node.tag === 'practice');
    const questions = set.children.find(node => node.tag === 'ol').children;
    const minutes = 135;
    assert.deepEqual(questions.map(item => item.children.find(child => child.tag === 'answer').text), [
        (12 * 7 / 2) + ' cm²', (15 * 8) + ' m²', '₹' + (5000 * 6 * 2 / 100),
        (25 * 9 / 5 + 32) + ' °F', (3.14 * 7 ** 2) + ' cm²', String((72 + 84 + 90) / 3),
        '₹' + (200 - 3 * 45 - 2 * 10), '₹' + (800 - 800 * 15 / 100),
        (47 % 6) + ' chocolates', Math.floor(minutes / 60) + ' hours ' + (minutes % 60) + ' minutes',
    ]);
});

test('the editor prepares valid examples and preserves the deliberate syntax exercise', () => {
    for (const source of examples) {
        const {code, html} = helpers.prepareExample(source);
        if (source.startsWith('// Invalid variable')) {
            assert.throws(() => new vm.Script(code), SyntaxError);
            continue;
        }
        const script = new vm.Script(code, {filename: source.split('\n')[0]});
        if (!html) {
            script.runInNewContext({
                document: {write() {}, writeln() {}},
                console: {log() {}},
                prompt: () => null, confirm: () => false, alert() {},
            }, {timeout: 500});
        }
    }
});

test('markup is kept as text in the reader and separated from handlers in the editor', () => {
    const source = examples.find(code => code.startsWith('// Click Event Example'));
    assert.match(source, /<button onclick="changeColor\(\)">Change Color<\/button>/);
    const {code, html} = helpers.prepareExample(source);
    assert.match(html, /<form onsubmit=/);
    assert.doesNotMatch(html, /function validateForm/);
    assert.match(code, /function changeColor/);
    assert.match(code, /function validateForm/);
    assert.ok(examples.some(code => code.includes('document.write("<h3>Today is: </h3>")')));
});
