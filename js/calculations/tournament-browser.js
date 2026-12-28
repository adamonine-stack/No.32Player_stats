import { isJbaOfficialTournamentEvent, isExplicitNonOfficialTournament } from './official-tournament-visibility.js?v=20261228-official-only-v1';
import { normalizeTeamNameForMatching } from './team-name-matching.js';
import { placementSeason, placementLabelToRank } from './opponent-team-calculations.js';

const string=v=>String(v??'').trim();
const norm=v=>string(v).normalize('NFKC').toLowerCase().replace(/[\s・･]/gu,'');
const genderOf=r=>/女子|women|female/iu.test([r.gender,r.category,r.name,r.tournamentName,r.id,r.tournamentId].join(' '))?'女子':/男子|\bmen\b|male/iu.test([r.gender,r.category,r.name,r.tournamentName,r.id,r.tournamentId].join(' '))?'男子':'不明';
const yearOf=r=>{const s=string(r.season||r.seasonId||r.generation||r.year||placementSeason(r));const m=s.match(/20\d{2}/);return m?m[0]:string(r.date).slice(0,4)};
const nameOf=r=>string(r.tournamentName||r.name||r.shortName);
const prefOf=r=>string(r.prefecture||r.tournamentPrefecture||r.venuePrefecture);
const identity=r=>[norm(nameOf(r)),yearOf(r),genderOf(r),norm(prefOf(r))].join('|');
const sourceList=r=>[r.sourceUrl,r.sourceResults,r.source?.pageUrl,r.source?.url,r.source,...(Array.isArray(r.sourceUrls)?r.sourceUrls:[])].filter(x=>typeof x==='string'&&/^https:\/\//i.test(x));
const rankOrder=['S','A+','A','B','C','D','E'];
const roundOrder=r=>{const s=norm(r);if(/順位|位決定|位〜|位～|位-|位–|交流|リーグ|予選リーグ/.test(s))return null;if(s==='決勝'||s==='final')return 100;if(/準々決勝|準準決勝|quarterfinal|ベスト8/.test(s))return 98;if(/準決勝|semifinal|ベスト4/.test(s))return 99;const m=s.match(/(\d+)回戦/);return m?Number(m[1]):null};
const stageOf=r=>{const n=roundOrder(r);return n===100?'決勝':n===99?'準決勝':n===98?'準々決勝':n!==null?n+'回戦':string(r)||'ラウンド不明'};
const score=v=>v!==null&&v!==undefined&&v!==''&&Number.isInteger(Number(v))&&Number(v)>=0?Number(v):null;
const school=v=>normalizeTeamNameForMatching(v).replace(/(?:中学校|中学|中)$/u,'');
const nameKey=v=>normalizeTeamNameForMatching(v);
function teamResolver(teams,event){
 const eligible=event.gender==='女子'?[]:teams.filter(t=>!(/女子/u.test([t.gender,t.category,t.teamName].join(' ')))&&(!/県$|府$|都$/.test(event.prefecture)||!t.prefecture||t.prefecture===event.prefecture));
 const aliases=new Map(),primary=new Map(),participants=new Set((event.placements||[]).map(x=>x.team.id));
 const eventId=event.id||event.master?.id;
 for(const t of eligible){
   if(eventId&&t.tournamentPlacements?.some(p=>p.tournamentId===eventId))participants.add(t.id);
   const k=nameKey(t.teamName);if(k){const ids=primary.get(k)||new Set();ids.add(t.id);primary.set(k,ids)}
   for(const name of [t.teamName,t.normalizedTeamName,...(Array.isArray(t.aliases)?t.aliases:[])]){
     for(const k of new Set([nameKey(name),school(name)])){if(!k)continue;const ids=aliases.get(k)||new Set();ids.add(t.id);aliases.set(k,ids)}
   }
 }
 const lookup=new Map(eligible.map(t=>[t.id,t]));
 const unique=ids=>{const scoped=ids.filter(id=>participants.has(id));return scoped.length===1?lookup.get(scoped[0]):ids.length===1?lookup.get(ids[0]):null};
 return (name,id)=>{
   const known=lookup.get(id);if(known)return {key:'id:'+id,id,name:known.teamName||name};
   const exact=[...(primary.get(nameKey(name))||[])];
   // A team's exact registered name has priority over another team's alias.
   const matches=[...new Set([...(aliases.get(nameKey(name))||[]),...(aliases.get(school(name))||[])])];
   const match=unique(exact)||(!exact.length?unique(matches):null);
   return match?{key:'id:'+match.id,id:match.id,name:match.teamName||name}:{key:'name:'+nameKey(name),id:null,name:string(name)||'不明'};
 };
}
function resolveGame(g,resolve){
 let a=resolve(g.teamA||g.winner,g.teamAId||g.winnerTeamId),b=resolve(g.teamB||g.loser,g.teamBId||g.loserTeamId);
 let sa=score(g.teamAScore??g.scoreA),sb=score(g.teamBScore??g.scoreB);
 if(sa===null||sb===null){const w=resolve(g.winner,g.winnerTeamId);const ws=score(g.winnerScore),ls=score(g.loserScore);if(w.key===a.key){sa=ws;sb=ls}else if(w.key===b.key){sa=ls;sb=ws}}
 const known=sa!==null&&sb!==null&&sa!==sb&&a.name!=='不明'&&b.name!=='不明'&&a.key!==b.key;
 const conflict=Boolean(g.sourceConflict||g.requiresManualReview||g.resultConfirmed===false||g.verified===false||(!known));
 return {...g,a,b,sa,sb,stage:stageOf(g.round),stageOrder:roundOrder(g.round),winner:known?(sa>sb?a:b):null,loser:known?(sa>sb?b:a):null,conflict};
}
function placeValue(label){
 const s=norm(label);if(/^優勝/.test(s))return 1;if(/^準優勝/.test(s))return 2;
 const n=s.match(/^(\d+)位/);if(n)return +n[1];
 const b=s.match(/ベスト(\d+)/);if(b)return +b[1]+.5;
 return 999;
}
export function buildTournamentCatalog({tournaments=[],teams=[],games=[],supplement=[],officialOnly=false}={}){
 const index=new Map();
 const add=(id,meta)=>{const event={id,name:nameOf(meta)||id,shortName:meta.shortName||'',year:yearOf(meta),gender:genderOf(meta),prefecture:prefOf(meta),placements:[],games:[],sources:new Set(sourceList(meta)),master:meta};index.set(id,event);return event};
 for(const t of tournaments)if(t.id)add(t.id,t);
 const get=(r,kind)=>{
   const id=string(r.tournamentId);if(id&&index.has(id))return index.get(id);
   const k=identity(r);const candidates=[...index.values()].filter(e=>identity(e.master)===k&&nameOf(r));
   if(candidates.length===1&&(!id||kind==='supplement'))return candidates[0];
   const key=id||'legacy:'+k;return index.get(key)||add(key,r);
 };
 for(const team of teams)for(const p of (Array.isArray(team.tournamentPlacements)?team.tournamentPlacements:[])){
   if(!nameOf(p)&&!p.tournamentId)continue;
   const e=get(p,'placement');e.placements.push({team,p});for(const x of sourceList(p))e.sources.add(x);
 }
 for(const g of [...games,...supplement]){if(!g.tournamentId&&!nameOf(g))continue;const e=get(g,supplement.includes(g)?'supplement':'game');e.games.push(g);for(const x of sourceList(g))e.sources.add(x)}
 return [...index.values()].filter(e=>!officialOnly||isJbaOfficialTournamentEvent(e)).map(e=>{const resolve=teamResolver(teams,e);const games=new Map();
   for(const raw of e.games){if(officialOnly&&isExplicitNonOfficialTournament(raw))continue;const g=resolveGame(raw,resolve);const pair=[g.a.key,g.b.key].sort().join('|');const baseKey=[g.stage,pair].join('|');const key=[...games.keys()].find(k=>k.startsWith(baseKey+'|')&&(!g.date||!games.get(k).date||games.get(k).date===g.date))||baseKey+'|'+(g.date||'');const prior=games.get(key);
     if(!prior){games.set(key,g);continue}
     const sameScore=g.winner?.key===prior.winner?.key&&Math.max(g.sa??-1,g.sb??-1)===Math.max(prior.sa??-1,prior.sb??-1)&&Math.min(g.sa??-1,g.sb??-1)===Math.min(prior.sa??-1,prior.sb??-1);
     if(sameScore){if(prior.conflict&&!g.conflict)games.set(key,g);continue}
     games.set(key,{...prior,conflict:true,duplicateConflict:true});
   }
   const rows=new Map();
   for(const {team,p} of e.placements){if(officialOnly&&isExplicitNonOfficialTournament(p))continue;const label=string(p.placementLabel||p.placement)||'出場';const r=resolve(team.teamName,team.id),confirmed=p.placementConfirmed!==false&&p.resultConfirmed!==false&&!/未確認|未検証|出場|参加|棄権/.test(label);const old=rows.get(r.key);const row={...r,label,confirmed,rank:confirmed?placementLabelToRank(label)||'—':'—',team,source:'大会成績',conflict:false};if(!old||(!old.confirmed&&confirmed))rows.set(r.key,row);else if(old.confirmed&&confirmed&&placeValue(old.label)!==placeValue(label))rows.set(r.key,{...old,conflict:true})}
   const derive=(t,label)=>{const old=rows.get(t.key);const confirmed=label!=='出場';if(!old||(!old.confirmed&&confirmed)||(old.source==='試合結果'&&confirmed&&old.label.startsWith('ベスト')&&placeValue(label)<placeValue(old.label)))rows.set(t.key,{...t,label,confirmed,rank:confirmed?placementLabelToRank(label)||'—':'—',source:'試合結果',conflict:false});else if(confirmed&&old.confirmed&&placeValue(old.label)!==placeValue(label)&&!(label.startsWith('ベスト')&&placeValue(old.label)<=placeValue(label)))rows.set(t.key,{...old,conflict:true})};
   const matches=[...games.values()];for(const g of matches){derive(g.a,'出場');derive(g.b,'出場')}
   // A final decides only champion and runner-up, not arbitrary positions among eliminated teams.
   for(const g of matches.filter(g=>!g.conflict).sort((a,b)=>(a.stageOrder??101)-(b.stageOrder??101))){if(g.stage==='決勝'){derive(g.winner,'優勝');derive(g.loser,'準優勝')}else if(g.stage==='3位決定戦'){derive(g.winner,'3位');derive(g.loser,'4位')}else if(g.stage==='5位決定戦'||g.stage==='5～6位決定戦'){derive(g.winner,'5位');derive(g.loser,'6位')}else if(g.stage==='7位決定戦'||g.stage==='7～8位決定戦'){derive(g.winner,'7位');derive(g.loser,'8位')}else if(g.stage==='準決勝')derive(g.loser,'ベスト4');else if(g.stage==='準々決勝')derive(g.loser,'ベスト8')}
   // For a fully verified, single-elimination draw only, determine the numeric
   // elimination tier from the actual bracket counts and winner links.
   const elimination=bracketLayout(matches),main=elimination.columns.filter(c=>c.order!==null);
   const complete=main.length>1&&main.at(-1).name==='決勝'&&main.at(-1).games.length===1&&main.every((c,i)=>c.games.every(g=>!g.conflict)&&(!i||main[i-1].games.length===2*c.games.length&&c.games.every(g=>{const feeders=elimination.links.filter(l=>l.to===g.id);return feeders.length===2&&new Set(feeders.map(l=>main[i-1].games.find(x=>x.id===l.from)?.winner?.key)).size===2})));
   if(complete)for(const col of main.slice(0,-1))for(const g of col.games)derive(g.loser,'ベスト'+(col.games.length*2));
   const results=[...rows.values()].sort((a,b)=>placeValue(a.label)-placeValue(b.label)||rankOrder.indexOf(a.rank)-rankOrder.indexOf(b.rank)||a.name.localeCompare(b.name,'ja'));
   return {...e,sources:[...e.sources],results,matches,confirmedMatches:matches.filter(m=>!m.conflict).length};
 }).sort((a,b)=>b.year.localeCompare(a.year)||a.prefecture.localeCompare(b.prefecture,'ja')||a.name.localeCompare(b.name,'ja'));
}
export function bracketLayout(matches=[]){
 const stages=new Map();for(const m of matches){const list=stages.get(m.stage)||[];list.push(m);stages.set(m.stage,list)}
 const columns=[...stages].map(([name,games])=>({name,order:roundOrder(name),games})).sort((a,b)=>(a.order??1000)-(b.order??1000)||a.name.localeCompare(b.name,'ja'));
 const main=columns.filter(c=>c.order!==null),links=[];
 for(let i=0;i<main.length-1;i++){const from=main[i],to=main[i+1];for(const game of from.games){if(game.conflict||!game.winner)continue;const found=to.games.filter(next=>!next.conflict&&[next.a.key,next.b.key].includes(game.winner.key));if(found.length===1)links.push({from:game.id,to:found[0].id})}}
 // Order by confirmed downstream match, align connected matches progressively.
 for(let i=main.length-2;i>=0;i--){const next=main[i+1];main[i].games.sort((a,b)=>{const pos=x=>{const link=links.find(l=>l.from===x.id);const n=next.games.findIndex(g=>g.id===link?.to);return n<0?999:n};return pos(a)-pos(b)})}
 return {columns,links};
}

// Add only independently confirmed matches to existing tournament masters. A match
// with a different score or date is held for review and never overwritten.
export function planBracketSupplement({tournaments=[],teams=[],games=[],supplement=[]}={}){
 const missing=[],existing=[],held=[];
 for(const raw of supplement){
   const master=tournaments.find(t=>t.id===raw.tournamentId);
   if(!master){held.push({id:raw.id,reason:'大会マスター未確認'});continue}
   const event={id:master.id,gender:genderOf(master),prefecture:prefOf(master)||raw.prefecture};
   const resolve=teamResolver(teams,event),target=resolveGame(raw,resolve);
   const pair=g=>[g.a.key,g.b.key].sort().join('|');
   const candidates=games.filter(g=>g.tournamentId===master.id).map(g=>resolveGame(g,resolve)).filter(g=>pair(g)===pair(target)&&(!g.round||g.stage===target.stage));
   if(candidates.length){
     const exact=candidates.every(g=>!g.conflict&&g.winner?.key===target.winner.key&&Math.max(g.sa,g.sb)===target.sa&&Math.min(g.sa,g.sb)===target.sb&&(!g.date||g.date===target.date));
     (exact?existing:held).push({id:raw.id,reason:exact?'登録済み':'既存試合と不一致'});continue
   }
   if(games.some(g=>g.id===raw.id)||target.conflict){held.push({id:raw.id,reason:'重複ID・不確定'});continue}
   missing.push({...raw,tournamentName:master.name||raw.tournamentName,seasonId:'season_2026_27',category:master.category||'U15男子',scoreA:raw.teamAScore,scoreB:raw.teamBScore,scoreConfirmed:true,teamAId:target.a.id,teamBId:target.b.id,winnerTeamId:target.winner.id,loserTeamId:target.loser.id});
 }
 return {missing,existing,held};
}
