import test from 'node:test';
import assert from 'node:assert/strict';
import { VERIFIED_2026_KINKI_RESULT_EVENTS } from '../js/data/2026-kinki-jwc-soutai-results-men.js';
import { JWC_2026_ALL_TEAM_SUPPLEMENTS } from '../js/data/2026-kinki-jwc-all-teams-men.js';
import { TEAMS_2026_CBG_HYOGO_MEN } from '../js/data/2026-cbg-hyogo-men.js';
import { TEAMS_2026_KYOTO_JHS_SOUTAI_MEN } from '../js/data/2025-2026-kyoto-history-men.js';
import { TEAMS_2026_OSAKA_U15_MEN } from '../js/data/2026-osaka-u15-men.js';
import { TEAMS_2026_NARA_U15_MEN, MATCHES_2026_NARA_U15_MEN } from '../js/data/2026-nara-u15-men.js';

import { HYOGO_2026_JWC_FINAL_ROWS, OSAKA_2026_JWC_FINAL_ROWS } from '../js/data/2026-kinki-jwc-all-teams-men.js';
import { reviewedJwcIdentity } from '../js/data/2026-jwc-reviewed-identities.js';

const normalized=s=>String(s).normalize('NFKC').replace(/[\s　.\-・]/g,'').toLocaleLowerCase('ja');
const jwcEvents=VERIFIED_2026_KINKI_RESULT_EVENTS.filter(e=>e.tournament.id.includes('jwc-qualifier'));
const combined=e=>[...e.teams,...(JWC_2026_ALL_TEAM_SUPPLEMENTS[e.tournament.id]??[])];

test('six completed 2026 Kinki JWC prefectures have separate, non-duplicated male-team entries',()=>{
  const totals={'兵庫県':77,'京都府':39,'大阪府':162,'滋賀県':13,'奈良県':8,'和歌山県':17};
  assert.deepEqual(jwcEvents.map(e=>e.tournament.prefecture).sort(),Object.keys(totals).sort());
  for(const e of jwcEvents){
    const teams=combined(e);
    assert.equal(teams.length,totals[e.tournament.prefecture],e.tournament.prefecture);
    assert.equal(new Set(teams.map(x=>normalized(x.teamName))).size,teams.length);
    assert.equal(e.tournament.gender,'男子');
    for(const x of teams){
      assert.ok(x.teamName&&x.placementLabel);
      if(x.resultConfirmed===false){
        assert.equal(x.teamPowerEligible,false);
        assert.equal(x.placementConfirmed,false);
        assert.equal(x.rank,null);
      }
    }
  }
});
test('Kyoto, Nara and Wakayama JWC brackets have independently confirmed placements for all entries',()=>{
  for(const pref of ['京都府','奈良県','和歌山県']){
    const e=jwcEvents.find(x=>x.tournament.prefecture===pref);
    assert.ok(combined(e).every(x=>x.resultConfirmed!==false&&x.placementConfirmed!==false));
  }
});
test('Kyoto JWC includes a confirmed champion and runner-up',()=>{
  const event=jwcEvents.find(x=>x.tournament.prefecture==='京都府');
  assert.equal(event.tournament.resultStatus,'completed');
  assert.equal(event.teams.find(x=>x.placementLabel==='優勝')?.teamName,'KYOTO DREAMERS');
  assert.equal(event.teams.filter(x=>x.placementLabel==='準優勝').length,1);
});
test('CBG Hyogo is separate from summer-club tournament and contains 50 records',()=>{
  assert.equal(TEAMS_2026_CBG_HYOGO_MEN.length,50);
  assert.ok(TEAMS_2026_CBG_HYOGO_MEN.some(t=>t.teamName==='BRUINS ashiya'));
});
test('official Kyoto 2026 middle-school summer roster includes its two opening-round losers',()=>{
  assert.equal(TEAMS_2026_KYOTO_JHS_SOUTAI_MEN.length,10);
  assert.equal(TEAMS_2026_KYOTO_JHS_SOUTAI_MEN.find(t=>t.teamName==='宇治中学校').placementLabel,'ベスト16');
  assert.equal(TEAMS_2026_KYOTO_JHS_SOUTAI_MEN.find(t=>t.teamName==='加悦中学校').placementLabel,'ベスト16');
});
test('Osaka 2026 summer club runner-up reflects official association statement',()=>{
  assert.equal(TEAMS_2026_OSAKA_U15_MEN.find(t=>t.teamName==='T-SMILE').placementLabel,'準優勝');
  assert.notEqual(TEAMS_2026_OSAKA_U15_MEN.find(t=>t.teamName==='REDFORCES').placementLabel,'準優勝');
});
test('Nara summer club quarterfinal losers are never labeled round-of-16',()=>{
  const byName=new Map(TEAMS_2026_NARA_U15_MEN.map(t=>[t.teamName,t]));
  for(const g of MATCHES_2026_NARA_U15_MEN.filter(g=>g.round==='準々決勝')){
    const team=byName.get(g.loser);
    assert.ok(team);
    assert.equal(team.placementLabel,'ベスト8',g.loser);
  }
});

test('reviewed JWC identities preserve distinct schools and the Osaka youth and club entries',()=>{
  const hyogoId='2026-hyogo-jwc-qualifier-men';
  const osakaId='2026-osaka-jwc-qualifier-men';
  const hyogo=HYOGO_2026_JWC_FINAL_ROWS.map(row=>reviewedJwcIdentity(hyogoId,row.teamName)).filter(Boolean);
  const osaka=OSAKA_2026_JWC_FINAL_ROWS.map(row=>reviewedJwcIdentity(osakaId,row.teamName)).filter(Boolean);
  assert.equal(hyogo.filter(row=>row.teamType==='中学校').length,5);
  assert.equal(new Set(hyogo.map(row=>row.id)).size,6);
  assert.equal(osaka.filter(row=>row.distinct).length,13);
  const youth=reviewedJwcIdentity(osakaId,'大阪エヴェッサU15');
  const club=reviewedJwcIdentity(osakaId,'大阪エヴェッサU-15（クラブ）');
  assert.notEqual(youth.id,club.id);
  assert.equal(OSAKA_2026_JWC_FINAL_ROWS.find(row=>row.teamName==='大阪エヴェッサU15').placementLabel,'ベスト16');
  assert.equal(OSAKA_2026_JWC_FINAL_ROWS.find(row=>row.teamName==='大阪エヴェッサU-15（クラブ）').placementLabel,'地区予選敗退');
});
