// Team types confirmed by the administrator for the previously unclassified teams.
export const opponentTeamTypeBackfill = [
  ['2025-26-cbg-hyogo-men-39', 'U15稗田ウィングス', '兵庫県', 'クラブチーム'],
  ['2025-hyogo-jr-winter-cup-qualifier-men-06', 'All Blacks B', '兵庫県', 'クラブチーム'],
  ['2025-hyogo-jr-winter-cup-qualifier-men-35', 'VLakers Basketball Club U13 男子', '兵庫県', 'クラブチーム'],
  ['2025-osaka-jr-winter-cup-men-27', 'シャイン柏原', '大阪府', 'クラブチーム'],
  ['2025-osaka-jr-winter-cup-men-53', '大阪エヴェッサU-15（ユース）', '大阪府', 'クラブチーム'],
  ['3c6a3221-2945-4669-a4b5-31c8b654d8ac', 'HOPES', '徳島県', 'クラブチーム'],
  ['5680f30d-aac5-41f5-9161-958bf150dc9a', 'DREAM MarkeR‘s', '大阪府', 'クラブチーム'],
  ['7d17bba1-d561-419c-a36f-5c1f5b7487bf', '三田市移行チーム', '兵庫県', '中学校'],
  ['b00c9620-449b-49f3-a6ed-7563d836836c', 'THE SKILL', '兵庫県', 'クラブチーム'],
  ['ef06a65f-8845-4334-bd66-a77bef435760', 'Trickster BBC', '福岡県', 'クラブチーム'],
  ['f2ed9dcd-efcd-4ef8-9d1e-c8ad4c2f585b', 'Dazzling SUNS', '東京都', 'クラブチーム'],
  ['game-opponent-absurdo', 'Absurdo', '徳島県', 'クラブチーム'],
  ['game-opponent-blood', 'BLOOD', '埼玉県', 'クラブチーム'],
  ['game-opponent-shine.smile', 'shine.smile', '大阪府', 'クラブチーム'],
  ['game-opponent-workout', 'Workout', '岐阜県', 'クラブチーム']
].map(([id,teamName,prefecture,teamType])=>({id,teamName,prefecture,teamType}));

const byId = new Map(opponentTeamTypeBackfill.map(entry=>[entry.id,entry]));

export function assignedOpponentTeamType(team) {
  const assignment = byId.get(team.id);
  if(!assignment || assignment.teamName!==team.teamName || assignment.prefecture!==team.prefecture ||
    String(team.teamType??'').trim())return null;
  return assignment.teamType;
}
