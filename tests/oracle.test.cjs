'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),test=require('node:test');
const html=fs.readFileSync('index.html','utf8');
const scripts=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(m=>m[1]);
assert.ok(scripts.length>=3);
for(const [i,s] of scripts.entries())new vm.Script(s,{filename:'inline-'+i+'.js'});
const app=scripts.find(s=>s.includes('function parseOracleJSON('));
assert.ok(app);
const store=new Map();
const sandbox=vm.createContext({window:{},document:{readyState:'loading',addEventListener(){}},safeStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},console});
vm.runInContext(app,sandbox,{timeout:5000});
const run=code=>vm.runInContext(code,sandbox,{timeout:5000});
test('briefing normalises fenced JSON and ignores non-text values',()=>{
 sandbox.raw='```json\n{"do":[" arroser ",null,{},""],"dont":["gel"],"summary":" résumé "}\n```';
 assert.deepEqual(JSON.parse(run('JSON.stringify(parseOracleJSON(raw))')),{do:['arroser'],dont:['gel'],forecast:[],summary:'résumé'});
});
test('empty or invalid briefings fail instead of displaying false success',()=>{
 for(const raw of ['{}','{"summary":" "}','{"do":[null,1,{}]}','bad','']){sandbox.raw=raw;assert.throws(()=>run('parseOracleJSON(raw)'));}
});
test('directions are finite and wrapped',()=>{
 assert.equal(run('windDir(-45)'),'NO');assert.equal(run('windDir(360)'),'N');assert.equal(run('windDir(90)'),'E');
 for(const input of ['null','NaN','Infinity','"90"'])assert.equal(run('windDir('+input+')'),'—');
});
test('HTML escaping and no-key startup',()=>{
 assert.equal(run('esc("<script>")'),'&lt;script&gt;');assert.equal(run('pickActiveProvider()'),null);
});
test('approximate lunar phase stays bounded',()=>{
 for(const year of [1990,2000,2026,2100]){sandbox.year=year;const p=run('computeMoon(new Date(Date.UTC(year,0,1))).pct');assert.ok(p>=0&&p<1);}
});
