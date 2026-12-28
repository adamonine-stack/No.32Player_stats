import { readTeamRankRefreshReceipt, inspectTeamRankRefresh } from './team-rank-refresh.js?v=20261228-current-rank-v3';
import { ensureOfficialHandoffImport, readOfficialHandoffReceipt } from './official-handoff-auto.js?v=20261228-auto-v1';
import { auth, db, onAuthStateChanged, collection, doc, getDocsFromServer, serverTimestamp } from './firebase.js';
import { planOfficialHandoff } from '../calculations/official-handoff-plan.js?v=20261228-v1';
const $=id=>document.getElementById(id);
async function showReceipt(){try{const receipt=await readOfficialHandoffReceipt(db);$('receipt').textContent=receipt?.status==='verified'?'自動取込登録済み（サーバー照合済み）：新規試合 '+receipt.counts.createdGames+'件、既存一致 '+receipt.counts.alreadyGames+'件、試合保留 '+(receipt.counts.held+receipt.counts.conflictGames)+'件。':receipt?.status==='committed'?'Firestoreへの書込み済み・サーバー照合待ち。':'自動取込：未反映（ログイン済み端末で通常どおりR32を開くと処理します）。';}catch(e){$('receipt').textContent='自動取込の状態を確認できません。';}}
async function showRankRefresh(){
 try{
  const [receipt,audit]=await Promise.all([readTeamRankRefreshReceipt(db),inspectTeamRankRefresh(db)]);
  $('rankReceipt').textContent=receipt?.status==='verified'?'全チーム再計算済み（サーバー確認済み）：'+receipt.processed+'チーム／更新 '+receipt.changed+'件／登録試合の対戦ランク更新 '+receipt.gameRanksUpdated+'件。':'全チーム再計算：サーバー書込・照合待ち（ログイン済み端末のR32起動時に自動処理）。';
  $('rankAudit').textContent='現在のサーバーデータで再計算：対象 '+audit.teams+'チーム、Team Power順位対象 '+audit.powerRanked+'チーム、本年度ランク付与 '+audit.letterRanked+'チーム、前年のみ参考 '+audit.referenceOnly+'チーム、保存値との差異 '+audit.changed+'チーム。';
 }catch(e){$('rankReceipt').textContent='再計算状況を確認できません。';console.warn('Rank audit failed',e);}
}
void showRankRefresh();
void showReceipt();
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
  const receipt=await ensureOfficialHandoffImport({db,auth});
  if(receipt.status!=='verified')throw Error('登録処理の確認が完了していません。');
  await showReceipt();
  $('status').textContent='Firestoreに登録しました。サーバーから再取得し照合しています…';
  const verified=await load();
  show(fresh);
  previewed=null;
  $('status').textContent='登録完了：新規試合 '+fresh.counts.createdGames+'件、既存一致 '+fresh.counts.alreadyGames+'件。登録後照合：一致 '+verified.counts.alreadyGames+'件、新規試合残 '+verified.counts.createdGames+'件、試合保留 '+verified.counts.conflictGames+'件。チーム成績更新 '+fresh.counts.placements+'件。';
  if(verified.counts.createdGames||verified.counts.conflictGames) $('status').textContent+=' 残りの照合内容を確認してください。';
 }catch(e){fail(e)}finally{busy=false;enabled()}
};
onAuthStateChanged(auth,user=>{active=user;previewed=null;$('auth').textContent=user?'管理者ログイン済み':'ログイン済みのR32本体で自動反映されます。このページは登録状況の確認用です。';enabled();if(user&&!busy)void preview();void showReceipt()});
