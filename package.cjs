// Run after the normal release build. The hidden test build is never distributable.
const fs=require('fs'),path=require('path'),assert=require('assert/strict');
process.chdir(__dirname);
const version=require('./src-tauri/tauri.conf.json').version;
const dest='Windows-'+version;
const html=fs.readFileSync('web/index.html','utf8');
assert(html.includes("const APP_VERSION = '"+version+"'"));
const exe=fs.readFileSync('src-tauri/target/release/astral-ledger-preview.exe');
assert(!exe.includes(Buffer.from('astral-native-test-')),'Smoke test executable detected');
fs.mkdirSync(dest,{recursive:true});
fs.writeFileSync(path.join(dest,'Astral Ledger Preview.exe'),exe);
for(const f of ['src-tauri/target/release/WebView2Loader.dll','README.md','TESTS.md'])fs.copyFileSync(f,path.join(dest,path.basename(f)));
const standalone=html.replace('<script src="desktop.js"></script>','').replace(/<script src="(engine|rules)\.js"><\/script>/g,(_,name)=>'<script>'+fs.readFileSync('web/'+name+'.js','utf8')+'</script>');
assert(!standalone.includes('<script src='));
for(const m of standalone.matchAll(/<script>([\s\S]*?)<\/script>/g))new Function(m[1]);
fs.writeFileSync('Astral-Ledger-'+version+'.html',standalone);

