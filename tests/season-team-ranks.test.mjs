import assert from 'node:assert/strict';
import {
  OPPONENT_RANKS,
  calculateSeasonRanks,
  calculateSeasonalTeamRank,
  calculateTeamPower,
  calculateHistoricalTeamBonus,
  calculatePrefectureStrengthBonuses,
  isValidTournamentAchievement,
  isValidHistoricalAchievement,
  placementLabelToRank,
  rankToScore
} from '../js/calculations/opponent-team-calculations.js';

const p=(season,label,extra={})=>({
  season,
  placementLabel:label,
  tournamentLevel:'prefecture',
  tournamentName:extra.tournamentName||`JWC県予選 ${season}`,
  ...extra
});

assert.deepEqual(OPPONENT_RANKS,['E','D','C','B','A','A+','S']);
assert.deepEqual(['E','D','C','B','A','A+','S'].map(rankToScore),[1,2,3,4,5,6,7]);
assert.equal(placementLabelToRank('優勝'),'S');
assert.equal(placementLabelToRank('準優勝'),'A+');
assert.equal(placementLabelToRank('ベスト4'),'A');
assert.equal(placementLabelToRank('ベスト8'),'B');
assert.equal(placementLabelToRank('ベスト16'),'C');
assert.equal(placementLabelToRank('ベスト32'),'D');
assert.equal(placementLabelToRank('ベスト64以下・県大会出場'),'E');
assert.equal(placementLabelToRank('出場'),'E');
assert.equal(placementLabelToRank('初戦敗退'),'E');

assert.equal(isValidTournamentAchievement(p('2025-26','優勝')),true);
assert.equal(isValidTournamentAchievement({season:'2025-26'}),false);
assert.equal(isValidTournamentAchievement({season:'2025-26',tournamentName:'旧大会',placementLabel:''}),false);
assert.equal(isValidTournamentAchievement({season:'2025-26',tournamentName:'旧JWC県大会',placementLabel:'出場'}),true);
assert.equal(isValidHistoricalAchievement({season:'2025-26',tournamentName:'旧JWC県大会',placementLabel:'出場'}),true);
assert.equal(isValidHistoricalAchievement(p('2025-26','県大会出場')),true);

const highest=calculateSeasonRanks([p('2026-27','ベスト8'),p('2026-27','準優勝')])['2026-27'];
assert.equal(highest.rank,'A+');
assert.equal(calculateSeasonalTeamRank([p('2025-26','優勝')],{currentSeason:'2026-27'}).overallRankStatus,'reference-only');
const withdrawn={season:'2025-26',tournamentName:'CBG兵庫県予選',tournamentLevel:'prefecture',placementLabel:'棄権',placementRank:'D',rankValue:'D'};
assert.equal(isValidTournamentAchievement(withdrawn),false);
assert.equal(calculateSeasonRanks([withdrawn])['2025-26'],undefined);
assert.equal(calculateTeamPower([withdrawn],{season:'2026-27'}).power,0);

const noHistoryCurrent=calculateTeamPower([
  p('2026-27','優勝'),
  {season:'2026-27',tournamentLevel:'block',tournamentName:'近畿中学校総体',placementLabel:'ベスト4'}
],{season:'2026-27'});
assert.equal(noHistoryCurrent.prefecturePower,700);
assert.equal(noHistoryCurrent.upperTournamentPower,100);
assert.equal(noHistoryCurrent.hasHistoricalResults,false);
assert.equal(noHistoryCurrent.hasTournamentResults,true);
assert.equal(noHistoryCurrent.validTournamentRecordCount,2);
assert.equal(noHistoryCurrent.power,800);

