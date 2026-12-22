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
 // Hidden windows have no compositor to finish animated page transitions.
 document.documentElement.dataset.motion=window.animateTest?'full':'off';
 const click=id=>document.getElementById(id).click();
 const wait=()=>new Promise(r=>setTimeout(r,170));
 const check=(ok,msg)=>{if(!ok)throw Error(msg+' '+locationKey())};
 const mouse=button=>window.dispatchEvent(new MouseEvent('mouseup',{button,cancelable:true}));
 await wait();
 check(inHome && lastCalc && lastDerived && !document.querySelector('#stats').children.length,'home calculations without sheet');
 offerLoad('not a save','test');
 check(inHome,'invalid import stays on home');
 const original=roster.active;
 click('introNew');await wait();
 const name=document.querySelector('#wzName');name.value='Rules regression';name.dispatchEvent(new Event('input',{bubbles:true}));
 click('wzNext');await wait();
 mouse(3);await wait();check(wzStep==='basics'&&state.name==='Rules regression','creator back');
 mouse(4);await wait();check(wzStep==='class','creator forward');
 for(const id of ['details','powers','story']){click('tab-'+id);await wait()}
 document.querySelector('.tabbar [data-go="-1"]').click();await wait();check(activeTab==='powers','back');
 window.history.forward();await wait();check(activeTab==='story','native forward');
 window.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowLeft',altKey:true,cancelable:true}));await wait();check(activeTab==='powers','alt left');
 click('tab-share');await wait();check(document.querySelector('.tabbar [data-go="1"]').disabled,'branch');
 showHome();for(let i=0;i<14&&!inHome;i++)await wait();check(inHome,'home');
 await wait();window.history.back();await wait();check(!inHome&&activeTab==='share'&&state.name==='Rules regression','return');
 const second=roster.active;
 const open=async id=>{
   showHome();for(let i=0;i<16&&!inHome;i++)await wait();
   check(inHome,'home before switch');
   await wait();
   document.querySelector('#hcList [data-hc-open="'+id+'"]').click();
   for(let i=0;i<16&&inHome;i++)await wait();
   check(!inHome&&roster.active===id&&activeTab==='details'&&document.querySelector('#stats').children.length,'open details');
   check(document.querySelector('#stName').textContent===state.name,'overview name');
   click('tab-builder');await wait();
   check(document.querySelector('#shName').value===state.name,'play name');
   click('mode-edit');await wait();
   check(document.querySelector('#wzName').value===state.name,'creator name');
 };
 await open(original);await open(second);
 check(state.name==='Rules regression','switch did not lose edit');
 save();return 'PASS navigation '+innerWidth;
}
app.on('window-all-closed',()=>{});
app.whenReady().then(async()=>{
 const errors=[];
 for(const width of [375,768,1366,2560]){
 const opts={show:false,width,height:850,useContentSize:true,webPreferences:{offscreen:width===1366,partition:'test'+width,backgroundThrottling:false}};
 const win=new BrowserWindow(opts);
 win.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 await win.loadFile(page);
 console.log(JSON.stringify(await win.webContents.executeJavaScript('window.animateTest='+(width===1366)+';play()')));
 const reopened=new BrowserWindow(opts);
 win.destroy();
 await reopened.loadFile(page);
 if(!await reopened.webContents.executeJavaScript('new Promise(resolve=>setTimeout(()=>resolve(document.body.innerText.includes("Rules regression")),400))'))throw Error('reload');
 reopened.destroy();
 }
 if(errors.length)throw Error(errors.slice(0,5).join('\n'));
 app.exit(0);
}).catch(e=>{console.error(e);app.exit(1)});
