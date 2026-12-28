import test from 'node:test';
import assert from 'node:assert/strict';
import { tournamentCategory, tournamentLevel, tournamentRegion, filterTournamentEvents, groupTournamentCategories, groupTournamentLevels } from '../js/calculations/tournament-categories.js';
import { buildTournamentCatalog } from '../js/calculations/tournament-browser.js';
import { tournamentBrowserHtml, tournamentBrowserState, bindTournamentBrowser } from '../js/ui/tournament-browser.js';

const entries=[
 ['2026-hyogo-jwc-qualifier-men','2026 Jr.ウインターカップ兵庫県予選 男子','兵庫県','jwc','prefecture'],
 ['2025-jr-winter-cup-national-men','Jr.ウインターカップ','全国','jwc','national'],
 ['2026-u15-cbg-national-women','第15回U15クラブバスケットボールゲームス（女子）','愛知県','cbg','national'],
 ['2026-wakayama-cbg-qualifier-men','第12回和歌山県ジュニアバスケットボール選手権大会 兼 第15回U15クラブバスケットボールゲームス和歌山県予選会','和歌山県','cbg','prefecture'],
 ['2026-hyogo-u15-club-men','2026年度 U15兵庫県クラブチーム選手権大会','兵庫県','club','prefecture'],
 ['2026-kinki-u15-club-championship-men','2026年度 近畿U15クラブ選手権','','club','regional'],
 ['2026-all-japan-jhs-basketball-men','2026 全中 男子','全国','summer','national'],
 ['2026-kinki-jhs-soutai-men','2026 近畿中学校夏季総体 男子','近畿','summer','regional'],
 ['2026-osaka-jhs-soutai-men','2026 大阪府中学校夏季総体 男子','大阪府','summer','prefecture'],
 ['2026-hyogo-jhs-rookies-men','令和8年度兵庫県中学校バスケットボール新人大会 兼 第78回兵庫県中学校バスケットボール選抜優勝大会','兵庫県','rookies','prefecture'],
 ['2026-osaka-minamikawachi-rookies-men','大阪総合中学校体育大会 南河内地区予選（新人大会）','大阪府','rookies','district'],
 ['2026-kyoto-rookies-qualifier-men','府下新人大会予選','京都府','rookies','district'],
 ['2026-shiga-jhs-spring-zones-men','2026 滋賀県中学校春季体育大会 男子（4ゾーン）','滋賀県','spring','district'],
 ['2026-wakayama-jhs-championship-men','2026 和歌山県中学校選手権 男子','和歌山県','school','prefecture'],
 ['2026-osaka-mishima-winter-men','三島地区冬季大会（公式掲載名）','大阪府','winter','district'],
 ['2026-okayama-u15-club-summer-men','岡山県U15クラブ夏季大会','岡山県','other','prefecture'],
];
const catalog=entries.map(([id,name,prefecture])=>({id,name,prefecture,year:id.slice(0,4),gender:id.endsWith('-women')?'女子':'男子',results:[]}));
test('official event families and levels reflect the established tournament identities',()=>{
 for(const [id,name,prefecture,cat,level] of entries){
   const e={id,name,prefecture};
   assert.equal(tournamentCategory(e),cat,id);
   assert.equal(tournamentLevel(e),level,id);
 }
 assert.equal(tournamentRegion(catalog[5]),'近畿');
 assert.equal(tournamentRegion(catalog[2]),'全国');
});
test('new tournament names and explicit levels are supported without guessing unknown qualifier scope',()=>{
 assert.equal(tournamentCategory({name:'2027　ＪＷＣ　東京都予選'}),'jwc');
 assert.equal(tournamentCategory({name:'中学校新人大会 兼 中学校選手権大会'}),'rookies');
 assert.equal(tournamentLevel({name:'都道府県公式イベント',master:{tournamentLevel:'district'}}),'district');
 assert.equal(tournamentLevel({name:'大会名未確定'}),'unknown');
 assert.equal(tournamentCategory({name:'公式U15リーグ'}),'other');
});
test('year, gender, region, team and category filters work together; no event is duplicated across families or levels',()=>{
 const events=catalog.map((e,i)=>({...e,results:i===0?[{name:'甲南中学校'}]:[]}));
 assert.deepEqual(filterTournamentEvents(events,{year:'2026',category:'jwc',pref:'兵庫県',gender:'男子',search:'甲南'}).map(e=>e.id),[entries[0][0]]);
 assert.deepEqual(filterTournamentEvents(events,{year:'2026',search:'CBG'}).map(e=>e.id),[entries[2][0],entries[3][0]]);
 assert.equal(filterTournamentEvents(events,{pref:'近畿',category:'club'}).length,1);
 const groups=groupTournamentCategories(events);assert.equal(groups.length,9);
 assert.equal(groups.flatMap(g=>g.events).length,events.length);
 assert.equal(new Set(groups.flatMap(g=>g.events).map(e=>e.id)).size,events.length);
 assert.deepEqual(groupTournamentLevels(groups.find(g=>g.id==='rookies').events).map(g=>g.id),['prefecture','district']);
});
test('official-only catalog and browser hierarchy keep unknown organizers out and retain actual event details',()=>{
 const old={...tournamentBrowserState};
 try{
   Object.assign(tournamentBrowserState,{tournaments:[...catalog,{id:'unofficial',name:'TBDE',year:2026}],games:[],year:'2026',pref:'',gender:'',search:'',category:'',selected:''});
   const home=tournamentBrowserHtml([]);
   assert.match(home,/data-r32-category="jwc"/);assert.match(home,/data-r32-category="rookies"/);
   assert.doesNotMatch(home,/data-r32-event=/);assert.doesNotMatch(home,/TBDE/);
   tournamentBrowserState.category='rookies';
   const sub=tournamentBrowserHtml([]);assert.match(sub,/大会カテゴリー一覧へ戻る/);
   assert.match(sub,/都道府県大会・予選/);assert.match(sub,/地区大会・地区予選/);
   assert.match(sub,/data-r32-event="2026-osaka-minamikawachi-rookies-men"/);
   assert.doesNotMatch(sub,/data-r32-event="2026-hyogo-jwc-qualifier-men"/);
   tournamentBrowserState.category='jwc';tournamentBrowserState.selected=entries[0][0];
   const detail=tournamentBrowserHtml([]);assert.match(detail,/順位・ランク/);assert.match(detail,/トーナメント表/);assert.match(detail,/77チーム/);assert.match(detail,/76試合確認済み/);
   tournamentBrowserState.selected='';assert.match(tournamentBrowserHtml([]),/data-r32-event="2026-hyogo-jwc-qualifier-men"/);
 }finally{Object.assign(tournamentBrowserState,old)}
});
