// This one-time migration uses the application's existing authenticated session.
// It never changes Firestore permissions or requests credentials.
import { collection, doc, getDocFromServer, getDocsFromServer, runTransaction, serverTimestamp } from 'https://www.gstatic.com/firebasejs/12.15.0/firebase-firestore.js';
import { planOfficialHandoff } from '../calculations/official-handoff-plan.js?v=20261228-v1';
import { executeHandoffTransaction, HANDOFF_RECEIPT_ID, verifyHandoffReceipt } from '../calculations/official-handoff-transaction.js?v=20261228-auto-v1';

const receiptRef=db=>doc(db,'settings',HANDOFF_RECEIPT_ID);
const rows=snapshot=>snapshot.docs.map(d=>({...d.data(),id:d.id}));
async function readDataset(db){
 const [teams,tournaments,games]=await Promise.all(['opponentTeams','tournaments','tournamentGames'].map(x=>getDocsFromServer(collection(db,x))));
 return {teams:rows(teams),tournaments:rows(tournaments),games:rows(games)};
}
export async function readOfficialHandoffReceipt(db){
 const snap=await getDocFromServer(receiptRef(db));
 return snap.exists()?snap.data():null;
}
async function verify(db,receipt,authenticated){
 const dataset=await readDataset(db),verification=verifyHandoffReceipt(receipt,dataset);
 // Only publish "verified" when all data written by the transaction is visible from the server.
 if(!verification.ok)throw Error('大会結果の登録後照合に失敗しました');
 await runTransaction(db,async tx=>{
   if(!authenticated())throw Error('ログイン状態が変更されました');
   const ref=receiptRef(db),snap=await tx.get(ref);
   if(!snap.exists()||snap.data().version!==receipt.version)throw Error('大会結果の登録記録が変更されました');
   if(snap.data().status==='verified')return;
   tx.update(ref,{status:'verified',verifiedAt:serverTimestamp(),verification});
 });
 return {...receipt,status:'verified',verification};
}

let inFlight=null;
export function ensureOfficialHandoffImport({db,auth}){
 if(!auth.currentUser)return Promise.resolve({skipped:true,reason:'not-authenticated'});
 if(inFlight)return inFlight;
 const uid=auth.currentUser.uid;
 const authenticated=()=>auth.currentUser?.uid===uid;
 const operation=(async()=>{
   const prior=await readOfficialHandoffReceipt(db);
   if(prior?.status==='verified')return {...prior,skipped:true,reason:'already-verified'};
   if(!authenticated())return {skipped:true,reason:'session-changed'};
   if(prior?.status==='committed')return verify(db,prior,authenticated);
   const dataset=await readDataset(db);
   const plan=planOfficialHandoff(dataset);
   const result=await runTransaction(db,tx=>executeHandoffTransaction({
      tx,plan,receiptRef:receiptRef(db),makeRef:(c,id)=>doc(db,c,id),
      authenticated,serverTimestamp
   }));
   if(result.status==='verified')return {...result,skipped:true,reason:'already-verified'};
   if(!authenticated())return {...result,reason:'session-changed'};
   return verify(db,result,authenticated);
 })();
 inFlight=operation.finally(()=>{inFlight=null});
 return inFlight;
}
