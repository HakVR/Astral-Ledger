const fs=require('fs'),assert=require('assert/strict');
process.chdir(__dirname+'/..');
// Compares archived alpha builds, which are not in the repository. Point LEDGER_HISTORY at the folder that holds them.
const history=process.env.LEDGER_HISTORY||'.';
const read=n=>{
 const file=require('path').join(history,'Astral-Ledger-6.0.0-alpha.'+n+'.html');
 if(!fs.existsSync(file)){console.log('SKIPPED: '+file+' is missing. Set LEDGER_HISTORY to the folder with the archived alpha pages.');process.exit(0)}
 return fs.readFileSync(file,'utf8');
};
const old=read(3),fresh=read(4);
const html=fresh.replace(/<style id="creator-layout">[\s\S]*?<\/style>\r?\n/,'').replace("const APP_VERSION = '6.0.0-alpha.4'","const APP_VERSION = '6.0.0-alpha.3'").replace(/      \['6\.0\.0-alpha\.4',.*\r?\n/,'');
if(old!==html){
let i=0;while(old[i]===html[i])i++;
throw Error('Difference at '+i+' '+JSON.stringify([old.slice(i,i+50),html.slice(i,i+50)]))
}
assert(!fresh.includes('previewStore'));
console.log('Alpha 3 match apart from added CSS, version and release notes. HTML IDs:',[...fresh.matchAll(/\sid="[^"]+"/g)].length);
