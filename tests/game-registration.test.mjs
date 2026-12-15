import test from 'node:test';
import assert from 'node:assert/strict';
import { GAME_TYPES, registeredTournamentNames, officialGameSelection, officialGameStatus, gameTypeFields, exchangeMatchTournamentBackfill, exchangeMatchTournamentCleanup, tournamentNameForGame, selectedTournamentName } from '../js/calculations/game-registration-calculations.js';

test('registered tournaments combine game names, tournament records, and editing value', () => {
  const names = registeredTournamentNames(
    [{ tournament: 'CBG兵庫県予選' }, { tournament: ' CBG兵庫県予選 ' }, { tournament: '練習試合' }],
    [{ name: 'JWC兵庫県予選' }, { tournamentName: 'CBG兵庫県予選' }],
    '過去の大会'
  );
  assert.equal(names.filter(name => name === 'CBG兵庫県予選').length, 1);
  assert.deepEqual(new Set(names), new Set(['CBG兵庫県予選', '練習試合', 'JWC兵庫県予選', '過去の大会']));
});

test('new or existing tournament is saved as a trimmed name', () => {
  assert.equal(selectedTournamentName(' JWC兵庫県予選 ', '未使用'), 'JWC兵庫県予選');
  assert.equal(selectedTournamentName('', ' 新規大会 '), '新規大会');
  assert.equal(selectedTournamentName('', ''), '');
});

test('official game selection preserves unset legacy games', () => {
  assert.equal(officialGameSelection({}), '');
  assert.equal(officialGameSelection({ isOfficialGame: true }), 'official');
  assert.equal(officialGameSelection({ isOfficialGame: false }), 'unofficial');
  assert.equal(officialGameStatus('official'), true);
  assert.equal(officialGameStatus('unofficial'), false);
  assert.equal(officialGameStatus(''), null);
});

test('three game classifications are stored with the corresponding official flag', () => {
  assert.deepEqual(GAME_TYPES, ['official', 'exchange_tournament', 'exchange_match']);
  for (const [type, isOfficial] of [['official', true], ['exchange_tournament', false], ['exchange_match', false]]) {
    const fields = gameTypeFields(type);
    assert.deepEqual(fields, { gameType: type, isOfficialGame: isOfficial });
    assert.equal(officialGameSelection(fields), type);
    assert.equal(officialGameStatus(type), isOfficial);
  }
});

test('old non-official and unset games are not silently assigned to an exchange category', () => {
  assert.equal(officialGameSelection({ isOfficialGame: false }), 'unofficial');
  assert.equal(officialGameSelection({}), '');
  assert.deepEqual(gameTypeFields('unofficial'), {});
  assert.deepEqual(gameTypeFields(''), {});
  assert.deepEqual(gameTypeFields('unexpected'), {});
  assert.equal(officialGameSelection({ gameType: 'exchange_tournament', isOfficialGame: false }), 'exchange_tournament');
  assert.equal(officialGameSelection({ gameType: 'exchange_match', isOfficialGame: false }), 'exchange_match');
});

test('exchange-match backfill updates only games with the exact tournament name', () => {
  assert.deepEqual(exchangeMatchTournamentBackfill({ tournament: '交流戦' }), { gameType: 'exchange_match', isOfficialGame: false });
  assert.deepEqual(exchangeMatchTournamentBackfill({ tournament: ' 交流戦 ', isOfficialGame: true }), { gameType: 'exchange_match', isOfficialGame: false });
  assert.deepEqual(exchangeMatchTournamentBackfill({ tournament: '交流戦', isOfficialGame: false }), { gameType: 'exchange_match', isOfficialGame: false });
  assert.equal(exchangeMatchTournamentBackfill({ tournament: '交流戦', gameType: 'exchange_match', isOfficialGame: false }), null);
  for (const name of ['交流大会', '交流戦大会', '交流戦 2026', '公式戦', '', null]) {
    assert.equal(exchangeMatchTournamentBackfill({ tournament: name, gameType: 'official' }), null);
  }
});

