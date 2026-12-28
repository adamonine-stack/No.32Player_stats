import test from 'node:test';
import assert from 'node:assert/strict';
import { planOfficialHandoff } from '../js/calculations/official-handoff-plan.js';
import { executeHandoffTransaction, verifyHandoffReceipt } from '../js/calculations/official-handoff-transaction.js';
import { readFileSync } from 'node:fs';
const key=(collection,id)=>collection+'/'+id;
const setup=(initial={})=>{
 const docs=new Map(Object.entries(initial));let writes=0;
 const tx={get:async ref=>({id:ref.split('/').at(-1),exists:()=>docs.has(ref),data:()=>docs.get(ref)}),set:(ref,v,opts)=>{writes++;docs.set(ref,{...(opts?.merge?docs.get(ref):{}),...v})}};
 const run=(plan,authenticated=()=>true)=>executeHandoffTransaction({tx,plan,receiptRef:'settings/receipt',makeRef:key,authenticated,serverTimestamp:()=>1});
 const dataset=()=>({teams:[...docs].filter(([k])=>k.startsWith('opponentTeams/')).map(([k,v])=>({...v,id:k.split('/').at(-1)})),tournaments:[...docs].filter(([k])=>k.startsWith('tournaments/')).map(([k,v])=>({...v,id:k.split('/').at(-1)})),games:[...docs].filter(([k])=>k.startsWith('tournamentGames/')).map(([k,v])=>({...v,id:k.split('/').at(-1)}))});
 return {docs,run,dataset,writes:()=>writes};
};
test('auto import writes and verifies once and does not write twice',async()=>{
 const plan=planOfficialHandoff(),db=setup(),receipt=await db.run(plan);
 assert.equal(receipt.status,'committed');assert.equal(receipt.counts.source,116);assert.equal(receipt.counts.createdGames,108);
 assert.equal(db.writes(),plan.writes.length+1);assert.equal(verifyHandoffReceipt(receipt,db.dataset()).ok,true);
 await db.run(plan);assert.equal(db.writes(),plan.writes.length+1);
 const dataset=db.dataset();dataset.games[0].teamAScore=999;assert.equal(verifyHandoffReceipt(receipt,dataset).ok,false);
});
test('unauthenticated sessions cannot write; changed snapshots stop before any write',async()=>{
 const plan=planOfficialHandoff(),db=setup();
 await assert.rejects(()=>db.run(plan,()=>false));assert.equal(db.writes(),0);
 const w=plan.writes[0];db.docs.set(key(w.collection,w.id),{unrelated:true});await assert.rejects(()=>db.run(plan));assert.equal(db.writes(),0);
});
test('startup uses the authenticated migration chain, no manual credential flow',()=>{
 const app=readFileSync(new URL('../js/app.js',import.meta.url),'utf8');
 assert.match(app,/if\(u\)ensureAuditConsistencyMigration/);
 assert.match(app,/\.then\(\(\)=>ensure20261228OfficialHandoff\(\)\)/);
 assert.match(app,/if\(!state\.user\)return/);
 assert.match(app,/official-handoff-auto\.js\?v=20261228-auto-v1/);
});
