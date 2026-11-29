import { mergeOpponentTeamRecords } from './opponent-team-merge-calculations.js?v=20261029-v1';

// These legacy IDs used the row position in the original import. The Wakayama
// JWC team is also confirmed by bracket seed 3 and its summer tournament record.
const wakayamaSummer = '2026-wakayama-jhs-soutai-men';
export const opponentIdentityRepairs = [
  ['2026-kinki-result-2026-wakayama-jhs-soutai-men-03', '2025-wakayama-jhs-rookies-men-02', '新宮市立城南中学校', '和歌山県', wakayamaSummer, 'ベスト8'],
  ['2026-kinki-result-2026-wakayama-jhs-soutai-men-05', '2025-wakayama-jhs-rookies-men-08', '岩出市立岩出中学校', '和歌山県', wakayamaSummer, 'ベスト16'],
  ['2026-kinki-result-2026-wakayama-jhs-soutai-men-07', '2025-wakayama-jhs-rookies-men-09', '近畿大学附属和歌山中学校', '和歌山県', wakayamaSummer, 'ベスト8'],
  ['2026-kinki-result-2026-wakayama-jhs-soutai-men-12', '2025-wakayama-jhs-rookies-men-03', '海南市立海南第三中学校', '和歌山県', wakayamaSummer, 'ベスト8'],
  ['2026-kinki-result-2026-wakayama-jwc-qualifier-men-17', '2025-wakayama-jhs-rookies-men-11', 'ASLEAD有田', '和歌山県', '2026-wakayama-jwc-qualifier-men', 'ベスト32', 3],
  ['2026-osaka-u15-club-men-21', '2026-kinki-result-2026-osaka-jwc-qualifier-men-91', 'Sw!tch U15', '大阪府', '2026-osaka-u15-club-men', 'ベスト32']
].map(([sourceId,targetId,name,prefecture,tournamentId,label,seed])=>({sourceId,targetId,name,prefecture,tournamentId,label,seed}));

const placementLabel = item => item.placementLabel || item.placement;
const blank = value => !String(value ?? '').trim();

export function recoveredOpponentTeam(repair, source, target) {
  if(!source || !target || !blank(source.teamName) ||
    target.teamName !== repair.name || target.prefecture !== repair.prefecture) return null;
  if([source.prefecture,source.region].some(value=>!blank(value)&&value!==repair.prefecture))return null;

  const previous = source.tournamentPlacements || [];
  const expected = previous.find(item => item.tournamentId === repair.tournamentId &&
    placementLabel(item) === repair.label && (repair.seed === undefined || item.bracketSeed === repair.seed));
  if(!expected || previous.some(item=>!item.tournamentId))return null;

  const existing = new Map((target.tournamentPlacements || []).map(item=>[item.tournamentId,item]));
  for(const item of previous){
    const other=existing.get(item.tournamentId);
    if(other && placementLabel(other)!==placementLabel(item))return null;
  }

  const merged = mergeOpponentTeamRecords(target, source);
  const recovered = new Map(previous.map(item=>[item.tournamentId,item]));
  merged.tournamentPlacements = merged.tournamentPlacements.map((item,sortOrder)=>{
    const original = recovered.get(item.tournamentId) || {};
    return {...original,...item,sortOrder};
  });
  return merged;
}

export function projectRecoveredOpponentTeams(teams) {
  const projected = new Map(teams.map(team=>[team.id,team]));
  for(const repair of opponentIdentityRepairs){
    const merged = recoveredOpponentTeam(repair,projected.get(repair.sourceId),projected.get(repair.targetId));
    if(!merged)continue;
    projected.set(repair.targetId,merged);
    projected.delete(repair.sourceId);
  }
  return [...projected.values()];
}
