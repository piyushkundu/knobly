import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import * as jsx from 'react/jsx-runtime';
import * as icons from 'lucide-react';
import sharp from 'sharp';

test('Version 1.0 screenshots have the expected desktop and mobile dimensions', async()=>{
    for(const [size,width,height] of [['desktop',1440,900],['mobile',390,843]]){
        const jpg=await sharp('public/knobly/history/2026-'+size+'.jpg').metadata();
        assert.deepEqual([jpg.width,jpg.height],[width,height]);
    }
});

function history(mobile=false){
    const source=readFileSync('src/components/apps/DesignHistory.tsx','utf8');
    const code=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022}}).outputText;
    const exports={}, values=[];
    let slot,active=false;
    const refs=[{current:{showModal(){active=true},close(){active=false}}},{current:{querySelector:()=>null}}];
    const react={
        useEffect(){},
        useRef:()=>refs[slot++],
        useState(initial){
            const i=slot++;
            if(values[i]===undefined)values[i]=initial;
            return [values[i],next=>values[i]=next];
        },
    };
    vm.runInNewContext(code,{exports,window:{matchMedia:()=>({matches:mobile})},document:{fullscreenEnabled:false,fullscreenElement:null},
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
        const target=nodes().find(n=>n.type==='button' && (n.props['aria-label']===label || n.props['aria-haspopup']===label ||
            [n.props.children].flat().includes(label)));
        assert.ok(target,label);
        return target.props.onClick();
    };
    return {click,active:()=>active,nodes,images:()=>nodes().filter(n=>n.type==='img').map(n=>n.props.src)};
}
test('Version 1.0 is the only preview and loads on demand',async()=>{
    const h=history();
    assert.deepEqual(h.images(),[]);
    h.click('dialog');
    assert.equal(h.active(),true);
    assert.deepEqual(h.images(),['/knobly/history/2026-desktop.jpg']);
    h.click('Mobile');
    assert.deepEqual(h.images(),['/knobly/history/2026-mobile.jpg']);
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
    h.nodes().find(n=>n.type==='dialog').props.onClose();
    assert.deepEqual(h.images(),[]);
});
test('phones open the mobile screenshot first and switching resets zoom',()=>{
    const h=history(true);
    h.click('dialog');
    assert.deepEqual(h.images(),['/knobly/history/2026-mobile.jpg']);
    h.click('Zoom in');
    h.click('Desktop');
    assert.deepEqual(h.images(),['/knobly/history/2026-desktop.jpg']);
    assert.equal(h.nodes().find(n=>n.type==='output').props.children[0],100);
});