import { auth, db, onAuthStateChanged, collection, doc, getDocsFromServer, serverTimestamp } from './firebase.js';
import { runTransaction } from 'https://www.gstatic.com/firebasejs/12.15.0/firebase-firestore.js';
import { planOfficialHandoff } from '../calculations/official-handoff-plan.js?v=20261228-v1';
const $=id=>document.getElementById(id);
let active=null,busy=false,previewed=null;
const labels={source:'CSV抽出試合数',held:'大会名不一致のため保留',createdGames:'新規試合',alreadyGames:'既存と一致した試合',conflictGames:'試合・大会の照合保留',newTournaments:'新規大会',newTeams:'新規対戦チーム',updatedTeams:'既存対戦チーム更新',placements:'大会成績登録・更新',eligiblePlacements:'うちPower評価対象',womenGames:'うち女子の新規試合（別大会）'};
function show(p){const table=$('summary');table.querySelector('tbody').replaceChildren();for(const [k,v] of Object.entries(p.counts)){const tr=document.createElement('tr'),th=document.createElement('th'),td=document.createElement('td');th.textContent=labels[k]||k;td.textContent=v+' 件';tr.append(th,td);table.querySelector('tbody').append(tr)}table.hidden=false;$('review').hidden=!p.issues.length;$('issues').textContent=p.issues.join('\n');}
function enabled(){ $('preview').disabled=!active||busy;$('apply').disabled=!active||busy||!previewed?.writes.length; }
async function load(){const result=await Promise.all(['opponentTeams','tournaments','tournamentGames'].map(c=>getDocsFromServer(collection(db,c))));const [teams,tournaments,games]=result.map(s=>s.docs.map(d=>({...d.data(),id:d.id})));return planOfficialHandoff({teams,tournaments,games});}
const stable=value=>JSON.stringify(value,(_k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
function fingerprint(p){return stable({counts:p.counts,issues:p.issues,writes:p.writes});}
function fail(error){console.error('R32 handoff import failed',error);$('status').textContent='登録を停止しました。'+(error?.message||String(error));previewed=null;}
async function preview(){if(!active||busy)return;busy=true;previewed=null;enabled();$('status').textContent='Firestoreの最新大会・対戦チーム・試合を照合しています…';try{previewed=await load();show(previewed);$('status').textContent=previewed.writes.length?'登録対象を照合しました。要照合の項目は上書きしません。':'新規登録対象はありません。保留項目を確認してください。'}catch(e){fail(e)}finally{busy=false;enabled()}}
$('preview').onclick=preview;
$('apply').onclick=async()=>{
 if(!active||busy||!previewed)return;
 busy=true;enabled();const prior=previewed;
 try{
  $('status').textContent='登録直前に既存データを再確認しています…';
  const fresh=await load();
  if(fingerprint(fresh)!==fingerprint(prior)){previewed=fresh;show(fresh);$('status').textContent='登録対象が変わりました。最新の照合結果を再確認してください。';return}
  const expected=active.uid;
  if(fresh.writes.length>450)throw Error('一括登録上限を超えています');
  await runTransaction(db,async tx=>{
    if(auth.currentUser?.uid!==expected)throw Error('ログイン状態が変更されました');
    const refs=fresh.writes.map(w=>doc(db,w.collection,w.id)),snapshots=await Promise.all(refs.map(ref=>tx.get(ref)));
    for(let i=0;i<refs.length;i++){
      const w=fresh.writes[i],s=snapshots[i],current=s.exists()?{...s.data(),id:s.id}:null;
      if(stable(current)!==stable(w.before))throw Error('別の操作で既存データが変わりました。登録前照合からやり直してください: '+w.collection);
    }
    for(let i=0;i<refs.length;i++){
      const w=fresh.writes[i];tx.set(refs[i],{...w.patch,updatedAt:serverTimestamp(),...(w.before?{}:{createdAt:serverTimestamp()}),...(w.collection==='opponentTeams'?{rankCalculatedAt:serverTimestamp()}:{})},{merge:true});
    }
  });
  $('status').textContent='Firestoreに登録しました。サーバーから再取得し照合しています…';
  const verified=await load();
  show(fresh);
  previewed=null;
  $('status').textContent='登録完了：新規試合 '+fresh.counts.createdGames+'件、既存一致 '+fresh.counts.alreadyGames+'件。登録後照合：一致 '+verified.counts.alreadyGames+'件、新規試合残 '+verified.counts.createdGames+'件、試合保留 '+verified.counts.conflictGames+'件。チーム成績更新 '+fresh.counts.placements+'件。';
  if(verified.counts.createdGames||verified.counts.conflictGames) $('status').textContent+=' 残りの照合内容を確認してください。';
 }catch(e){fail(e)}finally{busy=false;enabled()}
};
onAuthStateChanged(auth,user=>{active=user;previewed=null;$('auth').textContent=user?'管理者ログイン済み':'R32本体で管理者ログイン後、このページに戻って再読み込みしてください。';enabled();if(user&&!busy)void preview()});
