import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import * as jsxRuntime from 'react/jsx-runtime';
import ts from 'typescript';

const source = readFileSync(new URL('../src/components/ai/KnoblyAI.tsx', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022,
    jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true,
  },
}).outputText;

const mascot = () => null;
function findElement(tree, type) {
  if (Array.isArray(tree)) return tree.map(child => findElement(child, type)).find(Boolean);
  if (!tree || typeof tree !== 'object') return undefined;
  return tree.type === type ? tree : findElement(tree.props?.children, type);
}

// Model persistent Hooks/effect cleanup across route changes without loading the
// app's authentication, storage, or AI APIs. Every render must have the same
// ordered Hooks, including routes where the widget returns null.
function widgetHarness(initialPath = '/') {
  const hooks = [];
  const timers = new Map();
  const listeners = new Map();
  const observers = new Set();
  const stateHandles = [];
  let cursor = 0;
  let expectedCount;
  let pathname = initialPath;
  let pending = [];
  let timerId = 0;

  function hook(kind) {
    const index = cursor++;
    if (!hooks[index]) hooks[index] = { kind };
    assert.equal(hooks[index].kind, kind, `Hook ${index} changed order`);
    return hooks[index];
  }
  const react = {
    useState(initial) {
      const slot = hook('state');
      if (!('value' in slot)) {
        slot.value = initial;
        slot.set = update => { slot.value = typeof update === 'function' ? update(slot.value) : update; };
        stateHandles.push(slot);
      }
      return [slot.value, slot.set];
    },
    useRef(initial) {
      const slot = hook('ref');
      slot.value ??= { current: initial };
      return slot.value;
    },
    useCallback(callback) { hook('callback'); return callback; },
    useEffect(effect, dependencies) {
      const slot = hook('effect');
      if (!slot.dependencies || dependencies.some((value, i) => !Object.is(value, slot.dependencies[i]))) {
        pending.push(() => {
          slot.cleanup?.();
          slot.cleanup = effect();
          slot.dependencies = dependencies;
        });
      }
    },
  };
  const eventTarget = scope => ({
    addEventListener(type, callback) { listeners.set(scope + ':' + type, callback); },
    removeEventListener(type) { listeners.delete(scope + ':' + type); },
  });
  const schedule = (callback, delay) => {
    const id = ++timerId;
    timers.set(id, { callback, delay });
    return id;
  };
  const router = { push() { assert.fail('No navigation side effects expected'); } };
  const dependencies = {
    react: { __esModule: true, default: react, ...react },
    'react/jsx-runtime': jsxRuntime,
    'next/navigation': {
      useRouter: () => { hook('router'); return router; },
      usePathname: () => { hook('pathname'); return pathname; },
    },
    'lucide-react': new Proxy({}, { get: () => () => null }),
    './SafeAIContent': { SafeAIContent: () => null },
    './KnoblyMascot': { __esModule: true, default: mascot },
    './KnoblyStudy': { KnoblyStudy: () => null },
    './KnoblyAI.module.css': { __esModule: true, default: {} },
    '@/lib/workspace-settings': { readSettings:()=>({ai:'auto',voice:true}),settingsKey:'knobly-settings-v1' },
    '@/lib/ai-limits': { AI_LIMITS: { chatMessage: 8000 }, buildAIChatHistory: messages => messages },
    '@/lib/knobly-pages': { isKnoblyPage: () => false, getKnoblyContext: () => null },
    '@/lib/knobly-study': { interpretStudyRequest: () => undefined },
  };
  const exports = {};
  vm.runInNewContext(compiled, {
    exports,
    require(name) {
      if (!Object.hasOwn(dependencies, name)) throw new Error(`Unexpected dependency: ${name}`);
      return dependencies[name];
    },
    document: { ...eventTarget('document'), documentElement: { classList: { contains: () => true } } },
    window: eventTarget('window'),
    MutationObserver: class {
      observe() { observers.add(this); }
      disconnect() { observers.delete(this); }
    },
    setTimeout: schedule, setInterval: schedule,
    clearTimeout: id => timers.delete(id), clearInterval: id => timers.delete(id),
    fetch: () => { throw new Error('No network requests permitted'); },
  });

  return {
    timers, listeners, observers, stateHandles,
    render(path = pathname) {
      pathname = path;
      cursor = 0;
      pending = [];
      const tree = exports.default();
      expectedCount ??= cursor;
      assert.equal(cursor, expectedCount, 'Navigation changed the number of Hooks');
      pending.forEach(commit => commit());
      return tree;
    },
    runTimeout(delay) {
      const [id, timer] = [...timers].find(([, timer]) => timer.delay === delay) ?? [];
      assert.ok(timer, `Expected timeout ${delay}`);
      timers.delete(id);
      timer.callback();
    },
  };
}

for (const path of ['/dashboard', '/python/lists', '/html/tasks/1', '/html/compiler', '/python-lab', '/typing', '/ccc/tests', '/review/example', '/practice', '/superadmin']) {
  test(`home → ${path} → home shows the avatar only away from home`, () => {
    const widget = widgetHarness();
    assert.equal(findElement(widget.render('/'), mascot), undefined);
    assert.equal(findElement(widget.render(path), mascot)?.props.page, path);
    assert.equal(widget.timers.size, 0);
    assert.equal(widget.observers.size, 1);
    assert.equal(findElement(widget.render('/'), mascot), undefined);
    assert.ok(widget.listeners.has('window:toggle-knobly-ai'));
  });
}

test('exam screens remove the launcher and any open chat until the student leaves', () => {
  const widget = widgetHarness('/dashboard');
  widget.render();
  widget.listeners.get('window:toggle-knobly-ai')();
  assert.ok(findElement(widget.render(), 'aside'));
  assert.ok(widget.timers.size > 0);

  for (const path of ['/test/html-test-1', '/test/ccc-r4-computer', '/test-preview', '/exam-screens-preview']) {
    assert.equal(widget.render(path), null);
    assert.equal(widget.listeners.has('window:toggle-knobly-ai'), false);
    assert.equal(widget.listeners.has('document:keydown'), false);
    assert.equal(widget.timers.size, 0);
  }

  const review = widget.render('/review/example');
  assert.ok(findElement(review, mascot));
  assert.equal(findElement(review, 'aside'), undefined);
  assert.ok(widget.listeners.has('window:toggle-knobly-ai'));
});

test('the built-in home button can still open chat without mounting the avatar', () => {
  const widget = widgetHarness('/');
  const closed = widget.render();
  assert.equal(findElement(closed, 'aside'), undefined);
  widget.listeners.get('window:toggle-knobly-ai')();
  const opened = widget.render();
  assert.ok(findElement(opened, 'aside'));
  assert.equal(findElement(opened, mascot), undefined);
});

test('the shared chat delegates mascot playback without scheduling a second greeting', () => {
  const widget = widgetHarness();
  widget.render();
  assert.equal(widget.timers.size, 0);
  widget.render('/html/tasks/1');
  assert.equal(widget.timers.size, 0);
});

test('route visibility changes preserve the existing in-memory chat', () => {
  const widget = widgetHarness();
  widget.render();
  const chat = widget.stateHandles.find(slot => Array.isArray(slot.value));
  const messages = [{ role: 'user', content: 'Keep this chat' }];
  chat.set(messages);
  widget.render('/html/tasks/1');
  widget.render('/');
  assert.equal(chat.value, messages);
});
