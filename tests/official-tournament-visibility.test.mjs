import test from 'node:test';
import assert from 'node:assert/strict';
import { isJbaOfficialTournament, isExplicitNonOfficialTournament } from '../js/calculations/official-tournament-visibility.js';
import { buildTournamentCatalog } from '../js/calculations/tournament-browser.js';
import { JWC_BRACKET_SUPPLEMENT } from '../js/data/2026-jwc-bracket-supplement.js';
import { tournamentBrowserCatalog, tournamentBrowserState } from '../js/ui/tournament-browser.js';

test('verified official JWC, CBG, school and province championships remain visible, including districts',()=>{
  const known=['2026-hyogo-jwc-qualifier-men','2026-27-cbg-hyogo-men','2026-u15-cbg-national-women','2026-hyogo-jhs-rookies-men','2026-all-japan-jhs-basketball-men','2026-osaka-sennan-rookies-men','2025-shiga-jhs-spring-zones-men','2026-okayama-u15-club-summer-men'];
  for(const id of known)assert.equal(isJbaOfficialTournament({tournamentId:id,teamPowerEligible:false}),true,id);
});
test('private events and unverified organizers never become official from scores, generic official flag or level',()=>{
  for(const record of [{name:'TBDE',isOfficialGame:true,resultConfirmed:true,tournamentLevel:'prefecture'},{name:'THE MATCH U15',sourceType:'officialTournamentResult'},{name:'神戸交流大会',officialMatchClassification:'official'},{name:'U15クラブバスケットボール選手権大会',sourceType:'manual',resultConfirmed:true},{name:'JWC',sourceUrl:'https://japanbasketball.jp.evil.invalid/result'}]){
    assert.equal(isJbaOfficialTournament(record),false,record.name);
  }
});
test('explicit nonofficial classification overrides known event identity and source',()=>{
  const master={id:'2026-hyogo-jwc-qualifier-men',name:'JWC'};
  for(const record of [{isOfficialGame:false},{officialMatchClassification:'exchange-tournament'},{jbaOfficial:false},{tournamentName:'JWC交流大会'}]){
    assert.equal(isExplicitNonOfficialTournament(record),true);
    assert.equal(isJbaOfficialTournament({...record,tournamentId:master.id},master),false);
  }
  assert.equal(isJbaOfficialTournament({tournamentId:master.id},{...master,isOfficialGame:false}),false);
});
test('future confirmed organizer or trusted association source can qualify new official tournaments',()=>{
  assert.equal(isJbaOfficialTournament({name:'U15県大会',organizer:'公益財団法人日本バスケットボール協会'}),true);
  assert.equal(isJbaOfficialTournament({name:'令和9年度兵庫県中学校新人大会',sourceUrl:'https://www.hyogo-jhs-basketball.net/results.pdf'}),true);
  assert.equal(isJbaOfficialTournament({name:'2027 Jr.ウインターカップ',source:{pageUrl:'https://juniorwintercup.japanbasketball.jp/2027-28/'}}),true);
  assert.equal(isJbaOfficialTournament({name:'招待大会',organizer:'兵庫県バスケットボール協会'}),false);
});
test('opponent tournament list filters masters, legacy placements, match-only events and explicit nonofficial rows without mutating records',()=>{
 const jwc={id:'2026-hyogo-jwc-qualifier-men',name:'JWC',year:2026};
 const privateEvent={id:'private',name:'TBDE',year:2026};
 const nonofficial={id:'overridden',name:'招待大会',jbaOfficial:false};
 const teams=[{id:'x',teamName:'Team X',tournamentPlacements:[{tournamentId:'private',placementLabel:'優勝',year:2026},{tournamentId:'legacy-private',tournamentName:'非公式交流大会',year:2026,placementLabel:'優勝'},{tournamentId:jwc.id,placementLabel:'優勝',year:2026,isOfficialGame:false}]}];
 const games=[{id:'x',tournamentId:'match-only-private',tournamentName:'THE MATCH U15',year:2026,teamA:'X',teamB:'Y',teamAScore:50,teamBScore:20},{id:'y',tournamentId:'overridden',tournamentName:'招待大会',jbaOfficial:true,teamA:'X',teamB:'Y',teamAScore:50,teamBScore:20}];
 const input={tournaments:[jwc,privateEvent,nonofficial],teams,games,supplement:JWC_BRACKET_SUPPLEMENT};const before=JSON.stringify(input);
 const official=buildTournamentCatalog({...input,officialOnly:true});assert.equal(official.length,6);
 const hyogo=official.find(e=>e.id===jwc.id);assert.equal(hyogo.matches.length,76);assert.equal(hyogo.results.length,77);
 assert.equal(JSON.stringify(input),before);
 assert.ok(buildTournamentCatalog(input).some(e=>e.id==='private'));
 tournamentBrowserState.tournaments=input.tournaments;tournamentBrowserState.games=input.games;
 assert.equal(tournamentBrowserCatalog(teams).length,6);
});
