import { isJbaOfficialTournament } from './calculations/official-tournament-visibility.js?v=20261228-official-only-v1';
import { tournamentNavHtml, tournamentBrowserHtml, bindTournamentBrowser, tournamentBrowserState } from './ui/tournament-browser.js?v=20261228-tournament-tree-v1';
import { syncOpponentPageScrollControls } from './ui/opponent-page-scroll.js?v=20261228-opponent-scroll-v1';
import { ANALYSIS_VALUE_MODES, buildAnalysisValues } from './calculations/analysis-value-calculations.js?v=20261222-analysis-values-v1';
import { TEAM_TURNOVERS, TEAM_TIMEOUTS, isTeamEvent, teamEventTotals } from './calculations/team-event-calculations.js';
import { summaryCoversGame, stalePublicGameIds, homeSummaryIsFresh, confirmedSnapshot } from './calculations/sync-freshness.js?v=20261215-sync-v1';
import { assignedOpponentTeamType, opponentTeamTypeBackfill } from './data/opponent-team-type-backfill.js';
import { opponentIdentityRepairs, projectRecoveredOpponentTeams, recoveredOpponentTeam } from './calculations/opponent-identity-repair.js';
import { getDocsFromServer, runTransaction, writeBatch } from 'https://www.gstatic.com/firebasejs/12.15.0/firebase-firestore.js';
import { OPPONENT_GRADES, normalizeOpponentPlayers, opponentPlayers, validateOpponentPlayers } from './calculations/opponent-roster.js?v=20261029-v1';
import { ensurePhotoRosterImport } from './data/opponent-roster-import.js?v=20261029-v1';
import { targetPickerHtml, bindTargetPickers } from './ui/aggregation-target-picker.js?v=20261224-analysis-target-position-v1';
import { collectTeamAnalysisShots } from './calculations/team-shot-list-calculations.js?v=20261018-history-order-v2';
import { hasShotPoint, shotDescription, courtShotListHtml, shotHighlightSvg } from './ui/court-shot-list.js?v=20261018-individual-list-v1';
import { loadNormalStats,assertNormalStatsOnline } from './core/normal-stats-store.js?v=20260908-quarter-session-v2';
import { LOAD_ERROR,CONFLICT_ERROR,assertStatsBaseline } from './core/normal-stats-guard.js';
import { createHistoryOverlay, projectLocalHistory, receiveHistoryDocuments, restoreLocalHistory, reconcileAuthoritativeGames } from './core/local-history.js?v=20261025-test-repair-v1';
import { assistCandidates, isAssistEvent, isMadeEvent, nearbyMadeShots, planAssistMutation, HISTORY_EDIT_STAT_LABELS } from './calculations/assist-play-calculations.js?v=20261224-history-select-v1';
import { commitAssistMutation } from './core/assist-play-store.js?v=20261224-history-select-v1';
import { commitQuickStatMutation, commitQuickFreeThrowMutation } from './core/quick-history-store.js?v=20260908-quarter-session-v2';
import { initializeOfflineSync, installOfflineSyncListeners, submitOfflineCapable, synchronizeOfflineOperations, confirmQuarterSession, confirmAllPendingSessions, quarterSessionStatus, discardPendingOperationsForGame, listPendingOperations, retryPendingOperation, deletePendingOperation } from './core/offline-sync.js?v=20261216-assist-delete-v1';
import { auth, db, firestorePersistenceReady, signInWithEmailAndPassword, signOut, onAuthStateChanged, collection, doc, getDoc, getDocs, setDoc, deleteDoc, onSnapshot, query, where, serverTimestamp } from "./core/firebase.js?v=20260901-scoped-reads-v1";
import { createListenerRegistry } from './data/listener-registry.js?v=20260901-scoped-reads-v1';
import { auditR32Data } from './diagnostics/data-integrity.js?v=20260901-scoped-reads-v1';
import { AUDIT_CONSISTENCY_MIGRATION_VERSION, normalizeTournamentPlacementRanks, planSafeStatQuarterCleanup } from './diagnostics/audit-consistency-migration.js?v=20260917-audit-consistency-v1';
import { PLAYER_SEASON_SUMMARY_SCHEMA_VERSION, buildPlayerSeasonSummary, comparePlayerSeasonSummary, playerSeasonSummaryId } from './calculations/player-season-summary.js?v=20260901-home-summary-v1';
import { planHomeSummaryRefresh } from './calculations/home-summary-invalidation.js?v=20260916-firestore-load-v1';
import { PUBLIC_GAME_SUMMARY_SCHEMA_VERSION, buildPublicGameSummary, hasCompletePublicGameSummaryCoverage } from './calculations/public-game-summary.js?v=20261213-game-list-stats-v1';
import { gameListRegistrationStatus, foulRegistrationQuarterCount, gameListActionStatus } from './calculations/game-list-status-calculations.js?v=20261213-game-list-stats-v1';
import { state } from "./core/state.js?v=20260915-settings-stable-v1";
import { resetNavigationViewState } from './ui/navigation-reset.js?v=20261123-navigation-reset-v1';
import { setGameSortDirection, setLastPlayerId, setSelectedSeasonId } from "./core/storage.js";
import { num, pct, one, sumStats as sumStatsBase, derived, STAT_KEYS, getGameStatsRegistrationType, quarterKey, registeredQuarterNumbers, statHasRegisteredData } from "./calculations/stats-calculations.js?v=20261216-team-events-v1";
import { buildGameHistory, visibleGameHistory, groupGameHistory, historyActionOrderOverrides, createPlayEvent, historyInsertionOverrides, reconcileStatEvents } from "./calculations/game-event-calculations.js?v=20261216-team-events-v1";
import { nextHistorySequence, prepareHistoryOperation } from "./calculations/history-order.js?v=20260908-quarter-session-v2";
import { changedOptimisticEventIds, rollbackOptimisticEvents, rollbackOptimisticStats } from "./calculations/optimistic-rollback.js?v=20260902-history-safety-v1";
import { resultMark, resultText, resultWord, resultClass, gameRecord, dateRange, finalScoreFromQuarterScores, quarterScoreKey, hasQuarterScoreData, hasShotPointData, registrationChoiceVisibility } from "./calculations/game-calculations.js";
import { selectedTeamQuarterStatus, teamGamePeriods, teamRegisteredQuarterNumbers, teamStatsForView } from "./calculations/team-game-period-calculations.js";
import { filterGamesByDate, filterGamesByMonth } from "./calculations/analysis-calculations.js";
import { OPPONENT_RANKS, calculateOpponentTeamRank, calculateSeasonalTeamRank, calculateTeamPower, calculatePrefectureStrengthBonuses, isValidTournamentAchievement, normalizeTournamentLevel, placementSeason, placementLabelToRank, sortPlayerNumbers } from "./calculations/opponent-team-calculations.js?v=20261228-current-rank-v3";
import { DEFAULT_SEASON_ID, ALL_SEASONS_ID, DEFAULT_SEASONS, effectiveSeasonId, gameSeasonForSave, normalizeLegacyGameSeason, scopedGameRows, seasonIdFromGameDate, migrationSeasonIdForGame, filterBySeason, normalizeSeason, previousSeasonId, carryPlayerSeason, playerForSeason, rankForGame, seasonIdForLabel, seasonLabelForId } from "./calculations/season-calculations.js?v=20261228-current-rank-v3";
import { mergeOpponentTeamRecords, opponentReferencePatch } from "./calculations/opponent-team-merge-calculations.js?v=20261029-v1";
import { getGameDateKey, getDatesWithRegisteredGames, calendarMonthFor, moveCalendarMonth, buildCalendarDays } from "./calculations/calendar-calculations.js";
import { getPlayerTargetQuarterCount, targetQuarterNumbers } from "./calculations/player-quarter-calculations.js?v=20261019-participation-target-q-v1";
import { DEFAULT_QUARTER_DURATION_MINUTES, averagePlayerPlayingTime, createTemporaryPlayer, currentPlayersAt, dedupeSubstitutions, duplicateSubstitutionIds, formatClock, formatCompactRemainingTime, gamePlayingTime, parseCompactRemainingTime, participationRequired, playerHasPlayingTime, playerPlayingTime, quarterDurationSeconds, quarterParticipation, sameSubstitution, sortSubstitutions, validateQuarterParticipation } from "./calculations/participation-calculations.js?v=20260916-substitution-dedupe-v1";
import { ALL_FILTER_VALUE, UNSET_FILTER_VALUE, resolveOpponentTeam, opponentRankForGame, getOpponentCategoryOptions, getOpponentRankOptions, filterByOpponentFilterRange, filterByRegisteredGameCategory, filterByAggregationCondition } from "./calculations/game-filter-calculations.js?v=20260916-current-opponent-rank-v1";
import { detailStatsActionBar, planQuarterStatsDeletion, renderDetailAtTop, saveStatsAndReturnToTop } from "./ui/detail-stats-actions.js?v=20261224-team-game-detail-v1";
import { SHOT_AREAS, SHOT_TYPES, SHOT_AREA_ORDER, SHOT_TYPE_ORDER, SHOT_COURT_SIZE, allowedShotTypes, createShot, shotTotals, shotReceivedFoulCount, detailedShotTotals, collectShots, filterShots, aggregateShots, legacyShotSlots, isLegacyShotBreakdownTarget, createLegacyBreakdownShots, detectShotArea, shotAreaForRecord, normalizedShotType, normalizeShot, countsAsFieldGoalAttempt, shotSequence } from "./calculations/shot-calculations.js?v=20260822-foul-stats-v2";
import { SHOT_ANALYSIS_AREA_SHORTCUTS, filterShotsBySelections, shotAnalysisAreaIds, filterCourtShots } from "./calculations/shot-analysis-calculations.js?v=20261015-team-court-state-v2";
import { TOURNAMENT_2026_HYOGO_U15_MEN, TEAMS_2026_HYOGO_U15_MEN, normalizeImportedTeamName } from "./data/2026-hyogo-u15-men.js";
import { TOURNAMENT_2026_OSAKA_U15_MEN, TEAMS_2026_OSAKA_U15_MEN, MATCHES_2026_OSAKA_U15_MEN } from "./data/2026-osaka-u15-men.js";
import { TOURNAMENT_2026_OKAYAMA_U15_MEN, TEAMS_2026_OKAYAMA_U15_MEN } from "./data/2026-okayama-u15-men.js";
import { TOURNAMENT_2026_NARA_U15_MEN, TEAMS_2026_NARA_U15_MEN, MATCHES_2026_NARA_U15_MEN } from "./data/2026-nara-u15-men.js";
import { TOURNAMENT_2025_NARA_JHS_CHAMPIONSHIP_MEN, TEAMS_2025_NARA_JHS_CHAMPIONSHIP_MEN, TOURNAMENT_2025_NARA_JHS_SOUTAI_MEN, TEAMS_2025_NARA_JHS_SOUTAI_MEN, TOURNAMENT_2025_NARA_JHS_ROOKIES_MEN, TEAMS_2025_NARA_JHS_ROOKIES_MEN, TOURNAMENT_2025_NARA_JR_WINTER_MEN, TEAMS_2025_NARA_JR_WINTER_MEN, TOURNAMENT_2025_NARA_CLUB_CHAMPIONSHIP_MEN, TEAMS_2025_NARA_CLUB_CHAMPIONSHIP_MEN, TOURNAMENT_2026_NARA_JHS_SOUTAI_MEN, TEAMS_2026_NARA_JHS_SOUTAI_MEN } from "./data/2025-2026-nara-history-men.js?v=20260916-nara-history-v1";
import { TOURNAMENT_2025_HYOGO_JR_WINTER_MEN, TEAMS_2025_HYOGO_JR_WINTER_MEN, HYOGO_OPPONENT_TEAM_MERGES, HYOGO_IMPORT_CANONICAL_NAMES } from "./data/2025-hyogo-jr-winter-men.js?v=20260819-u14-merge-v1";
import { TOURNAMENT_2025_CBG_HYOGO_MEN, TEAMS_2025_CBG_HYOGO_MEN, MATCHES_2025_CBG_HYOGO_MEN, CBG_CANONICAL_NAMES, normalizeCbgTeamIdentity } from "./data/2025-cbg-hyogo-men.js?v=20260819-v2";
import { TOURNAMENT_2026_CBG_HYOGO_MEN, TEAMS_2026_CBG_HYOGO_MEN, QUARTERFINALS_2026_CBG_HYOGO_MEN, MATCHES_2026_CBG_HYOGO_FINAL_MEN } from "./data/2026-cbg-hyogo-men.js?v=20260930-cbg-final-v6";
import { TOURNAMENT_2026_WAKAYAMA_U15_MEN, TEAMS_2026_WAKAYAMA_U15_MEN, MATCHES_2026_WAKAYAMA_U15_MEN } from "./data/2026-wakayama-u15-men.js";
import { TOURNAMENT_2025_WAKAYAMA_JHS_CHAMPIONSHIP_MEN, TEAMS_2025_WAKAYAMA_JHS_CHAMPIONSHIP_MEN, TOURNAMENT_2025_WAKAYAMA_JHS_SOUTAI_MEN, TEAMS_2025_WAKAYAMA_JHS_SOUTAI_MEN, TOURNAMENT_2025_WAKAYAMA_JHS_ROOKIES_MEN, TEAMS_2025_WAKAYAMA_JHS_ROOKIES_MEN, TOURNAMENT_2025_WAKAYAMA_JR_WINTER_MEN, TEAMS_2025_WAKAYAMA_JR_WINTER_MEN, TOURNAMENT_2025_WAKAYAMA_JUNIOR_CLUB_MEN, TEAMS_2025_WAKAYAMA_JUNIOR_CLUB_MEN, TOURNAMENT_2026_WAKAYAMA_JHS_CHAMPIONSHIP_MEN, TEAMS_2026_WAKAYAMA_JHS_CHAMPIONSHIP_MEN, TOURNAMENT_2026_WAKAYAMA_JHS_SOUTAI_MEN, TEAMS_2026_WAKAYAMA_JHS_SOUTAI_MEN } from "./data/2025-2026-wakayama-history-men.js?v=20260915-wakayama-history-v3";
import { TOURNAMENT_2026_SHIGA_U15_MEN, TEAMS_2026_SHIGA_U15_MEN, MATCHES_2026_SHIGA_U15_MEN } from "./data/2026-shiga-u15-men.js";
import { TOURNAMENT_2025_SHIGA_JHS_SPRING_ZONES_MEN, TEAMS_2025_SHIGA_JHS_SPRING_ZONES_MEN, TOURNAMENT_2025_SHIGA_JHS_SOUTAI_MEN, TEAMS_2025_SHIGA_JHS_SOUTAI_MEN, TOURNAMENT_2025_SHIGA_JHS_ROOKIES_ZONES_MEN, TEAMS_2025_SHIGA_JHS_ROOKIES_ZONES_MEN, TOURNAMENT_2025_SHIGA_U15_CHAMPIONSHIP_MEN, TEAMS_2025_SHIGA_U15_CHAMPIONSHIP_MEN, TOURNAMENT_2025_SHIGA_JUNIOR_CHAMPIONSHIP_MEN, TEAMS_2025_SHIGA_JUNIOR_CHAMPIONSHIP_MEN, TOURNAMENT_2026_SHIGA_JHS_SPRING_ZONES_MEN, TEAMS_2026_SHIGA_JHS_SPRING_ZONES_MEN, TOURNAMENT_2026_SHIGA_JHS_SOUTAI_MEN, TEAMS_2026_SHIGA_JHS_SOUTAI_MEN } from "./data/2025-2026-shiga-history-men.js?v=20260916-shiga-history-v1";
import { TOURNAMENT_2026_KYOTO_U15_MEN, TEAMS_2026_KYOTO_U15_MEN, MATCHES_2026_KYOTO_U15_MEN } from "./data/2026-kyoto-u15-men.js";
import { TOURNAMENT_2025_KYOTO_JHS_SOUTAI_MEN, TEAMS_2025_KYOTO_JHS_SOUTAI_MEN, TOURNAMENT_2025_KYOTO_JR_WINTER_MEN, TEAMS_2025_KYOTO_JR_WINTER_MEN, TOURNAMENT_2025_KYOTO_ROOKIES_SCHOOL_QUALIFIER_MEN, TEAMS_2025_KYOTO_ROOKIES_SCHOOL_QUALIFIER_MEN, TOURNAMENT_2025_KYOTO_ROOKIES_CLUB_QUALIFIER_MEN, TEAMS_2025_KYOTO_ROOKIES_CLUB_QUALIFIER_MEN, TOURNAMENT_2025_KYOTO_ROOKIES_FINAL_MEN, TEAMS_2025_KYOTO_ROOKIES_FINAL_MEN, TOURNAMENT_2026_KYOTO_JHS_SOUTAI_MEN, TEAMS_2026_KYOTO_JHS_SOUTAI_MEN } from "./data/2025-2026-kyoto-history-men.js?v=20260916-kyoto-history-v2";
import { TOURNAMENT_2026_KINKI_U15_MEN, TEAMS_2026_KINKI_U15_MEN, MATCHES_2026_KINKI_U15_MEN } from "./data/2026-kinki-u15-men.js";
import { TOURNAMENT_2026_ALL_JAPAN_JHS_MEN, TEAMS_2026_ALL_JAPAN_JHS_MEN, TOURNAMENT_2025_ALL_JAPAN_JHS_MEN, TEAMS_2025_ALL_JAPAN_JHS_MEN, TOURNAMENT_2025_JR_WINTER_CUP_MEN, TEAMS_2025_JR_WINTER_CUP_MEN, TOURNAMENT_2025_U15_CBG_MEN, TEAMS_2025_U15_CBG_MEN } from "./data/2025-2026-national-history-men.js?v=20260916-national-history-v1";
import { TOURNAMENT_2025_OSAKA_JR_WINTER_CUP_MEN, TEAMS_2025_OSAKA_JR_WINTER_CUP_MEN, OSAKA_2025_DUPLICATE_TEAM_MERGES } from "./data/2025-osaka-jr-winter-cup-men.js";
import { TOURNAMENT_2025_OSAKA_CLUB_CUP_MEN, TEAMS_2025_OSAKA_CLUB_CUP_MEN, TOURNAMENT_2025_OSAKA_JUNIOR_CHAMPIONSHIP_MEN, TEAMS_2025_OSAKA_JUNIOR_CHAMPIONSHIP_MEN } from "./data/2025-osaka-history-men.js?v=20260915-osaka-history-v1";
import { TOURNAMENT_2025_HYOGO_JHS_SOUTAI_MEN, TEAMS_2025_HYOGO_JHS_SOUTAI_MEN, TOURNAMENT_2025_HYOGO_JHS_ROOKIES_MEN, TEAMS_2025_HYOGO_JHS_ROOKIES_MEN } from "./data/2025-hyogo-history-men.js?v=20260915-hyogo-history-v1";
import { TOURNAMENT_2026_HYOGO_JHS_SOUTAI_MEN, TEAMS_2026_HYOGO_JHS_SOUTAI_MEN } from "./data/2026-hyogo-history-men.js?v=20260915-hyogo-2026-history-v1";
import { findDuplicateHistoricalResultSet, findDuplicateHistoricalTournament, findExistingHistoricalPlacement, findSimilarHistoricalTeamCandidates } from "./calculations/historical-import-calculations.js?v=20260915-osaka-history-v3";
import { findImportedTeamMatch, findExistingTournamentTeam, normalizeTeamNameForMatching, normalizeTournamentNameForMatching } from "./calculations/team-name-matching.js";
import { registeredTournamentNames, officialGameSelection, gameTypeFields, exchangeMatchTournamentBackfill, exchangeMatchTournamentCleanup, tournamentNameForGame, selectedTournamentName } from "./calculations/game-registration-calculations.js?v=20261123-exchange-name-cleanup-v1";
import { buildStandaloneTournament, findDuplicateStandaloneTournament } from "./calculations/tournament-registration-calculations.js?v=20261117-v1";
import { tournamentSeasonId, commitTournamentEdit } from "./calculations/tournament-edit-calculations.js?v=20261118-v1";
import { KINKI_2026_EVENTS, planKinki2026Results, applyKinki2026Results } from './core/verified-kinki-import.js?v=20261130-jwc-review-v1';
const quickInputStyles=document.createElement('link');quickInputStyles.rel='stylesheet';quickInputStyles.href='./styles/quick-input.css?v=20260908-quarter-session-v1';document.head.appendChild(quickInputStyles);
if('serviceWorker' in navigator && !location.pathname.includes('/tests/'))navigator.serviceWorker.register('./service-worker.js?v=20261228-tournament-tree-v1').catch(error=>console.warn('Service worker registration failed',error));
installOfflineSyncListeners();
const nav=[['home','ホーム'],['players','選手'],['opponentTeams','対戦チーム'],['games','試合'],['stats','分析'],['team','チーム'],['settings','設定']];
const navIcons={home:'home',players:'person',opponentTeams:'shield',games:'edit_note',stats:'bar_chart',team:'groups',settings:'settings'};
const $=s=>document.querySelector(s); const uid=()=>crypto.randomUUID();
const PLAYER_CATEGORIES=['U15','U14','U13','その他'];
const PLAYER_CATEGORY_RANK={U15:1,U14:2,U13:3,'その他':4};
function playerCategory(p={}){const c=p?.category||p?.grade||'その他';return PLAYER_CATEGORIES.includes(c)?c:'その他'}
function playerNumberValue(value){const m=String(value??'').match(/\d+/);return m?Number(m[0]):999999}
function sortPlayersByCategoryAndNumber(players=[]){return [...players].sort((a,b)=>(PLAYER_CATEGORY_RANK[playerCategory(a)]??4)-(PLAYER_CATEGORY_RANK[playerCategory(b)]??4)||playerNumberValue(a.number)-playerNumberValue(b.number)||String(a.name||'').localeCompare(String(b.name||''),'ja'))}
function sortOpponentTeamsForSelect(teams=[]){const alpha=new Intl.Collator('en',{numeric:true,sensitivity:'base'}),japanese=new Intl.Collator('ja',{numeric:true,sensitivity:'base'}),group=name=>/^[A-Za-z0-9]/.test(String(name||'').normalize('NFKC').trim())?0:1;return [...teams].sort((a,b)=>{const aName=String(a.teamName||''),bName=String(b.teamName||''),difference=group(aName)-group(bName);return difference||(group(aName)===0?alpha:japanese).compare(aName,bName)})}
function normalizeGameDate(value=''){const s=String(value||'').trim();const jp=s.match(/(\d{4})\D+(\d{1,2})\D+(\d{1,2})/);if(jp)return `${jp[1]}-${jp[2].padStart(2,'0')}-${jp[3].padStart(2,'0')}`;const m=s.replaceAll('/','-').match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);return m?`${m[1]}-${m[2].padStart(2,'0')}-${m[3].padStart(2,'0')}`:s}
function sameDateOrderValue(g={}){const same=Number(g.sameDateOrder);if(Number.isFinite(same))return same;const old=Number(g.sortOrder);return Number.isFinite(old)?old:Number.MAX_SAFE_INTEGER}
function createdOrderValue(g={}){if(g.createdAt?.seconds)return Number(g.createdAt.seconds);const t=Date.parse(g.createdAt||g.updatedAt||'');return Number.isFinite(t)?t:0}
function sortGamesByDateAndSameDateOrder(games=[],direction=state.gameSortDirection){const dateDirection=direction==='asc'?1:-1;return [...games].sort((a,b)=>{const da=normalizeGameDate(a.date||a.gameDate),db=normalizeGameDate(b.date||b.gameDate);if(da!==db)return da>db?dateDirection:-dateDirection;const oa=sameDateOrderValue(a),ob=sameDateOrderValue(b);if(oa!==ob)return oa-ob;const ca=createdOrderValue(a),cb=createdOrderValue(b);if(ca!==cb)return ca-cb;return String(a.id||'').localeCompare(String(b.id||''))})}
function selectedSeason(){return state.seasons.find(item=>item.id===state.selectedSeasonId)||state.seasons.find(item=>item.id===state.activeSeasonId)||normalizeSeason(DEFAULT_SEASONS[1])}
function refreshSeasonScope(){state.games=sortGamesByDateAndSameDateOrder(scopedGameRows(state.allGames,state.selectedSeasonId).map(game=>{const order=pendingGameSortOrders.get(game.id);return order===undefined?game:{...game,sameDateOrder:order}}));const memberships=new Map(state.playerSeasons.filter(item=>item.seasonId===state.selectedSeasonId).map(item=>[item.playerId,item]));state.players=sortPlayersByCategoryAndNumber(state.allPlayers.map(item=>playerForSeason(item,memberships.get(item.id))).filter(item=>item.active!==false));if(!state.players.some(item=>item.id===state.lastPlayerId))state.lastPlayerId=state.players[0]?.id||''}
function seasonOptions(includeAll=false){const options=[...state.seasons].sort((a,b)=>b.sortOrder-a.sortOrder).map(item=>`<option value="${item.id}" ${item.id===state.selectedSeasonId?'selected':''}>${escapeHtml(item.name)}${item.id===state.activeSeasonId?'　現在':''}</option>`).join('');return `${includeAll?`<option value="${ALL_SEASONS_ID}" ${state.selectedSeasonId===ALL_SEASONS_ID?'selected':''}>全世代</option>`:''}${options}`}
function seasonSwitcher(){const season=selectedSeason(),past=state.selectedSeasonId!==state.activeSeasonId&&state.selectedSeasonId!==ALL_SEASONS_ID;return `<div class="season-switcher ${past?'past':''}"><label><span>世代：</span><select id="globalSeasonSelect">${seasonOptions(true)}</select></label>${past?`<small>過去世代：${escapeHtml(season.name)}</small>`:''}</div>`}
function bindSeasonSwitcher(){const select=$('#globalSeasonSelect');if(select)select.onchange=event=>{state.selectedSeasonId=event.target.value;setSelectedSeasonId(state.selectedSeasonId);state.targetId='';state.teamTargetId='';state.analysisReturn=null;state.teamReturn=null;ensureSeasonSync();refreshSeasonScope();render()}}
function toast(t){const el=$('#toast');el.textContent=t;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),1800)}
let analysisValueMode='total';
function activateNavigationTab(tab){
  if(!nav.some(([key])=>key===tab))return;
  const active=document.activeElement;
  if(active?.matches('input, select, textarea, [contenteditable=true]'))active.blur();
  resetNavigationViewState(state,tab);
  if(tab==='stats')analysisValueMode='total';
  if(tab==='opponentTeams'){
    opponentTeamSearch='';
    opponentPrefectureFilter='';
    opponentTeamSort='name';
    opponentTeamTypeFilter='all';
    void loadOpponentTournamentMasters().catch(error=>console.warn('Official tournament masters unavailable',error));
  }
  activeDayPicker='';
  activePeriodPicker={scope:'',field:''};
  if(['opponentTeams','games','stats','team'].includes(tab))ensureOpponentTeamsSync();
  ensureDataForView();
  render();
  requestAnimationFrame(()=>window.scrollTo({top:0,left:0,behavior:'auto'}));
}
function navRender(){for(const id of ['pcNav','mobileNav']){const n=$('#'+id);n.innerHTML=nav.map(([k,v])=>`<button class="${(state.tab===k||(k==='opponentTeams'&&['opponentTournaments','opponentTeamDetail'].includes(state.tab)))?'active':''}" data-tab="${k}"><span class="material-symbols-outlined">${navIcons[k]}</span><span>${v}</span></button>`).join('');n.querySelectorAll('button').forEach(b=>b.onclick=()=>activateNavigationTab(b.dataset.tab))}}
const firestoreListeners=createListenerRegistry(),statsSources=new Map(),statsSignatures=new Map(),statsInitialKeys=new Set(),pendingSummaryPlayers=new Set(),pendingPublicGameSummaryIds=new Set();let serverGames=[];let subscribedSeasonId='',statsSeasonId='',homeSummaryKey='',summaryRefreshTimer=null,gamesSnapshotReady=false,gamesSnapshotAuthoritative=false,publicGameSummarySeasonId='',publicGameSummarySnapshotReady=false,publicGameSummaryRefreshTimer=null;const desiredStatsKeys=new Set(),confirmedStatsKeys=new Set();let homeSummaryCandidate=null,homeRepairRequested=false;if(!Array.isArray(state.publicGameSummaries))state.publicGameSummaries=[];
function scopedCollection(name,seasonId){return seasonId===ALL_SEASONS_ID?collection(db,name):name==='games'?query(collection(db,name),where('seasonId','in',[seasonId,ALL_SEASONS_ID])):query(collection(db,name),where('seasonId','==',seasonId))}
function statBucket(id){let hash=0;for(const char of String(id))hash=(hash*31+char.charCodeAt(0))>>>0;return hash%16}
function statsReady(){return desiredStatsKeys.size>0&&[...desiredStatsKeys].every(key=>statsSources.has(key))}
function fullStatsConfirmed(){return gamesSnapshotAuthoritative&&statsReady()&&[...desiredStatsKeys].every(key=>confirmedStatsKeys.has(key))&&statsSignatures.size===desiredStatsKeys.size&&serverGames.every(game=>[...statsSignatures.values()].some(signature=>signature.split('|').includes(game.id)))}
function summarySeasons(){return state.selectedSeasonId===ALL_SEASONS_ID?state.seasons.map(season=>season.id):[state.selectedSeasonId||state.activeSeasonId||DEFAULT_SEASON_ID]}
function mergedServerStats(){return [...new Map([...statsSources.values()].flat().map(item=>[item.id,item])).values()]}
async function writeHomeSummary(playerId,seasonId){const summary=buildPlayerSeasonSummary({seasonId,playerId,games:serverGames,stats:mergedServerStats()});await setDoc(doc(db,'playerSeasonSummaries',playerSeasonSummaryId(seasonId,playerId)),{...summary,updatedAt:serverTimestamp()})}
async function writePublicGameSummary(gameId){const game=serverGames.find(item=>item.id===gameId),ref=doc(db,'publicGameSummaries',gameId);if(!game){await deleteDoc(ref);return true}if(!statsReady())return false;const summary=buildPublicGameSummary({...game,seasonId:effectiveSeasonId(game)},mergedServerStats().filter(stat=>stat.gameId===gameId));await setDoc(ref,{...summary,updatedAt:serverTimestamp()},{merge:true});return true}
function queuePublicGameSummaryRefresh(gameIds=[]){if(!state.user)return;for(const id of gameIds)if(id)pendingPublicGameSummaryIds.add(id);if(!pendingPublicGameSummaryIds.size||!fullStatsConfirmed())return;clearTimeout(publicGameSummaryRefreshTimer);const season=statsSeasonId;publicGameSummaryRefreshTimer=setTimeout(async()=>{if(!state.user||season!==statsSeasonId||!fullStatsConfirmed())return;const ids=[...pendingPublicGameSummaryIds];for(const gameId of ids){if(season!==statsSeasonId||!fullStatsConfirmed())break;try{pendingPublicGameSummaryIds.delete(gameId);if(!await writePublicGameSummary(gameId))pendingPublicGameSummaryIds.add(gameId)}catch(error){pendingPublicGameSummaryIds.add(gameId);console.error('Public game summary refresh failed',error)}}},600)}
function queueHomeSummaryRefresh(playerIds=state.players.map(player=>player.id)){if(!state.user)return;for(const id of playerIds)if(id)pendingSummaryPlayers.add(id);if(!pendingSummaryPlayers.size||!fullStatsConfirmed())return;clearTimeout(summaryRefreshTimer);const season=statsSeasonId;summaryRefreshTimer=setTimeout(async()=>{if(!state.user||season!==statsSeasonId||!fullStatsConfirmed())return;const ids=[...pendingSummaryPlayers];for(const playerId of ids){if(season!==statsSeasonId||!fullStatsConfirmed())break;try{pendingSummaryPlayers.delete(playerId);for(const seasonId of summarySeasons())await writeHomeSummary(playerId,seasonId)}catch(error){pendingSummaryPlayers.add(playerId);homeRepairRequested=false;console.error('Home summary refresh failed',error)}}},350)}
let statsRebuildScheduled=false;
function rebuildStatsNow(){state.stats=receiveHistoryDocuments('stats',[...new Map([...statsSources.values()].flat().map(item=>[item.id,item])).values()]);refreshSeasonScope();refreshLatestLocalHistory();render()}
function rebuildStats(){if(statsRebuildScheduled)return;statsRebuildScheduled=true;queueMicrotask(()=>{statsRebuildScheduled=false;rebuildStatsNow()})}
function ensureStatsSync(gameIds,seasonId){if(statsSeasonId!==seasonId){for(const key of firestoreListeners.keys().filter(key=>key.startsWith('stats:')))firestoreListeners.remove(key);statsSources.clear();statsSignatures.clear();statsInitialKeys.clear();confirmedStatsKeys.clear();pendingSummaryPlayers.clear();pendingPublicGameSummaryIds.clear();clearTimeout(summaryRefreshTimer);clearTimeout(publicGameSummaryRefreshTimer);statsSeasonId=seasonId;state.stats=[]}const groups=new Map();for(const id of gameIds){const bucket=statBucket(id);if(!groups.has(bucket))groups.set(bucket,[]);groups.get(bucket).push(id)}const desired=new Set();for(const [bucket,ids] of groups){ids.sort();for(let offset=0;offset<ids.length;offset+=30){const part=ids.slice(offset,offset+30),key=`stats:${bucket}:${offset/30}`,signature=part.join('|');desired.add(key);if(statsSignatures.get(key)===signature)continue;firestoreListeners.remove(key);statsSources.delete(key);statsInitialKeys.delete(key);confirmedStatsKeys.delete(key);statsSignatures.set(key,signature);firestoreListeners.set(key,()=>onSnapshot(query(collection(db,'stats'),where('gameId','in',part)),{includeMetadataChanges:true},s=>{if(statsSeasonId!==seasonId||statsSignatures.get(key)!==signature)return;const initial=!statsInitialKeys.has(key),changes=initial?[]:s.docChanges(),changed=changes.map(change=>change.doc.data().playerId).filter(Boolean),changedGames=changes.map(change=>change.doc.data().gameId).filter(Boolean);statsInitialKeys.add(key);statsSources.set(key,s.docs.map(d=>({id:d.id,...d.data()})));if(confirmedSnapshot(s))confirmedStatsKeys.add(key);else confirmedStatsKeys.delete(key);if(!initial||statsReady())rebuildStats();if(changed.length)queueHomeSummaryRefresh(changed);if(changedGames.length)queuePublicGameSummaryRefresh(changedGames);if(fullStatsConfirmed()){queueHomeSummaryRefresh([]);queuePublicGameSummaryRefresh([]);if(state.tab==='home'&&!state.homeSummary&&!homeRepairRequested&&state.lastPlayerId&&state.user){homeRepairRequested=true;queueHomeSummaryRefresh([state.lastPlayerId])}}},error=>{confirmedStatsKeys.delete(key);statsSignatures.delete(key);firestoreListeners.remove(key);console.warn('Stats listener failed',error)}))}}for(const key of firestoreListeners.keys().filter(key=>key.startsWith('stats:')&&!desired.has(key))){firestoreListeners.remove(key);statsSources.delete(key);statsSignatures.delete(key);statsInitialKeys.delete(key);confirmedStatsKeys.delete(key)}desiredStatsKeys.clear();for(const key of desired)desiredStatsKeys.add(key);if(!desired.size)rebuildStatsNow()}
function applyHomeSummary(seasonId){const valid=homeSummaryCandidate&&homeSummaryCandidate.schemaVersion===PLAYER_SEASON_SUMMARY_SCHEMA_VERSION;state.homeSummary=valid&&(!gamesSnapshotReady||homeSummaryIsFresh(homeSummaryCandidate,serverGames,PLAYER_SEASON_SUMMARY_SCHEMA_VERSION))?homeSummaryCandidate:null;if(state.homeSummary){homeRepairRequested=false;ensureStatsSync([],seasonId)}else if(gamesSnapshotReady)ensureStatsSync(state.allGames.map(game=>game.id),seasonId)}
function ensureHomeSummarySync(){if(state.tab!=='home'){firestoreListeners.remove('homeSummary');homeSummaryKey='';homeSummaryCandidate=null;state.homeSummary=null;return}const seasonId=state.selectedSeasonId||state.activeSeasonId||DEFAULT_SEASON_ID,playerId=state.lastPlayerId;if(!playerId||seasonId===ALL_SEASONS_ID){state.homeSummary=null;ensureStatsSync(state.allGames.map(game=>game.id),seasonId);return}const key=playerSeasonSummaryId(seasonId,playerId);if(homeSummaryKey===key){applyHomeSummary(seasonId);return}firestoreListeners.remove('homeSummary');homeSummaryKey=key;homeSummaryCandidate=null;homeRepairRequested=false;state.homeSummary=null;firestoreListeners.set('homeSummary',()=>onSnapshot(doc(db,'playerSeasonSummaries',key),snapshot=>{if(homeSummaryKey!==key||state.tab!=='home')return;homeSummaryCandidate=snapshot.exists()?{id:snapshot.id,...snapshot.data()}:null;applyHomeSummary(seasonId);render()},error=>{if(homeSummaryKey!==key)return;console.warn('Home summary listener failed',error);homeSummaryCandidate=null;homeSummaryKey='';firestoreListeners.remove('homeSummary');state.homeSummary=null;ensureStatsSync(state.allGames.map(game=>game.id),seasonId);render()}))}
function publicGameSummaryCoverageReady(){return publicGameSummarySnapshotReady&&stalePublicGameIds(state.games,state.publicGameSummaries,PUBLIC_GAME_SUMMARY_SCHEMA_VERSION).length===0}
function ensurePublicGameSummariesSync(seasonId){if(publicGameSummarySeasonId!==seasonId){firestoreListeners.remove('publicGameSummaries');publicGameSummarySeasonId=seasonId;publicGameSummarySnapshotReady=false;state.publicGameSummaries=[]}firestoreListeners.set('publicGameSummaries',()=>onSnapshot(scopedCollection('publicGameSummaries',seasonId),snapshot=>{state.publicGameSummaries=snapshot.docs.map(item=>({id:item.id,...item.data()}));publicGameSummarySnapshotReady=true;ensureDataForView();render()}))}
function releasePublicGameSummaries(){firestoreListeners.remove('publicGameSummaries');publicGameSummarySeasonId='';publicGameSummarySnapshotReady=false;state.publicGameSummaries=[]}
function ensureDataForView(){const seasonId=state.selectedSeasonId||state.activeSeasonId||DEFAULT_SEASON_ID;if(state.tab==='home'){releasePublicGameSummaries();ensureHomeSummarySync();return}firestoreListeners.remove('homeSummary');homeSummaryKey='';homeSummaryCandidate=null;homeRepairRequested=false;state.homeSummary=null;if(state.tab==='games'){if(state.user){releasePublicGameSummaries();ensureStatsSync(state.allGames.map(game=>game.id),seasonId);return}ensurePublicGameSummariesSync(seasonId);if(!publicGameSummarySnapshotReady)return;if(publicGameSummaryCoverageReady())ensureStatsSync([],seasonId);else ensureStatsSync(stalePublicGameIds(state.allGames,state.publicGameSummaries,PUBLIC_GAME_SUMMARY_SCHEMA_VERSION),seasonId);return}if(state.tab==='gameDetail'){if(!state.user&&state.selectedGameId)ensureStatsSync([state.selectedGameId],seasonId);else if(state.user)ensureStatsSync(state.allGames.map(game=>game.id),seasonId);return}if(['stats','team'].includes(state.tab)){releasePublicGameSummaries();ensureStatsSync(state.allGames.map(game=>game.id),seasonId);return}if(state.tab==='settings')return;releasePublicGameSummaries();ensureStatsSync([],seasonId)}
function pruneStatsToLoadedGames(){const validGameIds=new Set(state.allGames.map(game=>game.id));state.stats=state.stats.filter(stat=>validGameIds.has(stat.gameId));for(const [key,rows] of statsSources)statsSources.set(key,rows.filter(stat=>validGameIds.has(stat.gameId)))}
async function reconcileLoadedAuthoritativeGames(seasonId){const reconciliation=await reconcileAuthoritativeGames(serverGames,{seasonId,allSeasonsId:ALL_SEASONS_ID});state.allGames=scopedGameRows(receiveHistoryDocuments('games',serverGames),seasonId);if(reconciliation.discarded)pruneStatsToLoadedGames();refreshSeasonScope();return reconciliation}
function ensureSeasonSync(){const seasonId=state.selectedSeasonId||state.activeSeasonId||DEFAULT_SEASON_ID;if(subscribedSeasonId===seasonId&&firestoreListeners.keys().includes('games'))return;for(const key of ['playerSeasons','games'])firestoreListeners.remove(key);subscribedSeasonId=seasonId;gamesSnapshotReady=false;gamesSnapshotAuthoritative=false;serverGames=[];state.playerSeasons=[];state.allGames=[];ensureStatsSync([],seasonId);firestoreListeners.set('playerSeasons',()=>onSnapshot(scopedCollection('playerSeasons',seasonId),s=>{state.playerSeasons=s.docs.map(d=>({id:d.id,...d.data()}));refreshSeasonScope();ensureDataForView();render()}));firestoreListeners.set('games',()=>onSnapshot(scopedCollection('games',seasonId),{includeMetadataChanges:true},async s=>{if(subscribedSeasonId!==seasonId)return;const previousServerGames=serverGames,gameChanges=gamesSnapshotReady?s.docChanges():[];gamesSnapshotReady=true;gamesSnapshotAuthoritative=confirmedSnapshot(s);const rawGames=s.docs.map(d=>({id:d.id,...d.data()}));legacySeasonGames=rawGames.filter(g=>g.seasonId===ALL_SEASONS_ID&&seasonIdFromGameDate(g.date||g.gameDate));serverGames=scopedGameRows(rawGames,seasonId);const inScope=new Set([...previousServerGames,...serverGames].map(g=>g.id));const changedGames=gameChanges.filter(change=>inScope.has(change.doc.id));const changed=changedGames.length;if(confirmedSnapshot(s)){gamesSnapshotAuthoritative=true;await reconcileLoadedAuthoritativeGames(seasonId)}else{state.allGames=scopedGameRows(receiveHistoryDocuments('games',serverGames),seasonId);refreshSeasonScope()}if(subscribedSeasonId!==seasonId)return;globalThis.dispatchEvent?.(new CustomEvent('r32-games-snapshot-applied'));refreshLatestLocalHistory();ensureDataForView();if(changed){const plan=planHomeSummaryRefresh(previousServerGames,serverGames);if(plan.all)queueHomeSummaryRefresh();else if(plan.playerIds.length)queueHomeSummaryRefresh(plan.playerIds);queuePublicGameSummaryRefresh(changedGames.map(change=>change.doc.id))}if(fullStatsConfirmed()){queueHomeSummaryRefresh([]);queuePublicGameSummaryRefresh([])}if(confirmedSnapshot(s))gameReadStatus={state:'confirmed',seasonId,at:Date.now()};else gameReadStatus={state:'cache',seasonId};render()},error=>{if(subscribedSeasonId!==seasonId)return;gamesSnapshotAuthoritative=false;gameReadStatus={state:'error',seasonId,message:error.code||error.message};firestoreListeners.remove('games');console.warn('Games listener failed',error);render()}))}
let opponentTeamsRenderTimer=0;
function scheduleOpponentTeamsRender(){clearTimeout(opponentTeamsRenderTimer);opponentTeamsRenderTimer=setTimeout(()=>{opponentTeamsRenderTimer=0;render()},50)}
function ensureOpponentTeamsSync(){firestoreListeners.set('opponentTeams',()=>onSnapshot(collection(db,'opponentTeams'),s=>{state.opponentTeams=projectRecoveredOpponentTeams(s.docs.map(d=>{const team={...d.data(),id:d.id};const teamType=assignedOpponentTeamType(team);return teamType?{...team,teamType}:team}));scheduleOpponentTeamsRender()}))}
function sync(){firestoreListeners.set('seasons',()=>onSnapshot(collection(db,'seasons'),s=>{if(!s.empty)state.seasons=s.docs.map(d=>normalizeSeason({id:d.id,...d.data()}));render()}));firestoreListeners.set('settings',()=>onSnapshot(doc(db,'settings','app'),s=>{if(s.exists()){state.activeSeasonId=s.data().activeSeasonId||DEFAULT_SEASON_ID;if(!localStorage.getItem('r32_selected_season_id'))state.selectedSeasonId=state.activeSeasonId;ensureSeasonSync();refreshSeasonScope();render()}}));firestoreListeners.set('players',()=>onSnapshot(collection(db,'players'),s=>{state.allPlayers=s.docs.map(d=>({id:d.id,...d.data()}));refreshSeasonScope();render()}));ensureSeasonSync();if(['opponentTeams','games','stats','team'].includes(state.tab))ensureOpponentTeamsSync()}
window.runR32DataDiagnostics=()=>{const report=auditR32Data({games:state.allGames,players:state.allPlayers,stats:state.stats,opponentTeams:state.opponentTeams});console.group('R32 data diagnostics');console.table(report.counts);console.table(report.issues);console.groupEnd();return report};
window.r32FirestoreReadState=()=>({selectedSeasonId:state.selectedSeasonId,listeners:firestoreListeners.keys(),publicGameSummaryCoverageReady:publicGameSummaryCoverageReady(),loaded:{seasons:state.seasons.length,players:state.allPlayers.length,playerSeasons:state.playerSeasons.length,games:state.allGames.length,stats:state.stats.length,publicGameSummaries:state.publicGameSummaries.length,opponentTeams:state.opponentTeams.length}});
let latestSyncStatus={state:'idle',pending:0,online:true};
let gameReadStatus={state:'checking',seasonId:''},gameRefreshBusy=false,legacySeasonGames=[],seasonRepairBusy=false;
function gameReadStatusHtml(){const seasonId=state.selectedSeasonId||state.activeSeasonId||DEFAULT_SEASON_ID;const status=gameReadStatus.seasonId===seasonId?gameReadStatus.state:'checking';const label=gameRefreshBusy?'サーバー確認中…':status==='confirmed'?`サーバー確認済み・${state.games.length}試合`:status==='error'?'取得エラー（保存済みデータを表示中）':status==='cache'?'端末保存データを表示中':'サーバー確認中';const repair=state.user&&status==='confirmed'&&legacySeasonGames.length?`<button type="button" class="btn small ghost" id="repairLegacyGameSeasons" ${seasonRepairBusy?'disabled':''}>${seasonRepairBusy?'世代修正中…':`誤登録の世代を修正（${legacySeasonGames.length}件）`}</button>`:'';const time=status==='confirmed'&&gameReadStatus.at?` ${new Date(gameReadStatus.at).toLocaleTimeString('ja-JP',{hour:'2-digit',minute:'2-digit'})}`:'';return `<div class="row" style="flex-wrap:wrap;align-items:center;gap:8px"><span class="sub" id="gameReadStatusText" role="status">${escapeHtml(label+time)}</span>${repair}</div>`}
async function repairLegacyGameSeasons(){if(!state.user||seasonRepairBusy||!legacySeasonGames.length)return;if(!confirm('全世代として誤登録された試合を、試合日から正しい世代に修正します。得点・スタッツ・履歴は変更しません。'))return;seasonRepairBusy=true;render();let gamesFixed=0,statsFixed=0;try{const wrongGames=await getDocsFromServer(query(collection(db,'games'),where('seasonId','==',ALL_SEASONS_ID)));for(const item of wrongGames.docs){const candidate=item.data(),seasonId=seasonIdFromGameDate(candidate.date||candidate.gameDate);if(!seasonId)continue;const linked=await getDocsFromServer(query(collection(db,'stats'),where('gameId','==',item.id)));const refs=linked.docs.filter(s=>s.data().seasonId===ALL_SEASONS_ID||!s.data().seasonId).map(s=>s.ref);const result=await runTransaction(db,async tx=>{const current=await tx.get(item.ref);if(!current.exists()||current.data().seasonId!==ALL_SEASONS_ID||seasonIdFromGameDate(current.data().date||current.data().gameDate)!==seasonId)return {games:0,stats:0};const statSnapshots=await Promise.all(refs.map(ref=>tx.get(ref)));let n=0;for(const s of statSnapshots){if(!s.exists()||s.data().gameId!==item.id||(s.data().seasonId&&s.data().seasonId!==ALL_SEASONS_ID))continue;tx.update(s.ref,{seasonId});n++}tx.update(item.ref,{seasonId,updatedAt:serverTimestamp()});return {games:1,stats:n}});gamesFixed+=result.games;statsFixed+=result.stats}toast(`世代修正：試合${gamesFixed}件・スタッツ${statsFixed}件`);await refreshLatestGames()}catch(error){console.warn('Season repair failed',error);toast(`世代修正：試合${gamesFixed}件まで完了。${error.code||error.message||'通信エラー'}`)}finally{seasonRepairBusy=false;render()}}
async function refreshLatestGames(){if(gameRefreshBusy)return;const seasonId=state.selectedSeasonId||state.activeSeasonId||DEFAULT_SEASON_ID;gameRefreshBusy=true;render();try{const snapshot=await getDocsFromServer(scopedCollection('games',seasonId));if((state.selectedSeasonId||state.activeSeasonId||DEFAULT_SEASON_ID)!==seasonId)return;if(!confirmedSnapshot(snapshot))throw Error('サーバーの確定データを確認できません');const previous=serverGames,rawGames=snapshot.docs.map(d=>({id:d.id,...d.data()}));legacySeasonGames=rawGames.filter(g=>g.seasonId===ALL_SEASONS_ID&&seasonIdFromGameDate(g.date||g.gameDate));const rows=scopedGameRows(rawGames,seasonId);serverGames=rows;gamesSnapshotReady=true;gamesSnapshotAuthoritative=true;state.allGames=scopedGameRows(receiveHistoryDocuments('games',rows),seasonId);refreshSeasonScope();gameReadStatus={state:'confirmed',seasonId,at:Date.now()};ensureDataForView();const plan=planHomeSummaryRefresh(previous,rows);if(plan.all)queueHomeSummaryRefresh();else if(plan.playerIds.length)queueHomeSummaryRefresh(plan.playerIds);toast(`最新試合情報を取得しました（${state.games.length}試合）`)}catch(error){if((state.selectedSeasonId||state.activeSeasonId||DEFAULT_SEASON_ID)===seasonId){gameReadStatus={state:'error',seasonId,message:error.code||error.message};toast('サーバーから取得できません：'+(error.code||error.message||'通信エラー'))}console.warn('Manual games refresh failed',error)}finally{gameRefreshBusy=false;render()}}

let pendingManagerBusy=false;
function gameBulkSyncHtml(){const pending=Number(latestSyncStatus.pending)||0;if(!state.user||!pending)return '';const stateName=latestSyncStatus.state||'idle',offline=latestSyncStatus.online===false||stateName==='offline',syncing=stateName==='syncing';const label=syncing?`同期中… 残り ${pending}件`:offline?`未同期 ${pending}件（オフライン）`:`未同期 ${pending}件を一括同期`;return `<div class="mobile-list-action game-bulk-sync-action"><button type="button" class="btn ${offline?'ghost':''}" id="bulkSyncPending" ${syncing||offline?'disabled':''}>${label}</button></div>`}
function bindBulkSyncButton(){const button=$('#bulkSyncPending');if(button)button.onclick=bulkSyncPending}
function updateGameBulkSyncAction(){const host=$('#gameBulkSyncAction');if(!host)return;host.innerHTML=gameBulkSyncHtml();bindBulkSyncButton()}
async function nextUiPaint(){await new Promise(resolve=>requestAnimationFrame(()=>resolve()))}
async function bulkSyncPending(){const button=$('#bulkSyncPending');if(button){button.disabled=true;button.textContent='同期を開始しています…'}await nextUiPaint();try{const result=await confirmAllPendingSessions();if(result.pending)toast(`一括同期後も未同期が ${result.pending}件残っています`);else toast('未同期データをすべて同期しました')}catch(error){console.error(error);toast(error.message||'一括同期に失敗しました')}finally{updateGameBulkSyncAction()}}
function pendingManagerLiveText(){const pending=Number(latestSyncStatus.pending)||0,stateName=latestSyncStatus.state||'idle';if(pendingManagerBusy||stateName==='syncing')return `同期中… 残り ${pending}件`;if(stateName==='error')return `同期エラー・未同期 ${pending}件`;if(latestSyncStatus.online===false||stateName==='offline')return `オフライン・未同期 ${pending}件`;return pending?`未同期 ${pending}件`:'未同期データはありません。'}
function updatePendingManagerProgress(){const manager=document.querySelector('#modalRoot .pending-manager');if(!manager)return;const pending=Number(latestSyncStatus.pending)||0,syncing=pendingManagerBusy||latestSyncStatus.state==='syncing',offline=latestSyncStatus.online===false||latestSyncStatus.state==='offline';const count=manager.querySelector('[data-pending-count]');if(count)count.textContent=`${pending}件`;const live=manager.querySelector('#pendingManagerLiveStatus');if(live)live.textContent=pendingManagerLiveText();const all=manager.querySelector('#retryAllPending');if(all){all.disabled=syncing||offline;all.textContent=syncing?`同期中… 残り ${pending}件`:'すべて再同期'}manager.querySelectorAll('[data-retry-pending]').forEach(button=>button.disabled=syncing||offline);manager.querySelectorAll('[data-delete-pending],#refreshPendingManager').forEach(button=>button.disabled=syncing)}
async function startPendingManagerSync(button,action){pendingManagerBusy=true;if(button){button.disabled=true;button.textContent='同期を開始しています…'}updatePendingManagerProgress();await nextUiPaint();try{return await action()}finally{pendingManagerBusy=false}}
function bindPendingManagerAction(button,action){
  if(!button)return;
  let running=false,lastTouchAt=0;
  const invoke=async event=>{
    if(event?.type==='click'&&Date.now()-lastTouchAt<800)return;
    if(event?.type==='touchend'){lastTouchAt=Date.now();if(event.cancelable)event.preventDefault()}
    if(running||button.disabled)return;
    running=true;
    try{await action()}finally{running=false}
  };
  button.addEventListener('touchend',invoke,{passive:false});
  button.addEventListener('click',invoke);
}
function updateSyncStatusIndicators(ids=['cloudStatus','syncStatus','analysisSyncStatus']){
  const pending=Number(latestSyncStatus.pending)||0,stateName=latestSyncStatus.state||'idle',offline=latestSyncStatus.online===false||stateName==='offline',exceptional=offline||pending>0||stateName==='syncing'||stateName==='error',label=offline?`オフライン${pending?`・未同期 ${pending}件`:''}`:stateName==='syncing'?`同期中・残り ${pending}件`:stateName==='error'?`同期エラー・未同期 ${pending}件`:pending?`未同期 ${pending}件`:'';
  for(const id of ids){
    const element=$('#'+id);if(!element)continue;
    element.hidden=!exceptional;
    element.textContent=label;
    element.dataset.syncState=offline?'offline':stateName==='syncing'||stateName==='error'?stateName:pending?'pending':stateName;
    element.title=pending?'タップして未同期内容を確認':exceptional?'タップして同期を確認':'';
  }
}
function renderSyncStatus(detail={}){latestSyncStatus={...latestSyncStatus,...detail,pending:Number(detail.pending)||0};updateSyncStatusIndicators();updateGameBulkSyncAction();updatePendingManagerProgress()}
function pendingGameLabel(item){const game=state.allGames.find(game=>game.id===item.gameId)||state.games.find(game=>game.id===item.gameId);if(!game)return item.gameId?`試合ID: ${item.gameId}`:'試合情報なし';const opponent=game.opponent||game.opponentName||'対戦相手未設定',date=game.date||game.gameDate||'';return `${date?date+'　':''}vs ${opponent}`}
function pendingCreatedLabel(value){const date=new Date(Number(value)||0);return Number.isFinite(date.getTime())?date.toLocaleString('ja-JP',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit'}):'時刻不明'}
async function openPendingOperationManager(){
  if(!state.user){toast('ログインが必要です');return}
  let items;
  try{items=await listPendingOperations()}catch(error){console.error(error);toast(error.message||'未同期データを取得できません');return}
  const managerSyncing=pendingManagerBusy||latestSyncStatus.state==='syncing',managerOffline=latestSyncStatus.online===false||latestSyncStatus.state==='offline';
  const rows=items.length?items.map((item,index)=>`<div class="pending-action-card" data-pending-row="${item.id}"><div class="pending-action-head"><b>#${index+1} ${escapeHtml(item.summary)}</b><span class="pending-state pending-state-${escapeHtml(item.syncState)}">${escapeHtml(item.syncState)}</span></div><div class="pending-action-meta"><span>${escapeHtml(pendingGameLabel(item))}</span><span>${item.quarter?`${item.quarter}Q`:'Q情報なし'}・${escapeHtml(pendingCreatedLabel(item.createdAt))}</span></div><div class="pending-error-message"><b>同期できていない理由</b><span>${escapeHtml(item.reason)}</span></div>${item.technicalError&&item.technicalError!==item.reason?`<details class="pending-technical"><summary>詳細エラー</summary><code>${escapeHtml(item.technicalError)}</code></details>`:''}<div class="pending-action-extra"><span>試行回数: ${item.attempts}</span>${item.predecessorId?`<span>前の入力待ちあり</span>`:''}${item.ownerMissing?'<span>旧形式データ</span>':''}</div><div class="row pending-action-buttons"><button type="button" class="btn" data-retry-pending="${item.id}" ${managerSyncing||managerOffline?'disabled':''}>再同期</button><button type="button" class="btn danger" data-delete-pending="${item.id}" ${managerSyncing?'disabled':''}>削除</button></div></div>`).join(''):'<div class="pending-empty">未同期データはありません。</div>';
  modal(`<div class="pending-manager"><div class="pending-manager-head"><div><h2>未同期データ</h2><p class="sub">現在端末に残っている未同期アクションを確認できます。削除するとその入力は同期されません。</p></div><button type="button" class="btn ghost" id="closePendingManager">閉じる</button></div><div class="pending-manager-summary"><b data-pending-count>${items.length}件</b><span id="pendingManagerLiveStatus" aria-live="polite">${escapeHtml(pendingManagerLiveText())}</span></div><div class="pending-manager-actions">${items.length?`<button type="button" class="btn" id="retryAllPending" ${managerSyncing||managerOffline?'disabled':''}>${managerSyncing?`同期中… 残り ${Number(latestSyncStatus.pending)||items.length}件`:'すべて再同期'}</button>`:''}<button type="button" class="btn ghost" id="refreshPendingManager" ${managerSyncing?'disabled':''}>一覧更新</button></div><div class="pending-action-list">${rows}</div></div>`);
  $('#closePendingManager').onclick=closeModal;
  $('#refreshPendingManager').onclick=openPendingOperationManager;
  const all=$('#retryAllPending');bindPendingManagerAction(all,async()=>{try{const result=await startPendingManagerSync(all,()=>confirmAllPendingSessions());if(result.pending)toast(`一括同期後も未同期が ${result.pending}件残っています`);else toast('未同期データをすべて同期しました')}catch(error){console.error(error);toast(error.message||'一括同期に失敗しました')}finally{await openPendingOperationManager()}});
  document.querySelectorAll('[data-retry-pending]').forEach(button=>bindPendingManagerAction(button,async()=>{try{const result=await startPendingManagerSync(button,()=>retryPendingOperation(button.dataset.retryPending));if(result.synced)toast('同期しました');else toast(result.operation?.reason||'未同期のまま残っています')}catch(error){console.error(error);toast(error.message||'再同期に失敗しました')}finally{await openPendingOperationManager()}}));
  document.querySelectorAll('[data-delete-pending]').forEach(button=>bindPendingManagerAction(button,async()=>{const item=items.find(row=>row.id===button.dataset.deletePending);if(!item)return;if(!confirm(`${item.summary}を未同期キューから削除しますか？\n\n同期できていない理由：${item.reason}\n\nこの操作はサーバーへ反映されません。`))return;button.disabled=true;try{const result=await deletePendingOperation(item.id);toast(result.removed?'未同期入力を削除しました':'削除対象が見つかりませんでした')}catch(error){console.error(error);toast(error.message||'削除に失敗しました')}await openPendingOperationManager()}));
  updatePendingManagerProgress();
}
window.addEventListener('r32-sync-status',event=>renderSyncStatus(event.detail));
// Firestore reconnects its live listeners itself; retry only a failed/missing scoped subscription when returning online or to the foreground.
function resumeScopedReads(){if(!did)return;ensureSeasonSync();ensureDataForView()}
window.addEventListener('online',resumeScopedReads);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)resumeScopedReads()});
async function ensure20261228OfficialHandoff(){
  if(!state.user)return;
  const {ensureOfficialHandoffImport}=await import('./core/official-handoff-auto.js?v=20261228-auto-v1');
  const result=await ensureOfficialHandoffImport({db,auth});
  if(result.status==='verified'&&!result.skipped)toast('12月28日 公式大会結果を反映しました（新規試合 '+result.counts.createdGames+'件）');
}
async function ensure20261228JwcBracketSupplement(){
 if(!state.user)return;
 const {ensureJwcBracketSupplement}=await import('./core/jwc-bracket-supplement.js?v=20261228-official-only-v1');
 const result=await ensureJwcBracketSupplement({db,auth});
 if(result.status==='verified'&&!result.skipped){if(result.created)toast('公式トーナメント結果を補完しました（'+result.created+'試合）');tournamentBrowserState.loaded=false;if(state.tab==='opponentTournaments')void loadOpponentTournamentBrowser(true)}
}
async function ensure20261228RankRefresh(){
  if(!state.user)return;
  const {ensureTeamRankRefresh}=await import('./core/team-rank-refresh.js?v=20261228-current-rank-v3');
  const result=await ensureTeamRankRefresh({db,auth,syncGameRanks:syncGameOpponentRanksForTeams});
  if(result.status==='verified'&&!result.skipped)toast('全チームのランク・Power再計算完了（'+result.processed+'チーム）');
}
onAuthStateChanged(auth,async u=>{state.user=u; $('#pcLoginBtn').textContent=u?'ログアウト':'管理者としてログイン';await firestorePersistenceReady;await restoreLocalHistory(u).catch(error=>console.warn('Local history restore failed',error));syncOnce();if(u&&gamesSnapshotAuthoritative)await reconcileLoadedAuthoritativeGames(subscribedSeasonId||state.selectedSeasonId||state.activeSeasonId||DEFAULT_SEASON_ID);await initializeOfflineSync(u);ensureDataForView();render();if(u)void ensureExchangeMatchGameTypeBackfill().then(()=>ensureExchangeMatchTournamentCleanup()).catch(error=>{console.warn('Exchange match tournament cleanup failed',error);toast('交流戦の大会名一括修正に失敗しました。次回ログイン時に再試行します')});if(u)ensureAuditConsistencyMigration().catch(error=>console.warn('Audit consistency migration failed',error)).then(()=>ensure2026CbgHyogoFinalImport()).catch(error=>console.warn('2026 CBG Hyogo import failed',error)).then(()=>ensureHyogo2026JwcFinalImport()).catch(error=>{console.warn('Hyogo JWC final import failed',error);toast('兵庫JWC成績反映に失敗しました。設定から再実行できます')}).then(()=>ensureWakayama2026JwcFinalImport()).catch(error=>{console.warn('Wakayama JWC final import failed',error);toast('和歌山JWC成績反映に失敗しました。設定から再実行できます')}).then(()=>ensureKyoto2026JwcFinalImport()).catch(error=>{console.warn('Kyoto JWC final import failed',error);toast('京都JWC成績反映に失敗しました。設定から再実行できます')}).then(()=>ensureOsaka2026JwcFinalImport()).catch(error=>{console.warn('Osaka JWC final import failed',error);toast('大阪JWC成績反映に失敗しました。設定から再実行できます')}).then(()=>ensureNara2026JwcFinalImport()).catch(error=>{console.warn('Nara JWC final import failed',error);toast('奈良JWC成績反映に失敗しました。設定から再実行できます')}).then(()=>ensureShiga2026JwcFinalImport()).catch(error=>{console.warn('Shiga JWC final import failed',error);toast('滋賀JWC成績反映に失敗しました。設定から再実行できます')}).then(()=>persistOpponentTeamTypes().catch(error=>{console.warn('Opponent team type save failed',error);toast('チーム区分の保存を次回ログイン時に再試行します')})).then(()=>persistRecoveredOpponentTeams().catch(error=>{console.warn('Opponent identity recovery failed',error);toast('対戦チーム情報の保存に失敗しました。次回ログイン時に再試行します')})).then(()=>refreshTieredTeamPower()).catch(error=>{console.warn('Tiered Team Power refresh failed',error);toast('チームパワーの保存に失敗しました。次回ログイン時に再試行します')}).then(()=>ensure20261228OfficialHandoff()).catch(error=>{console.warn('12/28 official handoff import failed',error);toast('公式大会結果の反映に失敗しました。次回起動時に再試行します')}).then(()=>ensure20261228RankRefresh()).catch(error=>{console.warn('12/28 Team Rank refresh failed',error);toast('全チームのランク・Power再計算に失敗しました。次回起動時に再試行します')}).then(()=>ensure20261228JwcBracketSupplement()).catch(error=>console.warn('Official JWC bracket supplement failed',error))});let did=false;function syncOnce(){if(!did){did=true;sync()}}
for(const id of ['cloudStatus','syncStatus'])$('#'+id)?.addEventListener('click',()=>latestSyncStatus.pending?openPendingOperationManager():synchronizeOfflineOperations());
$('#pcLoginBtn').onclick=()=>state.user?logout():loginModal();
function loginModal(){modal(`<h2>ログイン</h2><div class="grid"><label>メール<input id="loginEmail" autocomplete="username" type="email"></label><label>パスワード<input id="loginPass" autocomplete="current-password" type="password"></label><button class="btn" id="doLogin">ログイン</button><button class="btn ghost" id="closeModal">閉じる</button></div>`);$('#doLogin').onclick=async()=>{try{await signInWithEmailAndPassword(auth,$('#loginEmail').value,$('#loginPass').value);closeModal();toast('ログインしました')}catch(e){toast('ログイン失敗')}};$('#closeModal').onclick=closeModal}
async function logout(){await signOut(auth);toast('ログアウトしました')}
let modalBackgroundScrollY=0;
function lockModalBackground(){if(document.body.classList.contains('modal-open'))return;modalBackgroundScrollY=window.scrollY||window.pageYOffset||0;document.body.style.top=`-${modalBackgroundScrollY}px`;document.body.classList.add('modal-open');document.documentElement.classList.add('modal-open')}
function unlockModalBackground(){if(!document.body.classList.contains('modal-open'))return;document.body.classList.remove('modal-open');document.documentElement.classList.remove('modal-open');document.body.style.top='';window.scrollTo(0,modalBackgroundScrollY)}
function modal(html){blurModalEditor();lockModalBackground();document.body.classList.remove('bg-login','bg-input');document.body.classList.add(html.includes('<h2>ログイン</h2>')?'bg-login':'bg-input');$('#modalRoot').innerHTML=`<div class="modal"><div class="card">${html}</div></div>`} function closeModal(){blurModalEditor();document.body.classList.remove('bg-login','bg-input');$('#modalRoot').innerHTML='';unlockModalBackground()}
function blurModalEditor(){const active=document.activeElement;if(active&&active!==document.body&&active.closest?.('#modalRoot')&&typeof active.blur==='function')active.blur()}
function gameFormCloseButtonFromEvent(event,root){
  const direct=event.target?.closest?.('[data-game-form-close="1"]');if(direct&&root.contains(direct))return direct;
  const point=event.changedTouches?.[0]||event.touches?.[0]||event;
  const button=root.querySelector('[data-game-form-close="1"]');if(!button||!Number.isFinite(point?.clientX)||!Number.isFinite(point?.clientY))return null;
  const rect=button.getBoundingClientRect();return point.clientX>=rect.left&&point.clientX<=rect.right&&point.clientY>=rect.top&&point.clientY<=rect.bottom?button:null
}
function handleGameFormCloseEvent(event){const root=$('#modalRoot'),button=root&&gameFormCloseButtonFromEvent(event,root);if(!button)return;if(event.cancelable)event.preventDefault();event.stopPropagation();blurModalEditor();closeModal()}
function installGameFormCloseDelegation(){if(document.documentElement.dataset.gameFormCloseDelegated==='1')return;document.documentElement.dataset.gameFormCloseDelegated='1';document.addEventListener('touchend',handleGameFormCloseEvent,{capture:true,passive:false});document.addEventListener('pointerup',handleGameFormCloseEvent,true);document.addEventListener('click',handleGameFormCloseEvent,true)}
installGameFormCloseDelegation();
function bindGameFormCloseAction(button){if(!button)return;button.type='button';button.dataset.gameFormClose='1';button.onclick=null}
function renderKeepingModalScroll(render){const currentCard=document.querySelector('#modalRoot .modal .card'),scrollTop=currentCard?.scrollTop||0,scrollLeft=currentCard?.scrollLeft||0;render();const restore=()=>{const nextCard=document.querySelector('#modalRoot .modal .card');if(!nextCard)return;nextCard.scrollTop=scrollTop;nextCard.scrollLeft=scrollLeft};restore();requestAnimationFrame(restore)}
function requireLogin(){if(!state.user){toast('ログインが必要です');return false}return true}
function player(){return state.players.find(p=>p.id===state.lastPlayerId)||state.players[0]||null}
function playerStats(pid,items=state.stats){return items.filter(s=>s.playerId===pid&&statHasRegisteredData(s,state.games.find(g=>g.id===s.gameId)))}
function gameStats(gid,pid){return state.stats.find(s=>s.gameId===gid&&s.playerId===pid)}
function sumStats(items){return sumStatsBase(items,state.games)}
function opponentFilteredGames(scope='analysis'){const category=scope==='team'?state.teamCategoryId:state.categoryId,minimum=scope==='team'?state.teamOpponentRankMin:state.opponentRankMin,maximum=scope==='team'?state.teamOpponentRankMax:state.opponentRankMax;return filterByOpponentFilterRange(state.games,category,minimum,maximum,state.opponentTeams,OPPONENT_RANKS)}
function categoryGames(){return opponentFilteredGames('analysis')}
function filterOptions(){return {categories:getOpponentCategoryOptions(state.games),ranks:getOpponentRankOptions(state.opponentTeams,OPPONENT_RANKS)}}
function filterSelect(id,label,selected,options){return `<label>${label}<select id="${id}"><option value="" ${selected===ALL_FILTER_VALUE?'selected':''}>すべて</option>${options.map(value=>`<option value="${escapeHtml(value)}" ${selected===value?'selected':''}>${escapeHtml(value)}</option>`).join('')}<option value="${UNSET_FILTER_VALUE}" ${selected===UNSET_FILTER_VALUE?'selected':''}>未設定</option></select></label>`}
function rankRangeControl(scope,options){const min=scope==='team'?state.teamOpponentRankMin:state.opponentRankMin,max=scope==='team'?state.teamOpponentRankMax:state.opponentRankMax,prefix=scope==='team'?'team':'stat',optionHtml=selected=>`<option value="" ${!selected?'selected':''}>指定なし</option>${options.map(value=>`<option value="${escapeHtml(value)}" ${selected===value?'selected':''}>${escapeHtml(value)}</option>`).join('')}`;return `<div class="rank-range-filter"><label>対戦チームランク</label><div class="rank-range-selects"><select id="${prefix}OpponentRankMin" aria-label="ランク範囲開始">${optionHtml(min)}</select><span>～</span><select id="${prefix}OpponentRankMax" aria-label="ランク範囲終了">${optionHtml(max)}</select></div></div>`}
function aggregationTargets(games,mode){if(mode==='game')return games.map(g=>({id:g.id,label:`${g.date||''} vs ${g.opponent||''}`}));if(mode==='tournament')return [...new Set(games.map(g=>g.tournament).filter(Boolean))].map(id=>({id,label:id}));if(mode==='day')return [...new Set(games.map(g=>g.date).filter(Boolean))].sort().reverse().map(id=>({id,label:id}));if(mode==='month')return [...new Set(games.map(g=>(g.date||'').slice(0,7)).filter(Boolean))].sort().reverse().map(id=>({id,label:id}));if(mode==='year')return [...new Set(games.map(g=>(g.date||'').slice(0,4)).filter(Boolean))].sort().reverse().map(id=>({id,label:id}));return []}
function statsForGame(gameId,pid=''){const game=state.games.find(g=>g.id===gameId);return state.stats.filter(s=>s.gameId===gameId&&(!pid||s.playerId===pid)&&statHasRegisteredData(s,game))}
function statGameIds(pid=''){return new Set(state.stats.filter(s=>(!pid||s.playerId===pid)&&statHasRegisteredData(s,state.games.find(g=>g.id===s.gameId))).map(s=>s.gameId).filter(Boolean))}
function registeredQCountForGame(g,pid=''){const stats=statsForGame(g.id,pid);if(!pid)return targetQuarterNumbers(g,stats).length;if(!stats.length)return 0;if(getGameStatsRegistrationType(g)==='game')return num(g.quarters||stats[0]?.quarters||0);const quarters=new Set();stats.forEach(s=>registeredQuarterNumbers(s).forEach(q=>quarters.add(q)));return quarters.size}
function totalQForGames(games=state.games,pid=''){return games.reduce((a,g)=>a+registeredQCountForGame(g,pid),0)}
function gamesWithStats(games=state.games,pid=''){const ids=statGameIds(pid);return games.filter(g=>ids.has(g.id)||(pid?playerHasPlayingTime(g,pid):targetQuarterNumbers(g,[]).length>0||(g.playEvents||[]).some(isTeamEvent)))}
function quarterStatusText(g,pid=''){if(getGameStatsRegistrationType(g)!=='quarter')return '';const stats=statsForGame(g.id,pid);if(!stats.length)return '';const registered=new Set();stats.forEach(s=>registeredQuarterNumbers(s).forEach(q=>registered.add(q)));const all=Array.from({length:Math.max(1,num(g.quarters||4))},(_,i)=>i+1);const done=all.filter(q=>registered.has(q)).map(q=>`${q}Q`).join('/');const missing=all.filter(q=>!registered.has(q)).map(q=>`${q}Q`).join('/');return ` 登録:${done||'-'}${missing?` 未:${missing}`:''}`}
function detailStatsViews(){return state.detailStatsViews||(state.detailStatsViews={})}
function detailStatsView(g){const type=getGameStatsRegistrationType(g);if(type!=='quarter')return 'game';const view=detailStatsViews()[g.id]||'game';const q=Number(String(view).replace('q',''));return view==='game'||(q>=1&&q<=num(g.quarters||4))?view:'game'}
function setDetailStatsView(gameId,view){detailStatsViews()[gameId]=view}
function quarterRegisteredForStat(stat={},q){return registeredQuarterNumbers(stat).includes(num(q))}
function detailStatsViewControl(g,stat={}){const type=getGameStatsRegistrationType(g),current=detailStatsView(g);const qCount=Math.max(1,num(g.quarters||4));const style=type==='quarter'?` style="grid-template-columns:1.3fr repeat(${qCount},minmax(0,1fr))"`:' style="grid-template-columns:minmax(0,1fr)"';const gameBtn=`<button type="button" class="detail-stat-view-btn ${current==='game'?'active':''}" data-detail-game="${g.id}" data-detail-view="game">試合</button>`;if(type!=='quarter')return `<div class="seg detail-stat-view-seg"${style}>${gameBtn}</div>`;const qs=Array.from({length:qCount},(_,i)=>{const q=i+1,view=`q${q}`,saved=quarterRegisteredForStat(stat,q);return `<button type="button" class="detail-stat-view-btn ${current===view?'active':''} ${saved?'saved':'unsaved'}" data-detail-game="${g.id}" data-detail-view="${view}">${q}Q</button>`}).join('');return `<div class="seg detail-stat-view-seg"${style}>${gameBtn}${qs}</div>`}
function statForDetailView(g,stat={}){const view=detailStatsView(g);if(getGameStatsRegistrationType(g)!=='quarter'||view==='game')return stat?.id?[stat]:[];const q=num(view.replace('q','')),qk=quarterKey(q),qData=stat.quarters?.[qk];return stat?.id?[{...stat,quarters:{[qk]:qData}}]:[]}
function detailUnregisteredNotice(g,stat={}){const view=detailStatsView(g);if(getGameStatsRegistrationType(g)!=='quarter'||view==='game')return '';const q=num(view.replace('q',''));return quarterRegisteredForStat(stat,q)?'':`<p class="sub detail-unregistered">${q}Qのスタッツは未登録です</p>`}
function combinedQuarterStat(stats=[]){const quarters={};stats.forEach(s=>registeredQuarterNumbers(s).forEach(q=>quarters[quarterKey(q)]={registered:true}));return {quarters}}
function statsForSelectedGameView(g,items=[]){if(!g||getGameStatsRegistrationType(g)!=='quarter'||detailStatsView(g)==='game')return items;return items.flatMap(s=>statForDetailView(g,s))}
function gamePeriodControl(scope,g,stats=[]){const type=getGameStatsRegistrationType(g),view=detailStatsView(g),registered=teamRegisteredQuarterNumbers(stats),periods=teamGamePeriods(g,type,view,registered);const buttons=periods.map(period=>{const score=period.team==null||period.opponent==null?'<b class="score-missing">-</b>':`<b>${period.team} - ${period.opponent}</b>`;return `<button type="button" class="game-period-btn ${period.selected?'active':''}" data-period-scope="${scope}" data-period-game="${g.id}" data-period-view="${period.view}" ${period.disabled?'disabled':''} aria-pressed="${period.selected}"><span>${period.label}</span>${score}</button>`}).join('');const note=type==='quarter'?'':'<p class="sub game-registration-note">この試合は試合単位でスタッツ登録されています</p>';return `<div class="game-periods" aria-label="Q別スコアとスタッツ切替">${buttons}</div>${note}`}
function selectedGameQuarterStatus(g,stats=[]){return selectedTeamQuarterStatus(getGameStatsRegistrationType(g),detailStatsView(g),teamRegisteredQuarterNumbers(stats))}
function renderAndPreserveScroll(){const scrollY=window.scrollY;render();requestAnimationFrame(()=>window.scrollTo({top:scrollY,left:0,behavior:'auto'}))}
function teamGamePeriodControl(g,stats=[]){return gamePeriodControl('team',g,stats)}
function teamSelectedQuarterStatus(g,stats=[]){return selectedTeamQuarterStatus(getGameStatsRegistrationType(g),detailStatsView(g),[...teamRegisteredQuarterNumbers(stats),...(g.playEvents||[]).filter(isTeamEvent).map(e=>e.quarter)])}
const legacyDetailStatsViewControl=detailStatsViewControl;
detailStatsViewControl=(g,stat={})=>state.tab==='stats'&&state.statsMode==='game'?gamePeriodControl('analysis',g,stat?.id?[stat]:[]):legacyDetailStatsViewControl(g,stat);
function applyAnalysisQuarterPresentation(){if(state.tab!=='stats')return;if(state.statsMode!=='game'){state.analysisPeriodGameId='';return}const game=state.games.find(item=>item.id===state.targetId),stat=gameStats(game?.id,player()?.id)||{},screen=document.querySelector('#view > .analysis-screen');if(!game||!screen)return;if(state.analysisPeriodGameId!==game.id){state.analysisPeriodGameId=game.id;if(detailStatsView(game)!=='game'){setDetailStatsView(game.id,'game');render();return}}screen.querySelector('.analysis-game-info .analysis-score')?.remove();if(selectedGameQuarterStatus(game,stat?.id?[stat]:[])!=='unregistered')return;const basic=screen.querySelector('.analysis-game-info .analysis-game-basic');if(basic){basic.style.minHeight=`${basic.offsetHeight}px`;basic.innerHTML='<div class="card game-quarter-unregistered"><p class="sub">このQの個人スタッツは未登録です</p></div>'}screen.querySelectorAll(':scope > .analysis-shot-card,:scope > .analysis-break-card').forEach(element=>element.style.visibility='hidden');screen.querySelectorAll(':scope > .card').forEach(element=>{if(element.textContent.includes('選択した条件に該当する試合はありません'))element.style.visibility='hidden'})}
function scoreLine(g){const score=finalScoreFromQuarterScores(g);return `${score.team} - ${score.opponent}`}
function isMobileView(){return window.matchMedia&&window.matchMedia('(max-width:800px)').matches}
let activePeriodPicker={scope:'',field:''},activeDayPicker='';
function calendarStateKey(scope,field=''){if(!field)return scope==='analysis'?'analysisCalendarMonth':'teamCalendarMonth';return `${scope}Period${field==='start'?'Start':'End'}CalendarMonth`}
function dayCalendar(scope,selected='',field=''){const key=calendarStateKey(scope,field),month=state[key]||calendarMonthFor(selected);state[key]=month;const marked=getDatesWithRegisteredGames(opponentFilteredGames(scope),month);return `<div class="day-calendar ${field?'period-day-calendar':''}" data-calendar-scope="${scope}" ${field?`data-calendar-field="${field}"`:''}><div class="day-calendar-head"><button type="button" data-calendar-move="-1">‹</button><b>${month.replace('-','年')}月</b><button type="button" data-calendar-move="1">›</button></div><div class="day-calendar-week">${['日','月','火','水','木','金','土'].map(day=>`<span>${day}</span>`).join('')}</div><div class="day-calendar-grid">${buildCalendarDays(month).map(date=>date?`<button type="button" class="day-calendar-day ${marked.has(date)?'has-game':''} ${date===selected?'selected':''}" data-calendar-date="${date}">${Number(date.slice(-2))}</button>`:'<span></span>').join('')}</div><p class="day-calendar-legend">試合登録あり</p></div>`}
function periodPickerControl(scope,start='',end=''){const prefix=scope==='team'?'team':'',active=activePeriodPicker.scope===scope?activePeriodPicker.field:'',selected=active==='start'?start:end;return `<div class="analysis-target-row period-picker-row"><label>開始日<button type="button" class="period-date-picker" id="${prefix}PeriodStart" data-period-picker="start"><span>${start||'未指定'}</span><span class="material-symbols-outlined">calendar_month</span></button></label><label>終了日<button type="button" class="period-date-picker" id="${prefix}PeriodEnd" data-period-picker="end"><span>${end||'未指定'}</span><span class="material-symbols-outlined">calendar_month</span></button></label></div>${active?dayCalendar(scope,selected,active):''}`}
function dayPickerControl(scope,selected=''){const prefix=scope==='team'?'team':'stat';return `<div class="analysis-target-row"><label>日付選択<button type="button" class="period-date-picker" id="${prefix}Target" data-day-picker="${scope}"><span>${selected||'未指定'}</span><span class="material-symbols-outlined">calendar_month</span></button></label></div>${activeDayPicker===scope?dayCalendar(scope,selected):''}`}
function injectAnalysisCalendar(html){if(state.statsMode!=='day')return html;return html.replace(/(<input type="date" id="statTarget"[^>]*><\/label><\/div>)/,`$1${dayCalendar('analysis',state.targetId)}`)}
function bindDayCalendars(){document.querySelectorAll('[data-day-picker]').forEach(button=>button.onclick=()=>{const scope=button.dataset.dayPicker,selected=scope==='team'?state.teamTargetId:state.targetId;activeDayPicker=scope;state[calendarStateKey(scope)]=calendarMonthFor(selected);render()});document.querySelectorAll('[data-period-picker]').forEach(button=>button.onclick=()=>{const scope=state.tab==='team'?'team':'analysis',field=button.dataset.periodPicker,value=field==='start'?(scope==='team'?state.teamPeriodStart:state.periodStart):(scope==='team'?state.teamPeriodEnd:state.periodEnd);activePeriodPicker={scope,field};state[calendarStateKey(scope,field)]=calendarMonthFor(value);render()});document.querySelectorAll('[data-calendar-scope]').forEach(calendar=>{const scope=calendar.dataset.calendarScope,field=calendar.dataset.calendarField||'',key=calendarStateKey(scope,field);calendar.querySelectorAll('[data-calendar-move]').forEach(button=>button.onclick=()=>{state[key]=moveCalendarMonth(state[key],Number(button.dataset.calendarMove));render()});calendar.querySelectorAll('[data-calendar-date]').forEach(button=>button.onclick=()=>{const value=button.dataset.calendarDate;if(field){if(scope==='analysis')state[field==='start'?'periodStart':'periodEnd']=value;else{state.teamDetail=null;state[field==='start'?'teamPeriodStart':'teamPeriodEnd']=value}activePeriodPicker={scope:'',field:''}}else if(scope==='analysis'){state.targetId=value;activeDayPicker=''}else{state.teamDetail=null;state.teamTargetId=value;activeDayPicker=''}render()})})}
function targetGames(){return filterByRegisteredGameCategory(filterByAggregationCondition(categoryGames(),state.statsMode,state.targetId,state.periodStart,state.periodEnd),state.categoryId)}
function gameListParticipationStatus(game){
  const total=Math.max(0,Number(game.quarters||game.quarterCount||0));let registered=0;
  for(let quarter=1;quarter<=total;quarter++){const participation=game.quarterParticipation?.[`q${quarter}`];if(new Set((participation?.starters||[]).filter(Boolean)).size===5)registered++}
  return {registered,total};
}
function publicGameSummaryForList(game){const summary=(state.publicGameSummaries||[]).find(item=>(item.gameId||item.id)===game.id);return summaryCoversGame(summary,game,PUBLIC_GAME_SUMMARY_SCHEMA_VERSION)?summary:null}
function gameListRegistrationHtml(game){
  const summary=publicGameSummaryForList(game);
  const status=summary?{registeredQuarters:Number(summary.registeredQuarters)||0,totalQuarters:Number(summary.totalQuarters)||0,hasShotPoints:Boolean(summary.hasShotPoints)}:gameListRegistrationStatus(game,state.stats);
  const participation=summary?{registered:Number(summary.participationRegisteredQuarters)||0,total:Number(summary.participationTotalQuarters)||0}:gameListParticipationStatus(game);
  const actionStatus=summary||gameListActionStatus(game,state.stats);
  return `<div class="game-list-registration-status"><span class="${actionStatus.hasUnorderedNonShotStats?'stats-order-incomplete':''}" title="${actionStatus.hasUnorderedNonShotStats?'シュート以外に順序未登録のスタッツがあります':''}">スタッツ ${status.registeredQuarters}/${status.totalQuarters}Q</span>${participation.registered?`<span class="playing-time-registered">出場時間 ${participation.registered}/${participation.total}Q</span>`:''}${actionStatus.hasFoulRegistration?'<span class="foul-registration-status">F 登録済</span>':''}</div>`;
}
function gameCard(g,cls='',draggable=false){const gameListCard=String(cls).split(/\s+/).includes('game-sort-item'),durationMinutes=Math.max(1,Math.round(quarterDurationSeconds(g)/60)),right=gameListCard?`${durationMinutes}分${g.quarters||0}Q　${resultMark(g)} ${scoreLine(g).replace(" - ","-")}`:`${g.quarters||0}Q${quarterStatusText(g)}　${resultMark(g)} ${scoreLine(g).replace(" - ","-")}`;return `<div class="list-item sortable-item ${cls}" draggable="false" data-game-id="${g.id}" onclick="openGameDetail('${g.id}')"><div class="game-line1"><span>${g.date||''}</span><span>${[g.tournament,g.category].filter(Boolean).join(' / ')}</span></div><div class="game-line2"><span>vs ${g.opponent||''}</span><span>${right}</span></div>${gameListCard?gameListRegistrationHtml(g):''}${draggable&&state.user?'<button type="button" class="sort-handle game-sort-handle" draggable="false" aria-label="並び替え">≡</button>':''}</div>`}
function targetGameList(){if(!['game','tournament','day'].includes(state.statsMode))return '';const games=targetGames();return `<div class="card"><div class="section-title">集計対象試合一覧</div>${games.map(g=>gameCard(g)).join('')||'<p class="sub">対象試合なし</p>'}</div>`}
function numInput(id,value){return `<div class="num-wrap"><input type="number" min="0" id="${id}" value="${num(value)}"><div class="num-steps"><button type="button" data-step-for="${id}" data-delta="1">▲</button><button type="button" data-step-for="${id}" data-delta="-1">▼</button></div></div>`}
function statsGrid(r,per=true){const d=derived(r),g=per?d.games:1;return `<div class="stats-table">
  <div class="stats-row points-row">
    <div class="stats-cell key"><span>POINTS</span><b>${one(d.pts,g)}</b></div>
    <div class="stats-cell made"><span>2P成功</span><b>${one(r.twoPm,g)}</b></div>
    <div class="stats-cell made"><span>3P成功</span><b>${one(r.threePm,g)}</b></div>
    <div class="stats-cell made"><span>FT成功</span><b>${one(r.ftm,g)}</b></div>
  </div>
  <div class="stats-row triple"><div><span>2PA</span><b>${one(r.twoPa,g)}</b></div><div><span>2PM</span><b>${one(r.twoPm,g)}</b></div><div><span>2P%</span><b>${pct(r.twoPm,r.twoPa)}</b></div></div>
  <div class="stats-row triple"><div><span>3PA</span><b>${one(r.threePa,g)}</b></div><div><span>3PM</span><b>${one(r.threePm,g)}</b></div><div><span>3P%</span><b>${pct(r.threePm,r.threePa)}</b></div></div>
  <div class="stats-row triple fg-row"><div><span>FGA</span><b>${one(d.fga,g)}</b></div><div><span>FGM</span><b>${one(d.fgm,g)}</b></div><div><span>FG%</span><b>${pct(d.fgm,d.fga)}</b></div></div>
  <div class="stats-row triple"><div><span>FTA</span><b>${one(r.fta,g)}</b></div><div><span>FTM</span><b>${one(r.ftm,g)}</b></div><div><span>FT%</span><b>${pct(r.ftm,r.fta)}</b></div></div>
  <div class="stats-row dual"><div class="key"><span>AST</span><b>${one(r.ast,g)}</b></div><div class="key"><span>BLK</span><b>${one(r.blk,g)}</b></div></div>
</div>`}
function breakdown(title,total,arr,games){return `<div class="break-card break-count-${arr.length}"><div class="break-total"><span>${title}合計</span><b>${one(total,games)}</b></div>${arr.map(([lab,val])=>`<div class="break-item"><span>${lab}</span><b>${one(val,games)}</b></div>`).join('')}</div>`}
function toBreakdown(total,arr,games){return `<div class="break-card break-count-5 to-break"><div class="break-total"><span>TO合計</span><b>${one(total,games)}</b></div><div class="to-items">${arr.map(([lab,val])=>`<div class="break-item"><span>${lab}</span><b>${one(val,games)}</b></div>`).join('')}</div></div>`}
function allBreakdowns(r,d,per=true){const g=per?d.games:1;return `<div class="card break-wrap">${breakdown('STL',d.stl,[['パスカット',r.passCut],['ドリブルカット',r.dribbleCut],['その他',r.stealOther]],g)}${breakdown('REB',d.reb,[['オフェンス',r.or],['ディフェンス',r.dr]],g)}${toBreakdown(d.to,[['パスミス',r.passMiss],['ドリブルミス',r.dribbleMiss],['キャッチミス',r.catchMiss],['バイオレーション',r.violation],['その他',r.otherTo]],g)}</div>`}
function statVal(v,g,per){return per?(g===null?'—':one(v,g)):String(num(v))}
function analysisBasic(r,per,divisor){const d=derived(r),g=per?(divisor===undefined?d.games:divisor):1;return `<div class="analysis-basic">${[['PTS（ポイント）',d.pts],['AST（アシスト）',r.ast],['BLK（ブロック）',r.blk],['STL（スティール）',d.stl],['REB（OR+DR）',d.reb],['TO（ターンオーバー）',d.to]].map(([lab,val])=>`<div class="analysis-basic-card"><span>${lab}</span><b>${statVal(val,g,per)}</b></div>`).join('')}</div><div class="basic-stats-fouls"><span>FOUL ${statVal(r.pf,g,per)}</span><span>被FOUL ${statVal(r.fouled,g,per)}</span></div>`}
function minText(value){return `MIN ${value.registered?formatClock(value.seconds):'--:--'}`}
function selectedGamePlayingTime(game,playerId){const view=detailStatsView(game),quarter=view.startsWith('q')?num(view.replace('q','')):null;return playerPlayingTime(game,playerId,quarter)}
function homeTotalPlayingTime(games=[],playerId=''){let registered=false,seconds=0,quarters=0;for(const game of games){const count=Math.max(1,Number(game.quarters||game.quarterCount||4));for(let q=1;q<=count;q++){const value=playerPlayingTime(game,playerId,q);registered=registered||value.registered;if(value.seconds>0){seconds+=value.seconds;quarters++}}}return {registered,seconds,quarters}}
function visiblePlayingTime(){const p=player();if(!p)return {registered:false,seconds:0};if(state.tab==='gameDetail')return null;if(state.tab==='stats'){if(state.statsMode==='game'){const game=state.games.find(item=>item.id===state.targetId);return game?selectedGamePlayingTime(game,p.id):{registered:false,seconds:0}}return homeTotalPlayingTime(gamesWithStats(targetGames(),p.id),p.id)}if(state.tab==='home'&&state.homeStatsMode!=='fourQuarterAverage')return homeTotalPlayingTime(state.games,p.id);if(state.tab==='home')return state.homeSummary?.playerId===p.id?state.homeSummary.playingTime:averagePlayerPlayingTime(gamesWithStats(state.games,p.id),p.id);return null}
function withPlayingTimeHeading(html){const value=visiblePlayingTime();if(!value)return html;return html.replace(/<div class="section-title">(基本スタッツ[\s\S]*?)<\/div>/,`<div class="section-title basic-stats-title"><span>$1</span><span class="basic-stats-min">${value.quarters!==undefined?(html.includes('personal-analysis-screen')?`総出場 ${value.quarters}Q / ${value.registered?formatClock(value.seconds):'--:--'}`:`総出場Q数 ${value.quarters}Q<br>総出場時間 ${value.registered?formatClock(value.seconds):'--:--'}`):`${value.gameCount!==undefined?'平均出場時間【4Q換算】<br>':''}${minText(value)}`}</span></div>`)}
function gameMatchLine(game={}){return `<div class="analysis-match-line analysis-game-match"><span class="analysis-trophy">🏆</span><span class="analysis-match-copy"><span class="analysis-match-tournament">${game.tournament||'大会未登録'}</span><span class="analysis-match-opponent">vs ${game.opponent||''}</span></span></div>`}
function withGameMatchLayout(html){return html.replace(/<div class="analysis-match-line"><span class="analysis-trophy">🏆<\/span><span>([^<]*?)　vs　([^<]*?)<\/span><\/div>/g,(_,tournament,opponent)=>gameMatchLine({tournament,opponent}))}
function analysisShots(r,per,showCourtAnalysis=state.tab==='stats',divisor){const d=derived(r),g=per?(divisor===undefined?d.games:divisor):1;const names=['2ポイント','3ポイント','フィールドゴール','フリースロー'];const groups=[[names[0],'2PA','2PM','2P%',r.twoPa,r.twoPm,pct(r.twoPm,r.twoPa)],[names[1],'3PA','3PM','3P%',r.threePa,r.threePm,pct(r.threePm,r.threePa)],[names[2],'FGA','FGM','FG%',d.fga,d.fgm,pct(d.fgm,d.fga)],[names[3],'FTA','FTM','FT%',r.fta,r.ftm,pct(r.ftm,r.fta)]];return `<div class="card analysis-shot-card"><div class="analysis-shot-heading"><div class="section-title">シュート内訳</div>${showCourtAnalysis?'<button type="button" class="btn small ghost court-analysis-button" onclick="openShotAnalysis()">コート分析</button>':''}</div><div class="analysis-shot-grid">${groups.map(([title,a,m,p,av,mv,pv])=>`<div class="analysis-shot"><h3>${title}</h3><div class="analysis-shot-values"><div><span>${a}</span><b>${statVal(av,g,per)}</b></div><div><span>${m}</span><b>${statVal(mv,g,per)}</b></div><div class="pct"><span>${p}</span><b>${g===null?'—':pv}</b></div></div></div>`).join('')}</div></div>`}
function analysisBreak(title,total,items,g,per,cls){return `<div class="analysis-break"><h3>${title}内訳</h3><div class="analysis-break-values ${cls}">${items.map(([short,long,val])=>`<div><span>${short}</span><span>(${long})</span><b>${statVal(val,g,per)}</b></div>`).join('')}</div><div class="analysis-break-total"><span>合計</span><b>${statVal(total,g,per)}</b></div></div>`}
function analysisToBreakdown(r,d,g,per){const items=[['PM','パスミス',r.passMiss],['DM','ドリブルミス',r.dribbleMiss],['CM','キャッチミス',r.catchMiss],['VIO','バイオレーション',r.violation],['OTH','その他',r.otherTo],['合計',r.teamTo?'チームTO含む':'',d.to]];return `<div class="analysis-break analysis-to-break"><h3>TO内訳</h3><div class="analysis-break-values cols6">${items.map(([short,long,val],i)=>`<div class="${i===5?'analysis-total-cell':''}"><span>${short}</span>${long?`<span>(${long})</span>`:''}<b>${statVal(val,g,per)}</b></div>`).join('')}</div></div>`}
function analysisBreakdowns(r,per,divisor){const d=derived(r),g=per?(divisor===undefined?d.games:divisor):1,dsLabel=isMobileView()?'スティール':'ドリブルスティール';return `<div class="analysis-break-grid balanced-breakdowns">${analysisBreak('STL',d.stl,[['PI','インターセプト',r.passCut],['DS',dsLabel,r.dribbleCut],['OTH','その他',r.stealOther]],g,per,'cols3')}${analysisBreak('REB',d.reb,[['OR','オフェンス',r.or],['DR','ディフェンス',r.dr]],g,per,'cols2')}${analysisToBreakdown(r,d,g,per)}</div>`}
function analysisGameTable(games){const mobile=isMobileView();return `<div class="analysis-game-list compact">${games.map(g=>{const category=g.category||'未設定',rank=opponentRankForGame(g,state.opponentTeams)||'未設定',q=registeredQCountForGame(g,player()?.id);const body=`<div><b>${g.date||''}</b><small>カテゴリー：${escapeHtml(category)} / ランク：${escapeHtml(rank)} / 対象Q：${q}Q</small></div><div class="analysis-game-scoreline"><span>vs ${g.opponent||''}</span><b class="analysis-game-score">${scoreLine(g)}</b><em class="${resultClass(g)}">${resultWord(g)}</em></div>`;return mobile?`<button type="button" class="analysis-game-item" onclick="openAnalysisGame('${g.id}')">${body}</button>`:`<div class="analysis-game-item">${body}</div>`}).join('')||'<div class="analysis-game-item"><div><b>選択した条件に該当する試合はありません</b></div></div>'}</div>`}
function homeStatsModeControl(){return `<div class="seg home-stats-mode"><button type="button" class="home-stats-mode-btn ${state.homeStatsMode!=='fourQuarterAverage'?'active':''}" data-home-stats-mode="total">全試合合計</button><button type="button" class="home-stats-mode-btn ${state.homeStatsMode==='fourQuarterAverage'?'active':''}" data-home-stats-mode="fourQuarterAverage">1試合4Q換算平均</button></div>`}
function homeStatsContent(p,pc=false){const summary=state.homeSummary?.playerId===p?.id&&state.homeSummary?.seasonId===state.selectedSeasonId?state.homeSummary:null,items=summary?[]:p?playerStats(p.id):[],r=summary?summary.stats:sumStats(items),per=state.homeStatsMode==='fourQuarterAverage',enteredGames=summary?null:gamesWithStats(state.games,p?.id),gameCount=summary?summary.enteredGameCount:enteredGames.length,totalQ=summary?summary.totalQ:totalQForGames(enteredGames,p?.id),period=summary?(summary.periodStart?summary.periodStart===summary.periodEnd?summary.periodStart:`${summary.periodStart} ～ ${summary.periodEnd}`:'未登録'):enteredGames.length?dateRange(enteredGames):'未登録',suffix=per?'（1試合4Q換算）':'（全試合合計）';return `<div class="home-total-card"><div>対象試合数：${gameCount} 試合</div><div>総Q数：${totalQ}Q</div><div>登録期間：${period}</div></div>${homeStatsModeControl()}<div class="card home-player-card home-player-select"><div class="home-player-icon"><span class="material-symbols-outlined">person</span></div><div><div class="home-player-kicker">最後に選択した選手</div><div class="home-player-name">${p?p.name||'選手名未登録':'選手未登録'}</div><div class="home-player-meta">#${p?.number||'-'} <span>|</span> ${p?.position||'-'} ${pc?playerCategory(p):''}</div></div>${homePlayerSelectControl(p)}</div><div class="card analysis-info home-stats-card"><div class="analysis-game-basic"><div class="section-title">基本スタッツ <span>${suffix}</span></div>${analysisBasic(r,per)}</div></div>${analysisShots(r,per)}<div class="card analysis-break-card">${analysisBreakdowns(r,per)}</div>`}
function homeMobile(){const p=player();const auth=state.user?`<div class="auth-actions home-auth-actions logout-home-actions"><button class="btn ghost login-home" id="logoutHome">ログアウト</button></div>`:`<div class="auth-actions home-auth-actions"><button class="btn login-home" id="loginHome">管理者としてログイン</button></div>`;return `<div class="home-mobile analysis-screen">${auth}${homeStatsContent(p,false)}</div>`}
function home(){if(isMobileView())return homeMobile();const p=player();const auth=state.user?`<div class="auth-actions home-auth-actions logout-home-actions"><button class="btn ghost login-home" id="logoutHome">ログアウト</button></div>`:`<div class="auth-actions home-auth-actions"><button class="btn login-home" id="loginHome">管理者としてログイン</button></div>`;return `<div class="home-pc analysis-screen">${auth}${homeStatsContent(p,true)}</div>`}
function playersView(){return `<div class="card"><div class="row list-header" style="justify-content:space-between"><h2>選手</h2></div>${state.user?'<div class="mobile-list-action"><button class="btn" id="addPlayerMobile">＋選手登録</button></div>':''}${state.players.map(p=>`<div class="list-item sortable-item player-sort-item" draggable="false" data-player-id="${p.id}"><div class="game-line2">No.${p.number||''} ${p.name||''}</div><div class="sub">${playerCategory(p)} ${p.position||''}</div>${state.user?`<div class="row"><button class="btn small ghost" onclick="editPlayer('${p.id}')">修正</button></div><button type="button" class="sort-handle player-sort-handle" draggable="false" aria-label="並び替え">≡</button>`:''}</div>`).join('')||'<p class="sub">この世代の所属選手はいません</p>'}</div>`}
function gamesView(){const label=state.gameSortDirection==='asc'?'昇順':'降順';const next=state.gameSortDirection==='asc'?'降順':'昇順';return `<div class="card"><div class="row list-header" style="justify-content:space-between"><h2>試合一覧</h2></div><div id="gameBulkSyncAction">${gameBulkSyncHtml()}</div>${gameReadStatusHtml()}${state.user?'<div class="mobile-list-action tournament-register-actions"><button class="btn" id="addGameMobile">＋試合登録</button><button class="btn ghost" id="addTournamentMobile">＋大会登録</button></div><div class="tournament-list-entry"><button type="button" class="btn small ghost" id="openTournamentList">大会一覧</button></div>':''}<div class="row game-sort-control"><span class="sub">日付順：${label}</span><button type="button" class="btn small ghost" id="toggleGameSort"> ${next}に切替 </button></div><p class="sub">${state.user?'同じ日付内のみ≡をドラッグして並び替えできます':'試合をタップすると詳細を表示します'}</p>${state.games.map((g,i)=>gameCard(g,'game-sort-item',true)).join('')||'<p class="sub">試合データなし</p>'}</div>`}
function statsView(){const p=player();const mobile=isMobileView();if(mobile&&state.statsMode==='year'){state.statsMode='all';state.targetId=''}const games=categoryGames();const modes=[['game','&#x8A66;&#x5408;'],['tournament','&#x5927;&#x4F1A;'],['all','&#x5168;&#x671F;&#x9593;'],['month','&#x6708;'],['day','&#x65E5;'],['period','&#x671F;&#x9593;&#x6307;&#x5B9A;']];let targets=[];const previousTarget=state.targetId;if(state.statsMode==='game')targets=games.map(g=>({id:g.id,label:`${g.date||''} vs ${g.opponent||''}`}));if(state.statsMode==='tournament')targets=[...new Set(games.map(g=>g.tournament).filter(Boolean))].map(x=>({id:x,label:x}));if(state.statsMode==='day')targets=[...new Set(games.map(g=>g.date).filter(Boolean))].map(x=>({id:x,label:x}));if(state.statsMode==='month')targets=[...new Set(games.map(g=>(g.date||'').slice(0,7)).filter(Boolean))].map(x=>({id:x,label:x}));if(state.statsMode==='year')targets=[...new Set(games.map(g=>(g.date||'').slice(0,4)).filter(Boolean))].map(x=>({id:x,label:x}));if(targets.length&&!targets.some(t=>t.id===state.targetId))state.targetId=targets[0].id;if(!targets.length&&!['all','period'].includes(state.statsMode))state.targetId='';if(state.statsMode==='game'&&state.targetId&&state.targetId!==previousTarget)setDetailStatsView(state.targetId,'game');let items=filterItems(p?.id);if(state.statsMode==='game'){const g=state.games.find(x=>x.id===state.targetId);items=statsForSelectedGameView(g,items)}const aggregate=analysisValuesForView(items,p?.id),r=aggregate.stats,per=aggregate.per;let targetControl='';if(['game','tournament','year'].includes(state.statsMode))targetControl=`<div class="analysis-target-row"><label>対象選択<select id="statTarget">${targets.map(t=>`<option value="${t.id}" ${t.id===state.targetId?'selected':''}>${t.label}</option>`).join('')}</select></label></div>`;if(state.statsMode==='month'){const years=[...new Set(games.map(g=>(g.date||'').slice(0,4)).filter(Boolean))];const y=(state.targetId||targets[0]?.id||'').slice(0,4);const months=[...new Set(games.filter(g=>(g.date||'').slice(0,4)===y).map(g=>(g.date||'').slice(5,7)).filter(Boolean))];const m=(state.targetId||targets[0]?.id||'').slice(5,7)||months[0]||'';targetControl=`<div class="analysis-target-row"><label>年選択<select id="monthYear">${years.map(x=>`<option value="${x}" ${x===y?'selected':''}>${x}</option>`).join('')}</select></label><label>月選択<select id="monthMonth">${months.map(x=>`<option value="${x}" ${x===m?'selected':''}>${x}</option>`).join('')}</select></label></div>`}if(state.statsMode==='day')targetControl=`<div class="analysis-target-row"><label>日付選択<input type="date" id="statTarget" value="${state.targetId||''}"></label></div>`;if(state.statsMode==='period')targetControl=`<div class="analysis-target-row"><label>開始日<input type="date" id="periodStart" value="${state.periodStart||''}"></label><label>終了日<input type="date" id="periodEnd" value="${state.periodEnd||''}"></label></div>`;const catOptions=[...new Set(['U15','U14','U13',...categories()])];const categoryControl=mobile?`<select id="statCategory"><option value="" ${state.categoryId===''?'selected':''}>全カテゴリー</option>${catOptions.map(c=>`<option value="${c}" ${state.categoryId===c?'selected':''}>${c}</option>`).join('')}</select>`:`<div class="seg category-seg">${['U15','U14','U13'].map(c=>`<button type="button" class="cat-btn ${state.categoryId===c?'active':''}" data-category="${c}">${c}</button>`).join('')}</div>`;const filter=`<div class="analysis-title"><h2>分析 <small>ANALYSIS</small></h2><button type="button" class="analysis-sync-status" id="analysisSyncStatus" hidden aria-live="polite"></button></div><div class="card analysis-filter-card"><div class="analysis-filter"><div><label>カテゴリー</label>${categoryControl}</div><div class="wide"><label>集計条件を選択</label><div class="seg mode-seg">${modes.map(([id,label])=>`<button type="button" class="stat-mode-btn ${state.statsMode===id?'active':''}" data-mode="${id}">${label}</button>`).join('')}</div>${targetControl}</div></div></div>`;const back=mobile&&state.analysisReturn?'<div class="analysis-back-row"><button class="btn ghost" onclick="backAnalysis()">戻る</button></div>':'';const head=statsHead(p,items,r,per,aggregate);return `<div class="analysis-screen personal-analysis-screen">${back}${filter}${head}${analysisShots(r,per,undefined,aggregate.divisor)}<div class="card analysis-break-card">${analysisBreakdowns(r,per,aggregate.divisor)}</div>${!items.length?'<div class="card"><p class="sub">該当データなし</p></div>':''}</div>`}
function aggregationModeButtons(scope,mode){const cls=scope==='team'?'team-mode-btn':'stat-mode-btn',attr=scope==='team'?'data-team-mode':'data-mode';return `<div class="seg mode-seg">${[['all','全期間'],['game','試合'],['tournament','大会'],['day','日別'],['month','月別'],['period','期間指定']].map(([id,label])=>`<button type="button" class="${cls} ${mode===id?'active':''}" ${attr}="${id}">${label}</button>`).join('')}</div>`}
const nativeTargetControl=targetControl;
targetControl=(scope,games,mode,target,start,end)=>mode==='period'?periodPickerControl(scope,start,end):mode==='day'?dayPickerControl(scope,target):nativeTargetControl(scope,games,mode,target,start,end);
function targetControl(scope,games,mode,target,start,end){const prefix=scope==='team'?'team':'stat',targets=aggregationTargets(games,mode),valid=!target||targets.some(item=>item.id===target),preserveKey=scope==='team'?'teamPreserveEmptyTarget':'analysisPreserveEmptyTarget';if(!valid){state[preserveKey]=true;if(scope==='team')state.teamTargetId='';else state.targetId='';target=''}else if(!target&&targets.length&&!state[preserveKey]){target=targets[0].id;if(scope==='team')state.teamTargetId=target;else state.targetId=target}const empty='<option value="">選択してください</option>';if(['game','tournament'].includes(mode))return targetPickerHtml(prefix,games,mode,target);if(['game','tournament','year'].includes(mode))return `<div class="analysis-target-row"><label>対象選択<select id="${prefix}Target">${empty}${targets.map(item=>`<option value="${escapeHtml(item.id)}" ${target===item.id?'selected':''}>${escapeHtml(item.label)}</option>`).join('')}</select></label></div>`;if(mode==='day')return `<div class="analysis-target-row"><label>日付選択<input type="date" id="${prefix}Target" value="${target||''}"></label></div>${dayCalendar(scope,target)}`;if(mode==='month'){const years=[...new Set(targets.map(item=>item.id.slice(0,4)))],year=(target||'').slice(0,4),months=targets.filter(item=>!year||item.id.startsWith(`${year}-`)).map(item=>item.id.slice(5,7));return `<div class="analysis-target-row"><label>年選択<select id="${scope==='team'?'teamMonthYear':'monthYear'}">${empty}${years.map(value=>`<option value="${value}" ${year===value?'selected':''}>${value}</option>`).join('')}</select></label><label>月選択<select id="${scope==='team'?'teamMonthMonth':'monthMonth'}">${empty}${months.map(value=>`<option value="${value}" ${target.slice(5,7)===value?'selected':''}>${value}</option>`).join('')}</select></label></div>`}if(mode==='period')return `<div class="analysis-target-row"><label>開始日<input type="date" id="${scope==='team'?'teamPeriodStart':'periodStart'}" value="${start||''}"></label><label>終了日<input type="date" id="${scope==='team'?'teamPeriodEnd':'periodEnd'}" value="${end||''}"></label></div>`;return ''}
function statsViewV2(){const p=player(),games=opponentFilteredGames('analysis'),options=filterOptions(),targetControlHtml=targetControl('analysis',games,state.statsMode,state.targetId,state.periodStart,state.periodEnd);let items=filterItems(p?.id);if(state.statsMode==='game'){const game=state.games.find(item=>item.id===state.targetId);items=statsForSelectedGameView(game,items)}const aggregate=analysisValuesForView(items,p?.id),r=aggregate.stats,per=aggregate.per,filter=`<div class="analysis-title"><h2>分析 <small>ANALYSIS</small></h2><button type="button" class="analysis-sync-status" id="analysisSyncStatus" hidden aria-live="polite"></button></div><div class="card analysis-filter-card"><div class="analysis-filter upper-filter-layout">${filterSelect('statCategory','カテゴリー',state.categoryId,options.categories)}${rankRangeControl('analysis',options.ranks)}<div class="wide"><label>集計条件</label>${aggregationModeButtons('analysis',state.statsMode)}${targetControlHtml}</div></div></div>`,back=isMobileView()&&state.analysisReturn?'<div class="analysis-back-row"><button class="btn ghost" onclick="backAnalysis()">戻る</button></div>':'',head=statsHead(p,items,r,per,aggregate);return `<div class="analysis-screen personal-analysis-screen">${back}${filter}${head}${analysisShots(r,per,undefined,aggregate.divisor)}<div class="card analysis-break-card">${analysisBreakdowns(r,per,aggregate.divisor)}</div>${!gamesWithStats(targetGames(),p?.id).length?'<div class="card"><p class="sub">選択した条件に該当する試合はありません</p></div>':''}</div>`}
function filterItems(pid){const games=targetGames(),ids=new Set(games.map(g=>g.id)); return state.stats.filter(s=>s.playerId===pid&&ids.has(s.gameId)&&statHasRegisteredData(s,games.find(g=>g.id===s.gameId)))}
function removeDuplicateAnalysisGameCount(html){if(!['all','month','day','period'].includes(state.statsMode))return html;return html.replace(/<div class="analysis-date">\d+試合　(?=対象試合数：)/,'<div class="analysis-date">')}
function analysisValuesForView(items,playerId){
  if(state.statsMode==='game')return {mode:'total',stats:sumStats(items),per:false,divisor:undefined};
  return buildAnalysisValues({games:targetGames(),stats:items,playerId,mode:analysisValueMode});
}
function analysisResultPlayerSelect(p){
  const options=state.players.map(item=>`<option value="${escapeHtml(item.id)}" ${item.id===p?.id?'selected':''}>No.${escapeHtml(String(item.number??''))} ${escapeHtml(item.name||'')}</option>`).join('');
  return `<label class="analysis-result-player" for="statPlayer"><span>対象選手</span><select id="statPlayer"${options?'':' disabled'}>${options||'<option value="">選手未登録</option>'}</select></label>`;
}
function changeAnalysisPlayer(element){
  const id=element.value;
  if(!state.players.some(item=>item.id===id)||id===player()?.id)return;
  element.blur();
  const top=element.getBoundingClientRect().top,scrollY=window.scrollY;
  state.analysisReturn=null;state.lastPlayerId=id;setLastPlayerId(id);
  render();
  requestAnimationFrame(()=>{
    if(state.tab!=='stats')return;
    const next=$('#statPlayer');
    window.scrollTo({top:next?window.scrollY+next.getBoundingClientRect().top-top:scrollY,left:0,behavior:'auto'});
  });
}
function analysisValueControl(aggregate){
  const mode=aggregate?.mode||'total',excluded=aggregate?.excludedGames||aggregate?.excludedQuarters,unavailable=aggregate?.per&&aggregate.divisor===null;
  const warning=unavailable?'出場情報が不足しているため換算できません':excluded?`出場情報不足等で${aggregate.excludedGames?aggregate.excludedGames+'試合':''}${aggregate.excludedGames&&aggregate.excludedQuarters?'、':''}${aggregate.excludedQuarters?aggregate.excludedQuarters+'Q':''}を除外`:'';
  const buttons=ANALYSIS_VALUE_MODES.map(([id,label])=>{
    const active=id===mode,note=active&&warning;
    return `<button type="button" class="${active?'active':''}" data-analysis-value-mode="${id}" aria-pressed="${active}"${note?` title="${escapeHtml(warning)}" aria-label="${label}：${escapeHtml(warning)}"`:''}>${label}${note?'<span class="analysis-value-marker" aria-hidden="true">※</span>':''}</button>`;
  }).join('');
  return `<div class="analysis-value-control"><div class="analysis-value-switch" role="group" aria-label="集計スタッツの換算方法">${buttons}</div></div>`;
}
function statsHead(p,items,r,per,aggregate){const games=targetGames();if(state.statsMode==='game'){const g=state.games.find(x=>x.id===state.targetId);if(!g)return `<div class="card">${analysisResultPlayerSelect(p)}対象データなし</div>`;const s=gameStats(g.id,p?.id)||{};return `<div class="card analysis-info analysis-game-info"><div class="analysis-info-top"><div class="analysis-info-main"><div class="analysis-info-kicker">対象試合情報</div><div class="analysis-match-line"><span class="analysis-trophy">🏆</span><span>${g.tournament||'大会未登録'}　vs　${g.opponent||''}</span></div><div class="analysis-date">${g.date||''}　${g.quarters||0}Q</div>${opponentInfoMeta(g)}${detailStatsViewControl(g,s)}${detailUnregisteredNotice(g,s)}</div><div class="analysis-score">${scoreLine(g)}<div class="sub">${resultText(g)} ${resultWord(g)}</div></div></div>${analysisResultPlayerSelect(p)}<div class="analysis-game-basic"><div class="section-title">基本スタッツ</div>${analysisBasic(r,false)}</div></div>`}const enteredGames=gamesWithStats(games,p?.id),rec=gameRecord(enteredGames);const labels={tournament:'対象大会情報',period:'対象期間情報',year:'対象年情報',month:'対象月情報',day:'対象日情報',all:'全期間情報'};const title={tournament:state.targetId||'対象大会なし',period:`${state.periodStart||'開始日未指定'} ～ ${state.periodEnd||'終了日未指定'}`,year:state.targetId||'対象年なし',month:state.targetId||'対象月なし',day:state.targetId||'対象日なし',all:'全期間'}[state.statsMode]||'対象データ';const listModes=['tournament','period','year','month','day','all'];const list=listModes.includes(state.statsMode)?`<div class="analysis-target-games"><div class="section-title">対象試合一覧</div>${analysisGameTable(enteredGames)}</div>`:'';const basicTitle=aggregate?.per?`基本スタッツ（${ANALYSIS_VALUE_MODES.find(([id])=>id===aggregate.mode)?.[1]||''}）`:'基本スタッツ',basicHeading=aggregate?.per?`<div class="section-title analysis-value-heading">${basicTitle}</div>`:`<div class="section-title">${basicTitle}</div>`,periodLabel=state.statsMode==='tournament'?`<span>${dateRange(enteredGames)}</span>`:'';return `<div class="card analysis-info analysis-summary-info"><div class="analysis-info-top"><div class="analysis-info-main"><div class="analysis-info-kicker">${labels[state.statsMode]||'集計対象'}</div><div class="analysis-match-line"><span class="analysis-trophy">🏆</span><span>${title}</span></div></div><div class="analysis-record"><div class="analysis-record-main">${rec.w}<span>勝</span>${rec.l}<span>敗</span>${rec.d}<span>分</span></div><div class="analysis-record-rate">勝率 ${rec.rate}%</div></div><div class="analysis-date summary-meta">${periodLabel}<span class="summary-counts">対象試合数：${enteredGames.length}試合</span></div></div>${list}<div class="analysis-result-controls">${analysisResultPlayerSelect(p)}${analysisValueControl(aggregate)}</div><div class="analysis-game-basic">${basicHeading}${analysisBasic(r,per,aggregate?.divisor)}</div></div>`}
function mobileGameAnalysis(g){
  const rawItems=teamRawStatsForGames([g]),items=teamStatsForView(g,rawItems,detailStatsView(g)),r=sumStats(items),personalTo=derived(r).to,mobile=isMobileView(),quarterStatus=teamSelectedQuarterStatus(g,rawItems),view=detailStatsView(g);
  r.teamTo=selectedTeamEvents([g]).teamTo;
  const sync=state.user&&view.startsWith('q')?quarterSyncHtml(g,Number(view.slice(1))):'';
  const statsHtml=quarterStatus==='unregistered'?'<div class="card team-quarter-unregistered"><p class="sub">このQのチームスタッツは未登録です</p></div>':`<div class="analysis-game-basic"><div class="section-title">チーム合計スタッツ</div>${mobile?teamAnalysisBasic(r):analysisBasic(r,false)}</div>${mobile?teamAnalysisShots(r):analysisShots(r,false)}<div class="card analysis-break-card">${mobile?teamAnalysisBreakdowns(r):analysisBreakdowns(r,false)}</div>`;
  return `<div class="analysis-screen team-screen game-detail-analysis${mobile?'':' pc-detail-analysis'}">${detailStatsActionBar(g.id,Boolean(state.user),getGameStatsRegistrationType(g)==='quarter')}<div class="card analysis-info analysis-game-info"><div class="analysis-info-top"><div class="analysis-info-main"><div class="analysis-info-kicker">対象試合情報</div>${gameMatchLine(g)}<div class="analysis-date">${g.date||''}　${g.quarters||0}Q${quarterStatusText(g)}</div>${opponentInfoMeta(g)}${teamGamePeriodControl(g,rawItems)}</div></div>${sync}${statsHtml}</div>${teamEventSummaryHtml([g],personalTo)}</div>`;
}
function gameDetailView(){const g=state.games.find(x=>x.id===state.selectedGameId);if(!g)return `<div class="card"><button class="btn ghost" onclick="goBackGames()">戻る</button><p class="sub">試合が見つかりません</p></div>`;if(state.teamDetail)return teamStatDetailView();return mobileGameAnalysis(g)}
function gameListCard(id){return [...document.querySelectorAll('[data-game-id]')].find(card=>card.dataset.gameId===id)}
function showGameTeamStats(id,quarter=null){
  const game=state.games.find(item=>item.id===id);if(!game)return;
  if(state.tab==='games'){const card=gameListCard(id);state.gameListReturnPosition={id,top:card?.getBoundingClientRect().top??null,scrollY:window.scrollY}}
  else if(state.tab!=='gameDetail'||state.selectedGameId!==id)state.gameListReturnPosition=null;
  state.selectedGameId=id;state.teamDetail=null;setDetailStatsView(id,quarter&&getGameStatsRegistrationType(game)==='quarter'?`q${quarter}`:'game');state.tab='gameDetail';ensureDataForView();renderDetailAtTop({render,schedule:callback=>requestAnimationFrame(callback),scroll:options=>window.scrollTo(options)});
}
window.openGameDetail=(id)=>showGameTeamStats(id);
function chooseDetailQuarter(game,title,action){
  const current=detailStatsView(game);if(current.startsWith('q')){action(Number(current.slice(1)));return}
  modal(`<h2>${title}</h2><p class="sub">対象Qを選択してください</p><div class="row">${Array.from({length:Math.max(1,num(game.quarters||4))},(_,i)=>`<button class="btn" data-detail-select-quarter="${i+1}">${i+1}Q</button>`).join('')}</div><button class="btn ghost" id="closeModal">閉じる</button>`);
  $('#closeModal').onclick=closeModal;document.querySelectorAll('[data-detail-select-quarter]').forEach(button=>button.onclick=()=>{const q=Number(button.dataset.detailSelectQuarter);closeModal();setDetailStatsView(game.id,`q${q}`);render();action(q)});
}
window.openDetailStatsForm=(id)=>{const g=state.games.find(x=>x.id===id);if(!g||!requireLogin())return;if(getGameStatsRegistrationType(g)==='quarter')chooseDetailQuarter(g,'スタッツ修正',quarter=>statsEntryForm(id,quarter));else{window.__r32NormalStatsEntry=true;try{statsForm(id)}finally{delete window.__r32NormalStatsEntry}}};
window.openAnalysisGame=(id)=>{if(!isMobileView())return;state.analysisReturn={statsMode:state.statsMode,targetId:state.targetId,categoryId:state.categoryId,opponentRankMin:state.opponentRankMin,opponentRankMax:state.opponentRankMax,periodStart:state.periodStart,periodEnd:state.periodEnd,scrollY:window.scrollY};state.statsMode='game';state.targetId=id;render();window.scrollTo(0,0)};
window.backAnalysis=()=>{const back=state.analysisReturn;if(!back)return;state.statsMode=back.statsMode;state.targetId=back.targetId;state.categoryId=back.categoryId;state.opponentRankMin=back.opponentRankMin||'';state.opponentRankMax=back.opponentRankMax||'';state.periodStart=back.periodStart;state.periodEnd=back.periodEnd;state.analysisReturn=null;render();requestAnimationFrame(()=>window.scrollTo(0,back.scrollY||0))};
let quarterDeleteBusy=false;
window.deleteGameQuarterStats=(gameId)=>{const game=state.games.find(item=>item.id===gameId);if(!game||!requireLogin()||quarterDeleteBusy||getGameStatsRegistrationType(game)!=='quarter')return;chooseDetailQuarter(game,'Qスタッツ削除',quarter=>deleteGameQuarterStats(gameId,quarter))};
async function deleteGameQuarterStats(gameId,quarter){
  if(quarterDeleteBusy||!confirm(`${quarter}Qの全選手スタッツ・チームイベント・関連履歴を削除しますか？\nスコア、出場・交代情報、他のQは保持します。\nこの操作は元に戻せません。`))return;
  quarterDeleteBusy=true;
  try{
    if((await listPendingOperations()).some(item=>item.gameId===gameId))throw Error('この試合に未同期入力があります。先に確定・同期してください。');
    const related=await getDocsFromServer(query(collection(db,'stats'),where('gameId','==',gameId)));
    const gameRef=doc(db,'games',gameId);
    const updated=await runTransaction(db,async transaction=>{
      const snap=await transaction.get(gameRef);if(!snap.exists())throw Error('試合が見つかりません。');
      const game={...snap.data(),id:gameId},ids=[...new Set([...related.docs.map(item=>item.id),...participationPlayers(game).map(p=>`${gameId}_${p.id}`)])];
      const docs=await Promise.all(ids.map(id=>transaction.get(doc(db,'stats',id))));
      const plan=planQuarterStatsDeletion(game,docs.filter(item=>item.exists()).map(item=>({...item.data(),id:item.id})),quarter);
      const qk=quarterKey(quarter);for(const stat of plan.stats)transaction.set(doc(db,'stats',stat.id),{quarters:{[qk]:null},updatedAt:serverTimestamp()},{merge:true});
      transaction.update(gameRef,{...plan.gamePatch,updatedAt:serverTimestamp()});return plan;
    });
    const patchGame=item=>item.id===gameId?{...item,...updated.gamePatch}:item,patchStat=item=>updated.stats.find(stat=>stat.id===item.id)||item;
    serverGames=serverGames.map(patchGame);state.allGames=state.allGames.map(patchGame);state.stats=state.stats.map(patchStat);for(const [key,rows] of statsSources)statsSources.set(key,rows.map(patchStat));refreshSeasonScope();quickInputSessions.delete(`${gameId}:${quarter}`);showGameTeamStats(gameId,quarter);toast(`${quarter}Qのスタッツを削除しました`);
  }catch(error){console.error(error);toast(error.message||'Qスタッツの削除に失敗しました')}finally{quarterDeleteBusy=false}
}
function homePlayerSelectControl(p){return `<select id="homePlayerChoice" aria-label="対象選手を選択" ${state.players.length?'':'disabled'}>${state.players.length?state.players.map(item=>`<option value="${escapeHtml(item.id)}" ${item.id===p?.id?'selected':''}>No.${escapeHtml(item.number||'')} ${escapeHtml(item.name||'')}</option>`).join(''):'<option value="">選手未登録</option>'}</select>`}
function changeHomePlayer(select){const id=select.value;if(!state.players.some(p=>p.id===id)||id===state.lastPlayerId)return;select.blur();state.lastPlayerId=id;setLastPlayerId(id);ensureHomeSummarySync();render()}
function teamGameListPosition(id){
  const list=document.querySelector('#view .team-screen .analysis-game-list');
  const row=list&&[...list.querySelectorAll('[data-team-game-id]')].find(item=>item.dataset.teamGameId===id);
  return {id,scrollY:window.scrollY,listScrollTop:list?.scrollTop??0,rowOffset:row?row.getBoundingClientRect().top-list.getBoundingClientRect().top:null};
}
function restoreTeamGameListPosition(position){
  const list=document.querySelector('#view .team-screen .analysis-game-list');
  if(list){
    list.scrollTop=position.listScrollTop??0;
    const row=[...list.querySelectorAll('[data-team-game-id]')].find(item=>item.dataset.teamGameId===position.id);
    if(row&&Number.isFinite(position.rowOffset)){
      list.scrollTop+=row.getBoundingClientRect().top-list.getBoundingClientRect().top-position.rowOffset;
    }
  }
  window.scrollTo({top:position.scrollY??0,left:0,behavior:'auto'});
}
window.openTeamGame=(id)=>{state.teamReturn={teamMode:state.teamMode,teamTargetId:state.teamTargetId,...teamGameListPosition(id)};state.teamMode='game';state.teamTargetId=id;setDetailStatsView(id,'game');render();window.scrollTo(0,0)};
window.backTeam=()=>{const back=state.teamReturn;if(!back)return;state.teamMode=back.teamMode;state.teamTargetId=back.teamTargetId;state.teamReturn=null;render();requestAnimationFrame(()=>{if(state.tab==='team'&&!state.teamReturn&&!state.teamDetail&&state.teamMode===back.teamMode&&state.teamTargetId===back.teamTargetId)restoreTeamGameListPosition(back)})};
window.setTeamMonth=(changed='month')=>{const year=$('#teamMonthYear')?.value||'';let month=$('#teamMonthMonth')?.value||'';if(changed==='year')month='';state.teamReturn=null;state.teamDetail=null;state.teamTargetId=year&&month?`${year}-${month}`:'';render()};
window.openTeamStatDetail=(type)=>{state.teamDetail={type,scrollY:window.scrollY};history.pushState({r32TeamDetail:true},'');render();window.scrollTo(0,0)};
window.backTeamStatDetail=()=>{if(history.state?.r32TeamDetail){history.back();return}const y=state.teamDetail?.scrollY||0;state.teamDetail=null;render();requestAnimationFrame(()=>window.scrollTo(0,y))};
window.addEventListener('popstate',()=>{if(['team','gameDetail'].includes(state.tab)&&state.teamDetail){const y=state.teamDetail.scrollY||0;state.teamDetail=null;render();requestAnimationFrame(()=>window.scrollTo(0,y))}});

function teamTargetGames(){if(state.tab==='gameDetail')return state.games.filter(game=>game.id===state.selectedGameId);const games=filterByAggregationCondition(opponentFilteredGames('team'),state.teamMode,state.teamTargetId,state.teamPeriodStart,state.teamPeriodEnd);return gamesWithStats(filterByRegisteredGameCategory(games,state.teamCategoryId))}
function teamRawStatsForGames(games){const ids=new Set(games.map(g=>g.id));return state.stats.filter(s=>ids.has(s.gameId)&&statHasRegisteredData(s,games.find(g=>g.id===s.gameId)))}
function teamStatsForGames(games){const items=teamRawStatsForGames(games);return (state.tab==='gameDetail'||state.teamMode==='game')&&games.length===1?teamStatsForView(games[0],items,detailStatsView(games[0])):items}
function opponentInfoMeta(game){if(!game)return '';const category=game.category||'未設定',rank=opponentRankForGame(game,state.opponentTeams)||'未設定';return `<div class="opponent-summary-meta"><span>対戦チームカテゴリー：${escapeHtml(category)}</span><span>対戦チームランク：${escapeHtml(rank)}</span></div>`}
function teamGameList(games){return `<div class="analysis-target-games"><div class="section-title">対象試合一覧</div><div class="analysis-game-list compact">${games.map(g=>{const category=g.category||'未設定',rank=opponentRankForGame(g,state.opponentTeams)||'未設定',q=registeredQCountForGame(g);return `<button type="button" class="analysis-game-item" data-team-game-id="${escapeHtml(g.id)}" onclick="openTeamGame('${g.id}')"><div><b>${g.date||''}</b><small>カテゴリー：${escapeHtml(category)} / ランク：${escapeHtml(rank)} / 対象Q：${q}Q</small></div><div class="analysis-game-scoreline"><span>vs ${g.opponent||''}</span><b class="analysis-game-score">${scoreLine(g)}</b><em class="${resultClass(g)}">${resultWord(g)}</em></div></button>`}).join('')||'<div class="analysis-game-item"><div><b>選択した条件に該当する試合はありません</b></div></div>'}</div></div>`}
function teamFgSummary(s,type='FG'){const points=type==='2P'?num(s.twoPm)*2:type==='3P'?num(s.threePm)*3:num(s.twoPm)*2+num(s.threePm)*3,attempts=type==='2P'?num(s.twoPa):type==='3P'?num(s.threePa):num(s.twoPa)+num(s.threePa);return `<div class="team-detail-fg-summary"><span>${type}得点：<b>${points}点</b></span><span>1本あたり：<b>${attempts?(points/attempts).toFixed(2)+'点':'—'}</b></span></div>`}
function teamDetailType(type){return {pts:{kind:'value',title:'得点（PTS）',team:'チーム合計',col:'得点',value:s=>derived(s).pts,total:r=>derived(r).pts},ast:{kind:'value',title:'アシスト（AST）',team:'チーム合計',col:'アシスト',value:s=>s.ast,total:r=>r.ast},blk:{kind:'value',title:'ブロック（BLK）',team:'チーム合計',col:'ブロック',value:s=>s.blk,total:r=>r.blk},stl:{kind:'value',title:'スティール（STL）',team:'チーム合計',col:'スティール',value:s=>derived(s).stl,total:r=>derived(r).stl},reb:{kind:'value',title:'リバウンド（REB）',team:'チーム合計',col:'リバウンド',value:s=>derived(s).reb,total:r=>derived(r).reb},to:{kind:'value',title:'ターンオーバー（TO）',team:'チーム合計',col:'TO',value:s=>derived(s).to,total:r=>derived(r).to},two:{kind:'shot',fgPoints:true,pointsLabel:'2P',title:'2ポイント 詳細',attempt:'2PA',made:'2PM',pct:'2P%',attemptValue:s=>s.twoPa,madeValue:s=>s.twoPm,totalAttempt:r=>r.twoPa,totalMade:r=>r.twoPm},three:{kind:'shot',fgPoints:true,pointsLabel:'3P',title:'3ポイント 詳細',attempt:'3PA',made:'3PM',pct:'3P%',attemptValue:s=>s.threePa,madeValue:s=>s.threePm,totalAttempt:r=>r.threePa,totalMade:r=>r.threePm},fg:{kind:'shot',fgPoints:true,title:'フィールドゴール 詳細',attempt:'FGA',made:'FGM',pct:'FG%',attemptValue:s=>derived(s).fga,madeValue:s=>derived(s).fgm,totalAttempt:r=>derived(r).fga,totalMade:r=>derived(r).fgm},ft:{kind:'shot',title:'フリースロー 詳細',attempt:'FTA',made:'FTM',pct:'FT%',attemptValue:s=>s.fta,madeValue:s=>s.ftm,totalAttempt:r=>r.fta,totalMade:r=>r.ftm},passCut:{kind:'value',title:'PI（インターセプト）',team:'チーム合計',col:'PI',value:s=>s.passCut,total:r=>r.passCut},dribbleCut:{kind:'value',title:'DS（スティール）',team:'チーム合計',col:'DS',value:s=>s.dribbleCut,total:r=>r.dribbleCut},stealOther:{kind:'value',title:'OTH（その他STL）',team:'チーム合計',col:'OTH',value:s=>s.stealOther,total:r=>r.stealOther},or:{kind:'value',title:'OR（オフェンスリバウンド）',team:'チーム合計',col:'OR',value:s=>s.or,total:r=>r.or},dr:{kind:'value',title:'DR（ディフェンスリバウンド）',team:'チーム合計',col:'DR',value:s=>s.dr,total:r=>r.dr},passMiss:{kind:'value',title:'PM（パスミス）',team:'チーム合計',col:'PM',value:s=>s.passMiss,total:r=>r.passMiss},dribbleMiss:{kind:'value',title:'DM（ドリブルミス）',team:'チーム合計',col:'DM',value:s=>s.dribbleMiss,total:r=>r.dribbleMiss},catchMiss:{kind:'value',title:'CM（キャッチミス）',team:'チーム合計',col:'CM',value:s=>s.catchMiss,total:r=>r.catchMiss},violation:{kind:'value',title:'VIO（バイオレーション）',team:'チーム合計',col:'VIO',value:s=>s.violation,total:r=>r.violation},otherTo:{kind:'value',title:'OTH（その他TO）',team:'チーム合計',col:'OTH',value:s=>s.otherTo,total:r=>r.otherTo}}[type]}
function teamDetailPlayerPlayingTime(games,playerId){let seconds=0,registered=false;for(const game of games){const view=(state.tab==='gameDetail'||state.teamMode==='game')?(state.detailStatsViews?.[game.id]||'game'):'game',match=String(view).match(/^q(\d+)$/),quarter=match?Number(match[1]):null,value=playerPlayingTime(game,playerId,quarter);if(value?.registered){registered=true;seconds+=Number(value.seconds)||0}}return registered?formatClock(seconds):'--:--'}
function teamDetailRows(games,def){const items=teamStatsForGames(games),order=new Map(state.players.map((p,i)=>[p.id,i]));return state.players.map(p=>{const playerItems=items.filter(x=>x.playerId===p.id),s=sumStats(playerItems),selectedView=(state.tab==='gameDetail'||state.teamMode==='game')&&games.length===1?detailStatsView(games[0]):'game',q=getPlayerTargetQuarterCount(p.id,games,playerItems,selectedView),registered=playerItems.length>0||q>0,playingTime=teamDetailPlayerPlayingTime(games,p.id);if(def.kind==='shot'){const att=def.attemptValue(s),made=def.madeValue(s);return {player:p,q,key:att,registered,playingTime,html:`<div class="team-detail-q">${q}Q</div><div>${att}</div><div>${made}</div><div>${pct(made,att)}</div>${def.fgPoints?teamFgSummary(s,def.pointsLabel):''}`}}const value=def.value(s);return {player:p,q,key:value,registered,playingTime,html:`<div class="team-detail-q">${q}Q</div><div>${value}</div>`}}).filter(x=>x.registered).sort((a,b)=>b.key-a.key||(order.get(a.player.id)??9999)-(order.get(b.player.id)??9999))}
function teamStatDetailView(){const type=state.teamDetail?.type,def=teamDetailType(type),games=teamTargetGames(),items=teamStatsForGames(games),r=sumStats(items),totalQ=totalQForGames(games);if(!def)return '';if(type==='to')r.teamTo=selectedTeamEvents(games).teamTo;const rows=teamDetailRows(games,def),total=def.kind==='shot'?{att:def.totalAttempt(r),made:def.totalMade(r)}:{value:def.total(r)};const totalHtml=def.kind==='shot'?`<div><span>試投数</span><b>${total.att}</b></div><div><span>成功数</span><b>${total.made}</b></div><div><span>成功率</span><b>${pct(total.made,total.att)}</b></div>`:`<div><span>${def.team}</span><b>${total.value}</b></div>`;const head=def.kind==='shot'?`<div>#</div><div>選手名</div><div>対象Q</div><div>${def.attempt}</div><div>${def.made}</div><div>${def.pct}</div>`:`<div>#</div><div>選手名</div><div>対象Q</div><div>${def.col}</div>`;return `<div class="analysis-screen team-screen team-stat-detail"><div class="analysis-back-row"><button class="btn ghost team-detail-back" onclick="backTeamStatDetail()">戻る</button></div><div class="team-detail-title">${def.title}</div><div class="team-detail-meta">対象試合数：${games.length}試合 / ${totalQ}Q</div><div class="card team-detail-total">${totalHtml}${def.fgPoints?teamFgSummary(r,def.pointsLabel):''}</div><div class="team-detail-table ${def.kind==='shot'?'shot':'value'}"><div class="team-detail-row header">${head}</div>${type==='to'&&r.teamTo?`<div class="team-detail-row"><div>—</div><div>チームTO</div><div>—</div><div>${r.teamTo}</div></div>`:''}${rows.map((row,i)=>`<div class="team-detail-row"><div>${i+1}</div><div>#${row.player.number||''} ${row.player.name||''}<small class="team-detail-player-min" aria-label="出場時間 ${row.playingTime}">${row.playingTime}</small></div>${row.html}</div>`).join('')||'<div class="team-detail-empty">該当する選手がいません</div>'}</div></div>`}
function teamTapAttr(type){return ` class="analysis-basic-card team-stat-tappable" role="button" tabindex="0" onclick="openTeamStatDetail('${type}')"`}
function teamAnalysisBasic(r){const d=derived(r);return `<div class="analysis-basic">${[['pts','PTS（ポイント）',d.pts],['ast','AST（アシスト）',r.ast],['blk','BLK（ブロック）',r.blk],['stl','STL（スティール）',d.stl],['reb','REB（OR+DR）',d.reb],['to','TO（ターンオーバー）',d.to]].map(([type,lab,val])=>`<div${teamTapAttr(type)}><span>${lab}</span><b>${statVal(val,1,false)}</b></div>`).join('')}</div><div class="basic-stats-fouls"><span>FOUL ${statVal(r.pf,1,false)}</span><span>被FOUL ${statVal(r.fouled,1,false)}</span></div>`}
function teamStatsHeading(game){return `<div class="team-stats-heading"><div class="section-title">チーム合計スタッツ</div>${game?`<button type="button" class="btn ghost small team-history-button" onclick="openGameHistory('${game.id}')">履歴</button>`:''}</div>`}
function teamAnalysisShots(r){const d=derived(r),groups=[['two','2ポイント','2PA','2PM','2P%',r.twoPa,r.twoPm,pct(r.twoPm,r.twoPa)],['three','3ポイント','3PA','3PM','3P%',r.threePa,r.threePm,pct(r.threePm,r.threePa)],['fg','フィールドゴール','FGA','FGM','FG%',d.fga,d.fgm,pct(d.fgm,d.fga)],['ft','フリースロー','FTA','FTM','FT%',r.fta,r.ftm,pct(r.ftm,r.fta)]];return `<div class="card analysis-shot-card"><div class="section-title">シュート内訳</div><div class="analysis-shot-grid">${groups.map(([type,title,a,m,p,av,mv,pv])=>`<div class="analysis-shot team-stat-tappable" role="button" tabindex="0" onclick="openTeamStatDetail('${type}')"><h3>${title}</h3><div class="analysis-shot-values"><div><span>${a}</span><b>${av}</b></div><div><span>${m}</span><b>${mv}</b></div><div class="pct"><span>${p}</span><b>${pv}</b></div></div></div>`).join('')}</div></div>`}
function teamAnalysisBreak(title,total,items,cls){return `<div class="analysis-break"><h3>${title}内訳</h3><div class="analysis-break-values ${cls}">${items.map(([type,short,long,val])=>`<div class="${isMobileView()?'team-stat-tappable':''}" ${isMobileView()?`role="button" tabindex="0" onclick="openTeamStatDetail('${type}')"`:''}><span>${short}</span><span>(${long})</span><b>${val}</b></div>`).join('')}</div><div class="analysis-break-total"><span>合計</span><b>${total}</b></div></div>`}
function teamAnalysisToBreakdown(r,d){const items=[['passMiss','PM','パスミス',r.passMiss],['dribbleMiss','DM','ドリブルミス',r.dribbleMiss],['catchMiss','CM','キャッチミス',r.catchMiss],['violation','VIO','バイオレーション',r.violation],['otherTo','OTH','その他',r.otherTo],['to','合計',r.teamTo?'チームTO含む':'',d.to]];return `<div class="analysis-break analysis-to-break"><h3>TO内訳</h3><div class="analysis-break-values cols6">${items.map(([type,short,long,val],i)=>`<div class="${i===5?'analysis-total-cell ':''}${isMobileView()?'team-stat-tappable':''}" ${isMobileView()?`role="button" tabindex="0" onclick="openTeamStatDetail('${type}')"`:''}><span>${short}</span>${long?`<span>(${long})</span>`:''}<b>${val}</b></div>`).join('')}</div></div>`}
function teamAnalysisBreakdowns(r){const d=derived(r);return `<div class="analysis-break-grid balanced-breakdowns">${teamAnalysisBreak('STL',d.stl,[['passCut','PI','インターセプト',r.passCut],['dribbleCut','DS','スティール',r.dribbleCut],['stealOther','OTH','その他',r.stealOther]],'cols3')}${teamAnalysisBreak('REB',d.reb,[['or','OR','オフェンス',r.or],['dr','DR','ディフェンス',r.dr]],'cols2')}${teamAnalysisToBreakdown(r,d)}</div>`}
function teamView(){
  if(state.teamDetail)return teamStatDetailView();
  const eligibleGames=gamesWithStats(state.games);
  const tournaments=[...new Set(eligibleGames.map(g=>g.tournament).filter(Boolean))];
  const gameTargets=eligibleGames.map(g=>({id:g.id,label:`${g.date||''} vs ${g.opponent||''}`}));
  const tournamentTargets=tournaments.map(id=>({id,label:id}));
  const dayTargets=[...new Set(eligibleGames.map(g=>g.date).filter(Boolean))].sort().reverse().map(id=>({id,label:id}));
  const monthTargets=[...new Set(eligibleGames.map(g=>(g.date||'').slice(0,7)).filter(Boolean))].sort().reverse().map(id=>({id,label:id}));
  const targets={game:gameTargets,tournament:tournamentTargets,day:dayTargets,month:monthTargets}[state.teamMode]||[];
  const previousTarget=state.teamTargetId;
  if(state.teamMode==='all')state.teamTargetId='';
  else if(targets.length&&!targets.some(t=>t.id===state.teamTargetId))state.teamTargetId=targets[0].id;
  else if(!targets.length)state.teamTargetId='';
  if(state.teamMode==='game'&&state.teamTargetId&&state.teamTargetId!==previousTarget)setDetailStatsView(state.teamTargetId,'game');

  let targetControl='';
  if(['game','tournament'].includes(state.teamMode))targetControl=`<div class="analysis-target-row team-target-row"><label>対象選択<select id="teamTarget">${targets.map(t=>`<option value="${t.id}" ${t.id===state.teamTargetId?'selected':''}>${t.label}</option>`).join('')}</select></label></div>`;
  if(state.teamMode==='day')targetControl=`<div class="analysis-target-row team-target-row"><label>日付選択<input type="date" id="teamTarget" value="${state.teamTargetId||''}"></label></div>${dayCalendar('team',state.teamTargetId)}`;
  if(state.teamMode==='month'){
    const years=[...new Set(monthTargets.map(t=>t.id.slice(0,4)))];
    const year=(state.teamTargetId||monthTargets[0]?.id||'').slice(0,4);
    const months=monthTargets.filter(t=>t.id.startsWith(`${year}-`)).map(t=>t.id.slice(5,7));
    const month=(state.teamTargetId||monthTargets[0]?.id||'').slice(5,7)||months[0]||'';
    targetControl=`<div class="analysis-target-row team-target-row"><label>年選択<select id="teamMonthYear" onchange="setTeamMonth('year')">${years.map(x=>`<option value="${x}" ${x===year?'selected':''}>${x}</option>`).join('')}</select></label><label>月選択<select id="teamMonthMonth" onchange="setTeamMonth('month')">${months.map(x=>`<option value="${x}" ${x===month?'selected':''}>${x}</option>`).join('')}</select></label></div>`;
  }

  const games=teamTargetGames(),rawItems=teamRawStatsForGames(games),items=teamStatsForGames(games),r=sumStats(items),g=games[0],mobile=isMobileView();
  const modeTitle={all:'全期間',tournament:state.teamTargetId||'大会未選択',day:state.teamTargetId||'日付未選択',month:state.teamTargetId||'年月未選択'};
  const title=modeTitle[state.teamMode]||(g?`${g.tournament||'大会未登録'}　vs　${g.opponent||''}`:'試合未選択');
  const date=['all','tournament'].includes(state.teamMode)?dateRange(games):(state.teamMode==='game'?(g?.date||''):state.teamTargetId);
  const totalQ=totalQForGames(games),qInfo=state.teamMode==='game'?`対象試合数：${games.length}試合<span class="team-meta-line">Q数：${totalQ||num(g?.quarters)}Q</span>`:`対象試合数：${games.length}試合　総Q数：${totalQ}Q`;
  const rec=gameRecord(games),score=state.teamMode==='game'&&g?`<div class="analysis-score">${scoreLine(g)}<div class="sub">${resultText(g)} ${resultWord(g)}</div></div>`:`<div class="analysis-record"><div class="analysis-record-main">${rec.w}<span>勝</span>${rec.l}<span>敗</span>${rec.d}<span>分</span></div><div class="analysis-record-rate">勝率 ${rec.rate}%</div></div>`;
  const list=['tournament','all','day','month'].includes(state.teamMode)?teamGameList(games):'';
  const switcher=state.teamMode==='game'&&g?`${detailStatsViewControl(g,combinedQuarterStat(rawItems))}${detailUnregisteredNotice(g,combinedQuarterStat(rawItems))}`:'';
  const back=state.teamReturn?'<div class="analysis-back-row"><button class="btn ghost" onclick="backTeam()">戻る</button></div>':'';
  const kicker={all:'全期間',tournament:'対象大会',day:'対象日付',month:'対象年月',game:'対象試合'}[state.teamMode];
  const filter=state.teamReturn?'':`<div class="card analysis-filter-card team-filter-card"><div class="team-filter"><label>対象</label><div class="seg team-mode-seg">${[['game','試合'],['tournament','大会'],['all','全期間'],['day','日別'],['month','月別']].map(([id,label])=>`<button type="button" class="team-mode-btn ${state.teamMode===id?'active':''}" data-team-mode="${id}">${label}</button>`).join('')}</div>${targetControl}</div></div>`;
  return `<div class="analysis-screen team-screen">${back}<div class="analysis-title"><h2>チーム <small>TEAM</small></h2></div>${filter}<div class="card analysis-info analysis-summary-info"><div class="analysis-info-top"><div class="analysis-info-main"><div class="analysis-info-kicker">${kicker}</div><div class="analysis-match-line"><span class="analysis-trophy">🏆</span><span>${title}</span></div><div class="analysis-date">${date}</div><div class="analysis-date">${qInfo}</div>${switcher}</div>${score}</div>${list}<div class="analysis-game-basic"><div class="section-title">チーム合計スタッツ</div>${mobile?teamAnalysisBasic(r):analysisBasic(r,false)}</div></div>${mobile?teamAnalysisShots(r):analysisShots(r,false)}<div class="card analysis-break-card">${mobile?teamAnalysisBreakdowns(r):analysisBreakdowns(r,false)}</div>${!items.length?'<div class="card"><p class="sub">該当データなし</p></div>':''}</div>`;
}
function selectedTeamEvents(games){const view=(state.tab==='gameDetail'||state.teamMode==='game')&&games.length===1?detailStatsView(games[0]):'game';return teamEventTotals(games,view.startsWith('q')?Number(view.slice(1)):null)}
function teamEventSummaryHtml(games,personalTo){const t=selectedTeamEvents(games);return `<div class="card"><div class="section-title">チームスタッツ</div><div class="analysis-basic"><div><span>個人TO合計</span><b>${personalTo}</b></div><div><span>チームTO</span><b>${t.teamTo}</b></div><div><span>TO総合計</span><b>${personalTo+t.teamTo}</b></div><div><span>タイムアウト（自）</span><b>${t.ownTimeout}</b></div><div><span>タイムアウト（相手）</span><b>${t.opponentTimeout}</b></div></div><p class="sub">${Object.entries(TEAM_TURNOVERS).map(([key,label])=>escapeHtml(label)+' '+t.breakdown[key]).join(' ｜ ')}</p></div>`}
function teamViewV2(){
  if(state.teamDetail)return teamStatDetailView();
  const previousTeamTargetId=state.teamTargetId,eligibleGames=gamesWithStats(filterByRegisteredGameCategory(opponentFilteredGames('team'),state.teamCategoryId)),options=filterOptions(),targetControlHtml=targetControl('team',eligibleGames,state.teamMode,state.teamTargetId,state.teamPeriodStart,state.teamPeriodEnd);
  if(state.teamMode==='game'&&state.teamTargetId&&state.teamTargetId!==previousTeamTargetId)setDetailStatsView(state.teamTargetId,'game');
  const games=teamTargetGames(),rawItems=teamRawStatsForGames(games),items=teamStatsForGames(games),r=sumStats(items),g=games[0],mobile=isMobileView(),totalQ=totalQForGames(games),rec=gameRecord(games),quarterStatus=state.teamMode==='game'&&g?teamSelectedQuarterStatus(g,rawItems):'final';
  const modeTitle={all:'全期間',tournament:state.teamTargetId||'大会未選択',day:state.teamTargetId||'日付未選択',month:state.teamTargetId||'年月未選択',year:state.teamTargetId||'年未選択',period:`${state.teamPeriodStart||'開始日未指定'} ～ ${state.teamPeriodEnd||'終了日未指定'}`};
  const title=modeTitle[state.teamMode]||(g?`${g.tournament||'大会未登録'}　vs　${g.opponent||''}`:'試合未選択'),date=['all','tournament'].includes(state.teamMode)?dateRange(games):(state.teamMode==='game'?(g?.date||''):state.teamTargetId),qInfo=state.teamMode==='game'?'':`<span class="summary-counts"><span>対象試合数：${games.length}試合</span><span aria-hidden="true">｜</span><span>総Q数：${totalQ}Q</span></span>`;
  const score=state.teamMode==='game'?'':`<div class="analysis-record"><div class="analysis-record-main">${rec.w}<span>勝</span>${rec.l}<span>敗</span>${rec.d}<span>分</span></div><div class="analysis-record-rate">勝率 ${rec.rate}%</div></div>`,list=state.teamMode==='game'?'':teamGameList(games),switcher=state.teamMode==='game'&&g?teamGamePeriodControl(g,rawItems):'',back=state.teamReturn?'<div class="analysis-back-row"><button class="btn ghost" onclick="backTeam()">戻る</button></div>':'',kicker={all:'全期間',tournament:'対象大会',day:'対象日付',month:'対象年月',year:'対象年',period:'対象期間',game:'対象試合'}[state.teamMode];
  const filter=state.teamReturn?'':`<div class="card analysis-filter-card team-filter-card"><div class="analysis-filter upper-filter-layout">${filterSelect('teamCategory','カテゴリー',state.teamCategoryId,options.categories)}${rankRangeControl('team',options.ranks)}<div class="wide"><label>集計条件</label>${aggregationModeButtons('team',state.teamMode)}${targetControlHtml}</div></div></div>`;
  const personalTo=derived(r).to;r.teamTo=selectedTeamEvents(games).teamTo;
  const statsHtml=quarterStatus==='unregistered'?'<div class="card team-quarter-unregistered"><p class="sub">このQのチームスタッツは未登録です</p></div>':`<div class="analysis-game-basic">${teamStatsHeading(state.teamMode==='game'?g:null)}${mobile?teamAnalysisBasic(r):analysisBasic(r,false)}</div></div>${mobile?teamAnalysisShots(r):analysisShots(r,false)}<div class="card analysis-break-card">${mobile?teamAnalysisBreakdowns(r):analysisBreakdowns(r,false)}</div>`;
  return `<div class="analysis-screen team-screen">${back}<div class="analysis-title"><h2>チーム <small>TEAM</small></h2></div>${filter}<div class="card analysis-info analysis-summary-info"><div class="analysis-info-top"><div class="analysis-info-main"><div class="analysis-info-kicker">${kicker}</div><div class="analysis-match-line"><span class="analysis-trophy">🏆</span><span>${title}</span></div><div class="analysis-date">${date||''}</div>${state.teamMode==='game'?opponentInfoMeta(g):''}${qInfo?`<div class="analysis-date">${qInfo}</div>`:''}${switcher}</div>${score}</div>${list}${statsHtml}${teamEventSummaryHtml(games,personalTo)}${!items.length&&quarterStatus!=='unregistered'?'<div class="card"><p class="sub">選択した条件に該当する試合はありません</p></div>':''}</div>`;
}
const PREFECTURES=['北海道','青森県','岩手県','宮城県','秋田県','山形県','福島県','茨城県','栃木県','群馬県','埼玉県','千葉県','東京都','神奈川県','新潟県','富山県','石川県','福井県','山梨県','長野県','岐阜県','静岡県','愛知県','三重県','滋賀県','京都府','大阪府','兵庫県','奈良県','和歌山県','鳥取県','島根県','岡山県','広島県','山口県','徳島県','香川県','愛媛県','高知県','福岡県','佐賀県','熊本県','大分県','宮崎県','鹿児島県','沖縄県','海外','その他'];
let opponentDraft=null,opponentTeamSearch='',opponentPrefectureFilter='',opponentTeamSort='name',opponentTeamTypeFilter='all';
function escapeHtml(value=''){return String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]))}
function shotTypeButtonLabel(id){return id==='running_shot'?'ランニング/<br>ステップイン':escapeHtml(SHOT_TYPES[id]||'')}
function opponentPlacements(team={}){return Array.isArray(team?.tournamentPlacements)?team.tournamentPlacements:[]}
function validOpponentPlacements(team={}){return opponentPlacements(team).filter(isValidTournamentAchievement)}
// Show verified official participation separately from verified final achievements.
function visibleOpponentPlacements(team={}){return opponentPlacements(team).filter(item=>isJbaOfficialTournament(item,tournamentBrowserState.tournaments.find(t=>t.id===item.tournamentId))&&(isValidTournamentAchievement(item)||((item?.isOfficialGame===true||item?.officialMatchClassification==='official')&&item.resultConfirmed===false&&Boolean(placementSeason(item))&&Boolean(String(item.tournamentName||item.name||item.tournamentId||'').trim())&&/出場|参加/u.test(String(item.placementLabel||item.placement||'')))))}
function normalizedOpponentPlacementRank(item={}){
  const derived=placementLabelToRank(item.placementLabel||item.placement);if(derived)return derived;
  const stored=String(item.placementRank||item.seasonRank||item.rankValue||'').trim();
  if(stored==='B+')return 'B';
  return OPPONENT_RANKS.includes(stored)?stored:'';
}
function normalizeOpponentPlacementForCurrentRanks(item={}){
  return normalizeTournamentPlacementRanks([item])[0];
}
function opponentTeamDisplayRank(team={}){
  const calculated=calculateSeasonalTeamRank(validOpponentPlacements(team));
  return calculated.overallRank||null;
}
function opponentTeamPreviousRank(team={}){
  const calculated=calculateSeasonalTeamRank(validOpponentPlacements(team));
  return calculated.seasonRanks[calculated.previousSeason]?.rank||null;
}
function opponentTeamNameCompare(a,b){return String(a.teamName||'').localeCompare(String(b.teamName||''),'ja',{sensitivity:'base',numeric:true})}
const OPPONENT_TEAM_TYPE_FILTERS=['all','school','club'];
function opponentTeamTypeKey(team={}){
  const explicit=String(team.teamType||'').normalize('NFKC').trim();
  if(/中学校|中学部|中学/u.test(explicit))return 'school';
  if(/クラブ/u.test(explicit))return 'club';
  const name=String(team.teamName||team.normalizedTeamName||'').normalize('NFKC').trim();
  if(/中学校|中学部/u.test(name)||/(?:^|[・\s])中$/u.test(name))return 'school';
  return 'unclassified';
}
function opponentTeamTypeLabel(type='all'){return type==='school'?'中学校':type==='club'?'クラブチーム':type==='unclassified'?'未分類':'総合'}
function opponentTeamTypeTeams(type=opponentTeamTypeFilter,teams=state.opponentTeams){return type==='all'?[...teams]:teams.filter(team=>opponentTeamTypeKey(team)===type)}
function opponentTeamTypeTabsHtml(){const all=state.opponentTeams.length,school=opponentTeamTypeTeams('school').length,club=opponentTeamTypeTeams('club').length;return `<div class="opponent-team-type-tabs" role="group" aria-label="チーム区分"><button type="button" class="opponent-team-type-tab ${opponentTeamTypeFilter==='all'?'active':''}" onclick="setOpponentTeamTypeFilter('all')">総合 <span>${all}</span></button><button type="button" class="opponent-team-type-tab ${opponentTeamTypeFilter==='school'?'active':''}" onclick="setOpponentTeamTypeFilter('school')">中学校 <span>${school}</span></button><button type="button" class="opponent-team-type-tab ${opponentTeamTypeFilter==='club'?'active':''}" onclick="setOpponentTeamTypeFilter('club')">クラブチーム <span>${club}</span></button></div>`}
window.setOpponentTeamTypeFilter=type=>{if(!OPPONENT_TEAM_TYPE_FILTERS.includes(type))return;opponentTeamTypeFilter=type;render()}
function visibleOpponentTeams(){const query=String(opponentTeamSearch||'').normalize('NFKC').trim().toLocaleLowerCase('ja'),rankOrder=[...OPPONENT_RANKS].reverse();return state.opponentTeams.filter(team=>{const name=String(team.teamName||'').normalize('NFKC').toLocaleLowerCase('ja'),matchesType=opponentTeamTypeFilter==='all'||opponentTeamTypeKey(team)===opponentTeamTypeFilter;return matchesType&&(!query||name.includes(query))&&(!opponentPrefectureFilter||(opponentPrefectureFilter==='未設定'?!team.prefecture:team.prefecture===opponentPrefectureFilter))}).sort((a,b)=>{if(opponentTeamSort==='rank'){const ai=rankOrder.indexOf(opponentTeamDisplayRank(a)),bi=rankOrder.indexOf(opponentTeamDisplayRank(b)),ar=ai<0?rankOrder.length:ai,br=bi<0?rankOrder.length:bi;return ar-br||opponentTeamNameCompare(a,b)}if(opponentTeamSort==='power-desc'||opponentTeamSort==='power-asc'){const av=opponentTeamPowerValue(a),bv=opponentTeamPowerValue(b),aValid=av!==null,bValid=bv!==null;if(aValid!==bValid)return aValid?-1:1;if(!aValid)return opponentTeamNameCompare(a,b);const aZero=av===0,bZero=bv===0;if(aZero!==bZero)return aZero?1:-1;if(aZero&&bZero)return opponentTeamNameCompare(a,b);const difference=opponentTeamSort==='power-desc'?bv-av:av-bv;return difference||opponentTeamNameCompare(a,b)}return opponentTeamNameCompare(a,b)})}
function normalizedOpponentName(value=''){return String(value||'').normalize('NFKC').trim().toLocaleLowerCase('ja')}
function gamesForOpponentTeam(team={}){const names=new Set([team.teamName,team.normalizedTeamName].map(normalizedOpponentName).filter(Boolean)),matches=state.games.filter(game=>game.opponentTeamId===team.id||(!game.opponentTeamId&&[game.opponent,game.opponentTeamName].some(name=>names.has(normalizedOpponentName(name)))));return [...new Map(matches.map(game=>[game.id,game])).values()]}
function opponentPlacementResult(item={}){if(item.wins!=null||item.losses!=null||item.draws!=null)return `${Number(item.wins||0)}勝${Number(item.losses||0)}敗${Number(item.draws||0)}分`;if(item.result)return item.result;return ''}
const opponentTeamPowerCache=new WeakMap();
function opponentTeamPowerBreakdown(team={}){if(!team||typeof team!=='object')return calculateTeamPower([],{season:'2026-27'});const cached=opponentTeamPowerCache.get(team);if(cached)return cached;const power=calculateTeamPower(opponentPlacements(team),{season:'2026-27'});opponentTeamPowerCache.set(team,power);return power}
function opponentTeamPowerValue(team={}){const value=Number(opponentTeamPowerBreakdown(team).power);return Number.isFinite(value)&&value>=0?Math.round(value*10)/10:null}
function opponentHistoricalPowerBonus(team={}){const value=Number(opponentTeamPowerBreakdown(team).historicalAchievementBonus);return Number.isFinite(value)&&value>0?Math.round(value*10)/10:0}
function opponentPrefecturePower(team={}){const value=Number(opponentTeamPowerBreakdown(team).prefecturePower);return Number.isFinite(value)&&value>0?Math.round(value):0}
function opponentPrefecturePowerLabel(){return '本年度県大会'}
function opponentUpperTournamentPower(team={}){const value=Number(opponentTeamPowerBreakdown(team).upperTournamentPower);return Number.isFinite(value)&&value>0?Math.round(value):0}
function opponentTeamPowerStanding(team={},teams=state.opponentTeams){const power=opponentTeamPowerValue(team),values=teams.map(opponentTeamPowerValue).filter(value=>value!==null&&value>0);if(power===null||power<=0)return {rank:null,total:values.length,label:'対象外'};const rank=1+values.filter(value=>value>power).length;return {rank,total:values.length,label:`${rank}位 / ${values.length}チーム`}}
function opponentTeamDetailView(){const team=state.opponentTeams.find(item=>item.id===state.selectedOpponentTeamId);if(!team)return `<div class="card"><button class="btn ghost" onclick="backOpponentTeams()">戻る</button><p class="sub">対戦チームが見つかりません</p></div>`;const teamType=opponentTeamTypeKey(team),teamTypeLabel=opponentTeamTypeLabel(teamType),overallPowerStanding=opponentTeamPowerStanding(team,state.opponentTeams),typePowerStanding=teamType==='unclassified'?null:opponentTeamPowerStanding(team,opponentTeamTypeTeams(teamType)),placements=visibleOpponentPlacements(team),calculated=calculateSeasonalTeamRank(validOpponentPlacements(team)),seasonRanks=calculated.seasonRanks||{},overall=calculated.overallRank||'未評価',status=calculated.overallRankStatus,seasonOrder=[...new Set([...placements.map(placementSeason).filter(Boolean),...Object.keys(seasonRanks)])].sort((a,b)=>b.localeCompare(a)),games=gamesForOpponentTeam(team).sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')));const rankSeasonOrder=[...new Set([calculated.currentSeason,...seasonOrder])],seasonSummary=rankSeasonOrder.map(season=>{const past=season!==calculated.currentSeason,seasonLabel=seasonRanks[season]?.rank||'未評価';return `<div class="opponent-season-rank ${past?'previous':''}"><span>${escapeHtml(season)}${past?(season===calculated.previousSeason?'　前年度参考':'　過年度参考'):''}</span><b>${escapeHtml(seasonLabel)}</b></div>`}).join(''),placementHtml=seasonOrder.map(season=>{const records=placements.filter(item=>placementSeason(item)===season).map(item=>{const rank=item.teamPowerEligible===false&&/棄権/u.test(String(item.placementLabel||item.placement||''))?'Power対象外':isValidTournamentAchievement(item)?(normalizedOpponentPlacementRank(item)||'参加'):'順位未確認・Power対象外',result=opponentPlacementResult(item);return `<article class="opponent-record-card"><h3>${escapeHtml(item.tournamentName||item.name||'大会名未設定')}</h3><div>${escapeHtml(item.placementLabel||item.placement||'参加')}</div><div>ランク：<b>${escapeHtml(rank)}</b></div>${result?`<div>勝敗：${escapeHtml(result)}</div>`:''}</article>`}).join('');return `<section class="opponent-season-records"><h3>${escapeHtml(season)}${season===calculated.previousSeason?' <small>前年度</small>':''}</h3><div class="opponent-record-list">${records}</div></section>`}).join('')||'<p class="sub">大会記録はありません</p>',gameHtml=games.map(game=>`<button type="button" class="opponent-game-record" onclick="openGameDetail('${game.id}')"><span>${escapeHtml(game.date||'日付未設定')}</span><strong>${escapeHtml(game.tournament||'大会未登録')}</strong><span>${escapeHtml(scoreLine(game))}　${escapeHtml(resultWord(game))}</span><span>試合詳細を見る</span></button>`).join('')||'<p class="sub">対戦実績はありません</p>';return `<div class="analysis-screen opponent-team-detail"><div class="analysis-back-row"><button class="btn ghost" onclick="backOpponentTeams()">戻る</button></div><div class="analysis-title"><h2>対戦チーム詳細 <small>OPPONENT TEAM</small></h2></div><div class="card opponent-team-profile"><h1>${escapeHtml(team.teamName||'チーム名未設定')}</h1><p>${escapeHtml(team.prefecture||'都道府県未設定')}　・　${escapeHtml(teamTypeLabel)}</p><div class="opponent-overall-rank"><span>本年度チームランク</span><b>${escapeHtml(overall)}</b>${status!=='confirmed'?'<p>本年度の確定県大会成績がないため未評価です。</p>':''}</div><div class="opponent-season-ranks">${seasonSummary}</div><div class="opponent-detail-summary"><div><span>Team Power</span><b>${opponentTeamPowerValue(team)??'未設定'} / 1000</b></div><div><span>${opponentPrefecturePowerLabel(team)}</span><b>${opponentPrefecturePower(team)} / 700</b></div><div><span>過去実績平均</span><b>${opponentHistoricalPowerBonus(team)} / 100</b></div><div><span>上位大会実績</span><b>${opponentUpperTournamentPower(team)} / 200</b></div><div><span>Team Power総合順位</span><b>${escapeHtml(overallPowerStanding.label)}</b></div>${typePowerStanding?`<div><span>Team Power ${escapeHtml(teamTypeLabel)}順位</span><b>${escapeHtml(typePowerStanding.label)}</b></div>`:''}</div></div><section class="card"><div class="section-title">大会記録</div>${placementHtml}</section><section class="card"><div class="section-title">対戦実績</div><div class="opponent-game-list">${gameHtml}</div></section><section class="card"><div class="row" style="justify-content:space-between"><div class="section-title">登録選手</div>${state.user?`<button class="btn small ghost" onclick="editOpponentTeam('${team.id}')">編集</button>`:''}</div>${opponentRosterTable(team)}</section></div>`}
function opponentTeamListCard(id){return [...document.querySelectorAll('[data-opponent-team-id]')].find(card=>card.dataset.opponentTeamId===id)}
window.openOpponentTeamDetail=id=>{const card=opponentTeamListCard(id);state.opponentTeamListReturnPosition={id,top:card?.getBoundingClientRect().top??null,scrollY:window.scrollY};state.opponentTeamListReturnPosition.fromTournament=state.tab==='opponentTournaments';state.selectedOpponentTeamId=id;state.tab='opponentTeamDetail';renderDetailAtTop({render,schedule:callback=>requestAnimationFrame(callback),scroll:options=>window.scrollTo(options)})}
window.backOpponentTeams=()=>{const position=state.opponentTeamListReturnPosition;state.selectedOpponentTeamId='';state.tab=position?.fromTournament?'opponentTournaments':'opponentTeams';render();setTimeout(()=>{const card=position?.id?opponentTeamListCard(position.id):null;if(card&&Number.isFinite(position?.top))window.scrollBy(0,card.getBoundingClientRect().top-position.top);else if(Number.isFinite(position?.scrollY))window.scrollTo(0,position.scrollY);state.opponentTeamListReturnPosition=null},0)}
function opponentTeamCardsHtml(teams){const standingTeams=opponentTeamTypeTeams(opponentTeamTypeFilter),standingLabel=opponentTeamTypeFilter==='all'?'総合':opponentTeamTypeLabel(opponentTeamTypeFilter);return teams.map(team=>`<div class="card opponent-team-card" role="button" tabindex="0" data-opponent-team-id="${escapeHtml(team.id)}" onclick="openOpponentTeamDetail('${team.id}')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openOpponentTeamDetail('${team.id}')}"><div><h3>${escapeHtml(team.teamName)}</h3><div class="opponent-team-meta"><span>${escapeHtml(team.prefecture||'都道府県未設定')}</span><span>区分：${escapeHtml(opponentTeamTypeLabel(opponentTeamTypeKey(team)))}</span><span>チームランク：${opponentTeamDisplayRank(team)||'未評価'}</span>${opponentTeamPreviousRank(team)?`<span>前年参考：${opponentTeamPreviousRank(team)}</span>`:''}<span>Team Power：${opponentTeamPowerValue(team)??'未設定'}</span><span>Team Power ${escapeHtml(standingLabel)}順位：${escapeHtml(opponentTeamPowerStanding(team,standingTeams).label)}</span><span>大会記録：${visibleOpponentPlacements(team).length}件</span></div></div>${state.user?`<button class="btn ghost" onclick="event.stopPropagation();editOpponentTeam('${team.id}')">編集</button>`:''}</div>`).join('')||'<div class="card"><p class="sub">検索条件に該当する対戦チームはありません</p></div>'}
function refreshOpponentTeamResults(){const teams=visibleOpponentTeams(),list=$('.opponent-team-list'),count=$('.opponent-team-result-count');if(list)list.innerHTML=opponentTeamCardsHtml(teams);if(count)count.textContent=`${teams.length}件`}
function opponentTeamsView(){const prefectures=[...new Set(state.opponentTeams.map(team=>team.prefecture).filter(Boolean))].sort((a,b)=>PREFECTURES.indexOf(a)-PREFECTURES.indexOf(b)||a.localeCompare(b,'ja')),teams=visibleOpponentTeams();return `<div class="analysis-screen opponent-teams-screen"><div class="analysis-title"><h2>対戦チーム <small>OPPONENT TEAMS</small></h2></div>${tournamentNavHtml('teams')}<div class="card opponent-team-list-header"><div class="section-title">対戦チーム一覧</div>${opponentTeamTypeTabsHtml()}<div class="opponent-team-tools"><label>チーム名検索<input id="opponentTeamSearch" type="search" value="${escapeHtml(opponentTeamSearch)}" placeholder="チーム名を入力"></label><label>都道府県<select id="opponentPrefectureFilter"><option value="">すべて</option>${prefectures.map(pref=>`<option value="${escapeHtml(pref)}" ${pref===opponentPrefectureFilter?'selected':''}>${escapeHtml(pref)}</option>`).join('')}<option value="未設定" ${opponentPrefectureFilter==='未設定'?'selected':''}>未設定</option></select></label><label>表示順<select id="opponentTeamSort"><option value="name" ${opponentTeamSort==='name'?'selected':''}>名前順</option><option value="rank" ${opponentTeamSort==='rank'?'selected':''}>ランク順（高い順）</option><option value="power-desc" ${opponentTeamSort==='power-desc'?'selected':''}>Team Power（高い順）</option><option value="power-asc" ${opponentTeamSort==='power-asc'?'selected':''}>Team Power（低い順）</option></select></label></div><div class="opponent-team-result-count">${teams.length}件</div>${state.user?'<div class="row"><button class="btn" id="addOpponentTeam">＋ 新規対戦チーム登録</button><button class="btn ghost" onclick="retryPhotoRosterImport()">画像の選手名簿を登録</button></div>':'<p class="sub">登録・編集には管理者ログインが必要です。</p>'}</div><div class="opponent-team-list">${opponentTeamCardsHtml(teams)}</div></div>`}
async function import2026HyogoMen(){if(!requireLogin())return;if(!confirm('PDF確認済みの47チームと大会結果を対戦チームマスタへ登録しますか？'))return;const tournament=TOURNAMENT_2026_HYOGO_U15_MEN,existingByName=new Map(state.opponentTeams.map(team=>[normalizeImportedTeamName(team.normalizedTeamName||team.teamName),team]));let created=0,updated=0,results=0,duplicates=0;await setDoc(doc(db,'tournaments',tournament.id),{...tournament,updatedAt:serverTimestamp(),createdAt:serverTimestamp()},{merge:true});for(let index=0;index<TEAMS_2026_HYOGO_U15_MEN.length;index++){const imported=TEAMS_2026_HYOGO_U15_MEN[index],existing=existingByName.get(imported.normalizedTeamName),id=existing?.id||`${tournament.id}-${String(index+1).padStart(2,'0')}`,current=opponentPlacements(existing),placement={id:`${id}-${tournament.id}`,tournamentId:tournament.id,tournamentName:tournament.name,year:tournament.year,placement:imported.placementLabel,placementLabel:imported.placementLabel,numericPlacement:imported.placement,placementRank:placementLabelToRank(imported.placementLabel),rankValue:placementLabelToRank(imported.placementLabel),sortOrder:current.find(item=>item.tournamentId===tournament.id&&Number(item.year)===tournament.year)?.sortOrder??current.length,sourceType:'officialTournamentResult',resultConfirmed:true,updatedAt:new Date().toISOString()};const position=current.findIndex(item=>item.tournamentId===tournament.id&&Number(item.year)===tournament.year),placements=[...current];if(position>=0){placements[position]={...placements[position],...placement};duplicates++}else{placements.push({...placement,createdAt:new Date().toISOString()});results++}const rank=calculateOpponentTeamRank(placements),data={teamName:imported.teamName,normalizedTeamName:imported.normalizedTeamName,prefecture:tournament.prefecture,region:tournament.prefecture,category:tournament.category,year:tournament.year,tournamentPlacements:placements,calculatedRank:rank.rank,calculatedRankScore:rank.score,rankCalculatedAt:serverTimestamp(),sourceTournamentId:tournament.id,updatedAt:serverTimestamp()};if(existing)updated++;else{created++;data.createdAt=serverTimestamp()}await setDoc(doc(db,'opponentTeams',id),data,{merge:true})}modal(`<h2>大会登録完了</h2><div class="grid"><p>大会名：${tournament.name}</p><p>登録対象チーム数：47</p><p>新規登録チーム数：${created}</p><p>既存更新チーム数：${updated}</p><p>大会結果新規登録数：${results}</p><p>重複更新数：${duplicates}</p></div><div class="section-title">最終順位</div><p>1位 センターサークル<br>2位 North Wave<br>3位 BRAVE BIRDS<br>4位 Three B<br>5位 ゴッドドア<br>6位 DREAM SEEKER<br>7位 KARTER<br>8位 UNICORN BASKETBALL CLUB</p><button class="btn" id="closeModal">閉じる</button>`);$('#closeModal').onclick=closeModal
  await recalculatePersistedTeamRankAndPower('2026-27',[tournament.prefecture]);
}
async function importExistingGameOpponents(){if(!requireLogin())return;if(!confirm('既存試合の対戦相手名から、未登録チームを基本情報のみで補完しますか？'))return;const known=new Map(state.opponentTeams.map(team=>[normalizeImportedTeamName(team.normalizedTeamName||team.teamName),team])),groups=new Map();for(const game of state.games){const teamName=String(game.opponentTeamName||game.opponent||'').trim();if(!teamName)continue;const key=normalizeImportedTeamName(teamName);if(!groups.has(key))groups.set(key,{teamName,key,games:[]});groups.get(key).games.push(game)}let created=0,updated=0;for(const group of groups.values()){const existing=known.get(group.key),id=existing?.id||`game-opponent-${encodeURIComponent(group.key).replace(/%/g,'').slice(0,80)}`,categories=[...new Set(group.games.map(game=>game.category).filter(Boolean))],years=[...new Set(group.games.map(game=>getGameDateKey(game).slice(0,4)).filter(Boolean))],data={teamName:existing?.teamName||group.teamName,normalizedTeamName:group.key,categories,years,sourceType:existing?.sourceType||'registeredGames',registeredGameCount:group.games.length,updatedAt:serverTimestamp()};if(existing){updated++;await setDoc(doc(db,'opponentTeams',id),data,{merge:true})}else{created++;await setDoc(doc(db,'opponentTeams',id),{...data,prefecture:null,calculatedRank:null,calculatedRankScore:null,tournamentPlacements:[],createdAt:serverTimestamp()},{merge:true});known.set(group.key,{id,...data})}}modal(`<h2>試合対戦相手の補完完了</h2><p>試合内の一意対戦相手数：${groups.size}</p><p>新規登録チーム数：${created}</p><p>既存更新チーム数：${updated}</p><p>都道府県・大会順位・ランクは推測せず未設定です。</p><button class="btn" id="closeModal">閉じる</button>`);$('#closeModal').onclick=closeModal}
async function import2026OsakaMen(){if(!requireLogin())return;if(!confirm('PDF確認済みの大阪府大会24チーム・大会成績・24試合を登録しますか？'))return;const tournament=TOURNAMENT_2026_OSAKA_U15_MEN,existingByName=new Map(state.opponentTeams.map(team=>[normalizeImportedTeamName(team.normalizedTeamName||team.teamName),team])),teamByName=new Map();let created=0,updated=0,resultsCreated=0,resultsUpdated=0,matchesCreated=0,matchesUpdated=0;await setDoc(doc(db,'tournaments',tournament.id),{...tournament,updatedAt:serverTimestamp(),createdAt:serverTimestamp()},{merge:true});for(let index=0;index<TEAMS_2026_OSAKA_U15_MEN.length;index++){const imported=TEAMS_2026_OSAKA_U15_MEN[index],existing=existingByName.get(imported.normalizedTeamName),id=existing?.id||`${tournament.id}-${String(index+1).padStart(2,'0')}`,current=opponentPlacements(existing),previous=current.find(item=>item.tournamentId===tournament.id&&Number(item.year)===tournament.year),placement={id:`${id}-${tournament.id}`,tournamentId:tournament.id,tournamentName:tournament.name,year:tournament.year,placement:imported.placementLabel,placementLabel:imported.placementLabel,numericPlacement:imported.placement,placementRank:placementLabelToRank(imported.placementLabel),rankValue:placementLabelToRank(imported.placementLabel),sortOrder:previous?.sortOrder??current.length,sourceType:'officialTournamentPdf',resultConfirmed:true,updatedAt:new Date().toISOString()},placements=previous?current.map(item=>item===previous?{...item,...placement}:item):[...current,{...placement,createdAt:new Date().toISOString()}],rank=calculateOpponentTeamRank(placements),data={teamName:imported.teamName,normalizedTeamName:imported.normalizedTeamName,prefecture:tournament.prefecture,region:tournament.prefecture,category:tournament.category,teamType:'クラブチーム',year:tournament.year,tournamentPlacements:placements,calculatedRank:rank.rank,calculatedRankScore:rank.score,rankCalculatedAt:serverTimestamp(),sourceTournamentId:tournament.id,updatedAt:serverTimestamp()};if(existing){updated++}else{created++;data.createdAt=serverTimestamp()}if(previous)resultsUpdated++;else resultsCreated++;await setDoc(doc(db,'opponentTeams',id),data,{merge:true});const team={id,...existing,...data};existingByName.set(imported.normalizedTeamName,team);teamByName.set(imported.teamName,team)}for(const item of MATCHES_2026_OSAKA_U15_MEN){const id=`${tournament.id}-${item.date}-${item.court}-${item.gameNumber}`,ref=doc(db,'tournamentGames',id),snapshot=await getDoc(ref),teamA=teamByName.get(item.teamA),teamB=teamByName.get(item.teamB),winner=teamByName.get(item.winner),loser=teamByName.get(item.loser);if(snapshot.exists())matchesUpdated++;else matchesCreated++;await setDoc(ref,{...item,id,tournamentId:tournament.id,tournamentName:tournament.name,teamAId:teamA?.id||null,teamBId:teamB?.id||null,winnerTeamId:winner?.id||null,loserTeamId:loser?.id||null,updatedAt:serverTimestamp(),createdAt:snapshot.exists()?snapshot.data().createdAt||serverTimestamp():serverTimestamp()},{merge:true})}const review=MATCHES_2026_OSAKA_U15_MEN.filter(item=>item.requiresManualReview||item.sourceConflict);modal(`<h2>大阪府大会登録完了</h2><div class="grid"><p>大会名：${tournament.name}</p><p>登録対象チーム数：24</p><p>新規登録チーム数：${created}</p><p>既存更新チーム数：${updated}</p><p>大会成績新規登録数：${resultsCreated}</p><p>大会成績更新数：${resultsUpdated}</p><p>試合結果新規登録数：${matchesCreated}</p><p>試合結果更新数：${matchesUpdated}</p><p>要確認試合数：${review.length}</p></div><div class="section-title">最終順位</div><p>1位 KAGO CLUB<br>2位 REDFORCES<br>3位 SUN HEARTS<br>4位 T-SMILE</p><div class="section-title">要確認</div><p>${review.map(item=>`${item.round}：${item.teamA} 対 ${item.teamB}${item.sourcePrintedScore?`（PDF ${item.sourcePrintedScore}、得点未確定）`:item.sourceConflict?'（PDF対戦相手表記を補正）':'（得点要確認）'}`).join('<br>')}</p><button class="btn" id="closeModal">閉じる</button>`);$('#closeModal').onclick=closeModal
  await recalculatePersistedTeamRankAndPower('2026-27',[tournament.prefecture]);
}
window.import2026OsakaMen=import2026OsakaMen;
async function import2026OkayamaMen(){if(!requireLogin())return;if(!confirm('岡山県U15クラブ夏季大会の18チームと大会成績を登録しますか？'))return;const tournament=TOURNAMENT_2026_OKAYAMA_U15_MEN,existingByName=new Map(state.opponentTeams.map(team=>[normalizeImportedTeamName(team.normalizedTeamName||team.teamName),team]));let created=0,updated=0,resultsCreated=0,resultsUpdated=0;await setDoc(doc(db,'tournaments',tournament.id),{...tournament,updatedAt:serverTimestamp(),createdAt:serverTimestamp()},{merge:true});for(let index=0;index<TEAMS_2026_OKAYAMA_U15_MEN.length;index++){const imported=TEAMS_2026_OKAYAMA_U15_MEN[index],existing=existingByName.get(imported.normalizedTeamName),id=existing?.id||`${tournament.id}-${String(index+1).padStart(2,'0')}`,current=opponentPlacements(existing),previous=current.find(item=>item.tournamentId===tournament.id&&Number(item.year)===tournament.year),placement={id:`${id}-${tournament.id}`,tournamentId:tournament.id,tournamentName:tournament.name,year:tournament.year,placement:imported.placementLabel,placementLabel:imported.placementLabel,numericPlacement:imported.placement,placementRank:placementLabelToRank(imported.placementLabel),rankValue:placementLabelToRank(imported.placementLabel),sortOrder:previous?.sortOrder??current.length,sourceType:'confirmedTournamentResult',resultConfirmed:true,updatedAt:new Date().toISOString()},placements=previous?current.map(item=>item===previous?{...item,...placement}:item):[...current,{...placement,createdAt:new Date().toISOString()}],rank=calculateOpponentTeamRank(placements),data={teamName:imported.teamName,normalizedTeamName:imported.normalizedTeamName,prefecture:tournament.prefecture,region:tournament.prefecture,category:tournament.category,teamType:'クラブチーム',year:tournament.year,tournamentPlacements:placements,calculatedRank:rank.rank,calculatedRankScore:rank.score,rankCalculatedAt:serverTimestamp(),sourceTournamentId:tournament.id,updatedAt:serverTimestamp()};if(existing)updated++;else{created++;data.createdAt=serverTimestamp()}if(previous)resultsUpdated++;else resultsCreated++;await setDoc(doc(db,'opponentTeams',id),data,{merge:true});existingByName.set(imported.normalizedTeamName,{id,...existing,...data})}modal(`<h2>岡山県大会登録完了</h2><div class="grid"><p>大会名：${tournament.name}</p><p>カテゴリー：${tournament.category}</p><p>登録対象チーム数：${TEAMS_2026_OKAYAMA_U15_MEN.length}</p><p>新規登録チーム数：${created}</p><p>既存更新チーム数：${updated}</p><p>大会成績新規登録数：${resultsCreated}</p><p>大会成績更新数：${resultsUpdated}</p></div><div class="section-title">最終順位</div><p>1位 D's<br>2位 SunBraves<br>3位 KIZUNA<br>4位 CROSSLINK<br>5位 IBC STARS<br>6位 SOJA NAVY SHRINES<br>7位 Southern Cross<br>8位 ダルマーズ</p><div class="section-title">初戦敗退</div><p>ADAPT FR / ADAPT Vivid / NEW LOOK SPURS / トライフープ岡山U15 / TITANS / FIVE STARS / WEAST / ADAPT Quest / ADAPT KG / GEMSTONE</p><button class="btn" id="closeModal">閉じる</button>`);$('#closeModal').onclick=closeModal
  await recalculatePersistedTeamRankAndPower('2026-27',[tournament.prefecture]);
}
window.import2026OkayamaMen=import2026OkayamaMen;
async function import2026NaraMen(){if(!requireLogin())return;if(!confirm('奈良県U15クラブチーム選手権大会の18チーム・大会実績・15試合を登録しますか？'))return;const tournament=TOURNAMENT_2026_NARA_U15_MEN,existingByName=new Map(state.opponentTeams.map(team=>[normalizeImportedTeamName(team.normalizedTeamName||team.teamName),team])),teamByName=new Map();let created=0,updated=0,resultsCreated=0,resultsUpdated=0,matchesCreated=0,matchesUpdated=0;await setDoc(doc(db,'tournaments',tournament.id),{...tournament,updatedAt:serverTimestamp(),createdAt:serverTimestamp()},{merge:true});for(let index=0;index<TEAMS_2026_NARA_U15_MEN.length;index++){const imported=TEAMS_2026_NARA_U15_MEN[index],existing=existingByName.get(imported.normalizedTeamName),id=existing?.id||`${tournament.id}-${String(index+1).padStart(2,'0')}`,current=opponentPlacements(existing),previous=current.find(item=>item.tournamentId===tournament.id&&Number(item.year)===tournament.year),rankValue=placementLabelToRank(imported.placementLabel),placement={id:`${id}-${tournament.id}`,tournamentId:tournament.id,tournamentName:tournament.name,year:tournament.year,placement:imported.placementLabel,placementLabel:imported.placementLabel,numericPlacement:imported.placement,placementRank:rankValue,rankValue,sortOrder:previous?.sortOrder??current.length,sourceType:'officialTournamentPdf',resultConfirmed:true,updatedAt:new Date().toISOString()},placements=previous?current.map(item=>item===previous?{...item,...placement}:item):[...current,{...placement,createdAt:new Date().toISOString()}],rank=calculateOpponentTeamRank(placements),data={teamName:imported.teamName,normalizedTeamName:imported.normalizedTeamName,prefecture:tournament.prefecture,region:tournament.prefecture,category:tournament.category,teamType:'クラブチーム',year:tournament.year,tournamentPlacements:placements,calculatedRank:rank.rank,calculatedRankScore:rank.score,rankCalculatedAt:serverTimestamp(),sourceTournamentId:tournament.id,updatedAt:serverTimestamp()};if(existing)updated++;else{created++;data.createdAt=serverTimestamp()}if(previous)resultsUpdated++;else resultsCreated++;await setDoc(doc(db,'opponentTeams',id),data,{merge:true});const team={id,...existing,...data};existingByName.set(imported.normalizedTeamName,team);teamByName.set(imported.teamName,team)}for(const item of MATCHES_2026_NARA_U15_MEN){const id=`${tournament.id}-${encodeURIComponent(item.round)}-${item.matchNumber}`,ref=doc(db,'tournamentGames',id),snapshot=await getDoc(ref),teamA=teamByName.get(item.teamA),teamB=teamByName.get(item.teamB),winner=teamByName.get(item.winner),loser=teamByName.get(item.loser);if(snapshot.exists())matchesUpdated++;else matchesCreated++;await setDoc(ref,{...item,id,tournamentId:tournament.id,tournamentName:tournament.name,teamAId:teamA?.id||null,teamBId:teamB?.id||null,winnerTeamId:winner?.id||null,loserTeamId:loser?.id||null,updatedAt:serverTimestamp(),createdAt:snapshot.exists()?snapshot.data().createdAt||serverTimestamp():serverTimestamp()},{merge:true})}modal(`<h2>奈良県大会登録完了</h2><div class="grid"><p>大会名：${tournament.name}</p><p>登録対象チーム数：${TEAMS_2026_NARA_U15_MEN.length}</p><p>新規登録チーム数：${created}</p><p>既存更新チーム数：${updated}</p><p>大会実績新規登録数：${resultsCreated}</p><p>大会実績更新数：${resultsUpdated}</p><p>試合結果新規登録数：${matchesCreated}</p><p>試合結果更新数：${matchesUpdated}</p></div><div class="section-title">大会結果</div><p>${TEAMS_2026_NARA_U15_MEN.map(team=>`${escapeHtml(team.teamName)}：${escapeHtml(team.placementLabel)}（${placementLabelToRank(team.placementLabel)}）`).join('<br>')}</p><button class="btn" id="closeModal">閉じる</button>`);$('#closeModal').onclick=closeModal
  await recalculatePersistedTeamRankAndPower('2026-27',[tournament.prefecture]);
}
async function import2026WakayamaMen(){
  if(!requireLogin())return;
  if(!confirm('和歌山県U15クラブ選手権大会の8チーム・大会実績・7試合を登録しますか？'))return;
  const tournament=TOURNAMENT_2026_WAKAYAMA_U15_MEN;
  const existingByName=new Map();
  for(const team of state.opponentTeams){const key=normalizeImportedTeamName(team.teamName||team.normalizedTeamName),items=existingByName.get(key)||[];items.push(team);existingByName.set(key,items)}
  const teamByName=new Map();
  let created=0,updated=0,resultsCreated=0,resultsUpdated=0,matchesCreated=0,matchesUpdated=0,duplicatesRemoved=0;
  await setDoc(doc(db,'tournaments',tournament.id),{...tournament,updatedAt:serverTimestamp(),createdAt:serverTimestamp()},{merge:true});
  for(let index=0;index<TEAMS_2026_WAKAYAMA_U15_MEN.length;index++){
    const imported=TEAMS_2026_WAKAYAMA_U15_MEN[index];
    const candidates=existingByName.get(imported.normalizedTeamName)||[];
    const existing=candidates.find(team=>!String(team.id||'').startsWith(`${tournament.id}-`))||candidates[0];
    const id=existing?.id||`${tournament.id}-${String(index+1).padStart(2,'0')}`;
    const current=opponentPlacements(existing);
    const previous=current.find(item=>item.tournamentId===tournament.id&&Number(item.year)===tournament.year);
    const placement={id:`${id}-${tournament.id}`,tournamentId:tournament.id,tournamentName:tournament.name,year:tournament.year,placement:imported.placementLabel,placementLabel:imported.placementLabel,numericPlacement:imported.placement,wins:imported.wins,placementRank:imported.rank,rankValue:imported.rank,sortOrder:previous?.sortOrder??current.length,sourceType:'officialTournamentPdf',resultConfirmed:true,updatedAt:new Date().toISOString()};
    const placements=previous?current.map(item=>item===previous?{...item,...placement}:item):[...current,{...placement,createdAt:new Date().toISOString()}];
    const rank=calculateOpponentTeamRank(placements);
    const data={teamName:imported.teamName,normalizedTeamName:imported.normalizedTeamName,prefecture:tournament.prefecture,region:tournament.prefecture,category:tournament.category,gender:tournament.gender,teamType:'クラブチーム',year:tournament.year,tournamentPlacements:placements,calculatedRank:rank.rank,calculatedRankScore:rank.score,rankCalculatedAt:serverTimestamp(),sourceTournamentId:tournament.id,updatedAt:serverTimestamp()};
    if(existing)updated++;else{created++;data.createdAt=serverTimestamp()}
    if(previous)resultsUpdated++;else resultsCreated++;
    await setDoc(doc(db,'opponentTeams',id),data,{merge:true});
    for(const duplicate of candidates.filter(team=>team.id!==id&&String(team.id||'').startsWith(`${tournament.id}-`))){await deleteDoc(doc(db,'opponentTeams',duplicate.id));duplicatesRemoved++}
    const team={id,...existing,...data};
    existingByName.set(imported.normalizedTeamName,[team]);
    teamByName.set(imported.teamName,team);
  }
  for(const item of MATCHES_2026_WAKAYAMA_U15_MEN){
    const id=`${tournament.id}-${encodeURIComponent(item.round)}-${item.matchNumber}`;
    const ref=doc(db,'tournamentGames',id),snapshot=await getDoc(ref);
    const teamA=teamByName.get(item.teamA),teamB=teamByName.get(item.teamB),winner=teamByName.get(item.winner),loser=teamByName.get(item.loser);
    if(snapshot.exists())matchesUpdated++;else matchesCreated++;
    await setDoc(ref,{...item,id,tournamentId:tournament.id,tournamentName:tournament.name,teamAId:teamA?.id||null,teamBId:teamB?.id||null,winnerTeamId:winner?.id||null,loserTeamId:loser?.id||null,updatedAt:serverTimestamp(),createdAt:snapshot.exists()?snapshot.data().createdAt||serverTimestamp():serverTimestamp()},{merge:true});
  }
  modal(`<h2>和歌山県大会登録完了</h2><div class="grid"><p>大会名：${tournament.name}</p><p>登録対象チーム数：${TEAMS_2026_WAKAYAMA_U15_MEN.length}</p><p>新規登録チーム数：${created}</p><p>既存更新チーム数：${updated}</p><p>大会実績新規登録数：${resultsCreated}</p><p>大会実績更新数：${resultsUpdated}</p><p>試合結果新規登録数：${matchesCreated}</p><p>試合結果更新数：${matchesUpdated}</p><p>重複統合数：${duplicatesRemoved}</p></div><div class="section-title">大会結果</div><p>${TEAMS_2026_WAKAYAMA_U15_MEN.map(team=>`${escapeHtml(team.teamName)}：${escapeHtml(team.placementLabel)}・${team.wins}勝（${team.rank}）`).join('<br>')}</p><button class="btn" id="closeModal">閉じる</button>`);
  $('#closeModal').onclick=closeModal;

  await recalculatePersistedTeamRankAndPower('2026-27',[tournament.prefecture]);
}
function openOpponentTeamForm(team={}){if(!requireLogin())return;opponentDraft={...team,tournamentPlacements:opponentPlacements(team).map(item=>normalizeOpponentPlacementForCurrentRanks(item)),players:opponentPlayers(team),playerNumbers:sortPlayerNumbers(team.playerNumbers)};renderOpponentTeamForm()}
function opponentRosterRows(){return opponentDraft.players.map((p,index)=>`<div class="opponent-roster-row" data-roster-row="${index}"><label>No.<input data-player-field="number" inputmode="numeric" maxlength="3" value="${escapeHtml(p.number)}"></label><label>名前<input data-player-field="name" value="${escapeHtml(p.name)}"></label><label>学年<select data-player-field="grade"><option value="">未設定</option>${[...new Set([...OPPONENT_GRADES,p.grade].filter(Boolean))].map(g=>`<option value="${escapeHtml(g)}" ${g===p.grade?'selected':''}>${escapeHtml(g)}</option>`).join('')}</select></label><label>身長 (cm)<input data-player-field="height" type="number" min="50" max="250" step="0.1" value="${escapeHtml(String(p.height))}"></label><button type="button" class="btn small danger" data-player-delete="${index}">削除</button></div>`).join('')||'<p class="sub">選手未登録</p>'}
function opponentRosterTable(team){const players=opponentPlayers(team);return players.length?`<div class="opponent-roster-table-wrap"><table class="opponent-roster-table"><thead><tr><th>No.</th><th>名前</th><th>学年</th><th>身長</th></tr></thead><tbody>${players.map(p=>`<tr><td>${escapeHtml(p.number)}</td><td>${escapeHtml(p.name||'未登録')}</td><td>${escapeHtml(p.grade||'—')}</td><td>${p.height!==''?`${escapeHtml(String(p.height))} cm`:'—'}</td></tr>`).join('')}</tbody></table></div>`:'<p class="sub">選手未登録</p>'}
window.retryPhotoRosterImport=()=>{if(!requireLogin())return;modal(`<h2>選手名簿を取り込む</h2><p class="sub">No.・名前・学年・身長のJSON名簿ファイルを選択するか、内容を貼り付けてください。同じ名簿の再登録はスキップします。</p><label>名簿ファイル<input id="rosterImportFile" type="file" accept=".json,application/json"></label><label>名簿データ<textarea id="rosterImportData" rows="8" style="width:100%;box-sizing:border-box" placeholder="JSON形式の名簿"></textarea></label><p id="rosterImportStatus" role="status"></p><div class="row"><button class="btn" id="confirmRosterImport">登録</button><button class="btn ghost" id="closeModal">閉じる</button></div>`);$('#rosterImportFile').onchange=async e=>{const file=e.target.files[0];if(file)$('#rosterImportData').value=await file.text()};$('#closeModal').onclick=closeModal;$('#confirmRosterImport').onclick=async()=>{const button=$('#confirmRosterImport'),status=$('#rosterImportStatus');button.disabled=true;try{const result=await ensurePhotoRosterImport(JSON.parse($('#rosterImportData').value));status.textContent=result.updated?`${result.updated}チームの選手名簿を登録しました`:'この名簿は登録済みです'}catch(error){status.textContent=`登録できませんでした：${error.message}`}finally{button.disabled=false}}};

function placementRows(){return opponentDraft.tournamentPlacements.map((item,index)=>{const currentRank=normalizedOpponentPlacementRank(item);return `<div class="opponent-placement" data-placement="${index}"><label>世代<select data-field="seasonId">${[...state.seasons].sort((a,b)=>b.sortOrder-a.sortOrder).map(season=>`<option value="${season.id}" ${season.id===(item.seasonId||seasonIdForLabel(placementSeason(item)))?'selected':''}>${escapeHtml(season.name)}</option>`).join('')}</select></label><label>大会名<input data-field="tournamentName" value="${escapeHtml(item.tournamentName||'')}"></label><label>大会順位<input data-field="placement" value="${escapeHtml(item.placement||item.placementLabel||'')}"></label><label>ランク<select data-field="placementRank"><option value="" ${!currentRank?'selected':''}>未設定</option>${[...OPPONENT_RANKS].reverse().map(rank=>`<option ${rank===currentRank?'selected':''}>${rank}</option>`).join('')}</select></label><button type="button" class="btn small ghost" data-placement-move="${index}">↑↓</button><button type="button" class="btn small danger" data-placement-delete="${index}">削除</button></div>`}).join('')||'<p class="sub">大会順位未登録</p>'}
function collectOpponentDraft(){const name=$('#opponentTeamName'),pref=$('#opponentPrefecture');if(name)opponentDraft.teamName=name.value.trim();if(pref)opponentDraft.prefecture=pref.value;document.querySelectorAll('[data-placement]').forEach(row=>{const item=opponentDraft.tournamentPlacements[Number(row.dataset.placement)];const previousPlacement=String(item.placement||item.placementLabel||'').trim();row.querySelectorAll('[data-field]').forEach(input=>item[input.dataset.field]=input.value.trim());if(item.placement!==previousPlacement){item.placementLabel=item.placement;if(item.resultConfirmed===false&&placementLabelToRank(item.placement)&&!/未確認|未検証|未確定/u.test(item.placement)){item.resultConfirmed=true;item.placementConfirmed=true;item.teamPowerEligible=true;}}const season=state.seasons.find(value=>value.id===item.seasonId);if(season){item.season=season.name;item.year=season.startYear}Object.assign(item,normalizeOpponentPlacementForCurrentRanks(item))});document.querySelectorAll('[data-roster-row]').forEach(row=>{const item=opponentDraft.players[Number(row.dataset.rosterRow)];row.querySelectorAll('[data-player-field]').forEach(input=>item[input.dataset.playerField]=input.value.trim())});}
function renderOpponentTeamForm(){const rank=calculateSeasonalTeamRank(opponentDraft.tournamentPlacements);modal(`<h2>${opponentDraft.id?'対戦チーム編集':'対戦チーム登録'}</h2><div class="form-grid"><label>チーム名<input id="opponentTeamName" value="${escapeHtml(opponentDraft.teamName||'')}"></label><label>都道府県<select id="opponentPrefecture"><option value="">都道府県を選択</option>${PREFECTURES.map(pref=>`<option value="${pref}" ${pref===opponentDraft.prefecture?'selected':''}>${pref}</option>`).join('')}</select></label></div><div class="opponent-rank-summary"><span>本年度チームランク</span><b>${rank.rank||'未評価'}</b><span>${rank.seasonRanks[rank.previousSeason]?.rank?`前年参考：${rank.seasonRanks[rank.previousSeason].rank}`:''}</span></div><div class="section-title">大会順位</div><div id="placementRows">${placementRows()}</div><button type="button" class="btn ghost" id="addPlacement">＋ 大会順位を追加</button><div class="section-title">選手登録</div><div id="opponentRosterRows">${opponentRosterRows()}</div><button type="button" class="btn ghost" id="addOpponentPlayer">＋ 選手を追加</button><div class="row game-form-actions"><button class="btn" id="saveOpponentTeam">保存</button><button class="btn ghost" id="closeModal">閉じる</button>${opponentDraft.id?'<button class="btn danger delete-right" id="deleteOpponentTeam">削除</button>':''}</div>`);document.querySelector('#modalRoot > .modal')?.classList.add('opponent-team-form-modal');bindOpponentTeamForm()}
function bindOpponentTeamForm(){document.querySelectorAll('[data-placement] input,[data-placement] select').forEach(input=>input.onchange=()=>{collectOpponentDraft();renderOpponentTeamForm()});$('#addPlacement').onclick=()=>{collectOpponentDraft();opponentDraft.tournamentPlacements.push({id:uid(),year:new Date().getFullYear(),tournamentName:'',placement:'',placementRank:'',sortOrder:opponentDraft.tournamentPlacements.length});renderOpponentTeamForm()};document.querySelectorAll('[data-placement-delete]').forEach(button=>button.onclick=()=>{if(confirm('この大会順位を削除しますか？')){collectOpponentDraft();opponentDraft.tournamentPlacements.splice(Number(button.dataset.placementDelete),1);renderOpponentTeamForm()}});document.querySelectorAll('[data-placement-move]').forEach(button=>button.onclick=()=>{collectOpponentDraft();const i=Number(button.dataset.placementMove),next=i===0?1:i-1;if(opponentDraft.tournamentPlacements[next]){[opponentDraft.tournamentPlacements[i],opponentDraft.tournamentPlacements[next]]=[opponentDraft.tournamentPlacements[next],opponentDraft.tournamentPlacements[i]];renderOpponentTeamForm()}});$('#addOpponentPlayer').onclick=()=>{collectOpponentDraft();opponentDraft.players.push({number:'',name:'',grade:'',height:''});renderOpponentTeamForm()};document.querySelectorAll('[data-player-delete]').forEach(button=>button.onclick=()=>{collectOpponentDraft();opponentDraft.players.splice(Number(button.dataset.playerDelete),1);renderOpponentTeamForm()});$('#saveOpponentTeam').onclick=saveOpponentTeam;bindGameFormCloseAction($('#closeModal'));const del=$('#deleteOpponentTeam');if(del)del.onclick=async()=>{if(state.games.some(game=>game.opponentTeamId===opponentDraft.id)){toast('登録済み試合で使用中のため削除できません');return}if(confirm('この対戦チームを削除しますか？')){await deleteDoc(doc(db,'opponentTeams',opponentDraft.id));closeModal()}}}
async function saveOpponentTeam(){
  collectOpponentDraft();
  opponentDraft.players=normalizeOpponentPlayers(opponentDraft.players);
  const rosterError=validateOpponentPlayers(opponentDraft.players);if(rosterError){toast(rosterError);return}
  opponentDraft.playerNumbers=sortPlayerNumbers(opponentDraft.players.map(p=>p.number));
  opponentDraft.tournamentPlacements=opponentDraft.tournamentPlacements.map(item=>normalizeOpponentPlacementForCurrentRanks(item));
  if(!opponentDraft.teamName||!opponentDraft.prefecture){toast('チーム名と都道府県は必須です');return}
  if(opponentDraft.tournamentPlacements.some(item=>!item.year||!item.tournamentName||!item.placement||(isValidTournamentAchievement(item)&&!normalizedOpponentPlacementRank(item)))){toast('大会順位の必須項目を入力してください');return}
  const keys=new Set();
  for(const item of opponentDraft.tournamentPlacements){
    const key=`${item.year}:${item.tournamentName}`;
    if(keys.has(key)){toast('同じ年度・大会名の大会順位がすでに登録されています。既存の登録内容を編集してください。');return}
    keys.add(key);
  }
  const duplicate=state.opponentTeams.find(team=>team.id!==opponentDraft.id&&String(team.teamName||'').trim()===opponentDraft.teamName&&team.prefecture===opponentDraft.prefecture);
  if(duplicate&&!confirm('同じチーム名と都道府県の対戦チームがすでに登録されています。登録を続けますか？'))return;
  const id=opponentDraft.id||uid();
  const placements=opponentDraft.tournamentPlacements.map((item,index)=>({...normalizeOpponentPlacementForCurrentRanks(item),sortOrder:index,updatedAt:new Date().toISOString(),createdAt:item.createdAt||new Date().toISOString()}));
  const rank=calculateSeasonalTeamRank(placements,{currentSeason:'2026-27'});
  const power=calculateTeamPower(placements,{season:'2026-27'});
  const data={...teamPowerPatch('2026-27',power),teamName:opponentDraft.teamName,prefecture:opponentDraft.prefecture,players:opponentDraft.players,playerNumbers:sortPlayerNumbers(opponentDraft.playerNumbers),tournamentPlacements:placements,seasonRanks:rank.seasonRanks,overallRank:rank.overallRank,overallRankScore:rank.overallScore,overallRankStatus:rank.overallRankStatus,calculatedRank:rank.rank,calculatedRankScore:rank.score,rankCalculatedAt:serverTimestamp(),updatedAt:serverTimestamp()};
  if(!opponentDraft.id)data.createdAt=serverTimestamp();
  await setDoc(doc(db,'opponentTeams',id),data,{merge:true});
  closeModal();
  toast('保存しました');
  try{await recalculatePersistedTeamRankAndPower('2026-27',[opponentDraft.prefecture]);toast('Team Power再計算済み')}
  catch(error){console.warn('Opponent team post-save recalculation failed',error);toast('保存しました（ランク・Power再計算は次回更新時に再実行されます）')}
}
window.editOpponentTeam=id=>openOpponentTeamForm(state.opponentTeams.find(team=>team.id===id)||{});
async function consolidateHyogoOpponentTeams(){
  if(!requireLogin()||!confirm('指定された兵庫県チーム9組を既存チームへ統合しますか？ 試合・大会試合の参照を移した後、重複側を削除します。'))return;
  let merged=0,gamesUpdated=0,tournamentGamesUpdated=0,missing=[];const snapshot=await getDocs(collection(db,'tournamentGames')),tournamentGames=snapshot.docs.map(item=>({id:item.id,...item.data()}));
  for(const pair of HYOGO_OPPONENT_TEAM_MERGES){const sourceKey=normalizeImportedTeamName(pair.sourceName),targetKey=normalizeImportedTeamName(pair.targetName),source=state.opponentTeams.find(team=>team.prefecture==='兵庫県'&&normalizeImportedTeamName(team.teamName)===sourceKey),target=state.opponentTeams.find(team=>team.prefecture==='兵庫県'&&normalizeImportedTeamName(team.teamName)===targetKey);if(!source)continue;if(!target){missing.push(pair.targetName);continue}if(source.id===target.id)continue;const combined=mergeOpponentTeamRecords(target,source),rank=calculateSeasonalTeamRank(combined.tournamentPlacements);delete combined.id;await setDoc(doc(db,'opponentTeams',target.id),{...combined,normalizedTeamName:targetKey,seasonRanks:rank.seasonRanks,overallRank:rank.overallRank,overallRankScore:rank.overallScore,overallRankStatus:rank.overallRankStatus,calculatedRank:rank.rank,calculatedRankScore:rank.score,rankCalculatedAt:serverTimestamp(),updatedAt:serverTimestamp()},{merge:true});for(const game of state.games){const patch=opponentReferencePatch(game,source,target);if(Object.keys(patch).length){await setDoc(doc(db,'games',game.id),{...patch,updatedAt:serverTimestamp()},{merge:true});gamesUpdated++}}for(const game of tournamentGames){const patch=opponentReferencePatch(game,source,target);if(Object.keys(patch).length){await setDoc(doc(db,'tournamentGames',game.id),{...patch,updatedAt:serverTimestamp()},{merge:true});tournamentGamesUpdated++}}await deleteDoc(doc(db,'opponentTeams',source.id));merged++}
  modal(`<h2>チーム統合完了</h2><p>統合：${merged}組</p><p>試合参照更新：${gamesUpdated}件</p><p>大会試合参照更新：${tournamentGamesUpdated}件</p>${missing.length?`<p>統合先未登録：${missing.map(escapeHtml).join(' / ')}</p>`:''}<p>All Blacks B・EPIC BASKETBALL CLUB U14は変更していません。</p><button class="btn" id="closeModal">閉じる</button>`);$('#closeModal').onclick=closeModal;
}
async function consolidate2025OsakaOpponentTeams(){
  if(!requireLogin())return;
  modal('<h2>大阪府チーム統合中</h2><p id="osakaMergeProgress">対象データを確認しています…</p><p class="sub">既存IDへ大会履歴と試合参照を移してから重複側を削除します。</p>');
  try{
    const teamSnapshot=await getDocs(collection(db,'opponentTeams')),teams=teamSnapshot.docs.map(item=>({id:item.id,...item.data()})),gameSnapshot=await getDocs(collection(db,'games')),games=gameSnapshot.docs.map(item=>({id:item.id,...item.data()})),tournamentSnapshot=await getDocs(collection(db,'tournamentGames')),tournamentGames=tournamentSnapshot.docs.map(item=>({id:item.id,...item.data()}));
    let merged=0,gamesUpdated=0,tournamentGamesUpdated=0,alreadyMerged=0;
    for(let index=0;index<OSAKA_2025_DUPLICATE_TEAM_MERGES.length;index++){
      const pair=OSAKA_2025_DUPLICATE_TEAM_MERGES[index],source=teams.find(team=>team.id===pair.sourceId),originalTarget=teams.find(team=>team.id===pair.targetId),progress=$('#osakaMergeProgress');
      if(progress)progress.textContent=`${index+1} / ${OSAKA_2025_DUPLICATE_TEAM_MERGES.length}組を処理中：${pair.teamName}`;
      if(!source){alreadyMerged++;continue}if(!originalTarget)throw new Error(`統合先チームが見つかりません：${pair.targetId}`);
      const target={...originalTarget,teamName:pair.teamName},combined=mergeOpponentTeamRecords(target,source),rank=calculateSeasonalTeamRank(combined.tournamentPlacements);delete combined.id;
      await setDoc(doc(db,'opponentTeams',target.id),{...combined,teamName:pair.teamName,normalizedTeamName:normalizeTeamNameForMatching(pair.teamName),category:'U15',seasonRanks:rank.seasonRanks,overallRank:rank.overallRank,overallRankScore:rank.overallScore,overallRankStatus:rank.overallRankStatus,calculatedRank:rank.rank,calculatedRankScore:rank.score,rankCalculatedAt:serverTimestamp(),updatedAt:serverTimestamp()},{merge:true});
      for(const game of games){const patch=opponentReferencePatch(game,source,target);if(Object.keys(patch).length){await setDoc(doc(db,'games',game.id),{...patch,updatedAt:serverTimestamp()},{merge:true});gamesUpdated++}}
      for(const game of tournamentGames){const patch=opponentReferencePatch(game,source,target);if(Object.keys(patch).length){await setDoc(doc(db,'tournamentGames',game.id),{...patch,updatedAt:serverTimestamp()},{merge:true});tournamentGamesUpdated++}}
      await deleteDoc(doc(db,'opponentTeams',source.id));merged++;
    }
    modal(`<h2>大阪府チーム統合完了</h2><p>統合：${merged}組 / 統合済み：${alreadyMerged}組</p><p>試合参照更新：${gamesUpdated}件</p><p>大会試合参照更新：${tournamentGamesUpdated}件</p><p>BC Alma枚方・EAST.O.ACADEMY・T-SMILEへの指定統合を含みます。</p><button class="btn" id="closeModal">閉じる</button>`);$('#closeModal').onclick=closeModal;
  }catch(error){console.error('OSAKA_TEAM_CONSOLIDATION_FAILED',error);modal(`<h2>大阪府チーム統合に失敗しました</h2><p>${escapeHtml(error?.message||String(error))}</p><p class="sub">完了済みの組は再実行時にスキップされます。</p><button class="btn" id="closeModal">閉じる</button>`);$('#closeModal').onclick=closeModal}
}

const HYOGO_2026_JWC_FINAL_VERSION='20261130-hyogo-jwc-final-v3';
const hyogo2026JwcEvents=()=>KINKI_2026_EVENTS.filter(event=>event.tournament.id==='2026-hyogo-jwc-qualifier-men');
let hyogoJwcImportRunning=false;
async function ensureHyogo2026JwcFinalImport(){
  if(!state.user||hyogoJwcImportRunning)return;
  hyogoJwcImportRunning=true;
  try{
    const ref=doc(db,'settings','app'),snapshot=await getDoc(ref);
    if(snapshot.data()?.hyogo2026JwcFinalVersion===HYOGO_2026_JWC_FINAL_VERSION)return;
    const events=hyogo2026JwcEvents(),plan=await planKinki2026Results(events);
    const stats=await applyKinki2026Results(plan,{},()=>{},events,{skipAmbiguous:true});
    const power=await recalculatePersistedTeamRankAndPower('2026-27',['兵庫県']);
    await setDoc(ref,{hyogo2026JwcFinalVersion:stats.skipped.length?'pending-review':HYOGO_2026_JWC_FINAL_VERSION,hyogo2026JwcFinalReport:{...stats,powerUpdated:power.updated,powerProcessed:power.processed},hyogo2026JwcFinalAt:serverTimestamp()},{merge:true});
    if(stats.skipped.length)console.warn(`兵庫JWC：${77-stats.skipped.length}/77枠反映。残り${stats.skipped.length}件は設定から照合してください`);
  }finally{hyogoJwcImportRunning=false}
}
const WAKAYAMA_2026_JWC_FINAL_VERSION='20261126-wakayama-jwc-final-v1';
const wakayama2026JwcEvents=()=>KINKI_2026_EVENTS.filter(event=>event.tournament.id==='2026-wakayama-jwc-qualifier-men');
let wakayamaJwcImportRunning=false;
async function ensureWakayama2026JwcFinalImport(){
  if(!state.user||wakayamaJwcImportRunning)return;
  wakayamaJwcImportRunning=true;
  try{
    const ref=doc(db,'settings','app'),snapshot=await getDoc(ref);
    if(snapshot.data()?.wakayama2026JwcFinalVersion===WAKAYAMA_2026_JWC_FINAL_VERSION)return;
    const events=wakayama2026JwcEvents(),plan=await planKinki2026Results(events);
    const stats=await applyKinki2026Results(plan,{},()=>{},events,{skipAmbiguous:true});
    const power=await recalculatePersistedTeamRankAndPower('2026-27',['和歌山県']);
    await setDoc(ref,{wakayama2026JwcFinalVersion:stats.skipped.length?'pending-review':WAKAYAMA_2026_JWC_FINAL_VERSION,wakayama2026JwcFinalReport:{...stats,powerUpdated:power.updated,powerProcessed:power.processed},wakayama2026JwcFinalAt:serverTimestamp()},{merge:true});
    if(stats.skipped.length)console.warn(`和歌山JWC：${17-stats.skipped.length}/17チーム反映。残り${stats.skipped.length}件は設定から照合してください`);
  }finally{wakayamaJwcImportRunning=false}
}
const KYOTO_2026_JWC_FINAL_VERSION='20261126-kyoto-jwc-final-v2';
const kyoto2026JwcEvents=()=>KINKI_2026_EVENTS.filter(event=>event.tournament.id==='2026-kyoto-jwc-qualifier-men');
let kyotoJwcImportRunning=false;
async function ensureKyoto2026JwcFinalImport(){
  if(!state.user||kyotoJwcImportRunning)return;
  kyotoJwcImportRunning=true;
  try{
    const ref=doc(db,'settings','app'),snapshot=await getDoc(ref);
    if(snapshot.data()?.kyoto2026JwcFinalVersion===KYOTO_2026_JWC_FINAL_VERSION)return;
    const events=kyoto2026JwcEvents(),plan=await planKinki2026Results(events);
    const stats=await applyKinki2026Results(plan,{},()=>{},events,{skipAmbiguous:true});
    const power=await recalculatePersistedTeamRankAndPower('2026-27',['京都府']);
    await setDoc(ref,{kyoto2026JwcFinalVersion:stats.skipped.length?'pending-review':KYOTO_2026_JWC_FINAL_VERSION,kyoto2026JwcFinalReport:{...stats,powerUpdated:power.updated,powerProcessed:power.processed},kyoto2026JwcFinalAt:serverTimestamp()},{merge:true});
    if(stats.skipped.length)console.warn(`京都JWC：${39-stats.skipped.length}/39チーム反映。残り${stats.skipped.length}件は設定から照合してください`);
  }finally{kyotoJwcImportRunning=false}
}
const OSAKA_2026_JWC_FINAL_VERSION='20261130-osaka-jwc-final-v2';
const osaka2026JwcEvents=()=>KINKI_2026_EVENTS.filter(event=>event.tournament.id==='2026-osaka-jwc-qualifier-men');
let osakaJwcImportRunning=false;
async function ensureOsaka2026JwcFinalImport(){
  if(!state.user||osakaJwcImportRunning)return;
  osakaJwcImportRunning=true;
  try{
    const ref=doc(db,'settings','app'),snapshot=await getDoc(ref);
    if(snapshot.data()?.osaka2026JwcFinalVersion===OSAKA_2026_JWC_FINAL_VERSION)return;
    const events=osaka2026JwcEvents(),plan=await planKinki2026Results(events);
    const stats=await applyKinki2026Results(plan,{},()=>{},events,{skipAmbiguous:true});
    const power=await recalculatePersistedTeamRankAndPower('2026-27',['大阪府']);
    await setDoc(ref,{osaka2026JwcFinalVersion:stats.skipped.length?'pending-review':OSAKA_2026_JWC_FINAL_VERSION,osaka2026JwcFinalReport:{...stats,powerUpdated:power.updated,powerProcessed:power.processed},osaka2026JwcFinalAt:serverTimestamp()},{merge:true});
    if(stats.skipped.length)console.warn(`大阪JWC：${162-stats.skipped.length}/162チーム反映。残り${stats.skipped.length}件は設定から照合してください`);
  }finally{osakaJwcImportRunning=false}
}
const NARA_2026_JWC_FINAL_VERSION='20261126-nara-jwc-final-v1';
const nara2026JwcEvents=()=>KINKI_2026_EVENTS.filter(event=>event.tournament.id==='2026-nara-jwc-qualifier-men');
let naraJwcImportRunning=false;
async function ensureNara2026JwcFinalImport(){
  if(!state.user||naraJwcImportRunning)return;
  naraJwcImportRunning=true;
  try{
    const ref=doc(db,'settings','app'),snapshot=await getDoc(ref);
    if(snapshot.data()?.nara2026JwcFinalVersion===NARA_2026_JWC_FINAL_VERSION)return;
    const events=nara2026JwcEvents(),plan=await planKinki2026Results(events);
    const stats=await applyKinki2026Results(plan,{},()=>{},events,{skipAmbiguous:true});
    const power=await recalculatePersistedTeamRankAndPower('2026-27',['奈良県']);
    await setDoc(ref,{nara2026JwcFinalVersion:stats.skipped.length?'pending-review':NARA_2026_JWC_FINAL_VERSION,nara2026JwcFinalReport:{...stats,powerUpdated:power.updated,powerProcessed:power.processed},nara2026JwcFinalAt:serverTimestamp()},{merge:true});
    if(stats.skipped.length)console.warn(`奈良JWC：${8-stats.skipped.length}/8チーム反映。残り${stats.skipped.length}件は設定から照合してください`);
  }finally{naraJwcImportRunning=false}
}
const SHIGA_2026_JWC_FINAL_VERSION='20261126-shiga-jwc-final-v1';
const shiga2026JwcEvents=()=>KINKI_2026_EVENTS.filter(event=>event.tournament.id==='2026-shiga-jwc-qualifier-men');
let shigaJwcImportRunning=false;
async function ensureShiga2026JwcFinalImport(){
  if(!state.user||shigaJwcImportRunning)return;
  shigaJwcImportRunning=true;
  try{
    const ref=doc(db,'settings','app'),snapshot=await getDoc(ref);
    if(snapshot.data()?.shiga2026JwcFinalVersion===SHIGA_2026_JWC_FINAL_VERSION)return;
    const events=shiga2026JwcEvents(),plan=await planKinki2026Results(events);
    const stats=await applyKinki2026Results(plan,{},()=>{},events,{skipAmbiguous:true});
    const power=await recalculatePersistedTeamRankAndPower('2026-27',['滋賀県']);
    await setDoc(ref,{shiga2026JwcFinalVersion:stats.skipped.length?'pending-review':SHIGA_2026_JWC_FINAL_VERSION,shiga2026JwcFinalReport:{...stats,powerUpdated:power.updated,powerProcessed:power.processed},shiga2026JwcFinalAt:serverTimestamp()},{merge:true});
    if(stats.skipped.length)console.warn(`滋賀JWC：${13-stats.skipped.length}/13チーム反映。残り${stats.skipped.length}件は設定から照合してください`);
  }finally{shigaJwcImportRunning=false}
}
window.openKinki2026ImportMenu=async(scope='all')=>{
  if(!requireLogin())return;
  modal('<h2>2026年度 近畿エリア大会</h2><p>既存登録状況とチーム名を照合しています…</p>');
  try{
    if(hyogoJwcImportRunning||wakayamaJwcImportRunning||kyotoJwcImportRunning||osakaJwcImportRunning||naraJwcImportRunning||shigaJwcImportRunning){closeModal();toast('JWCを自動反映中です');return;}
    const events=scope==='hyogoJwc'?hyogo2026JwcEvents():scope==='wakayamaJwc'?wakayama2026JwcEvents():scope==='kyotoJwc'?kyoto2026JwcEvents():scope==='osakaJwc'?osaka2026JwcEvents():scope==='naraJwc'?nara2026JwcEvents():scope==='shigaJwc'?shiga2026JwcEvents():KINKI_2026_EVENTS;
    const plan=await planKinki2026Results(events);
    const total=plan.eventSummary.reduce((sum,item)=>sum+item.changed,0);
    const pending=plan.reviews;
    const details=plan.eventSummary.map(item=>'<div class="season-admin-row"><b>'+escapeHtml(item.name)+'</b><span>'+item.total+'チーム / 登録済み照合 '+item.already+' / 追加・確認 '+item.changed+'</span></div>').join('');
    const choices=pending.map((item,index)=>'<label style="display:block;margin:10px 0"><b>'+escapeHtml(item.teamName)+'</b><span class="sub"> / '+escapeHtml(item.placementLabel)+'</span><select data-kinki-choice="'+escapeHtml(item.key)+'" style="display:block;width:100%;margin-top:4px"><option value="">統合先を選択</option>'+item.candidates.map(candidate=>'<option value="'+escapeHtml(candidate.id)+'">既存チーム：'+escapeHtml(candidate.teamName)+'（'+escapeHtml(candidate.prefecture)+'）</option>').join('')+'<option value="__NEW__">別チームとして新規登録</option></select></label>').join('');
    modal('<h2>2026年度 近畿エリア男子大会結果</h2><p class="sub">Jr.ウインターカップ府県予選（京都は男子全39チーム、9位以下は敗退段階を評価）、中学校夏季総体、CBG兵庫県予選を対象にします。全チームの大会参加情報と確定順位を区別し、未照合の順位はRank/Powerに使用しません。得点・出場時間・スタッツは変更せず、対戦チームの最新Rankは必要に応じて再同期します。</p><p>対象 '+plan.eventSummary.length+'大会 / 要反映 '+total+'チーム分 / 類似名の確認 '+pending.length+'件</p><div class="grid">'+details+'</div>'+(pending.length?'<div class="card" style="margin-top:12px"><h3>同名・類似名の照合</h3><p class="sub">誤統合を防ぐため、次のチームは個別に判断してください。</p>'+choices+'</div>':'')+'<div class="row" style="margin-top:12px"><button class="btn" id="applyKinki2026Import">確認した内容で登録</button><button class="btn ghost" id="closeModal">閉じる</button></div>');
    $('#closeModal').onclick=closeModal;
    $('#applyKinki2026Import').onclick=async()=>{
      const decisions={};
      for(const item of pending){
        const element=[...document.querySelectorAll('[data-kinki-choice]')].find(input=>input.getAttribute('data-kinki-choice')===item.key);
        if(!element?.value){toast('類似チーム名の統合先をすべて選択してください');return}
        decisions[item.key]=element.value;
      }
      modal('<h2>近畿エリア大会を登録中</h2><p id="kinkiImportProgress">0件を処理しました</p><p class="sub">処理中は画面を閉じず、操作を重複させないでください。</p>');
      try{
        const stats=await applyKinki2026Results(plan,decisions,(done,total)=>{
          const progress=$('#kinkiImportProgress');if(progress)progress.textContent=done+' / '+total+' 件の大会成績を確認';
        },events);
        let powerMessage='',powerFailed=false;
        try{
          const recalculation=await recalculatePersistedTeamRankAndPower('2026-27',scope==='hyogoJwc'?['兵庫県']:scope==='wakayamaJwc'?['和歌山県']:scope==='kyotoJwc'?['京都府']:scope==='osakaJwc'?['大阪府']:scope==='naraJwc'?['奈良県']:scope==='shigaJwc'?['滋賀県']:['兵庫県','大阪府','京都府','滋賀県','奈良県','和歌山県']);
          if(scope==='hyogoJwc')await setDoc(doc(db,'settings','app'),{hyogo2026JwcFinalVersion:HYOGO_2026_JWC_FINAL_VERSION,hyogo2026JwcFinalReport:{...stats,powerUpdated:recalculation.updated,powerProcessed:recalculation.processed},hyogo2026JwcFinalAt:serverTimestamp()},{merge:true});
          if(scope==='wakayamaJwc')await setDoc(doc(db,'settings','app'),{wakayama2026JwcFinalVersion:WAKAYAMA_2026_JWC_FINAL_VERSION,wakayama2026JwcFinalReport:{...stats,powerUpdated:recalculation.updated,powerProcessed:recalculation.processed},wakayama2026JwcFinalAt:serverTimestamp()},{merge:true});
          if(scope==='kyotoJwc')await setDoc(doc(db,'settings','app'),{kyoto2026JwcFinalVersion:KYOTO_2026_JWC_FINAL_VERSION,kyoto2026JwcFinalReport:{...stats,powerUpdated:recalculation.updated,powerProcessed:recalculation.processed},kyoto2026JwcFinalAt:serverTimestamp()},{merge:true});
          if(scope==='osakaJwc')await setDoc(doc(db,'settings','app'),{osaka2026JwcFinalVersion:OSAKA_2026_JWC_FINAL_VERSION,osaka2026JwcFinalReport:{...stats,powerUpdated:recalculation.updated,powerProcessed:recalculation.processed},osaka2026JwcFinalAt:serverTimestamp()},{merge:true});
          if(scope==='naraJwc')await setDoc(doc(db,'settings','app'),{nara2026JwcFinalVersion:NARA_2026_JWC_FINAL_VERSION,nara2026JwcFinalReport:{...stats,powerUpdated:recalculation.updated,powerProcessed:recalculation.processed},nara2026JwcFinalAt:serverTimestamp()},{merge:true});
          if(scope==='shigaJwc')await setDoc(doc(db,'settings','app'),{shiga2026JwcFinalVersion:stats.skipped.length?'pending-review':SHIGA_2026_JWC_FINAL_VERSION,shiga2026JwcFinalReport:{...stats,powerUpdated:recalculation.updated,powerProcessed:recalculation.processed},shiga2026JwcFinalAt:serverTimestamp()},{merge:true});
          powerMessage='Team Power再計算完了：対象 '+recalculation.processed+' チーム、更新 '+recalculation.updated+' チーム、試合側ランク同期 '+recalculation.gameRanksUpdated+' 件';
        }catch(e){
          console.error('KINKI_2026_RECALCULATE_FAILED',e);
          powerFailed=true;
          powerMessage='Team Power再計算は未完了です。大会実績登録と区別して再実行してください。原因：'+(e?.message||String(e));
        }
        modal('<h2>2026年度近畿エリア大会実績の登録完了</h2><p>新規大会：'+stats.tournaments+' / 新規チーム：'+stats.newTeams+' / 既存チーム更新：'+stats.updatedTeams+'</p><p>大会実績追加：'+stats.newPlacements+' / 大会実績更新：'+stats.updatedPlacements+' / 登録済みのため変更なし：'+stats.unchanged+'</p><p>'+escapeHtml(powerMessage)+'</p>'+(powerFailed?'<button class="btn" id="retryKinkiPower">Team Powerだけ再計算</button>':'')+'<button class="btn ghost" id="closeModal">閉じる</button>');
        $('#closeModal').onclick=()=>{closeModal();location.reload()};
        if(powerFailed)$('#retryKinkiPower').onclick=async()=>{
          const retry=$('#retryKinkiPower');retry.disabled=true;retry.textContent='再計算中…';
          try{
            const outcome=await recalculatePersistedTeamRankAndPower('2026-27',scope==='hyogoJwc'?['兵庫県']:scope==='wakayamaJwc'?['和歌山県']:scope==='kyotoJwc'?['京都府']:scope==='osakaJwc'?['大阪府']:scope==='naraJwc'?['奈良県']:scope==='shigaJwc'?['滋賀県']:['兵庫県','大阪府','京都府','滋賀県','奈良県','和歌山県']);
            if(scope==='hyogoJwc')await setDoc(doc(db,'settings','app'),{hyogo2026JwcFinalVersion:HYOGO_2026_JWC_FINAL_VERSION,hyogo2026JwcFinalReport:{...stats,powerUpdated:outcome.updated,powerProcessed:outcome.processed},hyogo2026JwcFinalAt:serverTimestamp()},{merge:true});
          if(scope==='wakayamaJwc')await setDoc(doc(db,'settings','app'),{wakayama2026JwcFinalVersion:WAKAYAMA_2026_JWC_FINAL_VERSION,wakayama2026JwcFinalReport:{...stats,powerUpdated:outcome.updated,powerProcessed:outcome.processed},wakayama2026JwcFinalAt:serverTimestamp()},{merge:true});
          if(scope==='kyotoJwc')await setDoc(doc(db,'settings','app'),{kyoto2026JwcFinalVersion:KYOTO_2026_JWC_FINAL_VERSION,kyoto2026JwcFinalReport:{...stats,powerUpdated:outcome.updated,powerProcessed:outcome.processed},kyoto2026JwcFinalAt:serverTimestamp()},{merge:true});
          if(scope==='osakaJwc')await setDoc(doc(db,'settings','app'),{osaka2026JwcFinalVersion:OSAKA_2026_JWC_FINAL_VERSION,osaka2026JwcFinalReport:{...stats,powerUpdated:outcome.updated,powerProcessed:outcome.processed},osaka2026JwcFinalAt:serverTimestamp()},{merge:true});
          if(scope==='naraJwc')await setDoc(doc(db,'settings','app'),{nara2026JwcFinalVersion:NARA_2026_JWC_FINAL_VERSION,nara2026JwcFinalReport:{...stats,powerUpdated:outcome.updated,powerProcessed:outcome.processed},nara2026JwcFinalAt:serverTimestamp()},{merge:true});
          if(scope==='shigaJwc')await setDoc(doc(db,'settings','app'),{shiga2026JwcFinalVersion:stats.skipped.length?'pending-review':SHIGA_2026_JWC_FINAL_VERSION,shiga2026JwcFinalReport:{...stats,powerUpdated:outcome.updated,powerProcessed:outcome.processed},shiga2026JwcFinalAt:serverTimestamp()},{merge:true});
            modal('<h2>Team Power再計算完了</h2><p>対象 '+outcome.processed+' チーム、更新 '+outcome.updated+' チーム、試合側ランク同期 '+outcome.gameRanksUpdated+' 件</p><button class="btn" id="closeModal">閉じる</button>');
            $('#closeModal').onclick=()=>{closeModal();location.reload()};
          }catch(error){console.error('KINKI_2026_POWER_RETRY_FAILED',error);toast('再計算失敗：'+(error?.message||String(error)));retry.disabled=false;retry.textContent='Team Powerだけ再計算'}
        };
      }catch(error){
        console.error('KINKI_2026_IMPORT_FAILED',error);
        modal('<h2>大会結果の一部登録に失敗しました</h2><p>'+escapeHtml(error?.message||String(error))+'</p><p class="sub">保存済みの結果は残ります。再実行時に大会・チーム単位で重複登録を防ぎます。</p><button class="btn" id="closeModal">閉じる</button>');$('#closeModal').onclick=closeModal;
      }
    };
  }catch(error){
    console.error('KINKI_2026_IMPORT_PLAN_FAILED',error);
    modal('<h2>大会結果の照合に失敗しました</h2><p>'+escapeHtml(error?.message||String(error))+'</p><button class="btn" id="closeModal">閉じる</button>');$('#closeModal').onclick=closeModal;
  }
};


const duplicateOpponentPairs = [
  ['和歌山県', 'クラブチーム', 'ASLEAD有田'],
  ['和歌山県', '中学校', '海南市立海南第三中学校'],
  ['和歌山県', '中学校', '岩出市立岩出中学校'],
  ['和歌山県', '中学校', '近畿大学附属和歌山中学校'],
  ['和歌山県', '中学校', '新宮市立城南中学校'],
  ['大阪府', '中学校', '阪南中学校'],
  ['和歌山県', 'クラブチーム', 'JOKER', 'JORKER'],
  ['大阪府', 'クラブチーム', 'Switch! U15', 'Sw!tch U15'],
];

function duplicateOpponentCandidates(teams, [prefecture, type, name, variant]) {
  return teams.filter(team => team.prefecture === prefecture && (
    (team.teamName === name && opponentTeamTypeLabel(opponentTeamTypeKey(team)) === type) ||
    (variant && team.teamName === variant)
  ));
}

async function readOpponentMergeCollection(name) {
  const snapshot = await getDocsFromServer(collection(db, name));
  return snapshot.docs.map(item => ({...item.data(), id: item.id}));
}

function duplicateOpponentReferencePatch(record, source, target) {
  const patch = opponentReferencePatch(record, source, target);
  const linkedNames = {
    opponent: 'opponentTeamId', opponentTeamName: 'opponentTeamId',
    teamA: 'teamAId', teamB: 'teamBId', winner: 'winnerTeamId', loser: 'loserTeamId',
  };
  for (const [nameField, idField] of Object.entries(linkedNames)) {
    if (record[idField] === source.id) patch[nameField] = target.teamName;
    else if (record[idField] || !['opponent', 'opponentTeamName'].includes(nameField)) delete patch[nameField];
    else delete patch[nameField];
  }
  return patch;
}

function comparableOpponentMergeRecord(record) {
  return JSON.stringify(record, (_key, value) => {
    if (!value || Array.isArray(value) || Object.getPrototypeOf(value) !== Object.prototype) return value;
    return Object.fromEntries(Object.keys(value).sort().map(key => [key, value[key]]));
  });
}

async function mergeReviewedOpponentPair(source, target) {
  const names = ['games', 'tournamentGames', 'publicGameSummaries'];
  const rows = await Promise.all(names.map(readOpponentMergeCollection));
  const changes = rows.flatMap((records, index) => records
    .filter(record => Object.keys(duplicateOpponentReferencePatch(record, source, target)).length)
    .map(record => doc(db, names[index], record.id)));
  const sourceRef = doc(db, 'opponentTeams', source.id);
  const targetRef = doc(db, 'opponentTeams', target.id);
  await runTransaction(db, async transaction => {
    const [from, to, ...references] = await Promise.all(
      [sourceRef, targetRef, ...changes].map(ref => transaction.get(ref))
    );
    if (!from.exists() || !to.exists()) throw new Error('チーム情報が変更されました。候補を開き直してください。');
    const currentSource = {...from.data(), id: from.id};
    const currentTarget = {...to.data(), id: to.id};
    if (comparableOpponentMergeRecord(currentSource) !== comparableOpponentMergeRecord(source) ||
        comparableOpponentMergeRecord(currentTarget) !== comparableOpponentMergeRecord(target)) {
      throw new Error('チーム情報が変更されました。候補を開き直してください。');
    }
    const targetPlacements = new Map(opponentPlacements(currentTarget)
      .filter(item => item.tournamentId).map(item => [item.tournamentId, item]));
    for (const item of opponentPlacements(currentSource)) {
      const other = targetPlacements.get(item.tournamentId);
      const label = result => result.placementLabel || result.placement || '';
      if (other && isValidTournamentAchievement(item) && isValidTournamentAchievement(other) && label(item) !== label(other)) {
        throw new Error('同じ大会に異なる順位が登録されています。大会記録を照合してください。');
      }
    }
    const combined = mergeOpponentTeamRecords(currentTarget, currentSource);
    combined.tournamentPlacements = combined.tournamentPlacements.map(item =>
      isValidTournamentAchievement(item) ? item : opponentPlacements(currentSource).find(other =>
        item.tournamentId && item.tournamentId === other.tournamentId && isValidTournamentAchievement(other)
      ) || item
    );
    delete combined.id;
    transaction.set(targetRef, {...combined, updatedAt: serverTimestamp()}, {merge: true});
    for (const item of references) {
      if (!item.exists()) continue;
      const patch = duplicateOpponentReferencePatch(item.data(), currentSource, currentTarget);
      if (Object.keys(patch).length) transaction.update(item.ref, patch);
    }
    transaction.delete(sourceRef);
  });
  return recalculatePersistedTeamRankAndPower(seasonLabelForId(state.activeSeasonId) || '2026-27');
}

async function persistOpponentTeamTypes() {
  const settingsRef = doc(db,'settings','app');
  if((await getDoc(settingsRef)).data()?.opponentTeamTypeBackfillComplete===true)return;
  await runTransaction(db,async transaction=>{
    const refs = opponentTeamTypeBackfill.map(({id})=>doc(db,'opponentTeams',id));
    const snapshots = await Promise.all(refs.map(ref=>transaction.get(ref)));
    let pending = false;
    for(const [index,snapshot] of snapshots.entries()){
      const current = snapshot.data();
      const expected = opponentTeamTypeBackfill[index];
      if(current?.teamName!==expected.teamName || current?.prefecture!==expected.prefecture){
        pending = true;
        continue;
      }
      const teamType = assignedOpponentTeamType({...current,id:snapshot.id});
      if(teamType)transaction.update(snapshot.ref,{teamType,updatedAt:serverTimestamp()});
    }
    if(!pending)transaction.set(settingsRef,{opponentTeamTypeBackfillComplete:true},{merge:true});
  });
}

async function persistRecoveredOpponentTeams() {
  const settingsRef = doc(db,'settings','app');
  const version = '20261130-v1';
  if((await getDoc(settingsRef)).data()?.opponentIdentityRepairVersion===version)return;

  const collections = ['games','tournamentGames','publicGameSummaries'];
  const records = await Promise.all(collections.map(readOpponentMergeCollection));
  let pending = false;
  for(const repair of opponentIdentityRepairs){
    const sourceRef = doc(db,'opponentTeams',repair.sourceId);
    const targetRef = doc(db,'opponentTeams',repair.targetId);
    const referenceRefs = records.flatMap((rows,index)=>rows
      .filter(row=>['opponentTeamId','teamAId','teamBId','winnerTeamId','loserTeamId']
        .some(field=>row[field]===repair.sourceId))
      .map(row=>doc(db,collections[index],row.id)));
    const completed = await runTransaction(db,async transaction=>{
      const [source,target,...references] = await Promise.all(
        [sourceRef,targetRef,...referenceRefs].map(ref=>transaction.get(ref))
      );
      if(!source.exists())return true;
      const from = {...source.data(),id:source.id};
      const to = target.exists()?{...target.data(),id:target.id}:null;
      const merged = recoveredOpponentTeam(repair,from,to);
      if(!merged)return false;

      const {id,...data} = merged;
      const season = seasonLabelForId(state.activeSeasonId)||'2026-27';
      const placements = data.tournamentPlacements;
      const rank = calculateSeasonalTeamRank(placements,{currentSeason:season});
      const power = calculateTeamPower(placements,{season});
      transaction.update(target.ref,{
        ...data,...teamCalculationPatch(to,season,rank,power,placements),
        updatedAt:serverTimestamp(),rankCalculatedAt:serverTimestamp()
      });
      for(const reference of references){
        if(!reference.exists())continue;
        const patch = duplicateOpponentReferencePatch(reference.data(),from,to);
        if(Object.keys(patch).length)transaction.update(reference.ref,patch);
      }
      transaction.delete(source.ref);
      return true;
    });
    if(!completed)pending = true;
  }
  if(pending)throw new Error('既存の対戦チーム情報が変わり、一部の統合を保留しました');
  await setDoc(settingsRef,{opponentIdentityRepairVersion:version},{merge:true});
}

window.openDuplicateOpponentReview = async () => {
  if (!requireLogin()) return;
  try {
    const teams = await readOpponentMergeCollection('opponentTeams');
    const groups = duplicateOpponentPairs.map(pair => ({pair, teams: duplicateOpponentCandidates(teams, pair)}))
      .filter(group => group.teams.length === 2 && (!group.pair[3] || new Set(group.teams.map(team => team.teamName)).size === 2));
    const details = team => escapeHtml(opponentPlacements(team).map(item =>
      [item.tournamentName || item.competitionName || item.tournamentId, item.placementLabel || item.placement].filter(Boolean).join(' ')
    ).join(' / ') || '大会記録なし');
    const rows = groups.map(({pair, teams}, index) =>
      '<section class="card"><h3>' + escapeHtml(pair[0] + ' ' + pair.slice(2).join(' / ')) + '</h3>' +
      teams.map((team, i) => '<p><b>' + (i + 1) + '. ' + escapeHtml(team.teamName) + '</b>　名簿 ' +
        opponentPlayers(team).length + '人<br>' + details(team) + '</p>').join('') +
      '<label>残す登録<select data-merge-target="' + index + '"><option value="">選択してください</option>' +
      teams.map((team, i) => '<option value="' + i + '">' + (i + 1) + '. ' + escapeHtml(team.teamName) + '</option>').join('') +
      '</select></label><button class="btn" data-merge-pair="' + index + '">統合する</button></section>'
    ).join('');
    modal('<h2>重複対戦チームの統合</h2>' + (rows || '<p>表示対象の重複候補はありません。</p>') +
      '<button class="btn ghost" id="closeModal">閉じる</button>');
    $('#closeModal').onclick = closeModal;
    let running = false;
    document.querySelectorAll('[data-merge-pair]').forEach(button => {
      button.onclick = async () => {
        const index = Number(button.dataset.mergePair);
        const selection = document.querySelector('[data-merge-target="' + index + '"]').value;
        if (running || selection === '') return;
        const targetIndex = Number(selection);
        const [source, target] = [groups[index].teams[1 - targetIndex], groups[index].teams[targetIndex]];
        if (!confirm(source.teamName + ' の成績・名簿・試合参照を選択した登録に移し、重複登録を削除しますか？')) return;
        running = true;
        button.disabled = true;
        try {
          await mergeReviewedOpponentPair(source, target);
          toast('統合とTeam Powerの再計算が完了しました');
          await window.openDuplicateOpponentReview();
        } catch (error) {
          toast('統合または再計算を完了できませんでした。' + (error?.message || String(error)));
          running = false;
          button.disabled = false;
        }
      };
    });
  } catch (error) {
    toast('候補の取得に失敗しました。' + (error?.message || String(error)));
  }
};

function settingsView(){
  const rows=[...state.seasons].sort((a,b)=>b.sortOrder-a.sortOrder).map(item=>`<div class="season-admin-row"><b>${escapeHtml(item.name)}</b><span>${item.status}${item.id===state.activeSeasonId?' / 現在':''}</span>${state.user&&item.id!==state.activeSeasonId?`<button class="btn small ghost" onclick="setActiveSeason('${item.id}')">現在の世代に設定</button>`:''}</div>`).join('');
  const generationActions=state.user?'<div class="row"><button class="btn" onclick="openSeasonForm()">新しい世代を作成</button><button class="btn ghost" onclick="backupSeasonData()">migration前バックアップ</button><button class="btn ghost" onclick="migrateSeasonData()">Season migration</button></div>':'';
  const adminActions=state.user?'<button class="btn" onclick="rebuildPublicGameSummaries()">公開試合Summaryを再構築</button><button class="btn ghost" onclick="openDuplicateOpponentReview()">重複対戦チームの統合</button><button class="btn" onclick="recalculateAllSeasonRanks()">全チームのランク・Power再計算</button><button class="btn ghost" onclick="openKinki2026ImportMenu()">2026近畿・総体・JWC・CBG結果を反映</button>':'';
  return `<div class="card"><h2>設定</h2><section class="season-admin"><div class="section-title">チーム世代</div>${rows}${generationActions}</section><p class="sub">表示世代の切替と「現在の世代に設定」は別の操作です。</p><div class="row"><button class="btn ghost" onclick="location.reload()">再読み込み</button>${adminActions}</div></div>`;
}
function bindUpperFilters(){
  applyAnalysisQuarterPresentation();
  document.querySelectorAll('[data-analysis-value-mode]').forEach(button=>button.onclick=()=>{
    const mode=button.dataset.analysisValueMode;if(!ANALYSIS_VALUE_MODES.some(([id])=>id===mode)||mode===analysisValueMode)return;
    analysisValueMode=mode;renderAndPreserveScroll();
  });
  const bindValue=(id,apply)=>{const element=$(`#${id}`);if(element)element.onchange=event=>{apply(event.target.value);render()}};
  bindValue('statCategory',value=>{state.analysisReturn=null;state.categoryId=value});
  bindValue('statOpponentRankMin',value=>{state.analysisReturn=null;state.opponentRankMin=value});
  bindValue('statOpponentRankMax',value=>{state.analysisReturn=null;state.opponentRankMax=value});
  bindValue('teamCategory',value=>{state.teamReturn=null;state.teamDetail=null;state.teamCategoryId=value});
  bindValue('teamOpponentRankMin',value=>{state.teamReturn=null;state.teamDetail=null;state.teamOpponentRankMin=value});
  bindValue('teamOpponentRankMax',value=>{state.teamReturn=null;state.teamDetail=null;state.teamOpponentRankMax=value});
  bindValue('teamPeriodStart',value=>{state.teamReturn=null;state.teamDetail=null;state.teamPeriodStart=value});
  bindValue('teamPeriodEnd',value=>{state.teamReturn=null;state.teamDetail=null;state.teamPeriodEnd=value});
  const teamYear=$('#teamMonthYear'),teamMonth=$('#teamMonthMonth');if(teamYear)teamYear.onchange=event=>{state.teamTargetId='';render()};if(teamMonth)teamMonth.onchange=event=>{state.teamTargetId=teamYear?.value&&event.target.value?`${teamYear.value}-${event.target.value}`:'';render()};
  document.querySelectorAll('.stat-mode-btn').forEach(button=>button.onclick=()=>{state.analysisReturn=null;state.analysisPreserveEmptyTarget=false;state.statsMode=button.dataset.mode;state.targetId='';render()});
  document.querySelectorAll('.team-mode-btn').forEach(button=>button.onclick=()=>{state.teamReturn=null;state.teamDetail=null;state.teamPreserveEmptyTarget=false;state.teamMode=button.dataset.teamMode;state.teamTargetId='';render()});
  document.querySelectorAll('.game-period-btn:not(:disabled)').forEach(button=>button.onclick=()=>{setDetailStatsView(button.dataset.periodGame,button.dataset.periodView);renderAndPreserveScroll()});
}
function render(){if(activeSort?.gameSort&&state.tab==='games'&&state.user&&activeSort.seasonId===state.selectedSeasonId){activeSort.refresh=true;return}cancelHandleSort();document.body.classList.toggle('personal-analysis-active',state.tab==='stats');document.body.classList.remove('bg-dashboard','bg-list','bg-stats');document.body.classList.add(state.tab==='home'?'bg-dashboard':(['players','opponentTeams','opponentTournaments','games','tournaments'].includes(state.tab)?'bg-list':'bg-stats'));navRender();const map={home,players:playersView,opponentTeams:opponentTeamsView,opponentTournaments:()=>tournamentBrowserHtml(state.opponentTeams),opponentTeamDetail:opponentTeamDetailView,games:gamesView,tournaments:tournamentsView,gameDetail:gameDetailView,stats:statsViewV2,team:teamViewV2,settings:settingsView};let html=map[state.tab]();if(state.tab==='stats')html=removeDuplicateAnalysisGameCount(html);html=withGameMatchLayout(withPlayingTimeHeading(html));const showSeasonSwitcher=state.tab!=='gameDetail';$('#view').innerHTML=(showSeasonSwitcher?seasonSwitcher():'')+html;if(state.tab==='opponentTournaments')syncOpponentPageScrollControls(window,document,true);else syncOpponentPageScrollControls(window,document,state.tab==='opponentTeams');if(showSeasonSwitcher)bindSeasonSwitcher();const analysisSync=$('#analysisSyncStatus');if(analysisSync){analysisSync.onclick=()=>latestSyncStatus.pending?openPendingOperationManager():synchronizeOfflineOperations();updateSyncStatusIndicators(['analysisSyncStatus'])}bind();if(state.tab==='gameDetail'&&$('#view [data-confirm-quarter]')){const game=state.games.find(item=>item.id===state.selectedGameId);if(game)bindQuarterSync(game,$('#view'))}bindUpperFilters();bindDayCalendars();bindTargetPickers({statTarget:{games:opponentFilteredGames('analysis'),mode:state.statsMode},teamTarget:{games:gamesWithStats(filterByRegisteredGameCategory(opponentFilteredGames('team'),state.teamCategoryId)),mode:state.teamMode}});const add=$('#addOpponentTeam');if(add)add.onclick=()=>openOpponentTeamForm();const search=$('#opponentTeamSearch');if(search)search.oninput=e=>{opponentTeamSearch=e.target.value;refreshOpponentTeamResults()};const prefecture=$('#opponentPrefectureFilter');if(prefecture)prefecture.onchange=e=>{opponentPrefectureFilter=e.target.value;refreshOpponentTeamResults()};const sort=$('#opponentTeamSort');if(sort)sort.onchange=e=>{opponentTeamSort=e.target.value;refreshOpponentTeamResults()}}

// Read the small tournament master collection once when entering the opponent
// area so individual achievements use the same official-only policy as the list.
let opponentTournamentMasterRead=null,opponentTournamentMastersLoaded=false;
function loadOpponentTournamentMasters(force=false){
 if(opponentTournamentMastersLoaded&&!force)return Promise.resolve(tournamentBrowserState.tournaments);
 if(opponentTournamentMasterRead)return opponentTournamentMasterRead;
 const operation=getDocsFromServer(collection(db,'tournaments')).then(snapshot=>{
   tournamentBrowserState.tournaments=snapshot.docs.map(d=>({...d.data(),id:d.id}));opponentTournamentMastersLoaded=true;
   if(['opponentTeams','opponentTeamDetail'].includes(state.tab))scheduleOpponentTeamsRender();
   return tournamentBrowserState.tournaments;
 });
 opponentTournamentMasterRead=operation.finally(()=>{opponentTournamentMasterRead=null});return opponentTournamentMasterRead;
}
async function loadOpponentTournamentBrowser(force=false){
 const s=tournamentBrowserState;if(s.loading||(!force&&s.loaded))return;
 s.loading=true;s.error='';if(state.tab==='opponentTournaments')render();
 try{
   const [,games]=await Promise.all([loadOpponentTournamentMasters(force),getDocsFromServer(collection(db,'tournamentGames'))]);
   s.games=games.docs.map(d=>({...d.data(),id:d.id}));s.loaded=true;
 }catch(error){console.warn('Tournament browser read failed',error);s.error='大会・試合結果の取得に失敗しました。再読み込みしてください。登録済みのチーム成績と公式補完資料は表示します。'}
 finally{s.loading=false;if(state.tab==='opponentTournaments')render()}
}
function openOpponentTournamentBrowser(){
 const s=tournamentBrowserState;if(state.tab==='opponentTournaments')return;
 if(!s.loaded)s.year=String(state.activeSeasonId||DEFAULT_SEASON_ID).match(/20\d{2}/)?.[0]||s.year;s.category='';s.selected='';s.teamSearch='';s.rankFilter='';s.mode='results';state.tab='opponentTournaments';ensureOpponentTeamsSync();ensureDataForView();render();
 requestAnimationFrame(()=>window.scrollTo({top:0,left:0,behavior:'auto'}));void loadOpponentTournamentBrowser();
}

function bind(){bindTournamentBrowser($('#view'),{teams:state.opponentTeams,render,openTeam:id=>window.openOpponentTeamDetail(id),openTournaments:openOpponentTournamentBrowser,openTeams:()=>activateNavigationTab('opponentTeams'),refresh:()=>loadOpponentTournamentBrowser(true),scrollTop:()=>requestAnimationFrame(()=>window.scrollTo({top:0,left:0,behavior:'auto'}))});bindBulkSyncButton();const repairSeasonButton=$('#repairLegacyGameSeasons');if(repairSeasonButton)repairSeasonButton.onclick=repairLegacyGameSeasons;const lh=$('#loginHome'); if(lh)lh.onclick=loginModal; const lo=$('#logoutHome'); if(lo)lo.onclick=logout; const hps=$('#homePlayerChoice'); if(hps)hps.onchange=e=>changeHomePlayer(e.target); document.querySelectorAll('.home-stats-mode-btn').forEach(b=>b.onclick=()=>{state.homeStatsMode=b.dataset.homeStatsMode;render()}); const gs=$('#toggleGameSort'); if(gs)gs.onclick=()=>{state.gameSortDirection=state.gameSortDirection==='asc'?'desc':'asc';setGameSortDirection(state.gameSortDirection);state.games=sortGamesByDateAndSameDateOrder(state.games);render()}; const ag=$('#addGame'),agm=$('#addGameMobile'),agh=$('#addGameHome'),aghp=$('#addGameHomePc'); [ag,agm,agh,aghp].filter(Boolean).forEach(b=>b.onclick=()=>gameForm()); bindTournamentList(); const tournamentListButton=$('#openTournamentList'); if(tournamentListButton)tournamentListButton.onclick=openTournamentList; const tournamentButton=$('#addTournamentMobile'); if(tournamentButton)tournamentButton.onclick=openStandaloneTournamentForm; const ap=$('#addPlayer'),apm=$('#addPlayerMobile'); [ap,apm].filter(Boolean).forEach(b=>b.onclick=()=>playerForm()); const sp=$('#statPlayer'); if(sp)sp.onchange=e=>changeAnalysisPlayer(e.target); document.querySelectorAll('.stat-mode-btn').forEach(b=>b.onclick=()=>{state.analysisReturn=null;state.statsMode=b.dataset.mode;state.targetId='';render()}); document.querySelectorAll('.cat-btn').forEach(b=>b.onclick=()=>{state.analysisReturn=null;state.categoryId=b.dataset.category;state.targetId='';render()}); document.querySelectorAll('.team-mode-btn').forEach(b=>b.onclick=()=>{state.teamReturn=null;state.teamDetail=null;state.teamMode=b.dataset.teamMode;state.teamTargetId='';render()}); const tt=$('#teamTarget'); if(tt)tt.onchange=e=>{state.teamReturn=null;state.teamDetail=null;state.teamTargetId=e.target.value;setDetailStatsView(state.teamTargetId,'game');render()}; const sm=$('#statMode'); if(sm){sm.value=state.statsMode; sm.onchange=e=>{state.analysisReturn=null;state.statsMode=e.target.value;state.targetId='';render()}} const sc=$('#statCategory'); if(sc)sc.onchange=e=>{state.analysisReturn=null;state.categoryId=e.target.value;state.targetId='';render()}; const st=$('#statTarget'); if(st)st.onchange=e=>{state.analysisReturn=null;state.targetId=e.target.value;if(state.statsMode==='game')setDetailStatsView(state.targetId,'game');render()}; const my=$('#monthYear'),mm=$('#monthMonth'); if(my)my.onchange=e=>{state.analysisReturn=null;state.targetId=`${e.target.value}-${mm?.value||'01'}`;render()}; if(mm)mm.onchange=e=>{state.analysisReturn=null;state.targetId=`${my?.value||''}-${e.target.value}`;render()}; const ps=$('#periodStart'); if(ps)ps.onchange=e=>{state.analysisReturn=null;state.periodStart=e.target.value;render()}; const pe=$('#periodEnd'); if(pe)pe.onchange=e=>{state.analysisReturn=null;state.periodEnd=e.target.value;render()}; const dp=$('#detailPlayer'); if(dp)dp.onchange=e=>{state.lastPlayerId=e.target.value;setLastPlayerId(state.lastPlayerId);render()}; document.querySelectorAll('.detail-stat-view-btn').forEach(b=>b.onclick=()=>{setDetailStatsView(b.dataset.detailGame||state.selectedGameId,b.dataset.detailView);render()}); bindGameSorting();bindPlayerSorting();bindNumberSteppers()}

function bindGameSorting(){
  if(!state.user) return;
  const items=[...document.querySelectorAll('.game-sort-item')];
  items.forEach(item=>{
    const handle=item.querySelector('.game-sort-handle');
    if(handle){bindSortHandle(handle,item,'.game-sort-item',saveGameOrderFromDom,canMoveWithinSameGameDate)}
    item.addEventListener('dragover',e=>{e.preventDefault();const dragging=document.querySelector('.game-sort-item.dragging');if(!dragging||dragging===item||!canMoveWithinSameGameDate(dragging,item))return;const rect=item.getBoundingClientRect();const after=(e.clientY-rect.top)>rect.height/2;item.parentNode.insertBefore(dragging,after?item.nextSibling:item)});
  });
}
function gameById(id){return state.games.find(g=>g.id===id)}
function sameGameDate(a,b){return Boolean(a&&b&&normalizeGameDate(a.date||a.gameDate)===normalizeGameDate(b.date||b.gameDate))}
function canMoveWithinSameGameDate(sourceEl,targetEl){return sameGameDate(gameById(sourceEl?.dataset?.gameId),gameById(targetEl?.dataset?.gameId))}
async function saveGameOrderFromDom(item,originalNext){
  if(!state.user||!item||item.nextSibling===originalNext)return;
  const game=gameById(item.dataset.gameId);
  if(!game)throw new Error('Game no longer exists');
  const date=normalizeGameDate(game.date||game.gameDate);
  if(pendingGameSortDates.has(date))throw new Error('Game order is already saving');
  const sameDate=state.games.filter(g=>normalizeGameDate(g.date||g.gameDate)===date);
  const byId=new Map(sameDate.map(g=>[g.id,g]));
  const ids=[...document.querySelectorAll('.game-sort-item')].map(el=>el.dataset.gameId).filter(id=>byId.has(id));
  if(ids.length!==sameDate.length||new Set(ids).size!==ids.length)throw new Error('Game list changed during sorting');
  const changes=ids.map((id,i)=>({id,i})).filter(({id,i})=>byId.get(id).sameDateOrder!==i);
  if(!changes.length)return;
  const batch=writeBatch(db);
  for(const {id,i} of changes)batch.update(doc(db,'games',id),{sameDateOrder:i,updatedAt:serverTimestamp()});
  pendingGameSortDates.add(date);
  for(const {id,i} of changes)pendingGameSortOrders.set(id,i);
  refreshSeasonScope();
  try{
    await batch.commit();
    const orders=new Map(changes.map(({id,i})=>[id,i]));
    state.allGames=state.allGames.map(g=>orders.has(g.id)?{...g,sameDateOrder:orders.get(g.id)}:g);
    toast('並び順を保存しました');
  }finally{
    pendingGameSortDates.delete(date);
    for(const {id} of changes)pendingGameSortOrders.delete(id);
    refreshSeasonScope();
  }
}
async function saveSameDateOrdersForDate(date,{promotedGame=null,excludeId=''}={}){
  const key=normalizeGameDate(date);if(!key)return;
  const base=sortGamesByDateAndSameDateOrder(state.games.filter(g=>normalizeGameDate(g.date||g.gameDate)===key&&g.id!==excludeId&&g.id!==promotedGame?.id),'asc');
  const ordered=promotedGame?[promotedGame,...base]:base;
  for(let i=0;i<ordered.length;i++) await setDoc(doc(db,'games',ordered[i].id),{sameDateOrder:i,updatedAt:serverTimestamp()},{merge:true});
}
let activeSort=null, sortPressTimer=null;
const pendingGameSortOrders=new Map(), pendingGameSortDates=new Set();
function sortPoint(e){const t=e.touches?.[0]||e.changedTouches?.[0]||e;return{clientX:t.clientX,clientY:t.clientY}}
function bindSortHandle(handle,item,itemSelector,saveOrder,canMove){
  handle.addEventListener('contextmenu',e=>{e.preventDefault();e.stopPropagation()});
  handle.addEventListener('click',e=>{e.preventDefault();e.stopPropagation()});
  const startEvent=('PointerEvent' in window)?'pointerdown':'touchstart';
  handle.addEventListener(startEvent,e=>scheduleHandleSort(handle,item,itemSelector,saveOrder,e,canMove),{passive:false});
  handle.addEventListener('dragstart',e=>{e.preventDefault();e.stopPropagation()});
}
let cancelSortPress=null;
function cancelHandleSort(){cancelSortPress?.();activeSort?.cancel()}
function scheduleHandleSort(handle,item,itemSelector,saveOrder,e,canMove){
  if(e.button>0||e.isPrimary===false)return;
  e.preventDefault();e.stopPropagation();if(activeSort||sortPressTimer)return;
  // The dedicated game handle already suppresses native touch scrolling.
  // Start immediately, rather than losing movement during a long-press timer.
  if(itemSelector==='.game-sort-item'&&canMove){startGameHandleSort(handle,item,itemSelector,saveOrder,e,canMove);return}
  const terminalEvents=['pointerup','pointercancel','touchend','touchcancel'];
  const clear=()=>{clearTimeout(sortPressTimer);sortPressTimer=null;cancelSortPress=null;terminalEvents.forEach(type=>document.removeEventListener(type,clear,true));window.removeEventListener('blur',clear);document.removeEventListener('visibilitychange',clear)};
  cancelSortPress=clear;
  sortPressTimer=setTimeout(()=>{clear();if(item.isConnected)startHandleSort(handle,item,itemSelector,saveOrder,e,canMove)},180);
  terminalEvents.forEach(type=>document.addEventListener(type,clear,true));
  window.addEventListener('blur',clear);document.addEventListener('visibilitychange',clear);
}
// Keep the pressed element attached until pointerup: moving a captured
// element in the DOM during a touch gesture can interrupt Safari pointer delivery.
function gameDragTargetIndex(centers,y){
  let target=0;
  while(target<centers.length-1&&y>=(centers[target]+centers[target+1])/2)target++;
  return target;
}
function startGameHandleSort(handle,item,itemSelector,saveOrder,e,canMove){
  const game=gameById(item.dataset.gameId);
  if(!game||!item.isConnected)return;
  const date=normalizeGameDate(game.date||game.gameDate);
  if(pendingGameSortDates.has(date)){toast('この日付の並び順を保存中です');return}
  const parent=item.parentNode,originalNext=item.nextSibling;
  const rows=[...document.querySelectorAll(itemSelector)].filter(el=>el===item||canMove(item,el));
  const from=rows.indexOf(item);
  if(rows.length<2||from<0){toast('同じ日付の試合がないため並び替えできません');return}
  const rects=rows.map(el=>el.getBoundingClientRect());
  const centers=rects.map(r=>r.top+r.height/2);
  const startY=sortPoint(e).clientY, startScroll=window.scrollY||0;
  const touch=e.type.startsWith('touch'), touchId=e.changedTouches?.[0]?.identifier??e.touches?.[0]?.identifier;
  const moveEvent=touch?'touchmove':'pointermove',endEvent=touch?'touchend':'pointerup',cancelEvent=touch?'touchcancel':'pointercancel';
  const styles=rows.map(el=>({transform:el.style.transform,zIndex:el.style.zIndex,transition:el.style.transition}));
  let target=from,finished=false;
  const matches=ev=>touch?[...Array.from(ev.changedTouches||[]),...Array.from(ev.touches||[])].some(t=>t.identifier===touchId):ev.pointerId===e.pointerId;
  const point=ev=>touch?[...Array.from(ev.changedTouches||[]),...Array.from(ev.touches||[])].find(t=>t.identifier===touchId):ev;
  const move=ev=>{
    if(finished||!matches(ev))return;
    if(!item.isConnected){finish(false);return}
    ev.preventDefault();
    const y=point(ev)?.clientY;
    if(!Number.isFinite(y))return;
    const offset=y-startY+(window.scrollY||0)-startScroll;
    const center=Math.max(centers[0],Math.min(centers.at(-1),centers[from]+offset));
    target=gameDragTargetIndex(centers,center);
    const downGap=from<rows.length-1?rects[from+1].top-rects[from].top:rects[from].height;
    const upGap=from>0?rects[from].bottom-rects[from-1].bottom:rects[from].height;
    rows.forEach((el,i)=>{
      const delta=i===from?center-centers[from]:from<i&&i<=target?-downGap:target<=i&&i<from?upGap:0;
      el.style.transform=delta?'translateY('+delta+'px)':styles[i].transform;
    });
  };
  const finish=commit=>{
    if(finished)return;finished=true;
    document.removeEventListener(moveEvent,move,true);document.removeEventListener(endEvent,end,true);document.removeEventListener(cancelEvent,cancel,true);
    window.removeEventListener('blur',abort);document.removeEventListener('visibilitychange',abort);
    const refresh=activeSort?.refresh;
    rows.forEach((el,i)=>Object.assign(el.style,styles[i]));
    item.classList.remove('dragging');activeSort=null;
    if(!touch&&handle.hasPointerCapture?.(e.pointerId))handle.releasePointerCapture?.(e.pointerId);
    if(commit&&item.isConnected&&target!==from&&rows[target].parentNode===parent){
      const anchor=target<from?rows[target]:rows[target].nextSibling;
      parent.insertBefore(item,anchor);
      // Capture the final DOM order before any snapshot-triggered render.
      saveOrder(item,originalNext).catch(error=>{console.error('Sort save failed',error);toast('並び順を保存できませんでした。再度お試しください');render()}).finally(()=>{if(refresh)render()});
    }else if(refresh)render();
  };
  const end=ev=>{if(!matches(ev))return;move(ev);ev.stopPropagation();finish(true)};
  const cancel=ev=>{if(matches(ev))finish(false)};
  const abort=()=>finish(false);
  activeSort={item,itemSelector,saveOrder,cancel:abort,gameSort:true,seasonId:state.selectedSeasonId,refresh:false};
  rows.forEach(el=>{el.style.transition='none'});
  item.style.zIndex='5';item.classList.add('dragging');
  document.addEventListener(moveEvent,move,{passive:false,capture:true});document.addEventListener(endEvent,end,{passive:false,capture:true});document.addEventListener(cancelEvent,cancel,true);
  window.addEventListener('blur',abort);document.addEventListener('visibilitychange',abort);
  if(!touch)try{handle.setPointerCapture?.(e.pointerId)}catch{}
}
function startHandleSort(handle,item,itemSelector,saveOrder,e,canMove){
  e.preventDefault();e.stopPropagation();if(activeSort||!item.isConnected)return;
  const touchInput=e.type.startsWith('touch');
  const moveEvent=touchInput?'touchmove':'pointermove',endEvent=touchInput?'touchend':'pointerup';
  const cancelEvent=touchInput?'touchcancel':'pointercancel';
  const parent=item.parentNode,originalNext=item.nextSibling;
  const gameSort=itemSelector==='.game-sort-item'&&Boolean(canMove);
  let finished=false;
  const matches=ev=>touchInput||ev.pointerId===e.pointerId;
  const finish=commit=>{
    if(finished)return;finished=true;
    document.removeEventListener(moveEvent,move,true);document.removeEventListener(endEvent,end,true);document.removeEventListener(cancelEvent,cancel,true);
    window.removeEventListener('blur',abort);document.removeEventListener('visibilitychange',abort);
    const refresh=activeSort?.refresh;
    item.classList.remove('dragging');activeSort=null;
    if(!commit){if(item.parentNode===parent&&(!originalNext||originalNext.parentNode===parent)&&item.nextSibling!==originalNext)parent.insertBefore(item,originalNext);if(refresh)Promise.resolve().then(()=>render());return}
    Promise.resolve().then(()=>saveOrder(item,originalNext)).catch(error=>{console.error('Sort save failed',error);toast('並び順を保存できませんでした。再度お試しください');if(gameSort)render()}).finally(()=>{if(refresh)render()});
  };
  const abort=()=>finish(false);
  const cancel=ev=>{if(matches(ev))abort()};
  const move=ev=>{if(!matches(ev)||finished)return;if(!item.isConnected){abort();return}ev.preventDefault();const p=sortPoint(ev);const targets=[...document.querySelectorAll(itemSelector)].filter(el=>el!==item&&(!canMove||canMove(item,el)));if(!targets.length)return;const before=targets.find(el=>{const r=el.getBoundingClientRect();return p.clientY<r.top+r.height/2});const parent=item.parentNode;if(before){if(item.nextSibling!==before)parent.insertBefore(item,before)}else{const last=targets[targets.length-1];if(last.nextSibling!==item)parent.insertBefore(item,last.nextSibling)}};
  const end=ev=>{if(!matches(ev))return;ev.preventDefault();ev.stopPropagation();finish(item.isConnected)};
  activeSort={item,itemSelector,saveOrder,cancel:abort,gameSort,seasonId:gameSort?state.selectedSeasonId:null,refresh:false};item.classList.add('dragging');
  document.addEventListener(moveEvent,move,{passive:false,capture:true});document.addEventListener(endEvent,end,{passive:false,capture:true});document.addEventListener(cancelEvent,cancel,true);
  window.addEventListener('blur',abort);document.addEventListener('visibilitychange',abort);
}
function bindPlayerSorting(){
  if(!state.user) return;
  const items=[...document.querySelectorAll('.player-sort-item')];
  items.forEach(item=>{
    const handle=item.querySelector('.player-sort-handle');
    if(handle){bindSortHandle(handle,item,'.player-sort-item',savePlayerOrderFromDom)}
    item.addEventListener('dragover',e=>{e.preventDefault();const dragging=document.querySelector('.player-sort-item.dragging');if(!dragging||dragging===item)return;const rect=item.getBoundingClientRect();const after=(e.clientY-rect.top)>rect.height/2;item.parentNode.insertBefore(dragging,after?item.nextSibling:item)});
  });
}
async function savePlayerOrderFromDom(){
  if(!state.user) return;
  const ids=[...document.querySelectorAll('.player-sort-item')].map(el=>el.dataset.playerId).filter(Boolean);
  for(let i=0;i<ids.length;i++) await setDoc(doc(db,'players',ids[i]),{sortOrder:i,updatedAt:serverTimestamp()},{merge:true});
  toast('並び順を保存しました');
}
function bindNumberSteppers(){
  document.querySelectorAll('[data-step-for]').forEach(b=>b.onclick=e=>{e.preventDefault();const input=$('#'+b.dataset.stepFor);if(!input)return;input.value=Math.max(0,num(input.value)+Number(b.dataset.delta));input.dispatchEvent(new Event('input',{bubbles:true}))});
}
function setupStatsDirty(base){
  const refresh=input=>{
    const label=input.closest('label');
    if(!label)return;
    label.classList.toggle('stat-dirty',num(input.value)!==num(base[input.id]));
  };
  Object.keys(base).forEach(id=>{
    const input=$('#'+id);
    if(!input)return;
    input.oninput=()=>refresh(input);
    refresh(input);
  });
}

async function deletePlayerById(id){if(!requireLogin())return;await deleteDoc(doc(db,'players',id)); for(const s of state.stats.filter(x=>x.playerId===id)) await deleteDoc(doc(db,'stats',s.id))}
window.editPlayer=(id)=>playerForm(state.players.find(p=>p.id===id)); window.deletePlayer=async(id)=>{if(confirm('この選手を削除しますか？')){await deletePlayerById(id);toast('削除しました')}};
function playerForm(p={}){if(!requireLogin())return;const currentCategory=playerCategory(p);const categoryOptions=PLAYER_CATEGORIES.map(c=>`<option value="${c}" ${c===currentCategory?'selected':''}>${c}</option>`).join('');modal(`<h2>${p.id?'選手修正':'選手登録'}</h2><p class="season-write-target">登録先：${escapeHtml(selectedSeason().name)}</p><div class="form-grid"><label>名前<input id="pName" value="${p.name||''}"></label><label>背番号<input id="pNum" value="${p.number||''}"></label><label>カテゴリー<select id="pCategory">${categoryOptions}</select></label><label>ポジション<input id="pPos" value="${p.position||''}"></label></div><div class="row game-form-actions"><button class="btn" id="savePlayer">保存</button><button class="btn ghost" id="closeModal">閉じる</button>${p.id?'<button class="btn danger delete-right" id="deletePlayerFromEdit">この世代から外す</button>':''}</div>`);$('#savePlayer').onclick=async()=>{const id=p.id||uid(),grade=$('#pCategory').value,number=$('#pNum').value;await setDoc(doc(db,'players',id),{name:$('#pName').value,position:$('#pPos').value,sortOrder:p.sortOrder??state.players.length,updatedAt:serverTimestamp(),...(!p.id?{number,category:grade}:{})},{merge:true});await setDoc(doc(db,'playerSeasons',`${id}_${state.selectedSeasonId}`),{playerId:id,seasonId:state.selectedSeasonId,grade,number,active:true,updatedAt:serverTimestamp()},{merge:true});closeModal();toast('保存しました')};$('#closeModal').onclick=closeModal;const del=$('#deletePlayerFromEdit');if(del)del.onclick=async()=>{if(confirm(`${selectedSeason().name}の所属から外しますか？ 選手IDと過去記録は残ります。`)){await setDoc(doc(db,'playerSeasons',`${p.id}_${state.selectedSeasonId}`),{playerId:p.id,seasonId:state.selectedSeasonId,active:false,updatedAt:serverTimestamp()},{merge:true});closeModal();toast('この世代から外しました');render()}}}
window.goBackGames=()=>{const position=state.gameListReturnPosition;state.tab='games';state.selectedGameId='';state.teamDetail=null;ensureDataForView();render();setTimeout(()=>{const card=position?.id?gameListCard(position.id):null;if(card&&Number.isFinite(position?.top))window.scrollBy(0,card.getBoundingClientRect().top-position.top);else if(Number.isFinite(position?.scrollY))window.scrollTo(0,position.scrollY);state.gameListReturnPosition=null},0)};
window.openGameForm=(id)=>{const g=state.games.find(x=>x.id===id); if(g) gameForm(g)};
window.openStatsForm=(gameId)=>statsEntryForm(gameId);
function historyPlayerLabel(item){if(isTeamEvent(item))return escapeHtml(item.type==='timeout'&&item.statKey==='opponent'?'相手チーム':'自チーム');return `#${escapeHtml(item.playerNumber||'-')} ${escapeHtml(item.playerName||'不明な選手')}`}
function historyClock(item){return item.remainingSeconds!=null?formatClock(item.remainingSeconds):'--:--'}
function historyActionsInList(list){return [...list.querySelectorAll(':scope > [data-history-action-id]')].map(unit=>({eventId:unit.dataset.historyActionId,eventIds:JSON.parse(unit.dataset.historyEventIds)}))}
function syncHistoryInsertTargets(list){
  const units=[...list.querySelectorAll(':scope > [data-history-action-id]')],actions=historyActionsInList(list),head=list.querySelector(':scope > [data-history-insert]');
  if(head){head.dataset.afterId='';head.dataset.beforeId=actions[0]?.eventId||''}
  units.forEach((unit,index)=>{const button=unit.querySelector('[data-history-insert]');if(button){button.dataset.afterId=actions[index].eventIds.at(-1);button.dataset.beforeId=actions[index+1]?.eventId||''}});
}
async function saveHistoryOrder(game,quarter=1){const list=$('#gameHistoryList'),eventSequenceOverrides=historyActionOrderOverrides(historyActionsInList(list));await saveParticipationGame(game,{eventSequenceOverrides},quarter);toast('履歴順を端末に保存しました。Qを確定してください')}
function insertionSession(game){for(let quarter=1;quarter<=Math.max(1,num(game.quarters||4));quarter++){const session=quickSession(game,quarter);if(session.returnToHistory||session.replacementHistoryItem)return {quarter,session}}return {quarter:1,session:quickSession(game,1)}}
async function applyPendingHistoryInsertion(game,addedIds){game=state.games.find(item=>item.id===game.id)||game;const {quarter,session}=insertionSession(game);if((!session.returnToHistory&&!session.replacementHistoryItem)||!addedIds.length)return;const items=buildGameHistory(game,state.stats,participationPlayers(game)),eventSequenceOverrides=historyInsertionOverrides(items,addedIds,session.insertAfterId),payload={gameId:game.id,quarter,data:{eventSequenceOverrides}},before=structuredClone(game);game.eventSequenceOverrides=eventSequenceOverrides;await submitOfflineCapable('gamePatch',payload,()=>setDoc(doc(db,'games',game.id),{eventSequenceOverrides,updatedAt:serverTimestamp()},{merge:true}),{overlay:createHistoryOverlay(before,[],game,[])});quickSetSession(game,quarter,{highlightEventId:addedIds[0]})}
function bindHistoryDrag(game){
  const list=$('#gameHistoryList'),scroller=document.querySelector('#modalRoot .game-history-modal');if(!list||!scroller)return;
  let row=null,pointerId=null,raf=0,direction=0,lastY=0,pressTimer=0,active=false,initialX=0,initialY=0,initialOrder=[],saving=false,pressedHandle=null;
  const moveAt=y=>{
    const others=[...list.querySelectorAll(':scope > [data-history-action-id]')].filter(unit=>unit!==row);
    const next=others.find(unit=>{const bounds=unit.getBoundingClientRect();return y<bounds.top+bounds.height/2});
    if(next){if(row.nextElementSibling!==next)list.insertBefore(row,next)}else if(list.lastElementChild!==row)list.appendChild(row);
    syncHistoryInsertTargets(list);
  };
  const auto=()=>{if(!active||!row?.isConnected||!direction){raf=0;return}scroller.scrollTop+=direction*12;moveAt(lastY);raf=requestAnimationFrame(auto)};
  const cleanup=()=>{clearTimeout(pressTimer);pressTimer=0;row?.classList.remove('dragging','history-hold');active=false;row=null;pointerId=null;direction=0;if(raf)cancelAnimationFrame(raf);raf=0;document.removeEventListener('pointermove',move);document.removeEventListener('pointerup',stop);document.removeEventListener('pointercancel',stop);pressedHandle=null};
  const move=event=>{if(!row||event.pointerId!==pointerId)return;if(!row.isConnected){cleanup();return}if(!active){if(Math.hypot(event.clientX-initialX,event.clientY-initialY)>9)cleanup();return}event.preventDefault();lastY=event.clientY;const bounds=scroller.getBoundingClientRect();direction=event.clientY>bounds.bottom-70?1:event.clientY<bounds.top+70?-1:0;if(direction&&!raf)raf=requestAnimationFrame(auto);moveAt(event.clientY)};
  const stop=async event=>{
    if(!row||event.pointerId!==pointerId)return;
    const wasActive=active,connected=row.isConnected,quarter=Number(row.dataset.historyQuarter)||1,cancelled=event.type==='pointercancel',before=initialOrder.slice();
    cleanup();if(!wasActive||!connected)return;
    if(cancelled){before.forEach(unit=>list.appendChild(unit));syncHistoryInsertTargets(list);return}
    const after=[...list.querySelectorAll(':scope > [data-history-action-id]')];if(after.every((unit,index)=>unit===before[index]))return;
    syncHistoryInsertTargets(list);saving=true;
    // Block toolbar and list operations until the reordered IDs have been staged.
    const controls=[...scroller.querySelectorAll('button')].map(button=>[button,button.disabled]);controls.forEach(([button])=>button.disabled=true);
    try{await saveHistoryOrder(game,quarter)}catch(error){console.error(error);toast('履歴順の保存に失敗しました');before.forEach(unit=>list.appendChild(unit));syncHistoryInsertTargets(list)}finally{saving=false;controls.forEach(([button,disabled])=>button.disabled=disabled)}
  };
  list.querySelectorAll('[data-history-drag]').forEach(handle=>{handle.oncontextmenu=event=>event.preventDefault();handle.onclick=event=>event.stopPropagation();handle.onpointerdown=event=>{
    if(row||saving||handle.disabled||event.button!==0||list.classList.contains('history-inserting'))return;row=handle.closest('[data-history-action-id]');pressedHandle=handle;pointerId=event.pointerId;initialX=event.clientX;initialY=lastY=event.clientY;initialOrder=[...list.querySelectorAll(':scope > [data-history-action-id]')];row.classList.add('history-hold');event.preventDefault();
    document.addEventListener('pointermove',move,{passive:false});document.addEventListener('pointerup',stop);document.addEventListener('pointercancel',stop);
    pressTimer=setTimeout(()=>{if(!row?.isConnected){cleanup();return}active=true;row.classList.remove('history-hold');row.classList.add('dragging');try{pressedHandle?.setPointerCapture(pointerId)}catch{}},350);
  }});
}
async function deleteHistoryItem(game,item){if(!confirm(`${item.content}を履歴とスタッツから削除しますか？${isMadeEvent(item)&&item.assistEventId?'\n関連するASTも削除します。':''}`))return;try{if(item.sourceKind==='substitution'){const q=quarterParticipation(game,item.quarter);await saveParticipationGame(game,{quarterParticipation:{...(game.quarterParticipation||{}),[quarterKey(item.quarter)]:{...q,substitutions:(q.substitutions||[]).filter(event=>event.id!==item.sourceId)}}})}else await saveAssistPlay(game,{kind:'delete',eventId:item.eventId},item.quarter||1);toast('履歴を削除しました');if(!finishHistoryEdit(game,item.quarter||1))gameHistoryForm(game.id)}catch(error){console.error(error);toast(error.message||'履歴の削除に失敗しました')}}
function focusHistoryStatEditor(statKey){if(!statKey)return;let attempts=0;const focus=()=>{const input=document.getElementById(statKey);if(input&&input.offsetParent!==null){input.scrollIntoView({block:'center',behavior:'smooth'});input.focus({preventScroll:true});input.select?.();const wrap=input.closest('.num-wrap')||input;wrap.animate?.([{outline:'3px solid rgba(59,130,246,.75)'},{outline:'3px solid transparent'}],{duration:1400,easing:'ease-out'});return}if(attempts++<120)requestAnimationFrame(focus)};requestAnimationFrame(focus)}
function historyCounterEditor(game,item){
  const q=item.quarter||1,currentKey=item.type==='foul'?'pf':item.type==='foulReceived'?'fouled':item.statKey,legacyShot=!Object.hasOwn(HISTORY_EDIT_STAT_LABELS,currentKey),choices=legacyShot?{[currentKey]:item.content}:HISTORY_EDIT_STAT_LABELS;
  const candidates=participationPlayers(game),players=candidates.some(p=>p.id===item.playerId)?candidates:[...candidates,participationPlayer(game,item.playerId)];
  modal(`<div class="quick-sheet-head"><button class="btn ghost" id="historyCounterBack">戻る</button><h2>アクション編集</h2></div><p class="sub">${item.quarter?item.quarter+'Q':'試合'} ${historyClock(item)}　${historyPlayerLabel(item)}　${escapeHtml(item.content)}</p><label>選手<select id="historyEditPlayer" ${legacyShot?'disabled':''}>${players.map(p=>`<option value="${escapeHtml(p.id)}" ${p.id===item.playerId?'selected':''}>${escapeHtml(participationPlayerLabel(game,p.id))}</option>`).join('')}</select></label><label>アクション<select id="historyEditStat" ${legacyShot?'disabled':''}>${Object.entries(choices).map(([key,label])=>`<option value="${escapeHtml(key)}" ${key===currentKey?'selected':''}>${escapeHtml(label)}</option>`).join('')}</select></label><label>残り時間<input id="historyEditClock" type="text" inputmode="numeric" value="${quickClockValue(item.remainingSeconds)}"><small>例 6:32 → 632</small></label>${legacyShot?'<p class="sub">旧方式のシュート・FT集計履歴は本数の整合性を保つため時刻のみ編集できます。</p>':''}<button type="button" class="btn" id="saveHistoryCounter">保存</button>`);
  quickModalClass('quick-sheet-modal');const back=()=>finishHistoryEdit(game,q)||gameHistoryForm(game.id);$('#historyCounterBack').onclick=back;
  $('#historyEditClock').oninput=event=>event.target.value=event.target.value.replace(/\D/g,'').slice(0,4);
  $('#saveHistoryCounter').onclick=async()=>{const button=$('#saveHistoryCounter'),clock=quickParseClock($('#historyEditClock').value,quarterDurationSeconds(game));if(!clock.valid){toast('残り時間を確認してください');return}button.disabled=true;try{await saveAssistPlay(game,{kind:'editStatEvent',eventId:item.eventId,playerId:$('#historyEditPlayer').value,statKey:$('#historyEditStat').value,remainingSeconds:clock.remainingSeconds},q);toast('アクションを端末に保存しました');back()}catch(error){console.error(error);toast(error.message||'アクションの編集に失敗しました');button.disabled=false}};
}
function editHistoryItem(game,item,original=false){if(isTeamEvent(item)){teamEventForm(game,item.quarter,item.remainingSeconds??'',()=>{if(!finishHistoryEdit(game,item.quarter||1))gameHistoryForm(game.id)},item);return}if(!original&&(isAssistEvent(item)||isMadeEvent(item))){assistHistoryEditor(game,item);return}if(item.sourceKind==='shot'){const stat=state.stats.find(x=>x.gameId===game.id&&x.playerId===item.playerId)||{},source=getGameStatsRegistrationType(game)==='quarter'?stat.quarters?.[quarterKey(item.quarter)]||{}:stat,shot=(source.shots||[]).find(shot=>shot.id===item.sourceId);if(!shot){toast('対象のシュートが見つかりません');return}openShotRegistration(game.id,item.playerId,item.quarter,shot);return}if(item.sourceKind==='substitution'){substitutionForm(game,item.quarter,quarterParticipation(game,item.quarter).substitutions?.find(event=>event.id===item.sourceId),()=>{if(!finishHistoryEdit(game,item.quarter||1))gameHistoryForm(game.id)});return}if(item.type==='freeThrow'){quickFreeThrowEdit(game,item);return}historyCounterEditor(game,item)}
function editSelectedHistoryItem(game,item){const q=item.quarter||1,session=quickSession(game,q);quickSetSession(game,q,{returnToFullHistoryAfterEdit:true,returnToQuickAfterEdit:false,resumeRemainingSeconds:session.remainingSeconds,historyEditItem:item,replacementHistoryItem:null,insertAfterId:null});editHistoryItem(game,item)}
function historyInsertButton(afterId,beforeId){return `<button type="button" class="game-history-insert" hidden data-history-insert data-after-id="${escapeHtml(afterId||'')}" data-before-id="${escapeHtml(beforeId||'')}" aria-label="ここにアクションを追加"><span>＋</span> ここに追加</button>`}
function startHistoryInsertion(game,items,afterId,beforeId){const before=items.find(item=>item.eventId===beforeId),after=items.find(item=>item.eventId===afterId),quarters=[...new Set([after?.quarter,before?.quarter].filter(Boolean))];const start=quarter=>{const previous=quickSession(game,quarter);quickSetSession(game,quarter,{returnToHistory:true,returnToFullHistoryAfterEdit:false,returnToQuickAfterEdit:false,historyEditItem:null,replacementHistoryItem:null,resumeRemainingSeconds:previous.remainingSeconds,remainingSeconds:([after,before].find(item=>item?.quarter===quarter&&item.remainingSeconds!=null)?.remainingSeconds??''),insertAfterId:afterId||null,highlightEventId:null});quickStatsForm(game.id,quarter)};if(!quarters.length&&getGameStatsRegistrationType(game)==='quarter')quarters.push(...Array.from({length:Math.max(1,num(game.quarters||4))},(_,i)=>i+1));if(quarters.length<2){start(quarters[0]||Number(detailStatsView(game).replace('q',''))||1);return}modal(`<h2>追加先のQ</h2><p class="sub">Q境界のため、登録するQを選択してください。</p><div class="quick-detail-grid">${quarters.map(q=>`<button class="quick-detail" data-insert-quarter="${q}">${q}Q</button>`).join('')}</div><button class="btn ghost" id="cancelInsert">戻る</button>`);document.querySelectorAll('[data-insert-quarter]').forEach(button=>button.onclick=()=>start(Number(button.dataset.insertQuarter)));$('#cancelInsert').onclick=()=>gameHistoryForm(game.id)}
const historyReturnPositions=new Map();
function rememberHistoryPosition(gameId){const scroller=document.querySelector('#modalRoot .game-history-modal');if(scroller)historyReturnPositions.set(gameId,scroller.scrollTop)}
function gameHistoryForm(gameId){
  const game=state.games.find(item=>item.id===gameId);if(!game)return;
  const previous=document.querySelector('#modalRoot .game-history-modal');if(previous?.dataset.historyGameId===gameId)historyReturnPositions.set(gameId,previous.scrollTop);
  const items=visibleGameHistory(buildGameHistory(game,state.stats,participationPlayers(game))),actions=groupGameHistory(items),byId=new Map(items.map(item=>[item.eventId,item])),unknown=items.some(item=>!item.precise),canEdit=Boolean(state.user),{quarter,session}=insertionSession(game),highlight=session.highlightEventId;
  let rows=canEdit?historyInsertButton('',actions[0]?.eventId||''):'';
  rows+=actions.map((item,index)=>{const main=`<div class="game-history-meta">${item.quarter?`${item.quarter}Q`:'試合'}<br>${historyClock(item)}</div><div class="game-history-content"><b>${historyPlayerLabel(item)}</b><br>${escapeHtml(item.content)}${assistHistoryNote(item,items)}${item.precise?'':'<br><small>順序情報なし</small>'}</div>`;return `<div class="game-history-action" data-history-action-id="${escapeHtml(item.eventId)}" data-history-quarter="${item.quarter||0}" data-history-event-ids="${escapeHtml(JSON.stringify(item.eventIds))}"><div class="game-history-row ${item.precise?'':'game-history-unknown'} ${item.eventIds.includes(highlight)?'game-history-added':''}" data-history-event-id="${escapeHtml(item.eventId)}">${canEdit?`<button type="button" class="btn ghost game-history-drag" data-history-drag aria-label="長押しして並べ替え" title="長押しして移動">☰</button><button type="button" class="history-main-select" data-history-select="${escapeHtml(item.eventId)}" aria-pressed="false">${main}</button>`:`<div class="history-main-select">${main}</div>`}</div>${canEdit?historyInsertButton(item.eventIds.at(-1),actions[index+1]?.eventId||''):''}</div>`}).join('');
  if(!items.length)rows+='<p class="sub history-empty">登録済みの履歴はありません。</p>';
  const toolbar=canEdit?`<div class="history-toolbar"><button type="button" class="btn" data-history-edit disabled>編集</button><button type="button" class="btn danger" data-history-delete disabled>削除</button><button type="button" class="btn ghost" data-history-add aria-pressed="false">＋ 追加</button></div><p class="sub history-selection-status" aria-live="polite">アクションを選択してください。☰ 長押しで並べ替え</p>`:'';
  modal(`<div class="participation-head"><div class="history-head-top"><div><h2>試合履歴</h2><p class="sub">vs ${escapeHtml(game.opponent||'')}</p></div><button class="btn ghost" id="closeModal">閉じる</button></div>${toolbar}</div>${unknown?'<p class="sub game-history-editor-note">「順序情報なし」は過去の集計値から作成した履歴です。</p>':''}${canEdit?Array.from({length:Number(game.quarters)||4},(_,i)=>quarterSyncHtml(game,i+1)).join(''):''}<div class="game-history-list" id="gameHistoryList">${rows}</div>`);
  const scroller=document.querySelector('#modalRoot .modal>.card');scroller?.classList.add('game-history-modal');if(scroller)scroller.dataset.historyGameId=gameId;if(canEdit)scroller?.classList.add('game-history-selectable');else scroller?.classList.add('game-history-readonly');
  $('#closeModal').onclick=()=>{historyReturnPositions.delete(gameId);closeModal()};
  const list=$('#gameHistoryList');if(historyReturnPositions.has(gameId)){scroller.scrollTop=historyReturnPositions.get(gameId);historyReturnPositions.delete(gameId)}
  if(canEdit){
    bindQuarterSync(game);let selected=null,inserting=false,busy=false;
    const edit=scroller.querySelector('[data-history-edit]'),del=scroller.querySelector('[data-history-delete]'),add=scroller.querySelector('[data-history-add]'),status=scroller.querySelector('.history-selection-status');
    const update=()=>{edit.disabled=del.disabled=busy||inserting||!selected;add.disabled=busy;add.textContent=inserting?'追加を中止':'＋ 追加';add.setAttribute('aria-pressed',String(inserting));list.classList.toggle('history-inserting',inserting);list.querySelectorAll('[data-history-insert]').forEach(button=>{button.hidden=!inserting;button.disabled=busy});list.querySelectorAll('[data-history-select]').forEach(button=>{const active=button.dataset.historySelect===selected?.eventId;button.setAttribute('aria-pressed',String(active));button.classList.toggle('selected',active);button.disabled=busy||inserting});list.querySelectorAll('[data-history-drag]').forEach(button=>button.disabled=busy||inserting);status.textContent=inserting?'挿入する位置の「ここに追加」を選択してください。':selected?`${isTeamEvent(selected)?'チーム':`#${selected.playerNumber||'-'} ${selected.playerName||''}`} ${selected.content}${actions.find(action=>action.eventId===selected.eventId)?.linkedAssist?' ＋ AST':''} を選択中`:'アクションを選択してください。☰ 長押しで並べ替え'};
    list.querySelectorAll('[data-history-select]').forEach(button=>button.onclick=()=>{if(busy||inserting)return;const item=byId.get(button.dataset.historySelect);selected=selected?.eventId===item?.eventId?null:item;update()});
    edit.onclick=()=>{if(!selected||busy||inserting)return;rememberHistoryPosition(game.id);editSelectedHistoryItem(game,selected)};
    del.onclick=async()=>{if(!selected||busy||inserting)return;const group=actions.find(action=>action.eventIds.includes(selected.eventId));const target=group?.linkedAssist?byId.get(group.eventId):selected;if(!target)return;busy=true;rememberHistoryPosition(game.id);update();try{await deleteHistoryItem(game,target)}finally{busy=false;if(scroller.isConnected)update()}};
    add.onclick=()=>{if(busy)return;inserting=!inserting;selected=null;update()};
    list.querySelectorAll('[data-history-insert]').forEach(button=>button.onclick=()=>{if(!inserting||busy)return;rememberHistoryPosition(game.id);startHistoryInsertion(game,items,button.dataset.afterId,button.dataset.beforeId)});syncHistoryInsertTargets(list);bindHistoryDrag(game);update();
    if(highlight){quickSetSession(game,quarter,{returnToHistory:false,insertAfterId:null,highlightEventId:null,remainingSeconds:session.resumeRemainingSeconds??session.remainingSeconds,resumeRemainingSeconds:null});const action=actions.find(item=>item.eventIds.includes(highlight)),row=action?list.querySelector(`[data-history-event-id="${CSS.escape(action.eventId)}"]`):null;row?.scrollIntoView({block:'center'});setTimeout(()=>row?.classList.remove('game-history-added'),1800)}
  }
}

window.openGameHistory=gameHistoryForm;
window.gameActions=(id)=>{const g=state.games.find(x=>x.id===id);modal(`<h2>vs ${g.opponent||''}</h2><p class="sub">${g.date||''} ${g.tournament||''} ${resultMark(g)} ${scoreLine(g).replace(" - ","-")}</p><div class="grid"><button class="btn" id="statsReg">スタッツ登録</button><button class="btn ghost" id="gameHistory">履歴</button><button class="btn ghost" id="participationReg">出場・交代情報</button><button class="btn ghost" id="editGame">試合修正</button><button class="btn danger" id="delGame">試合削除</button><button class="btn ghost" id="closeModal">閉じる</button></div>`);$('#statsReg').onclick=()=>statsForm(id);$('#gameHistory').onclick=()=>gameHistoryForm(id);$('#participationReg').onclick=()=>participationForm(id);$('#editGame').onclick=()=>{closeModal();gameForm(g)};$('#delGame').onclick=async()=>{if(!requireLogin())return;if(!confirm('この試合と関連スタッツを削除しますか？'))return;const button=$('#delGame');button.disabled=true;try{await deleteGameAndRelatedData(g);closeModal();state.selectedGameId='';toast('削除しました');render()}catch(error){console.error(error);toast(error.message||'試合の削除に失敗しました');button.disabled=false}};$('#closeModal').onclick=closeModal}
function scoreInput(id,value){
  const v=value===undefined||value===null?'':num(value);
  return `<div class="num-wrap"><input type="number" min="0" id="${id}" value="${v}"><div class="num-steps"><button type="button" data-step-for="${id}" data-delta="1">▲</button><button type="button" data-step-for="${id}" data-delta="-1">▼</button></div></div>`;
}

function gameQuarterScoreFields(g={}){
  const qCount=Math.max(1,num($('#gQ')?.value||g.quarters||4));
  const scores=g.quarterScores||{};
  return Array.from({length:qCount},(_,i)=>{
    const q=i+1,score=scores[quarterScoreKey(q)]||{};
    return `<div class="quarter-score-row"><div class="sub">${q}Q終了時スコア</div><label>自チーム${scoreInput(`qTeam${q}`,score.team)}</label><label>相手${scoreInput(`qOpp${q}`,score.opponent)}</label></div>`;
  }).join('');
}

function collectQuarterScores(qCount){
  const quarterScores={},previous={team:0,opponent:0};
  let hasScores=false,finalScore=null,lastBase={...previous};
  for(let q=1;q<=qCount;q++){
    const teamRaw=$(`#qTeam${q}`)?.value??'',oppRaw=$(`#qOpp${q}`)?.value??'';
    if(teamRaw===''&&oppRaw==='')continue;
    if(teamRaw===''||oppRaw===''){toast(`${q}Q終了時スコアは自チームと相手の両方を入力してください`);return null}
    const current={team:num(teamRaw),opponent:num(oppRaw)};
    if(current.team<lastBase.team||current.opponent<lastBase.opponent){toast(`${q}Q終了時のスコアは、直前Q終了時のスコア以上を入力してください`);return null}
    quarterScores[quarterScoreKey(q)]=current;
    lastBase=current;
    finalScore=current;
    hasScores=true;
  }
  return {quarterScores:hasScores?quarterScores:null,finalScore};
}

function syncFinalScoreInputsFromQuarters(){
  const qCount=Math.max(1,num($('#gQ')?.value||4));
  let last=null;
  for(let q=1;q<=qCount;q++){
    const teamRaw=$(`#qTeam${q}`)?.value??'',oppRaw=$(`#qOpp${q}`)?.value??'';
    if(teamRaw!==''&&oppRaw!=='')last={team:num(teamRaw),opponent:num(oppRaw)};
  }
  if(last){const own=$('#gOwn'),opp=$('#gOppScore');if(own)own.value=last.team;if(opp)opp.value=last.opponent}
}

function gameFormOpponentRank(team,g={},date=g.date){return rankForGame({seasonId:gameSeasonForSave(g,state.selectedSeasonId,date,state.activeSeasonId)},team)}
function updateGameOpponentInfo(team,g={},legacy=''){
  const rank=gameFormOpponentRank(team,g,$('#gDate')?.value||g.date),showRank=Boolean(rank);
  $('#gOpponentName').textContent=team?.teamName||legacy||'-';
  $('#gOpponentPrefecture').textContent=team?.prefecture||g.opponentPrefecture||'-';
  $('#gOpponentRank').textContent=rank||'';
  $('#gOpponentRankRow').classList.toggle('hidden',!showRank);
}

function normalizeGlanzRepairName(value=''){return String(value||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase().replace(/\s+/g,'')}
function isGlanz20260329RepairTarget(g={}){const date=String(g.date||g.gameDate||'').slice(0,10),names=[g.opponentTeamName,g.opponent,g.opponentName,g.teamName].map(normalizeGlanzRepairName);return date==='2026-03-29'&&names.some(name=>name==='glanz'||name.includes('glanz'))}
async function convertGlanz20260329ToQuarterOne(gameId){
  if(!requireLogin())return;
  const gameRef=doc(db,'games',gameId),gameSnap=await getDoc(gameRef);if(!gameSnap.exists())throw new Error('対象試合が見つかりません');
  const game={id:gameSnap.id,...gameSnap.data()};if(!isGlanz20260329RepairTarget(game))throw new Error('対象試合が一致しません');
  const statSnapshot=await getDocs(query(collection(db,'stats'),where('gameId','==',gameId)));
  const reserved=new Set(['gameId','playerId','seasonId','registrationType','quarters','createdAt','updatedAt','appliedOperationIds','appliedOperations','operationIds','lastOperationId','syncMeta']);
  for(const statDoc of statSnapshot.docs){
    const current=statDoc.data()||{},source={};
    for(const [key,value] of Object.entries(current))if(!reserved.has(key))source[key]=value;
    const quarters=current.quarters&&typeof current.quarters==='object'&&!Array.isArray(current.quarters)?current.quarters:{};
    const existingQ1=quarters.q1&&typeof quarters.q1==='object'&&!Array.isArray(quarters.q1)?quarters.q1:{};
    await setDoc(doc(db,'stats',statDoc.id),{registrationType:'quarter',quarters:{...quarters,q1:{...existingQ1,...source,registered:true,quarter:1}},updatedAt:serverTimestamp()},{merge:true});
  }
  const previousEvents=Array.isArray(game.playEvents)?game.playEvents:[];
  const playEvents=previousEvents.filter(item=>Number.isFinite(Number(item?.sequence))&&Number(item.sequence)>0).map(item=>({...item,quarter:1}));
  const keptIds=new Set(playEvents.map(item=>item?.id).filter(Boolean));
  const q1Score={team:num(game.finalScore?.team??game.ownScore),opponent:num(game.finalScore?.opponent??game.oppScore)};
  const patch={statsRegistrationType:'quarter',quarterScores:{...(game.quarterScores||{}),[quarterScoreKey(1)]:q1Score},playEvents,updatedAt:serverTimestamp()};
  if(game.eventSequenceOverrides&&typeof game.eventSequenceOverrides==='object')patch.eventSequenceOverrides=Object.fromEntries(Object.entries(game.eventSequenceOverrides).filter(([id])=>keptIds.has(id)));
  if(game.historyInsertionOverrides&&typeof game.historyInsertionOverrides==='object')patch.historyInsertionOverrides=Object.fromEntries(Object.entries(game.historyInsertionOverrides).filter(([id])=>keptIds.has(id)));
  await setDoc(gameRef,patch,{merge:true});
  const verifyGameSnap=await getDoc(gameRef),verifyStats=await getDocs(query(collection(db,'stats'),where('gameId','==',gameId))),verifyGame=verifyGameSnap.data()||{};
  const q1Count=verifyStats.docs.filter(item=>{const q1=item.data()?.quarters?.q1;return q1&&typeof q1==='object'&&q1.registered!==false}).length;
  const unsequenced=(verifyGame.playEvents||[]).filter(item=>!Number.isFinite(Number(item?.sequence))||Number(item.sequence)<=0).length;
  if(verifyGame.statsRegistrationType!=='quarter'||q1Count!==verifyStats.size||unsequenced!==0)throw new Error('変換後の検証に失敗しました');
  const localGame=state.allGames.find(item=>item.id===gameId);if(localGame)Object.assign(localGame,{...patch,quarterScores:verifyGame.quarterScores,playEvents:verifyGame.playEvents});
  for(const snap of verifyStats.docs){const local=state.stats.find(item=>item.id===snap.id);if(local)Object.assign(local,snap.data())}
  refreshSeasonScope();setDetailStatsView(gameId,'q1');
  return {removedUnsequenced:previousEvents.length-playEvents.length,statDocuments:verifyStats.size};
}



async function deleteGameAndRelatedData(game){
  if(!game?.id)throw new Error('削除対象の試合が見つかりません');
  const gameId=game.id,oldDate=game.date||'';
  await discardPendingOperationsForGame(gameId);
  const relatedStats=await getDocs(query(collection(db,'stats'),where('gameId','==',gameId)));
  for(const stat of relatedStats.docs)await deleteDoc(stat.ref);
  await deleteDoc(doc(db,'games',gameId));
  await saveSameDateOrdersForDate(oldDate,{excludeId:gameId});
  serverGames=serverGames.filter(item=>item.id!==gameId);
  state.allGames=state.allGames.filter(item=>item.id!==gameId);
  state.games=state.games.filter(item=>item.id!==gameId);
  state.stats=state.stats.filter(item=>item.gameId!==gameId);
  for(const [key,rows] of statsSources)statsSources.set(key,rows.filter(item=>item.gameId!==gameId));
  refreshSeasonScope();
  return {deletedStats:relatedStats.size};
}

let gameTournamentRecordsPromise = null;
function loadGameTournamentRecords() {
  if (!gameTournamentRecordsPromise) {
    gameTournamentRecordsPromise = getDocs(collection(db, 'tournaments'))
      .then(snapshot => snapshot.docs.map(item => ({ id: item.id, ...item.data() })))
      .catch(error => {
        console.warn('大会一覧の読み込みに失敗しました。試合登録済みの大会名は利用できます。', error);
        gameTournamentRecordsPromise = null;
        return [];
      });
  }
  return gameTournamentRecordsPromise;
}
let tournamentListRecords = [], tournamentListStatus = 'idle', tournamentListSearch = '', tournamentListRequest = 0;
function tournamentListRows() {
  const keyword = tournamentListSearch.normalize('NFKC').trim().toLocaleLowerCase('ja');
  const scoped = tournamentListRecords.filter(item => state.selectedSeasonId === ALL_SEASONS_ID || tournamentSeasonId(item) === state.selectedSeasonId);
  const rows = scoped.filter(item => [item.name, item.year, item.prefecture, item.category, item.season].join(' ').normalize('NFKC').toLocaleLowerCase('ja').includes(keyword))
    .sort((a,b) => Number(b.year || 0) - Number(a.year || 0) || String(a.name || '').localeCompare(String(b.name || ''), 'ja'));
  if (tournamentListStatus === 'loading') return '<p class="sub" role="status">大会を読み込んでいます…</p>';
  if (tournamentListStatus === 'error') return '<p role="alert">大会を読み込めませんでした。接続・権限を確認し、再読み込みしてください。</p>';
  const levels = {prefecture:'県・府大会',block:'地域・ブロック大会',national:'全国大会'};
  return `<p class="sub" role="status">${rows.length}件 / ${scoped.length}大会</p>${rows.map(item => `<article class="tournament-list-row"><div><h3>${escapeHtml(item.name || '大会名未設定')}</h3><p class="sub">${[item.year?`${item.year}年度`:'年度未設定',item.season || item.generation || seasonLabelForId(tournamentSeasonId(item)),item.category,item.prefecture,levels[item.tournamentLevel] || item.tournamentLevel].filter(Boolean).map(escapeHtml).join(' ・ ')}</p></div>${state.user?`<button type="button" class="btn small ghost" data-edit-tournament="${escapeHtml(item.id)}">修正</button>`:''}</article>`).join('') || `<p class="sub">${keyword?'該当する大会はありません':'この世代の大会はまだ登録されていません'}</p>`}`;
}
function tournamentsView() {
  return `<div class="card tournament-list-screen"><div class="row tournament-list-heading"><h2>大会一覧</h2><button type="button" class="btn ghost small" id="backTournamentList">試合一覧へ</button></div><div class="row tournament-list-actions">${state.user?'<button type="button" class="btn" id="addTournamentFromList">＋大会登録</button>':''}<button type="button" class="btn ghost" id="refreshTournamentList" ${tournamentListStatus==='loading'?'disabled':''}>再読み込み</button></div><label>大会検索<input type="search" id="tournamentListSearch" value="${escapeHtml(tournamentListSearch)}" placeholder="大会名・年度・都道府県・カテゴリー" autocomplete="off"></label><div id="tournamentListResults">${tournamentListRows()}</div></div>`;
}
function bindTournamentListRows() {
  document.querySelectorAll('[data-edit-tournament]').forEach(button => button.onclick = () => {
    const record = tournamentListRecords.find(item => item.id === button.dataset.editTournament);
    if (record) openStandaloneTournamentForm(record);
  });
}
function bindTournamentList() {
  const back = $('#backTournamentList');
  if (!back) return;
  back.onclick = () => activateNavigationTab('games');
  $('#refreshTournamentList').onclick = refreshTournamentList;
  const add = $('#addTournamentFromList');
  if (add) add.onclick = () => openStandaloneTournamentForm();
  $('#tournamentListSearch').oninput = event => {
    tournamentListSearch = event.target.value;
    $('#tournamentListResults').innerHTML = tournamentListRows();
    bindTournamentListRows();
  };
  bindTournamentListRows();
}
async function refreshTournamentList() {
  const request = ++tournamentListRequest;
  tournamentListStatus = 'loading';
  if (state.tab === 'tournaments') render();
  try {
    const snapshot = await getDocsFromServer(collection(db, 'tournaments'));
    if (request !== tournamentListRequest) return;
    tournamentListRecords = snapshot.docs.map(item => ({ ...item.data(), id: item.id }));
    gameTournamentRecordsPromise = Promise.resolve(tournamentListRecords);
    tournamentListStatus = 'ready';
  } catch (error) {
    if (request !== tournamentListRequest) return;
    console.error('TOURNAMENT_LIST_LOAD_FAILED', error);
    tournamentListStatus = 'error';
  }
  if (state.tab === 'tournaments') render();
}
function openTournamentList() {
  if (!requireLogin()) return;
  state.tab = 'tournaments';
  ensureDataForView();
  window.scrollTo({top:0,behavior:'auto'});
  void refreshTournamentList();
}
function tournamentEditStore() {
  return {
    list: async name => (await getDocsFromServer(collection(db, name))).docs.map(item => ({ ...item.data(), id: item.id })),
    timestamp: serverTimestamp,
    calculateTeam: team => {
      const season = team.teamPowerSeason || seasonLabelForId(state.activeSeasonId || DEFAULT_SEASON_ID);
      const placements = normalizeTournamentPlacementRanks(opponentPlacements(team));
      const rank = calculateSeasonalTeamRank(placements, {currentSeason:season});
      const power = calculateTeamPower(placements, {season,rank:rank.rank});
      return teamCalculationPatch(team, season, rank, power, placements);
    },
    transaction: callback => runTransaction(db, transaction => callback({
      read: async (name,id) => { const snapshot = await transaction.get(doc(db,name,id)); return snapshot.exists()?{...snapshot.data(),id}:null; },
      write: (name,id,patch) => transaction.set(doc(db,name,id),patch,{mergeFields:Object.keys(patch)})
    }))
  };
}
function openStandaloneTournamentForm(original = null) {
  // onclick supplies a MouseEvent when this form is used as the registration action.
  if (!original?.id) original = null;
  if (!requireLogin()) return;
  const seasons = [...state.seasons].filter(item => item.id !== ALL_SEASONS_ID).sort((a, b) => b.sortOrder - a.sortOrder);
  const preferredSeasonId = state.selectedSeasonId === ALL_SEASONS_ID ? state.activeSeasonId : state.selectedSeasonId;
  const originalSeasonId = original ? tournamentSeasonId(original) : preferredSeasonId;
  if (original && !seasons.some(item => item.id === originalSeasonId)) seasons.push({ id: originalSeasonId, name: original.season || original.generation || seasonLabelForId(originalSeasonId), startYear: original.year });
  const initialSeason = seasons.find(item => item.id === originalSeasonId) || seasons[0];
  if (!initialSeason) { toast('登録先の世代がありません'); return; }
  const seasonOptionsHtml = seasons.map(item => `<option value="${escapeHtml(item.id)}" ${item.id === initialSeason.id ? 'selected' : ''}>${escapeHtml(item.name)}</option>`).join('');
  modal(`<h2>${original?'大会修正':'大会登録'}</h2><p class="sub">${original?'大会情報を修正します。大会名の変更は関連する試合・大会実績にも反映されます。':'試合を登録せずに大会だけを保存します。保存後は試合登録の「登録済み大会」から選択できます。'}</p><div class="form-grid tournament-form-grid"><label class="wide">大会名（必須）<input id="tournamentName" type="text" maxlength="200" placeholder="例：U15クラブバスケットボール選手権大会" autocomplete="off"></label><label>開催年度（必須）<input id="tournamentYear" type="number" min="1900" max="2100" step="1" value="${Number(original?.year || initialSeason.startYear) || new Date().getFullYear()}"></label><label>登録先の世代<select id="tournamentSeason">${seasonOptionsHtml}</select></label><label>カテゴリー<input id="tournamentCategory" type="text" list="tournamentCategoryList" placeholder="例：U15男子"><datalist id="tournamentCategoryList"><option value="U15男子"><option value="U15女子"><option value="U14"><option value="U13"><option value="中学"></datalist></label><label>都道府県（任意）<input id="tournamentPrefecture" type="text" placeholder="例：兵庫県"></label><label>大会区分<select id="tournamentLevel"><option value="">未設定</option><option value="prefecture">県・府大会</option><option value="block">地域・ブロック大会</option><option value="national">全国大会</option></select></label></div><div class="row game-form-actions"><button type="button" class="btn" id="saveStandaloneTournament">大会を保存</button><button type="button" class="btn ghost" id="closeModal">閉じる</button></div>`);
  $('#closeModal').onclick = closeModal;
  if (original) {
    $('#tournamentName').value = original.name || '';
    $('#tournamentCategory').value = original.category || '';
    $('#tournamentPrefecture').value = original.prefecture || '';
    const level = $('#tournamentLevel');
    if (original.tournamentLevel && ![...level.options].some(item => item.value === original.tournamentLevel)) level.add(new Option(original.tournamentLevel, original.tournamentLevel));
    level.value = original.tournamentLevel || '';
  }
  const seasonSelect = $('#tournamentSeason');
  const yearInput = $('#tournamentYear');
  seasonSelect.onchange = () => {
    const chosen = seasons.find(item => item.id === seasonSelect.value);
    if (chosen?.startYear) yearInput.value = String(chosen.startYear);
  };
  const saveButton = $('#saveStandaloneTournament');
  saveButton.onclick = async () => {
    if (saveButton.disabled) return;
    let tournament;
    try {
      const season = seasons.find(item => item.id === seasonSelect.value);
      tournament = buildStandaloneTournament({
        name: $('#tournamentName').value,
        year: yearInput.value,
        seasonId: season?.id,
        seasonName: season?.name,
        category: $('#tournamentCategory').value,
        prefecture: $('#tournamentPrefecture').value,
        tournamentLevel: original && $('#tournamentLevel').value === original.tournamentLevel && !['prefecture','block','national'].includes(original.tournamentLevel) ? '' : $('#tournamentLevel').value
      });
      if (original) {
        for (const key of ['category','prefecture','tournamentLevel']) tournament[key] = $('#'+({category:'tournamentCategory',prefecture:'tournamentPrefecture',tournamentLevel:'tournamentLevel'}[key])).value.trim();
        delete tournament.sourceType;
      }
    } catch (error) { toast(error.message); return; }
    saveButton.disabled = true;
    saveButton.textContent = '保存中…';
    try {
      // Always check Firestore immediately before writing; local game names alone are insufficient.
      const snapshot = await getDocsFromServer(collection(db, 'tournaments'));
      const existing = snapshot.docs.map(item => ({ id: item.id, ...item.data() }));
      if (findDuplicateStandaloneTournament(existing.filter(item => item.id !== original?.id), tournament.name, tournament.year)) {
        toast('同じ開催年度・大会名の大会が登録されています');
        return;
      }
      if (original) {
        await commitTournamentEdit(tournamentEditStore(), original, tournament);
      } else {
        const id = uid();
        await setDoc(doc(db, 'tournaments', id), { ...tournament, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
      }
      gameTournamentRecordsPromise = null;
      closeModal();
      toast(original ? '大会を修正しました' : '大会を登録しました');
      if (state.tab === 'tournaments') await refreshTournamentList();
    } catch (error) {
      console.error('STANDALONE_TOURNAMENT_SAVE_FAILED', error);
      toast(error.message || '大会の保存に失敗しました。接続・権限を確認してください');
    } finally {
      saveButton.disabled = false;
      saveButton.textContent = '大会を保存';
    }
  };
}

function gameTournamentOptions(names, selectedName = '') {
  return `<option value="">新しい大会名を入力</option>${names.map(name => `<option value="${escapeHtml(name)}" ${name===selectedName?'selected':''}>${escapeHtml(name)}</option>`).join('')}`;
}
function gameForm(g={},options={}){
  if(!requireLogin())return;
  const currentType=!g.id||hasQuarterScoreData(g)?'quarter':getGameStatsRegistrationType(g);
  const registrationChoices=registrationChoiceVisibility(g,state.stats);
  const quarterScoresRegistered=hasQuarterScoreData(g);
  const selectedTeam=state.opponentTeams.find(team=>team.id===g.opponentTeamId),legacy=!selectedTeam&&(g.opponentTeamName||g.opponent||'');
  const opponentOptions=`<option value="">対戦チームを選択</option>${legacy?`<option value="legacy" selected>${escapeHtml(legacy)}（既存データ）</option>`:''}${sortOpponentTeamsForSelect(state.opponentTeams).map(team=>`<option value="${team.id}" ${team.id===selectedTeam?.id?'selected':''}>${escapeHtml(team.teamName)}</option>`).join('')}`;
  const initialOpponentRank=gameFormOpponentRank(selectedTeam,g),initialRankVisible=Boolean(initialOpponentRank);
  const availableTournamentNames=registeredTournamentNames(state.allGames,[],g.tournament);
  const currentTournamentName=String(g.tournament||'').trim();
  const tournamentSelectHtml=gameTournamentOptions(availableTournamentNames,currentTournamentName);
  const officialGameValue=officialGameSelection(g);
  const totalScoreFields=registrationChoices.score&&!quarterScoresRegistered?`<label>自チーム得点${numInput('gOwn',g.ownScore||0)}</label><label>相手得点${numInput('gOppScore',g.oppScore||0)}</label>`:'';
  modal(`<h2>${g.id?'試合修正':'試合登録'}</h2><div class="form-grid game-form-grid"><label>年月日<input type="date" id="gDate" value="${g.date||''}"></label><label>Q数${numInput('gQ',g.quarters||4)}</label><label>1Qの時間（分）<input type="number" min="1" max="60" id="gQuarterDuration" value="${num(g.quarterDurationMinutes)||DEFAULT_QUARTER_DURATION_MINUTES}"></label><label>カテゴリー<input id="gCategory" list="categoryList" value="${g.category||''}"><datalist id="categoryList"><option value="U15"><option value="U14"><option value="U13"><option value="中学"><option value="高校"><option value="練習"></datalist></label><label>大会名（登録済みから選択）<select id="gTourSelect">${tournamentSelectHtml}</select></label><label id="gTourNewLabel" ${currentTournamentName?'hidden':''}>新しい大会名<input id="gTour" value=""></label><label>試合区分<select id="gGameType"><option value="" disabled ${officialGameValue===''?'selected':''}>${g.id?'未設定（既存データ）':'選択してください'}</option>${officialGameValue==='unofficial'?'<option value="unofficial" disabled selected>旧：非公式戦（区分未確定）</option>':''}<option value="official" ${officialGameValue==='official'?'selected':''}>公式戦</option><option value="exchange_tournament" ${officialGameValue==='exchange_tournament'?'selected':''}>交流大会</option><option value="exchange_match" ${officialGameValue==='exchange_match'?'selected':''}>交流戦</option></select></label><label>対戦チーム検索<input type="search" id="gOpponentSearch" placeholder="チーム名・都道府県で検索" autocomplete="off"></label><label>対戦相手<select id="gOpponentTeam">${opponentOptions}</select></label><div class="opponent-game-info">対戦チーム：<b id="gOpponentName">${escapeHtml(selectedTeam?.teamName||legacy||'-')}</b><br>都道府県：<b id="gOpponentPrefecture">${selectedTeam?.prefecture||g.opponentPrefecture||'-'}</b><br><span id="gOpponentRankRow" class="${initialRankVisible?'':'hidden'}">チームランク：<b id="gOpponentRank">${initialOpponentRank||''}</b></span></div>${totalScoreFields}</div><div class="card"><div class="section-title">Q別スコア（累積）</div><div id="quarterScoreFields">${gameQuarterScoreFields(g)}</div></div><div class="row game-form-actions"><button type="button" class="btn" id="saveGame">保存</button><button type="button" class="btn ghost" id="closeModal" data-game-form-close="1">閉じる</button>${g.id?'<button type="button" class="btn danger delete-right" id="deleteGameFromEdit">削除</button>':''}</div>`);
  const tournamentSelect=$('#gTourSelect'),tournamentInput=$('#gTour'),tournamentNewLabel=$('#gTourNewLabel');
  tournamentSelect.onchange=()=>{
    tournamentInput.value='';
    tournamentNewLabel.hidden=Boolean(tournamentSelect.value);
  };
  void loadGameTournamentRecords().then(records=>{
    // Never alter a field that the user has already started editing.
    if ($('#gTourSelect')!==tournamentSelect)return;
    const currentSelection=tournamentSelect.value;
    const names=registeredTournamentNames(state.allGames,records,g.tournament);
    tournamentSelect.innerHTML=gameTournamentOptions(names,currentSelection);
    tournamentSelect.value=currentSelection;
  });
  const gameModal=$('#modalRoot > .modal'),gameCard=gameModal?.querySelector(':scope > .card'),gameActions=gameCard?.querySelector(':scope > .game-form-actions');
  if(gameModal){gameModal.classList.add('game-form-modal');if(gameActions)gameModal.append(gameActions)}
  if(g.id){
    const heading=document.querySelector('#modalRoot h2');if(heading)heading.textContent='試合情報修正';
    const participationEntry=document.createElement('div');participationEntry.className='card game-participation-entry';participationEntry.innerHTML='<div><b>出場・交代情報</b><p class="sub">Q開始メンバー、交代履歴、出場時間を登録・修正します。</p></div><button type="button" class="btn ghost" id="openParticipationFromGameForm">出場・交代情報</button>';
    $('#modalRoot .game-form-grid')?.before(participationEntry);
    $('#openParticipationFromGameForm').onclick=()=>participationForm(g.id);
    if(isGlanz20260329RepairTarget(g)&&getGameStatsRegistrationType(g)!=='quarter'){
      const repairEntry=document.createElement('div');repairEntry.className='card';repairEntry.innerHTML='<div><b>2026/3/29 GLÄNZ戦 データ変換</b><p class="sub">現在の試合単位スタッツを1Qへ移し、順序情報のない履歴を削除します。Q数は維持します。</p></div><button type="button" class="btn" id="convertGlanzToQ1">現在の内容を1Qへ変換</button>';
      participationEntry.after(repairEntry);
      $('#convertGlanzToQ1').onclick=async()=>{const button=$('#convertGlanzToQ1');if(!confirm('現在の登録内容を1Qへ変換しますか？'))return;button.disabled=true;try{const result=await convertGlanz20260329ToQuarterOne(g.id);closeModal();toast(`1Qへ変換しました（順序なし履歴 ${result.removedUnsequenced}件削除）`);state.selectedGameId=g.id;state.tab='gameDetail';render()}catch(error){console.error(error);toast(error.message||'1Qへの変換に失敗しました');button.disabled=false}};
    }

  }
  let selectedType=currentType;
  if(registrationChoices.score&&!quarterScoresRegistered){
    const scoreModeCard=document.createElement('div');
    scoreModeCard.className='card score-registration-mode-card';
    scoreModeCard.innerHTML=`<div class="section-title">スコア登録方式</div><div class="seg stats-type-seg"><button type="button" class="stats-type-btn ${selectedType==='game'?'active':''}" data-stats-type="game">最終スコア登録</button><button type="button" class="stats-type-btn ${selectedType==='quarter'?'active':''}" data-stats-type="quarter">Q毎スコア登録</button></div>`;
    $('#quarterScoreFields').closest('.card').before(scoreModeCard);
    scoreModeCard.querySelectorAll('[data-stats-type]').forEach(button=>button.onclick=()=>{selectedType=button.dataset.statsType;scoreModeCard.querySelectorAll('[data-stats-type]').forEach(item=>item.classList.toggle('active',item===button))});
  }
  const refreshQuarterScores=()=>{$('#quarterScoreFields').innerHTML=gameQuarterScoreFields(g);bindNumberSteppers();document.querySelectorAll('#quarterScoreFields input').forEach(i=>i.oninput=syncFinalScoreInputsFromQuarters)};
  bindNumberSteppers();
  const qInput=$('#gQ');if(qInput)qInput.oninput=refreshQuarterScores;
  document.querySelectorAll('[data-step-for="gQ"]').forEach(b=>b.addEventListener('click',()=>setTimeout(refreshQuarterScores,0)));
  document.querySelectorAll('#quarterScoreFields input').forEach(i=>i.oninput=syncFinalScoreInputsFromQuarters);
  const opponentSelect=$('#gOpponentTeam'),allOpponentOptions=[...opponentSelect.options].map(option=>option.cloneNode(true));
  $('#gOpponentSearch').oninput=event=>{
    const query=normalizedOpponentName(event.target.value),selected=opponentSelect.value;
    const matches=new Set(state.opponentTeams.filter(team=>normalizedOpponentName(`${team.teamName||''} ${team.prefecture||''} ${team.normalizedTeamName||''}`).includes(query)).map(team=>team.id));
    opponentSelect.replaceChildren(...allOpponentOptions.filter(option=>!query||!option.value||option.value===selected||matches.has(option.value)).map(option=>option.cloneNode(true)));
    opponentSelect.value=selected;
  };
  $('#gOpponentTeam').onchange=e=>{const team=state.opponentTeams.find(item=>item.id===e.target.value);updateGameOpponentInfo(team,g,legacy)};
  $('#gCategory').oninput=()=>{const team=state.opponentTeams.find(item=>item.id===$('#gOpponentTeam').value);updateGameOpponentInfo(team,g,legacy)};
  $('#saveGame').onclick=async()=>{
    const id=g.id||uid(),oldDate=g.date||'',newDate=$('#gDate').value,shouldPromote=!g.id||normalizeGameDate(oldDate)!==normalizeGameDate(newDate);
    const qCount=Math.max(1,num($('#gQ').value));
    const scoreData=collectQuarterScores(qCount);if(!scoreData)return;
    if(registrationChoices.score&&selectedType==='quarter'&&!scoreData.quarterScores){toast('Q毎スコアを1つ以上入力してください');return}
    const finalScore=scoreData.finalScore||{team:num($('#gOwn')?.value??g.ownScore),opponent:num($('#gOppScore')?.value??g.oppScore)};
    const team=state.opponentTeams.find(item=>item.id===$('#gOpponentTeam').value),usingLegacy=$('#gOpponentTeam').value==='legacy';if(!team&&!usingLegacy){toast('対戦チームを選択してください');return}const opponentName=team?.teamName||legacy;
    const durationMinutes=Math.max(1,num($('#gQuarterDuration').value)||DEFAULT_QUARTER_DURATION_MINUTES);
    const selectedGameType=$('#gGameType').value;
     const selectedGameTypeFields=gameTypeFields(selectedGameType);
     const proposedTournament=selectedTournamentName($('#gTourSelect').value,$('#gTour').value);
     if(proposedTournament==='交流戦' && selectedGameType!=='exchange_match'){toast('大会名「交流戦」は試合区分「交流戦」の場合のみ使用できます');return;}
     if(!g.id&&!Object.keys(selectedGameTypeFields).length){toast('試合区分を選択してください');return}
     const gameCategory=$('#gCategory').value,gameSeasonId=gameSeasonForSave(g,state.selectedSeasonId,newDate,state.activeSeasonId),data={seasonId:gameSeasonId,date:newDate,quarters:qCount,quarterCount:qCount,quarterDurationMinutes:durationMinutes,quarterDurationSeconds:durationMinutes*60,statsRegistrationType:selectedType,...(!g.id?{shotRegistrationMode:'detail',registrationDefaultsVersion:2,participationMode:'required'}:{}),category:gameCategory,tournament:tournamentNameForGame(selectedGameType,proposedTournament),...selectedGameTypeFields,opponent:opponentName,opponentTeamId:team?.id||g.opponentTeamId||null,opponentTeamName:opponentName,opponentPrefecture:team?.prefecture||g.opponentPrefecture||null,opponentRankAtGame:rankForGame({seasonId:gameSeasonId},team)||null,ownScore:finalScore.team,oppScore:finalScore.opponent,finalScore:{team:finalScore.team,opponent:finalScore.opponent},sameDateOrder:shouldPromote?0:sameDateOrderValue(g),updatedAt:serverTimestamp()};
    // A renamed selection must not retain a link to the previous tournament.
    data.tournamentId = g.tournament === data.tournament ? (g.tournamentId || null) : null;
    if(scoreData.quarterScores)data.quarterScores=scoreData.quarterScores;
    if(!g.id)data.createdAt=serverTimestamp();
    // Release the iOS keyboard before the asynchronous save and modal unlock.
    blurModalEditor();
    await setDoc(doc(db,'games',id),data,{merge:true});
    if(shouldPromote){await saveSameDateOrdersForDate(oldDate,{excludeId:id});await saveSameDateOrdersForDate(newDate,{promotedGame:{id,...data}})}
    if(!g.id){const created={id,...data};if(!state.allGames.some(item=>item.id===id))state.allGames.push(created);refreshSeasonScope();toast('保存しました');participationForm(id,1,'',{newGameEntry:true})}else{const localGame=state.allGames.find(item=>item.id===id);if(localGame)Object.assign(localGame,data);const serverGame=serverGames.find(item=>item.id===id);if(serverGame)Object.assign(serverGame,data);refreshSeasonScope();closeModal();toast('保存しました');if(options.returnToQuarter)showGameTeamStats(id,options.returnToQuarter);else render()}
  };
  bindGameFormCloseAction($('#closeModal'));
  const del=$('#deleteGameFromEdit');
  if(del)del.onclick=async()=>{if(!requireLogin())return;if(!confirm('この試合と関連スタッツを削除しますか？'))return;del.disabled=true;try{await deleteGameAndRelatedData(g);closeModal();state.tab='games';state.selectedGameId='';toast('削除しました');render()}catch(error){console.error(error);toast(error.message||'試合の削除に失敗しました');del.disabled=false}};
}

function shotSourceFor(stat={},game={},quarter=null){return getGameStatsRegistrationType(game)==='quarter'?(stat.quarters?.[quarterKey(quarter)]||{}):stat}
function shotListHtml(shots=[],quarterMode=false,selectedShotId=''){if(!shots.length)return '<p class="sub">シュート明細はありません</p>';const rows=shotSequence(shots,quarterMode);return `<div class="shot-list"><div class="section-title">シュート明細</div><table class="shot-list-table"><thead><tr><th>No.</th><th>Q</th><th>エリア</th><th>種類</th><th>結果・ファウル</th><th></th></tr></thead><tbody>${rows.map(({shot:rawShot,number})=>{const shot=normalizeShot(rawShot),currentArea=shotAreaForRecord(shot),selected=shot.id===selectedShotId;return `<tr class="shot-list-row ${selected?'selected':''}" data-select-shot="${shot.id}" aria-selected="${selected}"><td>${number}</td><td>${shot.quarter?`${shot.quarter}Q`:(quarterMode?'-':'試合')}</td><td>${escapeHtml(SHOT_AREAS[currentArea]?.label||shot.shotAreaLabel||'未分類')}</td><td>${escapeHtml(SHOT_TYPES[shot.shotType]||shot.shotTypeLabel||'未分類')}</td><td>${shot.result==='made'?'成功':'失敗'}${shot.wasFouled===true?'<span class="shot-foul-badge">ファウルあり</span>':''}</td><td><div class="shot-row-actions"><button type="button" class="btn small ghost" data-edit-shot="${shot.id}">編集</button><button type="button" class="btn small danger" data-delete-shot="${shot.id}">削除</button></div></td></tr>`}).join('')}</tbody></table></div>`}
function shotManagementHtml(source={}){const legacy=isLegacyShotBreakdownTarget(source)?`<div class="legacy-shot-notice"><p><b>既存データを内訳へ差し替える場合</b></p><p class="sub">従来の成功・試投数を維持したまま、既存分の位置と種類を登録できます。</p><button type="button" class="btn ghost" id="openLegacyShotBreakdown">既存シュート内訳を登録</button></div>`:'';return `<div class="form-grid stats-form-grid shooting-number-grid shot-total-status"><div class="shot-total-item"><span>2PA</span><output>${num(source.twoPa)}</output></div><div class="shot-total-item"><span>2PM</span><output>${num(source.twoPm)}</output></div><div class="shot-total-item"><span>3PA</span><output>${num(source.threePa)}</output></div><div class="shot-total-item"><span>3PM</span><output>${num(source.threePm)}</output></div></div><button type="button" class="btn shot-launch" id="openShotRegistration">シュート</button>${legacy}`}
function receivedFoulTotal(source={}){return num(source.fouled)+(source.shotFouledCount===undefined?shotReceivedFoulCount(source.shots||[]):0)}
async function persistShotCollections(gameId,playerId,collections,{legacyBreakdown=false}={}){const game=state.games.find(item=>item.id===gameId),seasonId=effectiveSeasonId(game,state.selectedSeasonId),id=`${gameId}_${playerId}`,stat=structuredClone(state.stats.find(item=>item.id===id)||{id,gameId,playerId}),beforeStats=structuredClone(state.stats);if(getGameStatsRegistrationType(game)==='quarter'){const quarters={...(stat.quarters||{})};for(const [qString,nextShots] of Object.entries(collections)){const q=Number(qString),qk=quarterKey(q),source=quarters[qk]||{registered:true,quarter:q},previous=Array.isArray(source.shots)?source.shots:[],legacyShotTotals=legacyBreakdown?{twoPa:num(source.twoPa),twoPm:num(source.twoPm),threePa:num(source.threePa),threePm:num(source.threePm)}:source.legacyShotTotals,totals=legacyBreakdown?shotTotals(nextShots):detailedShotTotals(source,previous,nextShots),fouled=Math.max(0,num(source.fouled)-num(source.shotFouledCount)+shotReceivedFoulCount(nextShots));quarters[qk]={...source,registered:true,quarter:q,shotInputMode:'detailed',shotTrackingMode:'detailed',shots:nextShots,...totals,fouled,shotFouledCount:shotReceivedFoulCount(nextShots),...(legacyShotTotals?{legacyShotTotals}:{})}}Object.assign(stat,{seasonId,quarters});}else{const nextShots=collections.game||[],previous=Array.isArray(stat.shots)?stat.shots:[],totals=legacyBreakdown?shotTotals(nextShots):detailedShotTotals(stat,previous,nextShots),legacyShotTotals=legacyBreakdown?{twoPa:num(stat.twoPa),twoPm:num(stat.twoPm),threePa:num(stat.threePa),threePm:num(stat.threePm)}:stat.legacyShotTotals,fouled=Math.max(0,num(stat.fouled)-num(stat.shotFouledCount)+shotReceivedFoulCount(nextShots));Object.assign(stat,{seasonId,shotInputMode:'detailed',shotTrackingMode:'detailed',shots:nextShots,...totals,fouled,shotFouledCount:shotReceivedFoulCount(nextShots),...(legacyShotTotals?{legacyShotTotals}:{})})}await submitOfflineCapable('shotPoints',{gameId,quarter:Number(Object.keys(collections)[0])||1},null,{overlay:createHistoryOverlay(game,beforeStats,game,[stat])});return stat}
function courtPoint(event,svg){const rect=svg.getBoundingClientRect();return{x:Math.max(0,Math.min(100,(event.clientX-rect.left)/rect.width*100)),y:Math.max(0,Math.min(SHOT_COURT_SIZE.height,(event.clientY-rect.top)/rect.height*SHOT_COURT_SIZE.height))}}
function openLegacyShotBreakdown(gameId,playerId,quarter=null){const game=state.games.find(item=>item.id===gameId),stat=state.stats.find(item=>item.gameId===gameId&&item.playerId===playerId)||{},source=shotSourceFor(stat,game,quarter),slots=legacyShotSlots(source),rows=slots.map(()=>({shotArea:'',shotType:'',shotX:null,shotY:null,wasFouled:false}));let index=0;if(!isLegacyShotBreakdownTarget(source)){toast('既存シュート内訳の対象データがありません');return}const close=()=>statsForm(gameId,quarter);const renderStep=()=>{const slot=slots[index],row=rows[index],completed=rows.filter(item=>item.shotArea&&item.shotType).length;modal(`<div class="shot-modal-head"><div><h2>既存シュート内訳登録</h2><p class="sub">${index+1} / ${slots.length}本目：${slot.shotValue}P・${slot.result==='made'?'成功':'失敗'}の位置をタップ</p></div><button type="button" class="btn ghost shot-close" aria-label="閉じる">×</button></div>${shotCourtSvg(rows.map((item,i)=>item.shotArea?{...item,result:slots[i].result}:null).filter(Boolean),row)}<div class="shot-panel"><div class="shot-summary"><span>判定エリア：<b>${SHOT_AREAS[row.shotArea]?.label||'未選択'}</b></span><span>入力済み：<b>${completed} / ${slots.length}</b></span></div><div id="legacyTypeOptions">${row.shotArea?`<div class="shot-type-grid">${allowedShotTypes(row.shotArea).map(id=>`<button type="button" class="btn ghost shot-type ${id===row.shotType?'selected':''}" data-legacy-type="${id}">${shotTypeButtonLabel(id)}</button>`).join('')}</div>`:'<p class="sub">コート上のシュート位置をタップしてください</p>'}</div><label class="shot-foul-check"><input type="checkbox" id="legacyWasFouled" ${row.wasFouled?'checked':''}> シュートファウルを受けた</label><div class="row game-form-actions"><button type="button" class="btn" id="legacyNext" ${row.shotArea&&row.shotType?'':'disabled'}>${index===slots.length-1?'全件を保存':'次のシュート'}</button>${index?'<button type="button" class="btn ghost" id="legacyBack">戻る</button>':''}</div></div>`);document.querySelector('#modalRoot .modal')?.classList.add('shot-modal','legacy-shot-modal');$('.shot-close').onclick=close;const svg=$('.shot-court');svg.onclick=event=>{const point=courtPoint(event,svg),area=detectShotArea(point.x,point.y);if(SHOT_AREAS[area]?.value!==slot.shotValue){toast(`${slot.shotValue}Pエリアをタップしてください`);return}Object.assign(row,{shotArea:area,shotX:point.x,shotY:point.y});const allowed=allowedShotTypes(area);row.shotType=allowed.length===1?allowed[0]:'';renderStep()};$('#legacyWasFouled').onchange=event=>{row.wasFouled=event.target.checked;renderStep()};document.querySelectorAll('[data-legacy-type]').forEach(button=>button.onclick=()=>{row.shotType=button.dataset.legacyType;renderStep()});if($('#legacyBack'))$('#legacyBack').onclick=()=>{index--;renderStep()};$('#legacyNext').onclick=async()=>{if(!row.shotArea||!row.shotType)return;if(index<slots.length-1){index++;renderStep();return}if(rows.some((item,i)=>item.wasFouled&&slots[i].result==='missed')&&!confirm('ファウルありの失敗シュートはFG試投数から除外されます。現在の登録済み試投数が変更されますが保存しますか？'))return;try{const shots=createLegacyBreakdownShots({source,rows,gameId,playerId,quarter,createdAt:Date.now()});await persistShotCollections(gameId,playerId,{[getGameStatsRegistrationType(game)==='quarter'?quarter:'game']:shots},{legacyBreakdown:true});toast('既存シュート内訳を保存しました');statsForm(gameId,quarter)}catch(error){console.error(error);toast(error.message||'保存に失敗しました')}}};renderStep()}
function showShotUndo(message,undo){document.querySelector('.shot-undo')?.remove();document.body.insertAdjacentHTML('beforeend',`<div class="shot-undo"><span>${escapeHtml(message)}</span><button type="button" class="btn ghost">元に戻す</button></div>`);const bar=document.querySelector('.shot-undo');let active=true;const timer=setTimeout(()=>{active=false;bar?.remove()},6000);bar.querySelector('button').onclick=async()=>{if(!active)return;active=false;clearTimeout(timer);try{await undo();bar.remove();toast('直前のシュート登録を取り消しました')}catch(error){console.error(error);toast('取り消しに失敗しました')}}}
function shotMarkerPoints(shots=[]){let fallbackIndex=0;return shots.map(raw=>{const shot=normalizeShot(raw),hasX=Number.isFinite(Number(shot.shotX)),hasY=Number.isFinite(Number(shot.shotY));if(hasX&&hasY)return{id:shot.id,x:shot.shotX,y:shot.shotY,result:shot.result,wasFouled:shot.wasFouled===true};if(shotAreaForRecord(shot)==='backcourt_3p'){const index=fallbackIndex++;return{id:shot.id,x:42+(index%5)*4,y:99+Math.floor(index/5)%2*4,result:shot.result,wasFouled:shot.wasFouled===true}}return null}).filter(Boolean)}
function analysisAreaOverlaySvg(selectedAreas=[]){const selected=new Set(selectedAreas);if(!selected.size)return'';const cells=[],step=2;for(let y=0;y<SHOT_COURT_SIZE.height;y+=step)for(let x=0;x<SHOT_COURT_SIZE.width;x+=step)if(selected.has(detectShotArea(x+step/2,y+step/2)))cells.push(`<rect x="${x}" y="${y}" width="${Math.min(step,SHOT_COURT_SIZE.width-x)+.15}" height="${Math.min(step,SHOT_COURT_SIZE.height-y)+.15}"/>`);return `<g class="analysis-area-overlay">${cells.join('')}</g>`}
function shotCourtSvg(shots=[],currentPoint=null,selectedShotId='',selectedAreas=[]){const markers=[...shotMarkerPoints(shots),...(currentPoint?.shotX!=null?[{id:currentPoint.id||selectedShotId,x:currentPoint.shotX,y:currentPoint.shotY,result:currentPoint.result||'current',wasFouled:currentPoint.wasFouled===true}]:[])].filter(point=>Number.isFinite(Number(point.x))&&Number.isFinite(Number(point.y))).sort((a,b)=>Number(a.id===selectedShotId)-Number(b.id===selectedShotId));return `<svg class="shot-court" viewBox="0 0 100 108" role="img" aria-label="バックコート3P領域付きFIBA規格シュート位置入力コート">
<rect width="100" height="108" class="court-bg"/>
<g class="court-zones"><path d="M6 0V19.934A45 45 0 0 0 94 19.934V0"/><rect x="33.667" y="0" width="32.666" height="38.667"/><path d="M38 38.667A12 12 0 0 0 62 38.667" stroke-dasharray="2 2"/><path d="M41.333 10.5A8.667 8.667 0 0 0 58.667 10.5M41.333 10.5V8M58.667 10.5V8"/></g>
<g class="court-lines"><rect x=".4" y=".4" width="99.2" height="107.2"/><path d="M44 8V4.5H56V8M42.5 7H57.5M50 8v2.5"/><circle cx="50" cy="10.5" r="1.2"/><path d="M38 93.333A12 12 0 0 1 62 93.333M50 90V93.333"/><path d="M.4 93.333H99.6"/></g>
<g class="shot-area-label"><text x="9" y="11">左コーナー3P</text><text x="91" y="11">右コーナー3P</text><text x="17" y="55">左45°3P</text><text x="83" y="55">右45°3P</text><text x="50" y="76">正面3P</text><text x="23" y="15">左0°ミドル</text><text x="77" y="15">右0°ミドル</text><text x="23" y="36">左ミドル</text><text x="77" y="36">右ミドル</text><text x="50" y="47">正面ミドル</text><text x="50" y="30">インサイド</text><text x="50" y="17">ゴール下</text><text x="50" y="102">バックコート3P</text></g>
${analysisAreaOverlaySvg(selectedAreas)}<g class="shot-markers">${markers.map(point=>{const x=Number(point.x).toFixed(3),y=Number(point.y).toFixed(3),selected=point.id===selectedShotId;return `${selected?`<circle class="shot-selection-ring" cx="${x}" cy="${y}" r="3.4"/>`:''}${point.wasFouled?`<circle class="shot-foul-ring" cx="${x}" cy="${y}" r="2.25"/>`:''}<circle class="shot-marker ${point.result} ${selected?'selected':''}" cx="${x}" cy="${y}" r="${selected?'1.9':'1.5'}"/>`}).join('')}</g><rect class="court-tap-surface" width="100" height="108"/></svg>`}
function analysisShotItems(){const p=player();let items=filterItems(p?.id);if(state.statsMode==='game'){const game=state.games.find(item=>item.id===state.targetId);items=statsForSelectedGameView(game,items)}return items}
function analysisAreaRows(shots,visibleAreaIds=[]){const visible=new Set(visibleAreaIds),totals=aggregateShots(shots,'shotArea',SHOT_AREA_ORDER),totalAttempts=shots.filter(countsAsFieldGoalAttempt).length;return SHOT_AREA_ORDER.filter(id=>(!visible.size||visible.has(id))&&totals[id].registered>0).map(id=>{const value=totals[id],rate=value.attempts?pct(value.made,value.attempts):'-',share=totalAttempts?`${(value.attempts/totalAttempts*100).toFixed(1)}%`:'0.0%';return `<div class="analysis-shot-row" data-analysis-shot-area="${id}"><span>${SHOT_AREAS[id].label}</span><b>${value.registered}</b><b>${value.attempts}</b><b>${value.made}</b><b>${rate}</b><b>${share}</b></div>`}).join('')||'<p class="sub">シュート明細はありません</p>'}
function analysisTypeRows(shots,areaIds=[],selectedType=''){const selected=new Set(areaIds);if(!selected.size)return '<p class="sub">コートから確認するエリアを選択してください</p>';const areaShots=shots.filter(shot=>selected.has(shotAreaForRecord(shot))),typeIds=SHOT_TYPE_ORDER,totals=aggregateShots(areaShots,'shotType',typeIds),title=[...selected].map(id=>SHOT_AREAS[id]?.label).filter(Boolean).join('＋');return `<div class="section-title">${escapeHtml(title||'選択エリア')}・シュート種類別</div><div class="analysis-shot-table-head type"><span>種類</span><span>登録</span><span>FG試投</span><span>成功</span><span>成功率</span></div>${typeIds.filter(id=>totals[id].registered>0).map(id=>{const value=totals[id];return `<button type="button" class="analysis-shot-type-row type ${selectedType===id?'selected':''}" data-analysis-shot-type="${id}"><span>${shotTypeButtonLabel(id)}</span><b>${value.registered}</b><b>${value.attempts}</b><b>${value.made}</b><b>${value.attempts?pct(value.made,value.attempts):'-'}</b></button>`}).join('')||'<p class="sub">種類別明細はありません</p>'}`}
function shotAnalysisConditions(){const p=player(),game=state.statsMode==='game'?state.games.find(item=>item.id===state.targetId):null,modeLabels={game:'試合',tournament:'大会',all:'全期間',month:'月',day:'日',period:'期間指定',year:'年'},view=game?detailStatsView(game):'',quarter=view&&view!=='game'?`${Number(String(view).replace('q',''))}Q`:'試合全体';let target='全期間';if(game)target=`${game.date||'日付未登録'} vs ${game.opponent||'対戦相手未登録'}`;else if(state.statsMode==='period')target=`${state.periodStart||'開始日未指定'} ～ ${state.periodEnd||'終了日未指定'}`;else if(state.statsMode!=='all')target=state.targetId||'未指定';const min=state.opponentRankMin||'',max=state.opponentRankMax||'',rank=min&&max?(min===max?min:`${min} ～ ${max}`):(min?`${min}以上`:(max?`${max}以下`:'すべて'));return `<div class="shot-analysis-conditions"><div class="analysis-player-picker"><button type="button" class="analysis-player-condition" id="analysisPlayerCondition" aria-haspopup="listbox" aria-expanded="false"><small>選手</small>${escapeHtml(`No.${p?.number||'-'} ${p?.name||'未選択'}`)}</button><div class="analysis-player-menu" id="analysisPlayerMenu" role="listbox" hidden>${sortPlayersByCategoryAndNumber(state.players).map(item=>`<button type="button" role="option" class="analysis-player-option ${item.id===p?.id?'active':''}" data-analysis-player-id="${escapeHtml(item.id)}" aria-selected="${item.id===p?.id}">No.${escapeHtml(item.number||'-')} ${escapeHtml(item.name||'名称未登録')}</button>`).join('')}</div></div><span><small>カテゴリー</small>${escapeHtml(state.categoryId||'すべて')}</span><span><small>集計条件</small>${escapeHtml(modeLabels[state.statsMode]||state.statsMode||'全期間')}</span><span><small>対象</small>${escapeHtml(target)}</span>${game?`<span><small>Q</small>${escapeHtml(quarter)}</span>`:''}<span><small>対戦チームランク</small>${escapeHtml(rank)}</span></div>`}
function openShotAnalysis(){
  const selectedAreas=new Set(),selectedTypes=new Set(),selectedResults=new Set();
  let selectedRange='',selectedAngle='';
  let selectedKey='';
  const rangeOptions=[['two','2P'],['three','3P'],['mid','ミドル'],['paint','ショート']];
  const angleOptions=[['center','Center'],['right','Right'],['left','Left']];
  const resultOptions=[['made','Made'],['missed','Miss'],['fouled','被ファウル']];
  modal(`<div class="shot-modal-head"><h2>シュートポイント分析</h2><button type="button" class="btn ghost shot-close" aria-label="閉じる">×</button></div><section class="court-filter-section"><label>対象選手<select id="analysisPlayerSelect">${sortPlayersByCategoryAndNumber(state.players).map(item=>`<option value="${escapeHtml(item.id)}" ${item.id===player()?.id?'selected':''}>No.${escapeHtml(item.number||'-')} ${escapeHtml(item.name||'名称未登録')}</option>`).join('')}</select></label></section><section class="court-filter-section"><div class="court-filter-heading">エリア選択</div><p class="sub">コート上のエリアをタップして複数選択できます</p><div id="analysisShotCourt"></div><div class="team-analysis-shot-focus" id="analysisShotFocus" role="status" aria-live="polite"></div><div class="shot-marker-legend"><span><i class="made"></i>Made</span><span><i class="missed"></i>Miss</span><span><i class="fouled"></i>被ファウル</span></div></section><section class="court-filter-section"><div class="court-filter-heading">シュートリザルト</div><div class="shot-analysis-tag-result" id="analysisSelectionTotals"></div></section><section class="court-filter-section"><div class="court-filter-heading">レンジ選択</div><div class="court-filter-chips" id="analysisRangeFilters"></div></section><section class="court-filter-section"><div class="court-filter-heading">アングル選択</div><div class="court-filter-chips" id="analysisAngleFilters"></div></section><section class="court-filter-section"><div class="court-filter-heading">シュート種類</div><div class="court-filter-chips types" id="analysisTypeFilters"></div></section><section class="court-filter-section"><div class="court-filter-heading">シュート結果選択</div><div class="court-filter-chips result" id="analysisResultFilters"></div></section><div class="court-filter-all-actions court-clear-action"><button type="button" class="btn ghost" id="analysisClearAll">全解除（全ポイント表示）</button></div><section class="court-filter-section"><div class="court-filter-heading">選択したシュート一覧</div><p class="sub">一覧をタップするとコート上の位置を強調します</p><div class="team-analysis-shot-list-head"><span>選手</span><span>シュートエリア</span><span>シュート種類</span><span>結果</span></div><div class="team-analysis-shot-list" id="analysisShotList"></div></section>`);
  document.querySelector('#modalRoot .modal')?.classList.add('shot-modal','shot-analysis-modal','court-filter-redesign','court-filter-compact');
  const allShots=()=>collectTeamAnalysisShots(analysisShotItems(),targetGames());
  const chip=(value,label,selected,attribute)=>`<button type="button" class="court-filter-chip ${selected?'active':''}" ${attribute}="${value}" aria-pressed="${selected}">${label}</button>`;
  const toggle=(set,id)=>set.has(id)?set.delete(id):set.add(id);
  const bindFilters=()=>{
    document.querySelectorAll('[data-analysis-range]').forEach(button=>button.onclick=()=>{const id=button.dataset.analysisRange;selectedRange=selectedRange===id?'':id;renderAnalysis()});
    document.querySelectorAll('[data-analysis-angle]').forEach(button=>button.onclick=()=>{const id=button.dataset.analysisAngle;selectedAngle=selectedAngle===id?'':id;renderAnalysis()});
    document.querySelectorAll('[data-analysis-type]').forEach(button=>button.onclick=()=>{toggle(selectedTypes,button.dataset.analysisType);renderAnalysis()});
    document.querySelectorAll('[data-analysis-result]').forEach(button=>button.onclick=()=>{toggle(selectedResults,button.dataset.analysisResult);renderAnalysis()});
  };
  function renderAnalysis(){
    const all=allShots(),shots=filterCourtShots(all,{areaIds:[...selectedAreas],range:selectedRange,angle:selectedAngle,typeIds:[...selectedTypes],results:[...selectedResults]});
    const made=shots.filter(shot=>shot.result==='made').length,rate=shots.length?`${(made/shots.length*100).toFixed(1)}%`:'-';
    if(!shots.some(shot=>shot.teamAnalysisKey===selectedKey))selectedKey='';
    const selectedShot=shots.find(shot=>shot.teamAnalysisKey===selectedKey);
    $('#analysisShotCourt').innerHTML=shotCourtSvg(shots.filter(hasShotPoint),null,'',[...selectedAreas]).replace('<rect class="court-tap-surface"',`${shotHighlightSvg(selectedShot)}<rect class="court-tap-surface"`);
    $('#analysisShotFocus').textContent=selectedShot?(()=>{const info=shotDescription(selectedShot,state.players);return `${info.playerLabel} ／ ${info.area} ／ ${info.type} ／ ${info.result}${hasShotPoint(selectedShot)?'：黄色のリングで表示中':'：シュート位置未登録'}`;})():'';
    $('#analysisShotList').innerHTML=courtShotListHtml(shots,state.players,selectedKey,'data-analysis-shot');
    document.querySelectorAll('[data-analysis-shot]').forEach(button=>button.onclick=()=>{selectedKey=button.dataset.analysisShot;renderAnalysis();$('#analysisShotCourt').scrollIntoView?.({behavior:'smooth',block:'start'});});
    $('#analysisSelectionTotals').innerHTML=`<div><span>全体シュート数</span><b>${all.length}</b></div><div><span>対象シュート数</span><b>${shots.length}</b></div><div><span>成功数</span><b>${made}</b></div><div class="rate"><span>成功率</span><b>${rate}</b></div>`;
    $('#analysisRangeFilters').innerHTML=rangeOptions.map(([id,label])=>chip(id,label,selectedRange===id,'data-analysis-range')).join('');
    $('#analysisAngleFilters').innerHTML=angleOptions.map(([id,label])=>chip(id,label,selectedAngle===id,'data-analysis-angle')).join('');
    $('#analysisTypeFilters').innerHTML=SHOT_TYPE_ORDER.map(id=>chip(id,shotTypeButtonLabel(id),selectedTypes.has(id),'data-analysis-type')).join('');
    $('#analysisResultFilters').innerHTML=resultOptions.map(([id,label])=>chip(id,label,selectedResults.has(id),'data-analysis-result')).join('');
    bindFilters();
    const svg=$('#analysisShotCourt .shot-court');if(svg)svg.onclick=event=>{const point=courtPoint(event,svg),areaId=detectShotArea(point.x,point.y);if(!areaId)return;toggle(selectedAreas,areaId);renderAnalysis()};
  }
  $('#analysisPlayerSelect').onchange=event=>{state.lastPlayerId=event.target.value;setLastPlayerId(state.lastPlayerId);selectedKey='';renderAnalysis()};
  $('#analysisClearAll').onclick=()=>{selectedAreas.clear();selectedTypes.clear();selectedResults.clear();selectedRange='';selectedAngle='';selectedKey='';renderAnalysis()};
  renderAnalysis();$('.shot-close').onclick=closeModal;
}
window.openShotAnalysis=openShotAnalysis;
function openShotRegistration(gameId,playerId,quarter=null,editingShot=null){const game=state.games.find(item=>item.id===gameId);if(!game||!playerId){toast('試合と選手を選択してください');return}const stat=state.stats.find(item=>item.gameId===gameId&&item.playerId===playerId)||{},source=shotSourceFor(stat,game,quarter),shots=Array.isArray(source.shots)?source.shots:[],normalizedEditing=editingShot?normalizeShot(editingShot):null;let areaId=normalizedEditing?.shotArea||'',typeId=normalizedEditing?.shotType||'',shotX=normalizedEditing?.shotX??null,shotY=normalizedEditing?.shotY??null,wasFouled=normalizedEditing?.wasFouled===true,highlightedShotId=normalizedEditing?.id||'';const selectedShotId=normalizedEditing?.id||'',quarterMode=getGameStatsRegistrationType(game)==='quarter',visibleShots=editingShot?[]:shots.filter(shot=>shot.id!==selectedShotId),currentPoint=()=>shotX!=null?{id:selectedShotId,shotX,shotY,result:normalizedEditing?.result||'current',wasFouled}:null;modal(`<div class="shot-modal-head"><div><h2>${editingShot?'シュート明細を編集':'シュート位置を選択'}</h2><p class="sub">シュートを打った位置をタップしてください（Made：青／Miss：赤）</p></div><button type="button" class="btn ghost shot-close" aria-label="閉じる">×</button></div><div id="shotCourtRoot">${shotCourtSvg(visibleShots,currentPoint(),highlightedShotId)}</div><div class="shot-marker-legend"><span><i class="made"></i>Made</span><span><i class="missed"></i>Miss</span><span><i class="fouled"></i>ファウルあり</span>${editingShot?'<span><i class="selected"></i>選択中</span>':''}</div><div class="shot-panel"><div class="shot-summary"><span>自動判定エリア：<b id="shotAreaSummary">未選択</b></span><span>得点種別：<b id="shotValueSummary">-</b></span><span>シュート種類：<b id="shotTypeSummary">未選択</b></span></div><div id="shotTypeOptions"></div><label class="shot-foul-check"><input type="checkbox" id="shotWasFouled" ${wasFouled?'checked':''}> シュートファウルを受けた</label><div class="shot-result-grid"><button type="button" class="btn shot-result made ${normalizedEditing?.result==='made'?'selected':''}" data-shot-result="made" disabled>Made</button><button type="button" class="btn shot-result missed ${normalizedEditing?.result==='missed'?'selected':''}" data-shot-result="missed" disabled>Miss</button></div></div>${quickSession(game,quarter||1).returnToFullHistoryAfterEdit?'':shotListHtml(shots,quarterMode,highlightedShotId)}`);document.querySelector('#modalRoot .modal')?.classList.add('shot-modal');
 const shotTypeRoot=$('#shotTypeOptions');shotTypeRoot.innerHTML=`<div class="shot-type-grid">${SHOT_TYPE_ORDER.map(id=>`<button type="button" class="btn ghost shot-type" data-shot-type="${id}">${shotTypeButtonLabel(id)}</button>`).join('')}</div><p class="sub" id="shotTypeHint">先にエリアを選択してください</p>`;
 const refresh=()=>{document.querySelectorAll('[data-shot-area]').forEach(el=>el.classList.toggle('selected',el.dataset.shotArea===areaId));$('#shotAreaSummary').textContent=SHOT_AREAS[areaId]?.label||'未選択';$('#shotValueSummary').textContent=SHOT_AREAS[areaId]?`${SHOT_AREAS[areaId].value}P`:'-';const allowed=allowedShotTypes(areaId);if(!allowed.includes(typeId))typeId=allowed.length===1?allowed[0]:'';document.querySelectorAll('[data-shot-type]').forEach(button=>{const enabled=allowed.includes(button.dataset.shotType);button.hidden=!enabled;button.disabled=!enabled;button.classList.toggle('selected',enabled&&button.dataset.shotType===typeId)});const hint=$('#shotTypeHint');if(hint)hint.hidden=allowed.length>0;$('#shotTypeSummary').textContent=SHOT_TYPES[typeId]||'未選択';document.querySelectorAll('[data-shot-result]').forEach(button=>button.disabled=!(shotX!=null&&shotY!=null&&areaId&&typeId))};
 const selectShotType=button=>{if(!button||button.disabled||button.hidden)return;typeId=button.dataset.shotType;refresh()};
 shotTypeRoot.onpointerdown=event=>{if(event.pointerType!=='mouse'||event.button!==0)return;const button=event.target.closest?.('[data-shot-type]');if(!button||button.disabled||button.hidden)return;event.preventDefault();selectShotType(button)};
 shotTypeRoot.onclick=event=>{const button=event.target.closest?.('[data-shot-type]');if(!button||button.disabled||button.hidden)return;event.preventDefault();selectShotType(button)};
 const updateCourtMarkers=()=>{const currentSvg=$('#shotCourtRoot .shot-court');if(!currentSvg)return;const holder=document.createElement('div');holder.innerHTML=shotCourtSvg(visibleShots,currentPoint(),highlightedShotId);const nextMarkers=holder.querySelector('.shot-markers'),currentMarkers=currentSvg.querySelector('.shot-markers');if(nextMarkers&&currentMarkers)currentMarkers.replaceWith(nextMarkers)};
 const redrawCourt=()=>{$('#shotCourtRoot').innerHTML=shotCourtSvg(visibleShots,currentPoint(),highlightedShotId);bindCourt()};const markShot=id=>{highlightedShotId=id;redrawCourt();document.querySelectorAll('[data-select-shot]').forEach(row=>{const selected=row.dataset.selectShot===id;row.classList.toggle('selected',selected);row.setAttribute('aria-selected',String(selected))})};const bindCourt=()=>{const svg=$('#shotCourtRoot .shot-court');svg.onclick=event=>{const point=courtPoint(event,svg);shotX=point.x;shotY=point.y;highlightedShotId=selectedShotId;const nextArea=detectShotArea(shotX,shotY)||'';if(nextArea!==areaId)typeId='';areaId=nextArea;updateCourtMarkers();refresh()}};document.querySelectorAll('[data-shot-area]').forEach(el=>el.onclick=()=>{areaId=el.dataset.shotArea;shotX=null;shotY=null;refresh()});$('#shotWasFouled').onchange=event=>{wasFouled=event.target.checked;updateCourtMarkers()};bindCourt();refresh();bindShotListActions(gameId,playerId,quarter,source,markShot);
 $('.shot-close').onclick=()=>finishHistoryEdit(game,quarter||1)||statsForm(gameId,quarter);
 document.querySelectorAll('[data-shot-result]').forEach(button=>button.onclick=async()=>{try{if(button.disabled)return;const destinationQuarter=quarterMode?num(quarter)||null:(normalizedEditing?.quarter||null);if(quarterMode&&!destinationQuarter)throw new Error('Q別スタッツ画面から登録してください');const nextResult=button.dataset.shotResult;if(editingShot&&nextResult==='missed'&&wasFouled&&countsAsFieldGoalAttempt(editingShot)&&!confirm('ファウルありの失敗シュートはFG試投数から除外されます。現在の登録済み試投数が変更されますが保存しますか？'))return;const shot=createShot({id:editingShot?.id,gameId,playerId,quarter:destinationQuarter,shotArea:areaId,shotX,shotY,shotType:typeId,result:nextResult,wasFouled,remainingSeconds:editingShot?.remainingSeconds??'',createdAt:editingShot?.createdAt||Date.now()}),sourceNext=editingShot?shots.filter(item=>item.id!==editingShot.id):shots,collections={[quarterMode?quarter:'game']:[...sourceNext,shot]};await saveAssistPlay(game,{kind:'saveShot',shot,edit:Boolean(editingShot)},quarter||1);if(!finishHistoryEdit(game,quarter||1))statsForm(gameId,quarter);if(!editingShot)showShotUndo(`${shot.shotAreaLabel}・${shot.shotTypeLabel}・${shot.result==='made'?'Made':'Miss'}${shot.wasFouled?'・ファウルあり':''}を登録しました`,()=>saveAssistPlay(game,{kind:'delete',eventId:'shot:'+gameId+'_'+playerId+':'+(quarterMode?quarter:0)+':'+shot.id},quarter||1));else toast('シュート明細を更新しました')}catch(error){console.error(error);toast(error.message||'保存に失敗しました')}})}
function bindShotListActions(gameId,playerId,quarter,source,onMark){const shots=source.shots||[],edit=id=>openShotRegistration(gameId,playerId,quarter,shots.find(shot=>shot.id===id));document.querySelectorAll('[data-select-shot]').forEach(row=>row.onclick=()=>onMark?.(row.dataset.selectShot));document.querySelectorAll('[data-edit-shot]').forEach(button=>button.onclick=event=>{event.stopPropagation();edit(button.dataset.editShot)});document.querySelectorAll('[data-delete-shot]').forEach(button=>button.onclick=async event=>{event.stopPropagation();const shot=shots.find(item=>item.id===button.dataset.deleteShot);if(!shot||!confirm(`${shot.shotAreaLabel}のシュート明細を削除しますか？`))return;try{await saveAssistPlay(state.games.find(g=>g.id===gameId),{kind:'delete',eventId:`shot:${state.stats.find(s=>s.gameId===gameId&&s.playerId===playerId)?.id||`${gameId}_${playerId}`}:${quarter||0}:${shot.id}`},quarter||1);toast('シュート明細を削除しました');openShotRegistration(gameId,playerId,quarter)}catch(error){console.error(error);toast('削除に失敗しました')}})}
function bindShotManagement(gameId,playerId,quarter){const legacyButton=$('#openLegacyShotBreakdown');if(legacyButton)legacyButton.onclick=()=>openLegacyShotBreakdown(gameId,playerId,quarter);const launch=$('#openShotRegistration');if(launch)launch.onclick=()=>openShotRegistration(gameId,playerId,quarter)}

function participationPlayers(game={}){return sortPlayersByCategoryAndNumber([...state.players,...(game.temporaryPlayers||[])])}
function participationPlayer(game,id){return participationPlayers(game).find(player=>player.id===id)||{id,name:'不明な選手',number:''}}
function participationPlayerLabel(game,id){const player=participationPlayer(game,id);return `${player.number?`#${player.number} `:''}${player.name||(player.type==='unregistered'?'未登録選手':'名称未登録')}`}
function sortParticipationPlayerIds(game,ids=[]){return sortPlayersByCategoryAndNumber((ids||[]).map(id=>participationPlayer(game,id))).map(player=>player.id)}
async function saveParticipationGame(game,data,quarter=1){
  game=state.games.find(item=>item.id===game.id)||game;
  const before=structuredClone(game),after={...game,...data};
  const overlay=createHistoryOverlay(before,[],after,[]);
  const changed=Object.keys(overlay.documents[0].patch?.fields?.quarterParticipation?.fields||{});
  const targetQuarter=changed.length===1?Number(changed[0].slice(1)):quarter;
  const allGame=state.allGames.find(item=>item.id===game.id);
  Object.assign(game,after);
  if(allGame&&allGame!==game)Object.assign(allGame,after);
  try{
    const outcome=await submitOfflineCapable('gamePatch',{gameId:game.id,data,quarter:targetQuarter},null,{quarter:targetQuarter,overlay});
    const projected=state.games.find(item=>item.id===game.id)||state.allGames.find(item=>item.id===game.id);
    if(projected&&projected!==game)Object.assign(game,projected);
    return outcome;
  }catch(error){
    Object.assign(game,before);
    if(allGame&&allGame!==game)Object.assign(allGame,before);
    throw error;
  }
}
window.openParticipationForm=(gameId,quarter=1)=>participationForm(gameId,quarter);
function participationForm(gameId,initialQuarter=1,selectedOutId='',options={}){
  if(!requireLogin())return;
  let game=state.games.find(item=>item.id===gameId)||state.allGames.find(item=>item.id===gameId);if(!game)return;
  const currentParticipationGame=()=>state.games.find(item=>item.id===gameId)||state.allGames.find(item=>item.id===gameId)||game;
  let quarter=Math.min(Math.max(1,num(initialQuarter)),Math.max(1,num(game.quarters||4)));
  const duration=quarterDurationSeconds(game);
  const renderForm=()=>{
    game=currentParticipationGame();
    const q=quarterParticipation(game,quarter),starters=[...(q.starters||[])],events=sortSubstitutions(q.substitutions||[]),duplicateIds=duplicateSubstitutionIds(events),result=starters.length===5?validateQuarterParticipation({...q,durationSeconds:duration}):null,players=participationPlayers(game),totals=gamePlayingTime(game);
    const tabs=Array.from({length:Math.max(1,num(game.quarters||4))},(_,index)=>`<button type="button" class="btn small ${quarter===index+1?'':'ghost'}" data-participation-quarter="${index+1}">${index+1}Q</button>`).join('');
    const starterOptions=players.map(player=>`<label class="participation-player-option"><input type="checkbox" data-starter-id="${player.id}" ${starters.includes(player.id)?'checked':''}>${escapeHtml(participationPlayerLabel(game,player.id))}</label>`).join('');
    const history=events.length?events.map(event=>`<div class="participation-history-row ${(result&&!result.valid&&result.eventId===event.id)||duplicateIds.includes(event.id)?'invalid':''}"><span>${formatClock(event.remainingSeconds)}</span><b>${escapeHtml(participationPlayerLabel(game,event.playerOutId))} → ${escapeHtml(participationPlayerLabel(game,event.playerInId))}</b><button type="button" class="btn small ghost" data-edit-sub="${event.id}">編集</button><button type="button" class="btn small danger" data-delete-sub="${event.id}">削除</button></div>`).join(''):'<p class="sub">交代履歴はありません</p>';
    const timeRows=Object.entries(totals).filter(([,seconds])=>seconds>0).map(([id,seconds])=>`<span>${escapeHtml(participationPlayerLabel(game,id))} <b>${formatClock(seconds)}</b></span>`).join('');
    modal(`<div class="participation-head"><div><h2>出場・交代情報</h2><p class="sub">vs ${escapeHtml(game.opponent||'')}｜1Q ${formatClock(duration)}</p></div><button type="button" class="btn ghost" id="closeModal">閉じる</button></div><div class="participation-tabs">${tabs}</div>${quarterSyncHtml(game,quarter)}<div class="card participation-card"><div class="section-title">${quarter}Q 開始メンバー（5人）</div><div class="participation-player-grid">${starterOptions}</div><div class="row"><button type="button" class="btn ghost" id="addTemporaryPlayer">＋ 未登録選手を追加</button>${quarter>1?'<button type="button" class="btn ghost" id="copyPreviousLineup">前Q終了メンバーをコピー</button>':''}<button type="button" class="btn" id="saveStarters">開始5人を保存</button></div></div><div class="card participation-card"><div class="section-title">交代履歴（残り時間順）</div>${duplicateIds.length?`<p class="participation-error">同一の交代が重複登録されています（${duplicateIds.length}件）。「重複を整理」で余分な履歴だけ削除できます。</p>`:result&&!result.valid?`<p class="participation-error">${escapeHtml(result.error)}</p>`:''}<div class="participation-history">${history}</div><div class="row"><button type="button" class="btn" id="addSubstitution" ${starters.length===5?'':'disabled'}>交代を追加</button>${duplicateIds.length?'<button type="button" class="btn danger" id="repairDuplicateSubstitutions">重複を整理</button>':''}</div></div>${timeRows?`<div class="card participation-card"><div class="section-title">試合出場時間</div><div class="participation-time-grid">${timeRows}</div></div>`:''}`);
    document.querySelector('#modalRoot>.modal')?.classList.add('participation-modal');
    bindQuarterSync(game);
    document.querySelectorAll('[data-participation-quarter]').forEach(button=>button.onclick=()=>{quarter=num(button.dataset.participationQuarter);selectedOutId='';renderForm()});
    $('#closeModal').onclick=()=>{const first=quarterParticipation(game,1),ready=first.starters?.length===5&&validateQuarterParticipation({...first,durationSeconds:duration}).valid;if(options.newGameEntry&&ready)quickReturnToTop(game,1);else closeModal()};
    $('#addTemporaryPlayer').onclick=()=>temporaryPlayerForm(game,quarter,renderForm);
    const copy=$('#copyPreviousLineup');if(copy)copy.onclick=()=>{const previous=quarterParticipation(game,quarter-1),validation=validateQuarterParticipation({...previous,durationSeconds:duration});if(!validation.valid){toast('前Qの出場情報が未完了です');return}document.querySelectorAll('[data-starter-id]').forEach(input=>input.checked=validation.endPlayers.includes(input.dataset.starterId))};
    const saveStartersButton=$('#saveStarters');saveStartersButton.onclick=async()=>{if(saveStartersButton.disabled)return;const next=[...document.querySelectorAll('[data-starter-id]:checked')].map(input=>input.dataset.starterId);if(next.length!==5){toast('Q開始メンバーを5人設定してください');return}const nextQ={...q,starters:next,substitutions:events},validation=validateQuarterParticipation({...nextQ,durationSeconds:duration}),quarterParticipationData={...(game.quarterParticipation||{}),[`q${quarter}`]:nextQ},previousLabel=saveStartersButton.textContent;saveStartersButton.disabled=true;saveStartersButton.textContent='保存中…';try{await saveParticipationGame(game,{quarterParticipation:quarterParticipationData},quarter);toast(validation.valid?'開始メンバーを保存しました':'開始メンバーを保存しました。交代履歴の不整合を修正してください');if((options.newGameEntry||options.statsEntry)&&validation.valid){statsEntryForm(gameId,quarter,options.preferredMode||'');return}renderForm()}catch(error){console.error(error);toast(error.message||'開始メンバーの保存に失敗しました')}finally{saveStartersButton.disabled=false;saveStartersButton.textContent=previousLabel}};
    $('#addSubstitution').onclick=()=>substitutionForm(game,quarter,null,renderForm,selectedOutId);
    document.querySelectorAll('[data-edit-sub]').forEach(button=>button.onclick=()=>substitutionForm(game,quarter,events.find(event=>event.id===button.dataset.editSub),renderForm));
    const repairDuplicates=$('#repairDuplicateSubstitutions');if(repairDuplicates)repairDuplicates.onclick=async()=>{if(!confirm('同一時刻・同一OUT/INの重複交代を整理しますか？'))return;repairDuplicates.disabled=true;try{const liveGame=state.games.find(item=>item.id===game.id)||game,liveQ=quarterParticipation(liveGame,quarter),nextEvents=dedupeSubstitutions(liveQ.substitutions||[]);if(nextEvents.length===(liveQ.substitutions||[]).length){toast('重複交代はありません');renderForm();return}const nextQ={...liveQ,substitutions:nextEvents},quarterParticipationData={...(liveGame.quarterParticipation||{}),[`q${quarter}`]:nextQ};await saveParticipationGame(liveGame,{quarterParticipation:quarterParticipationData},quarter);toast('重複した交代を整理しました');renderForm()}catch(error){console.error(error);toast(error.message||'重複交代の整理に失敗しました');repairDuplicates.disabled=false}};
    document.querySelectorAll('[data-delete-sub]').forEach(button=>button.onclick=async()=>{if(!confirm('この交代を削除しますか？'))return;button.disabled=true;try{const liveGame=state.games.find(item=>item.id===game.id)||game,liveQ=quarterParticipation(liveGame,quarter),targetId=button.dataset.deleteSub,nextEvents=(liveQ.substitutions||[]).filter(event=>event.id!==targetId);if(nextEvents.length===(liveQ.substitutions||[]).length){toast('この交代はすでに削除されています');renderForm();return}const nextQ={...liveQ,substitutions:nextEvents},quarterParticipationData={...(liveGame.quarterParticipation||{}),[`q${quarter}`]:nextQ};await saveParticipationGame(liveGame,{quarterParticipation:quarterParticipationData},quarter);toast('交代を削除しました');renderForm()}catch(error){console.error(error);toast(error.message||'交代の削除に失敗しました');button.disabled=false}});
    if(selectedOutId&&starters.length===5){const out=selectedOutId;selectedOutId='';substitutionForm(game,quarter,null,renderForm,out)}
  };renderForm();
}
function temporaryPlayerForm(game,quarter,onDone){modal(`<h2>未登録選手を追加</h2><div class="form-grid"><label>背番号（任意）<input id="temporaryNumber"></label><label>仮表示名（任意）<input id="temporaryName"></label></div><div class="row"><button type="button" class="btn" id="saveTemporaryPlayer">追加</button><button type="button" class="btn ghost" id="cancelTemporaryPlayer">戻る</button></div>`);$('#cancelTemporaryPlayer').onclick=onDone;$('#saveTemporaryPlayer').onclick=async()=>{const player=createTemporaryPlayer({gameId:game.id,number:$('#temporaryNumber').value,name:$('#temporaryName').value}),temporaryPlayers=[...(game.temporaryPlayers||[]),player];await saveParticipationGame(game,{temporaryPlayers},quarter);toast('未登録選手を追加しました');onDone()}}
function substitutionForm(game,quarter,event,onDone,fixedOutId=''){
  const q=quarterParticipation(game,quarter),duration=quarterDurationSeconds(game),players=participationPlayers(game),eventsWithoutEdited=(q.substitutions||[]).filter(item=>item.id!==event?.id),defaultRemaining=num(event?.remainingSeconds??(sortSubstitutions(eventsWithoutEdited).at(-1)?.remainingSeconds??duration)),gameWithoutEdited={...game,quarterParticipation:{...(game.quarterParticipation||{}),[`q${quarter}`]:{...q,substitutions:eventsWithoutEdited}}},currentAtTime=sortParticipationPlayerIds(game,currentPlayersAt(gameWithoutEdited,quarter,defaultRemaining)),outId=fixedOutId||event?.playerOutId||currentAtTime[0]||'',compactTime=formatCompactRemainingTime(defaultRemaining);
  const options=list=>list.map(id=>`<option value="${id}">${escapeHtml(participationPlayerLabel(game,id))}</option>`).join('');
  modal(`<h2>${quarter}Q 交代${event?'修正':'登録'}</h2><div class="form-grid participation-sub-form"><label>OUT選手<select id="subOut" ${fixedOutId?'disabled':''}></select></label><label>残り時間<input type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="off" enterkeyhint="done" id="subTime" value="${compactTime}" aria-describedby="subTimeHint"><small id="subTimeHint" class="sub">例：6分15秒は 615</small></label><label>IN選手<select id="subIn"></select></label></div><button type="button" class="btn ghost" id="addTempFromSub">＋ 未登録選手を追加</button><div class="row"><button type="button" class="btn" id="saveSubstitution">交代登録</button><button type="button" class="btn ghost" id="cancelSubstitution">戻る</button></div>`);
  document.querySelector('#modalRoot>.modal')?.classList.add('participation-substitution-modal');
  const parsedTime=()=>parseCompactRemainingTime($('#subTime').value,duration);
  const updateCandidates=()=>{const parsed=parsedTime();if(!parsed.valid)return;const onCourt=sortParticipationPlayerIds(game,currentPlayersAt(gameWithoutEdited,quarter,parsed.remainingSeconds)),previousOut=$('#subOut').value||outId,previousIn=$('#subIn').value||event?.playerInId||'',outCandidates=fixedOutId?[fixedOutId]:onCourt,inCandidates=players.map(player=>player.id).filter(id=>!onCourt.includes(id));$('#subOut').innerHTML=options(outCandidates);$('#subOut').value=outCandidates.includes(previousOut)?previousOut:(outCandidates[0]||'');$('#subIn').innerHTML=options(inCandidates);$('#subIn').value=inCandidates.includes(previousIn)?previousIn:(inCandidates[0]||'')};
  updateCandidates();const timeInput=$('#subTime'),placeTimeCaretAtEnd=()=>requestAnimationFrame(()=>{const end=timeInput.value.length;timeInput.setSelectionRange(end,end)});timeInput.onfocus=placeTimeCaretAtEnd;timeInput.oninput=event=>{event.target.value=event.target.value.replace(/\D/g,'').slice(0,4);updateCandidates()};$('#cancelSubstitution').onclick=onDone;$('#addTempFromSub').onclick=()=>temporaryPlayerForm(game,quarter,()=>substitutionForm(game,quarter,event,onDone,fixedOutId));$('#saveSubstitution').onclick=async()=>{const saveButton=$('#saveSubstitution');if(saveButton?.dataset.saving==='1')return;const parsed=parsedTime();if(!parsed.valid){toast(parsed.error);return}const nextEvent={id:event?.id||uid(),remainingSeconds:parsed.remainingSeconds,playerOutId:$('#subOut').value,playerInId:$('#subIn').value,sequence:event?.sequence??nextHistorySequence(game)};if(!nextEvent.playerInId){toast('IN選手を選択してください');return}if(nextEvent.playerOutId===nextEvent.playerInId){toast('OUT選手とIN選手は別にしてください');return}if(eventsWithoutEdited.some(existing=>sameSubstitution(existing,nextEvent))){toast('同じ交代はすでに登録されています');return}const substitutions=dedupeSubstitutions([...eventsWithoutEdited,nextEvent]),validation=validateQuarterParticipation({starters:q.starters,substitutions,durationSeconds:duration});if(!validation.valid){toast(validation.error);return}const nextQ={...q,substitutions},quarterParticipationData={...(game.quarterParticipation||{}),[`q${quarter}`]:nextQ};if(saveButton){saveButton.dataset.saving='1';saveButton.disabled=true}try{await saveParticipationGame(game,{quarterParticipation:quarterParticipationData},quarter);toast('交代を登録しました');onDone(nextEvent)}catch(error){console.error(error);toast(error.message||'交代の登録に失敗しました');if(saveButton){delete saveButton.dataset.saving;saveButton.disabled=false}}}
}

function finishQuarterStats(gameId,quarter){
  const game=state.games.find(item=>item.id===gameId);
  if(!game){closeModal();return}
  const session=quickSession(game,quarter);if(session.returnToHistory){quickSetSession(game,quarter,{returnToHistory:false,insertAfterId:null,highlightEventId:null,remainingSeconds:session.resumeRemainingSeconds??session.remainingSeconds,resumeRemainingSeconds:null});gameHistoryForm(game.id);return}if(finishHistoryEdit(game,quarter))return;
  gameForm(game,{returnToQuarter:quarter});
  const heading=$('#modalRoot h2');if(heading)heading.textContent='ゲームスコア入力';
  const row=$(`#qTeam${quarter}`)?.closest('.quarter-score-row');
  // Scroll the form card, never the locked document/visual viewport on iOS.
  const card=row?.closest('#modalRoot > .modal > .card');
  requestAnimationFrame(()=>{
    if(!row?.isConnected||!card?.isConnected)return;
    const rowRect=row.getBoundingClientRect(),cardRect=card.getBoundingClientRect();
    card.scrollTop+=rowRect.top-cardRect.top-(card.clientHeight-rowRect.height)/2;
  });
}

const quickInputSessions=new Map();
function statsEntryForm(gameId,quarter=null,preferredMode=''){
  const mobile=matchMedia('(max-width: 800px), (orientation: landscape) and (pointer: coarse) and (max-height: 650px) and (max-width: 1100px)').matches,mode=preferredMode||(mobile?'quick':'normal');
  if(mode==='quick')quickStatsForm(gameId,quarter);else{window.__r32NormalStatsEntry=true;statsForm(gameId,quarter);delete window.__r32NormalStatsEntry}
}
function quickSession(game,quarter){const key=`${game.id}:${quarter}`,saved=quickInputSessions.get(key)||{},hasTime=Object.prototype.hasOwnProperty.call(saved,'remainingSeconds');return {remainingSeconds:hasTime?saved.remainingSeconds:'',undo:saved.undo||null,returnToHistory:Boolean(saved.returnToHistory),insertAfterId:saved.insertAfterId??null,highlightEventId:saved.highlightEventId??null,returnToQuickAfterEdit:Boolean(saved.returnToQuickAfterEdit),returnToFullHistoryAfterEdit:Boolean(saved.returnToFullHistoryAfterEdit),resumeRemainingSeconds:saved.resumeRemainingSeconds??null,historyEditItem:saved.historyEditItem||null,replacementHistoryItem:saved.replacementHistoryItem||null}}
function quickSource(game,stat,quarter){return getGameStatsRegistrationType(game)==='quarter'?(stat.quarters?.[quarterKey(quarter)]||{}):stat}
function quickPlayers(game,quarter,remainingSeconds){const q=quarterParticipation(game,quarter),hasLineup=(q.starters||[]).length===5,result=hasLineup&&remainingSeconds===''?validateQuarterParticipation({...q,durationSeconds:quarterDurationSeconds(game)}):null,ids=hasLineup?(remainingSeconds===''?(result?.currentPlayers||[]):currentPlayersAt(game,quarter,remainingSeconds)):[];return ids.length===5?sortPlayersByCategoryAndNumber(ids.map(id=>participationPlayer(game,id))):participationPlayers(game)}
function quickClockValue(value){return value==null||value===''?'':String(Math.floor(value/60)*100+(value%60)).padStart(3,'0')}
function quickParseClock(value,duration){const input=String(value||'').replace(/\D/g,'');return input?parseCompactRemainingTime(input,duration):{valid:true,remainingSeconds:''}}
function quickSetSession(game,quarter,patch){const key=`${game.id}:${quarter}`,next={...quickSession(game,quarter),...patch};quickInputSessions.set(key,next);return next}
function quickModalClass(name='',keyboard=true){const root=document.querySelector('#modalRoot>.modal');root?.classList.add('quick-entry-modal');if(root)root.dataset.quickKeyboard=String(keyboard);if(name)root?.classList.add(name)}
function resetQuickEntryScrollTop(){const reset=()=>{const card=document.querySelector('#modalRoot>.modal>.card');if(card)card.scrollTop=0};reset();requestAnimationFrame(()=>{reset();requestAnimationFrame(reset)})}
function quickReturnToTop(game,quarter,patch={}){if(patch&&Object.keys(patch).length)quickSetSession(game,quarter,patch);quickStatsForm(game.id,quarter);resetQuickEntryScrollTop()}
function historyQuickAction(item={}){if(item.sourceKind==='shot')return 'shot';if(item.sourceKind==='substitution')return 'out';if(item.type==='freeThrow')return 'ft';const key=item.type==='foul'?'pf':item.type==='foulReceived'?'fouled':item.statKey;if(['or','dr'].includes(key))return 'reb';if(['passCut','dribbleCut','stealOther'].includes(key))return 'stl';if(['passMiss','dribbleMiss','catchMiss','violation','otherTo'].includes(key))return 'to';if(['twoPa','twoPm','threePa','threePm'].includes(key))return 'shot';return key||''}
function prepareHistoryReplacement(game,quarter,item){const actions=groupGameHistory(buildGameHistory(game,state.stats,participationPlayers(game))),index=actions.findIndex(action=>action.eventIds?.includes(item.eventId)||action.eventId===item.eventId),afterId=index>0?(actions[index-1].eventIds?.at(-1)||actions[index-1].eventId):null;quickSetSession(game,quarter,{replacementHistoryItem:item,insertAfterId:afterId})}
async function removeHistoryItemForReplacement(game,item){if(item.sourceKind==='substitution'){const q=quarterParticipation(game,item.quarter);await saveParticipationGame(game,{quarterParticipation:{...(game.quarterParticipation||{}),[quarterKey(item.quarter)]:{...q,substitutions:(q.substitutions||[]).filter(event=>event.id!==item.sourceId)}}},item.quarter||1);return}await saveAssistPlay(game,{kind:'delete',eventId:item.eventId},item.quarter||1)}
async function saveQuickStats(game,quarter,player,changes,remainingSeconds,label){
  game=state.games.find(item=>item.id===game.id)||game;const beforeGame=structuredClone(game);
  const id=`${game.id}_${player.id}`,existingStat=state.stats.find(item=>item.id===id),stat=existingStat||{id,gameId:game.id,playerId:player.id},beforeStats=structuredClone(state.stats),source=quickSource(game,stat,quarter),next={...source};
  for(const [key,delta] of Object.entries(changes))next[key]=num(source[key])+delta;
  const pending=Object.entries(changes).flatMap(([statKey,delta])=>Array.from({length:Math.max(0,delta)},()=>{const operation=prepareHistoryOperation(game);return {id:operation.operationId,statKey,delta:1,sequence:operation.sequence,createdAt:operation.createdAt,...(remainingSeconds===''?{}:{remainingSeconds})}})),reconciled=reconcileStatEvents({game,player,quarter:getGameStatsRegistrationType(game)==='quarter'?quarter:null,previous:source,next,pending});
  const previousEvents=game.playEvents||[];game.playEvents=reconciled.playEvents;if(getGameStatsRegistrationType(game)==='quarter')stat.quarters={...(stat.quarters||{}),[quarterKey(quarter)]:{...next,registered:true,quarter}};else Object.assign(stat,next);if(!state.stats.some(item=>item.id===id))state.stats.push(stat);const optimisticStats=structuredClone(state.stats);if(quickSession(game,quarter).returnToHistory)gameHistoryForm(game.id);else quickStatsForm(game.id,quarter);
  const payload={gameId:game.id,player,quarter,changes,pending,seasonId:effectiveSeasonId(game,state.selectedSeasonId)};let committed,queued=false;try{const outcome=await submitOfflineCapable('quickStat',payload,()=>commitQuickStatMutation(payload),{id:`quick:${pending.map(item=>item.id).join(':')}`,overlay:createHistoryOverlay(beforeGame,beforeStats,game,state.stats)});queued=outcome.queued;committed=queued?{game:{...game},stat:{...stat},addedIds:reconciled.added.map(item=>item.id)}:outcome.result}catch(error){game.playEvents=rollbackOptimisticEvents(game.playEvents,previousEvents,reconciled.playEvents,pending.map(item=>item.id));state.stats.splice(0,state.stats.length,...rollbackOptimisticStats(state.stats,beforeStats,optimisticStats));throw error}projectLocalHistory();
  await applyPendingHistoryInsertion(game,committed.addedIds);
  const addedIds=committed.addedIds,undo=async()=>{if(addedIds.length===1&&(game.playEvents||[]).some(e=>e.id===addedIds[0]&&e.shotEventId)){await saveAssistPlay(game,{kind:'delete',eventId:addedIds[0]},quarter);return}const current=quickSource(game,stat,quarter),rolled={...current};for(const [key,delta] of Object.entries(changes))rolled[key]=Math.max(0,num(current[key])-delta);const playEvents=(game.playEvents||[]).filter(item=>!addedIds.includes(item.id)),patch=getGameStatsRegistrationType(game)==='quarter'?{quarters:{[quarterKey(quarter)]:rolled}}:rolled;await Promise.all([setDoc(doc(db,'stats',id),{gameId:game.id,playerId:player.id,...patch,updatedAt:serverTimestamp()},{merge:true}),setDoc(doc(db,'games',game.id),{playEvents,updatedAt:serverTimestamp()},{merge:true})]);if(getGameStatsRegistrationType(game)==='quarter')stat.quarters[quarterKey(quarter)]=rolled;else Object.assign(stat,rolled);game.playEvents=playEvents};
  quickSetSession(game,quarter,{remainingSeconds,undo:queued?null:{run:undo,label:`#${player.number||'-'} ${label}`}});return {queued};
}
async function quickAfterSave(game,quarter,{force=false}={}){const session=quickSession(game,quarter),replacement=session.replacementHistoryItem;if(replacement){const resume=session.resumeRemainingSeconds??session.remainingSeconds;quickSetSession(game,quarter,{replacementHistoryItem:null,insertAfterId:null});try{await removeHistoryItemForReplacement(game,replacement);toast('履歴を修正しました')}catch(error){console.error(error);quickSetSession(game,quarter,{replacementHistoryItem:replacement});toast(error.message||'元の履歴を置換できませんでした');quickReturnToTop(game,quarter);return}quickSetSession(game,quarter,{returnToQuickAfterEdit:false,resumeRemainingSeconds:null,historyEditItem:null,replacementHistoryItem:null,insertAfterId:null,highlightEventId:null,remainingSeconds:resume,undo:null});quickReturnToTop(game,quarter);return}if(!force&&!document.querySelector('.quick-latest-history')&&!session.returnToHistory)return;if(session.returnToHistory)gameHistoryForm(game.id);else quickReturnToTop(game,quarter)}
function quickPlayerSheet(game,quarter,remainingSeconds,title,onPick,onBack){const players=quickPlayers(game,quarter,remainingSeconds);modal(`<div class="quick-sheet-head"><button type="button" class="btn ghost" id="quickBack">戻る</button><div><small>最後に選手を選択</small><h2>${escapeHtml(title)}</h2></div><span></span></div><div class="quick-player-grid">${players.map(player=>`<button type="button" class="quick-player" data-quick-player="${player.id}"><b>#${escapeHtml(player.number||'-')}</b><span>${escapeHtml(player.name||'')}</span></button>`).join('')}</div>`);quickModalClass('quick-sheet-modal');$('#quickBack').onclick=onBack;let saving=false;document.querySelectorAll('[data-quick-player]').forEach(button=>button.onclick=async()=>{if(saving)return;saving=true;document.querySelectorAll('[data-quick-player]').forEach(item=>item.disabled=true);try{const player=players.find(item=>item.id===button.dataset.quickPlayer);await onPick(player)}catch(error){console.error(error);toast('保存に失敗しました');saving=false;document.querySelectorAll('[data-quick-player]').forEach(item=>item.disabled=false)}})}
function quickDetailSheet(game,quarter,remainingSeconds,title,options){modal(`<div class="quick-sheet-head"><button type="button" class="btn ghost" id="quickBack">戻る</button><div><small>詳細を選択</small><h2>${escapeHtml(title)}</h2></div><span></span></div><div class="quick-detail-grid">${options.map(option=>`<button type="button" class="quick-detail" data-quick-detail="${option.key}">${escapeHtml(option.label)}</button>`).join('')}</div>`);quickModalClass('quick-sheet-modal');$('#quickBack').onclick=()=>quickStatsForm(game.id,quarter);document.querySelectorAll('[data-quick-detail]').forEach(button=>button.onclick=()=>{const option=options.find(item=>item.key===button.dataset.quickDetail);quickPlayerSheet(game,quarter,remainingSeconds,`${title}・${option.label}`,async player=>{const outcome=await saveQuickStats(game,quarter,player,{[option.key]:1},remainingSeconds,`${title}・${option.label}`);toast(outcome.queued?`#${player.number||'-'} ${title}を端末に保存しました（未同期）`:`#${player.number||'-'} ${title}を登録しました`);quickStatsForm(game.id,quarter)},()=>quickDetailSheet(game,quarter,remainingSeconds,title,options))})}
function quickSimpleAction(game,quarter,remainingSeconds,key,label){quickPlayerSheet(game,quarter,remainingSeconds,label,async player=>{await saveQuickStats(game,quarter,player,{[key]:1},remainingSeconds,label);toast(`#${player.number||'-'} ${label}を登録しました`);quickStatsForm(game.id,quarter)},()=>quickStatsForm(game.id,quarter))}
function legacyQuickFreeThrow(game,quarter,remainingSeconds){quickDetailSheet(game,quarter,remainingSeconds,'FT',[{key:'ftm',label:'Made'},{key:'fta',label:'Miss'}]);document.querySelectorAll('[data-quick-detail]').forEach(button=>button.onclick=()=>{const made=button.dataset.quickDetail==='ftm',label=made?'FT Made':'FT Miss';quickPlayerSheet(game,quarter,remainingSeconds,label,async player=>{await saveQuickStats(game,quarter,player,made?{fta:1,ftm:1}:{fta:1},remainingSeconds,label);toast(`#${player.number||'-'} ${label}を登録しました`);quickStatsForm(game.id,quarter)},()=>legacyQuickFreeThrow(game,quarter,remainingSeconds))})}
function legacyQuickShotRegistration(game,quarter,remainingSeconds){let areaId='',typeId='',shotX=null,shotY=null,wasFouled=false,result='';const draw=()=>{modal(`<div class="shot-modal-head"><div><h2>シュート位置を選択</h2><p class="sub">シュートを打った位置をタップしてください（位置 → 種類 → Made / Miss → 選手）</p></div><button type="button" class="btn ghost shot-close">×</button></div><div id="shotCourtRoot">${shotCourtSvg([],shotX!=null?{shotX,shotY,result:result||'current',wasFouled}:null)}</div><div class="shot-panel"><div class="shot-summary"><span>エリア：<b>${escapeHtml(SHOT_AREAS[areaId]?.label||'未選択')}</b></span><span>種類：<b>${escapeHtml(SHOT_TYPES[typeId]||'未選択')}</b></span></div><div class="shot-type-grid">${allowedShotTypes(areaId).map(id=>`<button type="button" class="btn ghost shot-type ${id===typeId?'selected':''}" data-quick-shot-type="${id}">${shotTypeButtonLabel(id)}</button>`).join('')||'<p class="sub">コート上の位置を選択してください</p>'}</div><label class="shot-foul-check"><input type="checkbox" id="quickShotFoul" ${wasFouled?'checked':''}> シュートファウルを受けた</label><div class="shot-result-grid"><button class="btn shot-result made" data-quick-shot-result="made" ${areaId&&typeId?'':'disabled'}>Made</button><button class="btn shot-result missed" data-quick-shot-result="missed" ${areaId&&typeId?'':'disabled'}>Miss</button></div></div>`);document.querySelector('#modalRoot>.modal')?.classList.add('shot-modal','shot-entry-viewport','quick-shot-modal');document.querySelector('#modalRoot>.modal').dataset.quickKeyboard='true';$('.shot-close').onclick=()=>{const editItem=quickSession(game,quarter).historyEditItem;if(editItem)quickActionSheet(game,quarter,player,remainingSeconds,editItem);else quickReturnToTop(game,quarter)};const svg=$('#shotCourtRoot .shot-court');svg.onclick=event=>{const point=courtPoint(event,svg),nextArea=detectShotArea(point.x,point.y)||'';shotX=point.x;shotY=point.y;if(nextArea!==areaId)typeId='';areaId=nextArea;const allowed=allowedShotTypes(areaId);if(allowed.length===1)typeId=allowed[0];draw()};document.querySelectorAll('[data-quick-shot-type]').forEach(button=>button.onclick=()=>{typeId=button.dataset.quickShotType;draw()});$('#quickShotFoul').onchange=event=>{wasFouled=event.target.checked};document.querySelectorAll('[data-quick-shot-result]').forEach(button=>button.onclick=()=>{result=button.dataset.quickShotResult;const value=SHOT_AREAS[areaId]?.value||2;quickPlayerSheet(game,quarter,remainingSeconds,`${value}P ${result==='made'?'Made':'Miss'}`,async player=>{const id=`${game.id}_${player.id}`,stat=state.stats.find(item=>item.id===id)||{id,gameId:game.id,playerId:player.id},source=quickSource(game,stat,quarter),shots=Array.isArray(source.shots)?source.shots:[],shot=createShot({gameId:game.id,playerId:player.id,quarter:getGameStatsRegistrationType(game)==='quarter'?quarter:null,shotArea:areaId,shotX,shotY,shotType:typeId,result,wasFouled,remainingSeconds,createdAt:Date.now()}),collectionKey=getGameStatsRegistrationType(game)==='quarter'?quarter:'game';await persistShotCollections(game.id,player.id,{[collectionKey]:[...shots,shot]});const undo=async()=>persistShotCollections(game.id,player.id,{[collectionKey]:shots});quickSetSession(game,quarter,{remainingSeconds,undo:{run:undo,label:`#${player.number||'-'} ${value}P ${result==='made'?'Made':'Miss'}`}});toast(`#${player.number||'-'} シュートを登録しました`);quickStatsForm(game.id,quarter)},draw)})};draw()}
function legacyQuickStatsForm(gameId,forcedQuarter=null){
  if(!requireLogin())return;const game=state.games.find(item=>item.id===gameId);if(!game)return;const qCount=Math.max(1,num(game.quarters||4)),view=detailStatsView(game),quarter=Math.min(qCount,Math.max(1,num(forcedQuarter||(view.startsWith('q')?view.replace('q',''):1)))),required=participationRequired(game)&&getGameStatsRegistrationType(game)==='quarter',participation=quarterParticipation(game,quarter),valid=participation.starters?.length===5&&validateQuarterParticipation({...participation,durationSeconds:quarterDurationSeconds(game)}).valid;if(required&&!valid){participationForm(gameId,quarter,'',{statsEntry:true,preferredMode:'quick'});toast(`${quarter}Qの開始5人を設定してください`);return}const session=quickSession(game,quarter),duration=quarterDurationSeconds(game);modal(`<div class="quick-head"><div><small>${escapeHtml(game.tournament||'R32')}</small><h2>Q${quarter} <span id="quickClockLabel">${formatClock(session.remainingSeconds)}</span></h2><p>vs ${escapeHtml(game.opponent||'')}</p></div><div class="quick-head-actions"><button type="button" class="btn ghost" id="normalStatsMode">通常入力</button><button type="button" class="btn ghost quick-head-close" data-quick-close aria-label="閉じる">×</button></div></div><label class="quick-clock-control">残り時間<input id="quickClock" type="text" inputmode="numeric" pattern="[0-9]*" value="${quickClockValue(session.remainingSeconds)}"><small>例 6:32 → 632</small></label><div class="quick-action-grid"><button data-quick-action="shot">シュート</button><button data-quick-action="ast">AST</button><button data-quick-action="reb">REB</button><button data-quick-action="stl">STL</button><button data-quick-action="blk">BLK</button><button data-quick-action="to">TO</button><button data-quick-action="pf">FOUL</button><button data-quick-action="fouled">被FOUL</button><button data-quick-action="ft">FT</button></div><div class="quick-footer"><button class="btn" id="quickSubstitution">交代</button><button class="btn ghost" id="quickUndo" ${session.undo?'':'disabled'}>1つ戻す</button><button class="btn ghost" id="quickHistory">履歴</button></div><button type="button" class="quick-close" data-quick-close>閉じる</button>`);quickModalClass();const clock=$('#quickClock'),remaining=()=>{const parsed=quickParseClock(clock.value,duration);return parsed.valid?parsed.remainingSeconds:null};clock.oninput=()=>{clock.value=clock.value.replace(/\D/g,'').slice(0,4);const value=remaining();if(value!=null){quickSetSession(game,quarter,{remainingSeconds:value});$('#quickClockLabel').textContent=formatClock(value)}};$('#normalStatsMode').onclick=()=>statsEntryForm(gameId,quarter,'normal');document.querySelectorAll('[data-quick-close]').forEach(button=>{let closed=false;const close=event=>{event.preventDefault();if(closed)return;closed=true;closeModal()};button.addEventListener('pointerup',close);button.addEventListener('click',close)});$('#quickHistory').onclick=()=>gameHistoryForm(gameId);$('#quickSubstitution').onclick=()=>{const value=remaining();if(value==null){toast('残り時間を確認してください');return}substitutionForm(game,quarter,null,()=>{quickSetSession(game,quarter,{remainingSeconds:value});quickStatsForm(gameId,quarter)})};$('#quickUndo').onclick=async()=>{const current=quickSession(game,quarter);if(!current.undo)return;const button=$('#quickUndo');button.disabled=true;try{await current.undo.run();quickSetSession(game,quarter,{undo:null});toast(`${current.undo.label} を取り消しました`);quickStatsForm(gameId,quarter)}catch(error){console.error(error);toast('取り消しに失敗しました');button.disabled=false}};document.querySelectorAll('[data-quick-action]').forEach(button=>button.onclick=()=>{const value=remaining();if(value==null){toast('残り時間を確認してください');return}quickSetSession(game,quarter,{remainingSeconds:value});const action=button.dataset.quickAction;if(action==='shot')quickShotRegistration(game,quarter,value);else if(action==='ft')quickFreeThrow(game,quarter,value);else if(action==='reb')quickDetailSheet(game,quarter,value,'REB',[{key:'or',label:'OR'},{key:'dr',label:'DR'}]);else if(action==='stl')quickDetailSheet(game,quarter,value,'STL',[{key:'passCut',label:'PI（パスカット）'},{key:'dribbleCut',label:'DS（ドリブルカット）'},{key:'stealOther',label:'その他STL'}]);else if(action==='to')quickDetailSheet(game,quarter,value,'TO',[{key:'passMiss',label:'パスミス'},{key:'dribbleMiss',label:'ドリブルミス'},{key:'catchMiss',label:'キャッチミス'},{key:'violation',label:'バイオレーション'},{key:'otherTo',label:'その他TO'}]);else quickSimpleAction(game,quarter,value,action,action==='pf'?'FOUL':action==='fouled'?'被FOUL':action.toUpperCase())})}

function quickSelectedHeader(player,onChange){return `<button type="button" class="quick-selected-player" id="quickChangePlayer"><b>#${escapeHtml(player.number||'-')} ${escapeHtml(player.name||'')}</b><span>変更</span></button>`}
function quickActionSheet(game,quarter,player,remainingSeconds,historyItem=null){historyItem=historyItem||quickSession(game,quarter).historyEditItem||null;const editing=Boolean(historyItem),currentAction=editing?historyQuickAction(historyItem):'';modal(`${quickSelectedHeader(player)}${editing?`<p class="sub quick-history-edit-context">履歴修正｜${quarter}Q ${historyClock(historyItem)}｜現在：${escapeHtml(historyItem.content||'')}</p>`:''}<div class="quick-action-grid"><button data-quick-action="shot">シュート</button><button data-quick-action="ft">FT</button><button data-quick-action="ast">AST</button><button data-quick-action="reb">REB</button><button data-quick-action="stl">STL</button><button data-quick-action="blk">BLK</button><button data-quick-action="to">TO</button><button data-quick-action="pf">FOUL</button><button data-quick-action="fouled">被FOUL</button><button data-quick-action="out">OUT</button></div><button class="btn ghost quick-close" id="quickActionBack">${editing?'修正をやめる':'選手選択へ戻る'}</button>`);quickModalClass('quick-sheet-modal');if(editing&&currentAction)document.querySelector(`[data-quick-action="${CSS.escape(currentAction)}"]`)?.classList.add('selected');const back=()=>editing?(finishHistoryEdit(game,quarter)||quickReturnToTop(game,quarter)):quickReturnToTop(game,quarter);$('#quickChangePlayer').onclick=back;$('#quickActionBack').onclick=back;document.querySelectorAll('[data-quick-action]').forEach(button=>button.onclick=()=>{const action=button.dataset.quickAction;if(editing&&action===currentAction){editHistoryItem(game,historyItem,true);return}if(editing){if(historyItem.sourceKind==='legacyStat'){toast('この過去履歴はアクション種類を変更できません。元の項目を修正してください');editHistoryItem(game,historyItem,true);return}prepareHistoryReplacement(game,quarter,historyItem)}if(action==='shot')quickShotRegistration(game,quarter,remainingSeconds,player);else if(action==='ft')quickFreeThrow(game,quarter,remainingSeconds,player);else if(action==='reb')quickDetailForPlayer(game,quarter,remainingSeconds,player,'REB',[{key:'or',label:'OR'},{key:'dr',label:'DR'}]);else if(action==='stl')quickDetailForPlayer(game,quarter,remainingSeconds,player,'STL',[{key:'passCut',label:'PI（パスカット）'},{key:'dribbleCut',label:'DS（ドリブルカット）'},{key:'stealOther',label:'その他STL'}]);else if(action==='to')quickDetailForPlayer(game,quarter,remainingSeconds,player,'TO',[{key:'passMiss',label:'パスミス'},{key:'dribbleMiss',label:'ドリブルミス'},{key:'catchMiss',label:'キャッチミス'},{key:'violation',label:'バイオレーション'},{key:'otherTo',label:'その他TO'}]);else if(action==='out')substitutionForm(game,quarter,null,event=>{if(!event){quickActionSheet(game,quarter,player,remainingSeconds,historyItem);return}quickSetSession(game,quarter,{remainingSeconds:event.remainingSeconds});const eventId=`sub:${quarter}:${event.id}`;applyPendingHistoryInsertion(game,[eventId]).then(()=>quickAfterSave(game,quarter,{force:true}))},player.id);else quickSaveSimple(game,quarter,remainingSeconds,player,action,action==='pf'?'FOUL':action==='fouled'?'被FOUL':action.toUpperCase())})}
function quickDetailForPlayer(game,quarter,remainingSeconds,player,title,options){modal(`${quickSelectedHeader(player)}<div class="quick-sheet-head"><button type="button" class="btn ghost" id="quickBack">戻る</button><div><small>詳細を選択</small><h2>${escapeHtml(title)}</h2></div><span></span></div><div class="quick-detail-grid">${options.map(option=>`<button type="button" class="quick-detail" data-quick-detail="${option.key}">${escapeHtml(option.label)}</button>`).join('')}</div>`);quickModalClass('quick-sheet-modal');$('#quickChangePlayer').onclick=()=>quickStatsForm(game.id,quarter);$('#quickBack').onclick=()=>quickActionSheet(game,quarter,player,remainingSeconds);document.querySelectorAll('[data-quick-detail]').forEach(button=>button.onclick=async()=>{const option=options.find(item=>item.key===button.dataset.quickDetail);button.disabled=true;try{const outcome=await saveQuickStats(game,quarter,player,{[option.key]:1},remainingSeconds,`${title}・${option.label}`);toast(outcome.queued?`#${player.number||'-'} ${title}を端末に保存しました（未同期）`:`#${player.number||'-'} ${title}を登録しました`);quickAfterSave(game,quarter)}catch(error){console.error(error);toast('保存に失敗しました');button.disabled=false}})}
async function quickSaveSimple(game,quarter,remainingSeconds,player,key,label){try{const outcome=await saveQuickStats(game,quarter,player,{[key]:1},remainingSeconds,label);toast(outcome.queued?`#${player.number||'-'} ${label}を端末に保存しました（未同期）`:`#${player.number||'-'} ${label}を登録しました`);quickAfterSave(game,quarter)}catch(error){console.error(error);toast('保存に失敗しました')}}
async function saveQuickFreeThrow(game,quarter,player,attempts,made,remainingSeconds,{eventId=null}={}){game=state.games.find(item=>item.id===game.id)||game;const beforeGame=structuredClone(game),beforeStats=structuredClone(state.stats);const id=`${game.id}_${player.id}`,stat=state.stats.find(item=>item.id===id)||{id,gameId:game.id,playerId:player.id},operation=eventId?{operationId:eventId,sequence:0,createdAt:0}:prepareHistoryOperation(game),existing=(game.playEvents||[]).find(item=>item.id===eventId),optimistic=createPlayEvent({...(existing||{}),id:eventId||operation.operationId,gameId:game.id,quarter:getGameStatsRegistrationType(game)==='quarter'?quarter:null,player,type:'freeThrow',attempts,made,remainingSeconds,sequence:existing?.sequence||operation.sequence,createdAt:existing?.createdAt||operation.createdAt}),beforeEvents=game.playEvents||[],optimisticEvents=[...beforeEvents.filter(item=>item.id!==optimistic.id),optimistic];game.playEvents=optimisticEvents;const source=quickSource(game,stat,quarter),next={...source,fta:Math.max(0,num(source.fta)-num(existing?.attempts)+attempts),ftm:Math.max(0,num(source.ftm)-num(existing?.made)+made)};if(getGameStatsRegistrationType(game)==='quarter')stat.quarters={...(typeof stat.quarters==='object'?stat.quarters:{}),[quarterKey(quarter)]:{...next,registered:true,quarter}};else Object.assign(stat,next);if(!state.stats.some(item=>item.id===id))state.stats.push(stat);if(quickSession(game,quarter).returnToHistory)gameHistoryForm(game.id);else quickStatsForm(game.id,quarter);const payload={gameId:game.id,player,quarter,attempts,made,remainingSeconds,operation,eventId,seasonId:effectiveSeasonId(game,state.selectedSeasonId)};let result,queued=false;try{const outcome=await submitOfflineCapable('freeThrow',payload,()=>commitQuickFreeThrowMutation(payload),{id:`ft:${operation.operationId}:${crypto.randomUUID()}`,overlay:createHistoryOverlay(beforeGame,beforeStats,game,state.stats)});queued=outcome.queued;result=queued?{game:{...game},stat:{...stat},event:optimistic,addedIds:eventId?[]:[optimistic.id]}:outcome.result}catch(error){game.playEvents=rollbackOptimisticEvents(game.playEvents,beforeEvents,optimisticEvents,[optimistic.id]);quickStatsForm(game.id,quarter);throw error}projectLocalHistory();if(!eventId)await applyPendingHistoryInsertion(game,result.addedIds);return {...result.event,queued}}
function quickFreeThrow(game,quarter,remainingSeconds,player,editing=null){let attempts=Number(editing?.attempts)||2,made=Math.min(attempts,Number(editing?.made)||0);const draw=()=>{modal(`${quickSelectedHeader(player)}<div class="quick-sheet-head"><button class="btn ghost" id="quickBack">戻る</button><div><small>フリースロー</small><h2>FT ${made}/${attempts}</h2></div><span></span></div><p class="quick-ft-label">本数</p><div class="quick-ft-options">${[1,2,3].map(value=>`<button data-ft-attempts="${value}" class="${value===attempts?'selected':''}">${value}本</button>`).join('')}</div><p class="quick-ft-label">成功数</p><div class="quick-ft-options">${Array.from({length:attempts+1},(_,value)=>`<button data-ft-made="${value}" class="${value===made?'selected':''}">${value}</button>`).join('')}</div><button class="btn quick-ft-save" id="saveQuickFt">登録</button>`);quickModalClass('quick-sheet-modal',!editing);$('#quickChangePlayer').onclick=()=>{if(editing)toast('登録済みFTの選手は変更できません');else quickStatsForm(game.id,quarter)};$('#quickBack').onclick=()=>editing?(finishHistoryEdit(game,quarter)||gameHistoryForm(game.id)):quickActionSheet(game,quarter,player,remainingSeconds);document.querySelectorAll('[data-ft-attempts]').forEach(button=>button.onclick=()=>{attempts=Number(button.dataset.ftAttempts);made=Math.min(made,attempts);draw()});document.querySelectorAll('[data-ft-made]').forEach(button=>button.onclick=()=>{made=Number(button.dataset.ftMade);draw()});$('#saveQuickFt').onclick=async()=>{const save=$('#saveQuickFt');save.disabled=true;try{await saveQuickFreeThrow(game,quarter,player,attempts,made,remainingSeconds,editing?{eventId:editing.eventId,previousAttempts:num(editing.attempts),previousMade:num(editing.made)}:{});toast(`#${player.number||'-'} FT ${made}/${attempts}を登録しました`);if(!document.querySelector('.quick-latest-history')&&!quickSession(game,quarter).returnToHistory&&!quickSession(game,quarter).returnToFullHistoryAfterEdit)return;if(editing&&!finishHistoryEdit(game,quarter))gameHistoryForm(game.id);else if(!editing)quickAfterSave(game,quarter)}catch(error){console.error(error);toast('保存に失敗しました');save.disabled=false}}};draw()}
function quickFreeThrowEdit(game,item){const player=participationPlayer(game,item.playerId);quickFreeThrow(game,item.quarter||1,item.remainingSeconds??'',player,item)}
async function saveAssistPlay(game,action,quarter=1){
  // Absolute forms require a verified baseline before staging, and again at commit.
  if(action.kind==='reconcileStats'){
    await assertNormalStatsOnline(game.id);
    if(!action.baseline)throw Error(LOAD_ERROR);
    const loaded=await loadNormalStats(game.id,action.playerId,action.quarter);
    assertStatsBaseline(action.baseline,loaded.game,loaded.stat?[loaded.stat]:[],action);
    const players=participationPlayers(game),beforeGame=structuredClone(loaded.game),beforeStats=[...structuredClone(state.stats).filter(s=>s.id!==action.baseline.statId),...(loaded.stat?[loaded.stat]:[])];
    const operation=prepareHistoryOperation(game),prepared={...action,now:action.now||operation.sequence,sequence:action.sequence||operation.sequence};
    const projected=planAssistMutation(beforeGame,beforeStats,players,prepared);
    const outcome=await submitOfflineCapable('assist',{game:{id:game.id},action:prepared},null,{quarter,overlay:createHistoryOverlay(beforeGame,beforeStats,projected.game,projected.stats)});
    return {...projected,queued:outcome.queued};
  }
  game=state.games.find(item=>item.id===game.id)||game;
  const operation=prepareHistoryOperation(game),prepared={...action,...(action.kind==='saveShot'?{shot:{...action.shot,sequence:action.shot?.sequence||operation.sequence}}:{}),now:action.now||operation.sequence,sequence:action.sequence||operation.sequence,playId:action.playId||crypto.randomUUID(),assistId:action.assistId||crypto.randomUUID()};
  const players=participationPlayers(game),beforeGame=structuredClone(game),beforeStats=structuredClone(state.stats),optimistic=planAssistMutation(game,state.stats,players,prepared);const activeInsertion=quickSession(game,quarter);if(activeInsertion.returnToHistory&&optimistic.addedIds.length){const merged=[...beforeStats.filter(stat=>!optimistic.stats.some(next=>next.id===stat.id)),...optimistic.stats];optimistic.game.eventSequenceOverrides=historyInsertionOverrides(buildGameHistory(optimistic.game,merged,players),optimistic.addedIds,activeInsertion.insertAfterId)}Object.assign(game,optimistic.game);for(const changed of optimistic.stats){const existing=state.stats.find(item=>item.id===changed.id);if(existing)Object.assign(existing,changed);else state.stats.push(changed)}const optimisticStats=structuredClone(state.stats),affectedEventIds=changedOptimisticEventIds(beforeGame.playEvents||[],optimistic.game.playEvents||[]);if(quickSession(game,quarter).returnToHistory)gameHistoryForm(game.id);else if(action.returnToQuick)quickStatsForm(game.id,quarter);
  const session=quickSession(game,quarter),insertion={returnToHistory:session.returnToHistory||Boolean(session.replacementHistoryItem),insertAfterId:session.insertAfterId,highlightEventId:session.highlightEventId},payload={game:{id:beforeGame.id,seasonId:beforeGame.seasonId},stats:beforeStats.filter(stat=>stat.gameId===beforeGame.id).map(stat=>({id:stat.id,gameId:stat.gameId,playerId:stat.playerId})),players,action:prepared,insertion};let result,queued=false;try{const outcome=await submitOfflineCapable('assist',payload,()=>commitAssistMutation(beforeGame,beforeStats,players,prepared,insertion),{quarter,overlay:createHistoryOverlay(beforeGame,beforeStats,game,state.stats)});queued=outcome.queued;result=queued?optimistic:(outcome.result||optimistic)}catch(error){if(activeInsertion.returnToHistory&&game.eventSequenceOverrides===optimistic.game.eventSequenceOverrides)game.eventSequenceOverrides=beforeGame.eventSequenceOverrides;game.playEvents=rollbackOptimisticEvents(game.playEvents,beforeGame.playEvents||[],optimistic.game.playEvents||[],affectedEventIds);state.stats.splice(0,state.stats.length,...rollbackOptimisticStats(state.stats,beforeStats,optimisticStats));throw error}
  projectLocalHistory();
  if(result.addedIds.length&&quickSession(game,quarter).returnToHistory)quickSetSession(game,quarter,{highlightEventId:result.addedIds[0]});
  return {...result,queued};
}
function assistPlayerLabel(player){return `No.${player?.number??'-'} ${player?.name||'未登録選手'}`}
function assistHistoryNote(item,items){
  const related=items.find(e=>e.eventId===(isAssistEvent(item)?item.shotEventId:item.assistEventId));
  if(!related)return '';
  const label=isAssistEvent(item)?`→ ${assistPlayerLabel({number:related.playerNumber,name:related.playerName})} ${related.content}`:`AST：${assistPlayerLabel({number:related.playerNumber,name:related.playerName})}`;
  return `<br><small class="history-assist-link">${escapeHtml(label)}</small>`;
}
function latestHistoryHtml(game){const items=buildGameHistory(game,state.stats,participationPlayers(game)),actions=groupGameHistory(items).filter(item=>item.precise).slice(-3).reverse();return `<section class="quick-latest-history" aria-labelledby="quickLatestHistoryTitle"><div class="quick-latest-head"><h3 id="quickLatestHistoryTitle">最新の履歴</h3><span>最新3件</span></div><div class="quick-latest-list">${actions.length?actions.map(item=>`<div class="quick-latest-row" data-quick-latest-id="${escapeHtml(item.eventId)}"><div class="game-history-meta">${item.quarter?`${item.quarter}Q`:'試合'}<br>${historyClock(item)}</div><div class="game-history-content"><b>${historyPlayerLabel(item)}</b><br>${escapeHtml(item.content)}${assistHistoryNote(item,items)}</div><div class="quick-latest-actions"><button type="button" class="btn ghost small" data-quick-latest-edit="${escapeHtml(item.eventId)}">修正</button><button type="button" class="btn ghost small" data-quick-latest-delete="${escapeHtml(item.eventId)}">削除</button></div></div>`).join(''):'<p class="sub">登録済みの履歴はありません。</p>'}</div><button type="button" class="btn ghost quick-history-all" id="quickHistoryAll" data-game-history-id="${escapeHtml(game.id)}" onclick="openGameHistory(this.dataset.gameHistoryId)">履歴をすべて見る</button></section>`}
function editLatestHistoryItem(game,item,quarter){if(isTeamEvent(item)){teamEventForm(game,item.quarter||quarter,item.remainingSeconds??'',()=>quickStatsForm(game.id,quarter),item);return}const targetQuarter=item.quarter||quarter,session=quickSession(game,targetQuarter),player=participationPlayer(game,item.playerId),editTime=item.remainingSeconds??session.remainingSeconds;quickSetSession(game,targetQuarter,{returnToQuickAfterEdit:true,resumeRemainingSeconds:session.remainingSeconds,historyEditItem:item,replacementHistoryItem:null,insertAfterId:null});quickActionSheet(game,targetQuarter,player,editTime,item)}
function finishHistoryEdit(game,quarter){const session=quickSession(game,quarter);if(!session.returnToQuickAfterEdit&&!session.returnToFullHistoryAfterEdit)return false;const resume=session.resumeRemainingSeconds??session.remainingSeconds;quickSetSession(game,quarter,{returnToQuickAfterEdit:false,returnToFullHistoryAfterEdit:false,resumeRemainingSeconds:null,historyEditItem:null,replacementHistoryItem:null,insertAfterId:null,highlightEventId:null,remainingSeconds:resume});if(session.returnToFullHistoryAfterEdit)gameHistoryForm(game.id);else quickReturnToTop(game,quarter);return true}
function bindLatestHistory(game,quarter){const root=document.querySelector('.quick-latest-history');if(root){root.dataset.gameId=game.id;root.dataset.quarter=String(quarter)}const byId=new Map(groupGameHistory(buildGameHistory(game,state.stats,participationPlayers(game))).map(item=>[item.eventId,item]));document.querySelectorAll('[data-quick-latest-edit]').forEach(button=>button.onclick=()=>{const item=byId.get(button.dataset.quickLatestEdit);if(item)editLatestHistoryItem(game,item,item.quarter||quarter)});document.querySelectorAll('[data-quick-latest-delete]').forEach(button=>button.onclick=()=>{const item=byId.get(button.dataset.quickLatestDelete);if(item){quickSetSession(game,item.quarter||quarter,{returnToQuickAfterEdit:true});deleteHistoryItem(game,item)}})}
function assistSelectionSheet(game,quarter,shot,onPick,onBack,{allowNone=true}={}){
  const keyboard=document.querySelector('#modalRoot>.modal')?.dataset.quickKeyboard==='true';
  const players=sortPlayersByCategoryAndNumber(assistCandidates(game,quarter,shot,participationPlayers(game),state.stats));
  modal(`<div class="quick-sheet-head"><button type="button" class="btn ghost" id="assistBack">戻る</button><div><small>${escapeHtml(assistPlayerLabel(participationPlayer(game,shot.playerId)))}</small><h2>アシスト</h2></div></div><div class="quick-player-grid assist-player-grid">${allowNone?'<button type="button" class="quick-player" data-assist-player=""><b>なし</b><span>アシストなし</span></button>':''}${players.map(p=>`<button type="button" class="quick-player" data-assist-player="${escapeHtml(p.id)}"><b>No.${escapeHtml(p.number??'-')}</b><span>${escapeHtml(p.name||'未登録選手')}</span></button>`).join('')}</div>${players.length?'':'<p class="sub">この時点の出場選手を確認できません。出場・交代情報を確認してください。</p>'}`);
  quickModalClass('quick-sheet-modal',keyboard);$('#assistBack').onclick=onBack;
  let saving=false;
  document.querySelectorAll('[data-assist-player]').forEach(button=>button.onclick=async()=>{
    if(saving)return;saving=true;document.querySelectorAll('[data-assist-player],#assistBack').forEach(b=>b.disabled=true);
    try{await onPick(button.dataset.assistPlayer||null)}catch(error){console.error(error);toast(error.message||'保存に失敗しました');saving=false;document.querySelectorAll('[data-assist-player],#assistBack').forEach(b=>b.disabled=false)}
  });
}
function assistHistoryEditor(game,item){
  const items=buildGameHistory(game,state.stats,participationPlayers(game)),current=items.find(e=>e.eventId===item.eventId);
  if(!current){toast('履歴を開き直してください');return}
  const assist=isAssistEvent(current),related=items.find(e=>e.eventId===(assist?current.shotEventId:current.assistEventId));
  modal(`<h2>${assist?'シュートと関連付け':related?'シュート＋AST 編集':'シュート編集'}</h2><p>${escapeHtml(assistPlayerLabel({number:current.playerNumber,name:current.playerName}))} ${escapeHtml(current.content)}</p><p>現在：${related?escapeHtml(assistPlayerLabel({number:related.playerNumber,name:related.playerName})+' '+related.content):'未関連'}</p><div class="assist-editor-actions"><button type="button" class="btn" id="assistChoose">${assist?'シュートと関連付け':related?'変更':'アシストを追加'}</button>${!assist?'<button type="button" class="btn ghost" id="assistExisting">既存ASTと関連付け</button>':''}${related?'<button type="button" class="btn ghost" id="assistUnlink">関連付け解除（ASTは残す）</button>':''}<button type="button" class="btn ghost" id="assistEditOriginal">${assist?'アクションを修正':'シュート明細を修正'}</button><button type="button" class="btn ghost" id="assistEditorBack">履歴へ戻る</button></div>`);
  quickModalClass('quick-sheet-modal',false);
  const back=()=>assistHistoryEditor(game,current),done=()=>{toast('関連付けを保存しました');if(!finishHistoryEdit(game,current.quarter||1))gameHistoryForm(game.id)};
  $('#assistEditorBack').onclick=()=>{if(!finishHistoryEdit(game,current.quarter||1))gameHistoryForm(game.id)};
  $('#assistEditOriginal').onclick=()=>editHistoryItem(game,current,true);
  if($('#assistUnlink'))$('#assistUnlink').onclick=async event=>{event.currentTarget.disabled=true;try{await saveAssistPlay(game,{kind:'unlink',eventId:current.eventId},current.quarter||1);done()}catch(error){toast(error.message);back()}};
  const chooseExisting=(candidates,shotId=null)=>{
    modal(`<h2>${assist?'Madeシュートを選択':'既存ASTを選択'}</h2><p class="sub">同一Q・履歴上で近い順。関連付けを変更してもAST数は増えません。</p><div class="assist-editor-actions">${candidates.map(e=>`<button type="button" class="btn ghost" data-assist-event="${escapeHtml(e.eventId)}">${escapeHtml(assistPlayerLabel({number:e.playerNumber,name:e.playerName}))}<br>${escapeHtml(e.content)} ${e.shotAreaLabel?escapeHtml(e.shotAreaLabel):''}${e.assistEventId||e.shotEventId?'（関連付け済み・変更）':''}</button>`).join('')||'<p>候補がありません</p>'}</div><button class="btn ghost" id="assistEditorBack">戻る</button>`);quickModalClass('quick-sheet-modal',false);$('#assistEditorBack').onclick=back;let saving=false;
    document.querySelectorAll('[data-assist-event]').forEach(button=>button.onclick=async()=>{if(saving)return;saving=true;document.querySelectorAll('[data-assist-event]').forEach(b=>b.disabled=true);try{await saveAssistPlay(game,{kind:'link',shotEventId:assist?button.dataset.assistEvent:shotId,assistEventId:assist?current.eventId:button.dataset.assistEvent},current.quarter||1);done()}catch(error){toast(error.message);back()}});
  };
  const existingForShot=()=>{const index=items.findIndex(e=>e.eventId===current.eventId);return items.map((e,i)=>({e,d:Math.abs(i-index)})).filter(({e})=>isAssistEvent(e)&&Number(e.quarter||0)===Number(current.quarter||0)&&e.playerId!==current.playerId).sort((a,b)=>a.d-b.d).map(({e})=>e)};
  $('#assistChoose').onclick=()=>{
    if(assist){chooseExisting(nearbyMadeShots(items,current));return}
    assistSelectionSheet(game,current.quarter||1,current,async playerId=>{
      const existing=existingForShot().filter(e=>e.playerId===playerId&&!e.shotEventId);
      if(existing.length){chooseExisting(existing,current.eventId);return}
      await saveAssistPlay(game,{kind:'link',shotEventId:current.eventId,assistPlayerId:playerId},current.quarter||1);done();
    },back,{allowNone:false});
  };
  if($('#assistExisting'))$('#assistExisting').onclick=()=>chooseExisting(existingForShot(),current.eventId);
}

function quickShotRegistration(game,quarter,remainingSeconds,player){
  let areaId='',typeId='',shotX=null,shotY=null,wasFouled=false,result='';

  const updateResultState=()=>{
    document.querySelectorAll('[data-quick-shot-result]').forEach(button=>button.disabled=!(areaId&&typeId));
  };

  const selectType=id=>{
    typeId=id||'';
    document.querySelectorAll('[data-quick-shot-type]').forEach(button=>button.classList.toggle('selected',button.dataset.quickShotType===typeId));
    const typeSummary=$('#quickShotTypeSummary');
    if(typeSummary)typeSummary.textContent=SHOT_TYPES[typeId]||'未選択';
    updateResultState();
  };

  const bindTypeButtons=()=>{
    document.querySelectorAll('[data-quick-shot-type]').forEach(button=>button.onclick=()=>selectType(button.dataset.quickShotType));
  };

  const refreshTypeControls=()=>{
    const areaSummary=$('#quickShotAreaSummary');
    if(areaSummary)areaSummary.textContent=SHOT_AREAS[areaId]?.label||'未選択';
    const typeSummary=$('#quickShotTypeSummary');
    if(typeSummary)typeSummary.textContent=SHOT_TYPES[typeId]||'未選択';
    const root=$('#quickShotTypeOptions');
    if(root){
      const allowed=allowedShotTypes(areaId);
      root.innerHTML=allowed.map(id=>`<button type="button" class="btn ghost shot-type ${id===typeId?'selected':''}" data-quick-shot-type="${id}">${shotTypeButtonLabel(id)}</button>`).join('')||'<p class="sub">コート上の位置を選択してください</p>';
      bindTypeButtons();
    }
    updateResultState();
  };

  const bindCourt=()=>{
    const svg=$('#shotCourtRoot .shot-court');
    if(!svg)return;
    svg.onclick=event=>{
      const point=courtPoint(event,svg),nextArea=detectShotArea(point.x,point.y)||'';
      shotX=point.x;
      shotY=point.y;
      if(nextArea!==areaId)typeId='';
      areaId=nextArea;
      const allowed=allowedShotTypes(areaId);
      if(allowed.length===1)typeId=allowed[0];
      $('#shotCourtRoot').innerHTML=shotCourtSvg([],shotX!=null?{shotX,shotY,result:result||'current',wasFouled}:null);
      bindCourt();
      refreshTypeControls();
    };
  };

  const draw=(restoreScrollTop=null)=>{
    modal(`${quickSelectedHeader(player)}<div class="shot-modal-head"><div><h2>シュート位置を選択</h2><p class="sub">位置 → 種類 → Made / Miss</p></div><button type="button" class="btn ghost shot-close">×</button></div><div id="shotCourtRoot">${shotCourtSvg([],shotX!=null?{shotX,shotY,result:result||'current',wasFouled}:null)}</div><div class="shot-panel"><div class="shot-summary"><span>エリア：<b id="quickShotAreaSummary">${escapeHtml(SHOT_AREAS[areaId]?.label||'未選択')}</b></span><span>種類：<b id="quickShotTypeSummary">${escapeHtml(SHOT_TYPES[typeId]||'未選択')}</b></span></div><div class="shot-type-grid" id="quickShotTypeOptions">${allowedShotTypes(areaId).map(id=>`<button type="button" class="btn ghost shot-type ${id===typeId?'selected':''}" data-quick-shot-type="${id}">${shotTypeButtonLabel(id)}</button>`).join('')||'<p class="sub">コート上の位置を選択してください</p>'}</div><label class="shot-foul-check"><input type="checkbox" id="quickShotFoul" ${wasFouled?'checked':''}> シュートファウルを受けた</label><div class="shot-result-grid"><button class="btn shot-result made" data-quick-shot-result="made" ${areaId&&typeId?'':'disabled'}>Made</button><button class="btn shot-result missed" data-quick-shot-result="missed" ${areaId&&typeId?'':'disabled'}>Miss</button></div></div>`);
    const modalRoot=document.querySelector('#modalRoot>.modal');
    modalRoot?.classList.add('shot-modal','shot-entry-viewport','quick-shot-modal');
    if(modalRoot)modalRoot.dataset.quickKeyboard='true';
    $('#quickChangePlayer').onclick=()=>quickStatsForm(game.id,quarter);
    $('.shot-close').onclick=()=>quickActionSheet(game,quarter,player,remainingSeconds);
    bindCourt();
    bindTypeButtons();
    $('#quickShotFoul').onchange=event=>{wasFouled=event.target.checked};
    document.querySelectorAll('[data-quick-shot-result]').forEach(button=>button.onclick=async()=>{
      result=button.dataset.quickShotResult;
      const operation=prepareHistoryOperation(game),shot={...createShot({gameId:game.id,playerId:player.id,quarter:getGameStatsRegistrationType(game)==='quarter'?quarter:null,shotArea:areaId,shotX,shotY,shotType:typeId,result,wasFouled,remainingSeconds,createdAt:operation.createdAt}),sequence:operation.sequence,onCourtPlayerIds:quickPlayers(game,quarter,remainingSeconds).map(p=>p.id)};
      const save=async assistPlayerId=>{const outcome=await saveAssistPlay(game,{kind:'saveShot',shot,assistPlayerId,returnToQuick:true},quarter);quickSetSession(game,quarter,{undo:null});toast(outcome.queued?`#${player.number||'-'} シュート${assistPlayerId?'＋AST':''}を端末に保存しました（未同期）`:`#${player.number||'-'} シュート${assistPlayerId?'＋AST':''}を登録しました`);quickAfterSave(game,quarter)};
      if(result==='made'){
        const currentScroll=document.querySelector('#modalRoot>.modal>.card')?.scrollTop||0;
        assistSelectionSheet(game,quarter,shot,save,()=>draw(currentScroll));
        return;
      }
      document.querySelectorAll('[data-quick-shot-result]').forEach(item=>item.disabled=true);
      try{await save(null)}catch(error){console.error(error);toast(error.message||'保存に失敗しました');updateResultState()}
    });
    if(restoreScrollTop!=null){
      const restore=()=>{const card=document.querySelector('#modalRoot>.modal>.card');if(card)card.scrollTop=restoreScrollTop};
      restore();
      requestAnimationFrame(()=>{restore();requestAnimationFrame(restore)});
    }
  };

  draw();
}

function teamEventForm(game,quarter,remainingSeconds,back,item=null){
 if(!requireLogin())return;let category=item?.type||'',selectedQuarter=quarter;
 const draw=()=>{
 modal(`<div class="quick-sheet-head"><button type="button" class="btn ghost" id="teamEventBack">戻る</button><div><small>選手の選択不要</small><h2>チームスタッツ</h2></div></div><div class="row"><label>対象Q<select id="teamEventQuarter" ${item?'disabled':''}>${Array.from({length:Math.max(1,num(game.quarters||4))},(_,i)=>`<option value="${i+1}" ${i+1===selectedQuarter?'selected':''}>${i+1}Q</option>`).join('')}</select></label><label class="quick-clock-control">残り時間<input type="text" inputmode="numeric" id="teamEventClock" value="${quickClockValue(remainingSeconds)}"><small>例 6:32 → 632</small></label></div><div class="quick-detail-grid"><button type="button" class="quick-detail ${category==='teamTurnover'?'active':''}" data-team-category="teamTurnover">チームTO</button><button type="button" class="quick-detail ${category==='timeout'?'active':''}" data-team-category="timeout">タイムアウト</button></div>${category?`<div class="quick-detail-grid">${Object.entries(category==='teamTurnover'?TEAM_TURNOVERS:TEAM_TIMEOUTS).map(([key,label])=>`<button type="button" class="quick-detail" data-team-event="${key}">${escapeHtml(label)}</button>`).join('')}</div>`:''}`);
 quickModalClass('team-event-modal',false);
 const read=()=>{selectedQuarter=Number($('#teamEventQuarter').value);const parsed=quickParseClock($('#teamEventClock').value,quarterDurationSeconds(game));if(!parsed.valid){toast('残り時間を確認してください');return false}remainingSeconds=parsed.remainingSeconds;return true};
 $('#teamEventBack').onclick=()=>back();
 document.querySelectorAll('[data-team-category]').forEach(b=>b.onclick=()=>{if(!read())return;category=b.dataset.teamCategory;draw()});
 document.querySelectorAll('[data-team-event]').forEach(b=>b.onclick=async()=>{if(!read())return;document.querySelectorAll('[data-team-event],[data-team-category],#teamEventBack').forEach(x=>x.disabled=true);try{
 game=state.games.find(g=>g.id===game.id)||game;const operation=prepareHistoryOperation(game),event={id:item?.eventId||operation.operationId,type:category,statKey:b.dataset.teamEvent,quarter:selectedQuarter,remainingSeconds};
 const result=await saveAssistPlay(game,{kind:'saveTeamEvent',event,edit:Boolean(item),sequence:operation.sequence,createdAt:operation.createdAt},selectedQuarter);
 if(!item)quickSetSession(game,selectedQuarter,{remainingSeconds,undo:{label:'チームスタッツ',run:()=>saveAssistPlay(game,{kind:'delete',eventId:event.id},selectedQuarter)}});
 toast(result.queued?'チームスタッツを端末に保存しました':'チームスタッツを保存しました');
 if(quickSession(game,selectedQuarter).returnToHistory)gameHistoryForm(game.id);else back(selectedQuarter);
 }catch(error){console.error(error);toast(error.message||'チームスタッツの保存に失敗しました');if($('#teamEventClock'))draw()}});
 };draw()
}
function quickStatsForm(gameId,forcedQuarter=null){if(!requireLogin())return;const game=state.games.find(item=>item.id===gameId);if(!game)return;const qCount=Math.max(1,num(game.quarters||4)),view=detailStatsView(game),quarter=Math.min(qCount,Math.max(1,num(forcedQuarter||(view.startsWith('q')?view.replace('q',''):1)))),required=participationRequired(game)&&getGameStatsRegistrationType(game)==='quarter',participation=quarterParticipation(game,quarter),valid=participation.starters?.length===5&&validateQuarterParticipation({...participation,durationSeconds:quarterDurationSeconds(game)}).valid;if(required&&!valid){participationForm(gameId,quarter,'',{statsEntry:true,preferredMode:'quick'});toast(`${quarter}Qの開始5人を設定してください`);return}const session=quickSession(game,quarter),duration=quarterDurationSeconds(game),players=quickPlayers(game,quarter,session.remainingSeconds);modal(`<div class="quick-head"><div><small>${escapeHtml(game.tournament||'R32')}</small><h2>スタッツ登録</h2><p>Q${quarter} vs ${escapeHtml(game.opponent||'')}</p></div><div class="quick-head-actions">${session.returnToHistory?'':'<button type="button" class="btn ghost" id="normalStatsMode">通常入力</button>'}<button type="button" class="btn ghost quick-head-close" data-quick-close>×</button></div></div><label class="quick-clock-control">残り時間<input id="quickClock" type="text" inputmode="numeric" value="${quickClockValue(session.remainingSeconds)}"><small>例 6:32 → 632</small></label><div class="quick-player-grid">${players.map(player=>`<button class="quick-player" data-quick-player="${player.id}"><b>#${escapeHtml(player.number||'-')}</b><span>${escapeHtml(player.name||'')}</span></button>`).join('')}<button type="button" class="quick-player" id="quickTeamStats"><b style="font-size:16px;line-height:1.2">チームスタッツ</b></button></div>${latestHistoryHtml(game)}${session.returnToHistory?'':quarterSyncHtml(game,quarter)}<div class="quick-footer"><button class="btn ghost" id="quickUndo" ${session.undo?'':'disabled'}>1つ戻す</button><button class="btn ghost" id="quickHistory">履歴</button></div>`);quickModalClass('quick-stats-home');const clock=$('#quickClock'),remaining=()=>{const parsed=quickParseClock(clock.value,duration);return parsed.valid?parsed.remainingSeconds:null};clock.oninput=()=>{clock.value=clock.value.replace(/\D/g,'').slice(0,4);const value=remaining();if(value!=null)quickSetSession(game,quarter,{remainingSeconds:value})};if($('#normalStatsMode'))$('#normalStatsMode').onclick=()=>statsEntryForm(gameId,quarter,'normal');$('#quickTeamStats').onclick=()=>{const value=remaining();if(value==null){toast('残り時間を確認してください');return}quickSetSession(game,quarter,{remainingSeconds:value});teamEventForm(game,quarter,value,q=>quickStatsForm(gameId,q||quarter))};document.querySelectorAll('[data-quick-close]').forEach(button=>button.onclick=()=>finishQuarterStats(gameId,quarter));$('#quickHistory').onclick=()=>gameHistoryForm(gameId);bindLatestHistory(game,quarter);bindQuarterSync(game);document.querySelectorAll('[data-quick-player]').forEach(button=>button.onclick=()=>{const value=remaining();if(value==null){toast('残り時間を確認してください');return}quickSetSession(game,quarter,{remainingSeconds:value});quickActionSheet(game,quarter,players.find(item=>item.id===button.dataset.quickPlayer),value)});$('#quickUndo').onclick=async()=>{const current=quickSession(game,quarter);if(!current.undo)return;await current.undo.run();quickSetSession(game,quarter,{undo:null});toast(`${current.undo.label} を取り消しました`);quickStatsForm(gameId,quarter)}}

function statsForm(gameId,forcedQuarter=null){
  if(matchMedia('(max-width: 800px), (orientation: landscape) and (pointer: coarse) and (max-height: 650px) and (max-width: 1100px)').matches&&!window.__r32NormalStatsEntry){quickStatsForm(gameId,forcedQuarter);return}
  if(!requireLogin())return;
  const g=state.games.find(x=>x.id===gameId);
  const shotKeys=['twoPa','twoPm','threePa','threePm'],otherKeys=STAT_KEYS.filter(key=>!shotKeys.includes(key)),mode=getGameStatsRegistrationType(g);
  const existingForGame=state.stats.filter(x=>x.gameId===gameId);
  const allowShotModeChoice=Boolean(g?.id&&num(g.registrationDefaultsVersion)<2&&!hasShotPointData(g,state.stats));
  const qCount=Math.max(1,num(g?.quarters||4));
  const currentView=detailStatsView(g);
  let selectedQuarter=forcedQuarter?Math.min(qCount,Math.max(1,num(forcedQuarter))):(currentView.startsWith('q')?Math.min(qCount,Math.max(1,num(currentView.replace('q','')))):1);
  const requiredQuarter=participationRequired(g)&&mode==='quarter',participation=quarterParticipation(g,selectedQuarter),participationValidation=participation.starters?.length===5?validateQuarterParticipation({...participation,durationSeconds:quarterDurationSeconds(g)}):null;
  if(requiredQuarter&&(!participationValidation||!participationValidation.valid)){modal(`<h2>${selectedQuarter}Q スタッツ入力</h2><div class="card participation-required-notice"><p><b>${selectedQuarter}Qの開始5人を設定してください。</b></p><p class="sub">新規方式試合では、出場管理を完了するまで通常スタッツを登録できません。</p><button type="button" class="btn" id="setupParticipation">出場・交代情報を設定</button><button type="button" class="btn ghost" id="closeModal">閉じる</button></div>`);$('#setupParticipation').onclick=()=>participationForm(gameId,selectedQuarter,'',{statsEntry:true,preferredMode:'normal'});$('#closeModal').onclick=closeModal;return}
  const eligiblePlayerIds=requiredQuarter?(participationValidation.currentPlayers||[]):state.players.map(player=>player.id),eligiblePlayers=requiredQuarter?sortPlayersByCategoryAndNumber(eligiblePlayerIds.map(id=>participationPlayer(g,id))):sortPlayersByCategoryAndNumber(state.players);
  let defaultPid=state.lastPlayerId||'';
  if(defaultPid&&!eligiblePlayers.some(p=>p.id===defaultPid))defaultPid='';
  if(!defaultPid&&existingForGame.some(item=>eligiblePlayerIds.includes(item.playerId)))defaultPid=existingForGame.find(item=>eligiblePlayerIds.includes(item.playerId)).playerId;
  if(!defaultPid&&eligiblePlayers[0])defaultPid=eligiblePlayers[0].id;
  let loadedStat=null,editBaseline=null,loadRevision=0,saving=false;
  const statForPlayer=()=>loadedStat||{};
  const shootingInputGrid=(s={})=>`<div class="form-grid stats-form-grid shooting-number-grid"><label>2PA${numInput('twoPa',s.twoPa)}</label><label>2PM${numInput('twoPm',s.twoPm)}</label><label>3PA${numInput('threePa',s.threePa)}</label><label>3PM${numInput('threePm',s.threePm)}</label></div>`;
  const inputGrid=(s={})=>`<div class="form-grid stats-form-grid"><label>FTA${numInput('fta',s.fta)}</label><label>FTM${numInput('ftm',s.ftm)}</label><label>AST${numInput('ast',s.ast)}</label><label>BLK${numInput('blk',s.blk)}</label><label>パスカット${numInput('passCut',s.passCut)}</label><label>ドリブルカット${numInput('dribbleCut',s.dribbleCut)}</label><label class="wide-mobile">その他STL${numInput('stealOther',s.stealOther)}</label><label class="mobile-row-start">OR${numInput('or',s.or)}</label><label>DR${numInput('dr',s.dr)}</label><label class="mobile-row-start">パスミス${numInput('passMiss',s.passMiss)}</label><label>ドリブルミス${numInput('dribbleMiss',s.dribbleMiss)}</label><label class="mobile-row-start">キャッチミス${numInput('catchMiss',s.catchMiss)}</label><label>バイオレーション${numInput('violation',s.violation)}</label><label class="wide-mobile">その他TO${numInput('otherTo',s.otherTo)}</label><label class="mobile-row-start">FOUL${numInput('pf',s.pf)}</label><label>被FOUL${numInput('fouled',receivedFoulTotal(s))}</label></div>`;
  const targetLabel=mode==='quarter'?`${selectedQuarter}Q スタッツ入力`:'試合スタッツ入力';
  modal(`<h2>${targetLabel}</h2><p class="sub">${g?`vs ${g.opponent||''}｜${g.date||''}｜${g.tournament||''}`:''}</p><p class="sub stats-target-note">対象：${mode==='quarter'?`${selectedQuarter}Q`:'試合'}</p><label>選手<select id="sfPlayer">${eligiblePlayers.map(p=>`<option value="${p.id}" ${p.id===defaultPid?'selected':''}>${escapeHtml(participationPlayerLabel(g,p.id))}</option>`).join('')}</select></label>${latestHistoryHtml(g)}<div id="sfBody"></div><div class="row game-form-actions stats-form-actions"><button class="btn" id="saveStats" disabled>保存</button><button class="btn ghost" id="closeModal">閉じる</button>${mode==='quarter'?`<button type="button" class="btn danger ${requiredQuarter?'':'delete-right'} hidden" id="deleteQuarterStats">このQを削除</button>`:''}${requiredQuarter?'<button type="button" class="btn danger delete-right stats-player-out-button" id="statsPlayerOut">OUT</button>':''}</div>`);
  const normalCard=document.querySelector('#modalRoot .modal>.card'),quickSwitch=document.createElement('div');quickSwitch.className='quick-normal-switch';quickSwitch.innerHTML='<button type="button" class="btn ghost" id="quickStatsMode">クイック入力</button> <button type="button" class="btn ghost" id="normalTeamStats">チームスタッツ</button>';normalCard?.prepend(quickSwitch);$('#quickStatsMode').onclick=()=>quickStatsForm(gameId,selectedQuarter);$('#normalTeamStats').onclick=()=>{if(document.querySelector('#sfBody .stat-dirty')||pendingStatEvents.length){toast('選手スタッツを先に保存してください');return}teamEventForm(g,selectedQuarter,'',q=>statsEntryForm(gameId,q||selectedQuarter,'normal'))};
  let selectedShootingMode='',pendingStatEvents=[];
  window.recordPendingStatEvent=(statKey,delta)=>{if(!STAT_KEYS.includes(statKey))return;if(delta<0){const index=pendingStatEvents.findLastIndex(item=>item.statKey===statKey&&item.delta>0);if(index>=0){pendingStatEvents.splice(index,1);return}}const operation=prepareHistoryOperation(g);pendingStatEvents.push({id:operation.operationId,statKey,delta,sequence:operation.sequence,createdAt:operation.createdAt})};
  const defaultShootingMode=()=>{
    if(hasShotPointData(g,state.stats))return 'detailed';
    if(g?.shotRegistrationMode==='detail')return 'detailed';
    const gameStats=state.stats.filter(item=>item.gameId===gameId);
    return gameStats.some(item=>item.shotInputMode==='detailed'||item.shotTrackingMode==='detailed'||Object.values(item.quarters||{}).some(q=>q?.shotInputMode==='detailed'||q?.shotTrackingMode==='detailed'))?'detailed':'legacy';
  };
  const renderInputs=(preserveMode=false)=>{
    const s=statForPlayer(),q=selectedQuarter,source=mode==='quarter'?(s.quarters?.[quarterKey(q)]||{}):s,base={};
    if(!preserveMode)selectedShootingMode=source.shotInputMode||(source.shotTrackingMode==='detailed'?'detailed':defaultShootingMode());
    const activeKeys=selectedShootingMode==='legacy'?STAT_KEYS:otherKeys;activeKeys.forEach(k=>base[k]=k==='fouled'?receivedFoulTotal(source):num(source[k]));
    const registered=registeredQuarterNumbers(s);
    const modeControl=allowShotModeChoice?`<div class="card shooting-mode-card"><div class="section-title">シュート登録方式</div><div class="seg shooting-mode-seg"><button type="button" class="shooting-mode-btn ${selectedShootingMode==='legacy'?'active':''}" data-shooting-mode="legacy">従来の数値入力</button><button type="button" class="shooting-mode-btn ${selectedShootingMode==='detailed'?'active':''}" data-shooting-mode="detailed">シュートポイント登録</button></div><p class="sub">シュートポイントを1件以上保存すると、以後は新方式に固定されます。</p></div>`:'';
    $('#sfBody').innerHTML=modeControl+(selectedShootingMode==='detailed'?shotManagementHtml(source,mode==='quarter'):shootingInputGrid(source))+inputGrid(source);
    document.querySelectorAll('[data-shooting-mode]').forEach(button=>button.onclick=()=>{selectedShootingMode=button.dataset.shootingMode;renderInputs(true)});
    if(selectedShootingMode==='detailed')bindShotManagement(gameId,$('#sfPlayer').value,mode==='quarter'?q:null,source);
    const outButton=$('#statsPlayerOut');if(outButton)outButton.onclick=()=>{const outgoingId=$('#sfPlayer').value;substitutionForm(g,selectedQuarter,null,event=>{state.lastPlayerId=event?.playerInId||outgoingId;setLastPlayerId(state.lastPlayerId);statsForm(gameId,selectedQuarter)},outgoingId)};
    bindNumberSteppers();setupStatsDirty(base);
    const del=$('#deleteQuarterStats');
    const hasSavedQuarter=mode==='quarter'&&registered.includes(q);
    if(del){
      del.classList.toggle('hidden',!hasSavedQuarter);
      del.onclick=async()=>{const pid=$('#sfPlayer').value,id=`${gameId}_${pid}`,qNum=String(selectedQuarter),qk=quarterKey(qNum);if(!confirm(`この選手の${qNum}Qのスタッツを削除しますか？\nこの操作は元に戻せません。`))return;await setDoc(doc(db,'stats',id),{gameId,playerId:pid,quarters:{[qk]:null},updatedAt:serverTimestamp()},{merge:true});const current=statForPlayer();if(current.quarters)current.quarters[qk]=null;toast('削除しました');load()};
    }
  };
  const saveButton=$('#saveStats'),body=$('#sfBody'),playerSelect=$('#sfPlayer');
  const load=async()=>{
    const revision=++loadRevision,pid=playerSelect.value;
    editBaseline=null;loadedStat=null;pendingStatEvents=[];saveButton.disabled=true;
    body.textContent='既存スタッツを確認中…';
    const del=$('#deleteQuarterStats');if(del)del.classList.add('hidden');
    state.lastPlayerId=pid;setLastPlayerId(pid);
    try{
      const loaded=await loadNormalStats(gameId,pid,mode==='quarter'?selectedQuarter:null);
      if(revision!==loadRevision||!body.isConnected||playerSelect.value!==pid)return;
      if(loaded.baseline.mode!==mode)throw Error(CONFLICT_ERROR);
      loadedStat=loaded.stat;
      renderInputs();
      editBaseline=loaded.baseline;
      saveButton.disabled=false;
    }catch(error){
      if(revision!==loadRevision||!body.isConnected)return;
      editBaseline=null;body.innerHTML='<p role="alert"></p><button type="button" class="btn ghost">最新データを再読込</button>';
      body.querySelector('p').textContent=error.message===CONFLICT_ERROR?CONFLICT_ERROR:LOAD_ERROR;
      body.querySelector('button').onclick=load;
    }
  };
  $('#sfPlayer').onchange=load;bindLatestHistory(g,selectedQuarter);load();
  $('#saveStats').onclick=async()=>{if(saving)return;if(!editBaseline||saveButton.disabled){toast(LOAD_ERROR);return}const pid=$('#sfPlayer').value,id=`${gameId}_${pid}`,stat=statForPlayer(),source=mode==='quarter'?(stat.quarters?.[quarterKey(selectedQuarter)]||{}):stat;const data={gameId,playerId:pid,seasonId:effectiveSeasonId(g,state.selectedSeasonId),updatedAt:serverTimestamp()},activeKeys=selectedShootingMode==='legacy'?STAT_KEYS:otherKeys,hasDetailedShots=Array.isArray(source.shots)&&source.shots.length>0,replacementTotals=selectedShootingMode==='detailed'&&(!allowShotModeChoice||hasDetailedShots)?shotTotals(source.shots||[]):null;let nextSource;if(mode==='quarter'){const q=selectedQuarter,qData={...source,registered:true,quarter:q,shotInputMode:selectedShootingMode,shotTrackingMode:selectedShootingMode,...(replacementTotals||{})};activeKeys.forEach(k=>qData[k]=num($('#'+k).value));qData.shotFouledCount=shotReceivedFoulCount(source.shots||[]);data.quarters={[quarterKey(q)]:qData};nextSource=qData}else{data.quarters=g?.quarters||4;data.shotInputMode=selectedShootingMode;data.shotTrackingMode=selectedShootingMode;if(replacementTotals)Object.assign(data,replacementTotals);data.shotFouledCount=shotReceivedFoulCount(source.shots||[]);activeKeys.forEach(k=>data[k]=num($('#'+k).value));nextSource={...source,...data}}const reconciled=reconcileStatEvents({game:g,player:participationPlayer(g,pid),quarter:mode==='quarter'?selectedQuarter:null,previous:{...source,fouled:receivedFoulTotal(source)},next:nextSource,pending:pendingStatEvents});let saveError=LOAD_ERROR;blurModalEditor();saving=true;saveButton.disabled=true;playerSelect.disabled=true;body.inert=true;const saved=await saveStatsAndReturnToTop({keepFormOpen:mode!=='quarter',save:()=>saveAssistPlay(g,{kind:'reconcileStats',baseline:editBaseline,playerId:pid,quarter:mode==='quarter'?selectedQuarter:null,values:{...(replacementTotals||{}),...Object.fromEntries(activeKeys.map(k=>[k,nextSource[k]])),shotInputMode:selectedShootingMode,shotTrackingMode:selectedShootingMode,shotFouledCount:nextSource.shotFouledCount,...(mode==='quarter'?{registered:true,quarter:selectedQuarter}:{quarters:g.quarters||4})},pending:pendingStatEvents},selectedQuarter),onSuccess:()=>{projectLocalHistory();pendingStatEvents=[];if(mode==='quarter')setDetailStatsView(gameId,`q${selectedQuarter}`);state.lastPlayerId=pid;setLastPlayerId(pid);if(!finishHistoryEdit(g,selectedQuarter)){if(mode==='quarter'){delete window.recordPendingStatEvent;closeModal();showGameTeamStats(gameId,selectedQuarter)}else quickStatsForm(gameId,selectedQuarter)}toast('端末に保存しました。Qを確定してください')},onFailure:error=>{console.error(error);saveError=error.message===CONFLICT_ERROR?CONFLICT_ERROR:LOAD_ERROR;toast(saveError)},schedule:callback=>requestAnimationFrame(callback),scroll:options=>window.scrollTo(options)});saving=false;playerSelect.disabled=false;body.inert=false;if(body.isConnected){if(saved)await load();else{editBaseline=null;body.innerHTML='<p role="alert"></p><button type="button" class="btn ghost">最新データを再読込</button>';body.querySelector('p').textContent=saveError;body.querySelector('button').onclick=load;}}};
  $('#closeModal').onclick=()=>{delete window.recordPendingStatEvent;finishQuarterStats(gameId,selectedQuarter)};
}
async function import2026ShigaMen(){
  if(!requireLogin()||!confirm('滋賀県U15クラブ選手権大会の男子11チーム・大会実績・10試合を登録しますか？'))return;
  const tournament=TOURNAMENT_2026_SHIGA_U15_MEN,existingByName=new Map(),teamByName=new Map();
  for(const team of state.opponentTeams){const key=normalizeImportedTeamName(team.normalizedTeamName||team.teamName),items=existingByName.get(key)||[];items.push(team);existingByName.set(key,items)}
  let created=0,updated=0,resultsCreated=0,resultsUpdated=0,matchesCreated=0,matchesUpdated=0;
  await setDoc(doc(db,'tournaments',tournament.id),{...tournament,updatedAt:serverTimestamp(),createdAt:serverTimestamp()},{merge:true});
  for(let index=0;index<TEAMS_2026_SHIGA_U15_MEN.length;index++){
    const imported=TEAMS_2026_SHIGA_U15_MEN[index],existing=(existingByName.get(imported.normalizedTeamName)||[])[0],id=existing?.id||`${tournament.id}-${String(index+1).padStart(2,'0')}`,current=opponentPlacements(existing),previous=current.find(item=>item.tournamentId===tournament.id&&Number(item.year)===tournament.year);
    const placement={id:`${id}-${tournament.id}`,tournamentId:tournament.id,tournamentName:tournament.name,year:tournament.year,category:tournament.category,prefecture:tournament.prefecture,startDate:tournament.startDate,endDate:tournament.endDate,placement:imported.placementLabel,placementLabel:imported.placementLabel,numericPlacement:imported.placement,placementRank:imported.rank,rankValue:imported.rank,wins:imported.wins,losses:imported.losses,notes:imported.notes,sortOrder:previous?.sortOrder??current.length,sourceType:'officialTournamentPdf',resultConfirmed:true,updatedAt:new Date().toISOString()};
    const placements=previous?current.map(item=>item===previous?{...item,...placement}:item):[...current,{...placement,createdAt:new Date().toISOString()}],rank=calculateOpponentTeamRank(placements),data={teamName:imported.teamName,normalizedTeamName:imported.normalizedTeamName,prefecture:tournament.prefecture,region:tournament.prefecture,category:tournament.category,gender:tournament.gender,teamType:'クラブチーム',year:tournament.year,tournamentPlacements:placements,calculatedRank:rank.rank,calculatedRankScore:rank.score,rankCalculatedAt:serverTimestamp(),sourceTournamentId:tournament.id,updatedAt:serverTimestamp()};
    if(existing)updated++;else{created++;data.createdAt=serverTimestamp()}if(previous)resultsUpdated++;else resultsCreated++;await setDoc(doc(db,'opponentTeams',id),data,{merge:true});const team={id,...existing,...data};existingByName.set(imported.normalizedTeamName,[team]);teamByName.set(imported.teamName,team);
  }
  for(const item of MATCHES_2026_SHIGA_U15_MEN){const id=`${tournament.id}-${encodeURIComponent(item.round)}-${item.matchNumber}`,ref=doc(db,'tournamentGames',id),snapshot=await getDoc(ref),teamA=teamByName.get(item.teamA),teamB=teamByName.get(item.teamB),winner=teamByName.get(item.winner),loser=teamByName.get(item.loser);if(snapshot.exists())matchesUpdated++;else matchesCreated++;await setDoc(ref,{...item,id,tournamentId:tournament.id,tournamentName:tournament.name,teamAId:teamA?.id||null,teamBId:teamB?.id||null,winnerTeamId:winner?.id||null,loserTeamId:loser?.id||null,updatedAt:serverTimestamp(),createdAt:snapshot.exists()?snapshot.data().createdAt||serverTimestamp():serverTimestamp()},{merge:true})}
  modal(`<h2>滋賀県大会登録完了</h2><p>11チーム（新規${created}・既存更新${updated}）、大会成績（新規${resultsCreated}・更新${resultsUpdated}）、試合（新規${matchesCreated}・更新${matchesUpdated}）</p><p>${TEAMS_2026_SHIGA_U15_MEN.map(team=>`${escapeHtml(team.teamName)}：${escapeHtml(team.placementLabel)}（${team.rank}）`).join('<br>')}</p><button class="btn" id="closeModal">閉じる</button>`);$('#closeModal').onclick=closeModal;

  await recalculatePersistedTeamRankAndPower('2026-27',[tournament.prefecture]);
}
async function import2025HyogoJrWinterMen(){
  if(!requireLogin()||!confirm('Jr.ウィンターカップ2025-2026兵庫県予選男子の50チーム・前年度大会成績を登録しますか？'))return;
  const tournament=TOURNAMENT_2025_HYOGO_JR_WINTER_MEN,existingByName=new Map();
  for(const team of state.opponentTeams){const key=normalizeImportedTeamName(team.teamName||team.normalizedTeamName),items=existingByName.get(key)||[];items.push(team);existingByName.set(key,items)}
  for(const pair of HYOGO_OPPONENT_TEAM_MERGES){const targetKey=normalizeImportedTeamName(pair.targetName),sourceKey=normalizeImportedTeamName(pair.sourceName),targets=existingByName.get(targetKey);if(targets?.length)existingByName.set(sourceKey,targets)}
  let created=0,updated=0,resultsCreated=0,resultsUpdated=0;
  await setDoc(doc(db,'tournaments',tournament.id),{...tournament,updatedAt:serverTimestamp(),createdAt:serverTimestamp()},{merge:true});
  for(let index=0;index<TEAMS_2025_HYOGO_JR_WINTER_MEN.length;index++){
    const imported=TEAMS_2025_HYOGO_JR_WINTER_MEN[index],candidates=(existingByName.get(imported.normalizedTeamName)||[]).filter(team=>team.prefecture===tournament.prefecture),existing=candidates.find(team=>!team.ageGroup||team.ageGroup===imported.ageGroup),id=existing?.id||`${tournament.id}-${String(index+1).padStart(2,'0')}`,current=opponentPlacements(existing),previous=current.find(item=>item.tournamentId===tournament.id||item.competitionName===tournament.competitionName),placement={id:`${id}-${tournament.id}`,tournamentId:tournament.id,tournamentName:tournament.shortName,competitionName:tournament.competitionName,competitionType:tournament.competitionType,year:tournament.year,season:tournament.season,prefecture:tournament.prefecture,category:tournament.category,placement:imported.placementLabel,placementLabel:imported.placementLabel,result:imported.result,placementRank:imported.rank,seasonRank:imported.rank,rankValue:imported.rank,generationType:tournament.generationType,sourceType:tournament.sourceType,wins:imported.wins,losses:imported.losses,sortOrder:previous?.sortOrder??current.length,resultConfirmed:true,updatedAt:new Date().toISOString()},placements=previous?current.map(item=>item===previous?{...item,...placement}:item):[...current,{...placement,createdAt:new Date().toISOString()}],rank=calculateSeasonalTeamRank(placements),data={teamName:existing?.teamName||imported.teamName,normalizedTeamName:imported.normalizedTeamName,prefecture:tournament.prefecture,region:tournament.prefecture,category:tournament.category,gender:tournament.gender,ageGroup:imported.ageGroup,clubId:existing?.clubId||imported.clubId,season:tournament.season,generationType:tournament.generationType,tournamentPlacements:placements,seasonRanks:rank.seasonRanks,overallRank:rank.overallRank,overallRankScore:rank.overallScore,overallRankStatus:rank.overallRankStatus,calculatedRank:rank.rank,calculatedRankScore:rank.score,rankCalculatedAt:serverTimestamp(),sourceTournamentId:tournament.id,updatedAt:serverTimestamp()};
    if(existing)updated++;else{created++;data.createdAt=serverTimestamp()}if(previous)resultsUpdated++;else resultsCreated++;await setDoc(doc(db,'opponentTeams',id),data,{merge:true});existingByName.set(imported.normalizedTeamName,[{id,...existing,...data}]);
  }
  modal(`<h2>2025-26兵庫県予選登録完了</h2><p>50チーム（新規${created}・既存更新${updated}）</p><p>大会成績（新規${resultsCreated}・更新${resultsUpdated}）</p><p>現年度記録がないチームは参考ランク（暫定）として保存しました。</p><button class="btn" id="closeModal">閉じる</button>`);$('#closeModal').onclick=closeModal;

  await recalculatePersistedTeamRankAndPower('2026-27',[tournament.prefecture]);
}

const CBG_HYOGO_2026_IMPORT_VERSION='2026-09-30-final-v6';
function cbg2026CandidateNames(team={}){return [team.teamName,team.normalizedTeamName,...(Array.isArray(team.aliases)?team.aliases:[])].filter(Boolean).map(normalizeTeamNameForMatching)}
function findCbg2026ExistingTeam(imported,teams=[]){
  const importedNames=new Set([imported.teamName,...(Array.isArray(imported.aliases)?imported.aliases:[])].filter(Boolean).map(normalizeTeamNameForMatching));
  const matches=teams.filter(team=>{
    if(team.prefecture&&team.prefecture!=='兵庫県')return false;
    if(imported.ageGroup&&team.ageGroup&&String(imported.ageGroup).toUpperCase()!==String(team.ageGroup).toUpperCase())return false;
    return cbg2026CandidateNames(team).some(name=>importedNames.has(name));
  });
  if(matches.length===1)return matches[0];
  const canonical=normalizeTeamNameForMatching(imported.teamName),exact=matches.filter(team=>normalizeTeamNameForMatching(team.teamName)===canonical);
  if(exact.length===1)return exact[0];
  const preferred=matches.filter(team=>team.sourceTournamentId===TOURNAMENT_2026_HYOGO_U15_MEN.id||opponentPlacements(team).some(item=>item.tournamentId===TOURNAMENT_2026_HYOGO_U15_MEN.id));
  return preferred.length===1?preferred[0]:null;
}
async function ensure2026CbgHyogoFinalImport(){
  if(!state.user)return {skipped:true,reason:'not-authenticated'};
  const settingsRef=doc(db,'settings','app'),settingsSnapshot=await getDoc(settingsRef);
  if(settingsSnapshot.data()?.cbgHyogo2026ImportVersion===CBG_HYOGO_2026_IMPORT_VERSION)return {skipped:true,reason:'already-imported'};
  const tournament=TOURNAMENT_2026_CBG_HYOGO_MEN;
  const legacyBadRef=doc(db,'opponentTeams','2026-27-cbg-hyogo-men-18'),legacyBadSnapshot=await getDoc(legacyBadRef);
  if(legacyBadSnapshot.exists()&&normalizeTeamNameForMatching(legacyBadSnapshot.data()?.teamName)==='yukawabasketballclubu15男子')await deleteDoc(legacyBadRef);
  const teamSnapshot=await getDocs(collection(db,'opponentTeams')),workingTeams=teamSnapshot.docs.map(item=>({id:item.id,...item.data()})),savedByImportedName=new Map();
  let created=0,updated=0,placementsCreated=0,placementsUpdated=0;
  await setDoc(doc(db,'tournaments',tournament.id),{...tournament,seasonId:seasonIdForLabel(tournament.season),updatedAt:serverTimestamp(),createdAt:serverTimestamp()},{merge:true});
  for(let index=0;index<TEAMS_2026_CBG_HYOGO_MEN.length;index++){
    const imported=TEAMS_2026_CBG_HYOGO_MEN[index],existing=findCbg2026ExistingTeam(imported,workingTeams),id=existing?.id||`${tournament.id}-${String(index+1).padStart(2,'0')}`;
    const current=opponentPlacements(existing),previousIndex=current.findIndex(item=>item.tournamentId===tournament.id),rankValue=placementLabelToRank(imported.placementLabel);
    const placement={id:`${id}-${tournament.id}`,tournamentId:tournament.id,tournamentName:tournament.name,tournamentType:tournament.type,tournamentLevel:'prefecture',season:tournament.season,seasonId:seasonIdForLabel(tournament.season),generation:tournament.generation,year:tournament.year,prefecture:tournament.prefecture,gender:tournament.gender,category:tournament.category,placement:imported.placementLabel,placementLabel:imported.placementLabel,numericPlacement:imported.numericPlacement??null,placementRank:rankValue,seasonRank:rankValue,rankValue,teamPowerEligible:true,resultConfirmed:true,bracketSeed:imported.bracketSeed,roundEliminated:imported.roundEliminated,source:tournament.source,sourceType:tournament.sourceType,updatedAt:new Date().toISOString()};
    let placements;
    if(previousIndex>=0){placements=current.map((item,itemIndex)=>itemIndex===previousIndex?{...item,...placement}:item);placementsUpdated++}
    else{placements=[...current,{...placement,createdAt:new Date().toISOString()}];placementsCreated++}
    const calculated=calculateSeasonalTeamRank(placements,{currentSeason:'2026-27'}),aliases=[...new Set([...(Array.isArray(existing?.aliases)?existing.aliases:[]),...(Array.isArray(imported.aliases)?imported.aliases:[])])];
    const teamName=existing?.teamName||imported.teamName,data={teamName,normalizedTeamName:normalizeTeamNameForMatching(teamName),aliases,prefecture:existing?.prefecture||tournament.prefecture,region:existing?.region||tournament.prefecture,category:existing?.category||tournament.category,gender:existing?.gender||tournament.gender,teamType:existing?.teamType||imported.teamType||'クラブチーム',ageGroup:existing?.ageGroup||imported.ageGroup||'U15',season:tournament.season,tournamentPlacements:placements,seasonRanks:calculated.seasonRanks,overallRank:calculated.overallRank,overallRankScore:calculated.overallScore,overallRankStatus:calculated.overallRankStatus,calculatedRank:calculated.rank,calculatedRankScore:calculated.score,rankCalculatedAt:serverTimestamp(),sourceTournamentId:tournament.id,updatedAt:serverTimestamp()};
    if(existing)updated++;else{created++;data.createdAt=serverTimestamp()}
    await setDoc(doc(db,'opponentTeams',id),data,{merge:true});
    const saved={id,...existing,...data};const existingIndex=workingTeams.findIndex(team=>team.id===id);if(existingIndex>=0)workingTeams[existingIndex]=saved;else workingTeams.push(saved);
    savedByImportedName.set(normalizeTeamNameForMatching(imported.teamName),saved);
  }
  const tournamentMatches=[...QUARTERFINALS_2026_CBG_HYOGO_MEN,...MATCHES_2026_CBG_HYOGO_FINAL_MEN];
  for(const item of tournamentMatches){
    const teamA=savedByImportedName.get(normalizeTeamNameForMatching(item.teamA)),teamB=savedByImportedName.get(normalizeTeamNameForMatching(item.teamB)),winner=savedByImportedName.get(normalizeTeamNameForMatching(item.winner)),loser=savedByImportedName.get(normalizeTeamNameForMatching(item.loser));
    const id=`${tournament.id}-${String(item.matchNumber).toLowerCase().replace(/[^a-z0-9]+/g,'-')}`,ref=doc(db,'tournamentGames',id),existingMatch=await getDoc(ref);
    await setDoc(ref,{...item,id,tournamentId:tournament.id,tournamentName:tournament.name,teamAId:teamA?.id||null,teamBId:teamB?.id||null,winnerTeamId:winner?.id||null,loserTeamId:loser?.id||null,updatedAt:serverTimestamp(),createdAt:existingMatch.exists()?existingMatch.data().createdAt||serverTimestamp():serverTimestamp()},{merge:true});
  }
  const recalculated=await recalculatePersistedTeamRankAndPower('2026-27',['兵庫県']);
  await setDoc(settingsRef,{cbgHyogo2026ImportVersion:CBG_HYOGO_2026_IMPORT_VERSION,cbgHyogo2026ImportedAt:serverTimestamp(),cbgHyogo2026TournamentId:tournament.id,cbgHyogo2026TeamCount:TEAMS_2026_CBG_HYOGO_MEN.length,updatedAt:serverTimestamp()},{merge:true});
  toast('2026 CBG兵庫県予選の最終結果を反映しました');
  return {created,updated,placementsCreated,placementsUpdated,matches:tournamentMatches.length,recalculated};
}
window.ensure2026CbgHyogoFinalImport=ensure2026CbgHyogoFinalImport;

async function consolidateCbgDuplicates(){
  const teamSnapshot=await getDocs(collection(db,'opponentTeams')),teams=teamSnapshot.docs.map(item=>({id:item.id,...item.data()})),gameSnapshot=await getDocs(collection(db,'games')),games=gameSnapshot.docs.map(item=>({id:item.id,...item.data()})),tournamentSnapshot=await getDocs(collection(db,'tournamentGames')),tournamentGames=tournamentSnapshot.docs.map(item=>({id:item.id,...item.data()})),groups=[{targetName:'BRAVE BIRDS u14',keys:['bravebirdsu14'],ageGroup:'U14'},{targetName:'DIVE basketball academy',keys:['dive','divebasketballacademy'],ageGroup:'U15'},{targetName:'SAKURA PRESS',keys:['sakurapress男子','sakurapress'],ageGroup:'U15'},{targetName:'Wild Wolves',keys:['wildwolvesu-15','wildwolves'],ageGroup:'U15'},{targetName:'Westrick',keys:['westricku15','westricku15basketballclub','westrick'],ageGroup:'U15'}];let removed=0;
  for(const group of groups){const duplicates=teams.filter(team=>team.prefecture==='兵庫県'&&group.keys.includes(normalizeCbgTeamIdentity(team.teamName)));if(duplicates.length<2)continue;const target=duplicates.find(team=>team.teamName===group.targetName&&!team.id.startsWith(TOURNAMENT_2025_CBG_HYOGO_MEN.id))||duplicates.find(team=>!team.id.startsWith(TOURNAMENT_2025_CBG_HYOGO_MEN.id))||duplicates[0],sources=duplicates.filter(team=>team.id!==target.id);let combined=target;for(const source of sources)combined=mergeOpponentTeamRecords(combined,source);const rank=calculateSeasonalTeamRank(combined.tournamentPlacements);delete combined.id;await setDoc(doc(db,'opponentTeams',target.id),{...combined,teamName:group.targetName,normalizedTeamName:normalizeCbgTeamIdentity(group.targetName),ageGroup:group.ageGroup,seasonRanks:rank.seasonRanks,overallRank:rank.overallRank,overallRankScore:rank.overallScore,overallRankStatus:rank.overallRankStatus,calculatedRank:rank.rank,calculatedRankScore:rank.score,rankCalculatedAt:serverTimestamp(),updatedAt:serverTimestamp()},{merge:true});for(const source of sources){for(const game of games){const patch=opponentReferencePatch(game,source,target);if(Object.keys(patch).length)await setDoc(doc(db,'games',game.id),{...patch,updatedAt:serverTimestamp()},{merge:true})}for(const game of tournamentGames){const patch=opponentReferencePatch(game,source,target);if(Object.keys(patch).length)await setDoc(doc(db,'tournamentGames',game.id),{...patch,updatedAt:serverTimestamp()},{merge:true})}await deleteDoc(doc(db,'opponentTeams',source.id));removed++}}
  return removed;
}
async function cleanupCbgDuplicates(){if(!requireLogin()||!confirm('CBG大会登録で生じた表記違い・同名の重複チームを既存IDへ統合しますか？'))return;try{const removed=await consolidateCbgDuplicates();modal(`<h2>CBG重複チーム整理完了</h2><p>削除した重複：${removed}件</p><p>大会成績と試合参照は既存チームへ移行しました。</p><button class="btn" id="closeModal">閉じる</button>`);$('#closeModal').onclick=closeModal}catch(error){console.error(error);modal(`<h2>CBG重複チーム整理エラー</h2><p>${escapeHtml(error?.message||String(error))}</p><button class="btn" id="closeModal">閉じる</button>`);$('#closeModal').onclick=closeModal}}
const OFFICIAL_2026_PREFECTURE_RESULTS=[
  [TOURNAMENT_2026_HYOGO_U15_MEN,TEAMS_2026_HYOGO_U15_MEN],
  [TOURNAMENT_2026_OSAKA_U15_MEN,TEAMS_2026_OSAKA_U15_MEN],
  [TOURNAMENT_2026_NARA_U15_MEN,TEAMS_2026_NARA_U15_MEN],
  [TOURNAMENT_2026_WAKAYAMA_U15_MEN,TEAMS_2026_WAKAYAMA_U15_MEN],
  [TOURNAMENT_2026_SHIGA_U15_MEN,TEAMS_2026_SHIGA_U15_MEN],
  [TOURNAMENT_2026_KYOTO_U15_MEN,TEAMS_2026_KYOTO_U15_MEN]
];
function opponentIdentityNames(team={}){return [team.teamName,team.normalizedTeamName,...(Array.isArray(team.aliases)?team.aliases:[])].map(normalizeImportedTeamName).filter(Boolean)}
function uniqueExistingTeam(imported,teams){const prefectureTournament=OFFICIAL_2026_PREFECTURE_RESULTS.find(([tournament])=>tournament.prefecture===imported.prefecture)?.[0],match=findExistingTournamentTeam(imported,teams,prefectureTournament?.id||'');return match.team}
function corrected2026PrefecturePlacements(team){let placements=opponentPlacements(team),changed=false;for(const [tournament,results] of OFFICIAL_2026_PREFECTURE_RESULTS){const imported=results.find(item=>tournament.prefecture===team.prefecture&&opponentIdentityNames(team).includes(normalizeImportedTeamName(item.teamName)));if(!imported)continue;const index=placements.findIndex(item=>item.tournamentId===tournament.id);if(index<0)continue;const rank=placementLabelToRank(imported.placementLabel),next={...placements[index],tournamentName:tournament.name,tournamentType:tournament.type,tournamentLevel:'prefecture',season:'2026-27',year:2026,placement:imported.placementLabel,placementLabel:imported.placementLabel,numericPlacement:imported.placement??null,placementRank:rank,seasonRank:rank,rankValue:rank,rankMethod:'official-final-placement',updatedAt:new Date().toISOString()};placements=placements.map((item,itemIndex)=>itemIndex===index?next:item);changed=true}return {placements,changed}}
async function syncGameOpponentRanksForTeams(teams=[]){
  if(!teams.length)return {updated:0};
  const snapshot=await getDocs(collection(db,'games')),games=snapshot.docs.map(item=>({id:item.id,...item.data()}));let updated=0;
  for(const game of games){
    const team=resolveOpponentTeam(game,teams);if(!team)continue;
    const latestRank=rankForGame(game,team)||null,savedRank=String(game.opponentRankAtGame||'').trim()||null;
    if(savedRank===latestRank)continue;
    await setDoc(doc(db,'games',game.id),{opponentRankAtGame:latestRank,updatedAt:serverTimestamp()},{merge:true});updated++;
  }
  return {updated};
}
function teamPowerPatch(season,power){
  return {teamPower:power.power,teamPowerBase:power.basePower,prefectureStrengthBonus:0,prefectureStrengthIndex:null,blockTournamentBonus:power.blockBonus,nationalTournamentBonus:power.nationalBonus,upperTournamentPower:power.upperTournamentPower,historicalAchievementBonus:power.historicalAchievementBonus,historicalAchievementRawBonus:power.historicalAchievementRawBonus,historicalAchievementDetails:power.historicalAchievementDetails,teamPowerSeason:season,teamPowerCalculationMethod:power.calculationMethod};
}
function teamCalculationPatch(team,season,rank,power,placements){
  return {tournamentPlacements:placements,seasonRanks:rank.seasonRanks,overallRank:rank.overallRank,overallRankScore:rank.overallScore,overallRankStatus:rank.overallRankStatus,calculatedRank:rank.rank,calculatedRankScore:rank.score,rankCalculationMethod:'highest-prefecture-placement',...teamPowerPatch(season,power)};
}
function teamCalculationChanged(team,patch){return Object.keys(patch).some(key=>comparableOpponentMergeRecord(team?.[key]??null)!==comparableOpponentMergeRecord(patch[key]??null))}
async function recalculateTeamRankAndPower(teams,season='2026-27'){
  const normalizedTeams=teams.map(team=>({...team,tournamentPlacements:normalizeTournamentPlacementRanks(opponentPlacements(team))}));const originalTeams=new Map(teams.map(team=>[team.id,team]));
  const strengths=calculatePrefectureStrengthBonuses(normalizedTeams,{season});let updated=0;const updatedTeams=[];
  for(const team of normalizedTeams){
    const placements=opponentPlacements(team);
    const rank=calculateSeasonalTeamRank(placements,{currentSeason:season}),strength=strengths[team.prefecture]?.bonus||0,power=calculateTeamPower(placements,{season,rank:rank.rank,prefectureStrengthBonus:strength});
    const patch=teamCalculationPatch(team,season,rank,power,placements),persisted={...team,...patch};
    if(teamCalculationChanged(originalTeams.get(team.id)||team,patch)){
      const ref=doc(db,'opponentTeams',team.id);
      const saved=await runTransaction(db,async transaction=>{
        const snapshot=await transaction.get(ref);
        if(!snapshot.exists())return false;
        transaction.update(ref,{...patch,rankCalculatedAt:serverTimestamp(),updatedAt:serverTimestamp()});
        return true;
      });
      if(!saved)continue;
      updated++;
    }
    updatedTeams.push(persisted);
  }
  const gameRanks=await syncGameOpponentRanksForTeams(updatedTeams);
  return {updated,processed:normalizedTeams.length,strengths,gameRanksUpdated:gameRanks.updated};
}
const TEAM_POWER_HISTORY_REFRESH_VERSION='2026-09-17-audit-consistency-v1';
const CURRENT_GAME_RANK_SYNC_VERSION='2026-09-17-audit-consistency-v1';
async function persistedOpponentTeams(){const snapshot=await getDocs(collection(db,'opponentTeams'));return snapshot.docs.map(item=>({id:item.id,...item.data()}))}
async function ensureCurrentGameOpponentRanks(){
  if(!state.user)return {updated:0,skipped:true};
  const settingsRef=doc(db,'settings','app'),settingsSnapshot=await getDoc(settingsRef);
  if(settingsSnapshot.data()?.currentGameRankSyncVersion===CURRENT_GAME_RANK_SYNC_VERSION)return {updated:0,skipped:true};
  const teams=await persistedOpponentTeams(),result=await syncGameOpponentRanksForTeams(teams);
  await setDoc(settingsRef,{currentGameRankSyncVersion:CURRENT_GAME_RANK_SYNC_VERSION,currentGameRankSyncedAt:serverTimestamp(),currentGameRankUpdatedGames:result.updated,updatedAt:serverTimestamp()},{merge:true});
  return result;
}
async function recalculatePersistedTeamRankAndPower(season='2026-27',prefectures=[]){const teams=await persistedOpponentTeams(),targets=Array.isArray(prefectures)&&prefectures.length?teams.filter(team=>prefectures.includes(team.prefecture||team.region)):teams;return recalculateTeamRankAndPower(targets,season)}
async function rebuildConsistencySummaries(games,stats){
  const [existingPlayerSummaries,existingPublicSummaries,playerSeasons]=await Promise.all(['playerSeasonSummaries','publicGameSummaries','playerSeasons'].map(fetchCollectionRows));
  const gameById=new Map(games.map(game=>[game.id,game])),targets=new Map();
  for(const summary of existingPlayerSummaries)if(summary.seasonId&&summary.playerId)targets.set(`${summary.seasonId}__${summary.playerId}`,{seasonId:summary.seasonId,playerId:summary.playerId});
  for(const membership of playerSeasons)if(membership.seasonId&&membership.playerId)targets.set(`${membership.seasonId}__${membership.playerId}`,{seasonId:membership.seasonId,playerId:membership.playerId});
  for(const stat of stats){const game=gameById.get(stat.gameId);if(!game||!stat.playerId)continue;const seasonId=effectiveSeasonId(game);targets.set(`${seasonId}__${stat.playerId}`,{seasonId,playerId:stat.playerId})}
  let playerWritten=0,playerMismatches=0;
  for(const target of targets.values()){
    const expected=buildPlayerSeasonSummary({seasonId:target.seasonId,playerId:target.playerId,games,stats}),id=playerSeasonSummaryId(target.seasonId,target.playerId),ref=doc(db,'playerSeasonSummaries',id);
    await setDoc(ref,{...expected,updatedAt:serverTimestamp()});
    const check=await getDoc(ref);if(!comparePlayerSeasonSummary(expected,check.data()).equal)playerMismatches++;playerWritten++;
  }
  const gameIds=new Set(games.map(game=>game.id));let publicWritten=0,publicDeleted=0;
  for(const game of games){const summary=buildPublicGameSummary({...game,seasonId:effectiveSeasonId(game)},stats.filter(stat=>stat.gameId===game.id));await setDoc(doc(db,'publicGameSummaries',game.id),{...summary,updatedAt:serverTimestamp()},{merge:true});publicWritten++}
  for(const summary of existingPublicSummaries){const gameId=summary.gameId||summary.id;if(gameIds.has(gameId))continue;await deleteDoc(doc(db,'publicGameSummaries',summary.id));publicDeleted++}
  return {playerWritten,playerMismatches,publicWritten,publicDeleted};
}
async function cleanupLegacyStatsSafely(games,stats){
  const gameById=new Map(games.map(game=>[game.id,game])),cleanedStats=[],result={updated:0,legacyNumericPreserved:0,removedNullQuarterKeys:0,removedEmptyOutOfRangeQuarterKeys:0,protectedOutOfRangeQuarterKeys:0};
  for(const stat of stats){
    const plan=planSafeStatQuarterCleanup(stat,gameById.get(stat.gameId)||{});
    if(plan.legacyNumeric)result.legacyNumericPreserved++;
    result.removedNullQuarterKeys+=plan.removedNullQuarterKeys;
    result.removedEmptyOutOfRangeQuarterKeys+=plan.removedEmptyOutOfRangeQuarterKeys;
    result.protectedOutOfRangeQuarterKeys+=plan.protectedOutOfRangeQuarterKeys;
    if(plan.changed){
      await setDoc(doc(db,'stats',stat.id),{quarters:plan.quarters,auditConsistencyMigrationVersion:AUDIT_CONSISTENCY_MIGRATION_VERSION,updatedAt:serverTimestamp()},{mergeFields:['quarters','auditConsistencyMigrationVersion','updatedAt']});
      cleanedStats.push({...stat,quarters:plan.quarters,auditConsistencyMigrationVersion:AUDIT_CONSISTENCY_MIGRATION_VERSION});result.updated++;
    }else cleanedStats.push(stat);
  }
  return {...result,stats:cleanedStats};
}
async function ensureAuditConsistencyMigration(){
  if(!state.user)return {skipped:true};
  const settingsRef=doc(db,'settings','app'),settingsSnapshot=await getDoc(settingsRef);
  if(settingsSnapshot.data()?.auditConsistencyMigrationVersion===AUDIT_CONSISTENCY_MIGRATION_VERSION)return {skipped:true};
  const teams=await persistedOpponentTeams(),teamResult=await recalculateTeamRankAndPower(teams);
  const [games,stats]=await Promise.all(['games','stats'].map(fetchCollectionRows)),statsResult=await cleanupLegacyStatsSafely(games,stats),summaryResult=await rebuildConsistencySummaries(games,statsResult.stats);
  const report={teamUpdates:teamResult.updated,teamsProcessed:teamResult.processed,gameRanksUpdated:teamResult.gameRanksUpdated,statsUpdated:statsResult.updated,legacyNumericStatsPreserved:statsResult.legacyNumericPreserved,removedNullQuarterKeys:statsResult.removedNullQuarterKeys,removedEmptyOutOfRangeQuarterKeys:statsResult.removedEmptyOutOfRangeQuarterKeys,protectedOutOfRangeQuarterKeys:statsResult.protectedOutOfRangeQuarterKeys,playerSummariesWritten:summaryResult.playerWritten,playerSummaryMismatches:summaryResult.playerMismatches,publicSummariesWritten:summaryResult.publicWritten,publicSummariesDeleted:summaryResult.publicDeleted};
  await setDoc(settingsRef,{auditConsistencyMigrationVersion:AUDIT_CONSISTENCY_MIGRATION_VERSION,auditConsistencyMigratedAt:serverTimestamp(),auditConsistencyMigrationReport:report,teamPowerHistoryRefreshVersion:TEAM_POWER_HISTORY_REFRESH_VERSION,currentGameRankSyncVersion:CURRENT_GAME_RANK_SYNC_VERSION,updatedAt:serverTimestamp()},{merge:true});
  console.info('AUDIT_CONSISTENCY_MIGRATION_COMPLETE',report);
  return report;
}
function historicalTeamSplitCandidates(teams=[]){const groups=new Map();for(const team of teams){const ids=new Set(),names=[team.teamName,team.normalizedTeamName,...(Array.isArray(team.aliases)?team.aliases:[])].map(normalizeTeamNameForMatching).filter(Boolean);for(const name of names){const key=`${team.prefecture||''}|${name}`,group=groups.get(key)||new Map();group.set(team.id,team.teamName||team.normalizedTeamName||team.id);groups.set(key,group)}}return [...groups.entries()].filter(([,items])=>items.size>1).map(([key,items])=>({key,teams:[...items.entries()].map(([id,teamName])=>({id,teamName}))}))}
async function ensureHistoricalTeamPowerRefresh(){if(!state.user)return {updated:0,skipped:true};const settingsRef=doc(db,'settings','app'),settingsSnapshot=await getDoc(settingsRef);if(settingsSnapshot.data()?.teamPowerHistoryRefreshVersion===TEAM_POWER_HISTORY_REFRESH_VERSION)return {updated:0,skipped:true};const teams=await persistedOpponentTeams(),splitCandidates=historicalTeamSplitCandidates(teams),result=await recalculateTeamRankAndPower(teams);await setDoc(settingsRef,{teamPowerHistoryRefreshVersion:TEAM_POWER_HISTORY_REFRESH_VERSION,teamPowerHistoryRefreshedAt:serverTimestamp(),teamPowerHistorySplitCandidateCount:splitCandidates.length,updatedAt:serverTimestamp()},{merge:true});if(splitCandidates.length)console.warn('TEAM_POWER_HISTORY_SPLIT_CANDIDATES',splitCandidates);return {...result,splitCandidates}}
const TIERED_TEAM_POWER_VERSION='20261130-v1';
async function refreshTieredTeamPower(season='2026-27'){
  const settings=doc(db,'settings','app');
  const version=`${TIERED_TEAM_POWER_VERSION}:${season}`;
  if((await getDoc(settings)).data()?.tieredTeamPowerVersion===version)return;
  const teams=await getDocsFromServer(collection(db,'opponentTeams'));
  for(let offset=0;offset<teams.docs.length;offset+=100){
    const batch=teams.docs.slice(offset,offset+100);
    await runTransaction(db,async transaction=>{
      const snapshots=await Promise.all(batch.map(team=>transaction.get(team.ref)));
      for(const snapshot of snapshots){
        if(!snapshot.exists())continue;
        const team=snapshot.data();
        const patch=teamPowerPatch(season,calculateTeamPower(opponentPlacements(team),{season}));
        if(teamCalculationChanged(team,patch))transaction.update(snapshot.ref,patch);
      }
    });
  }
  await setDoc(settings,{tieredTeamPowerVersion:version,tieredTeamPowerRefreshedAt:serverTimestamp()},{merge:true});
}
async function recalculateAllSeasonRanks(){if(!requireLogin()||!confirm('全対戦チームを新基準（県大会の最高到達順位＋Team Power）で再計算しますか？'))return;const teams=state.opponentTeams.map(team=>{const corrected=corrected2026PrefecturePlacements(team);return {...team,tournamentPlacements:corrected.placements}}),result=await recalculateTeamRankAndPower(teams);modal(`<h2>ランク・Team Power再計算完了</h2><p>更新チーム：${result.updated}件</p><p>県大会順位は S / A+ / A / B / C / D / E、初戦敗退による例外は廃止しました。Team Powerは1000点満点で、本年度県大会最大700点＋過去3季の大会実績平均最大100点（前年60％・2年前30％・3年前10％）＋本年度上位大会最大200点です。県大会の係数はJWCが1.00、総体・クラブ選手権・CBGが0.90、春季・中学校県選手権が原則0.85です。県大会の新人戦は本年度チームランクには反映し、Team Powerには反映しません。前年実績のみの場合は本年度未評価とし、前年ランクは参考表示します。市地区大会・交流大会は大会記録に残します。</p><button class="btn" id="closeModal">閉じる</button>`);$('#closeModal').onclick=closeModal}
async function apply2026RankingAndKinkiMen(){
  if(!requireLogin()||!confirm('既存の2026年度県大会ランクを新基準へ修正し、近畿大会男子結果を既存チームへ追加しますか？'))return;
  const projected=state.opponentTeams.map(team=>{const corrected=corrected2026PrefecturePlacements(team);return {...team,tournamentPlacements:corrected.placements}}),targets=[];
  for(const imported of TEAMS_2026_KINKI_U15_MEN){const team=uniqueExistingTeam(imported,projected);if(!team){modal(`<h2>近畿大会登録を中止しました</h2><p>${escapeHtml(imported.prefecture)}「${escapeHtml(imported.teamName)}」を既存チームから一意に特定できません。</p><p class="sub">新規チームは作成せず、データ変更前に停止しました。</p><button class="btn" id="closeModal">閉じる</button>`);$('#closeModal').onclick=closeModal;return}targets.push([imported,team])}
  for(const [imported,team] of targets){const current=opponentPlacements(team),previous=current.find(item=>item.tournamentId===TOURNAMENT_2026_KINKI_U15_MEN.id),placement={id:`${team.id}-${TOURNAMENT_2026_KINKI_U15_MEN.id}`,tournamentId:TOURNAMENT_2026_KINKI_U15_MEN.id,tournamentName:TOURNAMENT_2026_KINKI_U15_MEN.name,tournamentType:TOURNAMENT_2026_KINKI_U15_MEN.type,tournamentLevel:'block',season:'2026-27',year:2026,category:'U15男子',gender:'男子',prefecture:imported.prefecture,placement:imported.placementLabel,placementLabel:imported.placementLabel,numericPlacement:imported.placement??null,source:TOURNAMENT_2026_KINKI_U15_MEN.source,sourceType:TOURNAMENT_2026_KINKI_U15_MEN.sourceType,resultConfirmed:true,sortOrder:previous?.sortOrder??current.length,updatedAt:new Date().toISOString()},placements=previous?current.map(item=>item===previous?{...item,...placement}:item):[...current,{...placement,createdAt:new Date().toISOString()}];team.tournamentPlacements=placements}
  await setDoc(doc(db,'tournaments',TOURNAMENT_2026_KINKI_U15_MEN.id),{...TOURNAMENT_2026_KINKI_U15_MEN,updatedAt:serverTimestamp(),createdAt:serverTimestamp()},{merge:true});
  for(const item of MATCHES_2026_KINKI_U15_MEN){const id=`${TOURNAMENT_2026_KINKI_U15_MEN.id}-${item.date}-${item.court}-${item.gameNumber}`,ref=doc(db,'tournamentGames',id),snapshot=await getDoc(ref),teamA=targets.find(([imported])=>imported.teamName===item.teamA)?.[1],teamB=targets.find(([imported])=>imported.teamName===item.teamB)?.[1],winner=item.winner===item.teamA?teamA:teamB,loser=item.loser===item.teamA?teamA:teamB;await setDoc(ref,{...item,id,tournamentId:TOURNAMENT_2026_KINKI_U15_MEN.id,tournamentName:TOURNAMENT_2026_KINKI_U15_MEN.name,teamAId:teamA.id,teamBId:teamB.id,winnerTeamId:winner.id,loserTeamId:loser.id,updatedAt:serverTimestamp(),createdAt:snapshot.exists()?snapshot.data().createdAt||serverTimestamp():serverTimestamp()},{merge:true})}
  const result=await recalculateTeamRankAndPower(projected);modal(`<h2>新ランク・近畿大会登録完了</h2><p>近畿大会：既存9チームへ追記（新規チーム0件）</p><p>試合結果：${MATCHES_2026_KINKI_U15_MEN.length}件</p><p>ランク・Team Power再計算：${result.updated}チーム</p><p>KAGO CLUB 優勝 / T-SMILE 準優勝 / サンシャインズ・B.UNITE ベスト4</p><button class="btn" id="closeModal">閉じる</button>`);$('#closeModal').onclick=closeModal;
}
async function import2025CbgHyogoMen(){
  const normalizeImportedTeamName=normalizeCbgTeamIdentity;
  if(!requireLogin()||!confirm('2025年度 第14回 CBG兵庫県予選大会男子の39チーム・大会成績・試合結果を登録しますか？'))return;
  const tournament=TOURNAMENT_2025_CBG_HYOGO_MEN,existingByName=new Map(),teamByName=new Map();
  for(const team of state.opponentTeams){const key=normalizeImportedTeamName(team.teamName||team.normalizedTeamName),items=existingByName.get(key)||[];items.push(team);existingByName.set(key,items)}
  let created=0,updated=0,resultsCreated=0,resultsUpdated=0,matchesCreated=0,matchesUpdated=0;
  await setDoc(doc(db,'tournaments',tournament.id),{...tournament,updatedAt:serverTimestamp(),createdAt:serverTimestamp()},{merge:true});
  for(let index=0;index<TEAMS_2025_CBG_HYOGO_MEN.length;index++){
    const imported=TEAMS_2025_CBG_HYOGO_MEN[index],canonicalName=CBG_CANONICAL_NAMES.get(imported.teamName)||imported.teamName,key=normalizeImportedTeamName(canonicalName),candidates=(existingByName.get(key)||[]).filter(team=>team.prefecture===tournament.prefecture),existing=candidates.find(team=>(team.ageGroup||'U15')===imported.ageGroup)||candidates.find(team=>!team.ageGroup&&imported.ageGroup==='U15'),id=existing?.id||`${tournament.id}-${String(index+1).padStart(2,'0')}`,current=opponentPlacements(existing),previous=current.find(item=>item.tournamentId===tournament.id||item.competitionId===tournament.competitionId),teamMatches=MATCHES_2025_CBG_HYOGO_MEN.filter(item=>item.teamA===imported.teamName||item.teamB===imported.teamName).map(item=>({matchNumber:item.matchNumber,round:item.round,opponent:item.teamA===imported.teamName?item.teamB:item.teamA,teamScore:item.teamA===imported.teamName?item.teamAScore:item.teamBScore,opponentScore:item.teamA===imported.teamName?item.teamBScore:item.teamAScore,result:item.winner===imported.teamName?'win':item.winByWithdrawal&&item.withdrawnTeam===imported.teamName?'withdrawn':'loss',winByWithdrawal:Boolean(item.winByWithdrawal)})),placement={id:`${id}-${tournament.id}`,tournamentId:tournament.id,competitionId:tournament.competitionId,tournamentName:tournament.shortName,competitionName:tournament.competitionName,competitionType:tournament.competitionType,year:tournament.year,season:tournament.season,prefecture:tournament.prefecture,category:tournament.category,placement:imported.placementLabel,placementLabel:imported.placementLabel,result:imported.result,placementRank:imported.rank,seasonRank:imported.rank,rankValue:imported.rank,generationType:tournament.generationType,sourceType:tournament.sourceType,wins:imported.wins,losses:imported.losses,withdrawn:imported.withdrawn,matches:teamMatches,sortOrder:previous?.sortOrder??current.length,resultConfirmed:true,updatedAt:new Date().toISOString()},placements=previous?current.map(item=>item===previous?{...item,...placement}:item):[...current,{...placement,createdAt:new Date().toISOString()}],rank=calculateSeasonalTeamRank(placements),data={teamName:existing?.teamName||canonicalName,normalizedTeamName:key,aliases:[...new Set([...(existing?.aliases||[]),...(canonicalName===imported.teamName?[]:[imported.teamName])])],prefecture:tournament.prefecture,region:tournament.prefecture,category:tournament.category,gender:tournament.gender,ageGroup:imported.ageGroup,clubId:existing?.clubId||imported.clubId,season:tournament.season,generationType:tournament.generationType,tournamentPlacements:placements,seasonRanks:rank.seasonRanks,overallRank:rank.overallRank,overallRankScore:rank.overallScore,overallRankStatus:rank.overallRankStatus,calculatedRank:rank.rank,calculatedRankScore:rank.score,rankCalculatedAt:serverTimestamp(),sourceTournamentId:tournament.id,updatedAt:serverTimestamp()};
    if(existing)updated++;else{created++;data.createdAt=serverTimestamp()}if(previous)resultsUpdated++;else resultsCreated++;await setDoc(doc(db,'opponentTeams',id),data,{merge:true});const saved={id,...existing,...data};existingByName.set(key,[saved]);teamByName.set(imported.teamName,saved);
  }
  for(const item of MATCHES_2025_CBG_HYOGO_MEN){const id=`${tournament.id}-${String(item.matchNumber).padStart(2,'0')}`,ref=doc(db,'tournamentGames',id),snapshot=await getDoc(ref),teamA=teamByName.get(item.teamA),teamB=teamByName.get(item.teamB),winner=teamByName.get(item.winner),loser=teamByName.get(item.loser);if(snapshot.exists())matchesUpdated++;else matchesCreated++;await setDoc(ref,{...item,id,competitionId:tournament.competitionId,tournamentId:tournament.id,tournamentName:tournament.name,teamAId:teamA?.id||null,teamBId:teamB?.id||null,winnerTeamId:winner?.id||null,loserTeamId:loser?.id||null,updatedAt:serverTimestamp(),createdAt:snapshot.exists()?snapshot.data().createdAt||serverTimestamp():serverTimestamp()},{merge:true})}
  const duplicatesRemoved=await consolidateCbgDuplicates();modal(`<h2>CBG兵庫県予選登録完了</h2><p>39チーム（新規${created}・既存更新${updated}）</p><p>大会成績（新規${resultsCreated}・更新${resultsUpdated}）</p><p>試合結果（新規${matchesCreated}・更新${matchesUpdated}）</p><p>重複チーム統合：${duplicatesRemoved}件</p><p>棄権進出は通常勝利と分離して保存しました。</p><button class="btn" id="closeModal">閉じる</button>`);$('#closeModal').onclick=closeModal;

  await recalculatePersistedTeamRankAndPower('2026-27',[tournament.prefecture]);
}
async function import2026KyotoMen(){
  if(!requireLogin()||!confirm('京都府U15クラブバスケットボール選手権大会の男子16チーム・大会実績・15試合を登録しますか？'))return;
  const tournament=TOURNAMENT_2026_KYOTO_U15_MEN,existingByName=new Map(),teamByName=new Map();
  for(const team of state.opponentTeams){const key=normalizeImportedTeamName(team.teamName||team.normalizedTeamName),items=existingByName.get(key)||[];items.push(team);existingByName.set(key,items)}
  const reviews=[];
  for(const imported of TEAMS_2026_KYOTO_U15_MEN){const candidates=(existingByName.get(imported.normalizedTeamName)||[]).filter(team=>team.prefecture===tournament.prefecture),different=candidates.filter(team=>String(team.teamName||'').trim()!==imported.teamName);if(candidates.length>1||different.length)reviews.push({imported,candidates})}
  if(reviews.length){modal(`<h2>表記揺れ候補の確認が必要です</h2><p>自動登録は行っていません。対戦チームマスタで同一チームか確認し、表記を整理してから再実行してください。</p><p>${reviews.map(item=>`${escapeHtml(item.imported.teamName)} ↔ ${item.candidates.map(team=>escapeHtml(team.teamName||'(名称なし)')).join(' / ')}`).join('<br>')}</p><button class="btn" id="closeModal">閉じる</button>`);$('#closeModal').onclick=closeModal;return}
  let created=0,updated=0,resultsCreated=0,resultsUpdated=0,matchesCreated=0,matchesUpdated=0;
  await setDoc(doc(db,'tournaments',tournament.id),{...tournament,updatedAt:serverTimestamp(),createdAt:serverTimestamp()},{merge:true});
  for(let index=0;index<TEAMS_2026_KYOTO_U15_MEN.length;index++){
    const imported=TEAMS_2026_KYOTO_U15_MEN[index],existing=(existingByName.get(imported.normalizedTeamName)||[]).find(team=>team.prefecture===tournament.prefecture),id=existing?.id||`${tournament.id}-${String(index+1).padStart(2,'0')}`,current=opponentPlacements(existing),previous=current.find(item=>Number(item.year)===tournament.year&&(item.tournamentId===tournament.id||item.tournamentName===tournament.name));
    const placement={id:`${id}-${tournament.id}`,tournamentId:tournament.id,tournamentName:tournament.name,year:tournament.year,category:tournament.category,prefecture:tournament.prefecture,placement:imported.placementLabel,placementLabel:imported.placementLabel,numericPlacement:imported.placement,placementRank:imported.rank,rankValue:imported.rank,sortOrder:previous?.sortOrder??current.length,sourceType:'confirmedTournamentResult',resultConfirmed:true,updatedAt:new Date().toISOString()};
    const placements=previous?current.map(item=>item===previous?{...item,...placement}:item):[...current,{...placement,createdAt:new Date().toISOString()}],rank=calculateOpponentTeamRank(placements),data={teamName:imported.teamName,normalizedTeamName:imported.normalizedTeamName,prefecture:tournament.prefecture,region:tournament.prefecture,category:tournament.category,gender:tournament.gender,teamType:'クラブチーム',year:tournament.year,tournamentPlacements:placements,calculatedRank:rank.rank,calculatedRankScore:rank.score,rankCalculatedAt:serverTimestamp(),sourceTournamentId:tournament.id,updatedAt:serverTimestamp()};
    if(existing)updated++;else{created++;data.createdAt=serverTimestamp()}if(previous)resultsUpdated++;else resultsCreated++;await setDoc(doc(db,'opponentTeams',id),data,{merge:true});const team={id,...existing,...data};existingByName.set(imported.normalizedTeamName,[team]);teamByName.set(imported.teamName,team);
  }
  for(const item of MATCHES_2026_KYOTO_U15_MEN){const id=`${tournament.id}-${encodeURIComponent(item.round)}-${item.matchNumber}`,ref=doc(db,'tournamentGames',id),snapshot=await getDoc(ref),teamA=teamByName.get(item.teamA),teamB=teamByName.get(item.teamB),winner=teamByName.get(item.winner),loser=teamByName.get(item.loser);if(snapshot.exists())matchesUpdated++;else matchesCreated++;await setDoc(ref,{...item,id,tournamentId:tournament.id,tournamentName:tournament.name,teamAId:teamA?.id||null,teamBId:teamB?.id||null,winnerTeamId:winner?.id||null,loserTeamId:loser?.id||null,updatedAt:serverTimestamp(),createdAt:snapshot.exists()?snapshot.data().createdAt||serverTimestamp():serverTimestamp()},{merge:true})}
  modal(`<h2>京都府大会登録完了</h2><p>16チーム（新規${created}・既存更新${updated}）、大会成績（新規${resultsCreated}・更新${resultsUpdated}）、試合（新規${matchesCreated}・更新${matchesUpdated}）</p><p>${TEAMS_2026_KYOTO_U15_MEN.map(team=>`${escapeHtml(team.teamName)}：${escapeHtml(team.placementLabel)}（${team.rank}）`).join('<br>')}</p><button class="btn" id="closeModal">閉じる</button>`);$('#closeModal').onclick=closeModal;

  await recalculatePersistedTeamRankAndPower('2026-27',[tournament.prefecture]);
}
function build2025OsakaJrWinterCupDryRun(){const tournament=TOURNAMENT_2025_OSAKA_JR_WINTER_CUP_MEN;return TEAMS_2025_OSAKA_JR_WINTER_CUP_MEN.map(imported=>{const match=findImportedTeamMatch(imported.teamName,tournament.category,state.opponentTeams);return {imported,match,log:{PDFチーム名:imported.teamName,正規化名称:normalizeTeamNameForMatching(imported.teamName),判定カテゴリ:tournament.category,既存チームID:match.team?.id||'',既存チーム名:match.team?.teamName||'',判定結果:match.result,大会成績:imported.placementLabel,勝利数:imported.wins,敗戦数:imported.losses,R32大会ランク:imported.rank,候補:match.candidates.map(team=>`${team.id}:${team.teamName}:${team.category||'未設定'}`).join(' / ')}}})}
function dryRun2025OsakaJrWinterCupMen(){if(!requireLogin())return [];const rows=build2025OsakaJrWinterCupDryRun();console.table(rows.map(row=>row.log));const counts=rows.reduce((result,row)=>({...result,[row.match.result]:(result[row.match.result]||0)+1}),{});modal(`<h2>大阪府Jr.ウィンターカップ2025 Dry Run</h2><p>全${rows.length}チーム / EXACT_MATCH ${counts.EXACT_MATCH||0} / NORMALIZED_MATCH ${counts.NORMALIZED_MATCH||0} / U15_BASE_NAME_MATCH ${counts.U15_BASE_NAME_MATCH||0} / NEW_TEAM ${counts.NEW_TEAM||0} / AMBIGUOUS ${counts.AMBIGUOUS||0}</p><div class="grid">${rows.map(({log})=>`<p>${escapeHtml(log.PDFチーム名)}<br><span class="sub">${escapeHtml(log.判定結果)} / ${escapeHtml(log.大会成績)} / ${log.勝利数}勝${log.敗戦数}敗 / ${escapeHtml(log.R32大会ランク)}${log.既存チーム名?`<br>${escapeHtml(log.既存チームID)} ${escapeHtml(log.既存チーム名)}`:''}${log.候補?`<br>${escapeHtml(log.候補)}`:''}</span></p>`).join('')}</div><button class="btn" id="closeModal">閉じる</button>`);$('#closeModal').onclick=closeModal;return rows}
async function run2025OsakaJrWinterCupMenImport(){if(!requireLogin())return;const tournament=TOURNAMENT_2025_OSAKA_JR_WINTER_CUP_MEN,rows=build2025OsakaJrWinterCupDryRun(),seasonId=seasonIdForLabel(tournament.season);console.table(rows.map(row=>row.log));let created=0,updated=0,baseNameMatches=0,resultsCreated=0,resultsUpdated=0,ambiguous=0;await setDoc(doc(db,'tournaments',tournament.id),{...tournament,seasonId,updatedAt:serverTimestamp(),createdAt:serverTimestamp()},{merge:true});for(let index=0;index<rows.length;index++){const {imported,match}=rows[index];if(match.result==='AMBIGUOUS'){ambiguous++;console.warn('AMBIGUOUS_TEAM_MATCH',{importedTeamName:imported.teamName,candidates:match.candidates.map(team=>({id:team.id,teamName:team.teamName,category:team.category||null}))});continue}const existing=match.team,id=existing?.id||`${tournament.id}-${String(index+1).padStart(2,'0')}`,current=opponentPlacements(existing),tournamentKey=normalizeTournamentNameForMatching(tournament.name),previous=current.find(item=>item.tournamentId===tournament.id||(String(item.season||'')===tournament.season&&normalizeTournamentNameForMatching(item.tournamentName)===tournamentKey&&String(item.gender||tournament.gender)===tournament.gender&&String(item.category||tournament.category)===tournament.category)),placement={id:`${id}-${tournament.id}`,tournamentId:tournament.id,tournamentName:tournament.name,tournamentType:tournament.type,season:tournament.season,seasonId,generation:tournament.generation,year:tournament.year,prefecture:tournament.prefecture,gender:tournament.gender,category:tournament.category,placement:imported.placementLabel,placementLabel:imported.placementLabel,numericPlacement:imported.placement,placementRank:imported.rank,seasonRank:imported.rank,rankValue:imported.rank,wins:imported.wins,losses:imported.losses,source:tournament.source,sourceType:tournament.sourceType,resultConfirmed:true,sortOrder:previous?.sortOrder??current.length,updatedAt:new Date().toISOString()},placements=previous?current.map(item=>item===previous?{...item,...placement}:item):[...current,{...placement,createdAt:new Date().toISOString()}],rank=calculateSeasonalTeamRank(placements),aliases=[...new Set([...(Array.isArray(existing?.aliases)?existing.aliases:[]),imported.teamName])],teamSeasonData={...(existing?.teamSeasonData||{}),[seasonId]:{seasonId,season:tournament.season,...rank.seasonRanks[tournament.season]}} ,data={teamName:existing?.teamName||imported.teamName,normalizedTeamName:normalizeTeamNameForMatching(existing?.teamName||imported.teamName),aliases,prefecture:existing?.prefecture||tournament.prefecture,region:existing?.region||tournament.prefecture,category:existing?.category||tournament.category,gender:existing?.gender||tournament.gender,season:tournament.season,tournamentPlacements:placements,seasonRanks:rank.seasonRanks,teamSeasonData,overallRank:rank.overallRank,overallRankScore:rank.overallScore,overallRankStatus:rank.overallRankStatus,calculatedRank:rank.rank,calculatedRankScore:rank.score,rankCalculatedAt:serverTimestamp(),sourceTournamentId:tournament.id,updatedAt:serverTimestamp()};if(existing){updated++;if(match.result==='U15_BASE_NAME_MATCH')baseNameMatches++}else{created++;data.createdAt=serverTimestamp()}if(previous)resultsUpdated++;else resultsCreated++;await setDoc(doc(db,'opponentTeams',id),data,{merge:true});const progress=$('#osakaImportProgress');if(progress)progress.textContent=`${index+1} / ${rows.length}チームを処理済み`}modal(`<h2>大阪府Jr.ウィンターカップ2025 登録完了</h2><div class="grid"><p>新規作成チーム数：${created}</p><p>既存チーム統合数：${updated}</p><p>U15表記なし既存チームへの統合数：${baseNameMatches}</p><p>大会記録新規登録数：${resultsCreated}</p><p>大会記録更新数：${resultsUpdated}</p><p>曖昧判定数：${ambiguous}</p></div><p>優勝：REDFORCES<br>準優勝：KAGO CLUB</p><button class="btn" id="closeModal">閉じる</button>`);$('#closeModal').onclick=closeModal
  await recalculatePersistedTeamRankAndPower('2026-27',[tournament.prefecture]);
}
async function import2025OsakaJrWinterCupMen(){if(!requireLogin())return;modal('<h2>大阪府Jr.ウィンターカップ2025 登録中</h2><p id="osakaImportProgress">大会情報を確認しています…</p><p class="sub">83チームを順番に処理します。この画面を閉じずにお待ちください。</p>');try{await run2025OsakaJrWinterCupMenImport()}catch(error){console.error('OSAKA_JR_WINTER_CUP_IMPORT_FAILED',error);modal(`<h2>大阪府大会の登録に失敗しました</h2><p>${escapeHtml(error?.message||String(error))}</p><p class="sub">登録済みの項目は再実行時に更新され、重複しません。</p><button class="btn" id="closeModal">閉じる</button>`);$('#closeModal').onclick=closeModal}}

function osakaHistoryCandidateLabel(candidate){
  const pct=Math.round((Number(candidate.score)||0)*100),team=candidate.team;
  return `${team.teamName||'(名称なし)'} / ${team.category||'カテゴリ未設定'} / 類似度${pct}%`;
}
async function register2025OsakaHistoricalTournament(tournament,importedTeams,decisions,baseTeams){
  const freshTournamentSnapshot=await getDocs(collection(db,'tournaments')),freshTournaments=freshTournamentSnapshot.docs.map(item=>({id:item.id,...item.data()}));
  const duplicateTournament=findDuplicateHistoricalTournament(tournament,freshTournaments);
  if(duplicateTournament)throw new Error(`同じ大会はすでに登録済みです：${duplicateTournament.name||duplicateTournament.id}`);
  const seasonId=seasonIdForLabel(tournament.season),workingTeams=[...baseTeams];
  let created=0,updated=0,resultsCreated=0,resultsSkipped=0;
  await setDoc(doc(db,'tournaments',tournament.id),{...tournament,seasonId,updatedAt:serverTimestamp(),createdAt:serverTimestamp()});
  for(let index=0;index<importedTeams.length;index++){
    const imported=importedTeams[index],selectedId=decisions.get(index)||'',existing=selectedId?workingTeams.find(team=>team.id===selectedId):null,id=existing?.id||`${tournament.id}-${String(index+1).padStart(2,'0')}`,current=opponentPlacements(existing);
    if(findExistingHistoricalPlacement(current,tournament)){resultsSkipped++;continue}
    const placement={id:`${id}-${tournament.id}`,tournamentId:tournament.id,tournamentName:tournament.name,tournamentType:tournament.type,tournamentLevel:tournament.tournamentLevel||'prefecture',season:tournament.season,seasonId,generation:tournament.generation,year:tournament.year,prefecture:tournament.prefecture,gender:tournament.gender,category:tournament.category,placement:imported.placementLabel,placementLabel:imported.placementLabel,placementRank:imported.rank,seasonRank:imported.rank,rankValue:imported.rank,teamPowerEligible:tournament.teamPowerEligible!==false&&imported.teamPowerEligible!==false,parentTournamentId:tournament.parentTournamentId||null,competitionStage:tournament.competitionStage||null,source:tournament.source,sourceType:tournament.sourceType,resultConfirmed:true,sortOrder:current.length,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()};
    const placements=[...current,placement],rank=calculateSeasonalTeamRank(placements),aliases=[...new Set([...(Array.isArray(existing?.aliases)?existing.aliases:[]),imported.teamName,...(Array.isArray(imported.aliases)?imported.aliases:[])])],teamName=existing?.teamName||imported.teamName,data={teamName,normalizedTeamName:normalizeTeamNameForMatching(teamName),aliases,prefecture:existing?.prefecture||tournament.prefecture,region:existing?.region||tournament.prefecture,category:existing?.category||tournament.category,gender:existing?.gender||tournament.gender,teamType:existing?.teamType||imported.teamType||(/中学校|中学総体|中学校総体|中学校新人/u.test(`${tournament.name||''} ${tournament.type||''} ${imported.teamName||''}`)?'中学校':'クラブチーム'),ageGroup:existing?.ageGroup||imported.ageGroup||tournament.category,season:tournament.season,tournamentPlacements:placements,seasonRanks:rank.seasonRanks,overallRank:rank.overallRank,overallRankScore:rank.overallScore,overallRankStatus:rank.overallRankStatus,calculatedRank:rank.rank,calculatedRankScore:rank.score,rankCalculatedAt:serverTimestamp(),sourceTournamentId:tournament.id,updatedAt:serverTimestamp()};
    if(existing)updated++;else{created++;data.createdAt=serverTimestamp()}
    resultsCreated++;await setDoc(doc(db,'opponentTeams',id),data,{merge:true});
    const saved={id,...existing,...data};const oldIndex=workingTeams.findIndex(team=>team.id===id);if(oldIndex>=0)workingTeams[oldIndex]=saved;else workingTeams.push(saved);
  }
  await recalculatePersistedTeamRankAndPower('2026-27',[tournament.prefecture]);
  modal(`<h2>${escapeHtml(tournament.shortName||tournament.name)} 登録完了</h2><p>参加チーム：${importedTeams.length}</p><p>新規チーム：${created} / 既存チームへ統合：${updated}</p><p>大会実績追加：${resultsCreated} / 同一大会実績スキップ：${resultsSkipped}</p><p class="sub">類似名は指定された選択結果だけを統合しました。</p><button class="btn" id="closeModal">閉じる</button>`);$('#closeModal').onclick=closeModal;
}
async function prepare2025OsakaHistoricalImport(tournament,importedTeams){
  if(!requireLogin())return;
  const [teamSnapshot,tournamentSnapshot]=await Promise.all([getDocs(collection(db,'opponentTeams')),getDocs(collection(db,'tournaments'))]),allTeams=teamSnapshot.docs.map(item=>({id:item.id,...item.data()})),existingTournaments=tournamentSnapshot.docs.map(item=>({id:item.id,...item.data()}));
  const duplicateTournament=findDuplicateHistoricalTournament(tournament,existingTournaments),placementDuplicate=allTeams.find(team=>findExistingHistoricalPlacement(opponentPlacements(team),tournament)),resultSetDuplicate=findDuplicateHistoricalResultSet(importedTeams,tournament,allTeams);
  if(duplicateTournament||placementDuplicate||resultSetDuplicate){
    const evidence=duplicateTournament?.name||placementDuplicate?.tournamentPlacements?.find(item=>findExistingHistoricalPlacement([item],tournament))?.tournamentName||resultSetDuplicate?.tournamentName||resultSetDuplicate?.tournamentId||tournament.name;
    modal(`<h2>登録済み大会の可能性があります</h2><p>${escapeHtml(evidence||tournament.name)}</p><p class="sub">大会名または上位結果構成が既存データと一致しました。同じ大会結果の重複を避けるため、今回は何も書き込みません。</p><button class="btn" id="closeModal">閉じる</button>`);$('#closeModal').onclick=closeModal;return;
  }
  const decisions=new Map(),reviews=[];
  importedTeams.forEach((imported,index)=>{
    const candidates=findSimilarHistoricalTeamCandidates(imported,tournament,allTeams),exact=candidates.filter(candidate=>normalizeTeamNameForMatching(candidate.team.teamName)===normalizeTeamNameForMatching(imported.teamName));
    if(exact.length===1)decisions.set(index,exact[0].team.id);
    else if(candidates.length)reviews.push({index,imported,candidates});
  });
  if(!reviews.length){await register2025OsakaHistoricalTournament(tournament,importedTeams,decisions,allTeams);return}
  modal(`<h2>類似チーム名を確認</h2><p>${escapeHtml(tournament.shortName||tournament.name)}</p><p class="sub">各チームごとに既存チームへ統合するか、別チームとして登録するか選択してください。未選択では登録できません。</p><div class="grid">${reviews.map(review=>`<label><b>${escapeHtml(review.imported.teamName)}</b><select id="osakaHistoryDecision${review.index}"><option value="">選択してください</option>${review.candidates.map(candidate=>`<option value="${escapeHtml(candidate.team.id)}">統合：${escapeHtml(osakaHistoryCandidateLabel(candidate))}</option>`).join('')}<option value="__NEW__">別チームとして新規登録</option></select></label>`).join('')}</div><div class="row"><button class="btn" id="confirmOsakaHistoryImport">選択内容で登録</button><button class="btn ghost" id="closeModal">中止</button></div>`);
  $('#closeModal').onclick=closeModal;$('#confirmOsakaHistoryImport').onclick=async()=>{
    for(const review of reviews){const value=$(`#osakaHistoryDecision${review.index}`)?.value||'';if(!value){toast('すべての類似チームを選択してください');return}if(value!=='__NEW__')decisions.set(review.index,value)}
    modal(`<h2>${escapeHtml(tournament.shortName||tournament.name)} 登録中</h2><p>大会実績を書き込んでいます…</p>`);
    try{await register2025OsakaHistoricalTournament(tournament,importedTeams,decisions,allTeams)}catch(error){console.error('OSAKA_HISTORY_IMPORT_FAILED',error);modal(`<h2>登録に失敗しました</h2><p>${escapeHtml(error?.message||String(error))}</p><button class="btn" id="closeModal">閉じる</button>`);$('#closeModal').onclick=closeModal}
  };
}
window.import2025OsakaClubCupMen=()=>prepare2025OsakaHistoricalImport(TOURNAMENT_2025_OSAKA_CLUB_CUP_MEN,TEAMS_2025_OSAKA_CLUB_CUP_MEN);
window.import2025OsakaJuniorChampionshipMen=()=>prepare2025OsakaHistoricalImport(TOURNAMENT_2025_OSAKA_JUNIOR_CHAMPIONSHIP_MEN,TEAMS_2025_OSAKA_JUNIOR_CHAMPIONSHIP_MEN);
window.import2025HyogoJhsSoutaiMen=()=>prepare2025OsakaHistoricalImport(TOURNAMENT_2025_HYOGO_JHS_SOUTAI_MEN,TEAMS_2025_HYOGO_JHS_SOUTAI_MEN);
window.import2025HyogoJhsRookiesMen=()=>prepare2025OsakaHistoricalImport(TOURNAMENT_2025_HYOGO_JHS_ROOKIES_MEN,TEAMS_2025_HYOGO_JHS_ROOKIES_MEN);
window.import2026HyogoJhsSoutaiMen=()=>prepare2025OsakaHistoricalImport(TOURNAMENT_2026_HYOGO_JHS_SOUTAI_MEN,TEAMS_2026_HYOGO_JHS_SOUTAI_MEN);
const WAKAYAMA_HISTORY_IMPORTS=[
  {tournament:TOURNAMENT_2025_WAKAYAMA_JHS_CHAMPIONSHIP_MEN,teams:TEAMS_2025_WAKAYAMA_JHS_CHAMPIONSHIP_MEN},
  {tournament:TOURNAMENT_2025_WAKAYAMA_JHS_SOUTAI_MEN,teams:TEAMS_2025_WAKAYAMA_JHS_SOUTAI_MEN},
  {tournament:TOURNAMENT_2025_WAKAYAMA_JHS_ROOKIES_MEN,teams:TEAMS_2025_WAKAYAMA_JHS_ROOKIES_MEN},
  {tournament:TOURNAMENT_2025_WAKAYAMA_JR_WINTER_MEN,teams:TEAMS_2025_WAKAYAMA_JR_WINTER_MEN},
  {tournament:TOURNAMENT_2025_WAKAYAMA_JUNIOR_CLUB_MEN,teams:TEAMS_2025_WAKAYAMA_JUNIOR_CLUB_MEN},
  {tournament:{...TOURNAMENT_2026_WAKAYAMA_U15_MEN,season:'2026-27',generation:'2026-27',tournamentLevel:'prefecture'},teams:TEAMS_2026_WAKAYAMA_U15_MEN.map(team=>({...team,aliases:[],teamType:'クラブチーム',ageGroup:'U15'}))},
  {tournament:TOURNAMENT_2026_WAKAYAMA_JHS_CHAMPIONSHIP_MEN,teams:TEAMS_2026_WAKAYAMA_JHS_CHAMPIONSHIP_MEN},
  {tournament:TOURNAMENT_2026_WAKAYAMA_JHS_SOUTAI_MEN,teams:TEAMS_2026_WAKAYAMA_JHS_SOUTAI_MEN}
];
window.openWakayamaHistoryImportMenu=async()=>{
  if(!requireLogin())return;
  const snapshot=await getDocs(collection(db,'tournaments')),registered=snapshot.docs.map(item=>({id:item.id,...item.data()}));
  const missing=WAKAYAMA_HISTORY_IMPORTS.filter(entry=>!findDuplicateHistoricalTournament(entry.tournament,registered));
  if(!missing.length){
    modal('<h2>和歌山県大会</h2><p>確認対象の2025・2026年度男子U15大会はすべて登録済みです。</p><button class="btn" id="closeModal">閉じる</button>');
    $('#closeModal').onclick=closeModal;return;
  }
  modal(`<h2>和歌山県大会を登録</h2><p class="sub">未登録大会だけを表示しています。類似チーム名がある場合は、次の画面で統合するか別チームとして登録するか選択できます。</p><div class="grid">${missing.map((entry,index)=>`<button class="btn" data-wakayama-import="${index}">${escapeHtml(entry.tournament.shortName||entry.tournament.name)}</button>`).join('')}</div><button class="btn ghost" id="closeModal">閉じる</button>`);
  document.querySelectorAll('[data-wakayama-import]').forEach(button=>button.onclick=async()=>{
    const entry=missing[Number(button.dataset.wakayamaImport)];
    closeModal();
    await prepare2025OsakaHistoricalImport(entry.tournament,entry.teams);
  });
  $('#closeModal').onclick=closeModal;
};


const NARA_HISTORY_IMPORTS=[
  {tournament:TOURNAMENT_2025_NARA_JHS_CHAMPIONSHIP_MEN,teams:TEAMS_2025_NARA_JHS_CHAMPIONSHIP_MEN},
  {tournament:TOURNAMENT_2025_NARA_JHS_SOUTAI_MEN,teams:TEAMS_2025_NARA_JHS_SOUTAI_MEN},
  {tournament:TOURNAMENT_2025_NARA_JHS_ROOKIES_MEN,teams:TEAMS_2025_NARA_JHS_ROOKIES_MEN},
  {tournament:TOURNAMENT_2025_NARA_JR_WINTER_MEN,teams:TEAMS_2025_NARA_JR_WINTER_MEN},
  {tournament:TOURNAMENT_2025_NARA_CLUB_CHAMPIONSHIP_MEN,teams:TEAMS_2025_NARA_CLUB_CHAMPIONSHIP_MEN},
  {tournament:{...TOURNAMENT_2026_NARA_U15_MEN,season:'2026-27',generation:'2026-27',tournamentLevel:'prefecture',gender:'男子'},teams:TEAMS_2026_NARA_U15_MEN.map(team=>({...team,rank:placementLabelToRank(team.placementLabel),aliases:team.teamName==='PIRATES'?['PIRATES U15','Pirates U15']:[],teamType:'クラブチーム',ageGroup:'U15'}))},
  {tournament:TOURNAMENT_2026_NARA_JHS_SOUTAI_MEN,teams:TEAMS_2026_NARA_JHS_SOUTAI_MEN}
];
window.openNaraHistoryImportMenu=async()=>{
  if(!requireLogin())return;
  const snapshot=await getDocs(collection(db,'tournaments')),registered=snapshot.docs.map(item=>({id:item.id,...item.data()}));
  const missing=NARA_HISTORY_IMPORTS.filter(entry=>!findDuplicateHistoricalTournament(entry.tournament,registered));
  if(!missing.length){
    modal('<h2>奈良県大会</h2><p>確認対象の2025・2026年度男子U15大会はすべて登録済みです。</p><button class="btn" id="closeModal">閉じる</button>');
    $('#closeModal').onclick=closeModal;return;
  }
  modal(`<h2>奈良県大会を登録</h2><p class="sub">未登録大会だけを表示しています。既存大会と同一結果が検出された場合は書き込みません。類似チーム名がある場合は、次の画面で統合するか別チームとして登録するか選択できます。</p><div class="grid">${missing.map((entry,index)=>`<button class="btn" data-nara-import="${index}">${escapeHtml(entry.tournament.shortName||entry.tournament.name)}</button>`).join('')}</div><button class="btn ghost" id="closeModal">閉じる</button>`);
  document.querySelectorAll('[data-nara-import]').forEach(button=>button.onclick=async()=>{
    const entry=missing[Number(button.dataset.naraImport)];
    closeModal();
    await prepare2025OsakaHistoricalImport(entry.tournament,entry.teams);
  });
  $('#closeModal').onclick=closeModal;
};


const SHIGA_HISTORY_IMPORTS=[
  {tournament:TOURNAMENT_2025_SHIGA_JHS_SPRING_ZONES_MEN,teams:TEAMS_2025_SHIGA_JHS_SPRING_ZONES_MEN},
  {tournament:TOURNAMENT_2025_SHIGA_JHS_SOUTAI_MEN,teams:TEAMS_2025_SHIGA_JHS_SOUTAI_MEN},
  {tournament:TOURNAMENT_2025_SHIGA_JHS_ROOKIES_ZONES_MEN,teams:TEAMS_2025_SHIGA_JHS_ROOKIES_ZONES_MEN},
  {tournament:TOURNAMENT_2025_SHIGA_U15_CHAMPIONSHIP_MEN,teams:TEAMS_2025_SHIGA_U15_CHAMPIONSHIP_MEN},
  {tournament:TOURNAMENT_2025_SHIGA_JUNIOR_CHAMPIONSHIP_MEN,teams:TEAMS_2025_SHIGA_JUNIOR_CHAMPIONSHIP_MEN},
  {tournament:{...TOURNAMENT_2026_SHIGA_U15_MEN,season:'2026-27',generation:'2026-27',category:'U15',tournamentLevel:'prefecture',teamPowerEligible:true},teams:TEAMS_2026_SHIGA_U15_MEN.map(team=>({...team,aliases:team.teamName==='滋賀レイクスU15Next'?['滋賀レイクスU15 Next','滋賀レイクス U15 Next']:[],teamType:'クラブチーム',ageGroup:'U15'}))},
  {tournament:TOURNAMENT_2026_SHIGA_JHS_SPRING_ZONES_MEN,teams:TEAMS_2026_SHIGA_JHS_SPRING_ZONES_MEN},
  {tournament:TOURNAMENT_2026_SHIGA_JHS_SOUTAI_MEN,teams:TEAMS_2026_SHIGA_JHS_SOUTAI_MEN}
];
window.openShigaHistoryImportMenu=async()=>{
  if(!requireLogin())return;
  const snapshot=await getDocs(collection(db,'tournaments')),registered=snapshot.docs.map(item=>({id:item.id,...item.data()}));
  const missing=SHIGA_HISTORY_IMPORTS.filter(entry=>!findDuplicateHistoricalTournament(entry.tournament,registered));
  if(!missing.length){
    modal('<h2>滋賀県大会</h2><p>確認対象の2025・2026年度男子U15大会・予選はすべて登録済みです。</p><button class="btn" id="closeModal">閉じる</button>');
    $('#closeModal').onclick=closeModal;return;
  }
  modal(`<h2>滋賀県大会を登録</h2><p class="sub">未登録大会だけを表示しています。同じ大会結果は重複登録しません。類似チーム名がある場合は、次の画面で統合するか別チームとして登録するか選択できます。ゾーン・ブロック予選は履歴には残しますが、ランク・Team Powerには加算しません。</p><div class="grid">${missing.map((entry,index)=>`<button class="btn" data-shiga-import="${index}">${escapeHtml(entry.tournament.shortName||entry.tournament.name)}${entry.tournament.teamPowerEligible===false?'（予選・評価対象外）':''}</button>`).join('')}</div><button class="btn ghost" id="closeModal">閉じる</button>`);
  document.querySelectorAll('[data-shiga-import]').forEach(button=>button.onclick=async()=>{
    const entry=missing[Number(button.dataset.shigaImport)];
    closeModal();
    await prepare2025OsakaHistoricalImport(entry.tournament,entry.teams);
  });
  $('#closeModal').onclick=closeModal;
};


const KYOTO_HISTORY_IMPORTS=[
  {tournament:TOURNAMENT_2025_KYOTO_JHS_SOUTAI_MEN,teams:TEAMS_2025_KYOTO_JHS_SOUTAI_MEN},
  {tournament:TOURNAMENT_2025_KYOTO_JR_WINTER_MEN,teams:TEAMS_2025_KYOTO_JR_WINTER_MEN},
  {tournament:TOURNAMENT_2025_KYOTO_ROOKIES_SCHOOL_QUALIFIER_MEN,teams:TEAMS_2025_KYOTO_ROOKIES_SCHOOL_QUALIFIER_MEN},
  {tournament:TOURNAMENT_2025_KYOTO_ROOKIES_CLUB_QUALIFIER_MEN,teams:TEAMS_2025_KYOTO_ROOKIES_CLUB_QUALIFIER_MEN},
  {tournament:TOURNAMENT_2025_KYOTO_ROOKIES_FINAL_MEN,teams:TEAMS_2025_KYOTO_ROOKIES_FINAL_MEN},
  {tournament:{...TOURNAMENT_2026_KYOTO_U15_MEN,season:'2026-27',generation:'2026-27',tournamentLevel:'prefecture',teamPowerEligible:true},teams:TEAMS_2026_KYOTO_U15_MEN.map(team=>({...team,aliases:[],teamType:'クラブチーム',ageGroup:'U15'}))},
  {tournament:TOURNAMENT_2026_KYOTO_JHS_SOUTAI_MEN,teams:TEAMS_2026_KYOTO_JHS_SOUTAI_MEN}
];
window.openKyotoHistoryImportMenu=async()=>{
  if(!requireLogin())return;
  const snapshot=await getDocs(collection(db,'tournaments')),registered=snapshot.docs.map(item=>({id:item.id,...item.data()}));
  const missing=KYOTO_HISTORY_IMPORTS.filter(entry=>!findDuplicateHistoricalTournament(entry.tournament,registered));
  if(!missing.length){
    modal('<h2>京都府大会</h2><p>確認対象の2025・2026年度男子U15大会・予選はすべて登録済みです。</p><button class="btn" id="closeModal">閉じる</button>');
    $('#closeModal').onclick=closeModal;return;
  }
  modal(`<h2>京都府大会を登録</h2><p class="sub">未登録大会だけを表示しています。同じ大会結果は重複登録しません。類似チーム名がある場合は、次の画面で統合するか別チームとして登録するか選択できます。予選として登録する大会は履歴には残しますが、ランク・Team Powerには加算しません。</p><div class="grid">${missing.map((entry,index)=>`<button class="btn" data-kyoto-import="${index}">${escapeHtml(entry.tournament.shortName||entry.tournament.name)}${entry.tournament.teamPowerEligible===false?'（予選・評価対象外）':''}</button>`).join('')}</div><button class="btn ghost" id="closeModal">閉じる</button>`);
  document.querySelectorAll('[data-kyoto-import]').forEach(button=>button.onclick=async()=>{
    const entry=missing[Number(button.dataset.kyotoImport)];
    closeModal();
    await prepare2025OsakaHistoricalImport(entry.tournament,entry.teams);
  });
  $('#closeModal').onclick=closeModal;
};


const NATIONAL_HISTORY_IMPORTS=[
  {tournament:TOURNAMENT_2026_ALL_JAPAN_JHS_MEN,teams:TEAMS_2026_ALL_JAPAN_JHS_MEN},
  {tournament:TOURNAMENT_2025_ALL_JAPAN_JHS_MEN,teams:TEAMS_2025_ALL_JAPAN_JHS_MEN},
  {tournament:TOURNAMENT_2025_JR_WINTER_CUP_MEN,teams:TEAMS_2025_JR_WINTER_CUP_MEN},
  {tournament:TOURNAMENT_2025_U15_CBG_MEN,teams:TEAMS_2025_U15_CBG_MEN}
];

function nationalHistoryCandidateLabel(candidate){
  const pct=Math.round((Number(candidate.score)||0)*100),team=candidate.team;
  return `${team.teamName||'(名称なし)'} / ${team.prefecture||team.region||'都道府県未設定'} / ${team.category||'カテゴリ未設定'} / 類似度${pct}%`;
}

async function registerNationalHistoricalTournament(tournament,importedTeams,decisions,baseTeams){
  const freshTournamentSnapshot=await getDocs(collection(db,'tournaments'));
  const freshTournaments=freshTournamentSnapshot.docs.map(item=>({id:item.id,...item.data()}));
  const duplicateTournament=findDuplicateHistoricalTournament(tournament,freshTournaments);
  if(duplicateTournament)throw new Error(`同じ大会はすでに登録済みです：${duplicateTournament.name||duplicateTournament.id}`);
  const seasonId=seasonIdForLabel(tournament.season),workingTeams=[...baseTeams];
  let created=0,updated=0,resultsCreated=0,resultsSkipped=0;
  await setDoc(doc(db,'tournaments',tournament.id),{...tournament,seasonId,updatedAt:serverTimestamp(),createdAt:serverTimestamp()});
  for(let index=0;index<importedTeams.length;index++){
    const imported=importedTeams[index],selectedId=decisions.get(index)||'',existing=selectedId?workingTeams.find(team=>team.id===selectedId):null,id=existing?.id||`${tournament.id}-${String(index+1).padStart(2,'0')}`,current=opponentPlacements(existing);
    if(findExistingHistoricalPlacement(current,tournament)){resultsSkipped++;continue}
    const placementRank=placementLabelToRank(imported.placementLabel);
    const placement={
      id:`${id}-${tournament.id}`,tournamentId:tournament.id,tournamentName:tournament.name,tournamentType:tournament.type,tournamentLevel:'national',
      season:tournament.season,seasonId,generation:tournament.generation,year:tournament.year,prefecture:imported.prefecture,gender:tournament.gender,category:tournament.category,
      placement:imported.placementLabel,placementLabel:imported.placementLabel,placementRank,seasonRank:placementRank,rankValue:placementRank,
      teamPowerEligible:tournament.teamPowerEligible!==false&&imported.teamPowerEligible!==false,
      source:tournament.sourceResults||tournament.source,sourceType:tournament.sourceType,resultConfirmed:true,
      sortOrder:current.length,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()
    };
    const placements=[...current,placement],rank=calculateSeasonalTeamRank(placements);
    const aliases=[...new Set([...(Array.isArray(existing?.aliases)?existing.aliases:[]),imported.teamName,...(Array.isArray(imported.aliases)?imported.aliases:[])])];
    const teamName=existing?.teamName||imported.teamName;
    const data={
      teamName,normalizedTeamName:normalizeTeamNameForMatching(teamName),aliases,
      prefecture:existing?.prefecture||imported.prefecture,region:existing?.region||imported.prefecture,
      category:existing?.category||tournament.category,gender:existing?.gender||tournament.gender,
      teamType:existing?.teamType||imported.teamType||'クラブチーム',ageGroup:existing?.ageGroup||imported.ageGroup||'U15',
      season:tournament.season,tournamentPlacements:placements,seasonRanks:rank.seasonRanks,
      overallRank:rank.overallRank,overallRankScore:rank.overallScore,overallRankStatus:rank.overallRankStatus,
      calculatedRank:rank.rank,calculatedRankScore:rank.score,rankCalculatedAt:serverTimestamp(),
      sourceTournamentId:tournament.id,updatedAt:serverTimestamp()
    };
    if(existing)updated++;else{created++;data.createdAt=serverTimestamp()}
    resultsCreated++;
    await setDoc(doc(db,'opponentTeams',id),data,{merge:true});
    const saved={id,...existing,...data},oldIndex=workingTeams.findIndex(team=>team.id===id);
    if(oldIndex>=0)workingTeams[oldIndex]=saved;else workingTeams.push(saved);
  }
  const prefectures=[...new Set(importedTeams.map(item=>item.prefecture).filter(Boolean))];
  await recalculatePersistedTeamRankAndPower('2026-27',prefectures);
  modal(`<h2>${escapeHtml(tournament.shortName||tournament.name)} 登録完了</h2><p>参加実績：${importedTeams.length}チーム</p><p>新規チーム：${created} / 既存チームへ統合：${updated}</p><p>大会実績追加：${resultsCreated} / 同一大会実績スキップ：${resultsSkipped}</p><p class="sub">全国大会実績はTeam Powerの全国大会枠へ反映し、同シーズンの県大会実績が未登録の場合は県大会A+相当（600点）をTeam Powerの最低保証として補完します。都道府県大会ランク自体は変更しません。</p><button class="btn" id="closeModal">閉じる</button>`);
  $('#closeModal').onclick=closeModal;
}

async function prepareNationalHistoricalImport(tournament,importedTeams){
  if(!requireLogin())return;
  const [teamSnapshot,tournamentSnapshot]=await Promise.all([getDocs(collection(db,'opponentTeams')),getDocs(collection(db,'tournaments'))]);
  const allTeams=teamSnapshot.docs.map(item=>({id:item.id,...item.data()})),existingTournaments=tournamentSnapshot.docs.map(item=>({id:item.id,...item.data()}));
  const duplicateTournament=findDuplicateHistoricalTournament(tournament,existingTournaments);
  if(duplicateTournament){
    modal(`<h2>登録済み大会です</h2><p>${escapeHtml(duplicateTournament.name||tournament.name)}</p><p class="sub">同じ全国大会結果の重複を避けるため、今回は何も書き込みません。</p><button class="btn" id="closeModal">閉じる</button>`);
    $('#closeModal').onclick=closeModal;return;
  }
  const decisions=new Map(),reviews=[],usedExactIds=new Set();
  importedTeams.forEach((imported,index)=>{
    const scopedTournament={...tournament,prefecture:imported.prefecture};
    const candidates=findSimilarHistoricalTeamCandidates(imported,scopedTournament,allTeams);
    const exact=candidates.filter(candidate=>candidate.score>=.99&&!usedExactIds.has(candidate.team.id));
    if(exact.length===1){decisions.set(index,exact[0].team.id);usedExactIds.add(exact[0].team.id)}
    else if(candidates.length)reviews.push({index,imported,candidates});
  });
  if(!reviews.length){await registerNationalHistoricalTournament(tournament,importedTeams,decisions,allTeams);return}
  modal(`<h2>類似チーム名を確認</h2><p>${escapeHtml(tournament.shortName||tournament.name)}</p><p class="sub">全国大会では出場チームの所属都道府県で照合しています。各候補について既存チームへ統合するか、別チームとして登録するか選択してください。</p><div class="grid">${reviews.map(review=>`<label><b>${escapeHtml(review.imported.teamName)}（${escapeHtml(review.imported.prefecture||'')}）</b><select id="nationalHistoryDecision${review.index}"><option value="">選択してください</option>${review.candidates.map(candidate=>`<option value="${escapeHtml(candidate.team.id)}">統合：${escapeHtml(nationalHistoryCandidateLabel(candidate))}</option>`).join('')}<option value="__NEW__">別チームとして新規登録</option></select></label>`).join('')}</div><div class="row"><button class="btn" id="confirmNationalHistoryImport">選択内容で登録</button><button class="btn ghost" id="closeModal">中止</button></div>`);
  $('#closeModal').onclick=closeModal;
  $('#confirmNationalHistoryImport').onclick=async()=>{
    const chosenIds=new Set([...decisions.values()]);
    for(const review of reviews){
      const value=$(`#nationalHistoryDecision${review.index}`)?.value||'';
      if(!value){toast('すべての類似チームを選択してください');return}
      if(value!=='__NEW__'){
        if(chosenIds.has(value)){toast('同じ既存チームを複数の出場チームへ統合できません');return}
        chosenIds.add(value);decisions.set(review.index,value);
      }
    }
    modal(`<h2>${escapeHtml(tournament.shortName||tournament.name)} 登録中</h2><p>全国大会実績を書き込んでいます…</p>`);
    try{await registerNationalHistoricalTournament(tournament,importedTeams,decisions,allTeams)}
    catch(error){console.error('NATIONAL_HISTORY_IMPORT_FAILED',error);modal(`<h2>登録に失敗しました</h2><p>${escapeHtml(error?.message||String(error))}</p><button class="btn" id="closeModal">閉じる</button>`);$('#closeModal').onclick=closeModal}
  };
}

window.openNationalHistoryImportMenu=async()=>{
  if(!requireLogin())return;
  const snapshot=await getDocs(collection(db,'tournaments')),registered=snapshot.docs.map(item=>({id:item.id,...item.data()}));
  const missing=NATIONAL_HISTORY_IMPORTS.filter(entry=>!findDuplicateHistoricalTournament(entry.tournament,registered));
  if(!missing.length){
    modal('<h2>全国大会</h2><p>確認対象の2025・2026年度男子U15全国大会はすべて登録済みです。</p><button class="btn" id="closeModal">閉じる</button>');
    $('#closeModal').onclick=closeModal;return;
  }
  modal(`<h2>全国大会を登録</h2><p class="sub">本年度（2026-27）と前年度（2025-26）の未登録大会だけを表示します。同じ大会結果は重複登録しません。</p><div class="grid">${missing.map((entry,index)=>`<button class="btn" data-national-import="${index}">${escapeHtml(entry.tournament.shortName||entry.tournament.name)}（${entry.teams.length}チーム）</button>`).join('')}</div><button class="btn ghost" id="closeModal">閉じる</button>`);
  document.querySelectorAll('[data-national-import]').forEach(button=>button.onclick=async()=>{
    const entry=missing[Number(button.dataset.nationalImport)];
    closeModal();
    await prepareNationalHistoricalImport(entry.tournament,entry.teams);
  });
  $('#closeModal').onclick=closeModal;
};

window.import2026ShigaMen=import2026ShigaMen;
window.import2026KyotoMen=import2026KyotoMen;
window.import2025HyogoJrWinterMen=import2025HyogoJrWinterMen;
window.import2025CbgHyogoMen=import2025CbgHyogoMen;
window.dryRun2025OsakaJrWinterCupMen=dryRun2025OsakaJrWinterCupMen;
window.import2025OsakaJrWinterCupMen=import2025OsakaJrWinterCupMen;
window.consolidate2025OsakaOpponentTeams=consolidate2025OsakaOpponentTeams;
window.cleanupCbgDuplicates=cleanupCbgDuplicates;
window.recalculateAllSeasonRanks=recalculateAllSeasonRanks;
window.apply2026RankingAndKinkiMen=apply2026RankingAndKinkiMen;
window.consolidateHyogoOpponentTeams=consolidateHyogoOpponentTeams;
window.openSeasonForm=()=>{if(!requireLogin())return;const previous=selectedSeason();modal(`<h2>新しい世代を作成</h2><div class="form-grid"><label>世代名<input id="seasonName" placeholder="2027-28"></label><label>開始年<input id="seasonStart" type="number" placeholder="2027"></label><label>終了年<input id="seasonEnd" type="number" placeholder="2028"></label></div><label class="season-carry"><input id="seasonCarry" type="checkbox" checked> ${escapeHtml(previous.name)}の選手を引き継ぐ</label><p class="sub">U13→U14、U14→U15、U15→非所属候補。試合・スタッツ・シュートはコピーしません。作成後に学年と背番号を編集できます。</p><div class="row"><button class="btn" id="createSeason">作成</button><button class="btn ghost" id="closeModal">閉じる</button></div>`);$('#closeModal').onclick=closeModal;$('#createSeason').onclick=async()=>{const name=$('#seasonName').value.trim(),startYear=Number($('#seasonStart').value),endYear=Number($('#seasonEnd').value),id=seasonIdForLabel(name);if(!/^\d{4}-\d{2}$/.test(name)||endYear<=startYear){toast('世代名と開始・終了年を確認してください');return}await setDoc(doc(db,'seasons',id),{id,name,startYear,endYear,sortOrder:Number(`${startYear}${String(endYear).slice(-2)}`),status:'future',createdAt:serverTimestamp(),updatedAt:serverTimestamp()},{merge:true});if($('#seasonCarry').checked){const sourceMemberships=new Map(state.playerSeasons.filter(item=>item.seasonId===previous.id).map(item=>[item.playerId,item]));for(const player of state.allPlayers){const next=carryPlayerSeason(sourceMemberships.get(player.id)||player);await setDoc(doc(db,'playerSeasons',`${player.id}_${id}`),{playerId:player.id,seasonId:id,...next,updatedAt:serverTimestamp()},{merge:true})}}closeModal();toast('新しい世代を作成しました')}};
window.setActiveSeason=async id=>{if(!requireLogin())return;const next=state.seasons.find(item=>item.id===id);if(!next||!confirm(`${next.name}を現在の世代に設定しますか？`))return;for(const season of state.seasons){const status=season.id===id?'current':season.status==='current'?'past':season.status;await setDoc(doc(db,'seasons',season.id),{status,updatedAt:serverTimestamp()},{merge:true})}await setDoc(doc(db,'settings','app'),{activeSeasonId:id,updatedAt:serverTimestamp()},{merge:true});state.activeSeasonId=id;state.selectedSeasonId=id;setSelectedSeasonId(id);refreshSeasonScope();render();toast('現在の世代を変更しました')};
// Independent, admin-only one-time cleanup after the game-type migration.
// Back up just the targeted tournament fields and retain all other game data.
async function ensureExchangeMatchTournamentCleanup() {
  if (!state.user) return { skipped: 'not-authenticated' };
  const settingsRef = doc(db, 'settings', 'app');
  const settingsSnapshot = await getDoc(settingsRef);
  if (Number(settingsSnapshot.data()?.exchangeMatchTournamentCleanupVersion) >= 1) return { skipped: 'already-completed' };
  const snapshot = await getDocsFromServer(collection(db, 'games'));
  const targets = snapshot.docs.filter(record => String(record.data().tournament ?? '').trim() === '交流戦');
  // Abort before any writes if even one candidate has a conflicting game type.
  for (const record of targets) exchangeMatchTournamentCleanup(record.data());
  if (targets.length) {
    const backupRef = doc(db, 'r32MaintenanceBackups', '20261123_exchange_match_tournament_cleanup_v1');
    await runTransaction(db, async transaction => {
      const previous = await transaction.get(backupRef);
      if (!previous.exists()) {
        transaction.set(backupRef, {
          kind: 'clear-generic-exchange-match-tournament',
          createdAt: serverTimestamp(),
          operatorUid: state.user.uid,
          matchesAtStart: targets.length,
          originals: targets.map(record => ({
            id: record.id, tournament: record.data().tournament,
            tournamentId: record.data().tournamentId ?? null,
            gameType: record.data().gameType,
            isOfficialGame: record.data().isOfficialGame
          }))
        });
      }
    });
  }
  let updated = 0;
  for (const record of targets) {
    const changed = await runTransaction(db, async transaction => {
      const current = await transaction.get(record.ref);
      if (!current.exists()) return false;
      const patch = exchangeMatchTournamentCleanup(current.data());
      if (!patch) return false;
      transaction.update(record.ref, { ...patch, updatedAt: serverTimestamp() });
      return true;
    });
    if (changed) updated++;
  }
  await setDoc(settingsRef, {
    exchangeMatchTournamentCleanupVersion: 1,
    exchangeMatchTournamentCleanupMatched: targets.length,
    exchangeMatchTournamentCleanupUpdated: updated,
    exchangeMatchTournamentCleanupAt: serverTimestamp()
  }, { merge: true });
  console.info('EXCHANGE_MATCH_TOURNAMENT_CLEANUP_COMPLETE', { matched: targets.length, updated });
  if (updated) toast(`交流戦${updated}試合の大会名を空白にしました`);
  return { matched: targets.length, updated };
}
// Run once for the whole database on an authenticated admin session, not per selected season.
async function ensureExchangeMatchGameTypeBackfill() {
  if (!state.user) return { skipped: 'not-authenticated' };
  const settingsRef = doc(db, 'settings', 'app');
  const settingsSnapshot = await getDoc(settingsRef);
  if (Number(settingsSnapshot.data()?.exchangeMatchGameTypeBackfillVersion) >= 1) {
    return { skipped: 'already-completed' };
  }
  // Server-only read prevents marking an incomplete offline cache as migrated.
  const snapshot = await getDocsFromServer(collection(db, 'games'));
  let matched = 0;
  let updated = 0;
  for (const record of snapshot.docs) {
    const game = record.data();
    if (String(game.tournament ?? '').trim() !== '交流戦') continue;
    matched++;
    const patch = exchangeMatchTournamentBackfill(game);
    if (!patch) continue;
    await setDoc(record.ref, { ...patch, updatedAt: serverTimestamp() }, { merge: true });
    updated++;
  }
  // Mark complete only after every targeted write succeeds.
  await setDoc(settingsRef, {
    exchangeMatchGameTypeBackfillVersion: 1,
    exchangeMatchGameTypeBackfillMatched: matched,
    exchangeMatchGameTypeBackfillUpdated: updated,
    exchangeMatchGameTypeBackfillAt: serverTimestamp()
  }, { merge: true });
  console.info('EXCHANGE_MATCH_GAME_TYPE_BACKFILL_COMPLETE', { matched, updated });
  if (updated) toast(`大会名「交流戦」の試合区分を${updated}件更新しました`);
  return { matched, updated };
}
async function fetchCollectionRows(name){const snapshot=await getDocs(collection(db,name));return snapshot.docs.map(item=>({id:item.id,...item.data()}))}
window.rebuildPublicGameSummaries=async()=>{if(!requireLogin())return;if(!confirm('全試合の公開Summaryを原データから再構築しますか？'))return;toast('公開Summaryを再構築しています');const [games,stats,existing]=await Promise.all(['games','stats','publicGameSummaries'].map(fetchCollectionRows)),gameIds=new Set(games.map(game=>game.id));let written=0,deleted=0;for(const game of games){const summary=buildPublicGameSummary({...game,seasonId:effectiveSeasonId(game)},stats.filter(stat=>stat.gameId===game.id));await setDoc(doc(db,'publicGameSummaries',game.id),{...summary,updatedAt:serverTimestamp()},{merge:true});written++}for(const summary of existing){const gameId=summary.gameId||summary.id;if(gameIds.has(gameId))continue;await deleteDoc(doc(db,'publicGameSummaries',summary.id));deleted++}modal(`<h2>公開試合Summary再構築完了</h2><p>作成・更新：${written}件 / 不要Summary削除：${deleted}件</p><p class="sub">非ログインの試合一覧は、全試合分のSummaryが揃った時点で自動的に軽量Readへ切り替わります。</p><button class="btn" id="closeModal">閉じる</button>`);$('#closeModal').onclick=closeModal};
async function loadAdminSourceData(){const [games,stats,playerSeasons,opponentTeams]=await Promise.all(['games','stats','playerSeasons','opponentTeams'].map(fetchCollectionRows));return {games,stats,playerSeasons,opponentTeams}}
async function seasonBackupObject(){const names=['seasons','settings','players','playerSeasons','games','stats','playerSeasonSummaries','opponentTeams','tournaments','tournamentGames'],data={exportedAt:new Date().toISOString(),schema:'r32-season-v1',collections:{}};for(const name of names){const snapshot=await getDocs(collection(db,name));data.collections[name]=snapshot.docs.map(item=>({id:item.id,...item.data()}))}return data}
window.backupSeasonData=async()=>{if(!requireLogin())return;const data=await seasonBackupObject(),blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download=`r32-backup-${new Date().toISOString().slice(0,10)}.json`;link.click();URL.revokeObjectURL(link.href);toast('バックアップを書き出しました')};
window.rebuildHomeSummaries=async()=>{if(!requireLogin())return;if(!confirm('表示対象の原データからホーム集計を再構築し、全項目を照合しますか？'))return;toast('集計元データを読み込んでいます');const [games,stats]=await Promise.all(['games','stats'].map(fetchCollectionRows)),seasons=summarySeasons(),players=state.allPlayers,results=[];let written=0;for(const seasonId of seasons)for(const player of players){const expected=buildPlayerSeasonSummary({seasonId,playerId:player.id,games,stats}),id=playerSeasonSummaryId(seasonId,player.id);await setDoc(doc(db,'playerSeasonSummaries',id),{...expected,updatedAt:serverTimestamp()});const snapshot=await getDoc(doc(db,'playerSeasonSummaries',id)),comparison=comparePlayerSeasonSummary(expected,snapshot.data());if(!comparison.equal)results.push({id,differences:comparison.differences});written++}modal(`<h2>ホーム集計の再構築完了</h2><p>対象世代：${seasons.length} / 対象選手：${players.length} / 書込：${written}件 / 不一致：${results.length}件</p><p class="sub">${results.length?'不一致があるため公開利用を停止してください。':'原データと集計documentの全項目が一致しました。'}</p><button class="btn" id="closeModal">閉じる</button>`);$('#closeModal').onclick=closeModal};
window.migrateSeasonData=async()=>{if(!requireLogin()||!confirm('バックアップ取得後にseasonId未設定データだけを補完します。既存値は上書きしません。'))return;let games=0,stats=0,players=0,teams=0;for(const season of DEFAULT_SEASONS)await setDoc(doc(db,'seasons',season.id),{...season,updatedAt:serverTimestamp()},{merge:true});await setDoc(doc(db,'settings','app'),{activeSeasonId:state.activeSeasonId||DEFAULT_SEASON_ID,seasonSchemaVersion:1,updatedAt:serverTimestamp()},{merge:true});for(const game of state.allGames){if(game.seasonId)continue;await setDoc(doc(db,'games',game.id),{seasonId:DEFAULT_SEASON_ID,seasonMigrationVersion:1,updatedAt:serverTimestamp()},{merge:true});games++}for(const stat of state.stats){if(stat.seasonId)continue;const game=state.allGames.find(item=>item.id===stat.gameId);await setDoc(doc(db,'stats',stat.id),{seasonId:effectiveSeasonId(game),seasonMigrationVersion:1,updatedAt:serverTimestamp()},{merge:true});stats++}const existing=new Set(state.playerSeasons.map(item=>`${item.playerId}_${item.seasonId}`));for(const player of state.allPlayers){const key=`${player.id}_${DEFAULT_SEASON_ID}`;if(existing.has(key))continue;await setDoc(doc(db,'playerSeasons',key),{playerId:player.id,seasonId:DEFAULT_SEASON_ID,grade:player.grade||player.category||'その他',number:player.number||'',active:true,seasonMigrationVersion:1,updatedAt:serverTimestamp()},{merge:true});players++}for(const team of state.opponentTeams){const teamSeasonData={...(team.teamSeasonData||{})};let changed=false;for(const [label,value] of Object.entries(team.seasonRanks||{})){const id=seasonIdForLabel(label);if(!teamSeasonData[id]){teamSeasonData[id]={...value,seasonId:id};changed=true}}if(changed){await setDoc(doc(db,'opponentTeams',team.id),{teamSeasonData,seasonMigrationVersion:1,updatedAt:serverTimestamp()},{merge:true});teams++}}modal(`<h2>Season migration完了</h2><p>試合：${games}件 / スタッツ：${stats}件 / 選手所属：${players}件 / 対戦チーム：${teams}件</p><p class="sub">既存ID・既存値・Q別データ・シュート明細は変更していません。再実行時は補完済みデータをスキップします。</p><button class="btn" id="closeModal">閉じる</button>`);$('#closeModal').onclick=closeModal};
window.migrateSeasonData=async()=>{
  if(!requireLogin()||!confirm('バックアップ取得後に未設定項目だけを補完します。既存ID・既存値は上書きしません。'))return;
  let games=0,stats=0,players=0,teams=0,tournaments=0;toast('移行対象データを読み込んでいます');const source=await loadAdminSourceData();
  for(const season of DEFAULT_SEASONS){const snapshot=await getDoc(doc(db,'seasons',season.id));if(!snapshot.exists())await setDoc(doc(db,'seasons',season.id),{...season,createdAt:serverTimestamp(),updatedAt:serverTimestamp()})}
  const settingsRef=doc(db,'settings','app'),settingsSnapshot=await getDoc(settingsRef);if(!settingsSnapshot.exists())await setDoc(settingsRef,{activeSeasonId:DEFAULT_SEASON_ID,seasonSchemaVersion:1,createdAt:serverTimestamp(),updatedAt:serverTimestamp()});else await setDoc(settingsRef,{seasonSchemaVersion:1,updatedAt:serverTimestamp()},{merge:true});
  for(const game of source.games){if(game.seasonId)continue;await setDoc(doc(db,'games',game.id),{seasonId:migrationSeasonIdForGame(game),seasonMigrationVersion:1,updatedAt:serverTimestamp()},{merge:true});games++}
  for(const stat of source.stats){if(stat.seasonId)continue;const game=source.games.find(item=>item.id===stat.gameId);await setDoc(doc(db,'stats',stat.id),{seasonId:game?.seasonId||migrationSeasonIdForGame(game),seasonMigrationVersion:1,updatedAt:serverTimestamp()},{merge:true});stats++}
  const existing=new Set(source.playerSeasons.map(item=>`${item.playerId}_${item.seasonId}`));for(const player of state.allPlayers){const key=`${player.id}_${DEFAULT_SEASON_ID}`;if(existing.has(key))continue;await setDoc(doc(db,'playerSeasons',key),{playerId:player.id,seasonId:DEFAULT_SEASON_ID,grade:player.grade||player.category||'その他',number:player.number||'',active:true,seasonMigrationVersion:1,updatedAt:serverTimestamp()},{merge:true});players++}
  for(const team of source.opponentTeams){const teamSeasonData={...(team.teamSeasonData||{})};let changed=false;for(const [label,value] of Object.entries(team.seasonRanks||{})){const id=seasonIdForLabel(label);if(!teamSeasonData[id]){teamSeasonData[id]={...value,seasonId:id};changed=true}}const placements=opponentPlacements(team).map(item=>item.seasonId?item:{...item,seasonId:seasonIdForLabel(placementSeason(item)||'2026-27')});if(placements.some((item,index)=>item!==opponentPlacements(team)[index]))changed=true;if(changed){await setDoc(doc(db,'opponentTeams',team.id),{teamSeasonData,tournamentPlacements:placements,seasonMigrationVersion:1,updatedAt:serverTimestamp()},{merge:true});teams++}}
  for(const collectionName of ['tournaments','tournamentGames']){const snapshot=await getDocs(collection(db,collectionName));for(const item of snapshot.docs){const data=item.data();if(data.seasonId)continue;const label=data.season||seasonLabelForId(migrationSeasonIdForGame({date:`${data.year||2026}-04-01`}));await setDoc(item.ref,{seasonId:seasonIdForLabel(label),seasonMigrationVersion:1,updatedAt:serverTimestamp()},{merge:true});tournaments++}}
  modal(`<h2>Season migration完了</h2><p>試合：${games}件 / スタッツ：${stats}件 / 選手所属：${players}件 / 対戦チーム：${teams}件 / 大会関連：${tournaments}件</p><p class="sub">既存ID・既存値・Q別データ・シュート明細は変更していません。再実行時は補完済みデータをスキップします。</p><button class="btn" id="closeModal">閉じる</button>`);$('#closeModal').onclick=closeModal
};
render();

function refreshLatestLocalHistory(){const root=document.querySelector('.quick-latest-history');if(!root)return;const game=state.games.find(item=>item.id===root.dataset.gameId);if(!game)return;const quarter=Number(root.dataset.quarter)||1;root.outerHTML=latestHistoryHtml(game);const next=document.querySelector('.quick-latest-history');next.dataset.gameId=game.id;next.dataset.quarter=String(quarter);bindLatestHistory(game,quarter)}
window.addEventListener('r32-local-history-changed',refreshLatestLocalHistory);

function quarterSyncHtml(game,quarter){return `<div class="quarter-session" data-session-game="${escapeHtml(game.id)}" data-session-quarter="${quarter}"><span data-session-label>${quarter}Q 入力中</span><button type="button" class="btn small" data-confirm-quarter="${quarter}">${quarter}Qを確定・同期</button></div>`}
function bindQuarterSync(game,root=$('#modalRoot')){
  root.querySelectorAll('[data-confirm-quarter]').forEach(button=>button.onclick=async()=>{
    const quarter=Number(button.dataset.confirmQuarter);blurModalEditor();button.disabled=true;
    try{const finishEntry=Boolean(button.closest('.quick-stats-home'));await confirmQuarterSession(game.id,quarter);toast(`${quarter}Qを同期しました`);if(finishEntry){closeModal();showGameTeamStats(game.id,quarter)}}catch(error){toast(error.message)}finally{button.disabled=false;refreshQuarterSync()}
  });
  void refreshQuarterSync();
}
async function refreshQuarterSync(){
  for(const row of document.querySelectorAll('[data-session-game]')){
    const quarter=Number(row.dataset.sessionQuarter),status=await quarterSessionStatus(row.dataset.sessionGame,quarter);
    if(!row.isConnected)continue;
    if(row.closest('#view'))row.hidden=!status.pending&&!status.failed&&!status.syncing;
    row.querySelector('[data-session-label]').textContent=`${quarter}Q　${status.syncing?'同期中':status.failed?'同期失敗':status.pending?'入力中':'未確定なし'}${status.pending?'・未確定 '+status.pending+'件':''}`;
    row.querySelector('button').disabled=status.syncing;
  }
}
window.addEventListener('r32-sync-status',refreshQuarterSync);


