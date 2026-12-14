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
 const ctx=vm.createContext({state:{user:true,games,allGames:games},pendingGameSortDates:new Set(),pendingGameSortOrders:new Map(),refreshSeasonScope(){},gameById:id=>games.find(g=>g.id===id),normalizeGameDate:x=>x,document:{querySelectorAll:()=>rows},db:{},doc:(_db,_col,id)=>id,serverTimestamp:()=>0,writeBatch:()=>({update:(id,data)=>writes.push([id,data.sameDateOrder]),commit:async()=>{commits++}}),toast(){}});
 vm.runInContext(saveCode+';this.save=saveGameOrderFromDom;',ctx);
 await ctx.save(rows[0],rows[2]);assert.deepEqual(writes,[['b',0],['a',1]]);assert.equal(commits,1);
 await ctx.save(rows[0],rows[1]);assert.equal(commits,1);
});
test('game drag skips redundant DOM mutations and starts directly on the handle',()=>{
 assert.match(source,/if\(itemSelector==='\.game-sort-item'&&canMove\)\{startGameHandleSort/);
 assert.match(source,/if\(item.nextSibling!==before\)parent.insertBefore/);
 assert.match(source,/if\(last.nextSibling!==item\)parent.insertBefore/);
 assert.match(source,/if\(activeSort\?\.gameSort&&state.tab==='games'/);
});

test('game drag position uses stable original centers in either direction',()=>{
 const ctx=vm.createContext({});
 vm.runInContext(source.slice(source.indexOf('function gameDragTargetIndex('),source.indexOf('function startGameHandleSort('))+';this.target=gameDragTargetIndex;',ctx);
 assert.equal(ctx.target([30,100,180],30),0);
 assert.equal(ctx.target([30,100,180],65),1);
 assert.equal(ctx.target([30,100,180],140),2);
 assert.equal(ctx.target([30,100,180],64),0);
});
test('game drag leaves DOM attached until release and applies last pointer position',async()=>{
 const document=new EventTarget(),window=new EventTarget();window.scrollY=0;
 const ids=['a','b','c'];let saves=0,mutations=0;
 const rows=ids.map((gameId,i)=>({dataset:{gameId},isConnected:true,style:{},classList:{add(){},remove(){}},getBoundingClientRect:()=>({top:i*70,bottom:i*70+60,height:60})}));
 const parent={insertBefore(item,anchor){mutations++;rows.splice(rows.indexOf(item),1);rows.splice(anchor?rows.indexOf(anchor):rows.length,0,item)}};
 for(const row of rows){row.parentNode=parent;Object.defineProperty(row,'nextSibling',{get:()=>rows[rows.indexOf(row)+1]||null})}
 document.querySelectorAll=()=>rows;
 const ctx=vm.createContext({document,window,state:{user:true,selectedSeasonId:'s'},gameById:id=>({id,date:'2026-12-14'}),normalizeGameDate:x=>x,toast(){},render(){},console,setTimeout,clearTimeout});
 vm.runInContext(source.slice(source.indexOf('let activeSort='),source.indexOf('function bindPlayerSorting()'))+';this.start=startGameHandleSort;',ctx);
 const ev=(type,y)=>Object.assign(new Event(type,{cancelable:true}),{pointerId:1,clientY:y});
 ctx.start({},rows[0],'.game-sort-item',async()=>{saves++},ev('pointerdown',30),()=>true);
 document.dispatchEvent(ev('pointermove',85));assert.equal(mutations,0);
 document.dispatchEvent(ev('pointerup',170));assert.deepEqual(rows.map(r=>r.dataset.gameId),['b','c','a']);assert.equal(mutations,1);assert.equal(saves,1);
 ctx.start({},rows[2],'.game-sort-item',async()=>{saves++},ev('pointerdown',170),()=>true);
 document.dispatchEvent(ev('pointermove',20));document.dispatchEvent(ev('pointercancel',20));assert.equal(mutations,1);assert.equal(saves,1);
});
