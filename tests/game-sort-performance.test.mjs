import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source=fs.readFileSync(new URL('../js/app.js',import.meta.url),'utf8');
const saveCode=source.slice(source.indexOf('async function saveGameOrderFromDom('),source.indexOf('async function saveSameDateOrdersForDate'));
test('game order save writes only changed same-day games in one batch',async()=>{
 const games=[{id:'a',date:'2026-12-14',sameDateOrder:0},{id:'b',date:'2026-12-14',sameDateOrder:1},{id:'c',date:'2026-12-14',sameDateOrder:2},{id:'d',date:'2026-12-13',sameDateOrder:0}];
 const rows=['b','a','c','d'].map(gameId=>({dataset:{gameId}}));
 rows.forEach((row,i)=>row.nextSibling=rows[i+1]||null);
 let commits=0;const writes=[];
 const ctx=vm.createContext({state:{user:true,games},gameById:id=>games.find(g=>g.id===id),normalizeGameDate:x=>x,document:{querySelectorAll:()=>rows},db:{},doc:(_db,_col,id)=>id,serverTimestamp:()=>0,writeBatch:()=>({update:(id,data)=>writes.push([id,data.sameDateOrder]),commit:async()=>{commits++}}),toast(){}});
 vm.runInContext(saveCode+';this.save=saveGameOrderFromDom;',ctx);
 await ctx.save(rows[0],rows[2]);assert.deepEqual(writes,[['b',0],['a',1]]);assert.equal(commits,1);
 await ctx.save(rows[0],rows[1]);assert.equal(commits,1);
});
test('game drag skips redundant DOM mutations and starts directly on the handle',()=>{
 assert.match(source,/if\(itemSelector==='\.game-sort-item'&&canMove\)\{startHandleSort/);
 assert.match(source,/if\(item.nextSibling!==before\)parent.insertBefore/);
 assert.match(source,/if\(last.nextSibling!==item\)parent.insertBefore/);
 assert.match(source,/if\(activeSort\?\.gameSort&&state.tab==='games'/);
});
