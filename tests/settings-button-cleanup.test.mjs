import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const app=fs.readFileSync(new URL('../js/app.js',import.meta.url),'utf8');
const settingsSource=app.match(/function settingsView\(\)\{[\s\S]*?\n\}(?=\nfunction bindUpperFilters)/)?.[0];
assert.ok(settingsSource);

function settingsHtml(user){
  const state={user,seasons:[
    {id:'current',name:'2026-27',status:'current',sortOrder:2},
    {id:'past',name:'2025-26',status:'past',sortOrder:1}
  ],activeSeasonId:'current'};
  return vm.runInNewContext(settingsSource+'\nsettingsView()', {state,escapeHtml:String});
}

test('settings retains one consolidated Kinki import button and removes redundant prefecture JWC buttons',()=>{
  const html=settingsHtml({uid:'admin'});
  const importActions=[...html.matchAll(/onclick="(openKinki2026ImportMenu\([^"]*\))"/g)].map(match=>match[1]);
  assert.deepEqual(importActions,['openKinki2026ImportMenu()']);
  assert.doesNotMatch(html,/JWC最終結果を反映/);
  assert.match(app,/const events=scope==='hyogoJwc'\?[\s\S]*?:KINKI_2026_EVENTS;/);
});

test('settings retains generation, reload and general recovery functions for admins',()=>{
  const html=settingsHtml({uid:'admin'});
  for(const fn of ['setActiveSeason','openSeasonForm','backupSeasonData','migrateSeasonData','rebuildPublicGameSummaries','openDuplicateOpponentReview','recalculateAllSeasonRanks','location.reload']){
    assert.ok(html.includes('onclick="'+fn+'('),fn);
  }
  assert.equal((html.match(/<button\b/g)||[]).length,9);
});

test('guest settings still only exposes reload',()=>{
  const html=settingsHtml(null);
  assert.equal((html.match(/<button\b/g)||[]).length,1);
  assert.match(html,/onclick="location\.reload\(\)"/);
});
