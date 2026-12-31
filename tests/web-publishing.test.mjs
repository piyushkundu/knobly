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
    vm.runInNewContext(outputText, { exports, window: imports.window, require: key => { assert.ok(key in deps, key); return deps[key]; } });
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
        './Practice': demo(),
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

function demo(imports = {}) {
    const css = { default: {} };
    const scene = load('app' + path + '/PublishingScene.tsx', { './publishing.module.css': css });
    return load('app' + path + '/Practice.tsx', {
        './publishing.module.css': css, './PublishingScene': scene, ...imports,
    });
}

test('animation plays in order, cancels timers on pause or navigation and replays', () => {
    const state = [];
    let cursor, cleanup, effect, tick;
    const { PublishingDemo } = demo({
        react: {
            useState(initial) {
                const slot = cursor++;
                state[slot] ??= initial;
                return [state[slot], value => { state[slot] = value; }];
            },
            useEffect(callback) { effect = callback; },
        },
        window: {
            setTimeout(callback) { tick = callback; return 1; },
            clearTimeout() { tick = undefined; },
        },
    });
    function render(expected) {
        cleanup?.();
        cursor = 0;
        const tree = PublishingDemo();
        cleanup = effect();
        const { document } = parseHTML(renderToStaticMarkup(tree));
        assert.ok(document.querySelector('code').textContent.includes(expected));
        assert.equal(document.querySelectorAll('[aria-current=step]').length, 1);
        const [, panel] = tree.props.children;
        const [chapters, , controls] = panel.props.children;
        return {
            select: i => chapters.props.children[i].props.onClick(),
            toggle: controls.props.children[1].props.onClick,
        };
    }
    render('file:///').toggle();
    render('public_html').toggle();
    const paused = render('public_html');
    assert.equal(tick, undefined);
    paused.toggle();
    render('public_html');
    tick();
    render('192.0.2.10');
    tick();
    render('GET /notice.html');
    tick();
    render('200 OK');
    tick();
    const finished = render('200 OK');
    assert.equal(tick, undefined);
    finished.toggle();
    render('file:///').select(2);
    render('192.0.2.10');
    assert.equal(tick, undefined);
});
