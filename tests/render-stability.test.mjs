import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';
import * as React from 'react';
import * as jsxRuntime from 'react/jsx-runtime';
import {renderToStaticMarkup} from 'react-dom/server';

function load(file, dependencies, globals = {}) {
    const exports = {};
    const compiled = ts.transpileModule(readFileSync(new URL('../' + file, import.meta.url), 'utf8'), {
        compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX},
    }).outputText;
    vm.runInNewContext(compiled, {exports, ...globals, require(name) {
        assert.ok(Object.hasOwn(dependencies, name), name);
        return dependencies[name];
    }});
    return exports.default;
}

test('NumPy initial HTML stays identical across independent server/client random sources', () => {
    function markup(random) {
        const math = Object.create(Math);
        math.random = random;
        const Page = load('src/app/python/numpy/page.tsx', {
            react: React, 'react/jsx-runtime': jsxRuntime,
            'next/link': {default: ({children, href}) => React.createElement('a', {href}, children)},
            'lucide-react': new Proxy({}, {get: () => () => null}),
        }, {Math: math});
        return renderToStaticMarkup(React.createElement(Page));
    }
    assert.ok(markup(() => 0) === markup(() => 0.99), 'Initial HTML depends on random values');
});

function clockHarness() {
    const cells = [], effects = [], timers = new Map();
    let cursor = 0, nextTimer = 0, rendering = false;
    let now = Date.parse('2026-01-10T12:00:00Z');
    const clock = class extends Date {
        constructor(...args) { super(...(args.length ? args : [now])); }
        static now() { assert.equal(rendering, false, 'Clock read during render'); return now; }
    };
    function slot(initial) {
        const index = cursor++;
        if (!(index in cells)) cells[index] = initial();
        return index;
    }
    const react = {
        useState(initial) {
            const index = slot(() => typeof initial === 'function' ? initial() : initial);
            return [cells[index], next => { cells[index] = typeof next === 'function' ? next(cells[index]) : next; }];
        },
        useMemo(make, deps) {
            const i = slot(() => null);
            if (!cells[i] || deps.some((value, k) => !Object.is(value, cells[i].deps[k]))) {
                cells[i] = {value: make(), deps};
            }
            return cells[i].value;
        },
        useRef: initial => cells[slot(() => ({current: initial}))],
        useCallback(callback) { slot(() => null); return callback; },
        useEffect(setup) { slot(() => { effects.push(setup); return null; }); },
    };
    const addTimer = repeat => (callback, delay) => {
        const id = ++nextTimer;
        timers.set(id, {callback, delay, repeat});
        return id;
    };
    const cleanups = [];
    return {
        react, cells, timers,
        globals: {Date: clock, setTimeout: addTimer(false), setInterval: addTimer(true),
            clearTimeout: id => timers.delete(id), clearInterval: id => timers.delete(id)},
        render(Component, props) {
            cursor = 0; rendering = true;
            try { return Component(props); } finally { rendering = false; }
        },
        mount() { for (const setup of effects) { const cleanup = setup(); if (cleanup) cleanups.push(cleanup); } },
        tick(delay, elapsed = 0) {
            now += elapsed;
            for (const [id, timer] of [...timers]) if (timer.delay === delay) {
                if (!timer.repeat) timers.delete(id);
                timer.callback();
            }
        },
        cleanup() { cleanups.forEach(fn => fn()); assert.equal(timers.size, 0, 'Leaked clock timer'); },
    };
}

function nodes(tree, type) {
    if (!tree || typeof tree !== 'object') return [];
    return [...(tree.type === type ? [tree] : []), ...[tree.props?.children].flat(Infinity).flatMap(child => nodes(child, type))];
}

