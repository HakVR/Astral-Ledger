// Actions that change an actor, run against a small stand-in for Foundry.
import {test} from 'node:test';
import assert from 'node:assert/strict';

const store={method:'standard',dipMax:2,approvals:{},approvalsMoved:true,ahaAuto:true,suitMishaps:false,critFx:'off'};
const set=(o,path,v)=>{const k=path.split('.');let t=o;for(const x of k.slice(0,-1))t=t[x]??={};t[k.at(-1)]=v};
const hooks={},chat=[],notes=[];
globalThis.Hooks={once:(k,f)=>{(hooks[k]??=[]).push(f)},on:(k,f)=>{(hooks[k]??=[]).push(f)}};
globalThis.CONFIG={};
globalThis.ui={notifications:{info:m=>notes.push(m),warn:m=>notes.push(m),error:m=>notes.push(m)}};
globalThis.ChatMessage={create:async o=>chat.push(o.content),getSpeaker:()=>({})};
globalThis.Roll=class{constructor(f){this.f=f}async evaluate(){this.total=4;return this}async toMessage(o){chat.push(o.flavor)}};
globalThis.game={user:{id:'me',isGM:false},users:{activeGM:{isSelf:true}},actors:new Map(),combat:null,modules:new Map(),
  settings:{get:(_,k)=>store[k],set:async(_,k,v)=>{store[k]=v},register(){}}};
let confirmHook=()=>true;
class App{constructor(o){this.options=o}render(){}}
const expand=o=>{const r={};for(const [k,v] of Object.entries(o))set(r,k,v);return r};
globalThis.foundry={applications:{api:{ApplicationV2:App,DialogV2:{confirm:async()=>confirmHook()}}},data:{fields:{ArrayField:class{}}},
  utils:{mergeObject:Object.assign,expandObject:expand,hasProperty:(o,p)=>p.split('.').every(k=>(o=o?.[k])!==undefined)}};
const MOD='hsr-path-intensity';
const {openPath}=await import('../scripts/main.mjs');
const {readData,resources,renderHTML,compute,SPECIES_KEYS}=await import('../scripts/logic.mjs');

let seq=0;
function make(data,level,extra={}) {
  const items=[{id:'cls',type:'class',name:'Wizard',system:{levels:level,hd:{denomination:'d8'}},getFlag(){}}];
  const a={id:'a'+(++seq),uuid:'u'+seq,name:'Test',type:'character',documentName:'Actor',isOwner:true,flags:{[MOD]:{data}},statuses:new Set(),
    system:{attributes:{hp:{value:30,max:40,temp:0},prof:3},abilities:Object.fromEntries(['str','dex','con','int','wis','cha'].map(k=>[k,{mod:2,value:14}])),spells:{},skills:{}},
    getFlag(m,k){return this.flags[m]?.[k]},
    async setFlag(m,k,v){(this.flags[m]??={})[k]=structuredClone(v)},
    async update(p){for(const [k,v] of Object.entries(p))set(this,k,structuredClone(v))},...extra};
  items.get=id=>items.find(i=>i.id===id);
  a.items=items; game.actors.set(a.id,a); return a;
}
const act=(a,id)=>{const app=openPath(a);return app.constructor.DEFAULT_OPTIONS.actions.act.call(app,{},{dataset:{id}})};
const res=a=>readData(a.getFlag(MOD,'data')).res;

