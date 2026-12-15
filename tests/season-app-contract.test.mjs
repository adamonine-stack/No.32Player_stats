import assert from "node:assert/strict";import { readFileSync } from "node:fs";
const app=readFileSync(new URL("../js/app.js",import.meta.url),"utf8"),index=readFileSync(new URL("../index.html",import.meta.url),"utf8");for(const marker of ["collection(db,'seasons')","scopedCollection('playerSeasons',seasonId)","where('seasonId','==',seasonId)","seasonId:gameSeasonId","gameSeasonForSave(g,state.selectedSeasonId,newDate,state.activeSeasonId)","migration前バックアップ","seasonMigrationVersion:1","この世代から外す"])assert.ok(app.includes(marker),marker);assert.ok(index.includes("styles/seasons.css"));console.log("season app contract: ok");

assert.ok(app.includes("CURRENT_GAME_RANK_SYNC_VERSION"),"current rank sync version");
assert.ok(app.includes("syncGameOpponentRanksForTeams"),"game opponent ranks sync");
assert.ok(app.includes("ensureCurrentGameOpponentRanks"),"one-time stale rank migration");

assert.ok(!app.includes('id="refreshLatestGames"'), "game list has no manual refresh button");
assert.ok(!app.includes("$('#refreshLatestGames')"), "obsolete click binding is removed");
assert.ok(app.includes('id="gameReadStatusText"'), "game sync status stays visible");
assert.ok(app.includes('await refreshLatestGames()'), "season repair can still refresh games");
