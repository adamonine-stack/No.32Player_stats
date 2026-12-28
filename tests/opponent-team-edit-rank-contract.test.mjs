import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const app = await readFile(new URL('../js/app.js', import.meta.url), 'utf8');
const index = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const sw = await readFile(new URL('../service-worker.js', import.meta.url), 'utf8');

assert.match(app, /function normalizedOpponentPlacementRank\(item=\{\}\)/);
assert.match(app, /if\(stored==='B\+'\)return 'B'/);
assert.match(app, /placementLabelToRank\(item\.placementLabel\|\|item\.placement\)/);
assert.match(app, /function opponentTeamDisplayRank\(team=\{\}\)/);
assert.match(app, /チームランク：\$\{opponentTeamDisplayRank\(team\)\|\|'未評価'\}/);
assert.match(app, /bindGameFormCloseAction\(\$\('#closeModal'\)\)/);
assert.match(app, /await setDoc\(doc\(db,'opponentTeams',id\),data,\{merge:true\}\);\s*closeModal\(\);\s*toast\('保存しました'\);\s*try\{await recalculatePersistedTeamRankAndPower/s);

console.log('opponent team edit/rank regression contract: ok');

assert.match(app, /前年参考：\$\{opponentTeamPreviousRank\(team\)\}/);
assert.match(app, /ar=ai<0\?rankOrder\.length:ai,br=bi<0\?rankOrder\.length:bi;return ar-br/);
assert.match(app, /rankSeasonOrder=\[\.\.\.new Set\(\[calculated\.currentSeason,\.\.\.seasonOrder\]\)\]/);
assert.match(app, /本年度チームランク/);
assert.doesNotMatch(app, /opponentRankAtGame:rankForGame[^,]*,team\)\|\|team\?\.calculatedRank/);
