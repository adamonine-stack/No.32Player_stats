// Display policy for opponent-team achievements. This does not mutate tournament
// data or change the independent Team Power / seasonal rank evaluation policies.
const knownOfficialIds=new Set([
  '2025-26-cbg-hyogo-men',
  '2025-all-japan-jhs-basketball-men',
  '2025-hyogo-jhs-rookies-men',
  '2025-hyogo-jhs-soutai-men',
  '2025-hyogo-jr-winter-cup-qualifier-men',
  '2025-jr-winter-cup-national-men',
  '2025-kyoto-jhs-soutai-men',
  '2025-kyoto-jr-winter-men',
  '2025-kyoto-rookies-club-qualifier-men',
  '2025-kyoto-rookies-final-men',
  '2025-kyoto-rookies-school-qualifier-men',
  '2025-nara-jhs-championship-men',
  '2025-nara-jhs-rookies-men',
  '2025-nara-jhs-soutai-men',
  '2025-nara-jr-winter-qualifier-men',
  '2025-nara-u15-club-championship-men',
  '2025-osaka-club-cup-men',
  '2025-osaka-jr-winter-cup-men',
  '2025-osaka-junior-championship-men',
  '2025-shiga-jhs-rookies-zones-men',
  '2025-shiga-jhs-soutai-men',
  '2025-shiga-jhs-spring-zones-men',
  '2025-shiga-junior-championship-men',
  '2025-shiga-u15-championship-men',
  '2025-u15-club-basketball-games-national-men',
  '2025-wakayama-jhs-championship-men',
  '2025-wakayama-jhs-rookies-men',
  '2025-wakayama-jhs-soutai-men',
  '2025-wakayama-jr-winter-qualifier-men',
  '2025-wakayama-junior-club-games-men',
  '2026-27-cbg-hyogo-men',
  '2026-all-japan-jhs-basketball-men',
  '2026-hyogo-jhs-rookies-men',
  '2026-hyogo-jhs-soutai-men',
  '2026-hyogo-jwc-qualifier-men',
  '2026-hyogo-u15-club-men',
  '2026-kinki-jhs-soutai-men',
  '2026-kinki-u15-club-championship-men',
  '2026-kyoto-jhs-soutai-men',
  '2026-kyoto-jwc-qualifier-men',
  '2026-kyoto-rookies-qualifier-men',
  '2026-kyoto-u15-club-championship-men',
  '2026-nara-jhs-soutai-men',
  '2026-nara-jwc-qualifier-men',
  '2026-nara-u15-club-championship-men',
  '2026-okayama-u15-club-summer-men',
  '2026-osaka-jhs-soutai-men',
  '2026-osaka-jwc-qualifier-men',
  '2026-osaka-minamikawachi-rookies-men',
  '2026-osaka-mishima-winter-men',
  '2026-osaka-nakakawachi-winter-men',
  '2026-osaka-senboku-rookies-men',
  '2026-osaka-sennan-rookies-men',
  '2026-osaka-u15-club-men',
  '2026-shiga-jhs-soutai-men',
  '2026-shiga-jhs-spring-zones-men',
  '2026-shiga-jwc-qualifier-men',
  '2026-shiga-u15-club-championship-men',
  '2026-u15-cbg-national-men',
  '2026-u15-cbg-national-women',
  '2026-wakayama-cbg-qualifier-men',
  '2026-wakayama-jhs-championship-men',
  '2026-wakayama-jhs-soutai-men',
  '2026-wakayama-jwc-qualifier-men',
  '2026-wakayama-u15-club-championship-men'
]);
const clean=v=>String(v??'').normalize('NFKC').trim();
function identity(record={}){return [record.name,record.tournamentName,record.shortName,record.competitionName,record.type,record.tournamentType].map(clean).join(' ')}
const nonOfficial=/非公式|交流大会|交流戦|練習試合|親善大会|招待大会|合同練習|(?:^|[\s_-])(?:unofficial|exchange|friendly|scrimmage|exhibition|practice)(?:$|[\s_-])/iu;
const officialFamily=/Jr\.?\s*ウ[ィイ]ンターカップ|ジュニアウ[ィイ]ンターカップ|\bJWC\b|全国\s*U\s*15\s*バスケットボール選手権|クラブ(?:バスケットボール|チーム)?選手権|クラブカップ|クラブバスケットボールゲームス|CLUB\s*BASKETBALL\s*GAMES|\bCBG\b|中学(?:校|生).*?(?:総体|総合体育大会|体育大会|新人|選手権)|全国中学校バスケットボール大会|県(?:中学校)?総体|(?:都道府県|県|府|地区|市)[^ ]{0,12}(?:新人大会|春季大会|冬季大会)|新人大会|府下新人大会予選|U15クラブ夏季大会|全中/iu;
const officialOrganization=/(?:日本|北海道|東京都|大阪府|京都府|(?:[一-龯]{2,4}県)|(?:[一-龯]{2,4}市))\s*バスケットボール(?:協会|連盟)|日本中学校体育連盟|(?:都道府県|[一-龯]{2,4}(?:県|府|都|市))\s*中学校体育連盟|\bJBA\b/iu;
const trustedHost=(url)=>{
 try{
   const u=new URL(url);if(u.protocol!=='https:')return false;const h=u.hostname.toLowerCase();
   return h==='japanbasketball.jp'||h.endsWith('.japanbasketball.jp')||h==='pba-japanbasketball.jp'||h.endsWith('.pba-japanbasketball.jp')||
     ['osakabasketball.jp','hyogo-jhs-basketball.net','hyogo-jr.club','kbba.jp','aichibasketball.jp','u15cbg.info','baske.zenchuu.jp'].some(d=>h===d||h.endsWith('.'+d))||
     (h==='okayamajhsbb.wixsite.com'&&u.pathname.startsWith('/u15bukai'));
 }catch{return false}
};
const sourceUrls=r=>[r.sourceUrl,r.sourceResults,r.source?.pageUrl,r.source?.url,r.source,...(Array.isArray(r.sourceUrls)?r.sourceUrls:[])].filter(x=>typeof x==='string');
export function isExplicitNonOfficialTournament(record={}){
 if(record.isOfficialGame===false||record.isOfficialTournament===false||record.jbaOfficial===false||record.isJbaOfficial===false)return true;
 const classFields=[record.officialMatchClassification,record.matchClassification,record.tournamentClassification,record.gameType,record.matchType,record.officialStatus,record.jbaOfficialStatus].map(clean).join(' ');
 return nonOfficial.test(identity(record))||/非公式|交流|練習|招待|親善|未確認|unofficial|non[-_ ]?official|exchange|friendly|scrimmage|exhibition|practice|unverified/iu.test(classFields);
}
function officialEvidence(record={}){
 const id=clean(record.tournamentId||record.id);
 if(knownOfficialIds.has(id))return true;
 if(record.jbaOfficial===true||record.isJbaOfficial===true||clean(record.jbaOfficialStatus)==='confirmed')return true;
 // A generic "official" match flag or a verified score alone is not evidence of a
 // JBA-affiliated organizer; allow only verified organizer / federation evidence.
 const organizer=[record.organizer,record.organizers,record.hostOrganization,record.hostOrganizations,record.organizingBody,record['主催']].flat().map(v=>typeof v==='string'?v:v?.name).filter(Boolean).join(' ');
 if(officialOrganization.test(organizer))return true;
 const name=identity(record);
 if(!officialFamily.test(name))return false;
 if(sourceUrls(record).some(trustedHost))return true;
 return false;
}
export function isJbaOfficialTournament(record={},master=null){
 if(isExplicitNonOfficialTournament(record)||(master&&isExplicitNonOfficialTournament(master)))return false;
 return officialEvidence(record)||Boolean(master&&officialEvidence(master));
}
export function isJbaOfficialTournamentEvent(event={}){
 const master=event.master||{};
 if(isExplicitNonOfficialTournament(master))return false;
 return isJbaOfficialTournament({...master,tournamentId:event.id||master.tournamentId||master.id})||
   (event.placements||[]).some(({p})=>isJbaOfficialTournament(p,master))||
   (event.games||[]).some(g=>isJbaOfficialTournament(g,master));
}
