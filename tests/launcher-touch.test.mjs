import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

test('Long press opens the app menu once, suppresses launch and cancels on drag or quick tap',()=>{
    const source=readFileSync(new URL('../src/components/apps/StudyExperience.tsx',import.meta.url),'utf8');
    const code=ts.transpileModule(source+'\nexport {gestures};',{compilerOptions:{
        module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX
    }}).outputText;
    const events=new Map(),sent=[],exports={};
    let callback;
    const document={
        addEventListener:(name,listener)=>events.set(name,listener),
        removeEventListener:(name)=>events.delete(name)
    };
    vm.runInNewContext(code,{
        exports, document, require:id=>id==='next/dynamic'?{default:()=>null}:{},
        window:{setTimeout(fn,ms){assert.equal(ms,550);callback=fn;return 1;}},
        clearTimeout(){callback=undefined;},
        MouseEvent:class{constructor(type,options){this.type=type;Object.assign(this,options);}}
    });
    const dispose=exports.gestures();
    const area={scrollTop:0,querySelector:sel=>sel==='.kd-grid'?{}:null,removeAttribute(){},toggleAttribute(){}};
    const app={isConnected:true,dispatchEvent:e=>sent.push(e)};
    const target={closest:sel=>sel==='.kw-app-open'?app:sel==='.kd-main > .kd-content'?area:null};
    const start={target,touches:[{clientX:80,clientY:240}]};
    let cancelled=false;
    const end={changedTouches:start.touches,cancelable:true,preventDefault(){cancelled=true;}};
    events.get('touchstart')(start);
    events.get('touchend')(end);
    assert.equal(callback,undefined);
    assert.equal(cancelled,false);
    events.get('touchstart')(start);
    events.get('touchmove')({touches:[{clientX:80,clientY:215}]});
    assert.equal(callback,undefined);
    events.get('touchcancel')();
    events.get('touchstart')(start);
    callback();
    events.get('touchend')(end);
    assert.equal(sent.length,1);
    assert.equal(sent[0].type,'contextmenu');
    assert.equal(sent[0].clientX,80);
    assert.equal(cancelled,true);
    dispose();
    assert.equal(events.size,0);
});
