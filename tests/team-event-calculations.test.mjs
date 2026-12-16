import test from 'node:test';
import assert from 'node:assert/strict';
import {teamEventTotals,saveTeamEvent} from '../js/calculations/team-event-calculations.js';
import {buildGameHistory} from '../js/calculations/game-event-calculations.js';
import {planAssistMutation} from '../js/calculations/assist-play-calculations.js';
import {derived,sumStats} from '../js/calculations/stats-calculations.js';
test('team events do not change individual stats and are quarter-scoped, editable and deletable',()=>{
 let game={id:'g',quarters:4,statsRegistrationType:'quarter',playEvents:[]};
 const players=[{id:'p'}],stats=[{id:'g_p',gameId:'g',playerId:'p',quarters:{q1:{violation:1}}}];
 const action=(id,type,statKey,quarter=1,edit=false)=>({kind:'saveTeamEvent',event:{id,type,statKey,quarter,remainingSeconds:100},sequence:10,edit});
 for(const a of [action('a','teamTurnover','eightSeconds'),action('b','teamTurnover','shotClock',2),action('c','timeout','own'),action('d','timeout','opponent')]){const result=planAssistMutation(game,stats,players,a);assert.deepEqual(result.stats,[]);game=result.game;}
 assert.equal(teamEventTotals([game]).teamTo,2);assert.equal(teamEventTotals([game],1).teamTo,1);assert.equal(teamEventTotals([game]).ownTimeout,1);assert.equal(teamEventTotals([game]).opponentTimeout,1);
 assert.equal(buildGameHistory(game,stats,players).find(e=>e.eventId==='a').content,'チームTO：8秒');
 assert.equal(derived({...sumStats(stats,[game]),teamTo:2}).to,3);assert.equal(derived(sumStats(stats,[game])).to,1);
 game=planAssistMutation(game,stats,players,action('a','teamTurnover','eightSeconds')).game;assert.equal(teamEventTotals([game]).teamTo,2);
 game=planAssistMutation(game,stats,players,action('a','teamTurnover','other',1,true)).game;assert.equal(teamEventTotals([game]).breakdown.other,1);
 const deleted=planAssistMutation(game,stats,players,{kind:'delete',eventId:'a'});assert.deepEqual(deleted.stats,[]);assert.equal(teamEventTotals([deleted.game]).teamTo,1);
 assert.throws(()=>saveTeamEvent(game,action('z','teamTurnover','invalid')));
});
