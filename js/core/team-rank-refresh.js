import { collection, doc, getDocFromServer, getDocsFromServer, runTransaction, serverTimestamp } from 'https://www.gstatic.com/firebasejs/12.15.0/firebase-firestore.js';
import { TEAM_RANK_REFRESH_ID, TEAM_RANK_REFRESH_SEASON, evaluateTeamRankRefresh, recalculateTeamBatch } from '../calculations/team-rank-refresh.js?v=20261228-current-rank-v3';
import { readOfficialHandoffReceipt } from './official-handoff-auto.js?v=20261228-auto-v1';

const receiptRef=db=>doc(db,'settings',TEAM_RANK_REFRESH_ID);
const asRows=s=>s.docs.map(d=>({...d.data(),id:d.id}));
export async function readTeamRankRefreshReceipt(db){const snapshot=await getDocFromServer(receiptRef(db));return snapshot.exists()?snapshot.data():null;}
export async function inspectTeamRankRefresh(db){
 // Only team aggregate data is used for rank recalculation.
 const snapshot=await getDocsFromServer(collection(db,'opponentTeams'));
 return evaluateTeamRankRefresh(asRows(snapshot),TEAM_RANK_REFRESH_SEASON);
}
let inFlight=null;
export function ensureTeamRankRefresh({db,auth,syncGameRanks}){
 if(!auth.currentUser)return Promise.resolve({skipped:true,reason:'not-authenticated'});
 if(inFlight)return inFlight;
 const uid=auth.currentUser.uid,authenticated=()=>auth.currentUser?.uid===uid;
 const operation=(async()=>{
  const prior=await readTeamRankRefreshReceipt(db);
  if(prior?.status==='verified')return {...prior,skipped:true};
  const handoff=await readOfficialHandoffReceipt(db);
  if(handoff?.status!=='verified')return {skipped:true,reason:'official-handoff-not-verified'};
  if(!authenticated())return {skipped:true,reason:'session-changed'};
  let changed=0,verification=null,verifiedRows=[];
  // Recalculate inside each transaction against the latest server snapshot; don't overwrite
  // concurrently edited tournament records. A second pass handles changes during the first.
  for(let attempt=0;attempt<2;attempt++){
    const source=await getDocsFromServer(collection(db,'opponentTeams'));
    for(let offset=0;offset<source.docs.length;offset+=75){
      const refs=source.docs.slice(offset,offset+75).map(d=>d.ref);
      const result=await runTransaction(db,tx=>recalculateTeamBatch({tx,refs,authenticated,serverTimestamp}));
      changed+=result.changed;
    }
    const refreshed=await getDocsFromServer(collection(db,'opponentTeams'));
    verifiedRows=asRows(refreshed);verification=evaluateTeamRankRefresh(verifiedRows);
    if(verification.changed===0)break;
  }
  if(!verification||verification.changed!==0)throw Error('チームランク・Powerのサーバー照合に不一致があります');
  if(!authenticated())throw Error('ログイン状態が変更されました');
  const gameResult=syncGameRanks?await syncGameRanks(verifiedRows):{updated:0};
  if(!authenticated())throw Error('ログイン状態が変更されました');
  const result={status:'verified',season:TEAM_RANK_REFRESH_SEASON,processed:verification.teams,changed,powerRanked:verification.powerRanked,letterRanked:verification.letterRanked,referenceOnly:verification.referenceOnly,remainingMismatches:verification.changed,gameRanksUpdated:gameResult.updated||0,officialHandoffGames:handoff.counts.createdGames+handoff.counts.alreadyGames};
  return runTransaction(db,async tx=>{
    const ref=receiptRef(db),snapshot=await tx.get(ref);
    if(snapshot.exists()&&snapshot.data().status==='verified')return {...snapshot.data(),skipped:true};
    if(!authenticated())throw Error('ログイン状態が変更されました');
    tx.set(ref,{...result,verifiedAt:serverTimestamp()});return result;
  });
 })();
 inFlight=operation.finally(()=>{inFlight=null});return inFlight;
}
