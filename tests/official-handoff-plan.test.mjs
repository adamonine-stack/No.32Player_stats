import test from 'node:test';
import assert from 'node:assert/strict';
import { HANDOFF_MATCHES as rows } from '../js/data/2026-12-28-official-handoff.js';
import { planOfficialHandoff } from '../js/calculations/official-handoff-plan.js';
const simulate=(p,existing={})=>{
 const data={teams:[...(existing.teams||[])],tournaments:[...(existing.tournaments||[])],games:[...(existing.games||[])]};
 const collection={opponentTeams:'teams',tournaments:'tournaments',tournamentGames:'games'};
 for(const w of p.writes){const list=data[collection[w.collection]],idx=list.findIndex(x=>x.id===w.id),v={...(list[idx]||{}),...w.patch,id:w.id};if(idx===-1)list.push(v);else list[idx]=v}
 return data;
};
test('source accounting, source scores, women separate, held records excluded',()=>{
 assert.equal(rows.length,116);
 const p=planOfficialHandoff(),data=simulate(p);
 assert.equal(p.counts.createdGames,108);assert.equal(p.counts.held,8);assert.equal(data.games.filter(g=>g.gender==='女子').length,13);
 assert.ok(data.teams.every(t=>t.gender==='男子'));
 assert.ok(data.games.every(g=>g.teamAScore>g.teamBScore&&g.isOfficialGame));
 assert.equal(data.games.filter(g=>g.date===null).length,20);
 assert.ok(data.games.filter(g=>g.gender==='女子').every(g=>g.teamAId===null&&!g.teamPowerEligible));
 assert.ok(data.teams.flatMap(t=>t.tournamentPlacements).every(p=>p.teamPowerEligible===false||p.tournamentType.includes('CBG')));
});
test('separate Wakayama CBG and national results recalculate through existing policy',()=>{
 const p=simulate(planOfficialHandoff()),rookies=p.teams.find(t=>t.teamName==='ROOKIES'),smile=p.teams.find(t=>t.teamName.startsWith('T-SMILE')),pirates=p.teams.find(t=>t.teamName==='PIRATES U15');
 assert.equal(rookies.tournamentPlacements.length,2);assert.equal(rookies.teamPower,720);
 assert.equal(smile.teamPower,180);assert.equal(pirates.tournamentPlacements[0].placementLabel,'8位');
 assert.ok(p.teams.find(t=>t.teamName==='B.UNITE').prefecture==='京都府');
});
test('existing T-SMILE alias and legacy score match deduplicate, nonmatching girls not merged',()=>{
 const event=rows[84];const existing={teams:[{id:'smile',teamName:'T-SMILE',prefecture:'大阪府',gender:'男子',tournamentPlacements:[]},{id:'girl',teamName:'T-SMILE',prefecture:'大阪府',gender:'女子'}],tournaments:[{id:'national',name:'第15回U15クラブバスケットボールゲームス 男子',gender:'男子',prefecture:'全国',year:2026}],games:[{id:'legacy',tournamentId:'national',round:'決勝',teamA:'T-SMILE',teamB:event.loser,teamAScore:74,teamBScore:54,teamAId:'smile'}]};
 const p=planOfficialHandoff({...existing,rows:[event]});assert.equal(p.counts.alreadyGames,1);assert.equal(p.counts.createdGames,0);assert.equal(p.counts.newTournaments,0);assert.ok(p.writes.some(w=>w.id==='smile'&&w.patch.teamPower===180));assert.ok(!p.writes.some(w=>w.id==='girl'));
});
test('second import creates no duplicate games or placements',()=>{
 const first=planOfficialHandoff(),data=simulate(first),second=planOfficialHandoff(data);assert.equal(second.counts.createdGames,0);assert.equal(second.counts.alreadyGames,108);assert.equal(second.counts.newTournaments,0);assert.equal(second.counts.newTeams,0);assert.equal(second.counts.placements,0);
});
test('conflicting score is not overwritten',()=>{
 const event=rows[84],existing={tournaments:[{id:event.tournamentId,name:event.tournamentName,gender:'男子',year:2026}],games:[{id:'wrong',tournamentId:event.tournamentId,round:event.round,teamA:event.winner,teamB:event.loser,teamAScore:99,teamBScore:1}]};
 const p=planOfficialHandoff({...existing,rows:[event]});assert.equal(p.counts.conflictGames,1);assert.ok(!p.writes.some(w=>w.collection==='tournamentGames'));
});