const adorareLike=calculateTeamPower([
  p('2026-27','優勝',{tournamentName:'2026年度第1回和歌山県U15クラブバスケットボール選手権大会'}),
  {season:'2026-27',tournamentLevel:'block',tournamentName:'2026年度 近畿U15クラブバスケットボール選手権大会（男子）',placementLabel:'ベスト8',resultConfirmed:true}
],{season:'2026-27'});
assert.equal(adorareLike.prefecturePower,630);
assert.equal(adorareLike.upperTournamentPower,70);
assert.equal(adorareLike.historicalAchievementBonus,0);
assert.equal(adorareLike.hasHistoricalResults,false);
assert.equal(adorareLike.hasTournamentResults,true);
assert.equal(adorareLike.power,700);

const historical=[
  p('2025-26','優勝'),
  p('2025-26','ベスト8',{tournamentName:'別のJWC県予選'}),
  {season:'2024-25',tournamentLevel:'block',tournamentName:'近畿中学校総体',placementLabel:'優勝'},
  p('2024-25','ベスト16'),
  {season:'2023-24',tournamentLevel:'national',tournamentName:'全国JWC',placementLabel:'ベスト8'},
  p('2023-24','ベスト16')
];
const history=calculateHistoricalTeamBonus(historical,{currentSeason:'2026-27'});
assert.equal(history.details[0].achievementPoints,77.5);
assert.equal(history.details[0].weightedPoints,46.5);
assert.equal(history.details[1].achievementPoints,57.5);
assert.equal(history.details[1].weightedPoints,17.3);
assert.equal(history.details[2].achievementPoints,47.5);
assert.equal(history.details[2].weightedPoints,4.8);
assert.equal(history.rawBonus,68.6);
assert.equal(history.bonus,68.6);

const phantomHistory=[
  {season:'2025-26',tournamentName:'',placementLabel:''},
  {season:'2025-26',sourceType:'registeredGames'},
  {year:2025,tournamentName:'旧データ',placementLabel:''}
];
const phantomBonus=calculateHistoricalTeamBonus(phantomHistory,{currentSeason:'2026-27'});
assert.equal(phantomBonus.details[0].recordCount,0);
assert.equal(phantomBonus.rawBonus,0);
assert.equal(phantomBonus.bonus,0);
const phantomPower=calculateTeamPower(phantomHistory,{season:'2026-27'});
assert.equal(phantomPower.historicalRecordCount,0);
assert.equal(phantomPower.hasHistoricalResults,false);
assert.equal(phantomPower.power,0);

const participationOnly=[{season:'2025-26',tournamentName:'JWC県大会',placementLabel:'出場',tournamentLevel:'prefecture'}];
const participationBonus=calculateHistoricalTeamBonus(participationOnly,{currentSeason:'2026-27'});
assert.equal(participationBonus.details[0].recordCount,1);
assert.equal(participationBonus.bonus,6);
const participationPower=calculateTeamPower(participationOnly,{season:'2026-27'});
assert.equal(participationPower.historicalRecordCount,1);
assert.equal(participationPower.hasHistoricalResults,true);
assert.equal(participationPower.previousRank,'E');
assert.equal(participationPower.prefecturePower,0);
assert.equal(participationPower.power,6);

const blueDolphinsLike=calculateTeamPower([{
  season:'2025-26',
  tournamentName:'大阪府Jr.ウィンターカップ2025',
  tournamentLevel:'prefecture',
  placementLabel:'初戦敗退',
  placementRank:'D',
  rankValue:'D',
  resultConfirmed:true
}],{season:'2026-27'});
assert.equal(blueDolphinsLike.previousRank,'E');
assert.equal(blueDolphinsLike.rank,null);
assert.equal(blueDolphinsLike.prefecturePower,0);
assert.equal(blueDolphinsLike.prefecturePowerSource,null);
assert.equal(blueDolphinsLike.historicalAchievementBonus,6);
assert.equal(blueDolphinsLike.power,6);

const previousFallback=calculateTeamPower([p('2025-26','優勝')],{season:'2026-27'});
assert.equal(previousFallback.prefecturePower,0);
assert.equal(previousFallback.prefecturePowerSource,null);
assert.equal(previousFallback.historicalAchievementBonus,60);
assert.equal(previousFallback.historicalRecordCount,1);
assert.equal(previousFallback.power,60);

