// Only the Tauri window gets file access. Standalone browsers keep the web app.
(() => {
  const invoke = window.__TAURI__?.core?.invoke;
  if (!invoke || window !== window.top) return;
  const call = (op, name = '', data = '', expected = null) =>
    invoke('folder', {op, name, data, expected});
  // Synchronous reads keep the sheet responsive. Write each turn's mutations in one
  // SQLite transaction and serialize later batches behind the current commit.
  let cache, running, closing=false, scheduled=false;
  const dirty=new Set();
  const ready=(async()=>{
    const changes={};
    for(let i=0;i<localStorage.length;i++){
      const key=localStorage.key(i);
      if(key?.startsWith('hsr-path-intensity-')) changes[key]=localStorage.getItem(key);
    }
    cache=new Map(Object.entries(await invoke('ledger',{op:'load',changes})));
    return {
      getItem:key=>cache.get(key)??null,
      setItem(key,val){
        const text=String(val);
        if(cache.get(key)===text)return;
        cache.set(key,text);changed(key);
      },
      removeItem(key){if(cache.delete(key))changed(key)}
    };
  })();
  function warning(message){
    let bar=document.getElementById('db-warning');
    if(!bar){
      bar=document.createElement('div');bar.id='db-warning';bar.setAttribute('role','alert');
      bar.style.cssText='position:fixed;inset:auto 12px 12px;z-index:2147483647;padding:14px;background:#55182d;color:white;border-radius:10px;font:16px system-ui';
      document.body.appendChild(bar);
    }
    bar.textContent=message+' ';
    const retry=document.createElement('button');retry.textContent='Retry save';
    retry.onclick=()=>flush().catch(report);bar.appendChild(retry);
  }
  function report(error){warning('Save failed. Keep this window open and check disk space. '+String(error))}
  function changed(key){
    dirty.add(key);
    if(!running&&!scheduled){
      scheduled=true;
      queueMicrotask(()=>{scheduled=false;flush().catch(report)});
    }
  }
  async function flush(){
    while(dirty.size||running){
      if(!running){
        const keys=[...dirty];dirty.clear();
        const changes=Object.fromEntries(keys.map(k=>[k,cache.get(k)??null]));
        running=invoke('ledger',{op:'save',changes}).catch(error=>{
          keys.forEach(k=>dirty.add(k));throw error;
        }).finally(()=>{running=null});
      }
      await running;
    }
    document.getElementById('db-warning')?.remove();
  }
  async function close(){
    if(closing)return;
    closing=true;
    try{
      document.activeElement?.blur();
      document.body.inert=true;
      await window.alDesktop.beforeClose?.();
      await flush();
      await invoke('finish_close');
    }catch(error){document.body.inert=false;closing=false;if(!error?.canceled)report(error)}
  }
  window.alDesktop = {ready,flush,close,get closing(){return closing},folder: {
    list: () => call('list'),
    open: () => call('open'),
    choose: () => call('choose'),
    read: (name, stamp) => call('read', name, '', stamp),
    write: (name, text, stamp) => call('write', name, text, stamp),
    rename: (name, to, stamp) => call('rename', name, to, stamp),
    remove: (name, stamp) => call('remove', name, '', stamp),
    onChange: fn => {
      window.addEventListener('focus', () => { if(!closing)fn(); });
      setInterval(() => { if (!document.hidden&&!closing) fn(); }, 15000);
    }
  }};
})();
