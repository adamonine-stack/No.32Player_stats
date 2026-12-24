import {test} from 'node:test';
import assert from 'node:assert/strict';
import {targetPickerItems,filterTargetPickerItems,targetPickerHtml,bindTargetPickers} from '../js/ui/aggregation-target-picker.js';
const games=[{id:'old',date:'2025-05-01',opponent:'Glanz',tournament:'大会A'},{id:'new',date:'2026-10-25',opponent:'ABC',tournament:'大会B'},{id:'mid',date:'2026-09-01',opponent:'Glanz',tournament:'大会A'}];
test('newest first without changing source order',()=>{assert.deepEqual(targetPickerItems(games,'game').map(x=>x.id),['new','mid','old']);assert.equal(games[0].id,'old')});
test('search matches normalized opponent, tournament and date with month intersection',()=>{const items=targetPickerItems(games,'game');assert.deepEqual(filterTargetPickerItems(items,'ｇｌａｎｚ 大会A','2026-09').map(x=>x.id),['mid']);assert.equal(filterTargetPickerItems(items,'Glanz','2026-10').length,0);assert.equal(filterTargetPickerItems(items).length,3)});
test('tournaments remain one aggregate across all dates',()=>{const items=targetPickerItems(games,'tournament');assert.equal(items.length,2);assert.equal(filterTargetPickerItems(items,'大会A','2025-05')[0].count,2);assert.equal(filterTargetPickerItems(items,'大会A','2026-09')[0].id,'大会A')});
test('preserves selected id and safely renders labels',()=>{const html=targetPickerHtml('stat',[{id:'"<x>',date:'2026-10-25',opponent:'<script>',tournament:'A&B'}],'game','"<x>');assert.ok(html.includes('value="&quot;&lt;x&gt;" selected'));assert.ok(!html.includes('<script>'));assert.ok(html.includes('id="statTarget"'));assert.equal(targetPickerItems([],'game').length,0)});

function pickerHarness({id='statTarget',mode='game',value='mid'}={}){
  const previousDocument=globalThis.document,previousWindow=globalThis.window;
  const calls=[], listeners=new Map(), select={id,value,dispatchEvent:event=>calls.push(['change',event.type,select.value])};
  const trigger={focus:options=>calls.push(['triggerFocus',options])};
  const root={querySelector:selector=>selector==='select[id]'?select:trigger};
  const original={hidden:false}, search={value:''}, month={value:''}, back={focus:options=>calls.push(['backFocus',options])}, reset={}, count={};
  let html='', page;
  const selected={focus:options=>calls.push(['selectedFocus',options,select.value]),scrollIntoView:options=>calls.push(['selectedScroll',options,select.value])};
  const results={
    set innerHTML(value){html=value},get innerHTML(){return html},
    querySelector:selector=>{
      assert.equal(selector,'[data-target-value][aria-pressed="true"]');
      return html.includes('aria-pressed="true"')?selected:null;
    }
  };
  const nodes={'[data-target-search]':search,'[data-target-month]':month,'.aggregation-target-results':results,'[data-target-count]':count,'[data-target-back]':back,'[data-target-reset]':reset};
  const view={children:[original],append(element){this.children.push(element)}};
  const doc={querySelectorAll:()=>[root],querySelector:()=>view,activeElement:null,
    createElement:()=>page={querySelector:selector=>nodes[selector],setAttribute(){},contains:()=>false,remove(){view.children=view.children.filter(item=>item!==page)}},
    addEventListener:(type,fn)=>listeners.set(type,fn),removeEventListener:type=>listeners.delete(type)};
  globalThis.document=doc;
  globalThis.window={scrollY:130,scrollTo:(...args)=>calls.push(['scrollTo',...args])};
  bindTargetPickers({[id]:{games,mode}});
  return {calls,select,trigger,search,month,back,results,original,open:()=>trigger.onclick(),
    choose:value=>results.onclick({target:{closest:()=>({dataset:{targetValue:value}})}}),
    dispose(){bindTargetPickers({});globalThis.document=previousDocument;globalThis.window=previousWindow}};
}

test('analysis game picker opens at existing selection and at the newly chosen game on reopen',()=>{
  const h=pickerHarness();
  try{
    h.open();
    assert.equal(h.original.hidden,true);
    assert.deepEqual(h.calls,[['selectedFocus',{preventScroll:true},'mid'],['selectedScroll',{block:'center',inline:'nearest',behavior:'instant'},'mid']]);
    assert.match(h.results.innerHTML,/data-target-value="mid" aria-pressed="true"/);
    h.choose('old');
    assert.equal(h.original.hidden,false);
    assert.deepEqual(h.calls.slice(-3),[['scrollTo',0,130],['triggerFocus',{preventScroll:true}],['change','change','old']]);
    h.open();
    assert.deepEqual(h.calls.at(-1),['selectedScroll',{block:'center',inline:'nearest',behavior:'instant'},'old']);
    h.search.value='ABC';h.search.oninput();
    assert.match(h.results.innerHTML,/data-target-value="new"/);
    assert.doesNotMatch(h.results.innerHTML,/data-target-value="old"/);
    assert.equal(h.calls.filter(call=>call[0]==='selectedScroll').length,2);
    h.back.onclick();
    assert.equal(h.select.value,'old');
    assert.equal(h.original.hidden,false);
  }finally{h.dispose()}
});
test('empty or missing analysis selection still opens at top',()=>{
  for(const value of ['','missing']){
    const h=pickerHarness({value});
    try{h.open();assert.deepEqual(h.calls,[['scrollTo',0,0],['backFocus',{preventScroll:true}]]);h.back.onclick()}finally{h.dispose()}
  }
});
test('team game and analysis tournament pickers keep their existing opening behavior',()=>{
  for(const options of [{id:'teamTarget',value:'mid'},{mode:'tournament',value:'大会A'}]){
    const h=pickerHarness(options);
    try{h.open();assert.deepEqual(h.calls,[['scrollTo',0,0],['backFocus',{preventScroll:true}]]);h.back.onclick()}finally{h.dispose()}
  }
});
