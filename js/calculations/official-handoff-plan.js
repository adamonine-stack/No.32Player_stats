import { HANDOFF_MATCHES } from '../data/2026-12-28-official-handoff.js';
import { normalizeTeamNameForMatching as norm, normalizeTeamBaseNameForMatching as base } from './team-name-matching.js';
import { findExistingHistoricalPlacement, teamNameSimilarity } from './historical-import-calculations.js';
import { calculateSeasonalTeamRank, calculateTeamPower, placementLabelToRank } from './opponent-team-calculations.js';

const season='2026-27', seasonId='season_2026_27';
const pref=s=>['京都','京都府'].includes(s)?'京都府':s==='北海道'?'北海道':/都$|府$|県$/u.test(s)?s:s==='東京'?'東京都':s==='大阪'?'大阪府':s+'県';
const names=t=>[t.teamName,t.normalizedTeamName,...(t.aliases||[])].filter(Boolean);
const key=(name,p)=>pref(p)+'|'+norm(name);
const safe=s=>encodeURIComponent(s);
const labelKey=s=>norm(s).replace(/(?:男子|女子|（|）|\(|\)|公式掲載名)/gu,'').replace(/令和8年度|2026年度/gu,'');
const clubAlias={
 't-smilebasketballteamu15':['T-SMILE','T-SMILE BASKETBALL TEAM'],
 'bravebirds':['BRAVE BIRDS U15'],
 'sakurapress男子':['SAKURA PRESS'],
};
function candidateKeys(name){const n=norm(name);return [n,...(clubAlias[n]||[]).map(norm)]}
function schoolKey(s){return norm(s).replace(/(?:中学校|中学|中)$/u,'')}
function teamCandidates(name,p,teams,club){
 const scoped=teams.filter(t=>pref(t.prefecture||t.region)===pref(p)&&t.gender!=='女子'&&!/女子/u.test(t.category||'')&&!/u1[34]/iu.test(t.ageGroup||'')&&!/u1[34]/iu.test(t.teamName||''));
 const exact=scoped.filter(t=>names(t).some(n=>candidateKeys(name).includes(norm(n))));
 if(exact.length)return exact;
 const secondary=scoped.filter(t=>names(t).some(n=>club?candidateKeys(name).some(k=>base(k,'U15')===base(n,'U15')):schoolKey(n)===schoolKey(name)));
 if(secondary.length)return secondary;
 return [];
}
function near(name,p,teams){return teams.filter(t=>pref(t.prefecture||t.region)===pref(p)&&t.gender!=='女子'&&!/女子/u.test(t.category||'')&&names(t).some(n=>teamNameSimilarity(name,n)>=.82))}
function eventInfo(rows){
 const r=rows[0],national=r.scope==='全国大会',district=r.scope==='地区・予選',eligible=r.gender==='男子'&&r.powerPolicy.startsWith('対象（'),dates=rows.map(x=>x.date).filter(Boolean).sort();
 const name=r.tournamentName+'（'+r.gender+'）';
 return {id:r.tournamentId,name,shortName:name,year:r.year,season,seasonId,generation:season,gender:r.gender,category:'U15',prefecture:national?'全国':pref(r.venuePrefecture),venuePrefecture:pref(r.venuePrefecture),tournamentLevel:national?'national':district?'district':'prefecture',type:national?'全国大会 CBG':eligible?'県大会 CBG予選':district?'地区・予選 新人大会':'県大会 新人大会',teamPowerEligible:eligible,isOfficialGame:true,officialMatchClassification:'official',resultConfirmed:true,resultScope:'引継ぎ資料で確認済みの試合のみ（'+rows.length+'試合）',resultStatus:district?'partial':'completed',startDate:district?null:dates[0]||null,endDate:district?null:dates.at(-1)||null,sourceType:'officialResultHandoff',sourceUrls:[...new Set(rows.map(x=>x.sourceUrl))],handoffVersion:'20261228-v1'};
}
function tournamentMatches(t,info,rows){
 if(t.id===info.id)return true;
 if(!(String(t.season||'')===season||Number(t.year)===2026))return false;
 if(t.gender&&t.gender!==info.gender)return false;
 if(!t.gender&&info.gender==='女子')return false;
 const raw=t.name||t.tournamentName||'';
 if(info.gender==='男子'&&/女子/u.test(raw))return false;
 if(info.gender==='女子'&&!/女子/u.test(raw)&&t.gender!=='女子')return false;
 if(labelKey(raw)===labelKey(info.name)||labelKey(t.shortName)===labelKey(info.name))return true;
 if(info.teamPowerEligible){
   const identity=raw+' '+(t.shortName||'')+' '+(t.type||'')+' '+t.id;
   if(!/CBG|クラブバスケットボールゲームス/iu.test(identity)||/JWC|ウィンターカップ/iu.test(identity))return false;
   if(info.tournamentLevel==='national')return t.prefecture==='全国'||t.tournamentLevel==='national'||/全国|national/iu.test(identity);
   return pref(t.prefecture)===info.prefecture&&!(/全国|national/iu.test(identity));
 }
 return rows.some(r=>[t.sourceUrl,t.sourceResults,t.source,...(t.sourceUrls||[])].some(s=>typeof s==='string'&&s===r.sourceUrl));
}
function rankLabel(rows,teamKey,info){
 const involved=rows.filter(r=>key(r.winner,r.winnerPrefecture)===teamKey||key(r.loser,r.loserPrefecture)===teamKey);
 const won=r=>key(r.winner,r.winnerPrefecture)===teamKey;
 const f=involved.find(r=>r.round==='決勝');if(f)return {label:won(f)?'優勝':'準優勝',confirmed:true};
 const third=involved.find(r=>r.round==='3位決定戦');if(third)return {label:won(third)?'3位':'4位',confirmed:true};
 const seventh=involved.find(r=>r.round==='7位決定戦');if(seventh)return {label:won(seventh)?'7位':'8位',confirmed:true};
 const consolation=involved.find(r=>r.round==='5–8位決定戦');if(consolation)return {label:'ベスト8',confirmed:true};
 const lost=involved.filter(r=>!won(r)).at(-1);
 if(!lost)return {label:'出場',confirmed:false};
 if(lost.round==='準決勝')return {label:'ベスト4',confirmed:true};
 if(lost.round==='準々決勝')return {label:'ベスト8',confirmed:true};
 if(info.id==='2026-wakayama-cbg-qualifier-men'&&lost.round==='1回戦')return {label:'ベスト16',confirmed:true};
 if(info.id==='2026-hyogo-jhs-rookies-men'&&lost.round==='1回戦')return {label:'ベスト32',confirmed:true};
 if(info.id==='2026-hyogo-jhs-rookies-men'&&lost.round==='2回戦')return {label:'ベスト16',confirmed:true};
 if(info.tournamentLevel==='national'&&lost.round==='1回戦')return {label:'ベスト64',confirmed:true};
 if(info.tournamentLevel==='national'&&lost.round==='2回戦')return {label:'ベスト32',confirmed:true};
 if(info.tournamentLevel==='national'&&lost.round==='3回戦')return {label:'ベスト16',confirmed:true};
 if(info.tournamentLevel==='national'&&lost.round==='4回戦')return {label:'ベスト8',confirmed:true};
 return {label:lost.round+'敗退',confirmed:false};
}
function calcPatch(placements){
 const rank=calculateSeasonalTeamRank(placements,{currentSeason:season}),power=calculateTeamPower(placements,{season});
 return {tournamentPlacements:placements,seasonRanks:rank.seasonRanks,overallRank:rank.overallRank,overallRankScore:rank.overallScore,overallRankStatus:rank.overallRankStatus,calculatedRank:rank.rank,calculatedRankScore:rank.score,rankCalculationMethod:'highest-prefecture-placement',teamPower:power.power,teamPowerBase:power.basePower,prefectureStrengthBonus:0,prefectureStrengthIndex:null,blockTournamentBonus:power.blockBonus,nationalTournamentBonus:power.nationalBonus,upperTournamentPower:power.upperTournamentPower,historicalAchievementBonus:power.historicalAchievementBonus,historicalAchievementRawBonus:power.historicalAchievementRawBonus,historicalAchievementDetails:power.historicalAchievementDetails,teamPowerSeason:season,teamPowerCalculationMethod:power.calculationMethod};
}
const sideNames=(r,field,teams)=>[r[field],...names(teams.find(t=>t.id===r[field+'Id'])||{})].filter(Boolean);
function gameMatch(r,g,tId,w,l,teams){
 if(g.tournamentId!==tId)return false;
 if(r.matchCode&&[g.matchCode,g.matchNumber,g.gameNumber].some(v=>String(v||'')===r.matchCode))return true;
 const a=sideNames(g,'teamA',teams),b=sideNames(g,'teamB',teams),wn=[r.winner,...names(w||{})],ln=[r.loser,...names(l||{})];
 const overlaps=(x,y)=>x.some(a=>y.some(b=>norm(a)===norm(b)||base(a,'U15')===base(b,'U15')||schoolKey(a)===schoolKey(b)));
 const wId=w?.id,lId=l?.id;
 const directed=(wId&&lId&&g.teamAId===wId&&g.teamBId===lId)||(overlaps(a,wn)&&overlaps(b,ln));
 const reverse=(wId&&lId&&g.teamAId===lId&&g.teamBId===wId)||(overlaps(a,ln)&&overlaps(b,wn));
 const winner=sideNames(g,'winner',teams),loser=sideNames(g,'loser',teams);
 const pair=directed||reverse||(overlaps(winner,wn)&&overlaps(loser,ln));
 const equivalentRound=(x,y)=>x===y||([x,y].includes('準々決勝')&&[x,y].includes('4回戦'));
 return Boolean(pair&&(!g.round||equivalentRound(g.round,r.round))&&(!g.date||!r.date||g.date===r.date));
}
function scoreMatch(r,g,w,l,teams){
 const winner=sideNames(g,'winner',teams),a=sideNames(g,'teamA',teams);
 const direct=(w?.id&&g.teamAId===w.id)||a.some(x=>[r.winner,...names(w||{})].some(y=>norm(x)===norm(y)||base(x,'U15')===base(y,'U15')||schoolKey(x)===schoolKey(y)));
 const ws=g.winnerScore??(direct?(g.teamAScore??g.scoreA):(g.teamBScore??g.scoreB)),ls=g.loserScore??(direct?(g.teamBScore??g.scoreB):(g.teamAScore??g.scoreA));
 return Number(ws)===r.winnerScore&&Number(ls)===r.loserScore;
}
export function planOfficialHandoff({teams=[],tournaments=[],games=[],rows=HANDOFF_MATCHES}={}){
 const writes=new Map(),issues=[],counts={source:rows.length,held:0,createdGames:0,alreadyGames:0,conflictGames:0,newTournaments:0,newTeams:0,updatedTeams:0,placements:0,eligiblePlacements:0,womenGames:0};
 const working=teams.map(x=>({...x}));const grouped=new Map();
 const put=(collection,id,patch,old=null)=>{const k=collection+'/'+id,prior=writes.get(k);writes.set(k,{collection,id,patch:{...(prior?.patch||{}),...patch},before:prior?prior.before:old})};
 for(const r of rows){if(r.review.includes('保留')){counts.held++;continue}if(!(r.winnerScore>r.loserScore&&Number.isInteger(r.winnerScore)&&Number.isInteger(r.loserScore)))throw Error('不正得点 '+r.row);const list=grouped.get(r.tournamentId)||[];list.push(r);grouped.set(r.tournamentId,list)}
 for(const eventRows of grouped.values()){
   const event=eventInfo(eventRows),potential=tournaments.filter(t=>tournamentMatches(t,event,eventRows));
   if(potential.length>1){counts.conflictGames+=eventRows.length;issues.push('大会重複候補: '+event.name+' / '+potential.map(t=>t.name).join('、'));continue}
   const oldTournament=potential[0],tId=oldTournament?.id||event.id;
   if(!oldTournament){put('tournaments',tId,{...event,id:tId});counts.newTournaments++}
   const identities=new Map(),eventTeams=new Map(),claimed=new Map(),isClub=event.teamPowerEligible||event.tournamentLevel==='national';
   for(const r of eventRows)for(const [name,p] of [[r.winner,r.winnerPrefecture],[r.loser,r.loserPrefecture]])eventTeams.set(key(name,p),{name,p});
   if(event.gender==='男子'){
     for(const [k,{name,p}] of eventTeams){
       const candidates=teamCandidates(name,p,working,isClub); let team=candidates.length===1?candidates[0]:null;
       if(!team&&candidates.length){issues.push('チーム重複候補: '+name+' / '+p)}
       if(!team&&!candidates.length){
         const similar=near(name,p,working);
         if(similar.length)issues.push('チーム確認: '+name+' / '+p+' ('+similar.map(t=>t.teamName).join('、')+')');
         else if(isClub){const id='2026-handoff-'+safe(k);team={id,teamName:name,normalizedTeamName:norm(name),prefecture:pref(p),region:pref(p),category:'U15男子',gender:'男子',ageGroup:'U15',teamType:'クラブチーム',aliases:[],tournamentPlacements:[]};}
         else issues.push('対戦チーム未照合: '+name+' / '+p);
       }
       if(team&&claimed.has(team.id)&&claimed.get(team.id)!==k){issues.push('同一チームIDの競合: '+name);identities.set(claimed.get(team.id),null);team=null;}
       if(team)claimed.set(team.id,k);identities.set(k,team);
     }
   }
   const conflicting=new Set();
   for(const r of eventRows){
     const wk=key(r.winner,r.winnerPrefecture),lk=key(r.loser,r.loserPrefecture),w=identities.get(wk),l=identities.get(lk);
     const existing=games.filter(g=>gameMatch(r,g,tId,w,l,working));
     if(existing.length){
       if(existing.length===1&&scoreMatch(r,existing[0],w,l,working)){counts.alreadyGames++;continue}
       counts.conflictGames++;conflicting.add(wk);conflicting.add(lk);issues.push('試合要照合: '+r.row+' '+r.winner+' - '+r.loser);continue;
     }
     const id=tId+'-handoff-'+safe(r.round+'|'+wk+'|'+lk+'|'+(r.matchCode||''));
     const payload={id,tournamentId:tId,tournamentName:oldTournament?.name||event.name,season,seasonId,year:2026,category:'U15',gender:r.gender,prefecture:event.prefecture,tournamentLevel:event.tournamentLevel,teamPowerEligible:event.teamPowerEligible,officialMatchClassification:'official',isOfficialGame:true,resultConfirmed:true,round:r.round,matchNumber:r.matchCode||String(r.row+1),matchCode:r.matchCode,date:r.date,teamA:r.winner,teamB:r.loser,teamAScore:r.winnerScore,teamBScore:r.loserScore,scoreA:r.winnerScore,scoreB:r.loserScore,scoreConfirmed:true,winner:r.winner,loser:r.loser,winnerScore:r.winnerScore,loserScore:r.loserScore,teamAId:w?.id||null,teamBId:l?.id||null,winnerTeamId:w?.id||null,loserTeamId:l?.id||null,winnerPrefecture:pref(r.winnerPrefecture),loserPrefecture:pref(r.loserPrefecture),sourceUrl:r.sourceUrl,sourcePublishedDate:r.publishedDate,sourcePage:r.publishedPage,notes:r.notes,handoffRow:r.row,handoffVersion:'20261228-v1'};
     if(games.some(g=>g.id===id)){counts.conflictGames++;conflicting.add(wk);conflicting.add(lk);issues.push('試合ID競合: '+r.row);continue}
     put('tournamentGames',id,payload);counts.createdGames++;if(r.gender==='女子')counts.womenGames++;
   }
   if(event.gender==='女子')continue;
   for(const [k,team] of identities){
     if(!team)continue;
     const placement=rankLabel(eventRows,k,event),current=working.find(t=>t.id===team.id),old=teams.find(t=>t.id===team.id);
     const record=current||team,placements=record.tournamentPlacements||[],existing=findExistingHistoricalPlacement(placements,{...event,id:tId,name:oldTournament?.name||event.name});
     if(conflicting.has(k)){if(!current){put('opponentTeams',team.id,team);working.push(team);counts.newTeams++}continue}
     if(existing){if(existing.resultConfirmed!==false&&existing.placementConfirmed!==false&&existing.placementLabel!==placement.label){issues.push('既存大会成績を維持: '+team.teamName+' / '+event.name);continue}
       if(existing.resultConfirmed!==false&&existing.placementConfirmed!==false)continue;
       if(!placement.confirmed)continue;
     }
     const rank=placement.confirmed?placementLabelToRank(placement.label):null;
     const item={id:existing?.id||team.id+'-'+tId,tournamentId:tId,tournamentName:oldTournament?.name||event.name,year:2026,season,seasonId,generation:season,gender:'男子',category:'U15',prefecture:event.prefecture,tournamentLevel:event.tournamentLevel,tournamentType:event.type,placement:placement.label,placementLabel:placement.label,placementRank:rank,rankValue:rank,seasonRank:rank,teamPowerEligible:event.teamPowerEligible&&placement.confirmed,placementConfirmed:placement.confirmed,resultConfirmed:placement.confirmed,isOfficialGame:true,officialMatchClassification:'official',sourceType:'officialResultHandoff',sourceUrl:eventRows[0].sourceUrl,sortOrder:existing?.sortOrder??placements.length};
     const next=existing?placements.map(p=>p===existing?{...p,...item}:p):[...placements,item];
     const patch=calcPatch(next);
     if(!current){Object.assign(patch,team,{...calcPatch(next)});counts.newTeams++}
     else if(!writes.has('opponentTeams/'+team.id))counts.updatedTeams++;
     put('opponentTeams',team.id,patch,old||null);
     const updated={...record,...patch};const idx=working.findIndex(t=>t.id===team.id);if(idx<0)working.push(updated);else working[idx]=updated;
     counts.placements++;if(item.teamPowerEligible)counts.eligiblePlacements++;
   }
 }
 return {counts,issues,writes:[...writes.values()]};
}
