export const TEAM_TURNOVERS={eightSeconds:'8秒',shotClock:'24秒',throwIn:'スローイン5秒（チーム）',other:'その他'};
export const TEAM_TIMEOUTS={own:'自チーム',opponent:'相手チーム'};
export const isTeamEvent=e=>e?.type==='teamTurnover'||e?.type==='timeout';
export function teamEventLabel(e){return e.type==='teamTurnover'?'チームTO：'+(TEAM_TURNOVERS[e.statKey]||'その他'):'タイムアウト'}
export function teamEventTotals(games=[],quarter=null){
 const result={teamTo:0,ownTimeout:0,opponentTimeout:0,breakdown:Object.fromEntries(Object.keys(TEAM_TURNOVERS).map(k=>[k,0]))};
 for(const game of games)for(const e of game.playEvents||[]){if(quarter!==null&&Number(e.quarter)!==Number(quarter))continue;if(e.type==='teamTurnover'){result.teamTo++;result.breakdown[Object.hasOwn(TEAM_TURNOVERS,e.statKey)?e.statKey:'other']++}if(e.type==='timeout'&&e.statKey==='own')result.ownTimeout++;if(e.type==='timeout'&&e.statKey==='opponent')result.opponentTimeout++}return result
}
export function saveTeamEvent(game,action){
 const e=action.event||{},existing=(game.playEvents||[]).find(x=>x.id===e.id),choices=e.type==='teamTurnover'?TEAM_TURNOVERS:e.type==='timeout'?TEAM_TIMEOUTS:{};
 if(!e.id||!Object.hasOwn(choices,e.statKey)||!Number.isInteger(e.quarter)||e.quarter<1||e.quarter>Number(game.quarters||game.quarterCount||4))throw Error('チームスタッツの入力内容を確認してください。');
 if(action.edit&&(!existing||!isTeamEvent(existing)))throw Error('対象の履歴が変更されています。');
 if(existing&&!action.edit)return {game,stats:[],addedIds:[]};
 const next={id:e.id,gameId:game.id,quarter:e.quarter,type:e.type,statKey:e.statKey,playerId:'',playerNumber:'',playerName:'',sequence:existing?.sequence||action.sequence,createdAt:existing?.createdAt||action.createdAt||Date.now(),remainingSeconds:e.remainingSeconds===''||e.remainingSeconds==null?null:e.remainingSeconds};
 return {game:{...game,playEvents:[...(game.playEvents||[]).filter(x=>x.id!==next.id),next]},stats:[],addedIds:existing?[]:[next.id]}
}