test('cleanup of tournament 交流戦 only affects already classified exchange matches', () => {
  assert.deepEqual(exchangeMatchTournamentCleanup({tournament:'交流戦',gameType:'exchange_match',isOfficialGame:false}),{tournament:'',tournamentId:null});
  assert.deepEqual(exchangeMatchTournamentCleanup({tournament:' 交流戦 ',tournamentId:'old',gameType:'exchange_match',isOfficialGame:false}),{tournament:'',tournamentId:null});
  for (const tournament of ['', '交流大会', '交流戦2026', 'その他'])
    assert.equal(exchangeMatchTournamentCleanup({tournament,gameType:'exchange_match',isOfficialGame:false}),null);
  for (const game of [{gameType:'official',isOfficialGame:true}, {gameType:'exchange_tournament',isOfficialGame:false}, {isOfficialGame:false}, {gameType:'exchange_match',isOfficialGame:true}])
    assert.throws(()=>exchangeMatchTournamentCleanup({tournament:'交流戦',...game}),/試合区分/);
});
test('new exchange matches never write 交流戦 as a tournament name', () => {
  assert.equal(tournamentNameForGame('exchange_match',' 交流戦 '),'');
  assert.equal(tournamentNameForGame('exchange_match','交流戦大会'),'交流戦大会');
  assert.equal(tournamentNameForGame('exchange_tournament','交流戦'),'交流戦');
  assert.equal(tournamentNameForGame('official','大会A'),'大会A');
});

// Freshness checks run with the existing game registration CI.
import { homeSummaryIsFresh, stalePublicGameIds, confirmedSnapshot } from '../js/calculations/sync-freshness.js';
test('only changed games fall back to source stats; home aggregate rejects an older revision',()=>{
 const games=[{id:'a',updatedAt:{seconds:10}},{id:'b',updatedAt:{seconds:20}}];
 const summaries=[{gameId:'a',schemaVersion:5,updatedAt:{seconds:10}},{gameId:'b',schemaVersion:5,updatedAt:{seconds:19}}];
 assert.deepEqual(stalePublicGameIds(games,summaries,5),['b']);
 assert.deepEqual(stalePublicGameIds(games,[...summaries.slice(0,1),{...summaries[1],updatedAt:{seconds:20}}],5),[]);
 assert.equal(homeSummaryIsFresh({schemaVersion:2,sourceGameCount:2,updatedAt:{seconds:19}},games,2),false);
 assert.equal(homeSummaryIsFresh({schemaVersion:2,sourceGameCount:2,updatedAt:{seconds:20}},games,2),true);
 assert.equal(homeSummaryIsFresh({schemaVersion:2,sourceGameCount:3,updatedAt:{seconds:20}},games,2),false);
 assert.equal(confirmedSnapshot({metadata:{fromCache:true,hasPendingWrites:false}}),false);
 assert.equal(confirmedSnapshot({metadata:{fromCache:false,hasPendingWrites:true}}),false);
 assert.equal(confirmedSnapshot({metadata:{fromCache:false,hasPendingWrites:false}}),true);
});

import { gameSeasonForSave, seasonIdFromGameDate, scopedGameRows } from '../js/calculations/season-calculations.js';
test('all seasons is only a view filter: December and March games remain visible in their concrete seasons',()=>{
 const rows=[{id:'old',date:'2026-03-29',seasonId:'all'},{id:'new',date:'2026-12-13',seasonId:'all'},{id:'good',date:'2026-08-23',seasonId:'season_2026_27'}];
 assert.equal(gameSeasonForSave({},'all','2026-12-13'),'season_2026_27');
 assert.equal(gameSeasonForSave({},'all','2026-03-29'),'season_2025_26');
 assert.equal(gameSeasonForSave(rows[1],'all','2026-12-13'),'season_2026_27');
 assert.equal(gameSeasonForSave(rows[2],'all','2026-03-29'),'season_2026_27');
 assert.equal(seasonIdFromGameDate('2026-02-30'),'');
 assert.deepEqual(scopedGameRows(rows,'season_2026_27').map(g=>g.id),['new','good']);
 assert.deepEqual(scopedGameRows(rows,'season_2025_26').map(g=>g.id),['old']);
 assert.equal(scopedGameRows(rows,'all').length,3);
 assert.equal(rows[1].seasonId,'all');
});
