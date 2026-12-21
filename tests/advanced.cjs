const {app,BrowserWindow}=require('electron'),fs=require('fs'),path=require('path');
const tmp=fs.mkdtempSync(path.join(require('os').tmpdir(),'ledger-display-'));
app.setPath('userData',tmp);app.disableHardwareAcceleration();app.on('window-all-closed',()=>{});
const src=path.resolve(__dirname,'../web');
for(const name of ['desktop','engine','rules'])fs.copyFileSync(path.join(src,name+'.js'),path.join(tmp,name+'.js'));
const page=path.join(tmp,'index.html');
fs.writeFileSync(page,fs.readFileSync(path.join(src,'index.html'),'utf8').replace('  /* ================= Init ================= */',()=> 'window.audit={offerLoad,applyLoad,closeIntro,hideHome,setTab,setSkin,setShMode,goStep,render,get state(){return state}};'));
const data=fs.readFileSync(path.resolve(__dirname,'../../test-characters/Sylvia-Lynx-character.json'),'utf8');
app.whenReady().then(async()=>{
 const failures=[];
 for(const width of [1366,375]){
 const w=new BrowserWindow({show:false,width,height:960,useContentSize:true,webPreferences:{partition:'qa'+width,offscreen:true}});
 w.webContents.on('console-message',e=>{if(e.level==='error')failures.push(e.message)});
 const run=s=>w.webContents.executeJavaScript(s);
 await w.loadFile(page);
 await run("audit.closeIntro();audit.hideHome();audit.setSkin('discord',true);audit.offerLoad("+JSON.stringify(data)+",'sample');audit.applyLoad();audit.setTab('builder');audit.setShMode('sheet');true");
 await new Promise(r=>setTimeout(r,2900));
 for(const view of ['advanced']){
 if(view!=='play')await run("audit.setShMode('edit');document.querySelector('[value=advanced] + span').click();true");
 await new Promise(r=>setTimeout(r,420));await run('window.scrollTo(0,0)');await new Promise(r=>setTimeout(r,200));
 const shot=await w.webContents.capturePage();fs.writeFileSync(path.resolve(__dirname,'../'+view+width+'.png'),shot.resize({width:width>500?1000:315}).toPNG());
 console.log(view,width,await run("[document.documentElement.scrollWidth,document.querySelectorAll('#buildFeatures details').length,document.querySelectorAll('#buildPowers details').length]"));
 }
 await run("document.querySelector('[data-page-id=details]').click()");const check=await run(`(()=>{const q=s=>document.querySelector(s),a=audit.state.build.items.length;q('#itemAdd').click();const count=audit.state.build.items.length;audit.setShMode('sheet');const home=q('#st-inventory #gearFields');return !!home&&a+1===count&&count===audit.state.build.items.length})()`);
 if(!check)failures.push('inventory handoff');w.destroy();
 }
 if(failures.length)throw Error(failures.join(' | '));console.log('PASS');app.exit(0)
}).catch(e=>{console.error(e);app.exit(1)})

