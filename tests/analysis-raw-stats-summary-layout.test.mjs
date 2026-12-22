import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const app = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
const css = readFileSync(new URL("../styles/app.css", import.meta.url), "utf8");
const index = readFileSync(new URL("../index.html", import.meta.url), "utf8");

function functionBody(start, end) {
  const from = app.indexOf(start);
  assert.ok(from >= 0, `Missing function: ${start}`);
  const to = app.indexOf(end, from + start.length);
  assert.ok(to > from, `Missing section end: ${end}`);
  return app.slice(from, to);
}

const analysis = functionBody("function statsViewV2()", "function filterItems(");
const fallbackAnalysis = functionBody("function statsView()", "function aggregationModeButtons(");
const header = functionBody("function statsHead(", "function mobileGameAnalysis(");

// Aggregate views default to actual totals; only the explicit conversion selector changes values.
assert.match(analysis, /const aggregate=analysisValuesForView\(items,p\?\.id\),r=aggregate\.stats,per=aggregate\.per,filter=/);
assert.match(fallbackAnalysis, /const aggregate=analysisValuesForView\(items,p\?\.id\),r=aggregate\.stats,per=aggregate\.per;let targetControl/);
assert.match(app, /let analysisValueMode='total'/);
assert.match(app, /if\(state\.statsMode==='game'\)return \{mode:'total',stats:sumStats\(items\),per:false,divisor:undefined\}/);
assert.match(header, /basicTitle=aggregate\?\.per\?[^;]*?:'基本スタッツ',basicHeading=/);
assert.doesNotMatch(header, /対象試合合計/);
assert.match(header, /\$\{analysisBasic\(r,false\)\}/);
assert.match(header, /\$\{analysisBasic\(r,per,aggregate\?\.divisor\)\}/);
assert.match(app, /return homeTotalPlayingTime\(gamesWithStats\(targetGames\(\),p\.id\),p\.id\)/);

// Tournament date and count share one row, with the count right aligned.
// Total Q is intentionally omitted from the analysis summary.
assert.ok(header.includes('class="analysis-date summary-meta">${periodLabel}<span class="summary-counts">対象試合数：${enteredGames.length}試合</span>'));
assert.ok(!header.includes("総Q数"));
assert.ok(css.includes("grid-column:1 / -1!important;"));
assert.ok(css.includes("grid-template-columns:minmax(0,1fr) max-content!important;"));
assert.ok(css.includes("justify-self:end!important;"));
assert.ok(css.includes("white-space:nowrap!important;"));

// Home screen still offers its independent four-quarter average mode.
assert.match(app, /1試合4Q換算平均/);
assert.match(index, /styles\/app\.css\?v=[\w-]+/);

console.log("analysis raw stats summary and responsive layout contract passed");
