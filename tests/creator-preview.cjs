const fs=require('fs');
process.chdir(__dirname+'/..');
// Uses the packaged page of the current version. Run node package.cjs first, or pass another page's path.
const version=require('../src-tauri/tauri.conf.json').version;
let h=fs.readFileSync(process.argv[2]||'Astral-Ledger-'+version+'.html','utf8').replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/,'');
fs.mkdirSync('Mockup',{recursive:true});
const css=`
:root[data-fam=discord] #tabs .tab{font:600 13px/1.25 'Segoe UI',sans-serif;letter-spacing:.02em;text-transform:none;gap:9px;border-radius:0;min-height:48px;border-bottom:0;box-shadow:none}
:root[data-fam=discord] #tabs .tab[aria-selected=true]{color:#fff;background:#ffffff08;box-shadow:inset 0 -3px #50c580}
:root[data-fam=discord] #tabs .tab::after{display:none}
.sheet :is(.dd-mode,.wz-dot,.dd-btn,.dl,.seg span,.ed-h,.wz-count){font-family:'Segoe UI',sans-serif!important;text-transform:none!important;letter-spacing:0!important}
.sheet .dd-modes{gap:16px;margin:0 0 16px}
.sheet .dd-mode{font-size:14px;padding:11px 9px;font-weight:600}
.sheet .wz-modebar{margin:0 0 16px;gap:12px}
.sheet .seg span{font-size:13px;font-weight:600}
.sheet .wz-steps{gap:8px}
.sheet .wz-dot{border-radius:8px;min-height:46px;font-size:13px;background:transparent;border-color:transparent}
.sheet .wz-dot:hover{background:#ffffff08}
.sheet .wz-dot.cur{background:#707aff20;border-color:#7984ff}
.sheet .wz-bar{height:2px;margin-top:12px}
.sheet .wz-head{margin-bottom:16px}
.sheet .ed-card{padding:22px 24px;border-radius:11px;border:1px solid var(--dd-line);box-shadow:none}
.sheet .ed-h{font-size:21px;line-height:1.3;font-weight:600;margin:0}
.sheet .wz-lead{margin:5px 0 16px;font-size:14px}
.sheet #ed-basics>.ed-grid{grid-template-columns:repeat(4,minmax(0,1fr));gap:15px}
.sheet #ed-basics>.rules-row{margin:0 0 16px;gap:12px}
.sheet .ed-f .dl,.sheet #rsLbl{font-size:13px;font-weight:600;color:#cfD2da;line-height:1.4}
.sheet #ed-basics>.ed-grid .dd-inp{border-radius:7px;height:43px;font-size:15px;padding-left:12px}
.sheet #ed-basics .wz-more{margin-top:17px}
.sheet .wz-nav{margin:0;padding-top:14px;display:grid;grid-template-columns:1fr auto 1fr;background:var(--dd-page);box-shadow:none}
.sheet #wzNext{justify-self:end}.sheet #wzBack{justify-self:start}
.sheet .wz-nav button{font-size:14px;border-radius:7px;min-width:100px;min-height:42px}
.sheet .wz-count{font-size:13px}
.sheet :is(button,input,select):focus-visible{outline:2px solid #99a3ff;outline-offset:2px}
@media(max-width:900px){.sheet #ed-basics>.ed-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.sheet .wz-steps{gap:3px}.sheet .wz-dot{padding:5px;gap:5px}}
@media(max-width:700px){:root[data-fam=discord] #tabs .tab{font-size:11px;gap:4px;padding:5px 0}.sheet .ed-card{padding:15px}.sheet .dd-modes{gap:4px}.sheet .dd-mode{font-size:13px}.sheet .wz-nav button{min-width:70px;padding:7px 10px}.sheet .wz-modebar{gap:6px}.sheet .wz-steps{gap:0}.sheet .wz-dot{padding:3px}.sheet .ed-h{font-size:19px}.sheet #ed-basics>.ed-grid{grid-template-columns:1fr;gap:12px}}
`;
h=h.replace('</head>',()=>'<style>'+css+'</style></head>').replaceAll('window.localStorage','window.previewStore').replace('<script>function ledgerTheme',()=>`<script>window.previewStore=(()=>{const cache=new Map([['hsr-path-intensity-welcomed','1']]);return {getItem:k=>cache.get(k)??null,setItem:(k,v)=>cache.set(k,String(v)),removeItem:k=>cache.delete(k),key:i=>[...cache.keys()][i],get length(){return cache.size}}})();</script><script>function ledgerTheme`).replace("  animIn($('#hcList'));\n}\nif(window.alDesktop?.ready)",()=>`  setSkin('discord',true);hideHome();startCharacter(true,true);document.activeElement.blur();
  document.title='Astral Ledger · Creator preview · Unsaved';
}\nif(window.alDesktop?.ready)`);
if(!h.includes('Creator preview · Unsaved'))throw Error('preview init');
h=h.replace('<h1>Astral Ledger</h1>','<h1 id="previewTitle">Astral Ledger</h1>').replace('<p class="bar-sub">Honkai: Star Rail × D&amp;D 5e</p>','<p class="bar-sub">Creator preview · Changes reset on reload</p>').replace('</head>','<style>@media(max-width:600px){#previewTitle{font-size:0!important;letter-spacing:0!important}#previewTitle:after{content:"Preview";font:600 12px Segoe UI,sans-serif}}</style></head>');
fs.writeFileSync('Mockup/Creator.html',h);
