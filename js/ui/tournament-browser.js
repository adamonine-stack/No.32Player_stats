import { buildTournamentCatalog, bracketLayout } from '../calculations/tournament-browser.js?v=20261228-official-only-v1';
import { TOURNAMENT_CATEGORIES, filterTournamentEvents, groupTournamentCategories, groupTournamentLevels, tournamentRegion } from '../calculations/tournament-categories.js?v=20261228-tournament-tree-v1';
import { JWC_BRACKET_SUPPLEMENT } from '../data/2026-jwc-bracket-supplement.js?v=20261228-official-only-v1';
const escape=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const normalize=v=>String(v??'').normalize('NFKC').toLowerCase().replace(/\s/g,'');
export const tournamentBrowserState={tournaments:[],games:[],loaded:false,loading:false,error:'',year:'2026',pref:'',gender:'',search:'',category:'',selected:'',teamSearch:'',rankFilter:'',mode:'results'};
export const tournamentNavHtml=active=>`<div class="r32-tournament-nav" role="group" aria-label="対戦チーム表示"><button type="button" id="r32TeamList" class="btn ghost ${active==='teams'?'active':''}">チーム一覧</button><button type="button" id="r32TournamentList" class="btn ghost ${active==='tournaments'?'active':''}">大会一覧</button></div>`;
export function tournamentBrowserCatalog(teams){return buildTournamentCatalog({tournaments:tournamentBrowserState.tournaments,teams,games:tournamentBrowserState.games,supplement:JWC_BRACKET_SUPPLEMENT,officialOnly:true})}
const button=(label,id,active=false)=>`<button type="button" id="${id}" class="btn ghost ${active?'active':''}">${label}</button>`;
const select=(id,label,values,current)=>`<label>${label}<select id="${id}"><option value="">すべて</option>${values.map(x=>`<option value="${escape(x)}" ${x===current?'selected':''}>${escape(x)}${id==='r32TournamentYear'?'年度':''}</option>`).join('')}</select></label>`;
const teamName=r=>r.id?`<button type="button" class="r32-tournament-team-link" data-r32-team="${escape(r.id)}">${escape(r.name)}</button>`:escape(r.name);
const categoryTitle=id=>TOURNAMENT_CATEGORIES.find(c=>c.id===id)?.label||'公式大会';
const eventCard=e=>`<button type="button" class="r32-tournament-event" data-r32-event="${escape(e.id)}"><strong>${escape(e.shortName||e.name)}</strong><span>${escape([e.year?e.year+'年度':'年度不明',tournamentRegion(e)||'地域不明',e.gender].join('　'))}</span><span>${e.results.length}チーム　・　${e.confirmedMatches}試合確認済み</span></button>`;
function list(catalog,s){
 const items=filterTournamentEvents(catalog,s);
 const empty='<p class="sub">該当する大会がありません。</p>';
 if(!s.category){
   const groups=groupTournamentCategories(items);
   return `<div class="r32-tournament-count">${items.length}大会</div><div class="r32-tournament-categories">${groups.map(g=>`<button type="button" class="r32-tournament-category" data-r32-category="${escape(g.id)}"><strong>${escape(g.label)}</strong><span>${g.events.length}大会 <span aria-hidden="true">›</span></span></button>`).join('')||empty}</div>`;
 }
 return `<div class="r32-tournament-count">${items.length}大会</div>${groupTournamentLevels(items).map(g=>`<section class="r32-tournament-level"><h3>${escape(g.label)} <small>${g.events.length}大会</small></h3><div class="r32-tournament-events">${g.events.map(eventCard).join('')}</div></section>`).join('')||empty}`;
}
function results(e,s){
 const q=normalize(s.teamSearch);const rows=e.results.filter(r=>(!s.rankFilter||r.rank===s.rankFilter)&&(!q||normalize([r.name,r.label,r.rank].join(' ')).includes(q)));
 return `<div class="r32-tournament-detail-filters"><label>チーム名・成績検索<input type="search" id="r32TournamentTeamSearch" value="${escape(s.teamSearch)}" placeholder="例：甲南、準優勝"></label>${select('r32TournamentRank','大会ランク',['S','A+','A','B','C','D','E','—'],s.rankFilter)}</div><div id="r32TournamentResultRows"><div class="r32-tournament-count">${rows.length}チーム</div><div class="r32-tournament-table-wrap"><table class="r32-tournament-table"><thead><tr><th>順位・成績</th><th>チーム名</th><th>大会ランク</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${escape(r.label)}${r.conflict?' <span class="r32-tournament-warning">要確認</span>':!r.confirmed?' <small>未確定</small>':''}</td><td>${teamName(r)}</td><td>${r.conflict?'—':escape(r.rank)}</td></tr>`).join('')||'<tr><td colspan="3">該当する成績がありません。</td></tr>'}</tbody></table></div></div><p class="sub">大会ランクはこの大会の成績による評価です。総合チームランク・Team Powerとは別の表示です。</p>`;
}
function bracket(e){
 if(!e.matches.length)return '<p class="sub">試合ごとの組み合わせ・得点はまだ登録されていません。順位・成績または下の公式資料をご確認ください。</p>';
 const {columns,links}=bracketLayout(e.matches);const main=columns.filter(c=>c.order!==null),other=columns.filter(c=>c.order===null);
 const match=m=>`<article class="r32-bracket-match" data-r32-match="${escape(m.id)}"><div class="r32-bracket-match-date">${escape(m.date||'')}${m.conflict?' <span class="r32-tournament-warning">要確認</span>':''}</div>${m.notes&&/公式表/.test(m.notes)?`<small class="r32-bracket-note">${escape(m.notes)}</small>`:''}${[[m.a,m.sa],[m.b,m.sb]].map(([t,sc])=>`<div class="r32-bracket-side ${!m.conflict&&m.winner?.key===t.key?'winner':''}"><span>${teamName(t)}</span><b>${m.conflict?'—':sc??'—'}</b></div>`).join('')}</article>`;
 const col=c=>`<section class="r32-bracket-col"><h3>${escape(c.name)} <small>${c.games.length}</small></h3><div class="r32-bracket-games">${c.games.map(match).join('')}</div></section>`;
 return `<p class="sub">確認済みの対戦・得点を表示。欠けている試合や勝ち上がりは推測しません。</p>${main.length?`<div class="r32-bracket-scroll" tabindex="0" aria-label="トーナメント表（左右にスクロール）"><div class="r32-bracket-board" data-r32-links="${escape(JSON.stringify(links))}"><svg class="r32-bracket-links" aria-hidden="true"></svg>${main.map(col).join('')}</div></div>`:''}${other.length?`<div class="r32-bracket-other">${other.map(col).join('')}</div>`:''}`;
}
function sourceLinks(e){return e.sources.length?`<div class="r32-tournament-sources"><h3>公式資料・登録出典</h3>${e.sources.map((url,i)=>`<a target="_blank" rel="noopener noreferrer" href="${escape(url)}">資料 ${i+1}（${escape(url.replace(/^https:\/\//i,'').split('/')[0])}）</a>`).join('')}</div>`:''}
export function tournamentBrowserHtml(teams){
 const s=tournamentBrowserState,catalog=tournamentBrowserCatalog(teams),e=catalog.find(x=>x.id===s.selected);
 const banner=s.loading?'<p class="sub">大会・試合結果を読み込み中…</p>':s.error?`<p class="r32-tournament-warning">${escape(s.error)}</p>`:'';
 return `<div class="analysis-screen opponent-teams-screen r32-tournament-screen"><div class="analysis-title"><h2>対戦チーム <small>OPPONENT TEAMS</small></h2></div>${tournamentNavHtml('tournaments')}<div class="card r32-tournament-panel">${banner}${e?`<div class="r32-tournament-detail-head">${button(s.category?'選択中の大会一覧へ戻る':'大会一覧へ戻る','r32TournamentBack')}<h2>${escape(e.shortName||e.name)}</h2><p class="sub">${escape([e.year?e.year+'年度':'年度不明',tournamentRegion(e)||'地域不明',e.gender].join('　'))}　・　${e.results.length}チーム　・　${e.confirmedMatches}試合確認済み</p></div><div class="r32-tournament-nav">${button('順位・ランク','r32TournamentResults',s.mode==='results')}${button('トーナメント表','r32TournamentBracket',s.mode==='bracket')}</div>${s.mode==='bracket'?bracket(e):results(e,s)}${sourceLinks(e)}`:`<div class="r32-tournament-toolbar"><h2>公式大会一覧</h2><button id="r32TournamentRefresh" class="btn ghost small" ${s.loading?'disabled':''}>再読み込み</button></div>${s.category?`<div class="r32-tournament-category-head">${button('大会カテゴリー一覧へ戻る','r32TournamentCategoryBack')}<h3>${escape(categoryTitle(s.category))}</h3></div>`:''}<div class="r32-tournament-filters">${select('r32TournamentYear','年度',[...new Set(catalog.map(x=>x.year).filter(Boolean))].sort().reverse(),s.year)}${select('r32TournamentPref','地域',[...new Set(catalog.map(tournamentRegion).filter(Boolean))].sort(),s.pref)}${select('r32TournamentGender','性別',['男子','女子','不明'],s.gender)}</div><label>大会名・チーム名検索<input type="search" id="r32TournamentSearch" value="${escape(s.search)}" placeholder="例：新人戦、甲南、CBG"></label><div id="r32TournamentEvents">${list(catalog,s)}</div>`}</div></div>`;
}
function drawLinks(root){
 const board=root.querySelector('.r32-bracket-board');if(!board)return;const svg=board.querySelector('svg');const rect=board.getBoundingClientRect();if(!rect.width)return;
 const cards=new Map([...board.querySelectorAll('[data-r32-match]')].map(card=>[card.dataset.r32Match,card]));
 const links=JSON.parse(board.dataset.r32Links||'[]');
 // In seeded draws, preliminary rounds have fewer matches than the next round.
 // Place their cards opposite the actual verified downstream match, not in fake slots.
 for(const card of cards.values())card.style.transform='';
 const columns=[...board.querySelectorAll('.r32-bracket-col')];
 for(let i=columns.length-2;i>=0;i--){
   const early=[...columns[i].querySelectorAll('[data-r32-match]')],next=[...columns[i+1].querySelectorAll('[data-r32-match]')];
   if(early.length>=next.length)continue;
   const destinations=early.map(card=>links.find(l=>l.from===card.dataset.r32Match)?.to);
   if(destinations.some(id=>!id)||new Set(destinations).size!==destinations.length)continue;
   early.forEach((card,j)=>{const target=cards.get(destinations[j]);if(!target)return;const a=card.getBoundingClientRect(),b=target.getBoundingClientRect();card.style.transform='translateY('+(b.top+b.height/2-a.top-a.height/2)+'px)'});
 }
 svg.setAttribute('viewBox',`0 0 ${rect.width} ${rect.height}`);svg.replaceChildren();
 for(const {from,to} of links){const x=cards.get(from)?.getBoundingClientRect(),y=cards.get(to)?.getBoundingClientRect();if(!x||!y)continue;const ax=x.right-rect.left,ay=x.top+x.height/2-rect.top,bx=y.left-rect.left,by=y.top+y.height/2-rect.top,mid=(ax+bx)/2;const p=document.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('d',`M ${ax} ${ay} H ${mid} V ${by} H ${bx}`);svg.append(p)}
}
export function bindTournamentBrowser(root,{teams,render,openTeam,openTournaments,openTeams,refresh,scrollTop}){
 const s=tournamentBrowserState,by=id=>root.querySelector('#'+id),click=(id,call)=>{const n=by(id);if(n)n.onclick=call};click('r32TeamList',openTeams);click('r32TournamentList',openTournaments);
 if(!root.querySelector('.r32-tournament-screen'))return;
 const update=()=>{render();scrollTop()};click('r32TournamentRefresh',refresh);click('r32TournamentCategoryBack',()=>{s.category='';s.selected='';update()});click('r32TournamentBack',()=>{s.selected='';s.mode='results';s.teamSearch='';s.rankFilter='';update()});click('r32TournamentResults',()=>{s.mode='results';update()});click('r32TournamentBracket',()=>{s.mode='bracket';update()});
 function bindItems(){root.querySelectorAll('[data-r32-category]').forEach(n=>n.onclick=()=>{s.category=n.dataset.r32Category;s.selected='';update()});root.querySelectorAll('[data-r32-event]').forEach(n=>n.onclick=()=>{s.selected=n.dataset.r32Event;s.teamSearch='';s.rankFilter='';s.mode='results';update()});root.querySelectorAll('[data-r32-team]').forEach(n=>n.onclick=()=>openTeam(n.dataset.r32Team))}
 for(const [id,key] of [['r32TournamentYear','year'],['r32TournamentPref','pref'],['r32TournamentGender','gender']]){const n=by(id);if(n)n.onchange=()=>{s[key]=n.value;render()}}
 const search=by('r32TournamentSearch');if(search)search.oninput=()=>{s.search=search.value;by('r32TournamentEvents').innerHTML=list(tournamentBrowserCatalog(teams),s);bindItems()};
 const rank=by('r32TournamentRank');if(rank)rank.onchange=()=>{s.rankFilter=rank.value;render()};const searchTeam=by('r32TournamentTeamSearch');if(searchTeam)searchTeam.oninput=()=>{s.teamSearch=searchTeam.value;const e=tournamentBrowserCatalog(teams).find(x=>x.id===s.selected);if(e){const temp=document.createElement('div');temp.innerHTML=results(e,s);by('r32TournamentResultRows').innerHTML=temp.querySelector('#r32TournamentResultRows').innerHTML;bindItems()}};
 bindItems();if(s.mode==='bracket'){requestAnimationFrame(()=>drawLinks(root));const board=root.querySelector('.r32-bracket-board');if(board&&typeof ResizeObserver!=='undefined'){const observer=new ResizeObserver(()=>{if(!board.isConnected){observer.disconnect();return}drawLinks(root)});observer.observe(board)}}
}
