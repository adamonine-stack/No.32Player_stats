import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const app = await readFile(new URL('../js/app.js', import.meta.url), 'utf8');
const index = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const sw = await readFile(new URL('../service-worker.js', import.meta.url), 'utf8');

assert.match(app, /TEAM_POWER_HISTORY_REFRESH_VERSION='2026-09-17-audit-consistency-v1'/);
assert.doesNotMatch(app, /if\(u\)await ensureHistoricalTeamPowerRefresh\(\)/);
assert.match(app, /function scheduleOpponentTeamsRender\(\)/);
assert.match(app, /function opponentHistoricalPowerBonus\(team=\{\}\)/);
assert.match(app, /function validOpponentPlacements\(team=\{\}\)\{return opponentPlacements\(team\)\.filter\(isValidTournamentAchievement\)\}/);
assert.match(app, /大会記録：\$\{visibleOpponentPlacements\(team\)\.length\}件/);
assert.match(app, /function opponentPrefecturePowerLabel\(\)\{return '本年度県大会'\}/);
assert.match(app, /<span>過去実績平均<\/span><b>\$\{opponentHistoricalPowerBonus\(team\)\} \/ 100<\/b>/);

assert.match(app,/then\(\(\)=>refreshTieredTeamPower\(\)\)/);
assert.match(index,/app\.js\?v=20261130-tiered-team-power-v1/);
assert.match(sw,/opponent-team-calculations\.js\?v=20261130-tiered-team-power-v1/);

console.log('Team Power validated history UI contract: ok');
