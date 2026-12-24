export function detailStatsActionBar(gameId, canEdit, quarterMode = true) {
  const editActions = canEdit
    ? `<button class="btn" onclick="openDetailStatsForm('${gameId}')">スタッツ修正</button><button class="btn danger" onclick="deleteGameQuarterStats('${gameId}')" ${quarterMode?'':'disabled title="試合単位登録のためQ削除はできません"'}>Qスタッツ削除</button>`
    : "";
  const gameEdit = canEdit
    ? `<button class="btn small detail-game-edit" onclick="openGameForm('${gameId}')">試合情報修正</button>`
    : "";
  return `<div id="detailStatsActions" class="analysis-back-row detail-stats-actions"><div class="detail-primary-actions"><button class="btn ghost" onclick="goBackGames()">戻る</button><button class="btn ghost" onclick="openGameHistory('${gameId}')">履歴</button>${editActions}</div>${gameEdit}</div>`;
}

// Delete only the selected Q, including explicit stat/shot/assist/team-event history.
// Scores, lineup/substitution records and all other quarters remain untouched.
export function planQuarterStatsDeletion(game, stats, quarter) {
  if (game?.statsRegistrationType !== 'quarter' || !Number.isInteger(quarter) || quarter < 1 || quarter > Number(game.quarters || game.quarterCount || 4)) {
    throw new Error('削除可能なQを選択してください。');
  }
  const key = `q${quarter}`;
  const related = stats.filter(stat => stat.gameId === game.id && stat.quarters && typeof stat.quarters === 'object');
  const changed = related.filter(stat => stat.quarters[key] != null).map(stat => ({ ...stat, quarters: { ...stat.quarters, [key]: null } }));
  const removed = new Set((game.playEvents || []).filter(event => Number(event.quarter) === quarter).map(event => event.id));
  const historyPrefixes = related.flatMap(stat => [`shot:${stat.id}:${quarter}:`, `legacy:${stat.id}:${quarter}:`]);
  const gamePatch = {
    playEvents: (game.playEvents || []).filter(event => !removed.has(event.id)),
    eventSequenceOverrides: Object.fromEntries(Object.entries(game.eventSequenceOverrides || {}).filter(([id]) => !removed.has(id) && !historyPrefixes.some(prefix => id.startsWith(prefix))))
  };
  return { gamePatch, stats: changed };
}

export const detailStatsScrollOptions = Object.freeze({ top: 0, left: 0, behavior: "auto" });

export function renderDetailAtTop({ render, schedule, scroll }) {
  render();
  // iOS/WebKit can restore the previous document scroll position after the first
  // animation frame. Force the detail view to the top immediately and again on
  // the following frames so navigation from a deeply scrolled game list is stable.
  scroll(detailStatsScrollOptions);
  schedule(() => {
    scroll(detailStatsScrollOptions);
    schedule(() => scroll(detailStatsScrollOptions));
  });
}

function showSavedToast() {
  if (typeof document === "undefined") return;
  const element = document.querySelector("#toast");
  if (!element) return;
  element.textContent = "保存しました";
  element.classList.add("show");
  setTimeout(() => element.classList.remove("show"), 1800);
}

export async function saveStatsAndReturnToTop({ save, onSuccess, onFailure, schedule, scroll, keepFormOpen = true }) {
  try {
    await save();
    const keepStatsFormOpen = keepFormOpen && typeof document !== "undefined"
      && Boolean(document.querySelector(".stats-form-actions"));

    if (keepStatsFormOpen) {
      document.querySelectorAll(".stat-dirty").forEach(element => element.classList.remove("stat-dirty"));
      showSavedToast();
    } else {
      onSuccess();
      schedule(() => scroll(detailStatsScrollOptions));
    }
    return true;
  } catch (error) {
    onFailure(error);
    return false;
  }
}
