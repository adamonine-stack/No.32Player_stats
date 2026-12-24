import { isTeamEvent, saveTeamEvent } from './team-event-calculations.js';
import { buildGameHistory, createPlayEvent, reconcileStatEvents } from './game-event-calculations.js?v=20261216-team-events-v1';
import { currentPlayersAt, quarterParticipation, quarterDurationSeconds, validateQuarterParticipation } from './participation-calculations.js?v=20260916-substitution-dedupe-v1';
import { detailedShotTotals, shotReceivedFoulCount } from './shot-calculations.js?v=20260822-foul-stats-v2';

export const isAssistEvent = item => item?.type === 'stat' && item.statKey === 'ast';
export const isMadeEvent = item => item?.type === 'shot' ? item.result === 'made' : ['twoPm','threePm'].includes(item?.statKey);
const sameQuarter = (a,b) => Number(a.quarter || 0) === Number(b.quarter || 0);
export const HISTORY_EDIT_STAT_LABELS=Object.freeze({ast:'AST',or:'REB：OR',dr:'REB：DR',passCut:'STL：パスカット',dribbleCut:'STL：ドリブルカット',stealOther:'STL：その他',blk:'BLK',passMiss:'TO：パスミス',dribbleMiss:'TO：ドリブルミス',catchMiss:'TO：キャッチミス',violation:'TO：バイオレーション',otherTo:'TO：その他',pf:'FOUL',fouled:'被FOUL'});
export function nearbyMadeShots(history, assist) {
  const index = history.findIndex(item => item.eventId === assist.eventId);
  return history.map((item,i) => ({item,distance:Math.abs(i-index)}))
    .filter(({item}) => isMadeEvent(item) && sameQuarter(item,assist) && item.playerId !== assist.playerId)
    .sort((a,b) => a.distance-b.distance).map(({item}) => item);
}
export function assistCandidates(game, quarter, shot, players, stats = []) {
  const q = quarterParticipation(game,quarter);
  let ids;
  if ((q.starters || []).length === 5) {
    if (shot.remainingSeconds !== '' && shot.remainingSeconds != null) ids = currentPlayersAt(game,quarter,shot.remainingSeconds);
    else if (Array.isArray(shot.onCourtPlayerIds)) ids = shot.onCourtPlayerIds;
    else {
      const recorded = Number(shot.createdAt);
      const substitutions = (q.substitutions || []).filter(event => !recorded || Number(event.sequence) <= recorded);
      ids = validateQuarterParticipation({...q,substitutions,durationSeconds:quarterDurationSeconds(game)}).currentPlayers || [];
    }
  } else {
    const registered = stats.filter(stat => stat.gameId === game.id).map(stat => stat.playerId);
    ids = registered.length ? [...new Set([...registered,...(game.temporaryPlayers || []).map(p=>p.id)])] : players.map(p=>p.id);
  }
  return [...new Set(ids)].filter(id=>id!==shot.playerId).map(id=>players.find(p=>p.id===id)||{id,number:'-',name:'未登録選手'});
}

