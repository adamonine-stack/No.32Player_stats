// Server timestamps are a cheap invalidation signal already carried by the game listener.
export function timestampMillis(value) {
  if (value == null) return null;
  if (typeof value.toMillis === 'function') return value.toMillis();
  if (typeof value.seconds === 'number') return value.seconds*1000+(value.nanoseconds||0)/1e6;
  if (typeof value === 'number') return Number.isFinite(value)?value:null;
  if (typeof value === 'string') { const n=Date.parse(value); return Number.isFinite(n)?n:null; }
  return null;
}
export function summaryCoversGame(summary,game,version) {
  if (!summary || Number(summary.schemaVersion)<version || !Number.isFinite(Number(summary.schemaVersion))) return false;
  const changed=timestampMillis(game?.updatedAt),built=timestampMillis(summary.updatedAt);
  return changed===null || (built!==null && built>=changed);
}
export function stalePublicGameIds(games,summaries,version) {
  const byId=new Map(summaries.map(row=>[row.gameId||row.id,row]));
  return games.filter(game=>!summaryCoversGame(byId.get(game.id),game,version)).map(game=>game.id);
}
export function homeSummaryIsFresh(summary,games,version) {
  return Boolean(summary && summary.schemaVersion===version && summary.sourceGameCount===games.length &&
    games.every(game=>summaryCoversGame(summary,game,version)));
}
export function confirmedSnapshot(snapshot) {
  return !snapshot.metadata.fromCache && !snapshot.metadata.hasPendingWrites;
}
