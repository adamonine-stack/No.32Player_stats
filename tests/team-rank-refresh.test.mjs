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

test('2026-27 Konan: confirmed prefecture newcomer runner-up raises team rank D to A+, Power stays 224',()=>{
 const records=[p('jwc26','2026年度 全国U15バスケットボール選手権大会 兵庫県予選 男子','ベスト32'),p('new26','令和8年度兵庫県中学校バスケットボール新人大会 兼 第78回兵庫県中学校バスケットボール選抜優勝大会（男子）','準優勝','prefecture','2026-27',{teamPowerEligible:false}),p('jwc25','Jr.ウィンターカップ2025-2026 兵庫県予選大会','ベスト16','prefecture','2025-26'),p('new25','令和7年度兵庫県中学校バスケットボール新人大会','ベスト32','prefecture','2025-26',{teamPowerEligible:false})];
 const r=teamRankRefreshPatch({tournamentPlacements:records});
 assert.equal(r.calculatedRank,'A+');assert.equal(r.overallRank,'A+');assert.equal(r.seasonRanks['2026-27'].rank,'A+');assert.equal(r.seasonRanks['2025-26'].rank,'C');assert.equal(r.teamPower,224);assert.equal(r.teamPowerBase,200);assert.equal(r.historicalAchievementBonus,24);
 assert.equal(records[1].teamPowerEligible,false);
});
test('district, exchange, unconfirmed or ineligible non-newcomer records cannot raise prefecture rank',()=>{
 const records=[p('jwc','JWC県予選','ベスト32'),p('district','市新人大会','優勝','district','2026-27',{teamPowerEligible:false}),p('district2','地区・予選 新人大会','優勝','prefecture','2026-27',{teamPowerEligible:false}),p('exchange','新人交流大会','優勝','prefecture','2026-27',{teamPowerEligible:false}),p('unknown','新人大会','優勝','prefecture','2026-27',{teamPowerEligible:false,resultConfirmed:false}),p('unconfirmed','新人大会','優勝','prefecture','2026-27',{teamPowerEligible:false,placementConfirmed:false}),p('other','CBG県予選','優勝','prefecture','2026-27',{teamPowerEligible:false})];
 const r=teamRankRefreshPatch({tournamentPlacements:records});
 assert.equal(r.calculatedRank,'D');assert.equal(r.teamPower,200);
 assert.equal(teamRankRefreshPatch({tournamentPlacements:[p('new','県新人大会','準優勝','prefecture','2026-27',{teamPowerEligible:false})]}).calculatedRank,'A+');
 assert.equal(teamRankRefreshPatch({tournamentPlacements:[p('new','県新人大会','準優勝','prefecture','2026-27',{teamPowerEligible:false})]}).teamPower,0);
});

test('previous-only champions are unranked this season and history is preserved',()=>{
 const past=p('last','JWC県予選','優勝','prefecture','2025-26');
 const current=p('current','JWC県予選','初戦敗退');
 const former=teamRankRefreshPatch({tournamentPlacements:[past],calculatedRank:'S'});
 const entered=teamRankRefreshPatch({tournamentPlacements:[past,current]});
 assert.equal(former.calculatedRank,null);
 assert.equal(former.overallRank,null);
 assert.equal(former.overallRankScore,null);
 assert.equal(former.overallRankStatus,'reference-only');
 assert.equal(former.seasonRanks['2025-26'].rank,'S');
 assert.equal(former.teamPower,60);
 assert.equal(entered.calculatedRank,'E');
 assert.equal(entered.seasonRanks['2025-26'].rank,'S');
 assert.equal(entered.teamPower,160);
 const audit=evaluateTeamRankRefresh([{teamName:'前年優勝',tournamentPlacements:[past]},{teamName:'今年初戦敗退',tournamentPlacements:[past,current]}]);
 assert.equal(audit.letterRanked,1);
 assert.equal(audit.referenceOnly,1);
});
