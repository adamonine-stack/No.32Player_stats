import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const app=read('js/app.js');
const fn=name=>app.split('\n').find(line=>line.startsWith('function '+name+'('));
const players=[{id:'a',number:32,name:'選手A'},{id:'b',number:7,name:'選手B <&>'}];

test('home uses a directly selectable player dropdown on both mobile and desktop, with no confirmation dialog',()=>{
  const context=vm.createContext({state:{players},escapeHtml:value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')});
  vm.runInContext(fn('homePlayerSelectControl'),context);
  const html=context.homePlayerSelectControl(players[1]);
  assert.match(html,/<select id="homePlayerChoice" aria-label="対象選手を選択"/);
  assert.match(html,/value="b" selected>No\.7 選手B &lt;&amp;&gt;/);
  assert.equal((html.match(/selected/g)||[]).length,1);
  assert.doesNotMatch(html,/<button|閉じる/);
  assert.match(fn('homeStatsContent'),/\$\{homePlayerSelectControl\(p\)\}/);
  assert.match(fn('homeMobile'),/homeStatsContent\(p,false\)/);
  assert.match(fn('home'),/homeStatsContent\(p,true\)/);
  assert.doesNotMatch(app,/saveHomePlayer|openHomePlayerSelect/);
  assert.match(fn('bind'),/homePlayerChoice'\); if\(hps\)hps\.onchange=e=>changeHomePlayer\(e\.target\)/);
  context.state.players=[];
  assert.match(context.homePlayerSelectControl(null),/disabled.*選手未登録/);
});

test('selection immediately changes stored player and refreshes summary and view while preserving display mode',()=>{
  const state={players,lastPlayerId:'a',homeStatsMode:'fourQuarterAverage',selectedSeasonId:'season'};
  const calls=[];
  const context=vm.createContext({state,setLastPlayerId:id=>calls.push(['store',id]),ensureHomeSummarySync:()=>calls.push(['sync',state.lastPlayerId]),render:()=>calls.push(['render',state.lastPlayerId])});
  vm.runInContext(fn('changeHomePlayer'),context);
  context.changeHomePlayer({value:'b',blur:()=>calls.push(['blur'])});
  assert.equal(state.lastPlayerId,'b');
  assert.equal(state.homeStatsMode,'fourQuarterAverage');
  assert.equal(state.selectedSeasonId,'season');
  assert.deepEqual(calls,[['blur'],['store','b'],['sync','b'],['render','b']]);
  context.changeHomePlayer({value:'b'});context.changeHomePlayer({value:'invalid'});
  assert.equal(calls.length,4);
});

test('dropdown covers the card and new source and stylesheet versions are precached',()=>{
  const css=read('styles/app.css'),index=read('index.html'),sw=read('service-worker.js');
  assert.match(css,/\.home-player-select #homePlayerChoice\{[^}]*position:absolute;inset:0;[^}]*opacity:0/);
  for(const path of ['js/app.js','styles/app.css']){
    const asset=index.match(new RegExp(path.replaceAll('.','\\.')+'\\?v=[^"]+'))?.[0];
    assert.ok(asset&&sw.includes(asset));
  }
});
