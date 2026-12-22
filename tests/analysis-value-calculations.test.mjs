import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { ANALYSIS_VALUE_MODES, buildAnalysisValues } from '../js/calculations/analysis-value-calculations.js';
import { derived, num, one, pct, sumStats } from '../js/calculations/stats-calculations.js';
import { formatClock } from '../js/calculations/participation-calculations.js';

const full = () => ({ starters: ['p','a','b','c','d'], substitutions: [] });
const part = (played,duration=480) => ({ ...full(), substitutions: [{ playerOutId:'p',playerInId:'e',remainingSeconds:duration-played }] });
const noPlay = () => ({ starters:['a','b','c','d','e'],substitutions:[] });
const g = {id:'g',quarters:4,statsRegistrationType:'quarter',quarterParticipation:{
  q1:part(240),q2:full(),q3:part(240),q4:noPlay()
}};
const stats = [{id:'gp',gameId:'g',playerId:'p',quarters:{
  q1:{registered:true,twoPa:4,twoPm:2,ast:2,or:1,pf:1},
  q2:{registered:true,twoPa:4,twoPm:2,threePa:2,threePm:1,dr:2,passCut:2,passMiss:1,fouled:1},
  q4:{registered:true,twoPa:0}
}}];
const calculate=(mode,games=[g],rows=stats,playerId='p')=>buildAnalysisValues({mode,games,stats:rows,playerId});

test('actual 16 minutes and three played Qs give three distinct denominators',()=>{
  const total=calculate('total');
  assert.equal(derived(total.stats).pts,11);
  assert.equal(total.per,false);
  const eight=calculate('per8min'),q=calculate('perQuarter'),four=calculate('fourQuarter');
  for(const value of [eight,q,four]){
    assert.equal(value.seconds,960);
    assert.equal(value.quarters,3);
    assert.equal(value.gameCount,1);
    assert.equal(derived(value.stats).pts,11);
    assert.equal(value.excludedGames,0);
    assert.equal(value.excludedQuarters,0);
  }
  assert.equal(eight.divisor,2);
  assert.equal(q.divisor,3);
  assert.equal(four.divisor,.75);
  assert.equal(one(derived(eight.stats).pts,eight.divisor),'5.5');
  assert.equal(one(derived(q.stats).pts,q.divisor),'3.7');
  assert.equal(one(derived(four.stats).pts,four.divisor),'14.7');
});

test('time-only appearance counts; player, selected games, and duplicate game IDs do not leak',()=>{
  const g2={id:'g2',quarters:2,quarterDurationMinutes:10,statsRegistrationType:'quarter',quarterParticipation:{q1:part(300,600),q2:noPlay()}};
  const rows=[...stats,{id:'other',gameId:'else',playerId:'p',twoPm:500},{id:'wrong',gameId:'g',playerId:'a',quarters:{q1:{twoPm:500}}}];
  const value=calculate('per8min',[g,g2,g2],rows);
  assert.equal(value.gameCount,2);
  assert.equal(value.seconds,1260);
  assert.equal(value.quarters,4);
  assert.equal(derived(value.stats).pts,11);
  assert.equal(value.divisor,1260/480);
  assert.equal(calculate('perQuarter',[g,g2],rows,'unknown').divisor,null);
});

test('missing/invalid time never inflates a conversion; raw totals preserve stats',()=>{
  const game={...g,quarterParticipation:{q1:full(),q2:{starters:['p']},q3:noPlay(),q4:noPlay()}};
  const rows=[{id:'gp',gameId:'g',playerId:'p',quarters:{q1:{twoPm:1},q2:{twoPm:5},q3:{twoPm:2},q4:{ast:0}}}];
  const total=calculate('total',[game],rows),converted=calculate('per8min',[game],rows);
  assert.equal(derived(total.stats).pts,16);
  assert.equal(derived(converted.stats).pts,2);
  assert.equal(converted.divisor,1);
  assert.equal(converted.excludedQuarters,2);
  assert.equal(rows[0].quarters.q2.twoPm,5,'source rows must not be mutated');
});

test('legacy game-level stat row requires complete participation, but counts only actual played Qs',()=>{
  const legacy={id:'legacy',quarters:4,quarterParticipation:{q1:part(120),q2:noPlay(),q3:full(),q4:noPlay()}};
  const row={id:'legacy-p',gameId:'legacy',playerId:'p',twoPm:3,ast:2};
  const complete=calculate('fourQuarter',[legacy],[row]);
  assert.equal(complete.quarters,2);
  assert.equal(complete.seconds,600);
  assert.equal(complete.divisor,.5);
  assert.equal(derived(complete.stats).pts,6);
  const incomplete={...legacy,quarterParticipation:{q1:full()}};
  const excluded=calculate('per8min',[incomplete],[row]);
  assert.equal(excluded.excludedGames,1);
  assert.equal(excluded.divisor,null);
  assert.equal(excluded.seconds,0,'do not count the denominator of an excluded game');
  assert.equal(calculate('total',[incomplete],[row]).stats.twoPm,3);
});

