import { collection, doc, getDocFromServer, getDocsFromServer, runTransaction, serverTimestamp } from 'https://www.gstatic.com/firebasejs/12.15.0/firebase-firestore.js';
import { JWC_BRACKET_SUPPLEMENT } from '../data/2026-jwc-bracket-supplement.js?v=20261228-tournament-browser-v3';
import { planBracketSupplement } from '../calculations/tournament-browser.js?v=20261228-tournament-browser-v3';
export const BRACKET_SUPPLEMENT_RECEIPT='officialJwcBracketSupplement20261228v3';
const asRows=s=>s.docs.map(d=>({...d.data(),id:d.id}));
let running=null;
export function ensureJwcBracketSupplement({db,auth}){
 if(!auth.currentUser)return Promise.resolve({skipped:true});
 if(running)return running;
 const uid=auth.currentUser.uid,authenticated=()=>auth.currentUser?.uid===uid;
 const receipt=doc(db,'settings',BRACKET_SUPPLEMENT_RECEIPT);
 const execute=async()=>{
   const prior=await getDocFromServer(receipt);if(prior.exists()&&prior.data().status==='verified')return {...prior.data(),skipped:true};
   const read=async()=>{const [tournaments,teams,games]=await Promise.all(['tournaments','opponentTeams','tournamentGames'].map(c=>getDocsFromServer(collection(db,c))));return {tournaments:asRows(tournaments),teams:asRows(teams),games:asRows(games),supplement:JWC_BRACKET_SUPPLEMENT}};
   const plan=planBracketSupplement(await read());let created=0;
   for(const item of plan.missing){
     if(!authenticated())throw Error('ログイン状態が変更されました');
     const ref=doc(db,'tournamentGames',item.id),master=doc(db,'tournaments',item.tournamentId);
     created+=await runTransaction(db,async tx=>{
       const [current,tournament]=await Promise.all([tx.get(ref),tx.get(master)]);if(!authenticated())throw Error('ログイン状態が変更されました');
       if(current.exists()||!tournament.exists())return 0;
       tx.set(ref,{...item,createdAt:serverTimestamp(),updatedAt:serverTimestamp()});return 1;
     });
   }
   const after=planBracketSupplement(await read());
   if(after.missing.length)throw Error('決勝・トーナメント補完のサーバー照合未完了');
   const result={status:'verified',source:JWC_BRACKET_SUPPLEMENT.length,created,confirmed:after.existing.length,held:after.held.length,issues:after.held};
   return runTransaction(db,async tx=>{const p=await tx.get(receipt);if(p.exists()&&p.data().status==='verified')return {...p.data(),skipped:true};if(!authenticated())throw Error('ログイン状態が変更されました');tx.set(receipt,{...result,verifiedAt:serverTimestamp()});return result});
 };
 running=execute().finally(()=>{running=null});return running;
}
