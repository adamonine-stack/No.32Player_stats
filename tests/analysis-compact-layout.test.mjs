import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {formatClock} from '../js/calculations/participation-calculations.js';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const app=read('js/app.js'),css=read('styles/analysis-value-modes.css'),index=read('index.html'),sw=read('service-worker.js');

test('only personal analysis gets the compact layout class and no coverage paragraph',()=>{
  assert.equal((app.match(/class="analysis-screen personal-analysis-screen"/g)||[]).length,2);
  const control=app.slice(app.indexOf('function analysisValueControl('),app.indexOf('function statsHead('));
  assert.doesNotMatch(control,/analysis-value-coverage|analysis-value-warning|換算対象|<br|<p /);
  assert.match(control,/aria-pressed/);
  assert.match(control,/analysis-value-marker/);
  const head=app.slice(app.indexOf('function statsHead('),app.indexOf('function mobileGameAnalysis('));
  assert.match(head,/basicHeading=aggregate\?\.per\?\x60<div class="section-title analysis-value-heading">/);
  assert.doesNotMatch(head,/換算対象|aggregate\.quarters|aggregate\.seconds/);
});

test('the pre-existing total playing time heading is shortened only on personal analysis',()=>{
  const heading=app.match(/^function withPlayingTimeHeading\(.*$/m)[0],minText=app.match(/^function minText\(.*$/m)[0];
  const c=vm.createContext({visiblePlayingTime:()=>({registered:true,seconds:960,quarters:3}),formatClock});
  vm.runInContext(minText+'\n'+heading,c);
  const aggregate=c.withPlayingTimeHeading('<div class="analysis-screen personal-analysis-screen"><div class="section-title">基本スタッツ</div></div>');
  assert.match(aggregate,/<span>基本スタッツ<\/span>/);
  assert.doesNotMatch(aggregate,/対象試合合計/);
  assert.match(aggregate,/総出場 3Q \/ 16:00/);
  assert.doesNotMatch(aggregate,/<br>/);
  const home=c.withPlayingTimeHeading('<div class="home-mobile"><div class="section-title">基本スタッツ</div></div>');
  assert.match(home,/総出場Q数 3Q<br>総出場時間 16:00/);
  const converted='<div class="analysis-screen personal-analysis-screen"><div class="section-title analysis-value-heading">基本スタッツ（8分あたり）</div></div>';
  assert.equal(c.withPlayingTimeHeading(converted),converted);
});

test('compact CSS reduces vertical sizes of analysis while retaining scrollable game list, input fonts and safe areas',()=>{
  assert.match(css,/\.personal-analysis-screen \.analysis-value-switch > button \{[\s\S]*?min-height: 34px/);
  assert.match(css,/\.personal-analysis-screen \.analysis-filter-card \.upper-filter-layout \{\s*row-gap: 5px/);
  assert.match(css,/\.personal-analysis-screen \.analysis-basic-card \{\s*min-height: 62px/);
  assert.match(css,/\.personal-analysis-screen \.analysis-shot \{\s*min-height: 38px/);
  assert.match(css,/\.personal-analysis-screen \.analysis-game-list\.compact \{\s*max-height: 132px/);
  assert.doesNotMatch(css,/overflow:\s*hidden|font-size:\s*(?:[0-9]|1[0-5])px\s*!important|safe-area-inset|\.analysis-screen > \.card/);
  const asset=index.match(/styles\/analysis-value-modes\.css\?v=[^"]+/)?.[0];
  assert.ok(asset&&sw.includes(asset));
});
