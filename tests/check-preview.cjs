const {app,BrowserWindow}=require('electron'),path=require('path'),fs=require('fs');
app.setPath('userData',fs.mkdtempSync(path.join(require('os').tmpdir(),'ledger-view-')));
app.disableHardwareAcceleration();app.on('window-all-closed',()=>{});
app.whenReady().then(async()=>{for(const width of [1366,375]){
const w=new BrowserWindow({show:false,width,height:850,useContentSize:true,webPreferences:{offscreen:true}});
await w.loadFile(path.join(__dirname,'../Mockup/Play.html'));
await w.webContents.executeJavaScript("document.querySelector('[data-act=hit0]').click()");
await new Promise(r=>setTimeout(r,400));fs.writeFileSync(path.join(__dirname,'../Mockup/')+width+'.png',(await w.webContents.capturePage()).resize({width:width>500?900:300}).toPNG());
console.log(await w.webContents.executeJavaScript(`(()=>{const click=x=>document.querySelector(x).click();click('.hurt');click('nav button:nth-child(2)');click('[data-act=chk0]');click('nav button:last-child');click('[data-act=spl1]');return [innerWidth,document.body.scrollWidth,hp,slots,focus,document.querySelector('#recent').children.length]})()`));w.destroy()}app.exit()}).catch(e=>{console.error(e);app.exit(1)})
