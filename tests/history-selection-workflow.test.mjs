import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { planAssistMutation } from '../js/calculations/assist-play-calculations.js';
import { buildGameHistory } from '../js/calculations/game-event-calculations.js';
import { createShot } from '../js/calculations/shot-calculations.js';
const app=readFileSync(new URL('../js/app.js',import.meta.url),'utf8');
const players=[{id:'a',number:'1',name:'A'},{id:'b',number:'2',name:'B'},{id:'c',number:'3',name:'C'}];
const game={id:'g',quarters:4,statsRegistrationType:'quarter',playEvents:[{id:'one',type:'stat',statKey:'or',playerId:'a',quarter:2,sequence:1},{id:'two',type:'stat',statKey:'or',playerId:'a',quarter:2,sequence:2}],eventSequenceOverrides:{one:5,two:6}};
const stats=[{id:'g_a',gameId:'g',playerId:'a',quarters:{q1:{or:4},q2:{or:2}}},{id:'g_b',gameId:'g',playerId:'b',quarters:{q2:{dr:3}}}];
test('edit exact selected action, update both aggregates, preserve IDs, order and other quarters',()=>{
  const snapshot=structuredClone([game,stats]);const r=planAssistMutation(game,stats,players,{kind:'editStatEvent',eventId:'one',playerId:'b',statKey:'dr',remainingSeconds:90,now:9});
  assert.equal(r.game.playEvents.find(e=>e.id==='one').statKey,'dr');assert.equal(r.game.playEvents.find(e=>e.id==='one').playerId,'b');assert.equal(r.game.playEvents.find(e=>e.id==='one').sequence,1);assert.equal(r.game.playEvents.find(e=>e.id==='one').remainingSeconds,90);
  assert.deepEqual(r.game.playEvents.find(e=>e.id==='two'),game.playEvents[1]);assert.deepEqual(r.game.eventSequenceOverrides,game.eventSequenceOverrides);
  assert.equal(r.stats.find(s=>s.id==='g_a').quarters.q2.or,1);assert.equal(r.stats.find(s=>s.id==='g_a').quarters.q1.or,4);assert.equal(r.stats.find(s=>s.id==='g_b').quarters.q2.dr,4);assert.deepEqual([game,stats],snapshot);
});
test('edit same stat/player without altering totals; old aggregate shooting log cannot be changed into a different action',()=>{
  const r=planAssistMutation(game,stats,players,{kind:'editStatEvent',eventId:'two',playerId:'a',statKey:'or',remainingSeconds:33,now:10});assert.equal(r.stats.length,0);assert.equal(r.game.playEvents[1].remainingSeconds,33);
  const old={...game,playEvents:[]},legacy=[{id:'g_a',gameId:'g',playerId:'a',quarters:{q2:{twoPa:1,twoPm:1}}}],item=buildGameHistory(old,legacy,players).find(e=>e.statKey==='twoPm');assert.throws(()=>planAssistMutation(old,legacy,players,{kind:'editStatEvent',eventId:item.eventId,playerId:'a',statKey:'or',now:9}));
});
test('linked AST reassignment keeps shot association; edit type unlinks; grouped deletion uses the primary shot',()=>{
  const g={...game,playEvents:[],eventSequenceOverrides:{}};const shot=createShot({id:'s',gameId:'g',playerId:'a',quarter:2,shotArea:'center_mid',shotType:'jump_shot',result:'made',createdAt:1});
  const made=planAssistMutation(g,[],players,{kind:'saveShot',shot,assistPlayerId:'b',now:2,playId:'play',assistId:'ast'});
  const edited=planAssistMutation(made.game,made.stats,players,{kind:'editStatEvent',eventId:'ast',playerId:'c',statKey:'ast',remainingSeconds:120,now:4});const combined=[...made.stats.filter(s=>!edited.stats.some(n=>n.id===s.id)),...edited.stats];
  assert.equal(edited.game.playEvents.find(e=>e.id==='ast').playerId,'c');assert.equal(combined.find(s=>s.playerId==='a').quarters.q2.shots[0].assistPlayerId,'c');assert.equal(combined.find(s=>s.playerId==='b').quarters.q2.ast,0);assert.equal(combined.find(s=>s.playerId==='c').quarters.q2.ast,1);
  assert.match(app,/const target=group\?\.linkedAssist\?byId\.get\(group\.eventId\):selected/);
  const selectedShot=buildGameHistory(edited.game,combined,players).find(e=>e.type==='shot');const deleted=planAssistMutation(edited.game,combined,players,{kind:'delete',eventId:selectedShot.eventId,now:5});assert.equal(deleted.game.playEvents.length,0);assert.equal(deleted.stats.find(s=>s.playerId==='c').quarters.q2.ast,0);assert.equal(deleted.stats.find(s=>s.playerId==='a').quarters.q2.shots.length,0);
});
test('history toolbar requires selection and addition explicitly toggles insertion positions',()=>{
  const block=app.slice(app.indexOf('function gameHistoryForm('),app.indexOf('window.openGameHistory='));assert.match(block,/data-history-edit disabled/);assert.match(block,/data-history-delete disabled/);assert.match(block,/data-history-add/);assert.match(block,/edit\.disabled=del\.disabled=busy\|\|inserting\|\|!selected/);assert.match(block,/button\.hidden=!inserting/);assert.match(block,/if\(!inserting\|\|busy\)return/);assert.match(block,/editSelectedHistoryItem\(game,selected\)/);assert.doesNotMatch(block,/data-history-assist-edit|data-history-assist-delete|history-assist-select|data-history-select="\$\{escapeHtml\(item.linkedAssist.eventId\)\}/);
  const mode=readFileSync(new URL('../js/ui/game-history-view-mode.js',import.meta.url),'utf8');assert.doesNotMatch(mode,/historyModeToggle|editMode/);
});
function dragHarness(){
  const listeners=new Map(),timers=new Map();let seq=0,writes=0;const units=['a','b','c'].map(id=>({id,dataset:{historyQuarter:'2'},isConnected:true,classList:{add(){},remove(){}},getBoundingClientRect(){const i=list.units.indexOf(this);return {top:100+i*50,height:50}},get nextElementSibling(){return list.units[list.units.indexOf(this)+1]}}));
  const list={units:[...units],classList:{contains:()=>false},querySelectorAll(selector){return selector.includes('data-history-drag')?handles:this.units},get lastElementChild(){return this.units.at(-1)},appendChild(unit){this.units=this.units.filter(u=>u!==unit);this.units.push(unit)},insertBefore(unit,next){this.units=this.units.filter(u=>u!==unit);this.units.splice(this.units.indexOf(next),0,unit)}};
  const handles=units.map(unit=>({disabled:false,closest:()=>unit,setPointerCapture(){}}));const scroller={getBoundingClientRect:()=>({top:0,bottom:600}),querySelectorAll:()=>[]};
  const context={$:()=>list,document:{querySelector:()=>scroller,addEventListener:(type,cb)=>listeners.set(type,cb),removeEventListener:type=>listeners.delete(type)},setTimeout:fn=>{timers.set(++seq,fn);return seq},clearTimeout:id=>timers.delete(id),requestAnimationFrame:()=>1,cancelAnimationFrame(){},syncHistoryInsertTargets(){},saveHistoryOrder:async(_g,q)=>{assert.equal(q,2);writes++},toast(){},console};
  vm.runInNewContext(app.slice(app.indexOf('function bindHistoryDrag('),app.indexOf('async function deleteHistoryItem')),context);context.bindHistoryDrag(game);
  const event=(type,y=125)=>({type,pointerId:4,button:0,clientX:0,clientY:y,preventDefault(){}});
  return {down:()=>handles[0].onpointerdown(event('pointerdown')),hold:()=>[...timers.values()].forEach(fn=>fn()),move:y=>listeners.get('pointermove')?.(event('pointermove',y)),up:async(type='pointerup')=>listeners.get(type)?.(event(type)),order:()=>list.units.map(u=>u.id).join(''),writes:()=>writes};
}
test('short tap or short swipe does not reorder or save; long hold then slide moves only the dragged unit',async()=>{const h=dragHarness();h.down();await h.up();assert.equal(h.order(),'abc');assert.equal(h.writes(),0);h.down();h.move(220);await h.up();assert.equal(h.order(),'abc');assert.equal(h.writes(),0);h.down();h.hold();h.move(246);await h.up();assert.equal(h.order(),'bca');assert.equal(h.writes(),1)});
test('pointer cancellation or stationary long hold never saves order',async()=>{const h=dragHarness();h.down();h.hold();await h.up();assert.equal(h.writes(),0);h.down();h.hold();h.move(246);await h.up('pointercancel');assert.equal(h.order(),'abc');assert.equal(h.writes(),0)});
