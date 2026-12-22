import {
  getGameStatsRegistrationType, registeredQuarterNumbers, statHasRegisteredData,
  sumStats, STAT_KEYS, num
} from './stats-calculations.js?v=20261216-team-events-v1';
import { playerPlayingTime } from './participation-calculations.js?v=20260916-substitution-dedupe-v1';

export const ANALYSIS_VALUE_MODES = Object.freeze([
  ['total', '合計'],
  ['per8min', '8分あたり'],
  ['perQuarter', '1Qあたり'],
  ['fourQuarter', '4Q換算']
]);

// Count actual positive playing time, not the number of team quarters or
// the number of stat rows. Never divide unmeasured actions by measured time.
export function buildAnalysisValues({ games = [], stats = [], playerId = '', mode = 'total' } = {}) {
  if (!ANALYSIS_VALUE_MODES.some(([id]) => id === mode)) mode = 'total';
  const gameMap = new Map(games.map(game => [game.id, game]));
  const rows = playerId ? stats.filter(stat =>
    stat.playerId === playerId && gameMap.has(stat.gameId) &&
    statHasRegisteredData(stat, gameMap.get(stat.gameId))) : [];
  if (mode === 'total') {
    return { mode, stats: sumStats(rows, games), per: false, divisor: undefined };
  }

  const rowsByGame = new Map();
  for (const stat of rows) {
    if (!rowsByGame.has(stat.gameId)) rowsByGame.set(stat.gameId, []);
    rowsByGame.get(stat.gameId).push(stat);
  }
  const includedStats = [];
  let seconds = 0, quarters = 0, gameCount = 0, excludedGames = 0, excludedQuarters = 0;
  const nonzero = source => STAT_KEYS.some(key => num(source?.[key]) > 0) ||
    Boolean(source?.shots?.length);

  if (playerId) for (const game of gameMap.values()) {
    const gameRows = rowsByGame.get(game.id) || [];
    const count = Math.max(1, Math.trunc(num(game.quarters || game.quarterCount || 4)) || 4);
    const times = new Map(Array.from({ length: count }, (_, index) => {
      const q = index + 1;
      return [q, playerPlayingTime(game, playerId, q)];
    }));
    const played = [...times.entries()].filter(([, time]) => time.registered && time.seconds > 0);
    const playedSet = new Set(played.map(([q]) => q));

    if (getGameStatsRegistrationType(game) === 'quarter') {
      const excluded = new Set();
      for (const stat of gameRows) {
        const selectedQuarters = {};
        for (const q of registeredQuarterNumbers(stat)) {
          const data = stat.quarters?.['q' + q];
          if (playedSet.has(q)) selectedQuarters['q' + q] = data;
          // A validated DNP with a zero-stat row does not imply an appearance.
          else if (!times.get(q)?.registered || nonzero(data)) excluded.add(q);
        }
        if (Object.keys(selectedQuarters).length) includedStats.push({ ...stat, quarters: selectedQuarters });
      }
      excludedQuarters += excluded.size;
    } else if (gameRows.length) {
      // Whole-game stats cannot be assigned to individual quarters. Only use
      // them when every quarter's participation is known.
      if ([...times.values()].some(time => !time.registered) ||
          (!played.length && gameRows.some(nonzero))) {
        excludedGames++;
        continue;
      }
      if (played.length) includedStats.push(...gameRows);
    }

    // A played quarter with no individual stats is still an appearance.
    if (played.length) {
      gameCount++;
      quarters += played.length;
      seconds += played.reduce((total, [, time]) => total + time.seconds, 0);
    }
  }
  const divisor = mode === 'per8min' ? seconds / 480 :
    mode === 'perQuarter' ? quarters : quarters / 4;
  return {
    mode, stats: sumStats(includedStats, games), per: true,
    divisor: divisor > 0 ? divisor : null,
    seconds, quarters, gameCount, excludedGames, excludedQuarters
  };
}
