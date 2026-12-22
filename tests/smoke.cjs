// Run with the parent project's Electron binary. No live profile or desktop bridge.
const {app,BrowserWindow}=require('electron');
const fs=require('node:fs'), path=require('node:path'), os=require('node:os');
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'astral-smoke-'));
app.setPath('userData',temp);
app.disableHardwareAcceleration();
const web=path.resolve(__dirname,'../web');
for (const file of ['engine.js','rules.js']) fs.copyFileSync(path.join(web,file),path.join(temp,file));
const html=fs.readFileSync(path.join(web,'index.html'),'utf8').replace('  /* ================= Init ================= */',
'window.testAL={rosterBackup,deleteCharacter,restoreDeleted,binIndex,showDeleted,org,historyFor,slog,storeRoster,storeCamps,cleanCamp,get camps(){return camps},offerLoad, applyLoad, openCharacter, rollQuick, quickFormula, saveText, foundryActor, runFolderSync,folderLock,render,get roster(){return roster},get state(){return state},get roll(){return lastRoll}};');
fs.writeFileSync(path.join(temp,'index.html'),html);
fs.writeFileSync(path.join(temp,'desktop.js'),`window.files={};window.stamp=1;window.alDesktop={folder:{onChange(){},list:async()=>({path:'test',files:Object.entries(files).map(([name,f])=>({name,mtime:f.mtime}))}),read:async n=>files[n].data,write:async(n,data,t)=>{if(files[n]?.mtime!==t)throw Error('version');files[n]={data,mtime:++window.stamp};return window.stamp;}}}`);
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,webPreferences:{partition:'smoke',sandbox:true,contextIsolation:true}});
 const errors=[];
 w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 await w.loadFile(path.join(temp,'index.html'));
 const generated=process.argv.includes('--generated');
 const example=generated ? JSON.parse(await w.webContents.executeJavaScript('testAL.saveText()')) : null;
 const saves=generated
   ? ['A','B'].map(name=>JSON.stringify({...example,state:{...example.state,name}}))
   : ['Firefly','Sylvia-Lynx'].map(n=>fs.readFileSync(path.resolve(__dirname,'../../test-characters',n+'-character.json'),'utf8'));
 const result=await w.webContents.executeJavaScript('('+exercise.toString()+')('+JSON.stringify(saves)+')');
 if(errors.length)throw Error(errors.join('\n'));
 console.log(JSON.stringify(result));
 app.exit(0);
}).catch(e=>{console.error(e);app.exit(1)});
async function exercise(saves){
 const a=window.testAL;
 function check(x,msg){if(!x)throw Error(msg)}
 const ids=[];
 for(const s of saves){
  a.offerLoad(s,'test');a.applyLoad();ids.push(a.roster.active);
  check(JSON.parse(a.saveText()).state.name===JSON.parse(s).state.name,'legacy save');
  check(a.foundryActor().name===a.state.name,'Foundry export');
 }
 check(a.openCharacter(ids[0]),'switch');
 check(a.state.name===JSON.parse(saves[0]).state.name,'active');
 await a.folderLock(a.runFolderSync);
 const before=a.roster.order.length;
 const file=Object.keys(files).find(n=>JSON.parse(files[n].data).characterId===ids[0]);
 check(file,'saved file');
 files['custom.json']=files[file];delete files[file];
 await a.folderLock(a.runFolderSync);
 check(a.roster.order.length===before && a.roster.active===ids[0],'rename preserved identity');
 const other=Object.keys(files).find(n=>JSON.parse(files[n].data).characterId===ids[1]);
 delete files[other];
 const pending=a.folderLock(a.runFolderSync);
 await new Promise(resolve=>setTimeout(resolve,50));
 check(document.querySelector('#folderAsk').open,'single missing file confirmation');
 document.querySelector('#folderAskKeep').click();
 await pending;
 check(a.roster.order.includes(ids[1]) && files[other],'recreated missing file');
 a.state.notes='local edit';a.render();
 const outside=JSON.parse(files['custom.json'].data);outside.state.notes='external edit';
 files['custom.json']={data:JSON.stringify(outside),mtime:++window.stamp};
 await a.folderLock(a.runFolderSync);
 check(Object.values(files).some(f=>JSON.parse(f.data).state.notes==='local edit'),'local preserved');
 check(JSON.parse(files['custom.json'].data).state.notes==='external edit','external preserved');
 const random=Math.random; Math.random=()=>0;
 for(const [f,t] of [['2d20+5',7],['5-1d20',4],['1d20+5',6],['2D6+3',5],['2d6+3',5],['1d20+1d20',2]]){
  a.rollQuick('test',f,'');check(a.roll.total===t,f+' got '+a.roll.total);
 }
 Math.random=random;
 for(const f of ['2d6*2','1d8/2','1d6+abc5','1d0'])check(!a.quickFormula(f),f);
 const id=a.roster.active;
 a.camps.push(a.cleanCamp({id:'C',name:'Adventure',chars:[id],notes:'note'}));a.storeCamps();
 const org=a.org();org.pin[id]=1;org.tags[id]=['Tag'];org.arch[ids[1]]=1;a.storeRoster();
 a.slog('heal','Recovered',{v:2});
 const backup=a.rosterBackup(),i=backup.ids.indexOf(id);
 check(backup.history[i].rolls.length && backup.history[i].log.some(e=>e.x==='Recovered'),'backup histories');
 const start=a.roster.order.length;
 a.offerLoad(JSON.stringify(backup),'test');a.applyLoad();
 const copy=a.roster.order[start+i],camp=a.camps.at(-1);
 check(copy!==id && camp.id!=='C' && camp.chars.includes(copy),'remapped campaign');
 check(a.historyFor(a.roster.order[start+backup.ids.indexOf(ids[1])]).arch,'archive');
 const intact=()=>JSON.stringify(a.historyFor(copy))===JSON.stringify(backup.history[i]);
 check(intact(),'backup roundtrip');
 check(a.openCharacter(copy),'open copy');
 a.deleteCharacter(copy,true);
 check(!camp.chars.includes(copy)&&!a.roster.order.includes(copy),'delete');
 check(a.restoreDeleted(a.binIndex()[0].key)&&camp.chars.includes(copy)&&intact(),'restore');
 a.deleteCharacter(copy,true);a.showDeleted();
 const forget=document.querySelector('[data-forget]');
 forget.click();check(a.binIndex().length===1,'confirm');forget.click();check(!a.binIndex().length,'remove recovery');
 return {characters:ids.length,switch:true,foundry:true,rename:true,conflict:true,dice:10,backup:true,recovery:true};
}
