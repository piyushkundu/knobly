import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import * as jsx from 'react/jsx-runtime';
import * as icons from 'lucide-react';
import sharp from 'sharp';

test('the four home page captures have matching dimensions and no active content', async()=>{
    for(const [size,width,height] of [['desktop',1440,900],['mobile',390,843]]){
        const jpg=await sharp('public/knobly/history/2026-'+size+'.jpg').metadata();
        assert.deepEqual([jpg.width,jpg.height],[width,height]);
        const svg=readFileSync('public/knobly/history/2027-'+size+'.svg','utf8');
        assert.ok(svg.includes('viewBox="0 0 '+width+' '+height+'"'));
        assert.match(svg,/kd-shell/);
        assert.match(svg,/Good Evening, <span>Guest/);
        assert.ok(svg.includes('data:image/webp;base64,'));
        assert.doesNotMatch(svg,/<script|<iframe|<form\b|\shref=|\sonclick=|src="https?:|firebaseapp\.com/i);
    }
});

function history(){
    const source=readFileSync('src/components/apps/DesignHistory.tsx','utf8');
    const code=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022}}).outputText;
    const exports={}, values=[];
    let slot,active=false;
    const refs=[{current:{showModal(){active=true},close(){active=false}}},{current:{querySelectorAll:()=>[]}}];
    const react={
        useEffect(){},
        useRef:()=>refs[slot++],
        useState(initial){
            const i=slot++;
            if(values[i]===undefined)values[i]=initial;
            return [values[i],next=>values[i]=next];
        },
    };
    vm.runInNewContext(code,{exports,document:{fullscreenEnabled:false,fullscreenElement:null},
        require:key=>({react,'react/jsx-runtime':jsx,'lucide-react':icons})[key]});
    const nodes=()=>{
        slot=0;
        const elements=[];
        function add(node){
            if(Array.isArray(node))return node.forEach(add);
            if(!node?.props)return;
            if(typeof node.type==='function')return add(node.type(node.props));
            elements.push(node);
            add(node.props.children);
        }
        add(exports.default());
        return elements;
    };
    const click=label=>{
        const target=nodes().find(n=>n.type==='button' && (n.props['aria-label']===label ||
            [n.props.children].flat().includes(label)));
        assert.ok(target,label);
        return target.props.onClick();
    };
    return {click,active:()=>active,nodes,images:()=>nodes().filter(n=>n.type==='img').slice(2).map(n=>n.props.src)};
}
test('desktop, phone, comparison, zoom, full-window fallback and close stay inside About',async()=>{
    const h=history();
    h.click('View Knobly 2026 desktop preview');
    assert.equal(h.active(),true);
    assert.deepEqual(h.images(),['/knobly/history/2026-desktop.jpg']);
    h.click('Compare');
    assert.equal(h.images().length,2);
    h.click('Mobile');
    assert.deepEqual(h.images(),['/knobly/history/2026-mobile.jpg','/knobly/history/2027-mobile.svg']);
    h.click('2027');
    assert.deepEqual(h.images(),['/knobly/history/2027-mobile.svg']);
    h.click('Zoom in');
    const zoom=()=>h.nodes().find(n=>n.type==='output').props.children[0];
    assert.equal(zoom(),125);
    h.click('Fit to screen');
    assert.equal(zoom(),100);
    await h.click('Full screen');
    assert.equal(h.nodes().find(n=>n.type==='dialog').props['data-expanded'],true);
    await h.click('Exit full screen');
    h.click('Close preview');
    assert.equal(h.active(),false);
    h.click('Compare designs');
    assert.equal(h.images().length,2);
});