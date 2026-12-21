const {test}=require('node:test');
const assert=require('node:assert/strict');
test('preview migration, queued edits, failure and close retry',async()=>{
 global.window=global.top=global;
 const key='hsr-path-intensity-test';
 global.localStorage={length:2,key:i=>i?'unrelated':key,getItem:()=> 'legacy'};
 const body={appendChild(){}};
 global.document={body,getElementById:()=>null,createElement:()=>({setAttribute(){},style:{},appendChild(){}})};
 let resume,fail=false,finished=false;
 const writes=[];
 global.__TAURI__={core:{invoke:async(command,args)=>{
   if(command==='finish_close'){finished=true;return}
   assert.equal(command,'ledger');
   if(args.op==='load'){
     assert.deepEqual(args.changes,{[key]:'legacy'});
     return {[key]:'stored'};
   }
   writes.push(args.changes);
   if(writes.length===1)await new Promise(r=>resume=r);
   if(fail)throw Error('disk full');
 }}};
 require('../web/desktop.js');
 const db=await alDesktop.ready;
 assert.equal(db.getItem(key),'stored');
 db.setItem(key,'1');db.setItem(key,'2');
 await Promise.resolve();
 db.setItem(key,'3');resume();await alDesktop.flush();
 assert.deepEqual(writes,[{[key]:'2'},{[key]:'3'}]);
 fail=true;
 db.removeItem(key);await alDesktop.close();
 assert.equal(finished,false);assert.equal(body.inert,false);
 fail=false;await alDesktop.close();
 assert.equal(finished,true);assert.deepEqual(writes.slice(-2),[{[key]:null},{[key]:null}]);
});
