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
const path = '/web-design/web-publishing';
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

test('Web Publishing opens from the chapter grid, search and results review', () => {
    const grid = read('app/page.tsx').split('const WEB_DESIGN_CHAPTERS')[1].split('];')[0];
    assert.ok(grid.includes("link: '" + path + "'"));
    const pages = load('lib/knobly-pages.ts');
    const { destinations, searchItems } = load('lib/launcher-search.ts', {
        './knobly-pages': pages, './html-task-list': { TASKS: {} },
    });
    for (const term of ['Web Publishing', 'web hosting', 'CGI']) assert.equal(searchItems(term, destinations([], []))[0].link, path);
    assert.equal(pages.getKnoblyContext(path).notes, path);
    assert.equal(load('lib/review-model.ts').reviewLesson({ title: 'Web Designing Full Mock 01' }, 'Web Publishing & Browsing'), path);
});

test('lesson has working topic anchors and both existing chapter papers', () => {
    const papers = load('lib/web-design-tests.ts');
    const lesson = load('app' + path + '/page.tsx', {
        './Practice': load('app' + path + '/Practice.tsx'),
        '@/lib/seo': { metadataFor: url => ({ url }) }, '@/lib/web-design-tests': papers,
    });
    assert.equal(lesson.metadata.url, path);
    const { document } = parseHTML(renderToStaticMarkup(lesson.default()));
    const links = Array.from(document.querySelectorAll('a'), a => a.getAttribute('href'));
    const topics = links.filter(href => href.startsWith('#'));
    assert.equal(topics.length, 7);
    for (const href of topics) assert.ok(document.querySelector(href));
    assert.deepEqual(links.filter(href => href.startsWith('/test/')), ['/test/olevel-m2-r51-publish-1', '/test/olevel-m2-r51-publish-2']);
    for (const term of ['SGML', 'Managed Hosting', 'CGI', 'Stateless', 'Meta Search Engine', 'HTTP', 'Retrieval']) {
        assert.ok(document.querySelector('main').textContent.includes(term), term);
    }
});
