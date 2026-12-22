import {test} from 'node:test';
import assert from 'node:assert/strict';
import { cleanPlay, playRoll, terms, defense, adjust } from '../scripts/play.mjs';
import { MOD, fromAppFile, readData, toFlag, renderHTML, compute } from '../scripts/logic.mjs';
import {playHTML,bindPlay} from '../scripts/play-ui.mjs';

const build={hpReduction:4,damageDefenses:{fire:'resist'},injuries:['Burn'],critRule:'total',qr:[{n:'<img>',f:'d6+DEX+PB',explode:true,reroll:'1'}]};
const d=fromAppFile({path:'__custom',customPath:'Dawn',build});
const actor={isOwner:true,system:{attributes:{hp:{max:40,value:21,temp:3}}},getFlag:()=>[]};
test('raw app file, nested flag, custom Path and legacy files',()=>{
 assert.equal(d.customPath,'Dawn');
 assert.equal(d.hpReduction,4);
 assert.deepEqual(d.injuries,['Burn']);
 assert.deepEqual(d.defenses,{fire:'resist'});
 assert.deepEqual(fromAppFile({flags:{[MOD]:{data:toFlag(d)}}}),d);
 assert.equal(readData(null).qr.length,0);
 assert.deepEqual(cleanPlay({qr:[null],injuries:[{}]}).qr,[]);
});
test('damage and healing',()=>{
 const hp=actor.system.attributes.hp;
 assert.equal(defense('fire',{},d.defenses),'resist');
 assert.equal(defense('fire',{di:{value:new Set(['fire'])}},d.defenses),'immune');
 assert.deepEqual(adjust(hp,11,'resist'),{value:19,max:40,temp:0});
 assert.deepEqual(adjust(hp,11,'immune'),hp);
 assert.equal(adjust(hp,11,'vulnerable').value,2);
 assert.equal(adjust(hp,75,'heal').value,40);
 assert.equal(adjust(hp,-1,'heal'),null);
});
test('native dice batches, explosions, rerolls and critical rules',async()=>{
 const values=[1,6,3];
 const r=await playRoll(d.qr[0],{DEX:3,PB:4},'total',async()=>[values.shift()]);
 assert.equal(r.total,32);
 const q={f:'2d6-1',reroll:''};
 const draw=async n=>Array(n).fill(2);
 assert.equal((await playRoll(q,{},'double',draw)).total,7);
 assert.equal((await playRoll(q,{},'max',draw)).total,15);
 assert.equal((await playRoll({...q,f:'d2',explode:true},{},'',draw)).total,42);
 for(const bad of ['1d4*2','1d20+','2d0','1001d2','evil()','1d20PB']) assert.throws(()=>terms(bad,{},''));
});
test('window integration, escaping, HP changes and undo',async()=>{
 const panel=playHTML(actor,{d});
 const html=renderHTML({tab:'play',editable:true,play:panel,calc:compute([],'standard'),eff:0,rows:[],data:d,name:'A'});
 assert.ok(html.includes('data-tab="play"'));
 assert.ok(html.includes('&lt;img&gt;'));
 const elements={};
 const root={querySelector:key=>elements[key]??={value:''},querySelectorAll:()=>[]};
 const el=k=>root.querySelector('[data-play="'+k+'"]');
 el('amount').valueAsNumber=11;
 el('type').value='fire';
 let log=[];
 actor.getFlag=()=>log;
 actor.update=async patch=>{
   log=patch['flags.'+MOD+'.playHistory'];
   for(const k of ['temp','value']) actor.system.attributes.hp[k]=patch['system.attributes.hp.'+k];
 };
 bindPlay(root,actor,{d});
 await el('apply').onclick();
 assert.equal(actor.system.attributes.hp.value,19);
 bindPlay(root,actor,{d});
 await el('undo').onclick();
 assert.equal(actor.system.attributes.hp.value,21);
 assert.equal(actor.system.attributes.hp.temp,3);
 assert.equal(log.length,0);
});
test('Foundry entry point, tabs and local roll privacy', async()=>{
  globalThis.foundry={applications:{api:{ApplicationV2:class {render(){}}}},utils:{mergeObject:Object.assign}};
  const hooks={};
  globalThis.Hooks={once(){},on(k,fn){hooks[k]=fn}};
  globalThis.game={settings:{get:()=> 'standard'},user:{isGM:true}};
  const {openPath}=await import('../scripts/main.mjs');
  const a={...actor, id:'test',name:'Test',items:[], getFlag:(_,k)=>k==='data'?d:[]};
  const app=openPath(a);
  const hidden={...a,isOwner:false};
  assert.equal(openPath(hidden),null);
  assert.ok(!playHTML(hidden,{d}).includes('Burn'));
  assert.ok(!playHTML(hidden,{d}).includes('data-play'));
  assert.deepEqual(toFlag({choices:{'Hunt.arch':'sword','__proto__.bad':'unsafe'}}).choices,{Hunt:{arch:'sword'}});
  await assert.rejects(playRoll({f:'d6',reroll:'a'}, {},'',()=>assert.fail('Bad input rolled')));
  for(const tab of ['overview','powers','resources','play','gear','species','energies']){
    app.tab=tab;
    assert.ok((await app._renderHTML()).includes('data-tab="'+tab+'" aria-selected="true"'));
  }
  const fields={};
  const root={querySelector:key=>fields[key]??={value:''},querySelectorAll:()=>[]};
  const el=k=>root.querySelector('[data-play="'+k+'"]');
  globalThis.Roll=class {
    constructor(formula){assert.equal(formula,'1d6')}
    async evaluate(){return {dice:[{results:[{result:3}]}]}}
  };
  const sent=[];
  globalThis.ChatMessage={create:o=>sent.push(o),getSpeaker:()=>({})};
  hooks['dnd5e.rollAttackV2']([{isCritical:true,options:{rollMode:'blindroll'}}],{});
  assert.equal(sent.length,0);
  bindPlay(root,a,{d,mods:{DEX:2},prof:3,L:7});
  el('formula').value='1d6+PB';
  el('private').checked=true;
  await el('roll').onclick();
  assert.match(el('result').textContent,/· 6/);
  assert.equal(sent.length,0);
  el('private').checked=false;
  await el('roll').onclick();
  assert.equal(sent.length,1);
});
