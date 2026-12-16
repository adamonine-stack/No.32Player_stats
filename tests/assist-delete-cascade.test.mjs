import test from 'node:test';
import assert from 'node:assert/strict';
import { planAssistMutation } from '../js/calculations/assist-play-calculations.js';
import { buildGameHistory } from '../js/calculations/game-event-calculations.js';

const players=[{id:'s'},{id:'a'},{id:'b'}];
const shotId='shot:g_s:1:s1';
const shot={id:'s1',result:'made',shotValue:2,playId:'p',assistEventId:'a1',assistPlayerId:'a'};
const ast=(id,playerId,link={})=>({id,gameId:'g',quarter:1,type:'stat',statKey:'ast',playerId,sequence:1,...link});
const game={id:'g',statsRegistrationType:'quarter',playEvents:[ast('a1','a',{shotEventId:shotId,playId:'p'}),ast('a2','a'),ast('b1','b')]};
const stats=[{id:'g_s',gameId:'g',playerId:'s',quarters:{q1:{twoPa:1,twoPm:1,shots:[shot]}}},{id:'g_a',gameId:'g',playerId:'a',quarters:{q1:{ast:2},q2:{ast:1}}},{id:'g_b',gameId:'g',playerId:'b',quarters:{q1:{ast:1}}}];
const action=eventId=>({kind:'delete',eventId,now:10});
test('deleting a linked basket removes only its AST and decrements the assisting player',()=>{
  const result=planAssistMutation(game,stats,players,action(shotId));
  assert.deepEqual(result.game.playEvents.map(e=>e.id),['a2','b1']);
  const shooter=result.stats.find(s=>s.id==='g_s'),assister=result.stats.find(s=>s.id==='g_a');
  assert.equal(shooter.quarters.q1.shots.length,0);
  assert.equal(shooter.quarters.q1.twoPm,0);
  assert.equal(assister.quarters.q1.ast,1);
  assert.equal(assister.quarters.q2.ast,1);
  assert.equal(result.stats.some(s=>s.id==='g_b'),false);
  const combined=stats.map(s=>result.stats.find(n=>n.id===s.id)||s);
  assert.equal(buildGameHistory(result.game,combined,players).some(e=>e.eventId==='a1'||e.eventId===shotId),false);
  assert.equal(planAssistMutation(result.game,combined,players,action(shotId)).stats.length,0);
});
test('deleting an AST alone preserves its basket',()=>{
  const result=planAssistMutation(game,stats,players,action('a1'));
  assert.equal(result.stats.find(s=>s.id==='g_s').quarters.q1.shots[0].result,'made');
  assert.equal(result.stats.find(s=>s.id==='g_a').quarters.q1.ast,1);
});
test('deleting an unlinked basket preserves unrelated ASTs',()=>{
  const unlinked={...game,playEvents:[ast('a2','a'),ast('b1','b')]};
  const input=[{...stats[0],quarters:{q1:{twoPa:1,twoPm:1,shots:[{id:'s1',result:'made',shotValue:2}]}}},...stats.slice(1)];
  const result=planAssistMutation(unlinked,input,players,action(shotId));
  assert.deepEqual(result.game.playEvents,unlinked.playEvents);
  assert.equal(result.stats.length,1);
});
test('deleting a linked aggregate made event removes its AST',()=>{
  const g={...game,playEvents:[{id:'made',gameId:'g',quarter:1,type:'stat',statKey:'twoPm',playerId:'s',assistEventId:'a1'},ast('a1','a',{shotEventId:'made'}),ast('a2','a')]};
  const input=[{...stats[0],quarters:{q1:{twoPm:1}}},stats[1]];
  const result=planAssistMutation(g,input,players,action('made'));
  assert.deepEqual(result.game.playEvents.map(e=>e.id),['a2']);
  assert.equal(result.stats.find(s=>s.id==='g_a').quarters.q1.ast,1);
});
