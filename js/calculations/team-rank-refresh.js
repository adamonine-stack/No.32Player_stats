import { calculateSeasonalTeamRank, calculateTeamPower } from './opponent-team-calculations.js?v=20261130-tiered-team-power-v1';

export const TEAM_RANK_REFRESH_ID='team-rank-refresh-20261228-v1';
export const TEAM_RANK_REFRESH_SEASON='2026-27';
const stable=value=>JSON.stringify(value,(_k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);

// The existing R32 policy evaluates confirmed tournament placements derived from results.
// Raw points/margins, team names and source tournament records are never rewritten by a refresh.
export function teamRankRefreshPatch(team,season=TEAM_RANK_REFRESH_SEASON){
 const placements=Array.isArray(team.tournamentPlacements)?team.tournamentPlacements:[];
 const rank=calculateSeasonalTeamRank(placements,{currentSeason:season});
 const power=calculateTeamPower(placements,{season});
 return {
  seasonRanks:rank.seasonRanks,overallRank:rank.overallRank,overallRankScore:rank.overallScore,overallRankStatus:rank.overallRankStatus,
  calculatedRank:rank.rank,calculatedRankScore:rank.score,rankCalculationMethod:'highest-prefecture-placement',
  teamPower:power.power,teamPowerBase:power.basePower,prefectureStrengthBonus:0,prefectureStrengthIndex:null,
  blockTournamentBonus:power.blockBonus,nationalTournamentBonus:power.nationalBonus,upperTournamentPower:power.upperTournamentPower,
  historicalAchievementBonus:power.historicalAchievementBonus,historicalAchievementRawBonus:power.historicalAchievementRawBonus,
  historicalAchievementDetails:power.historicalAchievementDetails,teamPowerSeason:season,teamPowerCalculationMethod:power.calculationMethod
 };
}
export function teamRankRefreshChanged(team,patch=teamRankRefreshPatch(team)){
 return Object.keys(patch).some(key=>stable(team[key])!==stable(patch[key]));
}
export function evaluateTeamRankRefresh(teams,season=TEAM_RANK_REFRESH_SEASON){
 const rows=teams.map(team=>({team,patch:teamRankRefreshPatch(team,season)}));
 const powerRows=rows.filter(({patch})=>patch.teamPower>0).sort((a,b)=>b.patch.teamPower-a.patch.teamPower||String(a.team.teamName||'').localeCompare(String(b.team.teamName||''),'ja'));
 const top=powerRows.slice(0,10).map(({team,patch})=>({name:team.teamName||'チーム名未設定',prefecture:team.prefecture||'未設定',power:patch.teamPower,rank:patch.overallRank,standing:1+powerRows.filter(x=>x.patch.teamPower>patch.teamPower).length}));
 return {
  teams:rows.length,changed:rows.filter(({team,patch})=>teamRankRefreshChanged(team,patch)).length,
  powerRanked:powerRows.length,letterRanked:rows.filter(({patch})=>Boolean(patch.overallRank)).length,
  provisional:rows.filter(({patch})=>patch.overallRankStatus==='provisional').length,top
 };
}
export async function recalculateTeamBatch({tx,refs,authenticated,serverTimestamp,season=TEAM_RANK_REFRESH_SEASON}){
 if(!authenticated())throw Error('ログイン状態が変更されました');
 const snapshots=await Promise.all(refs.map(ref=>tx.get(ref)));
 let changed=0,processed=0;
 for(let i=0;i<snapshots.length;i++){
   const snapshot=snapshots[i];if(!snapshot.exists())continue;
   processed++;
   const row=snapshot.data(),patch=teamRankRefreshPatch(row,season);
   if(!teamRankRefreshChanged(row,patch))continue;
   if(!authenticated())throw Error('ログイン状態が変更されました');
   tx.update(refs[i],{...patch,rankCalculatedAt:serverTimestamp(),updatedAt:serverTimestamp()});changed++;
 }
 return {processed,changed};
}