export function planAssistMutation(originalGame, originalStats, players, action) {
  if(action.kind==='saveTeamEvent')return saveTeamEvent(originalGame,action);
  if(action.kind==='delete'&&(originalGame.playEvents||[]).some(e=>e.id===action.eventId&&isTeamEvent(e)))return {game:{...originalGame,playEvents:originalGame.playEvents.filter(e=>e.id!==action.eventId)},stats:[],addedIds:[]};
  const game = {...originalGame,playEvents:(originalGame.playEvents||[]).map(e=>({...e}))};
  const isQuarterMap = value => value != null && typeof value === 'object' && !Array.isArray(value);
  // The client holds stats for multiple games; player IDs are shared across games.
  const gameStats = originalStats.filter(stat=>stat.gameId===game.id);
  const stats = gameStats.map(s=>({...s,quarters:isQuarterMap(s.quarters)?Object.fromEntries(Object.entries(s.quarters).map(([k,q])=>[k,isQuarterMap(q)?{...q,shots:q.shots?.map(v=>({...v}))}:q])):s.quarters,shots:s.shots?.map(v=>({...v}))}));
  const changed = new Set(), addedIds = [];
  const quarterMode = game.statsRegistrationType === 'quarter';
  const sourceFor = (playerId,quarter) => {
    let stat=stats.find(s=>s.playerId===playerId);
    if(!stat){stat={id:`${game.id}_${playerId}`,gameId:game.id,playerId};stats.push(stat)}
    if(quarterMode){
      if(!isQuarterMap(stat.quarters))stat.quarters={};
      if(!isQuarterMap(stat.quarters[`q${quarter}`]))stat.quarters[`q${quarter}`]={registered:true,quarter};
    }
    return {stat,source:quarterMode?stat.quarters[`q${quarter}`]:stat};
  };
  const history = () => buildGameHistory(game,stats,players);
  const shotItem = (stat,quarter,shot) => {
    const player=players.find(p=>p.id===stat.playerId)||{id:stat.playerId,number:'',name:'不明な選手'};
    const eventId=`shot:${stat.id||`${game.id}_${stat.playerId}`}:${quarter||0}:${shot.id}`;
    const shotValue=Number(shot.shotValue)||(/^3/.test(shot.shotArea||'')?3:2);
    return {id:eventId,eventId,gameId:game.id,quarter:quarter||shot.quarter||null,playerId:stat.playerId,playerNumber:String(player.number||''),playerName:player.name||'',type:'shot',sourceKind:'shot',sourceId:shot.id,statId:stat.id,result:shot.result,playId:shot.playId,assistPlayerId:shot.assistPlayerId,assistEventId:shot.assistEventId,shotAreaLabel:shot.shotAreaLabel,onCourtPlayerIds:shot.onCourtPlayerIds,remainingSeconds:shot.remainingSeconds,createdAt:shot.createdAt,content:`${shotValue}PT ${shot.shotTypeLabel||shot.shotType||''} ${shot.result==='made'?'Made':'Miss'}${shot.wasFouled?'・被FOUL':''}`};
  };
  const directShotRef = (playerId,quarter,shotId) => {
    const {stat,source}=sourceFor(playerId,quarter),record=(source.shots||[]).find(s=>s.id===shotId);
    if(!record)return null;
    return {item:shotItem(stat,quarter,record),record,stat};
  };
  const resolve = id => {
    let item=history().find(e=>e.eventId===id);
    if(!item && String(id).startsWith('shot:')) {
      for(const stat of stats) {
        const sources=quarterMode&&isQuarterMap(stat.quarters)
          ? Object.entries(stat.quarters).filter(([,value])=>isQuarterMap(value)).map(([key,value])=>({quarter:Number(key.replace(/\D/g,''))||null,source:value}))
          : [{quarter:null,source:stat}];
        for(const {quarter,source} of sources) {
          const shot=(source.shots||[]).find(candidate=>shotItem(stat,quarter,candidate).eventId===id);
          if(!shot)continue;
          item=shotItem(stat,quarter,shot);
          break;
        }
        if(item)break;
      }
    }
    if(!item)throw new Error('対象の履歴が変更されています。履歴を開き直してください。');
    if(item.sourceKind==='shot'){
      const ref=directShotRef(item.playerId,item.quarter,item.sourceId);
      if(!ref)throw new Error('対象のシュートが変更されています。履歴を開き直してください。');
      return ref;
    }
    if(item.sourceKind==='legacyStat') {
      for(const legacy of history().filter(e=>e.sourceKind==='legacyStat'&&e.playerId===item.playerId&&sameQuarter(e,item)&&e.statKey===item.statKey)) {
        game.playEvents.push(createPlayEvent({id:legacy.eventId,gameId:game.id,quarter:legacy.quarter,player:players.find(p=>p.id===legacy.playerId)||{id:legacy.playerId},statKey:legacy.statKey,sequence:legacy.sortValue||action.now,createdAt:action.now}));
      }
    }
    return {item,record:game.playEvents.find(e=>e.id===id)};
  };
  const touch = ref => {if(ref.stat)changed.add(ref.stat.id)};
  const unlink = ref => {
    const partnerId=isAssistEvent(ref.item)?ref.record.shotEventId:ref.record.assistEventId;
    if(partnerId){
      const partner=history().find(e=>e.eventId===partnerId);
      if(partner){const other=resolve(partnerId);Object.assign(other.record,isAssistEvent(other.item)?{shotEventId:null,shooterPlayerId:null,playId:null}:{assistEventId:null,assistPlayerId:null});touch(other)}
    }
    Object.assign(ref.record,isAssistEvent(ref.item)?{shotEventId:null,shooterPlayerId:null,playId:null}:{assistEventId:null,assistPlayerId:null});touch(ref);
  };
  // Deleting a made basket also removes its explicitly linked AST, not unrelated ASTs.
  const deleteLinkedAssist = ref => {
    if(!isMadeEvent(ref.item))return;
    const linked=game.playEvents.filter(event=>isAssistEvent(event)&&sameQuarter(event,ref.item)&&event.playerId!==ref.item.playerId&&(
      event.shotEventId===ref.item.eventId ||
      (event.id===ref.record.assistEventId&&!event.shotEventId)
    ));
    for(const event of linked){
      const {stat,source}=sourceFor(event.playerId,ref.item.quarter);
      source.ast=Math.max(0,Number(source.ast||0)-1);
      changed.add(stat.id);
    }
    const ids=new Set(linked.map(event=>event.id));
    game.playEvents=game.playEvents.filter(event=>!ids.has(event.id));
  };
  const replaceShots = (playerId,quarter,nextShots) => {
    const {stat,source}=sourceFor(playerId,quarter),previous=source.shots||[];
    const totals=detailedShotTotals(source,previous,nextShots),fouled=Math.max(0,Number(source.fouled||0)-Number(source.shotFouledCount||0)+shotReceivedFoulCount(nextShots));
    Object.assign(source,{shots:nextShots,...totals,fouled,shotFouledCount:shotReceivedFoulCount(nextShots),shotInputMode:'detailed',shotTrackingMode:'detailed',...(quarterMode?{registered:true,quarter}:{})});changed.add(stat.id);
  };
  let shotRef;
  if(action.kind==='reconcileStats') {
    const {stat,source}=sourceFor(action.playerId,action.quarter);
    const next={...source,...action.values};
    const reconciled=reconcileStatEvents({game,player:players.find(p=>p.id===action.playerId)||{id:action.playerId},quarter:action.quarter,previous:source,next,pending:action.pending||[]});
    for(const id of reconciled.removed){const item=history().find(e=>e.eventId===id);if(item){const ref=resolve(id);deleteLinkedAssist(ref);if(item.shotEventId||item.assistEventId)unlink(ref)}}
    game.playEvents=[...game.playEvents.filter(e=>!reconciled.removed.includes(e.id)),...reconciled.added];
    Object.assign(source,action.values);changed.add(stat.id);
    return {game,stats:stats.filter(s=>changed.has(s.id)),addedIds:reconciled.added.map(e=>e.id)};
  } else if(action.kind==='saveShot') {
    const shot={...action.shot},quarter=quarterMode?shot.quarter:null,{stat,source}=sourceFor(shot.playerId,quarter);
    const eventId=`shot:${stat.id}:${quarter||0}:${shot.id}`;
    const previous=(source.shots||[]).find(s=>s.id===shot.id);
    if(action.edit && !previous)throw new Error('対象のシュートが変更されています。履歴を開き直してください。');
    if(previous && !action.edit)return {game:originalGame,stats:[],addedIds:[]};
    if(previous){
      Object.assign(shot,{sequence:previous.sequence||shot.sequence,createdAt:previous.createdAt||shot.createdAt,playId:previous.playId||null,assistPlayerId:previous.assistPlayerId||null,assistEventId:previous.assistEventId||null,...(previous.onCourtPlayerIds?{onCourtPlayerIds:previous.onCourtPlayerIds}:{})});
      if(shot.result!=='made'){
        if(previous.assistEventId){const previousRef=directShotRef(shot.playerId,quarter,shot.id);if(previousRef)unlink(previousRef)}
        shot.assistPlayerId=null;shot.assistEventId=null;
      }
    } else {shot.playId=action.playId;shot.assistPlayerId=null;shot.assistEventId=null;addedIds.push(eventId)}
    replaceShots(shot.playerId,quarter,[...(source.shots||[]).filter(s=>s.id!==shot.id),shot]);
    shotRef=directShotRef(shot.playerId,quarter,shot.id);
    if(!shotRef)throw new Error('対象のシュートが変更されています。履歴を開き直してください。');
    if(!action.assistPlayerId)return {game,stats:stats.filter(s=>changed.has(s.id)),addedIds};
  } else if(action.kind==='unlink') {
    unlink(resolve(action.eventId));return {game,stats:stats.filter(s=>changed.has(s.id)),addedIds};
  } else if(action.kind==='editStatEvent') {
    const ref=resolve(action.eventId),item=ref.item,oldKey=item.type==='foul'?'pf':item.type==='foulReceived'?'fouled':item.statKey;
    if(!['stat','foul','foulReceived'].includes(item.type)||!ref.record)throw new Error('選択した履歴は個別の編集画面で修正してください。');
    const editable=Object.hasOwn(HISTORY_EDIT_STAT_LABELS,oldKey),nextKey=action.statKey,playerId=action.playerId;
    if(editable?!Object.hasOwn(HISTORY_EDIT_STAT_LABELS,nextKey):(nextKey!==oldKey||playerId!==item.playerId))throw new Error('このアクションの変更内容を確認してください。');
    const player=players.find(p=>p.id===playerId);if(!player&&playerId!==item.playerId)throw new Error('選手を確認してください。');
    const remainingSeconds=action.remainingSeconds===''||action.remainingSeconds==null?null:Number(action.remainingSeconds);
    if(remainingSeconds!==null&&(!Number.isInteger(remainingSeconds)||remainingSeconds<0||remainingSeconds>quarterDurationSeconds(game)))throw new Error('残り時間を確認してください。');
    if(oldKey!==nextKey||item.playerId!==playerId){
      const previous=sourceFor(item.playerId,item.quarter),next=sourceFor(playerId,item.quarter);
      if(Number(previous.source[oldKey]||0)<1)throw new Error('対象のスタッツが変更されています。履歴を開き直してください。');
      if(item.shotEventId||item.assistEventId){
        const partner=item.shotEventId&&oldKey==='ast'&&nextKey==='ast'?history().find(e=>e.eventId===item.shotEventId):null;
        if(partner&&partner.playerId!==playerId){const shot=resolve(partner.eventId);shot.record.assistPlayerId=playerId;touch(shot)}else unlink(ref);
      }
      previous.source[oldKey]=Number(previous.source[oldKey]||0)-1;next.source[nextKey]=Number(next.source[nextKey]||0)+1;
      changed.add(previous.stat.id);changed.add(next.stat.id);
    }
    // Keep the original history ID and its existing sequence/override. Never
    // decrement an aggregate by deleting an arbitrary last action.
    Object.assign(ref.record,{playerId,playerNumber:String(player?.number??item.playerNumber??''),playerName:player?.name??item.playerName??'',statKey:nextKey,type:nextKey==='pf'?'foul':nextKey==='fouled'?'foulReceived':'stat',remainingSeconds});
    return {game,stats:stats.filter(s=>changed.has(s.id)),addedIds};
  } else if(action.kind==='delete') {
    const found=history().find(item=>item.eventId===action.eventId);if(!found)return {game,stats:[],addedIds};const ref=resolve(action.eventId);deleteLinkedAssist(ref);unlink(ref);
    if(ref.item.sourceKind==='shot') {const {source}=sourceFor(ref.item.playerId,ref.item.quarter);replaceShots(ref.item.playerId,ref.item.quarter,source.shots.filter(s=>s.id!==ref.item.sourceId))}
    else {const {stat,source}=sourceFor(ref.item.playerId,ref.item.quarter);if(ref.item.type==='freeThrow'){source.fta=Math.max(0,Number(source.fta||0)-Number(ref.record.attempts||0));source.ftm=Math.max(0,Number(source.ftm||0)-Number(ref.record.made||0))}else{const key=ref.item.type==='foul'?'pf':ref.item.type==='foulReceived'?'fouled':ref.item.statKey;source[key]=Math.max(0,Number(source[key]||0)-1);}changed.add(stat.id);game.playEvents=game.playEvents.filter(e=>e.id!==ref.record.id)}
    return {game,stats:stats.filter(s=>changed.has(s.id)),addedIds};
  } else shotRef=resolve(action.shotEventId);
  if(!isMadeEvent(shotRef.item))throw new Error('Madeシュートを選択してください。');
  let assistRef;
  if(action.assistEventId)assistRef=resolve(action.assistEventId);
  else {
    const playerId=action.assistPlayerId;
    if(!playerId||playerId===shotRef.item.playerId)throw new Error('シューター以外を選択してください。');
    const candidates=assistCandidates(game,shotRef.item.quarter||1,shotRef.record,players,action.kind==='saveShot'?gameStats:stats);
    if(!candidates.some(p=>p.id===playerId))throw new Error('そのプレー時点の出場選手を選択してください。');
    const current=shotRef.record.assistEventId?resolve(shotRef.record.assistEventId):null;
    const existing=action.kind==='saveShot'?[]:history().filter(e=>isAssistEvent(e)&&sameQuarter(e,shotRef.item)&&e.playerId===playerId&&!e.shotEventId);
    if(current?.item.playerId===playerId)assistRef=current;
    else if(existing.length) {
      if(!action.useExisting)throw new Error('既存ASTを選択して関連付けてください。');
      assistRef=resolve(existing[0].eventId);
    } else if(current) {
      const old=sourceFor(current.item.playerId,current.item.quarter),next=sourceFor(playerId,current.item.quarter);
      old.source.ast=Math.max(0,Number(old.source.ast||0)-1);next.source.ast=Number(next.source.ast||0)+1;
      changed.add(old.stat.id);changed.add(next.stat.id);
      const p=players.find(p=>p.id===playerId)||{id:playerId};Object.assign(current.record,{playerId,playerNumber:String(p.number||''),playerName:p.name||''});current.item={...current.item,playerId};assistRef=current;
    } else {
      const {stat,source}=sourceFor(playerId,shotRef.item.quarter);source.ast=Number(source.ast||0)+1;changed.add(stat.id);
      const event=createPlayEvent({id:action.assistId,gameId:game.id,quarter:shotRef.item.quarter,player:players.find(p=>p.id===playerId)||{id:playerId},statKey:'ast',sequence:action.now,createdAt:action.now,...(shotRef.record.remainingSeconds==null||shotRef.record.remainingSeconds===''?{}:{remainingSeconds:shotRef.record.remainingSeconds})});
      game.playEvents.push(event);addedIds.push(event.id);assistRef=resolve(event.id);
    }
  }
  if(!isAssistEvent(assistRef.item)||!sameQuarter(assistRef.item,shotRef.item)||assistRef.item.playerId===shotRef.item.playerId)throw new Error('同一Q・別選手のASTを選択してください。');
  unlink(shotRef);unlink(assistRef);
  const playId=shotRef.record.playId||action.playId;
  Object.assign(shotRef.record,{playId,assistPlayerId:assistRef.item.playerId,assistEventId:assistRef.record.id});touch(shotRef);
  Object.assign(assistRef.record,{playId,shotEventId:shotRef.item.eventId,shooterPlayerId:shotRef.item.playerId});
  return {game,stats:stats.filter(s=>changed.has(s.id)),addedIds};
}
