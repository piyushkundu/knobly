import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';
import * as jsx from 'react/jsx-runtime';
import { renderToStaticMarkup } from 'react-dom/server';
import { parseHTML } from 'linkedom';
import * as icons from 'lucide-react';
import * as react from 'react';

const read = file => readFileSync(new URL('../src/' + file, import.meta.url), 'utf8');
const path = '/web-design/photoshop';
function load(file, imports = {}) {
    const exports = {};
    const Link = ({ href, children }) => jsx.jsx('a', { href, children });
    const deps = { 'react/jsx-runtime': jsx, 'next/link': { default: Link }, 'lucide-react': icons, react, ...imports };
    const { outputText } = ts.transpileModule(read(file), { compilerOptions: {
        module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX,
    } });
    vm.runInNewContext(outputText, { exports, require: key => { assert.ok(key in deps, key); return deps[key]; } });
    return exports;
}

test('Photoshop opens from O Level, Hindi search and chapter review', () => {
    const grid = read('app/page.tsx').split('const WEB_DESIGN_CHAPTERS')[1].split('];')[0];
    assert.ok(grid.includes("link: '" + path + "'"));
    const pages = load('lib/knobly-pages.ts');
    const { destinations, searchItems } = load('lib/launcher-search.ts', {
        './knobly-pages': pages, './html-task-list': { TASKS: {} },
    });
    for (const term of ['Photoshop', 'Photo Editor', 'फोटोशॉप']) {
        assert.equal(searchItems(term, destinations([], []))[0].link, path);
    }
    assert.equal(pages.getKnoblyContext(path).notes, path);
    assert.equal(load('lib/review-model.ts').reviewLesson({ title: 'Web Designing Full Mock 01' }, 'Photoshop & Photo Editing'), path);
});

const revision = load('app' + path + '/revision.ts');

test('lesson includes all anchors, tool groups, colour demo, shortcuts and both chapter tests', () => {
    const lesson = load('app' + path + '/page.tsx', {
        './Workshop': load('app' + path + '/Workshop.tsx'),
        './Questions': load('app' + path + '/Questions.tsx', { './revision': revision }),
        './revision': revision, '@/lib/seo': { metadataFor: url => ({ url }) },
        '@/lib/web-design-tests': load('lib/web-design-tests.ts'),
    });
    assert.equal(lesson.metadata.url, path);
    const { document } = parseHTML(renderToStaticMarkup(lesson.default()));
    const links = Array.from(document.querySelectorAll('a'), a => a.getAttribute('href'));
    for (const href of links.filter(href => href.startsWith('#'))) assert.ok(document.querySelector(href));
    assert.deepEqual(links.filter(href => href.startsWith('/test/')), ['/test/olevel-m2-r51-photo-1', '/test/olevel-m2-r51-photo-2']);
    assert.equal(document.querySelectorAll('input[type=range]').length, 3);
    assert.equal(document.querySelectorAll('#shortcuts dd').length, 88);
    for (const term of ['Marquee', 'Navigator', 'Grayscale', 'Magic Eraser', 'Transform', 'History', 'Smudge', 'Color Balance']) {
        assert.ok(document.querySelector('main').textContent.includes(term), term);
    }
});

test('40 original MCQs have unique prompts, four distinct options and one explained answer', () => {
    assert.equal(revision.questions.length, 40);
    assert.equal(new Set(revision.questions.map(q => q[0])).size, 40);
    for (const [prompt, options, correct, reason] of revision.questions) {
        assert.equal(options.length, 4, prompt);
        assert.equal(new Set(options).size, 4, prompt);
        assert.ok(options.includes(correct), prompt);
        assert.ok(reason.length > 10, prompt);
    }
});
