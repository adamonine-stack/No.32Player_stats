import assert from "node:assert/strict";
import { detailStatsActionBar, planQuarterStatsDeletion, detailStatsScrollOptions, renderDetailAtTop, saveStatsAndReturnToTop } from "../js/ui/detail-stats-actions.js";

const actions = detailStatsActionBar("game-1", true);
const labels = ["戻る", "履歴", "スタッツ修正", "Qスタッツ削除", "試合情報修正"];
let previous = -1;
for (const label of labels) {
  const position = actions.indexOf(`>${label}</button>`);
  assert.ok(position > previous, `${label} is rendered in the required order`);
  previous = position;
}
assert.match(actions, /detail-primary-actions/);
assert.match(actions, /detail-game-edit/);
assert.doesNotMatch(detailStatsActionBar("game-1", false), /スタッツ修正|Qスタッツ削除|試合情報修正/);
assert.match(detailStatsActionBar("game-1", true, false), /disabled title=/);
const game={id:'g',statsRegistrationType:'quarter',quarters:4,quarterScores:{q2:{team:10}},quarterParticipation:{q2:{starters:['a']}},playEvents:[{id:'s',quarter:2},{id:'ast',quarter:2},{id:'timeout',quarter:2},{id:'other',quarter:1}],eventSequenceOverrides:{s:4,ast:5,other:1,'shot:g_a:2:1':1,'legacy:g_a:2:ast:0':2,'sub:2:abc':3,'legacy:g_a:1:ast:0':4}};
const rows=[{id:'g_a',gameId:'g',quarters:{q1:{ast:1},q2:{ast:2}}},{id:'g_b',gameId:'g',quarters:{q2:{twoPm:3},q3:{ast:1}}},{id:'h_a',gameId:'h',quarters:{q2:{ast:4}}}];
const plan=planQuarterStatsDeletion(game,rows,2);
assert.deepEqual(plan.stats.map(row=>row.quarters),[{q1:{ast:1},q2:null},{q2:null,q3:{ast:1}}]);
assert.deepEqual(plan.gamePatch.playEvents,[{id:'other',quarter:1}]);
assert.deepEqual(plan.gamePatch.eventSequenceOverrides,{other:1,'sub:2:abc':3,'legacy:g_a:1:ast:0':4});
assert.equal(plan.gamePatch.quarterScores,undefined);assert.equal(plan.gamePatch.quarterParticipation,undefined);
assert.equal(rows[0].quarters.q2.ast,2);
assert.throws(()=>planQuarterStatsDeletion(game,rows,0));assert.throws(()=>planQuarterStatsDeletion({...game,statsRegistrationType:'game'},rows,2));
assert.deepEqual(detailStatsScrollOptions, { top: 0, left: 0, behavior: "auto" });

const openEvents = [];
renderDetailAtTop({
  render: () => openEvents.push("rendered"),
  schedule: callback => { openEvents.push("scheduled"); callback(); },
  scroll: options => openEvents.push(["scrolled", options])
});
assert.deepEqual(openEvents, [
  "rendered",
  ["scrolled", detailStatsScrollOptions],
  "scheduled",
  ["scrolled", detailStatsScrollOptions],
  "scheduled",
  ["scrolled", detailStatsScrollOptions]
]);

const successEvents = [];
assert.equal(await saveStatsAndReturnToTop({
  save: async () => successEvents.push("saved"),
  onSuccess: () => successEvents.push("rendered"),
  onFailure: () => successEvents.push("failed"),
  schedule: callback => { successEvents.push("scheduled"); callback(); },
  scroll: options => successEvents.push(["scrolled", options])
}), true);
assert.deepEqual(successEvents, ["saved", "rendered", "scheduled", ["scrolled", detailStatsScrollOptions]]);

const failureEvents = [];
assert.equal(await saveStatsAndReturnToTop({
  save: async () => { throw new Error("save failed"); },
  onSuccess: () => failureEvents.push("rendered"),
  onFailure: () => failureEvents.push("failed"),
  schedule: () => failureEvents.push("scheduled"),
  scroll: () => failureEvents.push("scrolled")
}), false);
assert.deepEqual(failureEvents, ["failed"], "failed saves neither render nor scroll");
console.log("detail stats actions: ok");

// A Q save can explicitly leave the player form even though it is still mounted.
const savedQuarter=[];
globalThis.document={querySelector:()=>({})};
try {
  assert.equal(await saveStatsAndReturnToTop({keepFormOpen:false,save:async()=>savedQuarter.push('save'),onSuccess:()=>savedQuarter.push('team detail'),onFailure:()=>assert.fail('should save'),schedule:fn=>fn(),scroll:()=>savedQuarter.push('top')}),true);
  assert.deepEqual(savedQuarter,['save','team detail','top']);
} finally { delete globalThis.document; }
