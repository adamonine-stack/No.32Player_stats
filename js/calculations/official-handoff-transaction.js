export const HANDOFF_RECEIPT_ID='official-handoff-20261228-v1';
const VERSION='20261228-v1';
const canonical=value=>JSON.stringify(value,(_k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
const data=snap=>snap.exists()?{...snap.data(),id:snap.id}:null;
function receiptEntries(plan){
 return plan.writes.map(w=>{
   const expected=w.collection==='tournamentGames'?{tournamentId:w.patch.tournamentId,gender:w.patch.gender,winner:w.patch.winner,loser:w.patch.loser,teamAScore:w.patch.teamAScore,teamBScore:w.patch.teamBScore,isOfficialGame:true}:w.collection==='opponentTeams'?Object.fromEntries(['teamPower','calculatedRank','teamPowerSeason'].filter(k=>Object.hasOwn(w.patch,k)).map(k=>[k,w.patch[k]])):{name:w.patch.name,gender:w.patch.gender,isOfficialGame:true};
   return {collection:w.collection,id:w.id,expected};
 });
}
export async function executeHandoffTransaction({tx,plan,receiptRef,makeRef,authenticated,serverTimestamp}){
 if(!authenticated())throw Error('ログイン状態が変更されました');
 const prior=await tx.get(receiptRef);
 if(prior.exists()&&prior.data().version===VERSION&&['committed','verified'].includes(prior.data().status))return prior.data();
 if(prior.exists())throw Error('大会結果の登録記録が競合しています');
 if(plan.writes.length>450)throw Error('一括登録上限を超えています');
 const refs=plan.writes.map(w=>makeRef(w.collection,w.id));
 const snapshots=await Promise.all(refs.map(ref=>tx.get(ref)));
 for(let i=0;i<refs.length;i++){
   const w=plan.writes[i],current=data(snapshots[i]);
   if(canonical(current)!==canonical(w.before))throw Error('既存データが変更されたため次回の再同期で照合します: '+w.collection);
 }
 if(!authenticated())throw Error('ログイン状態が変更されました');
 for(let i=0;i<refs.length;i++){
   const w=plan.writes[i];
   tx.set(refs[i],{...w.patch,updatedAt:serverTimestamp(),...(w.before?{}:{createdAt:serverTimestamp()}),...(w.collection==='opponentTeams'?{rankCalculatedAt:serverTimestamp()}:{})},{merge:true});
 }
 const receipt={version:VERSION,status:'committed',counts:plan.counts,issueCount:plan.issues.length,entries:receiptEntries(plan)};
 tx.set(receiptRef,{...receipt,committedAt:serverTimestamp()});
 return receipt;
}
export function verifyHandoffReceipt(receipt,{teams=[],tournaments=[],games=[]}){
 const data={opponentTeams:teams,tournaments, tournamentGames:games};
 const index=Object.fromEntries(Object.entries(data).map(([k,rows])=>[k,new Map(rows.map(x=>[x.id,x]))]));
 const missing=(receipt.entries||[]).filter(e=>!index[e.collection]?.has(e.id));
 const mismatched=(receipt.entries||[]).filter(e=>{const actual=index[e.collection]?.get(e.id);return actual&&Object.entries(e.expected||{}).some(([key,value])=>canonical(actual[key])!==canonical(value))});
 const imported=games.filter(g=>g.handoffVersion===VERSION);
 // Verification only needs to check the documents actually written; matches already present
 // and protected conflicts are separately counted by the import plan.
 return {ok:missing.length===0&&mismatched.length===0,verifiedDocuments:(receipt.entries||[]).length-missing.length-mismatched.length,missingDocuments:missing.length,mismatchedDocuments:mismatched.length,importedGames:imported.length};
}
