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
    assert.equal(blocks.filter(node => node.tag === 'practice').length, 12);
    assert.equal(blocks.filter(node => node.tag === 'li').length, 129);
    assert.equal(examples.length, 45);
    assert.equal(blocks.filter(node => node.rows).length, 11);
    for (const chapter of chapters) assert.match(chapter.note, /[\u0900-\u097f]/);
    for (const {rows} of blocks.filter(node => node.rows)) {
        assert.ok(rows.every(row => row.length === rows[0].length));
    }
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