test('no measured participation yields unavailable, not fictional zero rates',()=>{
  const missing={...g,quarterParticipation:{}};
  const value=calculate('fourQuarter',[missing],stats);
  assert.equal(value.divisor,null);
  assert.equal(value.excludedQuarters,3);
  assert.equal(value.seconds,0);
  assert.equal(value.quarters,0);
  assert.equal(calculate('unknown').mode,'total');
});

test('actual renderers use one denominator for counting stats, unchanged shooting percentages and dashes when unavailable',()=>{
  const app=readFileSync(new URL('../js/app.js',import.meta.url),'utf8');
  const readFunction=name=>{const start=app.indexOf('function '+name+'(');assert.ok(start>=0);const end=app.indexOf('\nfunction ',start+1);return app.slice(start,end)};
  const c=vm.createContext({derived,num,one,pct,formatClock,ANALYSIS_VALUE_MODES,buildAnalysisValues,sumStats,
    state:{tab:'stats',statsMode:'all'},targetGames:()=>[g],isMobileView:()=>true,analysisValueMode:'per8min',escapeHtml:String});
  for(const name of ['statVal','analysisBasic','analysisShots','analysisBreak','analysisToBreakdown','analysisBreakdowns','analysisValueControl','analysisValuesForView'])vm.runInContext(readFunction(name),c);
  const v=calculate('per8min');
  assert.match(c.analysisBasic(v.stats,true,v.divisor),/PTS（ポイント）<\/span><b>5\.5<\/b>/);
  assert.match(c.analysisBasic(v.stats,true,v.divisor),/FOUL 0\.5/);
  assert.match(c.analysisShots(v.stats,true,true,v.divisor),/2PA<\/span><b>4\.0<\/b>/);
  assert.match(c.analysisShots(v.stats,true,true,v.divisor),/2P%<\/span><b>50\.0%<\/b>/);
  assert.match(c.analysisBreakdowns(v.stats,true,v.divisor),/インターセプト\)<\/span><b>1\.0<\/b>/);
  assert.match(c.analysisBasic(v.stats,true,null),/PTS（ポイント）<\/span><b>—<\/b>/);
  assert.match(c.analysisShots(v.stats,true,true,null),/2P%<\/span><b>—<\/b>/);
  const controls=c.analysisValueControl(v);
  assert.match(controls,/data-analysis-value-mode="per8min" aria-pressed="true"/);
  assert.equal((controls.match(/aria-pressed="true"/g)||[]).length,1);
  assert.doesNotMatch(controls,/換算対象|analysis-value-coverage|<p|<br|スタッツ表示/);
  const partial=c.analysisValueControl({...v,excludedGames:1,excludedQuarters:2});
  assert.match(partial,/aria-label="8分あたり：出場情報不足等で1試合、2Qを除外"/);
  assert.match(partial,/analysis-value-marker/);
  assert.doesNotMatch(partial,/<p|<br|換算対象/);
  assert.match(c.analysisValueControl({...v,divisor:null}),/出場情報が不足しているため換算できません/);
  assert.equal(c.analysisValuesForView(stats,'p').divisor,2);
  c.state.statsMode='game';
  assert.equal(c.analysisValuesForView(stats,'p').per,false);
});

test('selector and assets are scoped to the analysis summary and matching application release',()=>{
  const app=readFileSync(new URL('../js/app.js',import.meta.url),'utf8'),html=readFileSync(new URL('../index.html',import.meta.url),'utf8'),sw=readFileSync(new URL('../service-worker.js',import.meta.url),'utf8'),css=readFileSync(new URL('../styles/analysis-value-modes.css',import.meta.url),'utf8');
  assert.match(app,/if\(tab==='stats'\)analysisValueMode='total'/);
  assert.match(app,/\$\{list\}<div class="analysis-result-controls">\$\{analysisResultPlayerSelect\(p\)\}\$\{analysisValueControl\(aggregate\)\}/);
  assert.match(app,/analysisValueMode=mode;renderAndPreserveScroll\(\)/);
  assert.match(css,/grid-template-columns: repeat\(4, minmax\(0, 1fr\)\)/);
  const style=html.match(/styles\/analysis-value-modes\.css\?v=[^"]+/)?.[0],module=app.match(/calculations\/analysis-value-calculations\.js\?v=[^']+/)?.[0];
  assert.ok(style&&sw.includes(style));
  assert.ok(module&&sw.includes('js/'+module));
});
