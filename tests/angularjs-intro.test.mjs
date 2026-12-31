import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';
import * as jsx from 'react/jsx-runtime';
import { renderToStaticMarkup } from 'react-dom/server';
import { parseHTML } from 'linkedom';
import * as icons from 'lucide-react';

const read = path => readFileSync(new URL('../src/' + path, import.meta.url), 'utf8');
const path = '/web-design/angularjs';
function load(file, imports = {}) {
    const exports = {};
    const deps = { 'react/jsx-runtime': jsx, 'next/link': { default: 'a' }, 'lucide-react': icons, ...imports };
    const { outputText } = ts.transpileModule(read(file), { compilerOptions: {
        module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX,
    } });
    vm.runInNewContext(outputText, { exports, require: key => { assert.ok(key in deps, key); return deps[key]; } });
    return exports;
}

test('O Level launcher, course page, search and exam review point to the AngularJS lesson', () => {
    const chapters = read('app/page.tsx').split('const WEB_DESIGN_CHAPTERS')[1].split('];')[0];
    assert.ok(chapters.includes("link: '" + path + "'"));
    const course = load('app/web-design/page.tsx').default;
    const { document } = parseHTML(renderToStaticMarkup(course()));
    assert.equal(document.querySelector('a[href="' + path + '"] h3').textContent, 'AngularJS');
    const pages = load('lib/knobly-pages.ts');
    const { destinations, searchItems } = load('lib/launcher-search.ts', {
        './knobly-pages': pages, './html-task-list': { TASKS: {} },
    });
    for (const term of ['AngularJS', 'Angular JS']) assert.equal(searchItems(term, destinations([], []))[0].link, path);
    assert.equal(pages.getKnoblyContext(path).notes, path);
    assert.equal(load('lib/review-model.ts').reviewLesson({ title: 'Web Designing Full Mock 01' }, 'AngularJS 1.x'), path);
});

test('the first program stays printable code, with matching input and output and no live legacy script', () => {
    const example = load('app/web-design/angularjs/Example.tsx', { react: {
        useRef: () => ({ current: null }), useState: initial => [initial, () => {}],
    } });
    const lesson = load('app/web-design/angularjs/page.tsx', {
        './Example': example, '@/lib/seo': { metadataFor: url => ({ url }) },
    });
    assert.equal(lesson.metadata.url, path);
    const { document } = parseHTML(renderToStaticMarkup(lesson.default()));
    assert.equal(document.querySelector('script'), null);
    const source = document.querySelector('pre code').textContent;
    const program = parseHTML(source).document;
    assert.ok(program.head.querySelector('script[src$="angular.min.js"]'));
    const root = program.querySelector('[ng-app]');
    assert.equal(root.querySelector('input').getAttribute('ng-model'), 'name');
    assert.equal(root.querySelector('p[ng-bind]').getAttribute('ng-bind'), 'name');
    assert.ok(root.textContent.includes('{{ 5 + 5 }}'));
    assert.ok(document.querySelector('main').textContent.includes('angular.module("myApp", [])'));
});
