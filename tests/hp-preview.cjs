const {app,BrowserWindow}=require('electron');
const fs=require('fs'),path=require('path'),os=require('os');
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'ledger-play-'));
app.setPath('userData',tmp);app.disableHardwareAcceleration();
const src=path.join(__dirname,'../web');
const standalone=process.argv.includes('--standalone');
const version=require('../src-tauri/tauri.conf.json').version;
if(!standalone)for(const file of ['desktop.js','rules.js','engine.js'])fs.copyFileSync(path.join(src,file),path.join(tmp,file));
const page=path.join(tmp,'index.html');
const source=standalone?path.join(__dirname,'../Astral-Ledger-'+version+'.html'):path.join(src,'index.html');
fs.writeFileSync(page,fs.readFileSync(source,'utf8').replace('  /* ================= Init ================= */',()=> 'window.restoreTest=raw=>{closeIntro();hideHome();offerLoad(raw,"test");applyLoad();return [HB.classes.length,HB.weapons.length,HB.spells.length,HB.items.length,HB.feats.length,HB.species.length,HB.subclasses.length,lastDerived.features.some(f=>f.name==="Tide"),state.build.hpSources.length,lastDerived.spell.slots.length]};window.play='+exercise.toString()+';'));
async function exercise(){
 const q=s=>document.querySelector(s),check=(x,s)=>{if(!x)throw Error(s)},click=s=>q(s).click();
 const set=(s,v,ev='input')=>{q(s).value=v;q(s).dispatchEvent(new Event(ev,{bubbles:true}))};
 closeIntro();hideHome();state=blankState();state.name='Rules regression';state.classes=[{name:'Rogue',level:12,id:'test',sub:'Thief'}];
 const b=state.build;b.base.CON=14;b.bonus.CON=0;b.hpTemp=6;
 setTab('builder');hydrate();setShMode('edit');goStep('class');
 click('#manageHp');click('#hpTough');set('#hpOverride',144);
 const r=hpPreviewUpdate(),d=derived(lastCalc,r);
 check(d.hpDice===63&&d.conHP===24&&d.potential.feat===24&&d.autoMax===111&&d.potential.average===105&&d.potential.possible===144&&d.hpMax===144,JSON.stringify([r,d.hpDice,d.conHP,d.potential]));
 return 'PASS';click('[data-hpclose]');check(!b.hpMaxOverride&&b.hpTemp===6,'cancel');
 click('#manageHp');click('#hpTough');set('#hpExtra',4);set('#hpOverride',144);click('#hpSourceAdd');set('.hp-source input','Aura');set('.hp-source input[type=number]',2);set('.hp-source select','Per level');click('#hpForm button[type=submit]');
 check(b.hpMaxOverride===144&&lastDerived.autoMax===139&&b.hpTemp===6,'apply '+lastDerived.autoMax);
 click('#manageHp');set('#hpOverride','');click('#hpForm button[type=submit]');check(lastDerived.hpMax===139,'clear');
 const add=(kind,fields)=>{openHB(kind);for(const [k,v] of Object.entries(fields))set('#hbForm [name='+k+']',v);q('#hbForm').requestSubmit();check(HB[kind].length,kind+q('#brewStatus').textContent);click('#hbClose')};
 add('classes',{n:'Starwright',hd:10,cast:'full',x:'1 | Glow | Bright light'});
 add('subclasses',{n:'Moon',parent:'starwright',x:'3 | Tide | Dark water'});
 add('species',{n:'Lunar',speed:40,dv:90,x:'Moonlight'});
 add('weapons',{n:'Plasma',dice:'2d6',damage:'fire'});
 add('spells',{n:'Sparkle',l:2,x:'A spark'});
 add('items',{n:'Amulet of Stars',ac:2});add('feats',{n:'Bright',x:'Skill'});
 set('[data-ec=cls]','starwright','change');set('[data-ec=sub]','Moon','change');goStep('species');set('#spSel','Lunar','change');
 check(lastDerived.features.some(f=>f.name==='Tide')&&lastDerived.features.some(f=>f.name==='Glow')&&lastDerived.spell.slots.length&&b.speed===40&&b.darkvision===90,'features '+JSON.stringify(state.classes));
 setShMode('sheet');set('#wpnAdd','Plasma','change');addSpellFrom(spellByName('Sparkle'));addMagicItem(magicByName('Amulet of Stars'));
 check(b.attacks.some(x=>x.dmg.includes('2d6'))&&b.spells.some(x=>x.name==='Sparkle'),'weapon/spell');
 const backup=rosterBackup();check(backup.homebrew.classes.length&&parseState(state).build.hpSources.length,'backup');save();
 window.testBackup=JSON.stringify(rosterBackup());
 return 'PASS '+innerWidth;
}
app.on('window-all-closed',()=>{});
app.whenReady().then(async()=>{
 const errors=[];
 for(const width of [375,1366]){
 const opts={show:false,width,height:850,useContentSize:true,webPreferences:{partition:'test'+width,backgroundThrottling:false,offscreen:true}};
 const win=new BrowserWindow(opts);
 win.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 await win.loadFile(page);await new Promise(r=>setTimeout(r,550));
 const result=await win.webContents.executeJavaScript('play().catch(e=>e.stack)');
 if(!result.startsWith('PASS'))throw Error(result);
 console.log(result);
 await new Promise(r=>setTimeout(r,650));const im=await win.webContents.capturePage();fs.writeFileSync(path.resolve(__dirname,'../hp'+width+'.png'),im.crop({x:width>500?420:0,y:0,width:width>500?526:im.getSize().width,height:im.getSize().height}).toPNG());win.destroy();continue;const raw=await win.webContents.executeJavaScript('testBackup');
 const fresh=new BrowserWindow({...opts,webPreferences:{...opts.webPreferences,partition:'restore'+width}});
 await fresh.loadFile(page);
 const actual=await fresh.webContents.executeJavaScript('restoreTest('+JSON.stringify(raw)+')');
 if(actual.slice(0,7).some(n=>n!==1)||!actual[7]||actual[8]!==1||!actual[9])throw Error('restore '+JSON.stringify(actual));
 console.log('Fresh library restore passed');fresh.destroy();
 const reopened=new BrowserWindow(opts);
 win.destroy();
 await reopened.loadFile(page);
 if(!await reopened.webContents.executeJavaScript('new Promise(resolve=>setTimeout(()=>resolve(document.body.innerText.includes("Rules regression")),400))'))throw Error('reload');
 reopened.destroy();
 }
 if(errors.length)throw Error(errors.slice(0,5).join('\n'));
 app.exit(0);
}).catch(e=>{console.error(e);app.exit(1)});