const currentOverridesPrevious=calculateTeamPower([
  p('2026-27','ベスト16'),
  p('2025-26','優勝')
],{season:'2026-27'});
assert.equal(currentOverridesPrevious.prefecturePower,300);
assert.equal(currentOverridesPrevious.prefecturePowerSource,'current');
assert.equal(currentOverridesPrevious.historicalAchievementBonus,60);
assert.equal(currentOverridesPrevious.power,360);

const maximum=calculateTeamPower([
  p('2026-27','優勝'),
  {season:'2026-27',tournamentLevel:'national',tournamentName:'全国JWC',placementLabel:'優勝'},
  p('2025-26','優勝'),
  p('2024-25','優勝'),
  p('2023-24','優勝')
],{season:'2026-27'});
assert.equal(maximum.prefecturePower,700);
assert.equal(maximum.historicalAchievementBonus,100);
assert.equal(maximum.upperTournamentPower,200);
assert.equal(maximum.power,1000);

const strengths=calculatePrefectureStrengthBonuses([
  {prefecture:'兵庫県',tournamentPlacements:[{season:'2026-27',tournamentLevel:'block',tournamentName:'近畿大会',placementLabel:'ベスト8'}]}
],{season:'2026-27'});
assert.equal(strengths['兵庫県'].bonus,22);

console.log('season team ranks and validated Team Power history: ok');

const tierCases=[
  ['JWC県予選',700,400],
  ['県クラブチーム選手権',630,360],
  ['CBG県予選',630,360],
  ['中学校夏季総体',630,360],
  ['中学校春季県大会',595,340],
  ['中学校県バスケットボール選手権',595,340],
  ['中学校新人大会',0,0],
  ['中学校総体 市大会',0,0],
  ['中学校総体 地区大会',0,0],
  ['クラブ選手権交流大会',0,0]
];
for(const [tournamentName,champion,best8] of tierCases){
  const winner=p('2026-27','優勝',{tournamentName});
  assert.equal(calculateTeamPower([winner],{season:'2026-27'}).prefecturePower,champion,tournamentName);
  assert.equal(calculateTeamPower([{...winner,placementLabel:'ベスト8'}],{season:'2026-27'}).prefecturePower,best8,tournamentName);
}
const spring=p('2026-27','優勝',{tournamentName:'中学校春季県大会'});
const newcomer=p('2025-26','優勝',{tournamentName:'中学校新人大会'});
assert.equal(isValidTournamentAchievement(newcomer),true);
assert.equal(calculateTeamPower([spring,newcomer],{season:'2026-27'}).power,595);
assert.equal(calculateTeamPower([{...spring,teamPowerTournamentRank:'II'}],{season:'2026-27'}).power,630);
assert.equal(calculateTeamPower([spring,p('2026-27','準優勝')],{season:'2026-27'}).power,600);
assert.equal(calculateHistoricalTeamBonus([{...spring,season:'2025-26'},newcomer],{season:'2026-27'}).bonus,51);

const pastChampion=calculateSeasonalTeamRank([p('2025-26','優勝')],{currentSeason:'2026-27'});
assert.equal(pastChampion.rank,null);
assert.equal(pastChampion.overallRank,null);
assert.equal(pastChampion.overallScore,null);
assert.equal(pastChampion.seasonRanks['2025-26'].rank,'S');
const currentEarlyExit=calculateSeasonalTeamRank([p('2025-26','優勝'),p('2026-27','初戦敗退')],{currentSeason:'2026-27'});
assert.equal(currentEarlyExit.rank,'E');
assert.equal(currentEarlyExit.seasonRanks['2025-26'].rank,'S');
assert.equal(previousFallback.rank,null);
assert.equal(previousFallback.power,60);
