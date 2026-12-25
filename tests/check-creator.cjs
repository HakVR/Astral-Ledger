const {app,BrowserWindow}=require('electron'),path=require('path'),fs=require('fs');
app.setPath('userData',fs.mkdtempSync(path.join(require('os').tmpdir(),'ledger-view-')));
app.disableHardwareAcceleration();app.on('window-all-closed',()=>{});
app.whenReady().then(async()=>{for(const width of [1366,375]){
const w=new BrowserWindow({show:false,width,height:width===375?1250:980,useContentSize:true,webPreferences:{offscreen:true}});
w.webContents.on('console-message',e=>{if(e.level==='error')console.log(e.message)});
await w.loadFile(path.join(__dirname,'../Mockup/Creator.html'));
await new Promise(r=>setTimeout(r,900));fs.writeFileSync(path.join(__dirname,'../Mockup/creator-')+width+'.png',(await w.webContents.capturePage()).resize({width:width>500?1030:300}).toPNG());
console.log(await w.webContents.executeJavaScript(`(()=>{const click=x=>document.querySelector(x).click();const widths=[innerWidth,document.body.scrollWidth];const steps=[...document.querySelectorAll('[data-wz]')].map(b=>b.dataset.wz);for(const s of steps){click('[data-wz="'+s+'"]');if(document.querySelector('#ed-'+s).hidden)throw Error(s)}click('[data-wz=basics]');click('[value=advanced]');const adv=!document.querySelector('#ed-class').hidden;click('[value=guided]');click('#wzNext');return [widths,steps.length,adv,document.querySelector('.wz-dot.cur').dataset.wz,localStorage.length]})()`));w.destroy()}app.exit()}).catch(e=>{console.error(e);app.exit(1)})
