const {test}=require('node:test');
const assert=require('node:assert/strict');
global.window=global;
require('../web/engine.js');
require('../web/rules.js');
const check=(name,args)=>rules(name,args);
test('engine loads without native Base64 support',()=>{
 const vm=require('node:vm'),fs=require('node:fs');
 const ctx=vm.createContext({window:{},atob,TextEncoder,TextDecoder});
 vm.runInContext('Uint8Array.fromBase64=undefined',ctx);
 for(const name of ['engine','rules']){
   vm.runInContext(fs.readFileSync(require.resolve('../web/'+name+'.js'),'utf8'),ctx);
 }
 assert.equal(ctx.window.rules('mark',{used:0,index:0}),1);
 assert.equal(ctx.window.ledgerModule,undefined);
});
test('sheet changes and depleted hit dice',()=>{
 for(let i=0;i<4;i++){
  assert.equal(check('mark',{used:i,index:i}),i+1);
  assert.equal(check('mark',{used:i+1,index:i}),i);
 }
 assert.equal(check('skillCycle',2),0);
 assert.equal(check('tempHp',{current:7,grant:3}),7);
 assert.equal(check('healingDie',{hd:8,spent:2,pool:2}),null);
 assert.equal(check('healingDie',{hd:8,spent:1,pool:2}).spent,2);
 const allowed=['Stunned','Blinded'];
 for(const name of allowed){
  const on=check('toggleCondition',{name,current:[],allowed});
  assert.equal(on.ends,name==='Stunned');
  assert.deepEqual(check('toggleCondition',{name,current:on.conditions,allowed}),{adding:false,ends:false,conditions:[]});
 }
});
const calc=(mk,...levels)=>check('intensity',{mk,dipMax:2,classes:levels.map((level,id)=>({level,id,name:'X'}))});
test('fractional ranking and approval',()=>{
 const c=calc('variant',1,3);assert.equal(c.floor,1);assert.equal(c.eligible,true);
 assert.deepEqual(c.value,{n:7,d:4});assert.deepEqual(c.terms.map(t=>t.id),[1,0]);
 assert.equal(check('effective',c),1);assert.equal(check('effective',{...c,approved:2}),2);
 assert.equal(check('effective',{...c,approved:3}),1);
 assert.equal(calc('variant',4,2).eligible,false);
 assert.equal(calc('standard',4,2).eligible,false);
 assert.deepEqual(calc('narrativeB',4,2,1).value,{n:7,d:2});
 assert.deepEqual(calc('variant',3,3,3).terms.map(t=>t.idx),[0,1,2]);
});
test('all four methods across three-class builds, no floating point threshold error',()=>{
 for(let a=1;a<=20;a++)for(let b=0;b<=10;b++)for(let c=0;c<=6;c++)for(const mk of ['standard','variant','narrativeA','narrativeB']){
  const result=calc(mk,a,b,c);
  const levels=[a,b,c].sort((x,y)=>y-x);
  let twelfths=levels.reduce((v,l,i)=>v+l*((mk==='variant'||mk==='narrativeB'&&l>2)?[6,3,2][i]:6),0);
  assert.equal(result.value.n*12,twelfths*result.value.d);
  assert.equal(result.eligible,twelfths%12>=9);
 }
});
test('Path rulings and separate resource pools',()=>{
 assert.equal(check('mem',{eff:4,mod:3,cus:2,pb:4}).total,17);
 const p=check('pools',{level:10,eff:5,res:{bite:0,damocles:1,blade:3}});
 assert.deepEqual(p.bite,{cur:0,max:5});assert.equal(p.consume.cur,5);
 assert.equal(p.damocles.max,2);assert.equal(p.blade.max,3);
 assert.deepEqual(check('power',{action:'damocles',cur:2}),{blade:3,damocles:1});
 assert.equal(check('power',{action:'damocles',cur:0}),null);
 assert.deepEqual(check('blade',{left:3,amount:25,temp:4,focus:2}),{blade:2,focus:3,thp:12,hpTemp:12});
 assert.deepEqual(check('damage',{floor:1,amount:65,hp:9,temp:15}),{hpCur:1,hpTemp:0,lost:8,fromTemp:15});
 assert.equal(check('damage',{floor:1,hp:0,temp:0,amount:5}).hpCur,0);
 assert.equal(check('power',{action:'feed',cur:4,eff:5,horizon:true}).hunger,4);
 assert.equal(check('power',{action:'hunger',cur:2,gulp:true}),2);
 assert.equal(check('power',{action:'crystal',cur:8,level:4}).amber,24);
});
test('rests, hit dice, concentration, healing, no extra temporary health',()=>{
 const b={path:'Erudition',eff:4,L:9,res:{nodes:7,damocles:0,blade:2,amber:2},hdSpent:{6:5,12:2},exhaustion:2,cres:{ki:1,sorc:3},resources:[{k:'ki',rest:'short'},{k:'sorc',rest:'long'}]};
 const short=check('rest',b),long=check('rest',{...b,kind:'long'});
 assert.equal(short.res.nodes,13);assert.equal(short.res.blade,0);assert.equal(short.res.damocles,0);
 assert.deepEqual(short.cres,{sorc:3});assert.equal(long.res.damocles,undefined);
 assert.equal(long.hpCur,null);assert.equal(long.conc,null);assert.equal(long.exhaustion,1);
 assert.deepEqual(long.hdSpent,{6:3,12:0});assert.equal(short.taste,'');
 assert.equal(check('heal',{hp:0,max:20,amount:25}).deathF,0);
 assert.equal(check('conc',{dmg:99,rules:'2024'}),30);
 assert.equal(check('conc',{dmg:99,rules:'2014'}),49);
 assert.equal(check('conc',{dmg:3}),10);
});
test('spell selection and spending, pact slots, no double spend',()=>{
 const b={slots:[3,2,1],pact:[1,2],used:{1:3,2:1},pactUsed:0,level:2};
 assert.deepEqual(check('slots',b).choices.map(c=>c.v),['s2','p','s3']);
 assert.deepEqual(check('slots',{...b,pick:'p'}).patch,{pactUsed:1});
 assert.equal(check('slots',{...b,pick:'p',pactUsed:1}).patch,undefined);
 assert.equal(check('slots',{...b,pick:'s2'}).patch.slotsUsed[2],2);
 assert.equal(check('slots',{...b,pick:'s1'}).patch,undefined);
});
test('suit and darkvision',()=>{
 assert.equal(check('dark',{race:120,cls:90,suit:true}).ft,90);
 assert.equal(check('dark',{race:120,cls:30,suit:true}).ft,60);
 assert.equal(check('dark',{race:120,cls:30,suit:false}).ft,120);
 assert.equal(check('mishap',{on:true,mishap:'zero',before:10,after:0}),true);
 assert.equal(check('mishap',{on:true,mishap:20,dmg:19}),false);
});
test('coin exchange never loses change',()=>{
 const rates={cp:1,sp:10,ep:50,gp:100,pp:1000};
 for(const from in rates) for(const to in rates) for(const amount of [1,7,31,239]){
 const {coins}=check('coins',{rates,from,to,amount,coins:{[from]:amount}});
 assert.equal(check('coins',{coins,rates}),amount*rates[from]);
 }
});
test('dice, modifiers, advantage, exhaustion, crit modes',()=>{
 const keep=Math.random;
 try{
 Math.random=()=>0;
 assert.equal(check('damageRoll',{expr:'2D6+3',crit:true}).total,7);
 assert.equal(check('damageRoll',{expr:'2D6+3',crit:false}).total,5);
 assert.equal(check('roll','1000D6+2').total,1002);
 assert.equal(check('roll','2d20-1d4+5').total,6);
 assert.equal(check('quick',{expr:'d20-DEX+PB',m:{DEX:-2},pb:3}).rest,'+2+3');
 assert.equal(check('quick',{expr:'1d6-DEX',m:{DEX:-2}}).expr,'1d6+2');
 assert.equal(check('quick',{expr:'1d20+1d20'}).check,false);
 assert.equal(check('quick',{expr:'d20+2d6'}).check,true);
 for(const expr of ['2d6*2','1d6/2','0d4','1d0','1001d4','d6+','d6+abc'])assert.equal(check('quick',{expr}),null);
 let flip=false;Math.random=()=> (flip=!flip)?0.999999:0;
 const a=check('d20',{mode:'adv',mod:5,rules:'2024',ex:2});
 assert.equal(a.total,21);assert.equal(a.nat,'crit');
 assert.equal(check('d20',{mode:'dis',mod:30}).nat,'fumble');
 const list=[['d','A'],['f','B']];
 assert.equal(check('crit',{mode:'off',list}),null);
 assert.equal(check('crit',{mode:'dramatic',list})[1],'A');
 assert.equal(check('crit',{mode:'both',list,avoid:'A'})[1],'B');
 }finally{Math.random=keep}
});
test('encounters and initiative',()=>{
 const x=check('encounter',{levels:[1,1],table:[[25,50,75,100]],monsters:[{xp:50,c:2}]});
 assert.equal(x.diff,'Hard');assert.equal(x.adj,150);
 assert.deepEqual(check('advance',{turn:2,round:1,len:3}),{turn:0,round:2});
 assert.equal(check('init',[{b:-20},{b:20}]).list[0].b,20);
});
test('XP, class and item modifiers',()=>{
 assert.equal(check('level',{level:3,hd:10,mode:'manual',manual:10,asi:[4]}).bonus,4);
 assert.equal(check('levelHp',{hp:12,before:20,max:28}),20);
 assert.equal(check('magic',{mi:'Gauntlets of Ogre Power'}).set.STR,19);
 assert.equal(check('resource',{k:'rage',l:20}).max,0);
 assert.equal(check('resource',{k:'binsp',l:5,cha:4}).rest,'short');
 assert.equal(check('point',{STR:15,DEX:15,CON:15,INT:8,WIS:8,CHA:8}),27);
});
const stats=(build,rows,more={})=>check('stats',{build:{base:{STR:10,DEX:10,CON:10,INT:10,WIS:10,CHA:10},bonus:{},ovr:{},skills:{},cpicks:{},coins:{},speed:30,ruleset:'2014',...build},
 rows:rows.map((r,i)=>({i,start:i===0,sub:'',...r})),classSaves:[],inc:{},L:rows.reduce((n,r)=>n+r.level,0),effects:[],skills:[],...more});
