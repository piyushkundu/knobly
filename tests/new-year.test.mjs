import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import vm from 'node:vm';

function load(name, extra={}) {
    const exports={};
    const source=readFileSync(new URL('../src/components/new-year/'+name+'.ts',import.meta.url),'utf8');
    const compiled=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
    vm.runInNewContext(compiled,{exports,URLSearchParams,...extra});
    return exports;
}

test('New Year is limited to the Indian calendar day of Jan 1, 2027',()=>{
    const {eligible}=load('schedule');
    assert.equal(eligible(Date.parse('2026-12-31T18:29:59.999Z')),false);
    assert.equal(eligible(Date.parse('2026-12-31T18:30:00Z')),true);
    assert.equal(eligible(Date.parse('2027-01-01T18:29:59.999Z')),true);
    assert.equal(eligible(Date.parse('2027-01-01T18:30:00Z')),false);
    assert.equal(eligible(Date.parse('2028-01-01T04:00Z')),false);
});

test('reloads and other tabs wait a full hour from first display',()=>{
    const values=new Map();
    const window={localStorage:{getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)}};
    const tab=load('schedule',{window}), another=load('schedule',{window});
    const start=tab.midnight+5000;
    assert.ok(tab.eligible(start,tab.lastShown()));
    tab.remember(start);
    assert.equal(another.eligible(start,another.lastShown()),false);
    assert.equal(another.eligible(start+3599999,another.lastShown()),false);
    assert.ok(another.eligible(start+3600000,another.lastShown()));
    assert.equal(another.eligible(tab.end,another.lastShown()),false);
});

test('preview is only available on a development loopback origin',()=>{
    const {previewTheme}=load('schedule');
    assert.equal(previewTheme(false,'127.0.0.1','?ny=cosmic'),null);
    assert.equal(previewTheme(true,'www.knoblyweb.in','?ny=cosmic'),null);
    assert.equal(previewTheme(true,'127.0.0.1','?ny=gold'),'gold');
    assert.equal(previewTheme(true,'localhost',''),null);
});

test('six themes and 50 close variations of the New Year greeting',()=>{
    const {themes,wishes,pick}=load('wishes');
    assert.equal(new Set(themes.map(([id])=>id)).size,6);
    assert.equal(new Set(wishes).size,50);
    assert.equal(wishes.length,50);
    assert.equal(wishes[0], 'May this New Year bring new happiness, new opportunities, new achievements and lots of success into your life.\nWishing you a Very Happy New Year');
    wishes.forEach((w,i)=>{
        assert.match(w,/^May this New Year bring [a-z ]+, [a-z ]+, [a-z ]+ and [a-z ]+ success into your life\.\nWishing you a Very Happy New Year$/);
        const next=pick(wishes.length,i);
        assert.ok(next!==i && !!wishes[next]);
    });
});

test('each six visits cover all six themes, including after reloading the page',()=>{
    const cache=new Map();
    const localStorage={getItem:k=>cache.get(k),setItem:(k,v)=>cache.set(k,v)};
    const batch=new Set();
    let previous;
    for(let i=0;i<18;i++){
        const {drawVisit}=load('wishes',{localStorage});
        const current=drawVisit();
        assert.notEqual(current.index,previous?.index);
        assert.notEqual(current.wish,previous?.wish);
        previous=current;
        batch.add(current.index);
        if (i%6===5) { assert.equal(batch.size,6); batch.clear(); }
    }
});
