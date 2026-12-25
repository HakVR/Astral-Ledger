import { MOD, esc } from './logic.mjs';
import { playRoll, adjust, defense, equalHP } from './play.mjs';

const health = actor => {
  const hp=actor.system.attributes.hp;
  return {value:hp.value,max:hp.effectiveMax??hp.max,temp:hp.temp??0};
};
const format = hp => hp.value+'/'+hp.max+' HP · '+hp.temp+' temp';
const history = actor => {
  const log=actor.getFlag(MOD,'playHistory');
  return Array.isArray(log)?log.filter(x=>equalHP(x?.before,x?.before)&&equalHP(x?.after,x?.after)).slice(0,20):[];
};
// Actors with an HP write on its way. foreign holds what another owner saved in the meantime.
const pending = new Map();
/** Call for every actor update, so a change made at the same moment is never overwritten. */
export function noteUpdate(actor,changed,userId) {
  const mine=pending.get(actor);
  if (!mine || userId===game.user.id || !foundry.utils.hasProperty(foundry.utils.expandObject(changed),'system.attributes.hp')) return;
  mine.foreign={hp:health(actor),log:history(actor)};
}
const FIELDS=['amount','type','def','formula','reroll','explode','crit','private'];
/** What is typed into the Play tab, so a redraw can put it back. */
export function readPlay(root) {
  if (!root.querySelector('[data-play="amount"]')) return null;
  const out={values:{},focus:root.ownerDocument?.activeElement?.dataset?.play||''};
  for (const k of FIELDS) { const el=root.querySelector('[data-play="'+k+'"]'); if (el) out.values[k]=el.type==='checkbox'?el.checked:el.value; }
  out.result=root.querySelector('[data-play="result"]')?.textContent||'';
  return out;
}
export function playHTML(actor,s) {
  if (!actor.isOwner) return '<p class="pi-muted">Only the actor owner or GM can open these controls.</p>';
  const hp=health(actor), d=s.d, log=history(actor);
  const types=new Set(['acid','bludgeoning','cold','fire','force','lightning','necrotic','piercing','poison','psychic','radiant','slashing','thunder',...Object.keys(d.defenses)]);
  const note=hp.value===0?'Down':hp.value<=hp.max/4?'Near death':hp.value<=hp.max/2?'Bloodied':'';
  return `<div class="pi-play">
    <h3>${format(hp)} <strong>${note}</strong></h3>
    ${d.hpReduction?'<p>Imported max HP reduction · '+d.hpReduction+' HP (reference only)</p>':''}
    ${d.injuries.length?'<p>Injuries · '+d.injuries.map(esc).join(' · ')+'</p>':''}
    <fieldset ${actor.isOwner?'':'disabled'}>
      <label>Amount <input type="number" data-play="amount" min="1" max="99999" step="1" value="1"></label>
      <label>Effect <select data-play="type"><option value="">Untyped damage</option><option value="heal">Healing</option>${Array.from(types,t=>'<option>'+esc(t)+'</option>').join('')}</select></label>
      <label>Defense <select data-play="def"><option value="">Automatic</option><option value="normal">Normal</option><option value="resist">Resistance</option><option value="vulnerable">Vulnerability</option><option value="immune">Immunity</option></select></label>
      <output data-play="preview" aria-live="polite"></output>
      <button type="button" data-play="apply">Apply</button>
      <button type="button" data-play="undo" ${!log.length||!equalHP(log[0].after,hp)?'disabled':''}>Undo HP change</button>
    </fieldset>
    <p class="pi-muted">Automatic uses matching actor traits, then imported Ledger defenses. Override conditional defenses before applying. This changes HP and temporary HP only.</p>
    ${log.length?'<details><summary>HP history</summary>'+log.map(x=>'<p>'+esc(x.label)+' · '+format(x.before)+' → '+format(x.after)+'</p>').join('')+'</details>':''}
    <h3>Quick rolls</h3>
    <fieldset ${actor.isOwner?'':'disabled'}>
      <label>Formula <input data-play="formula" value="1d20+DEX+PB" maxlength="80"></label>
      <label>Reroll once <input data-play="reroll" maxlength="80" placeholder="1,2"></label>
      <label><input type="checkbox" data-play="explode"> Explode maxima</label>
      <label>Critical <select data-play="crit"><option value="">Off</option>${Object.entries({double:'Double dice',max:'Roll + maximum',total:'Double total'}).map(([v,l])=>'<option value="'+v+'">'+l+(d.critRule===v?' · Ledger':'')+'</option>').join('')}</select></label>
      <label><input type="checkbox" data-play="private" checked> Local only</label>
      <button type="button" data-play="roll">Roll</button>
      <output data-play="result" aria-live="polite"></output>
    </fieldset>
    <p class="pi-muted">Load a pinned roll below or enter dice with ability modifiers, PB or LVL. Clear Local only to post publicly to everyone in chat.</p>
    ${d.qr.map((q,i)=>'<button type="button" data-pin="'+i+'">'+esc(q.n)+' · '+esc(q.f)+'</button>').join(' ')}
  </div>`;
}

