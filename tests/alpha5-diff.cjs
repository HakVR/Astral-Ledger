const fs=require('fs'),assert=require('assert/strict');
process.chdir(__dirname+'/..');
// Compares archived alpha builds, which are not in the repository. Point LEDGER_HISTORY at the folder that holds them.
const history=process.env.LEDGER_HISTORY||'.';
const read=n=>{
 const file=require('path').join(history,'Astral-Ledger-6.0.0-alpha.'+n+'.html');
 if(!fs.existsSync(file)){console.log('SKIPPED: '+file+' is missing. Set LEDGER_HISTORY to the folder with the archived alpha pages.');process.exit(0)}
 return fs.readFileSync(file,'utf8');
};
const before=read(4),after=read(5);
const ids=t=>[...t.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g,'').matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);
const old=ids(before),fresh=ids(after);
for(const id of old)assert.equal(fresh.filter(x=>x===id).length,old.filter(x=>x===id).length,id);
const engine=t=>t.match(/window\.ledgerModule\s*=\s*[^;]+/)[0];
assert.equal(engine(after)===engine(before),true,'engine changed');
assert(!after.includes('previewStore'));
console.log('Existing IDs retained:',old.length,'including styles. New IDs:',fresh.length-old.length,'Same engine.');
