// Confirmed against the 2026 official brackets and the existing team records.
const hyogo = new Map([
  ['甲南中学校',['fb51ebf9-74e0-44f8-a332-bf2e29b8d4b1','甲南中学校']],
  ['尼崎市立大庄中学校',['2025-hyogo-jhs-rookies-men-36','大庄中学校']],
  ['報徳学園中学校',['2025-hyogo-jr-winter-cup-qualifier-men-37','報徳学園中学校']],
  ['明石市立野々池中学校',['2025-hyogo-jhs-rookies-men-50','野々池中学校']],
  ['Kobe Center Circle',['2025-hyogo-jr-winter-cup-qualifier-men-47','KobeCenterCircle']],
  ['明石市立望海中学校',['2025-hyogo-jr-winter-cup-qualifier-men-45','明石市立望海中学校']]
]);
const osaka = new Map([
  ['近畿大学附属中学校',['2025-osaka-jr-winter-cup-men-77','近畿大学附属中学校']],
  ['大阪エヴェッサU15',['2025-osaka-jr-winter-cup-men-53','大阪エヴェッサU-15（ユース）']],
  ['大阪エヴェッサU-15（クラブ）',['2025-osaka-jr-winter-cup-men-71','大阪エヴェッサU-15（クラブ）']]
]);
const distinctOsakaSchools = new Set([
  '大阪市立城陽中学校','大阪市立大池中学校','大阪市立成南中学校','大阪市立新北野中学校',
  '大阪市立東住吉中学校','大阪市立桜宮中学校','大阪市立菫中学校','大阪市立西中学校','大阪市立高津中学校',
  '東大阪市立小阪中学校','東大阪市立枚岡中学校','豊中市立第十五中学校','高槻市立第六中学校'
]);

export function reviewedJwcIdentity(tournamentId, name) {
  const isHyogo = tournamentId === '2026-hyogo-jwc-qualifier-men';
  const isOsaka = tournamentId === '2026-osaka-jwc-qualifier-men';
  const entry = isHyogo ? hyogo.get(name) : isOsaka ? osaka.get(name) : null;
  if(entry)return {id:entry[0],name:entry[1],teamType:isHyogo && name.endsWith('中学校')?'中学校':null};
  if(isOsaka && distinctOsakaSchools.has(name))return {distinct:true};
  return null;
}
