// Presentation taxonomy only. Never use these categories to decide official
// eligibility, tournament weight, team rank or to merge distinct records.
export const TOURNAMENT_CATEGORIES=[
 {id:'jwc',label:'JWC（ジュニアウインターカップ）'},
 {id:'cbg',label:'CBG（クラブバスケットボールゲームス）'},
 {id:'club',label:'クラブチーム選手権大会'},
 {id:'summer',label:'夏季総体・全中'},
 {id:'rookies',label:'新人戦'},
 {id:'spring',label:'春季大会'},
 {id:'school',label:'中学校選手権大会'},
 {id:'winter',label:'冬季大会'},
 {id:'other',label:'その他の公式大会'},
];
export const TOURNAMENT_LEVELS=[
 {id:'national',label:'全国大会'},
 {id:'regional',label:'近畿・ブロック大会'},
 {id:'prefecture',label:'都道府県大会・予選'},
 {id:'district',label:'地区大会・地区予選'},
 {id:'unknown',label:'開催区分未確認'},
];
const text=v=>String(v??'').normalize('NFKC').trim();
const norm=v=>text(v).toLowerCase().replace(/[\s・･]/gu,'');
const labelText=e=>[e.name,e.shortName,e.master?.name,e.master?.tournamentName,e.master?.shortName].map(text).join(' ');
const idText=e=>text(e.id||e.master?.tournamentId||e.master?.id).toLowerCase();
// A dual-title tournament belongs to the explicit qualifier family first (e.g.
// Wakayama junior championship / CBG qualifier), then to its seasonal family.
export function tournamentCategory(e={}){
 const id=idText(e),name=labelText(e);
 if(/(?:^|[-_])(?:jwc|jr[-_]winter)(?:[-_]|$)/.test(id)||/Jr\.?\s*ウ[ィイ]ンターカップ|ジュニアウ[ィイ]ンターカップ|\bJWC\b|全国\s*U\s*15\s*バスケットボール選手権/iu.test(name))return 'jwc';
 if(/(?:^|[-_])cbg(?:[-_]|$)|club[-_]basketball[-_]games|junior[-_]club[-_]games/.test(id)||/\bCBG\b|クラブバスケットボールゲームス|CLUB\s*BASKETBALL\s*GAMES/iu.test(name))return 'cbg';
 if(/rookie|newcomer/.test(id)||/新人(?:戦|大会|選手権)?|ルーキー/.test(name))return 'rookies';
 if(/soutai|all[-_]japan[-_]jhs[-_]basketball/.test(id)||/夏季(?:総体|総合体育大会|体育大会)|中学(?:校|生).*?(?:総体|総合体育大会)|全国中学校バスケットボール大会|全中/.test(name))return 'summer';
 if(/(?:^|[-_])spring(?:[-_]|$)/.test(id)||/春季|春の大会/.test(name))return 'spring';
 if(/(?:^|[-_])winter(?:[-_]|$)/.test(id)||/冬季大会|冬季体育大会|冬季選手権/.test(name))return 'winter';
 if(/(?:u15[-_]club(?:[-_]championship)?|club[-_]cup)(?:[-_]men|[-_]women|$)/.test(id)||/クラブ(?:バスケットボール|チーム)?\s*(?:選手権|カップ)/.test(name))return 'club';
 if(/jhs[-_]championship/.test(id)||/中学(?:校|生).*?選手権/.test(name))return 'school';
 return 'other';
}
const regionalName=/近畿|関東|東海|北信越|中国地区|四国|九州|東北/;
const prefectureName=/^(?:北海道|東京都|大阪府|京都府|[一-龯]{2,4}県)$/u;
export function tournamentLevel(e={}){
 const id=idText(e),name=labelText(e),m=e.master||{};
 const scope=text(m.tournamentLevel||m.scope||m.level||e.tournamentLevel||e.scope).toLowerCase();
 if(/^(?:district|city|municipal|local|zone)$|地区|市大会|市予選|ゾーン/.test(scope)||/地区(?:大会|予選|新人|冬季|春季|選手権)|府下新人大会予選|\d+\s*ゾーン|市(?:大会|予選)/.test(name)||/[-_](?:zones?|district|minamikawachi|senboku|sennan|mishima|nakakawachi|toyono|kitakawachi)(?:[-_]|$)/.test(id)||/rooki(?:es|e)[-_](?:school|club)[-_]qualifier|kyoto[-_]rookies[-_]qualifier/.test(id))return 'district';
 if(/^(?:prefecture|prefectural|pref|県大会|府大会|都大会|県予選|府予選|都予選)$/.test(scope)||/県予選|府予選|都予選|道予選/.test(name))return 'prefecture';
 if(/^(?:national|全国大会|全国)$/.test(scope)||/[-_]national(?:[-_]|$)|all[-_]japan[-_]jhs[-_]basketball/.test(id)||e.prefecture==='全国'||(!/予選/.test(name)&&/全国中学校バスケットボール大会|全中(?:\s|$)|全国U\s*15/.test(name)))return 'national';
 if(/^(?:regional|region|block|近畿大会|ブロック大会)$/.test(scope)||regionalName.test(e.prefecture||'')||/[-_]kinki(?:[-_]|$)/.test(id)||/近畿(?:U15|中学校|大会|クラブ)|ブロック大会/.test(name))return 'regional';
 if(prefectureName.test(text(e.prefecture))||/県|府|都|道/.test(name)&&/大会|選手権|総体|予選/.test(name))return 'prefecture';
 return 'unknown';
}
export function tournamentRegion(e={}){
 const level=tournamentLevel(e);
 if(level==='national')return '全国';
 const p=text(e.prefecture);
 if(p&&p!=='不明'&&p!=='未設定')return p;
 if(level==='regional'){
   if(/[-_]kinki(?:[-_]|$)/.test(idText(e)))return '近畿';
   const r=labelText(e).match(regionalName);if(r)return r[0];
 }
 return '';
}
export function filterTournamentEvents(catalog,s={}){
 const q=norm(s.search);
 return catalog.filter(e=>{
   const category=tournamentCategory(e),region=tournamentRegion(e);
   const categoryLabel=TOURNAMENT_CATEGORIES.find(c=>c.id===category)?.label;
   const levelLabel=TOURNAMENT_LEVELS.find(l=>l.id===tournamentLevel(e))?.label;
   return (!s.year||e.year===s.year)&&(!s.pref||region===s.pref)&&(!s.gender||e.gender===s.gender)&&
     (!s.category||category===s.category)&&(!q||norm([e.name,e.shortName,region,e.gender,categoryLabel,levelLabel,...(e.results||[]).map(r=>r.name)].join(' ')).includes(q));
 });
}
export function groupTournamentCategories(events){
 const groups=new Map(TOURNAMENT_CATEGORIES.map(c=>[c.id,{...c,events:[]}]));
 for(const e of events)groups.get(tournamentCategory(e)).events.push(e);
 return [...groups.values()].filter(g=>g.events.length);
}
export function groupTournamentLevels(events){
 const groups=new Map(TOURNAMENT_LEVELS.map(l=>[l.id,{...l,events:[]}]));
 for(const e of events)groups.get(tournamentLevel(e)).events.push(e);
 return [...groups.values()].filter(g=>g.events.length);
}
