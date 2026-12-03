import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source=fs.readFileSync(new URL('../js/app.js',import.meta.url),'utf8');
const snippet=source.slice(source.indexOf('function teamGameListPosition('),source.indexOf('window.setTeamMonth='));
function harness(){
  let rowTop=650, list, rowExists=true;
  const calls=[], frames=[];
  const makeList=()=>({scrollTop:0,getBoundingClientRect:()=>({top:100}),querySelectorAll:()=>rowExists?[{dataset:{teamGameId:'g42'},getBoundingClientRect:()=>({top:100+rowTop-list.scrollTop})}]:[]});
  list=makeList();list.scrollTop=600;
  const state={tab:'team',teamMode:'all',teamTargetId:'',teamDetail:null,teamCategoryId:'club'};
  const window={scrollY:280,scrollTo:(...args)=>calls.push(args)};
  const context={state,window,document:{querySelector:()=>list},setDetailStatsView:()=>{},render:()=>{list=state.teamMode==='game'?null:makeList()},requestAnimationFrame:fn=>frames.push(fn)};
  vm.runInNewContext(snippet,context);
  return {state,window,calls,frames,get list(){return list},moveRow:delta=>{rowTop+=delta},removeRow:()=>{rowExists=false}};
}
test('return restores independent team list scroll and page scroll',()=>{
  const h=harness();
  h.window.openTeamGame('g42');
  assert.equal(h.state.teamReturn.listScrollTop,600);
  assert.equal(h.state.teamReturn.rowOffset,50);
  h.window.backTeam();h.frames.shift()();
  assert.equal(h.list.scrollTop,600);
  assert.equal(h.calls.at(-1)[0].top,280);
  assert.equal(h.state.teamMode,'all');
  assert.equal(h.state.teamCategoryId,'club');
  assert.equal(h.state.teamReturn,null);
});
test('return keeps selected game at its former offset if rows above change',()=>{
  const h=harness();h.window.openTeamGame('g42');h.moveRow(80);
  h.window.backTeam();h.frames.shift()();
  assert.equal(h.list.scrollTop,680);
});
test('missing selected game falls back to saved list offset',()=>{
  const h=harness();h.window.openTeamGame('g42');h.removeRow();
  h.window.backTeam();h.frames.shift()();
  assert.equal(h.list.scrollTop,600);
});
test('navigation away cancels stale restoration',()=>{
  const h=harness();h.window.openTeamGame('g42');h.window.backTeam();
  h.state.tab='home';h.frames.shift()();
  assert.equal(h.list.scrollTop,0);
  assert.equal(h.calls.length,1);
});
test('team list rows have an escaped stable identifier',()=>{
  assert.match(source,/data-team-game-id="\$\{escapeHtml\(g\.id\)\}"/);
});
