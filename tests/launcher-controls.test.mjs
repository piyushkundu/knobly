import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import * as jsx from 'react/jsx-runtime';

const source = readFileSync(new URL('../src/components/apps/LauncherControls.tsx', import.meta.url), 'utf8');
const code = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
}).outputText;
function setup(reduced = false) {
    let cursor = 0, nextTimer = 0;
    const timers = new Map(), cells = [];
    const react = {
        useEffect() {},
        useRef(initial) { return cells[cursor++] ??= {current: initial}; },
        useState(initial) {
            const i = cursor++;
            cells[i] ??= initial;
            return [cells[i], value => { cells[i] = value; }];
        },
    };
    const exports = {};
    const style = new Map();
    const target = {
        setPointerCapture() {},
        getBoundingClientRect: () => ({left:0, top:0, width:100, height:60, right:100, bottom:60}),
        style: {setProperty: (k,v) => style.set(k,v), removeProperty: k => style.delete(k)},
    };
    vm.runInNewContext(code, {
        exports, require: name => name === 'react' ? react : jsx,
        document: {body:{classList:{contains:()=>false}}},
        window: {matchMedia:()=>({matches:!reduced}), innerWidth:400, innerHeight:600},
        setTimeout(fn, delay) { timers.set(++nextTimer, {fn,delay}); return nextTimer; },
        clearTimeout(id) { timers.delete(id); },
    });
    return {
        controls: exports, style, timers,
        pointer: {currentTarget:target, pointerType:'mouse', clientX:95, clientY:10, pointerId:1, isPrimary:true, button:0},
        render(onClear) { cursor = 0; return exports.ClearRecent({onClear}).props; },
    };
}

test('holding confirms once, short presses and drags outside the button cancel', () => {
    let calls = 0;
    const h = setup();
    const button = h.render(() => calls++);
    button.onPointerDown(h.pointer);
    button.onPointerUp(h.pointer);
    button.onClick({ detail: 1 });
    assert.equal(h.timers.size, 0);
    button.onPointerDown(h.pointer);
    button.onPointerMove({...h.pointer,clientX:120});
    assert.equal(h.timers.size, 0);
    button.onPointerDown(h.pointer);
    button.onPointerCancel();
    assert.equal(h.timers.size, 0);
    assert.equal(calls, 0);
    button.onPointerDown(h.pointer);
    const [{delay,fn}] = h.timers.values();
    assert.equal(delay, 800);
    fn();
    assert.equal(calls, 1);
});

test('keyboard confirmation needs two activations and Escape cancels', () => {
    let calls = 0;
    const h = setup(), button = () => h.render(() => calls++);
    button().onClick({detail:0});
    assert.match(button()['aria-label'], /Confirm/);
    button().onKeyDown({key:'Escape'});
    button().onClick({detail:0});
    assert.equal(calls, 0);
    button().onClick({detail:0});
    assert.equal(calls, 1);
});

test('movement is bounded, resets on exit and is skipped for touch and reduced motion', () => {
    for (const reduced of [false,true]) {
        const { controls, pointer, style } = setup(reduced);
        controls.magneticMove({...pointer, pointerType:'touch'});
        assert.equal(style.size, 0);
        controls.magneticMove(pointer);
        assert.equal(style.has('--pull'), !reduced);
        controls.releaseMagnet(pointer);
        const tilt = controls.useVelocityTilt();
        tilt.onPointerMove({...pointer,timeStamp:1});
        tilt.onPointerMove({...pointer,clientX:1,timeStamp:10});
        if (!reduced) assert.match(style.get('--tilt'), / 3deg$/);
        else assert.equal(style.size, 0);
        tilt.onPointerLeave(pointer);
        assert.equal(style.size, 0);
        const pos = controls.menuPosition({clientX:385,clientY:580},218);
        assert.ok(pos.x + 190 < 400 && pos.y + 218 < 600);
        assert.equal(pos.origin, (385 - pos.x) + 'px ' + (580 - pos.y) + 'px');
    }
});