test('resource counters cannot carry markup',()=>{
  const bad='<img src=x onerror=1>';
  const d=readData({path:'Preservation',res:{amber:bad,crystal:null,hunger:3,'x y':1,gulp:Infinity}});
  assert.deepEqual(d.res,{crystal:null,hunger:3});
  const html=renderHTML({tab:'resources',data:d,calc:compute([{level:4}],'standard'),eff:2,rows:[],name:'A',editable:true});
  assert.ok(!html.includes('<img'));
});
test('only a GM can approve rounding up',async()=>{
  // variant 3/1 gives 1.75
  store.method='variant';
  const a=make({path:'Hunt',approvedFor:2},3); a.items.push({id:'c2',type:'class',name:'Fighter',system:{levels:1},getFlag(){}});
  const app=openPath(a); const shown=()=>app._renderHTML();
  assert.match(await shown(),/Ask your GM/,'a value on the actor is ignored');
  await app.onField({currentTarget:{checked:true,dataset:{field:'approve'}}});
  assert.deepEqual(store.approvals,{});
  game.user.isGM=true;
  await app.onField({currentTarget:{checked:true,dataset:{field:'approve'}}});
  assert.equal(store.approvals[a.id],2);
  game.user.isGM=false;
  assert.match(await shown(),/GM approved/);
  store.method='standard';store.approvals={};
});
test('Crystallize needs a slot, spends it, and the extra Amber fades',async()=>{
  const a=make({path:'Preservation',res:{amber:16}},8);
  a.system.spells={spell3:{max:1,value:0},spell2:{max:3,value:1}};
  await act(a,'crystallize');
  assert.equal(a.system.spells.spell2.value,0); assert.equal(res(a).amber,20);
  a.flags[MOD].data.res.crystal=1; await act(a,'crystallize');
  assert.equal(res(a).amber,20,'no slots left');
  const combat={combatants:Object.assign([],{get:id=>id==='c'?{actor:a}:null}),previous:{combatantId:'c'}};
  hooks.updateCombat.forEach(f=>f(combat,{turn:1})); await 0;
  assert.equal(res(a).amber,16);
});
test('Preempt that fills a Chaser\'s Focus resets it and heals',async()=>{
  const a=make({path:'Hunt',choices:{Hunt:{archetype:'chaser'}},res:{focus:5,preempt:1}},10);
  await act(a,'preemptUse');
  assert.equal(res(a).focus,0); assert.equal(res(a).endure,4); assert.equal(a.system.attributes.hp.value,38);
  const b=make({path:'Hunt',choices:{Hunt:{archetype:'sword'}},res:{focus:5,preempt:1}},10);
  await act(b,'preemptUse'); assert.equal(res(b).focus,6);
});
test('Feed at Hunger 0 only after Bite the Bullet',async()=>{
  const a=make({path:'Voracity',res:{hunger:0}},6);
  await act(a,'feed'); await act(a,'feedBullet'); assert.equal(a.system.attributes.hp.temp,0);
  await act(a,'bite');
  const row=resources(readData(a.getFlag(MOD,'data')),3,6,8).find(x=>x.k==='bite');
  assert.ok(row.acts.some(x=>x.id==='feedBullet'));
  await act(a,'feedBullet'); assert.equal(a.system.attributes.hp.temp,3);
  a.system.attributes.hp.temp=0; await act(a,'feedBullet'); assert.equal(a.system.attributes.hp.temp,0);
});
test('Devour Whole waits for the save',async()=>{
  const a=make({path:'Voracity',res:{hunger:1}},8);
  await act(a,'devour'); await act(a,'hungerTurn'); assert.equal(res(a).hunger,2);
  await act(a,'gulpIn'); await act(a,'hungerTurn'); assert.equal(res(a).hunger,2);
  const b=make({path:'Voracity',res:{}},8);
  await act(b,'devour'); await act(b,'gulpMiss'); assert.ok(!res(b).gulp); assert.equal(res(b).devour,0);
});
test('AHA uses the lowest Intensity and skips a party that is down',async()=>{
  const hi=make({path:'Elation'},10), lo=make({path:'Elation'},4);
  const cb=[hi,lo].map(actor=>({actor})); cb.get=()=>null;
  const combat={combatants:cb,combatant:{getFlag:()=>hi.id},previous:null}; game.combat=combat;
  const turn=async()=>{chat.length=0;hooks.updateCombat.forEach(f=>f(combat,{turn:0}));await new Promise(r=>setTimeout(r,5));return chat.join()};
  assert.match(await turn(),/level 2 slot/);
  hi.system.attributes.hp.value=0; assert.match(await turn(),/slot/);
  lo.statuses.add('unconscious'); assert.equal(await turn(),'');
  game.combat=null;
});
test('a failed species change puts the old species back',async()=>{
  const a=make({},4); let fail=true,n=0;
  const doc=o=>({...o,id:o._id,getFlag:(m,k)=>o.flags?.[m]?.[k],toObject:()=>structuredClone(o)});
  a.items.push(doc({_id:'human',type:'race',name:'Human',system:{custom:'mine'}}));
  a.deleteEmbeddedDocuments=async(_,ids)=>{for(const id of ids)a.items.splice(a.items.findIndex(i=>i.id===id),1)};
  a.createEmbeddedDocuments=async(_,list,o)=>list.map(x=>{if(fail&&x.type==='feat')throw Error('no');const d=doc({...x,_id:o?.keepId?x._id:'n'+(++n)});a.items.push(d);return d});
  const app=openPath(a); app.speciesKey=SPECIES_KEYS[0];
  const give=()=>app.constructor.DEFAULT_OPTIONS.actions.giveSpecies.call(app);
  const err=console.error; console.error=()=>{};
  await give(); console.error=err;
  const races=()=>a.items.filter(i=>i.type==='race');
  assert.deepEqual(races().map(i=>[i.id,i.system.custom]),[['human','mine']]);
  confirmHook=()=>{races()[0].id='other';return true}; await give(); assert.equal(races()[0].name,'Human');
  confirmHook=()=>true; races()[0].id='human'; fail=false; await give();
  assert.deepEqual(races().map(i=>i.name),[SPECIES_KEYS[0]]);
});
test('two owners changing HP at once keep both changes',async()=>{
  const {bindPlay,readPlay}=await import('../scripts/play-ui.mjs');
  const a=make({},4); a.flags[MOD].playHistory=[];
  const f={}; const root={querySelector:k=>f[k]??={value:'',textContent:''},querySelectorAll:()=>[]}, el=k=>root.querySelector('[data-play="'+k+'"]');
  const amount=el('amount'); Object.defineProperty(amount,'valueAsNumber',{get(){return Number(this.value)}});
  const s={d:readData(null),mods:{},prof:2,L:4};
  amount.value='10'; bindPlay(root,a,s);
  const real=a.update.bind(a); let first=true;
  a.update=async p=>{
    if(first){first=false;const theirs={before:{value:30,max:40,temp:0},after:{value:25,max:40,temp:0},label:'5'};
      const q={'system.attributes.hp.value':25,[`flags.${MOD}.playHistory`]:[theirs]};
      await real(q); hooks.updateActor.forEach(h=>h(a,q,{},'them'));}
    await real(p);
  };
  await el('apply').onclick();
  assert.equal(a.system.attributes.hp.value,15); assert.equal(a.getFlag(MOD,'playHistory').length,2);
  assert.equal(amount.value,'1');
  amount.value='17'; el('formula').value='2d6'; const kept=readPlay(root);
  amount.value='1'; el('formula').value='x'; bindPlay(root,a,s,kept);
  assert.equal(amount.value,'17'); assert.equal(el('formula').value,'2d6');
});
