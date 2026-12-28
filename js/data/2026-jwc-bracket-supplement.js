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
// The official Hyogo 77-slot draw: seed play-ins through the fourth round.
// Explicit official 20–0 results are retained, with the participation status noted.
const hyogoEarlyRows=[
 ["10-17","1回戦","MIRRORS",116,"VLakers Basketball Club U14 男子",4],
 ["10-17","1回戦","BAYCROWN JUNIOR",55,"G.Dark Horse",41],
 ["10-17","1回戦","B.P.F ACADEMY",67,"Dpro Laluz",36],
 ["10-17","1回戦","ICE",77,"ZERO",73],
 ["10-17","1回戦","尼崎市立大庄中学校",61,"えびすTHIRD",49],
 ["10-17","1回戦","U14 ゴッドドア",47,"All Blacks",45],
 ["10-17","1回戦","VEARTH",60,"HYOGO KOREA",26],
 ["10-17","1回戦","BRAVEBIRDS U14",86,"池田バスケットボールクラブ",43],
 ["10-17","1回戦","西神戸ユニバース",58,"BCJ Academy",46],
 ["10-17","1回戦","神戸ストークスU14",87,"SKYBLUEZ BASKETBALL CLUB",24],
 ["10-17","1回戦","Three B U14",108,"えびすSECOND",28],
 ["10-17","1回戦","Kobe Center Circle",71,"RED PIECE",30],
 ["10-25","2回戦","センターサークル",100,"MIRRORS",25],
 ["10-18","2回戦","SAKURA PRESS 男子",103,"COULEUR",33],
 ["10-18","2回戦","甲南中学校",67,"ZENITH",32],
 ["10-18","2回戦","Falcons U15 basketball club team",87,"B-LION",71],
 ["10-25","2回戦","ARMS",67,"BAYCROWN JUNIOR",58],
 ["10-25","2回戦","神戸ストークスU15",101,"B.P.F ACADEMY",24],
 ["10-25","2回戦","BRAVE BIRDS",73,"ICE",44],
 ["10-18","2回戦","中崎B.B.C. U15",85,"EPIC BASKETBALL CLUB U14",41],
 ["10-18","2回戦","HDC Academy Cranes",82,"えびす",44],
 ["10-18","2回戦","U15 ドリームメーカーズ",47,"尼崎市立大庄中学校",46],
 ["10-25","2回戦","U14 ゴッドドア",91,"神戸ブライアンツ",45],
 ["10-18","2回戦","VLakers Basketball Club U15 男子",125,"Turkeys 2nd",17],
 ["10-18","2回戦","V-WAVE",75,"Westrick",68],
 ["10-18","2回戦","報徳学園中学校",89,"VEARTH",19],
 ["10-25","2回戦","NorthWave",79,"BRAVEBIRDS U14",34],
 ["10-18","2回戦","DIVE basketball academy",84,"DRAGON basketball",50],
 ["10-18","2回戦","WINGS",57,"明石市立野々池中学校",39],
 ["10-25","2回戦","EPIC BASKETBALL CLUB U15",69,"西神戸ユニバース",35],
 ["10-18","2回戦","DunkGo Club",70,"UNICORN BASKETBALL CLUB",42],
 ["10-18","2回戦","BRUINS ashiya",57,"Improve Basketball Club",40],
 ["10-25","2回戦","Three B",71,"神戸ストークスU14",34],
 ["10-25","2回戦","ゴッド ドア",90,"Three B U14",28],
 ["10-18","2回戦","SAMURAI",66,"FightingArts",45],
 ["10-18","2回戦","TURKEYS",92,"RIVER WEST",55],
 ["10-25","2回戦","GOAT",74,"Kobe Center Circle",44],
 ["10-18","2回戦","cantera karter",104,"Kobe Center Circle 2",38],
 ["10-18","2回戦","Wild Wolves",59,"team DENY",46],
 ["10-18","2回戦","尼崎市立塚口中学校",67,"BELUGA",39],
 ["10-18","2回戦","明石市立望海中学校",51,"DREAMSEEKER",39],
 ["11-01","3回戦","センターサークル",83,"SAKURA PRESS 男子",55],
 ["10-25","3回戦","Falcons U15 basketball club team",67,"甲南中学校",60],
 ["11-01","3回戦","ARMS",72,"神戸HOPES",39],
 ["11-01","3回戦","神戸ストークスU15",136,"YFT PRESTO",13],
 ["11-01","3回戦","BRAVE BIRDS",87,"中崎B.B.C. U15",57],
 ["10-25","3回戦","HDC Academy Cranes",112,"U15 ドリームメーカーズ",16],
 ["11-01","3回戦","VLakers Basketball Club U15 男子",64,"U14 ゴッドドア",32],
 ["10-25","3回戦","報徳学園中学校",87,"V-WAVE",50],
 ["11-01","3回戦","NorthWave",65,"DIVE basketball academy",41],
 ["10-25","3回戦","KARTER",51,"WINGS",32],
 ["11-01","3回戦","DunkGo Club",48,"EPIC BASKETBALL CLUB U15",43],
 ["11-01","3回戦","Three B",62,"BRUINS ashiya",44],
 ["11-01","3回戦","ゴッド ドア",74,"SAMURAI",47],
 ["11-01","3回戦","TURKEYS",68,"GOAT",60],
 ["10-25","3回戦","cantera karter",50,"Wild Wolves",48],
 ["10-25","3回戦","明石市立望海中学校",118,"尼崎市立塚口中学校",14],
 ["11-07","4回戦","センターサークル",84,"Falcons U15 basketball club team",43],
 ["11-03","4回戦","神戸ストークスU15",88,"ARMS",42],
 ["11-03","4回戦","BRAVE BIRDS",87,"HDC Academy Cranes",57],
 ["11-07","4回戦","報徳学園中学校",54,"VLakers Basketball Club U15 男子",30],
 ["11-03","4回戦","NorthWave",57,"KARTER",23],
 ["11-03","4回戦","Three B",61,"DunkGo Club",53],
 ["11-03","4回戦","ゴッド ドア",91,"TURKEYS",51],
 ["11-03","4回戦","明石市立望海中学校",68,"cantera karter",37],
 ["10-17","1回戦","DREAMSEEKER",20,"A.C.T. BASKETBALL CLUB 2026",0,"公式表：棄権（取消線あり）"],
 ["10-17","2回戦","神戸HOPES",20,"BAMBOO Shoot U15",0,"公式表：棄権（取消線あり）"],
 ["10-17","2回戦","YFT PRESTO",20,"WEST RIVER",0,"公式表：20–0（試合実施区分未確認）"],
 ["10-18","2回戦","KARTER",20,"Grow wings",0,"公式表：20–0（試合実施区分未確認）"]
];
export const JWC_BRACKET_SUPPLEMENT=[
 ...hyogoEarlyRows.map(([date,round,winner,ws,loser,ls,notes])=>({...match('hyogo','兵庫県',date,round,winner,ws,loser,ls,hyogo),...(notes?{notes}:{})})),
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
