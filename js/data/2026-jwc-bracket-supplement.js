// Scores verified 2026-12-28 against JBA and the Hyogo U15 official bracket.
const jba='https://juniorwintercup.japanbasketball.jp/2026-27/schedule/pref/';
const hyogo='https://www.hyogo-jhs-basketball.net/_files/ugd/7b84d6_705b4913120a480581c138f089974a4b.pdf';
const finalRows=[
 ['shiga','滋賀県','11-08','LakeForce',54,'滋賀レイクスU15',49],
 ['kyoto','京都府','11-22','KYOTO DREAMERS',70,'京都精華学園中学校',62],
 ['osaka','大阪府','11-07','KAGO CLUB',64,'AIR',49],
 ['hyogo','兵庫県','11-15','神戸ストークスU15',64,'ゴッドドア',57],
 ['nara','奈良県','11-15','サンシャインズ',42,'バンビシャス奈良U15',36],
 ['wakayama','和歌山県','11-03','adorare',46,'ROOKIES',43]
];
function match(code,pref,date,round,winner,winnerScore,loser,loserScore,sourceUrl){
 const tournamentId='2026-'+code+'-jwc-qualifier-men';
 return {id:tournamentId+'-official-'+date+'-'+round+'-'+encodeURIComponent(winner),tournamentId,
 tournamentName:'2026年度 Jr.ウインターカップ '+pref+'予選 男子',prefecture:pref,gender:'男子',year:2026,season:'2026-27',date:'2026-'+date,round,
 teamA:winner,teamB:loser,teamAScore:winnerScore,teamBScore:loserScore,winner,loser,winnerScore,loserScore,
 resultConfirmed:true,verified:true,isOfficialGame:true,officialMatchClassification:'official',sourceUrl,sourceType:'officialBracketSupplement'};
}
export const JWC_BRACKET_SUPPLEMENT=[
 ...finalRows.map(([code,pref,date,winner,ws,loser,ls])=>match(code,pref,date,'決勝',winner,ws,loser,ls,code==='hyogo'?hyogo:jba)),
 ...[
 ['準々決勝','神戸ストークスU15',81,'センターサークル',60],
 ['準々決勝','報徳学園中学校',54,'BRAVE BIRDS',37],
 ['準々決勝','NorthWave',58,'Three B',23],
 ['準々決勝','ゴッドドア',69,'明石市立望海中学校',53],
 ['準決勝','神戸ストークスU15',72,'報徳学園中学校',45],
 ['準決勝','ゴッドドア',63,'NorthWave',48]
 ].map(([round,winner,ws,loser,ls])=>match('hyogo','兵庫県','11-14',round,winner,ws,loser,ls,hyogo))
];