test('app badges use a client clock, expire while open, reject future dates and clean up timers', () => {
    const h = clockHarness(), Card = () => null;
    const Grid = load('src/components/apps/AppGrid.tsx', {
        react: h.react, 'react/jsx-runtime': jsxRuntime,
        'framer-motion': {motion: {div: 'div'}}, './AppCard': {default: Card},
    }, h.globals);
    const apps = [
        {id: 'recent', created_at: '2026-01-10T11:00:00Z'},
        {id: 'expired', created_at: '2026-01-07T12:00:00Z'},
        {id: 'future', created_at: '2026-01-11T12:00:00Z'},
        {id: 'invalid', created_at: 'not-a-date'}, {id: 'missing'},
    ];
    const before = structuredClone(apps), clicks = [];
    const props = {apps, favourites: ['recent'], activeNav: 'home', performanceMode: false,
        onAppClick: app => clicks.push(app.id), onAppContextMenu() {}};
    const badges = () => nodes(h.render(Grid, props), Card).map(node => node.props.isNew);
    assert.deepEqual(badges(), [false, false, false, false, false]);
    h.mount(); h.tick(0);
    assert.deepEqual(badges(), [true, false, false, false, false]);
    const card = nodes(h.render(Grid, props), Card)[0];
    assert.equal(card.props.isFavourite, true); card.props.onClick();
    assert.deepEqual(clicks, ['recent']);
    h.tick(60000, 3 * 24 * 60 * 60 * 1000);
    assert.equal(badges()[0], false);
    assert.deepEqual(apps, before);
    h.cleanup();
});

function mountHome(saved = new Map(), pathname = '/') {
    const h = clockHarness();
    const storage = {
        getItem: key => key === 'knobly_booted' ? 'true' : saved.get(key) ?? null,
        setItem: (key, value) => saved.set(key, value),
    };
    const Home = load('src/app/page.tsx', {
        'next/dynamic':{default:()=>()=>null},
        react: h.react, 'react/jsx-runtime': jsxRuntime,
        'next/navigation': {useRouter: () => ({push() {}})},
        '@/context/AuthContext': {useAuth: () => ({user: null})},
        '@/context/ThemeContext': {useTheme: () => ({isDark: false, wallpaper: ''})},
        'framer-motion': {AnimatePresence: () => null, motion: {div: 'div', button: 'button'}},
        'firebase/firestore': {collection() {}, query() {}, orderBy() {}, getDocs: async () => ({docs: [], empty: true})},
        '@/lib/firebase': {db: {}},
        '@/components/apps/AppCard': {openAppMenu() {}},
        '@/components/apps/AppOptions': {}, '@/components/apps/StudyExperience': {}, '@/components/apps/FocusKit': {default:()=>null}, '@/components/apps/Workspace': {Navigation:'navigation'}, '@/components/apps/MediaPanel': {},
        '@/components/apps/Activity': {default: () => null}, '@/components/apps/WorkspaceIcons': {},
        '@/components/apps/Settings': {default:'settings-panel'},
        '@/components/apps/MyProfile': {default:'student-profile'},
        '@/components/apps/StudentSync': {useStudent:()=>({}),useSyncStatus:()=>''},
        '@/lib/student-profile': {validProfile:()=>true,profilePicture:()=>'/knobly/portrait.webp'},
        '@/lib/workspace-settings': {defaults:{motion:'auto'},readSettings:()=>({motion:'auto'})},
        '@/components/apps/LayoutControls': {Appearance:'appearance'}, '@/lib/launcher-order': {
            readPreferences: () => ({pinned:[],layout:'grid',order:{}}), orderApps: apps => apps,
        }, '@/components/apps/Resources': {},
        './workspace.css': {}, '@/components/layout/LoadingView': {default: () => null}, '@/components/layout/BootScreen': { default: () => null },
        '@/components/auth/LoginModal': {default: () => null},
        '@/components/apps/LauncherControls': {ClearRecent: () => null},
        '@/components/apps/AppGrid': {default: 'app-grid'},
    }, {...h.globals, localStorage: storage, sessionStorage: storage,
        window: {location: {pathname}, innerWidth: 1200, addEventListener() {}, removeEventListener() {}},
        document: {body: {classList: {toggle() {}}}}, navigator: {}, fetch: async () => ({json: async () => ({})}),
    });
    h.render(Home); h.mount();
    return {h, Home};
}

