const fs=require('fs'),dir=__dirname+'/../Mockup/';
fs.mkdirSync(dir,{recursive:true});
let h=fs.readFileSync(__dirname+'/fixtures/Play.html','utf8');
const sample=JSON.parse(fs.readFileSync(__dirname+'/fixtures/sample-character.json')).state;
function cut(a,b,t){const i=h.indexOf(a),j=h.indexOf(b,i+1);if(i<0||j<0)throw Error(a);h=h.slice(0,i)+t+h.slice(j)}
cut('</style>','<header>',`
main,header{max-width:1420px;width:95%}header{height:58px}header svg{width:32px}section{min-height:132px;padding:16px 25px;border-radius:12px}h1{font-size:36px}#sky{width:70%}
.grid{grid-template-columns: minmax(268px, .95fr) minmax(420px,1.72fr) minmax(270px,1fr);gap:14px;margin:14px 0;align-items:start}
article{padding:16px;border-radius:12px}aside{gap:14px}h2{font-size:17px}button,input,select{min-height:36px;font-size:14px;padding:6px 10px}select{color:inherit;background:#152a2d;border:1px solid var(--line);border-radius:7px;max-width:100%}
.stats{margin:0 0 8px}.stat{gap:8px;flex-direction:column}.stat b{font-weight:500}.stat:last-child{border-right:none}
.row{padding:13px 0}.labels{padding:8px 0 0}nav{gap:0;justify-content:space-between}nav button{font-size:15px}
.hp{margin:0}.hp b{font-size:26px}progress{margin:10px 0 14px}.line{gap:6px}
#health{display:block}.attrs{display:grid;grid-template-columns:repeat(3,1fr);gap:7px;margin:12px 0}
.attrs button{flex-direction:column;gap:3px;padding:8px 1px;background:#102123}.attrs b{font-size:21px}.attrs small{font-size:11px}
.attrs button:hover{border-color:var(--mint)}.saves button{flex-direction:row;padding:8px 2px}.saves strong{font-size:14px}
details{margin-top:12px;border-top:1px solid var(--line);padding-top:12px}summary{cursor:pointer;color:#cde0dc;font-size:14px}details p,.hint{font-size:14px;line-height:1.5;margin:8px 0;color:var(--dim)}
#hunt{background:radial-gradient(ellipse at top right,#253539,transparent 65%),#0b1d20}
#hunt h2{color:var(--mint)}#hunt .line{margin:10px 0}#hunt .line:first-child{margin-top:0}
#hunt button{flex:auto}.pips{color:var(--pink);letter-spacing:3px}.dice{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:10px}
#recent .line{padding-top:6px}#recent .line:first-child b{font-size:23px}#recent:empty:after{content:'Roll a die or choose an action.'}
#result{padding:10px 12px;background:#142d2c;border-left:3px solid var(--mint);border-radius:5px;font-size:14px;margin-top:12px}
#effects{display:flex;flex-wrap:wrap;gap:10px 18px;margin-top:10px;font-size:14px}
#effects label{display:flex;align-items:center;gap:6px}#effects input{width:16px;min-height:16px;accent-color:var(--mint)}
.tag{padding:4px 9px;border-radius:20px;background:#143330;font-size:13px;color:var(--mint)}
#conditions{color:var(--pink);font-size:13px;line-height:1.6}
#combat{margin-top:14px}#combat .line{flex-wrap:wrap}.active{color:var(--pink)}
#slots{font-size:16px}.item{padding:9px 0;border-bottom:1px solid var(--line);font-size:14px}
@media(max-width:1050px){.grid{grid-template-columns:290px 1fr}.grid>aside:last-child{grid-column:1/3;grid-template-columns:1fr 1fr}}
@media(max-width:790px){.grid{display:flex;flex-direction:column;align-items:stretch}aside,.grid>aside:last-child{display:contents}#health{order:-2}#center{order:-1}#attrs{order:2}#hunt{order:0}#combat{margin-top:10px}article{padding:13px}section{min-height:116px;padding:15px}#sky{width:100%}h1{font-size:29px}nav button{font-size:14px}#health .line{display:flex}header{font-size:16px}header small{font-size:10px}.stats{gap:2px}.stat{gap:3px}.stat b{font-size:19px}.stat small{font-size:10px;letter-spacing:.4px}.grid{gap:10px}.row{padding:10px 0}.labels{padding:6px 0 0}.row button{padding:6px 2px}#checks{grid-template-columns:1fr 1fr}#checks button{padding:6px 4px}}
</style>`)
h=h.replace('Play preview','Sheet preview').replace('Play preview','Sheet preview').replace('Ranger &nbsp;·&nbsp; Gloom Stalker','Half-Elf &nbsp;·&nbsp; Gloom Stalker Ranger');
const health=h.slice(h.indexOf('<article id="health"'),h.indexOf('</article><article><h2>Recent'))+'</article>';
cut('<div class="grid">','<footer>',`<div class="grid">
<aside>${health.replace('<h2>Hit points</h2>','<div class="line"><h2>Hit points</h2>').replace('</div><progress','</div></div><progress')}
<article id="attrs"><div class="line"><h2>Abilities</h2><span class="tag">Prof. +2</span></div><div class="attrs" id="abilities"></div>
<small>Saving throws</small><div class="attrs saves" id="saves"></div>
<div class="line hint">Passive perception <b>15</b></div>
<div class="line hint">Hit dice <b id="hd">3 / 3 d10</b></div>
<div class="line"><button id="short">Short rest</button><button id="long">Long rest</button></div></article></aside>
<div id="center"><article>
<div class="stats"><div class="stat"><small>Armor class</small><b>15</b></div><div class="stat"><small>Initiative</small><button onclick="roll('Initiative',1,20,9)">+9 &nbsp; ↗</button></div><div class="stat"><small>Speed</small><b>30 ft</b></div><div class="stat"><small>Proficiency</small><b>+2</b></div></div>
<nav aria-label="Play actions"><button aria-pressed="true">Attacks</button><button>Skills</button><button>Spells</button><button>Gear</button></nav>
<div id="actions"></div><div role="status" id="result"></div></article>
<article id="combat"><div class="line"><h2>Combat status</h2><select aria-label="Roll mode" id="mode"><option>Normal roll</option><option>Advantage</option><option>Disadvantage</option></select></div>
<div class="line hint">Concentration <button id="conc"></button></div>
<details><summary>Conditions &nbsp; <span id="conditions">None</span></summary><div id="effects"></div></details></article></div>
<aside><article id="hunt"><div class="line"><h2>✧ &nbsp;The Hunt</h2><small>Intensity 3</small></div>
<div class="line"><b>Focus</b><button id="less">−</button><strong id="count">2</strong><button id="more">+</button></div>
<button id="switch" style="width:100%">Switch target</button>
<details><summary>Thrill of the Chase</summary><p>Gain Focus by staying on one target. Switching spends all stacks for +1 to the first attack and +2 damage on a hit per stack. Apply these bonuses manually.</p></details>
<div class="line"><span>Concussive Cadence</span><button id="cadence">2d8</button></div>
<div class="line"><span>Clarion Call</span><button id="call">3d6</button></div>
<div class="line"><span>Spell slots</span><span id="slots" class="pips"></span></div></article>
<article><div class="line"><h2>Dice & rolls</h2><small>Recent</small></div><div class="dice"></div><div id="recent"></div></article></aside></div>`)
h=h.replace('repeat(3,1fr);margin:0 0 22px','repeat(4,1fr);margin:0 0 22px').replace('let slots=3,focus=\'\'','let slots=2,focus=\'Hunter’s Mark\'');
cut('const checks=', 'let slots=',`const checks=Object.entries({'Acrobatics':4,'Animal Handling':7,Arcana:5,Athletics:2,Deception:2,History:5,Insight:7,Intimidation:2,Investigation:3,Nature:5,Perception:5,Performance:2,Persuasion:2,Religion:3,'Sleight of Hand':4,Stealth:6,Survival:7,Medicine:5});
const gear=${JSON.stringify(sample.build.items.map(i=>[i.name,i.qty]))};
`)
h=h.replace('function draw(){',`let stacks=2,dice=3,called=false;
function statusPanel(){
$('#slots').textContent='◆'.repeat(slots)+'◇'.repeat(3-slots);
$('#conc').textContent=focus?focus+' ×':'None';
$('#conc').disabled=!focus;
$('#count').textContent=stacks;$('#cadence').textContent=stacks+'d8';$('#cadence').disabled=!stacks;
$('#hd').textContent=dice+' / 3 d10';$('#call').textContent=called?'Spent':'3d6';$('#call').disabled=called;
}
function draw(){statusPanel();
if(page===3){$('nav').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',i===page));$('#actions').innerHTML=gear.map(([name,q])=>'<div class="item line">'+name+'<b>× '+q+'</b></div>').join('');return}
`).replace('const dice=Array.from',`let mode=$('#mode').selectedIndex;
const dice=Array.from`).replace(',total=dice.reduce',';if(s===20&&mode){const other=1+Math.floor(Math.random()*20);name+=" ("+dice[0]+", "+other+")";dice[0]=(mode===1?Math.max:Math.min)(dice[0],other)}const total=dice.reduce').replace('remove();\n}', 'remove();return total;\n}');
h=h.replace('draw();\n</script>',`
function adjust(v){stacks=Math.min(99,Math.max(0,stacks+v));statusPanel()}
$('#more').onclick=()=>adjust(1);$('#less').onclick=()=>adjust(-1);
$('#switch').onclick=()=>{if(!stacks)return;$('#result').textContent='Next attack +'+stacks+' · on hit add '+2*stacks+' damage';adjust(-stacks)};
$('#cadence').onclick=()=>roll('Cadence',stacks,8,0);
$('#call').onclick=()=>{roll('Clarion · temp HP',3,6,0);called=true;statusPanel()};
$('#conc').onclick=()=>{focus='';draw();$('#result').textContent='Concentration ended'};
function updateHp(n){hp=Math.min(31,n);$('#current').textContent=hp;$('progress').value=hp}
$('#short').onclick=()=>{called=false;if(dice&&hp<31&&confirm('Spend one hit die to heal?')){dice--;updateHp(hp+roll('Hit die',1,10,3))}statusPanel()};
$('#long').onclick=()=>{if(confirm('Restore HP, slots and hit dice for this preview?')){called=false;dice=3;slots=3;focus='';stacks=0;updateHp(31);draw();$('#result').textContent='Long rest complete'}};
for(const [i,n] of ['STR','DEX','CON','INT','WIS','CHA'].entries()){
const v=[14,18,16,16,20,15][i],m=Math.floor(v/2)-5;
for(const save of [false,true]){
const b=document.createElement('button'),mod=m+(save&&i<2?2:0);
b.innerHTML='<small>'+n+'</small>'+(save?'<strong>+'+mod+'</strong>':'<b>+'+mod+'</b><span>'+v+'</span>');
b.onclick=()=>roll(n+(save?' save':' check'),1,20,mod);$(save?'#saves':'#abilities').append(b)
}}
for(const d of [4,6,8,10,12,20]){const b=document.createElement('button');b.textContent='d'+d;b.onclick=()=>roll('d'+d,1,d,0);$('.dice').append(b)}
$('#effects').innerHTML='Blinded Charmed Deafened Frightened Grappled Incapacitated Invisible Paralyzed Petrified Poisoned Prone Restrained Stunned Unconscious'.split(' ').map(n=>'<label><input type="checkbox" value="'+n+'">'+n+'</label>').join('');
$('#effects').onchange=()=>{$('#conditions').textContent=[...document.querySelectorAll('#effects :checked')].map(x=>x.value).join(', ')||'None'};
draw();
</script>`);
fs.writeFileSync(dir+'Sheet.html',h);
