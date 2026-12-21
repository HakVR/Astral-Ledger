const {app,BrowserWindow}=require('electron'),fs=require('fs'),path=require('path');
const tmp=fs.mkdtempSync(require('os').tmpdir()+path.sep+'ledger-release-');
app.setPath('userData',tmp);app.disableHardwareAcceleration();app.on('window-all-closed',()=>{});
const version=require('../src-tauri/tauri.conf.json').version;
const file=path.resolve(__dirname,'..',process.argv.includes('--standalone')?'Astral-Ledger-'+version+'.html':'web/index.html');
async function exercise(){
 const q=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
 const check=(ok,n)=>{if(!ok)throw Error(n+' at '+innerWidth)};
 const click=s=>{const b=q(s);check(b&&!b.disabled&&b.getClientRects().length,s);b.click()};
 const wait=()=>new Promise(r=>setTimeout(r,60));
 const layout=label=>{
 check(document.documentElement.scrollWidth<=innerWidth+1,'overflow '+label+' '+document.documentElement.scrollWidth);
 for(const el of all('#tabs .tab,.dd-mode,.wz-dot,#wzNext,#wzBack,#ed-basics .dd-inp')){
 if(!el.getClientRects().length)continue;
 const r=el.getBoundingClientRect();check(r.x>=-1&&r.right<=innerWidth+1,label+' offscreen '+el.outerHTML.slice(0,70));
 }
 };
 click('#introNew');await wait();
 const name=q('#wzName');name.value='Preview audit';name.dispatchEvent(new Event('input',{bubbles:true}));
 check(all('#tabs .tab').length===3,'main tabs');
 const steps=all('#wzSteps [data-wz]').map(b=>b.dataset.wz);check(steps.length===9,'steps');
 for(const s of steps){
 click('[data-wz="'+s+'"]');await wait();check(!q('#ed-'+s).hidden,s);layout(s);
 }
 click('[data-wz=basics]');click('[name=wzMode][value=advanced] + span');check(!q('#ed-class').hidden,'advanced');layout('advanced');
 for(const b of all('#advancedSections button')){
  b.click();await wait();const id=b.dataset.pageId;
  const shown=all('.wz-step:not([hidden])');
  check(id==='all'?shown.length===9:shown.length===1&&shown[0].dataset.step===id,'advanced '+id);layout('advanced '+id);
 }
 click('[name=wzMode][value=guided] + span');click('#wzNext');check(q('.wz-dot.cur').dataset.wz==='class','next');click('#wzBack');
 for(const mode of ['sheet','classic','edit']){click('#mode-'+mode);await wait();check(q('#mode-'+mode).getAttribute('aria-selected')==='true',mode);layout(mode)}
 for(const b of all('#tabs .tab')){b.click();await wait();check(b.getAttribute('aria-selected')==='true',b.textContent);layout(b.textContent)}
 click('#tab-details');
 for(const b of all('#detailNav .tab')){
   click('#'+b.id);await wait();layout(b.textContent);
   check(!q('#tp-'+b.dataset.tab).hidden && q('#tab-details').getAttribute('aria-selected')==='true','details section');
 }
 click('#tab-powers');click('#classRules summary');await wait();
 check(q('#classRules').open&&q('#classList').getClientRects().length&&q('#breakdown').getClientRects().length,'class settings');
 click('[name=method][value=narrative] + span');check(!q('#narrBox').hidden,'method');
 click('#classRules summary');check(q('#tierCard').getClientRects().length,'powers');
 return [innerWidth,document.documentElement.dataset.skin,steps.length];
}
app.whenReady().then(async()=>{
 const failures=[];
 for(const width of [375,768,1366,2560]){
 const w=new BrowserWindow({show:false,width,height:900,useContentSize:true,webPreferences:{partition:'release'+width,backgroundThrottling:false}});
 w.webContents.on('console-message',e=>{if(e.level==='error')failures.push(e.message)});
 const run=s=>w.webContents.executeJavaScript(s);
 await w.loadFile(file);
 if(width!==768){await run("localStorage.setItem('hsr-path-intensity-skin','discord');localStorage.setItem('hsr-path-intensity-fam','discord')");await w.loadFile(file)}
 await new Promise(r=>setTimeout(r,550));
 const result=await run('('+exercise.toString()+')().catch(e=>({failure:e.message}))');
 if(result.failure)failures.push(result.failure);
 else{await w.loadFile(file);await new Promise(r=>setTimeout(r,600));if(!await run("document.body.innerText.includes('Preview audit')"))failures.push('reload '+width)}
 console.log(JSON.stringify(result));w.destroy();
 }
 if(failures.length)throw Error(failures.join(' | '));
 console.log('PASS release UI');app.exit(0)
}).catch(e=>{console.error(e);app.exit(1)})