test('Web Design links open the seven O Level icons even after leaving the launcher on a different screen', () => {
    const {h, Home} = mountHome(new Map([
        ['knobly-active-nav','settings'], ['knobly-active-tab','CCC'], ['knobly-it-tools-view','true'],
    ]), '/web-design');
    const view = h.render(Home);
    const grid = nodes(view,'app-grid');
    assert.equal(grid.length, 1);
    assert.deepEqual(Array.from(grid[0].props.apps, app => app.id), ['html','css','js','angularjs','w3css','photoshop','web-publishing']);
    nodes(view, 'button').find(button => button.props['aria-label'] === 'Back from Web Design').props.onClick();
    const gridAfterBack = nodes(h.render(Home), 'app-grid')[0];
    const web = gridAfterBack.props.apps.find(item => item.id === 'webdes');
    assert.ok(web, 'Back returns to O Level');
    gridAfterBack.props.onAppClick(web);
    assert.deepEqual(Array.from(nodes(h.render(Home),'app-grid')[0].props.apps, app => app.link),
        ['/html','/web-design/css','/web-design/javascript','/web-design/angularjs','/web-design/w3css','/web-design/photoshop','/web-design/web-publishing']);
    h.cleanup();
});

test('home icons default to Circular and Medium and restore changes from Settings only', () => {
    const saved = new Map();
    const renderHome = () => {
        const {h, Home} = mountHome(saved);
        const render = () => h.render(Home);
        const icons = () => {
            const shell = nodes(render(), 'div').find(item => item.props['data-icons']);
            return [shell.props['data-icons'], shell.props['data-icon-size']];
        };
        return {render, icons, cleanup:h.cleanup};
    };
    const first = renderHome();
    assert.deepEqual(first.icons(), ['circular','medium']);
    assert.equal(nodes(first.render(),'appearance').length,0);
    nodes(first.render(),'navigation')[0].props.go('settings');
    nodes(first.render(),'settings-panel')[0].props.choose('appearance');
    const controls = nodes(first.render(),'appearance')[0].props;
    controls.chooseIcons('squircle');
    controls.chooseSize('large');
    assert.deepEqual(first.icons(), ['squircle','large']);
    first.cleanup();
    const restored = renderHome();
    assert.deepEqual(restored.icons(), ['squircle','large']);
    restored.cleanup();
    saved.set('knobly-icons','3d');
    saved.set('knobly-icon-size','invalid');
    const fallback = renderHome();
    assert.deepEqual(fallback.icons(), ['circular','medium']);
    fallback.cleanup();
});

test('home uptime starts at mount, survives rerenders and releases its interval', () => {
    const {h, Home} = mountHome();
    h.tick(10000, 61000); h.render(Home);
    assert.ok(h.cells.includes('1 min'));
    h.tick(10000, 3600000); h.render(Home);
    assert.ok(h.cells.includes('1h 1m'));
    h.cleanup();
});

test('returning to Main reuses its ordered list without leaving another grid mounted', () => {
    const {h, Home} = mountHome();
    function read() {
        const tree = h.render(Home);
        const grids = nodes(tree, 'app-grid');
        assert.equal(grids.length, 1);
        const tabs = nodes(tree, 'nav').find(node => node.props['aria-label'] === 'App categories');
        return {apps: grids[0].props.apps, tabs: nodes(tabs, 'button')};
    }
    const main = read();
    main.tabs[1].props.onClick();
    const course = read();
    assert.notEqual(course.apps, main.apps);
    course.tabs[0].props.onClick();
    assert.equal(read().apps, main.apps);
    h.cleanup();
});

test('idle decorations and per-card entrances stay off, including in Performance mode', () => {
    const css = ['workspace', 'experience'].map(name =>
        readFileSync(new URL('../src/app/' + name + '.css', import.meta.url), 'utf8')).join('\n');
    assert.doesNotMatch(css, /(?:kd-drift|kd-twinkle|kd-drops|km-card)\b/);
    assert.doesNotMatch(css, /\.kd-nav\s*\{[^}]*transition:\s*width/);
    assert.doesNotMatch(css, /animation:\s*kd-blink[^;}]*infinite/);
});
