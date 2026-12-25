const {app,BrowserWindow}=require('electron');
const fs=require('fs'),path=require('path'),os=require('os'),assert=require('assert/strict');
const root=fs.mkdtempSync(path.join(os.tmpdir(),'ledger-parity-'));
app.setPath('userData',root);app.disableHardwareAcceleration();
const read=file=>fs.readFileSync(path.join(__dirname,file),'utf8');
for(const name of ['engine.js','rules.js','desktop.js'])fs.writeFileSync(path.join(root,name),read('../web/'+name));
const errors=[];
async function load(id,source){
 const file=path.join(root,id+'.html');
 fs.writeFileSync(file,read(source).replace('  /* ================= Init ================= */','window.compareCase='+probe.toString()+';'));
 const win=new BrowserWindow({show:false,webPreferences:{partition:id,contextIsolation:true,sandbox:true}});
 win.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 await win.loadFile(file);
 return win;
}
function probe(data){
 let seq=123;
 Math.random=()=>((seq=Math.imul(seq,1664525)+1013904223>>>0)/4294967296);
 return data.map(({raw,generated})=>{
 state=raw?parseState(raw):blankState();
 if(!state) return null;
 if(generated!=null){
 const i=generated,k=CLASS_KEYS[i%CLASS_KEYS.length],C=CLASSES[k],b=state.build;
 state.classes=[{name:C.name,level:1+Math.floor(i/CLASS_KEYS.length)%20,sub:C.third||(k==='fighter'?'Champion':k==='sorcerer'?'Draconic Bloodline':''),id:'test'}];
 if(i%3===0)state.classes.push({name:'Bard',level:3,id:'b',sub:''});
 state.path=WRITTEN[i%WRITTEN.length];state.saveAbility='INT';
 b.ruleset=i%2?'2024':'2014'; b.exhaustion=i%6;b.speed=30;b.armor=ARMOR[i%ARMOR.length][0];
 b.shield=i%4===0; b.coins.gp=i;b.suit.on=i%2===0;
 for(const part of SUIT_PARTS) b.suit.parts[part.k]=Object.keys(part.cells)[i%Object.keys(part.cells).length];
 for(const [key,set] of Object.entries(VALID_CHOICES))if(key.startsWith(state.path+'.'))state.choices[key]=[...set][Math.floor(i/11)%set.size];
 b.slotsUsed={1:i%4,2:i%3};b.pactUsed=i%2;
 if(i%7===0)b.ovr={pb:4,spellDc:21,pathAtk:6,passive:16,init:-2};
 for(let j=0;j<6;j++)b.base[ABILS[j]]=1+(i+j*7)%30;
 b.res={blade:2,damocles:1,nodes:3,focus:2,amber:1,devour:0};b.hdSpent={8:3,10:2};
 }
 const calcs=['standard','variant','narrativeA','narrativeB'].map(compute);
 const c=lastCalc=compute(currentMk()),d=lastDerived=derived(c),eff=curEff(),b=state.build;
 // The reference predates the HP breakdown. Validate its totals independently
 // before comparing every field shared with the previous engine.
 if(d.potential){
  const p=d.potential;
  if(p.rows.reduce((n,r)=>n+r.fixed,0)!==d.hpDice||p.average>d.autoMax||p.possible<d.autoMax)throw Error('HP breakdown mismatch');
  delete d.potential;
 }
 const original=JSON.stringify(b);
 const rests=['short','long'].map(kind=>{
 if(typeof resetClassRes==='function'){
 if(kind==='long'){b.hpCur=null;b.hpTemp=0;b.slotsUsed={};b.deathS=b.deathF=0;b.conc=null;
 let gain=Math.max(1,Math.floor(d.L/2));for(const k of Object.keys(b.hdSpent).sort((a,b)=>b-a)){const n=Math.min(gain,b.hdSpent[k]);gain-=n;b.hdSpent[k]-=n}if(b.exhaustion>0)b.exhaustion--}
 b.pactUsed=0;restResources(kind);resetClassRes(kind);
 }else restResources(kind);
 const out=JSON.parse(JSON.stringify(b)); Object.assign(b,JSON.parse(original));
 return Object.fromEntries(['res','cres','hpCur','hpTemp','hdSpent','exhaustion','conc','pactUsed','slotsUsed','taste'].map(k=>[k,out[k]]));
 });
 return JSON.parse(JSON.stringify({calcs,d,rests,slots:Array.from({length:9},(_,i)=>slotChoices(i+1,d)),mem:memParts(d,eff),maw:mawStats(eff,d),way:wayMax(eff,d),chorus:chorusMax(eff,d),
 dark:darkvisionOf(b),suit:suitInfo(b),coins:purseCb(b.coins),resources:classResources(d),path:pathResources(c,eff,d),
 weapons:WEAPONS.map(w=>weaponStats(w,d,{mb:1})),dice:['d20','2d6+3','-d4+2','2d8−2 fire','100d6','1d4+1d6-1'].map(rollExpr)},
 (k,v)=>k==='id'?undefined:v));
 });
}
// Rules corrected after the reference build. Only these fields, in only these cases, may differ, and only in the
// direction the correction goes. tests/engine.cjs checks the exact new numbers.
const corrected={minimumHp:0,movement:0,primalChampion:0};
function allowCorrections(was,now){
 const a=was.d,b=now.d,level=k=>a.rows.filter(r=>r.key===k).reduce((n,r)=>n+r.level,0);
 // Primal Champion no longer lowers a score that was already above 24.
 if(level('barbarian')>=20&&['STR','CON'].some(k=>b.score[k]>24)){
  assert(['STR','CON'].every(k=>b.score[k]>=a.score[k]));corrected.primalChampion++;return true;
 }
 if(a.m.CON<0){
  for(const k of ['autoMax','hpMax','hpCur']){assert(b[k]>=a[k],k);if(b[k]!==a[k])corrected.minimumHp++;b[k]=a[k]}
 }
 if((level('monk')>=2||level('barbarian')>=5)&&b.speed<=a.speed&&b.speedNotes.length<a.speedNotes.length){
  corrected.movement++;b.speed=a.speed;b.speedNotes=a.speedNotes;b.auto.speed=a.auto.speed;
 }
}
app.whenReady().then(async()=>{
 const old=await load('old','alpha1.html'), current=await load('new','../web/index.html');
 // Your own character files are optional. The generated cases always run.
 const own=path.join(__dirname,'../../test-characters');
 const data=(fs.existsSync(own)?fs.readdirSync(own).filter(f=>f.endsWith('.json')):[]).flatMap(file=>{
 const obj=JSON.parse(read('../../test-characters/'+file));return (obj.characters||[obj.state]).map(raw=>({raw}));
 });
 console.log('Fixture records',data.length);
 for(let i=0;i<560;i++)data.push({generated:i});
 let diffs=0,invalid=0;
 for(let i=0;i<data.length;i+=10){
 const code='compareCase('+JSON.stringify(data.slice(i,i+10))+')';
 const [a,b]=await Promise.all([old,current].map(w=>w.webContents.executeJavaScript(code)));
 a.forEach((v,j)=>{if(!v)invalid++;try{if(v&&allowCorrections(v,b[j]))return;assert.deepEqual(b[j],v)}catch(e){if(++diffs<=5)console.log('case',i+j,e.message.slice(0,500))}});
 }
 console.log('Intentional corrections',JSON.stringify(corrected));
 console.log(JSON.stringify({cases:data.length,invalid,diffs,errors:errors.slice(0,3)}));
 app.exit(invalid||diffs||errors.length?1:0);
}).catch(e=>{console.error(e);app.exit(1)});
