import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const app=read('js/app.js'),css=read('styles/analysis-value-modes.css');
const fn=name=>{
  const start=app.indexOf('function '+name+'(');
  assert.ok(start>=0,name);
  const end=app.indexOf('\nfunction ',start+1);
  return app.slice(start,end);
};
const players=[{id:'a',number:32,name:'選手A'},{id:'b',number:7,name:'選手B <&>'}];
const escapeHtml=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');

test('player selector occurs only in results, immediately before the conversion controls, including single-game views',()=>{
  const c=vm.createContext({state:{players},escapeHtml});
  vm.runInContext(fn('analysisResultPlayerSelect'),c);
  const html=c.analysisResultPlayerSelect(players[1]);
  assert.match(html,/対象選手<\/span><select id="statPlayer">/);
  assert.match(html,/value="b" selected>No\.7 選手B &lt;&amp;&gt;/);
  assert.equal((html.match(/selected/g)||[]).length,1);
  c.state.players=[];
  assert.match(c.analysisResultPlayerSelect(null),/disabled.*選手未登録/);
  for(const name of ['statsView','statsViewV2'])assert.doesNotMatch(fn(name),/id="statPlayer"|対象選手<select/);
  const head=fn('statsHead');
  assert.match(head,/\$\{list\}<div class="analysis-result-controls">\$\{analysisResultPlayerSelect\(p\)\}\$\{analysisValueControl\(aggregate\)\}/);
  assert.match(head,/\$\{analysisResultPlayerSelect\(p\)\}<div class="analysis-game-basic">/);
  assert.match(head,/if\(!g\)return .*\$\{analysisResultPlayerSelect\(p\)\}/);
});

test('changing player keeps the filters and mode, renders updated stats and reanchors the result selector',()=>{
  const state={tab:'stats',players,lastPlayerId:'a',categoryId:'U15',opponentRankMin:'A',opponentRankMax:'C',statsMode:'period',targetId:'selected',periodStart:'2026-01-01',periodEnd:'2026-12-22',selectedSeasonId:'season'};
  const expected={...state,lastPlayerId:'b',analysisReturn:null};
  let stored,renderCount=0,blurred=false,frame,scrollArgs;
  const win={scrollY:250,scrollTo:args=>scrollArgs=args};
  const element={value:'b',blur:()=>blurred=true,getBoundingClientRect:()=>({top:100})};
  const c=vm.createContext({
    state,analysisValueMode:'fourQuarter',player:()=>state.players.find(item=>item.id===state.lastPlayerId),
    setLastPlayerId:id=>stored=id,render:()=>{renderCount++;assert.equal(state.lastPlayerId,'b')},
    requestAnimationFrame:callback=>frame=callback,window:win,
    $:()=>({getBoundingClientRect:()=>({top:145})})
  });
  vm.runInContext(fn('changeAnalysisPlayer'),c);
  c.changeAnalysisPlayer(element);
  assert.deepEqual(state,expected);
  assert.equal(c.analysisValueMode,'fourQuarter');
  assert.equal(stored,'b');
  assert.equal(renderCount,1);
  assert.equal(blurred,true);
  frame();
  assert.equal(scrollArgs.top,295);
  assert.equal(scrollArgs.behavior,'auto');
  c.changeAnalysisPlayer(element);
  c.changeAnalysisPlayer({...element,value:'unknown'});
  assert.equal(renderCount,1);
});

test('all views hide healthy sync status and analysis exposes actionable exceptional statuses in flow',()=>{
  const inline={dataset:{},hidden:true},floating={dataset:{}},desktop={dataset:{}};
  const c=vm.createContext({latestSyncStatus:{state:'idle',pending:0,online:true},$:selector=>({'#analysisSyncStatus':inline,'#syncStatus':floating,'#cloudStatus':desktop}[selector])});
  vm.runInContext(fn('updateSyncStatusIndicators'),c);
  c.updateSyncStatusIndicators();
  for(const element of [inline,floating,desktop]){
    assert.equal(element.hidden,true);
    assert.equal(element.textContent,'');
  }
  for(const [status,label,kind] of [
    [{state:'idle',pending:2,online:true},'未同期 2件','pending'],
    [{state:'offline',pending:0,online:false},'オフライン','offline'],
    [{state:'error',pending:1,online:true},'同期エラー・未同期 1件','error'],
    [{state:'syncing',pending:1,online:true},'同期中・残り 1件','syncing'],
  ]){
    c.latestSyncStatus=status;c.updateSyncStatusIndicators();
    for(const element of [inline,floating,desktop]){
      assert.equal(element.hidden,false);
      assert.equal(element.textContent,label);
      assert.equal(element.dataset.syncState,kind);
    }
  }
  for(const state of ['idle','synced']){
    c.latestSyncStatus={state,pending:0,online:true};
    c.updateSyncStatusIndicators();
    for(const element of [inline,floating,desktop]){
      assert.equal(element.hidden,true);
      assert.equal(element.textContent,'');
    }
  }
  const index=read('index.html'), globalCss=read('styles/offline-status.css'),sw=read('service-worker.js');
  assert.match(index,/id="cloudStatus" hidden/);
  assert.match(index,/id="syncStatus" hidden/);
  assert.match(globalCss,/#cloudStatus\[hidden\],\s*#syncStatus\[hidden\],\s*#analysisSyncStatus\[hidden\]\s*\{\s*display: none !important/);
  const asset=index.match(/styles\/offline-status\.css\?v=[^"]+/)?.[0];
  assert.ok(asset&&sw.includes(asset));
  assert.match(app,/classList\.toggle\('personal-analysis-active',state\.tab==='stats'\)/);
  assert.match(app,/analysisSync\.onclick=\(\)=>latestSyncStatus\.pending\?openPendingOperationManager\(\):synchronizeOfflineOperations\(\)/);
  assert.match(css,/body\.personal-analysis-active > #syncStatus\s*\{\s*display: none !important/);
  assert.match(css,/\.analysis-sync-status\s*\{\s*position: static/);
  assert.match(css,/\.analysis-sync-status\[hidden\]\s*\{\s*display: none !important/);
  assert.match(css,/\.analysis-result-player select\s*\{[\s\S]*?font-size: 16px/);
});
