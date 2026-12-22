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
fs.writeFileSync(page,fs.readFileSync(source,'utf8').replace('  /* ================= Init ================= */',()=> 'window.play='+exercise.toString()+';'));
async function exercise(){
 const check=(x,m)=>{if(!x)throw Error(m)};
 const click=id=>{const el=document.querySelector('#pathRes [data-resact="'+id+'"]');check(el&&!el.disabled,id);el.click()};
 state=blankState();state.name='Rules regression';state.path='Hunt';state.method='standard';
 state.classes=[{name:'Fighter',level:12,sub:'Champion',id:'a'}];
 state.choices={'Hunt.archetype':'sword'};state.saveAbility='WIS';
 const b=state.build;b.hpCur=10;b.hpTemp=0;b.res={};
 hideHome();setTab('builder');hydrate();render();
 check(curEff()===6,'intensity');
 setShMode('edit');goStep('path');
 const chooseArchetype=value=>{
  const sel=document.querySelector('#buildPowers [data-choice="archetype"]');
  check(sel,'creator archetype');sel.closest('details').open=true;
  sel.value=value;sel.dispatchEvent(new Event('change',{bubbles:true}));
  check(getChoice('archetype')===value&&document.querySelector('#buildPowers [data-choice="archetype"]').value===value,'path choice sync');
 };
 chooseArchetype('chaser');chooseArchetype('sword');
 for(const p of WRITTEN){
  state.path=p;render();
  check(document.querySelectorAll('#buildPowers details').length===6,p+' creator tiers');
 }
 state.path='Hunt';render();setShMode('sheet');
 const original=Math.random;
 Math.random=()=>0;
 startConc('Test spell',true);
 click('damoclesCast');document.querySelector('[data-cc="keep"]').click();
 check(b.conc.name==='Test spell'&&b.res.damocles==null&&!b.res.blade,'cancelled cast spent resources');
 click('damoclesCast');document.querySelector('[data-cc="switch"]').click();
 check(b.conc.name==='Sword of Damocles'&&b.res.damocles===1&&b.res.blade===3,'first cast');
 click('damoclesHit');check(b.hpTemp===2&&b.res.blade===2&&b.res.focus===1,'hit');
 endConc('test');click('damoclesBreak');check(b.hpTemp===0&&b.hpCur===8&&b.res.blade===0,'psychic damage');
 click('damoclesCast');check(b.res.damocles===0,'second cast');
 click('damoclesHit');click('damoclesHit');click('damoclesHit');
 check(!document.querySelector('#pathRes [data-resact="damoclesHit"]'),'fourth activation');
 shortRest();check(b.res.damocles===0,'short rest');
 longRest();check(!b.conc&&b.res.blade===0&&b.res.damocles==null,'long rest');
 Math.random=original;
 state.path='Trailblaze';hydrate();render();const points=wayMax(6,lastDerived);
 click('onward');check(b.res.onward===5&&b.res.way===points-1,'onward cost');
 click('resonate');check(b.res.resonate===0&&b.res.way===points-3,'resonate cost');
 state.path='Preservation';hydrate();render();click('amberHp');check(b.hpTemp===1&&b.res.amber===19,'amber');
 state.path='Destruction';hydrate();render();click('bloodRuin');check(b.res.ruin===1,'ruin');
 state.path='Voracity';hydrate();render();click('hungerTurn');check(b.res.hunger===1,'hunger');
 click('feed');check(b.res.hunger===0&&b.hpTemp===7,'feed');
 for(const id of TAB_IDS){setTab(id);render();check(document.body.dataset.tab===id,id)}
 setTab('builder');
 for(const [tab] of SUBTABS){
   shTab=tab;render();
   if(tab==='spells')check($('#castCards').textContent.length && $('#spBook').children.length,'spellbook after switch');
   if(tab==='inventory')check($('#gearFields').parentElement===$('#st-inventory') && $('#wtSum').textContent.length,'inventory after switch');
   if(tab==='features')check($('#featList').children.length && $('#pathNums').children.length,'features after switch');
   if(tab==='notes')check($('#shNotes').value===b.notes,'notes after switch');
 }
 const previousName=state.name;
 $('#shName').value='Fresh summary';$('#shName').dispatchEvent(new Event('input',{bubbles:true}));
 check(state.name==='Fresh summary','edit in Play');
 const previousCopy=copyText;
 let copied='';
 try {
   copyText=text=>{copied=text};
   $('#copyTop').click();
 } finally { copyText=previousCopy; }
 check(copied.includes('Fresh summary'),'top copy uses current Play data');
 $('#tab-share').click();
 check($('#mdOut').value===copied && mdShort.includes('Fresh summary'),'current summary after editing');
 $('#tab-builder').click();
 $('#shName').value=previousName;$('#shName').dispatchEvent(new Event('input',{bubbles:true}));
 let cards=0,tiers=0,attacks=0;
 for(const path of WRITTEN){
  state.path=path;hydrate();render();
  for(let i=1;i<=6;i++){const tier=tierData(i,ctxFor(i,6,12));check(tier.title,path+i);tiers++}
  const actor=foundryActor();check(actor.flags['hsr-path-intensity'].data.path===path,path+' export');
  const generic=scPathCards(path,false);cards+=generic.length;
  check(scPathCards(path,true).length>0,path+' numbered cards');
  check(typeof buildMarkdown==='function','summary');
 }
 for(const p of OTHER)check(scPathCards(p,false).length===0,p);
 const saved=JSON.stringify(state);
 showHome();
 for(let i=0;i<60&&!inHome;i++)await new Promise(done=>setTimeout(done,25));
 check(inHome,'home transition');
 for(const [tab] of RL_TABS)openRulesPage(tab);
 for(const p of ALL_PATHS)openRulesPage('paths',p);
 check(JSON.stringify(state)===saved,'rules mutated character');
 const cp=cleanCamp({id:'test',name:'Table',chars:[roster.active]});
 camps.push(cp);setHomePage('camp',cp.id);
 for(const tab of ['dash','log','details','combat']){campTab=tab;paintHome()}
 document.querySelector('#fightStart').click();
 check(cp.enc.fight?.list.length===1,'initiative');
 document.querySelector('#fightNext').click();
 check(cp.enc.fight.round===2,'next turn');
 const canvas=document.createElement('canvas');canvas.width=750;canvas.height=1050;
 const jpeg=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg'));
 for(const paper of ['a4','letter']){
 const file=await scPdf([{blob:jpeg,w:750,h:1050}],2.5,3.5,paper);
 check((await file.slice(0,4).text())==='%PDF',paper)}
 const zip=await scZip([{name:'test.jpg',blob:jpeg}]);check((await zip.slice(0,2).text())==='PK','zip');
 hideHome();setTab('builder');render();save();
 return {width:innerWidth,tiers,cards,tabs:TAB_IDS.length,subtabs:SUBTABS.length,ruleTabs:RL_TABS.length,character:state.name};
}
app.on('window-all-closed',()=>{});
app.whenReady().then(async()=>{
 const errors=[];
 for(const width of [375,768,1366,2560]){
 const opts={show:false,width,height:850,useContentSize:true,webPreferences:{partition:'test'+width,backgroundThrottling:false}};
 const win=new BrowserWindow(opts);
 win.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 await win.loadFile(page);
 console.log(JSON.stringify(await win.webContents.executeJavaScript('play()')));
 const reopened=new BrowserWindow(opts);
 win.destroy();
 await reopened.loadFile(page);
 if(!await reopened.webContents.executeJavaScript('new Promise(resolve=>setTimeout(()=>resolve(document.body.innerText.includes("Rules regression")),400))'))throw Error('reload');
 reopened.destroy();
 }
 if(errors.length)throw Error(errors.slice(0,5).join('\n'));
 app.exit(0);
}).catch(e=>{console.error(e);app.exit(1)});