test('every level grants at least one HP',()=>{
 const con=CON=>({base:{STR:10,DEX:10,CON,INT:10,WIS:10,CHA:10}});
 assert.equal(stats(con(2),[{key:'wizard',level:2,hd:6}]).hpMax,3);
 const fighter=[{key:'fighter',level:1,hd:10}];
 assert.equal(stats(con(4),fighter).hpMax,7);
 const step=check('level',{level:1,hd:10,mode:'roll',roll:1,con:-3,bonus:0});
 assert.equal(stats({...con(4),hpBonus:step.bonus},[{key:'fighter',level:2,hd:10}]).hpMax,8);
 assert.equal(stats(con(14),[{key:'rogue',level:12,hd:8}]).hpMax,87);
 assert.equal(check('level',{level:3,hd:10,mode:'manual',manual:10,con:2}).bonus,4);
});
test('class movement looks at worn armor, not a typed AC',()=>{
 const monk=[{key:'monk',level:2,hd:8}],barb=[{key:'barbarian',level:5,hd:12}];
 const wear=(name,kind)=>[{armor:name},{worn:[name,kind,11,0,false]}];
 assert.equal(stats({},monk).speed,40);
 assert.equal(stats({acOverride:18},monk).speed,40);
 assert.equal(stats({shield:true},monk).speed,30);
 let [b,m]=wear('Leather','light');assert.equal(stats(b,monk,m).speed,30);assert.equal(stats(b,barb,m).speed,40);
 [b,m]=wear('Chain mail','heavy');assert.equal(stats(b,barb,m).speed,30);
});
test('item order never changes a score and Primal Champion never lowers one',()=>{
 const amulet=check('magic',{mi:'Amulet of Health'}),stone=check('magic',{mi:'Ioun Stone of Fortitude'}),belt=check('magic',{mi:'Belt of Storm Giant Strength'});
 const con=effects=>stats({},[{key:'fighter',level:1,hd:10}],{effects}).score.CON;
 assert.equal(con([amulet,stone]),19);assert.equal(con([stone,amulet]),19);
 const b=effects=>stats({base:{STR:20,DEX:10,CON:16,INT:10,WIS:10,CHA:10}},[{key:'barbarian',level:20,hd:12}],{effects}).score;
 assert.deepEqual([b([]).STR,b([]).CON,b([belt]).STR],[24,20,29]);
});
test('critical dice double past 1000',()=>{
 assert.equal(check('damageRoll',{expr:'501d1',crit:true}).total,1002);
 assert.equal(check('damageRoll',{expr:'1000d1',crit:true}).total,2000);
 assert.equal(check('damageRoll',{expr:'5000d1',crit:false}).total,1000);
});