export function bindPlay(root,actor,s,keep) {
  if (!actor.isOwner) return;
  const get=k=>root.querySelector('[data-play="'+k+'"]');
  if (keep) {
    for (const [k,v] of Object.entries(keep.values)) { const el=get(k); if (!el) continue; if (typeof v==='boolean') el.checked=v; else el.value=v; }
    get('result').textContent=keep.result;
    if (keep.focus) get(keep.focus)?.focus?.();
  }
  const preview=()=>{
    const type=get('type').value,amount=get('amount').valueAsNumber;
    get('def').disabled=type==='heal';
    const mode=type==='heal'?'heal':get('def').value||defense(type,actor.system.traits,s.d.defenses);
    const before=health(actor),after=adjust(before,amount,mode);
    const label=[amount,type,mode===type?'':mode].filter(Boolean).join(' ');
    get('preview').textContent=after?label+' → '+format(after):'Enter 1 to 99,999 whole points.';
    get('apply').disabled=!after||equalHP(before,after);
    return {before,after,label,amount,mode};
  };
  let shown=preview();
  for(const k of ['amount','type','def']) get(k).oninput=()=>{shown=preview()};
  async function change(undo) {
    if(!actor.isOwner||pending.has(actor)) return;
    const log=history(actor);
    const x=undo?log[0]:preview();
    if(!x?.after || !equalHP(health(actor),undo?x.after:shown.before) || (!undo&&!equalHP(x.after,shown.after))) {
      shown=preview(); return ui.notifications.warn('HP changed. Review again.');
    }
    const job={foreign:null}, typed=undo?null:get('amount').value;
    const write=(hp,entries)=>actor.update({'system.attributes.hp.value':hp.value,'system.attributes.hp.temp':hp.temp,
      ['flags.'+MOD+'.playHistory']:entries.slice(0,20)});
    const entry=({before,after,label})=>({before,after,label});
    pending.set(actor,job);
    if(!undo) get('amount').value='1';   // applied once: start fresh so it isn't applied again by accident
    try {
      await write(undo?x.before:x.after, undo?log.slice(1):[entry(x),...log]);
      // Another owner's change reached the server first and this write replaced it. Put theirs back, then add this one on top.
      for(let tries=0;job.foreign&&tries<5;tries++) {
        const {hp,log:theirs}=job.foreign; job.foreign=null;
        const after=undo?null:adjust(hp,x.amount,x.mode);
        await write(after||hp, after?[entry({before:hp,after,label:x.label}),...theirs]:theirs);
        if(undo) ui.notifications.warn('Someone else changed HP at the same time, so nothing was undone. Review again.');
      }
    } catch(e) { if(!undo) get('amount').value=typed; throw e; }
    finally { pending.delete(actor); }
  }
  get('apply').onclick=()=>change(false);
  get('undo').onclick=()=>change(true);
  let label='';
  root.querySelectorAll('[data-pin]').forEach(btn=>btn.onclick=()=>{
    const q=s.d.qr[Number(btn.dataset.pin)];
    label=q.n;
    get('formula').value=q.f; get('reroll').value=q.reroll; get('explode').checked=q.explode;
    get('result').textContent='Loaded '+label;
  });
  get('formula').oninput=()=>{label=''};
  get('roll').onclick=async()=>{
    if(!actor.isOwner) return;
    const local=get('private').checked, name=label||'Quick roll';
    const q={f:get('formula').value,reroll:get('reroll').value,explode:get('explode').checked};
    const crit=get('crit').value;
    get('roll').disabled=true;
    try {
      const r=await playRoll(q,{...s.mods,PB:s.prof,LVL:s.L},crit,async(n,sides)=>{
        const roll=await new Roll(n+'d'+sides).evaluate();
        return roll.dice[0].results.map(d=>d.result);
      });
      const result=name+(crit?' (critical)':'')+' · '+r.total+' — '+r.detail;
      get('result').textContent=result;
      if(!local && actor.isOwner) await ChatMessage.create({speaker:ChatMessage.getSpeaker({actor}),content:'<p>'+esc(result).replace(/\[/g,'&#91;').replace(/@/g,'&#64;')+'</p>'});
    } catch(e) { ui.notifications.warn('Check the roll formula, dice limits and chat access.'); }
    finally { get('roll').disabled=false; }
  };
}
