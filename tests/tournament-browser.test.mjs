import test from 'node:test';
import assert from 'node:assert/strict';
import { buildTournamentCatalog, bracketLayout, planBracketSupplement } from '../js/calculations/tournament-browser.js';
import { JWC_BRACKET_SUPPLEMENT } from '../js/data/2026-jwc-bracket-supplement.js';

const id='2026-hyogo-jwc-qualifier-men',tournaments=[{id,name:'兵庫JWC男子',year:2026,gender:'男子',prefecture:'兵庫県'}];
const supplement=JWC_BRACKET_SUPPLEMENT.filter(g=>g.tournamentId===id&&!/^\d+回戦$/.test(g.round));
const teams=[{id:'storks',teamName:'神戸ストークスU15',prefecture:'兵庫県',aliases:['神戸ストークス'],tournamentPlacements:[{tournamentId:id,placementLabel:'優勝',resultConfirmed:true,season:'2026-27'}]},{id:'north',teamName:'NorthWave',prefecture:'兵庫県',tournamentPlacements:[{tournamentId:id,placementLabel:'3位',resultConfirmed:true,season:'2026-27'}]}];
test('official bracket rows merge with existing ranks without inventing 3rd/4th',()=>{
 const [event]=buildTournamentCatalog({tournaments,teams,supplement});
 assert.equal(event.matches.length,7);
 assert.equal(event.results.find(x=>x.id==='storks').label,'優勝');
 assert.equal(event.results.find(x=>x.id==='north').label,'3位');
 assert.equal(event.results.find(x=>x.id==='north').conflict,false);
 assert.equal(event.results.find(x=>x.name==='報徳学園中学校').label,'ベスト4');
 assert.equal(bracketLayout(event.matches).links.length,6);
});
test('score conflicts are held, not overwritten or drawn as verified results',()=>{
 const final=supplement.find(g=>g.round==='決勝');const existing={...final,id:'existing',teamA:'神戸ストークス',teamAScore:100};
 const [event]=buildTournamentCatalog({tournaments,teams,games:[existing],supplement});
 assert.equal(event.matches.length,7);assert.equal(event.matches.find(g=>g.stage==='決勝').conflict,true);
 assert.equal(bracketLayout(event.matches).links.length,4);
 const plan=planBracketSupplement({tournaments,teams,games:[existing],supplement});
 assert.equal(plan.held.length,1);assert.equal(plan.missing.length,6);
});
test('exact existing game is deduplicated and no duplicate writes occur',()=>{
 const final=supplement.find(g=>g.round==='決勝');
 const plan=planBracketSupplement({tournaments,teams,games:[{...final,id:'existing'}],supplement});
 assert.equal(plan.existing.length,1);assert.equal(plan.missing.length,6);
 assert.equal(planBracketSupplement({tournaments,teams,games:supplement,supplement}).missing.length,0);
});
test('women do not link to a male opponent record, and no new master guessed',()=>{
 const female={...supplement[0],id:'female',tournamentId:'girls',tournamentName:'女子',gender:'女子'};
 const entries=buildTournamentCatalog({tournaments,teams,games:[female]});
 const girls=entries.find(e=>e.id==='girls');assert.equal(girls.gender,'女子');assert.ok(girls.results.every(x=>x.id===null));
 assert.equal(planBracketSupplement({tournaments:[],teams,supplement}).held.length,7);
});
test('missing middle tie, incomplete scores and unknown stages never yield fabricated links',()=>{
 const [event]=buildTournamentCatalog({tournaments,games:[{...supplement[0],teamAScore:null,teamBScore:null,winnerScore:null,loserScore:null},supplement[1]]});
 assert.equal(event.confirmedMatches,1);assert.equal(event.matches.filter(g=>g.conflict).length,1);
 assert.equal(bracketLayout(event.matches).links.length,0);
});
test('complete confirmed elimination bracket derives all eliminated ranks, not just the top eight',()=>{
 const game=(id,round,a,b)=>({id,tournamentId:'event',round,teamA:a,teamB:b,teamAScore:50,teamBScore:40,resultConfirmed:true});
 const games=[game('a','1回戦','A','B'),game('b','1回戦','C','D'),game('c','1回戦','E','F'),game('d','1回戦','G','H'),game('e','準決勝','A','C'),game('f','準決勝','E','G'),game('g','決勝','A','E')];
 const [event]=buildTournamentCatalog({tournaments:[{id:'event',name:'大会',year:2026,gender:'男子'}],games});
 assert.equal(event.results.find(x=>x.name==='B').label,'ベスト8');
 const [partial]=buildTournamentCatalog({tournaments:[{id:'event',name:'大会',year:2026,gender:'男子'}],games:games.slice(1)});
 assert.equal(partial.results.find(x=>x.name==='D').label,'出場');
});
test('full official Hyogo seeded draw contains 76 matches, 77 slots and 75 confirmed winner links',()=>{
 const games=JWC_BRACKET_SUPPLEMENT.filter(g=>g.tournamentId===id);
 const [e]=buildTournamentCatalog({tournaments,games});
 assert.equal(games.length,76);assert.equal(e.matches.length,76);assert.equal(e.results.length,77);
 assert.equal(e.confirmedMatches,76);assert.equal(bracketLayout(e.matches).links.length,75);
 assert.deepEqual(bracketLayout(e.matches).columns.map(c=>c.games.length),[13,32,16,8,4,2,1]);
 assert.equal(games.filter(g=>g.loserScore===0&&g.notes?.includes('公式表')).length,4);
 assert.equal(JWC_BRACKET_SUPPLEMENT.length,81);
});
test('exact registered tournament team wins over another team alias in seeded bracket',()=>{
 const event='jwc';const teams=[{id:'circle',teamName:'KobeCenterCircle',aliases:[],tournamentPlacements:[{tournamentId:event,placementLabel:'ベスト64'}]},{id:'center',teamName:'センターサークル',aliases:['Kobe Center Circle'],tournamentPlacements:[{tournamentId:event,placementLabel:'優勝'}]}];
 const games=[{id:'match',tournamentId:event,teamA:'Kobe Center Circle',teamB:'センターサークル',teamAScore:40,teamBScore:50,round:'決勝'}];
 const [e]=buildTournamentCatalog({tournaments:[{id:event,name:'大会',gender:'男子',year:2026}],teams,games});
 assert.equal(e.results.length,2);assert.equal(e.matches[0].a.id,'circle');assert.equal(e.matches[0].b.id,'center');
});
