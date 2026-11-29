import test from 'node:test';
import assert from 'node:assert/strict';
import {
  opponentIdentityRepairs, projectRecoveredOpponentTeams, recoveredOpponentTeam
} from '../js/calculations/opponent-identity-repair.js';

const repair = opponentIdentityRepairs.find(row => row.seed === 3);
const source = {
  id:repair.sourceId,
  tournamentPlacements:[{
    tournamentId:repair.tournamentId, placementLabel:repair.label, bracketSeed:repair.seed
  }, {
    tournamentId:'summer', placementLabel:'ベスト16', sourceUrl:'official'
  }]
};
const target = {
  id:repair.targetId, teamName:repair.name, prefecture:repair.prefecture,
  tournamentPlacements:[{tournamentId:'summer', placementLabel:'ベスト16', resultConfirmed:true}]
};

test('recover an unnamed legacy team under its existing identity without dropping its results',()=>{
  const [merged] = projectRecoveredOpponentTeams([source,target]);
  assert.equal(projectRecoveredOpponentTeams([source,target]).length,1);
  assert.equal(merged.id,target.id);
  assert.equal(merged.teamName,target.teamName);
  assert.deepEqual(merged.tournamentPlacements,[
    {...target.tournamentPlacements[0],sourceUrl:'official',sortOrder:0},
    {...source.tournamentPlacements[0],sortOrder:1}
  ]);
  assert.deepEqual(projectRecoveredOpponentTeams([merged]),[merged]);
});

test('require the original bracket seed and preserve mismatched records for review',()=>{
  const wrongSeed = {...source,tournamentPlacements:[{...source.tournamentPlacements[0],bracketSeed:4}]};
  const differentResult = {...target,tournamentPlacements:[{...target.tournamentPlacements[0],placementLabel:'ベスト8'}]};
  assert.equal(recoveredOpponentTeam(repair,wrongSeed,target),null);
  assert.equal(recoveredOpponentTeam(repair,source,differentResult),null);
  assert.equal(recoveredOpponentTeam(repair,{...source,teamName:'別チーム'},target),null);
});
