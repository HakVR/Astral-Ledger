const {app,BrowserWindow}=require('electron');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'ledger-health-'));
app.setPath('userData',tmp);
app.disableHardwareAcceleration();
const root=path.join(__dirname,'../web');
for(const f of ['engine.js','rules.js','desktop.js'])fs.copyFileSync(path.join(root,f),path.join(tmp,f));
const page=path.join(tmp,'index.html');
fs.writeFileSync(page,fs.readFileSync(path.join(root,'index.html'),'utf8').replace('  /* ================= Init ================= */',()=> 'window.healthTest='+exercise.toString()+';'));
async function exercise(){
 const check=(x,msg)=>{if(!x)throw Error(msg)};
 const click=id=>{const el=document.querySelector(id);check(el,id);el.click()};
 const set=(id,v)=>{const el=$(id);el.value=v;for(const t of ['input','change'])el.dispatchEvent(new Event(t,{bubbles:true}))};
 const ok=()=>click('#infoActs [data-ia="0"]');
 closeIntro();hideHome();state=blankState();state.name='Test fighter';state.path='Hunt';
 state.classes=[{name:'Fighter',level:6,sub:'Champion',id:'test'}];
 const b=state.build;
 Object.assign(b,{hpCur:32,hpMaxOverride:40,hpTemp:5});
 setTab('builder');hydrate();setShMode('sheet');render();
 check(maxHP()===40,'max');
 click('#healthTools');set('#ctType','fire');set('#ctMode','resist');set('#ctValue','17');
 check($('#ctResult').textContent.includes('8 damage'),'resistance preview');
 check(b.hpTemp===5&&b.hpCur===32,'no preview mutation');ok();
 check(b.hpTemp===0&&curHP()===29,'HP after resistance '+curHP());
 click('#healthTools');click('#infoActs [data-ia="2"]');
 check(curHP()===32&&b.hpTemp===5,'undo');
 click('#healthTools');set('#ctType','cold');set('#ctMode','immune');set('#ctValue','999');set('#ctReduce','8');ok();
 check(maxHP()===32&&curHP()===32&&b.hpTemp===5,'immunity');
 click('#healthTools');set('#ctReduce','0');click('#infoActs [data-ia="1"]');
 check(curHP()===32&&maxHP()===40,'reduction cleared without healing');
 click('#healthTools');set('#ctType','acid');set('#ctMode','vulnerable');set('#ctValue','39');
 click('#ctInjury');click('#ctMassive');ok();
 check(curHP()===0&&b.deathF===3&&b.injuries.length===1,'massive damage');
 set('#hpAmt','50');click('#hpHeal');check(curHP()===40&&b.deathF===0,'quick heal');
 click('#diceOptions');set('#criticalChoice','max');click('#privateChoice');ok();
 const n=loadRolls(roster.active).length;
 rollDamage('Attack','2d6+5 slashing',true);check(lastRoll.total>=19&&lastRoll.total<=29,'max crit');
 check(loadRolls(roster.active).length===n,'private');
 click('#rcBtns [data-rc="again"]');check(lastRoll.total<=17,'roll again');
 click('#rollClose');click('#qrAdd');set('#qrName','Burst');set('#qrForm','2d6+STR');set('#qrRetry','1, 2');click('#qrExplode');ok();
 click('#qrList [data-qr]');check(lastRoll.label==='Burst'&&lastRoll.redo.kind==='pool','macro roll');
 const parsed=parseState(JSON.parse(JSON.stringify(state))).build;
 check(parsed.damageDefenses.acid==='vulnerable'&&parsed.injuries.length===1&&parsed.critRule==='max'&&parsed.qr[0].explode&&parsed.qr[0].reroll==='1, 2','round trip');
 click('#rollClose');click('#healthTools');
 await new Promise(r=>setTimeout(r,150));
 const tools=$('.combat-tools');check(tools.scrollWidth<=tools.clientWidth+2,'dialog overflow '+innerWidth);
 return innerWidth+' OK';
}
app.on('window-all-closed',()=>{});
app.whenReady().then(async()=>{
 for(const width of [375,1366]){
 const w=new BrowserWindow({show:false,width,height:830,useContentSize:true,webPreferences:{partition:'health'+width,backgroundThrottling:false}});
 await w.loadFile(page);
 console.log(await w.webContents.executeJavaScript('healthTest()'));
 w.destroy();
 }
 app.exit(0);
}).catch(e=>{console.error(e);app.exit(1)});