import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import vm from 'node:vm';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';

const require = createRequire(import.meta.url);
function load(path) {
    const source = readFileSync(path, 'utf8');
    const { outputText } = ts.transpileModule(source, { fileName: path, compilerOptions: {
        module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX,
    } });
    const exports = {};
    vm.runInNewContext(outputText, {
        exports, URL, process, console,
        require: name => name === 'server-only' ? {} : require(name),
    });
    return exports;
}
const { readTaskTarget } = load('src/lib/task-target.ts');
const { default: Frame, TaskTargetProvider } = load('src/components/html/TaskTargetFrame.tsx');
const { TASKS } = load('src/lib/html-task-list.ts');
function render(target, src) {
    return renderToStaticMarkup(createElement(TaskTargetProvider, { target },
        createElement(Frame, { src, title: 'Target reference', sandbox: 'allow-scripts' })));
}

test('all reference documents render inline with no iframe URL, including repeated views', async () => {
    const paths = Object.values(TASKS).map(task => '/html-tasks/' + task.file);
    for (const file of readdirSync('public/style-course')) {
        if (file.endsWith('.html')) paths.push('/style-course/' + file);
    }
    assert.ok(paths.length > Object.keys(TASKS).length);
    for (const src of paths) {
        const target = await readTaskTarget(src);
        assert.equal(target?.src, src);
        assert.ok(target.html.trim());
        const markup = render(target, src);
        assert.match(markup, /^<iframe srcdoc="/i);
        assert.match(markup, /sandbox="allow-scripts"/);
        assert.doesNotMatch(markup, /\ssrc="\//i);
        assert.equal(render(target, src), markup);
    }
});

test('preserve media paths and keep fragment navigation inside the embedded document', async () => {
    const target = await readTaskTarget('/html-tasks/task10.html');
    assert.match(target.html, /src="\/html-tasks\/company_video.mp4"/);
    assert.match(target.html, /href="about:srcdoc#home"/);
    assert.match(target.html, /src="data:image\/jpeg;base64,/);
});

test('reject unrelated paths and never navigate an iframe to a missing or stale target', async () => {
    for (const src of ['/html-tasks/../secret.html', '/other/task1.html', 'https://example.org/a.html']) {
        assert.equal(await readTaskTarget(src), null);
    }
    const src = '/html-tasks/task1.html';
    for (const target of [null, { src: '/html-tasks/task2.html', html: 'wrong task' }]) {
        const markup = render(target, src);
        assert.doesNotMatch(markup, /<iframe|wrong task/);
        assert.match(markup, /Open target in a new tab/);
    }
});
