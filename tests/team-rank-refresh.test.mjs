import test from 'node:test';
import assert from 'node:assert/strict';
import { teamRankRefreshPatch, evaluateTeamRankRefresh, teamRankRefreshChanged, recalculateTeamBatch } from '../js/calculations/team-rank-refresh.js';
const p=(id,name,label,level='prefecture',season='2026-27',extra={})=>({tournamentId:id,tournamentName:name,placementLabel:label,season,tournamentLevel:level,resultConfirmed:true,placementConfirmed:true,isOfficialGame:true,...extra});
test('existing 700+200+100 policy: JWC, CBG, spring, historical and excluded competitions',()=>{
 const placements=[p('jwc','JWC県予選','優勝'),p('national','JWC全国','優勝','national'),p('past','JWC県予選','優勝','prefecture','2025-26'),p('past2','JWC県予選','優勝','prefecture','2024-25'),p('past3','JWC県予選','優勝','prefecture','2023-24'),p('new','新人大会','優勝','prefecture','2026-27',{teamPowerEligible:false}),p('exchange','交流大会','優勝')];
 const t={tournamentPlacements:placements},r=teamRankRefreshPatch(t);
 assert.equal(r.teamPower,1000);assert.equal(r.teamPowerBase,700);assert.equal(r.upperTournamentPower,200);assert.equal(r.historicalAchievementBonus,100);assert.equal(r.calculatedRank,'S');assert.ok(!Object.hasOwn(r,'tournamentPlacements'));
 assert.equal(teamRankRefreshPatch({tournamentPlacements:[p('cbg','CBG県予選','優勝')]}).teamPower,630);
 assert.equal(teamRankRefreshPatch({tournamentPlacements:[p('spring','春季県大会','優勝')]}).teamPower,595);
 assert.equal(teamRankRefreshPatch({tournamentPlacements:[p('new','新人戦','優勝'),p('district','地区大会','優勝'),p('ex','交流大会','優勝'),p('unconfirmed','JWC県予選','優勝','prefecture','2026-27',{resultConfirmed:false})]}).teamPower,0);
});
test('national results and same-score ranking; zero excluded',()=>{
 const placement=p('cbg','CBG全国','優勝','national');
 const result=evaluateTeamRankRefresh([{teamName:'A',tournamentPlacements:[placement]},{teamName:'B',tournamentPlacements:[placement]},{teamName:'C',tournamentPlacements:[]}]);
 assert.equal(result.powerRanked,2);assert.deepEqual(result.top.map(t=>t.standing),[1,1]);assert.equal(result.top[0].power,180);
});
test('refresh reads live source and only changes derived fields; second pass no write',async()=>{
 const rows=new Map([['a',{teamName:'A',tournamentPlacements:[p('cbg','CBG県予選','優勝')]}],['b',{teamName:'B',tournamentPlacements:[]}]]);
 let writes=0;const tx={get:async id=>({exists:()=>rows.has(id),data:()=>rows.get(id)}),update:(id,patch)=>{assert.ok(!Object.hasOwn(patch,'tournamentPlacements'));writes++;rows.set(id,{...rows.get(id),...patch})}};
 const args={tx,refs:['a','b'],authenticated:()=>true,serverTimestamp:()=>1};
 assert.equal((await recalculateTeamBatch(args)).changed,2);assert.equal(writes,2);assert.equal(rows.get('a').teamPower,630);
 assert.equal((await recalculateTeamBatch(args)).changed,0);assert.equal(writes,2);assert.equal(evaluateTeamRankRefresh([...rows.values()]).changed,0);
 assert.equal(teamRankRefreshChanged(rows.get('a')),false);await assert.rejects(()=>recalculateTeamBatch({...args,authenticated:()=>false}));
});
