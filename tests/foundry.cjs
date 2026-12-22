// Run via Electron. Keep all character, cache and settings writes in a scratch profile.
const {app,BrowserWindow}=require('electron');
const fs=require('node:fs'), path=require('node:path'), os=require('node:os');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ledger-foundry-'));
app.setPath('userData',dir);
app.disableHardwareAcceleration();
const src=path.join(__dirname,'../web');
for(const file of ['desktop.js','engine.js','rules.js'])fs.copyFileSync(path.join(src,file),path.join(dir,file));
let html=fs.readFileSync(path.join(src,'index.html'),'utf8');
const file=path.join(dir,'index.html');
fs.writeFileSync(file,html.replace('  /* ================= Init ================= */',()=> 'window.testActor='+exercise.toString()+';'));
function exercise(){
  const check=(ok,label)=>{if(!ok)throw Error(label)};
  closeIntro(); hideHome();
  state=blankState(); state.name='Foundry test'; state.path='Hunt'; state.method='standard';
  state.classes=[{name:'Fighter',level:6,sub:'Champion',id:'a'}];
  setTab('builder'); hydrate(); render();
  const flags=a=>a.flags['hsr-path-intensity'].data;
  const original=foundryActor();
  check(flags(original).critRule==='double'&&!flags(original).qr.length,'defaults');
  check(original.flags.dnd5e.weaponCriticalThreshold===19,'champion');
  const b=state.build;
  Object.assign(b,{hpTemp:7,hpCur:16,hpReduction:4,injuries:['Bruised'],
    defenses:'Situational resistance outdoors',damageDefenses:{cold:'resist',fire:'immune',acid:'vulnerable'},
    qr:[{id:'a',n:'Burst',f:'2d6+STR',explode:true,reroll:'1,2'}],critRule:'max'});
  render();
  const before=JSON.stringify(state);
  const out=JSON.parse(JSON.stringify(foundryActor()));
  check(before===JSON.stringify(state),'export mutated build');
  const data=flags(out), hp=out.system.attributes.hp, t=out.system.traits;
  check(hp.max===original.system.attributes.hp.max-4&&!hp.tempmax&&hp.value===16&&hp.temp===7,'reduction applied once');
  check(t.dr.value.join()==='cold'&&t.di.value.join()==='fire'&&t.dv.value.join()==='acid','typed traits');
  check(t.dr.custom===b.defenses,'legacy text');
  check(data.hpReduction===4&&data.defenses.fire==='immune'&&data.injuries[0]==='Bruised','health flags');
  check(data.critRule==='max'&&data.qr[0].explode&&data.qr[0].reroll==='1,2'&&data.qr[0].f==='2d6+STR','dice flags');
  check(data.path==='Hunt'&&out.items.some(x=>x.type==='subclass'&&x.name==='Champion'),'original Path and class data');
  const set=(s,v,ev='input')=>{const el=document.querySelector(s);el.value=v;el.dispatchEvent(new Event(ev,{bubbles:true}))};
  const add=(kind,fields)=>{
    openHB(kind);
    for (const [k,v] of Object.entries(fields)) set('#hbForm [name='+k+']',v);
    document.querySelector('#hbForm').requestSubmit();
    check(HB[kind].length,kind);
    document.querySelector('#hbClose').click();
  };
  setShMode('edit');goStep('class');
  add('classes',{n:'Starwright',hd:10,cast:'full',x:'1 | Glow | Bright light'});
  add('subclasses',{n:'Moon',parent:'starwright',x:'3 | Tide | Dark water'});
  add('species',{n:'Lunar',speed:40,dv:90,x:'Moonlight'});
  add('weapons',{n:'Plasma',dice:'2d6',damage:'fire'});
  add('spells',{n:'Sparkle',l:2,x:'A spark'});
  set('[data-ec=cls]','starwright','change');set('[data-ec=sub]','Moon','change');
  goStep('species');set('#spSel','Lunar','change');
  setShMode('sheet');set('#wpnAdd','Plasma','change');addSpellFrom(spellByName('Sparkle'));
  render();
  const brew=foundryActor();
  const item=(type,name)=>brew.items.find(x=>x.type===type&&x.name===name)?.system;
  check(item('class','Starwright')?.hitDice==='d10'&&item('subclass','Moon')?.classIdentifier==='starwright','homebrew class links');
  check(item('feat','Glow')&&item('feat','Tide'),'homebrew features');
  check(item('race','Lunar')&&brew.system.attributes.senses.darkvision===90,'homebrew species');
  check(item('spell','Sparkle')?.level===2,'homebrew spell');
  const parts=item('weapon','Plasma')?.damage.parts[0];
  check(parts?.[0].includes('2d6')&&parts[1]==='fire','homebrew weapon');
  return JSON.stringify({actor:out,state:JSON.parse(before)});
}
app.whenReady().then(async()=>{
  const win=new BrowserWindow({show:false,webPreferences:{partition:'foundry-tests'}});
  await win.loadFile(file);
  const {actor,state}=JSON.parse(await win.webContents.executeJavaScript('window.testActor()'));
  console.log('Foundry actor and homebrew checks passed');
  if(process.env.LEDGER_TEST_MODULE){
    const assert=require('node:assert/strict');
    const load=name=>import(require('node:url').pathToFileURL(path.resolve(process.env.LEDGER_TEST_MODULE,'scripts',name+'.mjs')).href);
    const {fromAppFile,readData,toFlag}=await load('logic');
    const {adjust,defense}=await load('play');
    const data=fromAppFile(actor), raw=fromAppFile({state}), saved=readData(toFlag(data));
    for(const key of ['defenses','critRule','qr','hpReduction','injuries','path']){
      assert.deepEqual(data[key],actor.flags['hsr-path-intensity'].data[key],key);
      assert.deepEqual(data[key],raw[key],key);
      assert.deepEqual(data[key],saved[key],key);
    }
    for(const [type,value,temp] of [['cold',16,2],['fire',16,7],['acid',1,0],['force',12,0]]){
      const hp=actor.system.attributes.hp;
      const result=adjust(hp,11,defense(type,actor.system.traits,data.defenses));
      assert.deepEqual(result,{value,temp,max:hp.max});
    }
    console.log('Module import, flag round trip and damage checks passed');
  }
  win.destroy();app.exit(0);
}).catch(e=>{console.error(e);app.exit(1)});
