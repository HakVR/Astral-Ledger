/* Path Intensity for Foundry VTT (dnd5e). Brings the Honkai: Star Rail Path system from
   Astral Ledger into Foundry: Intensity, Path powers, resources, rests and AHA. */
import { MOD, METHODS, SAVE_NAMES, readData, toFlag, fromAppFile, appFileCharacters, pathDisplay, classRows, compute, effective, resources, afterRest, ahaText, energies, renderHTML, esc,
  memAbilityOf, suitInfo, suitMishap, purseCb, CRIT_MODES, critPick, attackKindOf, critCard, speciesItems, SPECIES_KEYS, choiceOf, chorusExtras, wayMax, mawOf } from './logic.mjs';
import { CHORUS_DIE } from './data.mjs';
import { SPECIES_HSR } from './data.mjs';
import { playHTML, bindPlay, readPlay, noteUpdate } from './play-ui.mjs';

const ApplicationV2 = foundry.applications.api.ApplicationV2;
const open = new Map();   // actor id -> open window

/* ---------- Actor helpers ---------- */
// Rounding up needs the GM. A player can write to their own actor, so the approval lives in a world setting only a GM can change.
const approvals = () => { const a = game.settings.get(MOD, 'approvals'); return a && typeof a === 'object' ? a : {}; };
const approvalOf = id => { const v = approvals()[id]; return Number.isInteger(v) ? v : null; };
async function setApproval(actor, value) {
  if (!game.user.isGM || approvalOf(actor.id) === value) return;
  const all = Object.assign({}, approvals());
  if (value == null) delete all[actor.id]; else all[actor.id] = value;
  await game.settings.set(MOD, 'approvals', all);
}
const dataOf = actor => Object.assign(readData(actor.getFlag(MOD, 'data')), { approvedFor: approvalOf(actor.id) });
const saveData = (actor, d) => actor.setFlag(MOD, 'data', toFlag(d));
function statsOf(actor) {
  const d = dataOf(actor), rows = classRows(actor);
  const c = compute(rows, game.settings.get(MOD, 'method'), game.settings.get(MOD, 'dipMax'));
  const eff = effective(c, d);
  const prof = actor.system?.attributes?.prof ?? 2;
  const mod = actor.system?.abilities?.[d.saveAbility.toLowerCase()]?.mod;
  const hdMax = rows[0] ? rows[0].hd : 8;
  const memMod = actor.system?.abilities?.[memAbilityOf(d).toLowerCase()]?.mod ?? 0;
  const race = actor.system?.details?.race;
  const species = race && typeof race === 'object' ? race.name : (actor.items?.find?.(i => i.type === 'race')?.name || '');
  const ab = actor.system?.abilities || {}, mods = Object.fromEntries(['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'].map(k => [k, ab[k.toLowerCase()]?.mod ?? 0]));
  const scores = Object.fromEntries(['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'].map(k => { const sv = ab[k.toLowerCase()]?.value; return [k, typeof sv === 'number' ? sv : null]; }));
  const ws = ab.wis?.save, wisSave = typeof ws === 'number' ? ws : (ws && typeof ws.value === 'number' ? ws.value : mods.WIS);
  return { d, rows, c, eff, L: c.total, hdMax, hs: highestSlot(actor), memMod, pathMod: mod ?? 0, species, pathDC: mod == null ? null : 8 + prof + mod, pathAtk: mod == null ? null : prof + mod, mods, scores, prof, wisSave };
}
function bestSlot(actor) {   // the highest spell slot the actor still has, counting pact slots
  const sp = actor.system?.spells || {};
  let best = { level: 0, key: '' };
  for (let i = 1; i <= 9; i++) if ((sp['spell' + i]?.max ?? 0) > 0 && (sp['spell' + i].value ?? 0) > 0) best = { level: i, key: 'spell' + i };
  if ((sp.pact?.max ?? 0) > 0 && (sp.pact.value ?? 0) > 0 && (sp.pact.level ?? 0) > best.level) best = { level: sp.pact.level, key: 'pact' };
  return best;
}
const highestSlot = actor => bestSlot(actor).level;
function hpOf(actor) {
  const hp = actor.system?.attributes?.hp || {};
  return { value: hp.value ?? 0, max: hp.effectiveMax ?? hp.max ?? 0, temp: hp.temp ?? 0 };
}
const heal = (actor, n) => { const hp = hpOf(actor); return actor.update({ 'system.attributes.hp.value': Math.min(hp.max, hp.value + n) }); };
const setTemp = (actor, n) => actor.update({ 'system.attributes.hp.temp': n });
const hurt = (actor, n) => {   // damage that temporary HP soaks first
  const hp = hpOf(actor), fromTemp = Math.min(hp.temp, n);
  return actor.update({ 'system.attributes.hp.temp': hp.temp - fromTemp, 'system.attributes.hp.value': Math.max(0, hp.value - (n - fromTemp)) });
};
const resX = s => ({ memMod: s.memMod, pathMod: s.pathMod, mods: s.mods, prof: s.prof });
const speaker = actor => ChatMessage.getSpeaker({ actor });
const say = (actor, html) => ChatMessage.create({ speaker: speaker(actor), content: `<div class="hsr-pi-chat"><b>${esc(actor.name)}</b> ${html}</div>` });
async function rollTo(actor, formula, flavor) {
  const roll = await new Roll(formula).evaluate();
  await roll.toMessage({ speaker: speaker(actor), flavor });
  return roll;
}
function languagesOf(actor) {
  const l = actor.system?.traits?.languages || {};
  const v = l.value instanceof Set ? [...l.value] : Array.isArray(l.value) ? l.value : [];
  return { keys: v, custom: l.custom || '' };
}
const elationIn = combat => [...new Map((combat ? combat.combatants.map(c => c.actor) : []).filter(a => a && dataOf(a).path === 'Elation').map(a => [a.uuid ?? a.id, a])).values()];
// AHA's initiative uses the highest Elation Intensity in the fight, and THEIR spell slot the lowest
const highestElation = () => Math.max(0, ...elationIn(game.combat).map(a => statsOf(a).eff));
const isDown = a => hpOf(a).value <= 0 || !!a.statuses?.has?.('unconscious');

/* ---------- AHA ---------- */
export async function rollAha(actor) {
  const { eff } = statsOf(actor);
  const roll = await new Roll('1d4').evaluate();
  const lowest = Math.min(eff, ...elationIn(game.combat).map(a => statsOf(a).eff).filter(n => n > 0));
  const text = ahaText(roll.total, eff, hpOf(actor).max, lowest);
  await roll.toMessage({ speaker: { alias: 'AHA' }, flavor: `<div class="hsr-pi-chat"><b>AHA\u2019s turn</b><br>${esc(text)}</div>` });
  return roll;
}
async function addAhaToCombat(actor) {
  const combat = game.combat;
  if (!combat) return ui.notifications.warn('Start a combat encounter first, then add AHA.');
  if (combat.combatants.some(c => c.getFlag(MOD, 'aha'))) return ui.notifications.info('AHA is already in this combat.');
  const init = 10 + Math.max(statsOf(actor).eff, highestElation());
  try {
    await combat.createEmbeddedDocuments('Combatant', [{ actorId: actor.id, name: 'AHA', img: 'icons/svg/sun.svg', initiative: init, flags: { [MOD]: { aha: actor.id } } }]);
    ui.notifications.info(`AHA joins the combat at initiative ${init}.`);
  } catch (err) {
    console.error(err);
    ui.notifications.warn('Only the GM can add AHA to the combat here. Ask your GM to press the button.');
  }
}

/* ---------- The Path Intensity window ---------- */
class PathIntensityApp extends ApplicationV2 {
  constructor(actor, options = {}) {
    super(foundry.utils.mergeObject({ id: `hsr-pi-${actor.id}`, window: { title: `Path Intensity: ${actor.name}` } }, options));
    this.actor = actor;
    this.tab = 'overview';
    const race = actor.items?.find?.(i => i.type === 'race');
    this.speciesKey = race?.getFlag?.(MOD, 'species') || SPECIES_KEYS[0];
    this.speciesSub = race?.getFlag?.(MOD, 'sub') || '';
    this.scrollTier = 0;
  }
  static DEFAULT_OPTIONS = {
    classes: ['hsr-pi'],
    tag: 'div',
    window: { icon: 'fa-solid fa-star', resizable: true },
    position: { width: 700, height: 820 },
    actions: {
      piTab: PathIntensityApp.onTab,   // not "tab": Foundry keeps that name for its own tab groups
      res: PathIntensityApp.onRes,
      act: PathIntensityApp.onAct,
      rest: PathIntensityApp.onRest,
      importFile: PathIntensityApp.onImport,
      tier: PathIntensityApp.onTier,
      suitAir: PathIntensityApp.onSuitAir,
      giveSpecies: PathIntensityApp.onGiveSpecies,
      quirk: PathIntensityApp.onQuirk
    }
  };
  async _renderHTML() {
    if (!this.actor.isOwner && !this.actor.testUserPermission?.(game.user,'OBSERVER')) return '';
    const s = statsOf(this.actor), lang = languagesOf(this.actor);
    return renderHTML({
      play: this.tab==='play' ? playHTML(this.actor,s) : '',
      name: this.actor.name, data: s.d, calc: s.c, eff: s.eff, rows: s.rows, hdMax: s.hdMax, hs: s.hs, pathDC: s.d.path ? s.pathDC : null,
      memMod: s.memMod, pathMod: s.pathMod, mods: s.mods, scores: s.scores, prof: s.prof, species: s.species, speciesKey: this.speciesKey, speciesSub: this.speciesSub, purse: purseCb(this.actor.system?.currency),
      tab: this.tab, isGM: game.user.isGM, editable: this.actor.isOwner, energies: energies(lang.keys, lang.custom, s.d)
    });
  }
  _replaceHTML(result, content) {
    const old = content.querySelector('.pi-body'), keep = old && old.dataset.tab === this.tab ? old.scrollTop : 0;
    const typed = this.tab === 'play' && old?.dataset.tab === 'play' ? readPlay(content) : null;
    content.innerHTML = result;
    if (this.tab==='play') bindPlay(content,this.actor,statsOf(this.actor),typed);
    const body = content.querySelector('.pi-body');
    if (body) { body.dataset.tab = this.tab; body.scrollTop = keep; }
    content.querySelectorAll('[data-field]').forEach(el => el.addEventListener('change', ev => this.onField(ev)));
    content.querySelectorAll('[data-ui]').forEach(el => el.addEventListener('change', ev => {
      this[ev.currentTarget.dataset.ui] = ev.currentTarget.value;
      if (ev.currentTarget.dataset.ui === 'speciesKey') this.speciesSub = '';
      this.render();
    }));
    if (this.scrollTier && body) {
      const t = body.querySelector(`#pi-tier-${this.scrollTier}`);
      if (t) body.scrollTop = t.offsetTop - body.offsetTop - 8;
      this.scrollTier = 0;
    }
  }
  _onClose(options) { open.delete(this.actor.id); super._onClose(options); }

  async onField(ev) {
    if (!this.actor.isOwner) return;
    const el = ev.currentTarget, d = dataOf(this.actor), f = el.dataset.field;
    if (f === 'choice') d.choices[`${d.path}.${el.dataset.key}`] = el.value;
    else if (f === 'suitOn') d.suit.on = el.checked;
    else if (f === 'suitPart') { d.suit.parts[el.dataset.key] = el.value; if (el.dataset.key === 'air' && d.suit.air != null) d.suit.air = Math.min(d.suit.air, suitInfo(d.suit).hours); }
    else if (f === 'scrap') d.suit.scrap[el.dataset.key] = Math.max(0, Math.min(99999, Math.floor(Number(el.value) || 0)));
    else if (f === 'approve') { if (!game.user.isGM) return; const c = statsOf(this.actor).c; return setApproval(this.actor, el.checked ? c.floor + 1 : null); }
    else if (f === 'memBonus') d.memBonus = Math.max(-30, Math.min(30, Math.trunc(Number(el.value) || 0)));
    else d[f] = el.value;
    await saveData(this.actor, d);
  }
  static onTab(ev, target) { this.tab = target.dataset.tab; this.render(); }
  static onTier(ev, target) { this.tab = 'powers'; this.scrollTier = Number(target.dataset.n); this.render(); }
  static async onSuitAir(ev, target) {
    if (!this.actor.isOwner) return;
    const d = dataOf(this.actor), si = suitInfo(d.suit), step = target.dataset.d;
    d.suit.air = step === 'refill' ? null : Math.max(0, Math.min(si.hours, si.air + Number(step)));
    await saveData(this.actor, d);
    if (step === 'refill') ui.notifications.info(`Air refilled: ${si.hours} hours.`);
    else if (suitInfo(d.suit).air === 0) ui.notifications.warn(`${this.actor.name}\u2019s space suit is out of air.`);
  }
  static async onQuirk() {
    if (!this.actor.isOwner) return;
    const sp = SPECIES_HSR[this.speciesKey]; if (!sp) return;
    const roll = await new Roll('1d6').evaluate();
    await roll.toMessage({ speaker: speaker(this.actor), flavor: `<div class="hsr-pi-chat"><b>${esc(this.speciesKey)} quirk</b><br>${esc(sp.quirks[roll.total - 1])}</div>` });
  }
  static async onGiveSpecies() {
    if (!this.actor.isOwner) return;
    const actor = this.actor, key = this.speciesKey, made = speciesItems(key, this.speciesSub);
    if (!made) return;
    // dnd5e changed how items store advancement, so match whichever this version uses
    const field = globalThis.CONFIG?.Item?.dataModels?.race?.schema?.fields?.advancement;
    if (field && foundry.data?.fields?.ArrayField && field instanceof foundry.data.fields.ArrayField) made.race.system.advancement = [];
    const replaced = () => actor.items.filter(i => i.type === 'race' || i.getFlag(MOD, 'species'));
    const current = actor.items.filter(i => i.type === 'race'), before = replaced().map(i => i.id).sort().join();
    if (current.length) {
      const ok = await foundry.applications.api.DialogV2.confirm({ window: { title: 'Replace species' },
        content: `<p>${esc(actor.name)} already has the species <b>${esc(current[0].name)}</b>. Replace it with <b>${esc(made.race.name)}</b>?</p><p>Features added by an earlier species from this window are removed too.</p>` });
      if (!ok) return;
    }
    const old = replaced();
    if (old.map(i => i.id).sort().join() !== before) return ui.notifications.warn('This character\u2019s species changed while you were deciding. Nothing was replaced. Try again.');
    // dnd5e allows one species at a time, so the old one has to go first. Keep a full copy to put back if anything fails.
    const copy = old.map(i => i.toObject()), added = [];
    const create = async list => {
      const docs = await actor.createEmbeddedDocuments('Item', list);
      added.push(...docs.map(i => i.id));
      if (docs.length !== list.length) throw new Error('Foundry did not create every item');
    };
    try {
      if (old.length) await actor.deleteEmbeddedDocuments('Item', old.map(i => i.id));
      await create([made.race]);
      if (made.feats.length) await create(made.feats);
      const up = {};
      for (const k of made.skills) if ((actor.system?.skills?.[k]?.value ?? 0) < 1) up[`system.skills.${k}.value`] = 1;
      if (Object.keys(up).length) await actor.update(up);
      ui.notifications.info(`${actor.name} is now ${/^[AEIOU]/i.test(made.race.name) ? 'an' : 'a'} ${made.race.name}. Traits are on the Features tab.`);
    } catch (err) {
      console.error(err);
      try {
        const extra = added.filter(id => actor.items.get(id));
        if (extra.length) await actor.deleteEmbeddedDocuments('Item', extra);
        const missing = copy.filter(i => !actor.items.get(i._id));
        if (missing.length) await actor.createEmbeddedDocuments('Item', missing, { keepId: true });
        ui.notifications.error('Couldn\u2019t add that species, so the character was left as it was. See the console (F12) for details.');
      } catch (undoErr) {
        console.error('Species to put back by hand:', copy, undoErr);
        ui.notifications.error('Couldn\u2019t add that species or put the old one back. Its data is in the console (F12).', { permanent: true });
      }
    }
  }
  static async onRes(ev, target) {
    if (!this.actor.isOwner) return;
    const s = statsOf(this.actor), d = s.d, list = resources(d, s.eff, s.L, s.hdMax, s.hs, resX(s));
    const x = list.find(v => v.k === target.dataset.k); if (!x) return;
    d.res[x.k] = Math.max(0, Math.min(x.max, x.cur + Number(target.dataset.d)));
    if (x.k === 'focus' && x.max === 6 && d.res.focus >= 6) { d.res.focus = 0; await saveData(this.actor, d); return focusReset(this.actor, 6, true); }
    await saveData(this.actor, d);
  }
  static async onRest(ev, target) {
    if (!this.actor.isOwner) return;
    const s = statsOf(this.actor);
    s.d.res = afterRest(s.d, target.dataset.kind, s.eff, s.L);
    await saveData(this.actor, s.d);
    ui.notifications.info(`Path resources reset for a ${target.dataset.kind} rest.`);
  }
  static async onImport() {
    if (!this.actor.isOwner) return;
    const input = document.createElement('input');
    input.type = 'file'; input.accept = '.json,application/json';
    input.addEventListener('change', async () => {
      if (!this.actor.isOwner) return;
      const file = input.files && input.files[0]; if (!file) return;
      let json;
      try { json = JSON.parse(await file.text()); } catch (err) { return ui.notifications.error('That file isn\u2019t a JSON file. Pick a file saved from Astral Ledger\u2019s Save tab.'); }
      const found = appFileCharacters(json);
      if (!found.length) return ui.notifications.warn('No Astral Ledger character found in that file. Use a character file, a backup of all characters, or a Foundry export from the app\u2019s Save tab.');
      let pick = found.length === 1 ? found[0] : found.find(c => c.name.toLowerCase() === this.actor.name.trim().toLowerCase());
      if (!pick) {
        const idx = await foundry.applications.api.DialogV2.prompt({
          window: { title: 'Import from Astral Ledger' },
          content: `<p>That file has ${found.length} characters. Which one goes on <b>${esc(this.actor.name)}</b>?</p><select name="pick" style="width:100%">${found.map((c, i) => `<option value="${i}">${esc(c.name)} \u00b7 ${esc(pathDisplay(c.data))}</option>`).join('')}</select>`,
          ok: { label: 'Import', callback: (event, button) => button.form.elements.pick.value },
          rejectClose: false
        });
        if (idx == null) return;
        pick = found[Number(idx)];
      }
      if (!pick) return;
      const wanted = pick.data.approvedFor; pick.data.approvedFor = null;
      const approve = async () => {
        if (game.user.isGM) return setApproval(this.actor, wanted);
        if (wanted != null && approvalOf(this.actor.id) !== wanted) ui.notifications.info('The file asks to round Intensity up. Your GM can approve that on the Overview tab.');
      };
      if (pick.actor) {
        const full = await foundry.applications.api.DialogV2.confirm({
          window: { title: 'Import from Astral Ledger' },
          content: `<p>This is a Foundry export, so it can fill in the whole character sheet of <b>${esc(this.actor.name)}</b>: name, abilities, classes, HP, AC, skills, features, gear, spells and the Path.</p><p>That replaces what\u2019s on the sheet now. Choose <b>Path only</b> to keep the sheet and bring over just the Path.</p>`,
          yes: { label: 'Fill in the sheet', icon: 'fa-solid fa-file-import' }, no: { label: 'Path only' }, rejectClose: false
        });
        if (full == null) return;   // closed without choosing: import nothing
        if (full) {
          // Foundry 14 rejects a token missing newer settings (like depth), so start from this actor's own token and lay the file's over it
          const data = JSON.parse(JSON.stringify(pick.actor));
          if (data.flags?.[MOD]?.data) data.flags[MOD].data.approvedFor = null;   // approval comes from the GM, not the file
          try { data.prototypeToken = foundry.utils.mergeObject(this.actor.prototypeToken.toObject(), data.prototypeToken || {}, { inplace: false }); }
          catch (err) { delete data.prototypeToken; }
          try { await this.actor.importFromJSON(JSON.stringify(data)); }
          catch (err) { console.error(err); return ui.notifications.error('Couldn\u2019t fill in the sheet from that file. See the console (F12) for details.'); }
          await approve();
          return ui.notifications.info(`Imported ${pick.name}\u2019s whole character sheet and ${pathDisplay(pick.data)} from Astral Ledger.`);
        }
      }
      await saveData(this.actor, pick.data);
      await approve();
      ui.notifications.info(`Imported ${pick.name}: ${pathDisplay(pick.data)} from Astral Ledger.${pick.actor ? '' : ' To fill in stats, classes and HP too, use a Foundry export from the app\u2019s Save tab and import that.'}`);
    });
    input.click();
  }
  static async onAct(ev, target) {
    if (!this.actor.isOwner) return;
    const actor = this.actor, s = statsOf(actor), d = s.d, r = d.res, id = target.dataset.id, hp = hpOf(actor);
    const list = resources(d, s.eff, s.L, s.hdMax, s.hs, resX(s)), cur = k => (list.find(v => v.k === k) || {}).cur ?? 0;
    const addRuin = n => { r.ruin = Math.max(0, Math.min(s.eff + 2, cur('ruin') + n)); };
    const AMBER = {
      amberFortress: [1, 'raises an <b>Amber Fortress</b>. The target gains +4 AC until the start of its next turn (+1 AC per extra Amber).'],
      ireAmber: [3, `casts <b>Ire of Amber</b>. The target saves against DC ${s.pathDC ?? '?'} or takes psychic damage for attacking others or moving away.`],
      bastion: [1, 'raises a <b>Bastion Maker</b> dome: AC 13, damage threshold 20, 50 HP. Every 2 extra Amber adds +2 AC.'],
      encase: [3, 'casts <b>Encase</b>, sealing the target in amber. It costs 2 Amber at the start of each turn to keep.'],
      encaseKeep: [2, 'keeps <b>Encase</b> going for another turn.']
    };
    if (AMBER[id]) { const [n, msg] = AMBER[id]; if (cur('amber') < n) return; r.amber = cur('amber') - n; await saveData(actor, d); return say(actor, msg); }
    switch (id) {
      case 'memoria': {
        const ab = memAbilityOf(d), adv = ev.shiftKey || ev.altKey, dis = ev.ctrlKey || ev.metaKey;
        const die = adv && !dis ? '2d20kh' : dis && !adv ? '2d20kl' : '1d20';
        const cus = Number(d.memBonus) || 0;
        return rollTo(actor, `${die} + ${s.memMod}[${ab}]${cus ? ` + ${cus}[custom]` : ''} + ${s.eff * 2}[Intensity \u00d7 2] + ${s.prof}[proficiency]`,
          `<b>Memoria Manipulation</b> (${SAVE_NAMES[ab]})${die === '1d20' ? '' : die.endsWith('kh') ? ', with advantage' : ', with disadvantage'}`); }
      case 'amberHp': if (cur('amber') < 5) return; r.amber = cur('amber') - 5; await saveData(actor, d); await setTemp(actor, hp.temp + 1);
        return say(actor, 'spends 5 Amber for <b>1 temporary HP</b>.');
      case 'amberOath': if (cur('amber') < 1) return; r.amber = cur('amber') - 1; await saveData(actor, d);
        return say(actor, `casts <b>Amber Oath</b>. Every ally within 30 ft gains temporary HP equal to their hit die value + ${s.L}.`);
      case 'castle': { const gain = s.L + s.eff; r.castle = 0; await saveData(actor, d); await setTemp(actor, Math.max(hp.temp, gain));
        return say(actor, `uses <b>Castle</b>, swapping places with their memosprite. Both gain <b>${gain}</b> temporary HP.`); }
      case 'focusSwitch': { const n = r.focus || 0; r.focus = 0; await saveData(actor, d); return focusReset(actor, n, false); }
      case 'preemptUse': { const n = cur('preempt'); if (!n) return; r.preempt = 0; r.focus = (r.focus || 0) + n;
        const full = (list.find(v => v.k === 'focus') || {}).max === 6 && r.focus >= 6;   // a Chaser's Focus resets at 6
        if (full) r.focus = 0;
        await saveData(actor, d); await say(actor, `turns <b>${n} Preempt</b> into Focus.`);
        return full ? focusReset(actor, 6, true) : null; }
      case 'damoclesCast': { if (cur('damocles') < 1) return; r.damocles = cur('damocles') - 1; r.blade = 3; await saveData(actor, d);
        return say(actor, `casts <b>Sword of Damocles</b>: 3 activations while concentrating. ${r.damocles} cast${r.damocles === 1 ? '' : 's'} left today.`); }
      case 'damoclesHit': { const left = Math.min(3, r.blade || 0); if (!left) return;
        const roll = await rollTo(actor, '4d12[force]', '<b>Sword of Damocles</b> follows up. It always hits.');
        const thp = Math.floor(roll.total / 2); r.blade = left - 1; r.focus = (r.focus || 0) + 1; await saveData(actor, d); await setTemp(actor, Math.max(hpOf(actor).temp, thp));
        return say(actor, `gains <b>${thp}</b> temporary HP and 1 Focus from the blade. ${left - 1 ? `${left - 1} activation${left - 1 === 1 ? '' : 's'} left.` : 'That was the last activation.'}`); }
      case 'damoclesBreak': { const left = Math.min(3, r.blade || 0); if (!left) return;
        const roll = await rollTo(actor, `${left * 2}d12[psychic]`, `<b>Live by the sword, die by the sword</b>: ${left} unused activation${left === 1 ? '' : 's'}. This can\u2019t drop you below 1 HP.`);
        const now = hpOf(actor), fromTemp = Math.min(now.temp, roll.total), lost = Math.min(roll.total - fromTemp, Math.max(0, now.value - 1));
        r.blade = 0; await saveData(actor, d);
        return actor.update({ 'system.attributes.hp.temp': now.temp - fromTemp, 'system.attributes.hp.value': now.value - lost }); }
      case 'crystallize': { const slot = bestSlot(actor); if (!slot.level || cur('crystal') < 1) return;
        r.crystal = 0; r.amber = cur('amber') + slot.level * slot.level;
        // the slot and the Amber change together, or not at all
        await actor.update({ [`system.spells.${slot.key}.value`]: actor.system.spells[slot.key].value - 1, [`flags.${MOD}.data`]: toFlag(d) });
        return say(actor, `uses <b>Crystallize</b>, spending a level ${slot.level} ${slot.key === 'pact' ? 'pact' : 'spell'} slot for <b>${slot.level * slot.level}</b> Amber. Anything over the maximum fades at the end of the turn.`); }
      case 'clarion': { if (cur('clarion') < 1) return; r.clarion = 0; await saveData(actor, d);
        const roll = await rollTo(actor, `${s.eff}d6`, '<b>Clarion Call</b>: temporary HP for you and each ally within 30 ft, plus +10 ft speed, immunity to surprise, and advantage on one attack roll and one save.');
        return setTemp(actor, Math.max(hpOf(actor).temp, roll.total)); }
      case 'luxRain': return rollTo(actor, '6d8[piercing]', '<b>Lux Arrow Rain</b>. DC 16 DEX save for half. A natural 1 takes the full 48 and fails later saves in the zone.');
      case 'starRoll': return rollTo(actor, '20d6[fire] + 10d8[force]', '<b>Star Call</b>. DC 18 DEX save for half. Over 120 damage stuns until the end of the target\u2019s next turn.');
      case 'perplex': return rollTo(actor, `${s.eff}d6`, '<b>Perplex</b>. WIS save for half. On a failure, the target subtracts the damage it took from its next d20 roll.');
      case 'ahaTurn': return rollAha(actor);
      case 'ahaCombat': return addAhaToCombat(actor);
      case 'comedicUse': { const n = cur('comedic'); if (!n) return; r.comedic = n - 1; await saveData(actor, d);
        return say(actor, 'spends a charge of <b>Comedic Timing</b>. That d20 roll succeeds automatically.'); }
      case 'chorusGive': { const n = cur('chorus'); if (n < 1) return; r.chorus = n - 1; await saveData(actor, d);
        const allegro = s.eff >= 2 && choiceOf(d, 'tempo') === 'allegro';
        return say(actor, `bestows a <b>d${CHORUS_DIE(s.eff)} Chorus Die</b>. For 10 minutes, the creature can add it to one ability check or saving throw.${allegro ? ' Allies within 15 ft of them gain a 1d4 Chorus Die, or +2 on the one they already hold.' : ''}`); }
      case 'chorusRoll': {
        const roll = await rollTo(actor, `1d${CHORUS_DIE(s.eff)}`, '<b>Chorus Die</b>');
        const extra = chorusExtras(roll.total, s.eff, s.eff >= 2 ? choiceOf(d, 'tempo') : '');
        return extra.length ? say(actor, `rolled <b>${roll.total}</b> on the Chorus Die. ${extra.join(' ')}`) : null; }
      case 'dissonance': { const n = cur('chorus'); if (n < 1) return; r.chorus = n - 1; await saveData(actor, d);
        return say(actor, 'casts <b>Dissonance</b>. The creature they touch loses concentration. Against a spell, a 4th-level one costs 2 Chorus Dice and a 6th-level one 3.'); }
      case 'bloodRuin': addRuin(1); await saveData(actor, d); await hurt(actor, s.eff * 2);
        return say(actor, `uses <b>Blood for Ruin</b>, taking ${s.eff * 2} damage. The target takes <b>${s.eff * 4}</b> extra fire damage. +1 Ruin.`);
      case 'breakerHit': addRuin(1); await saveData(actor, d); await hurt(actor, s.L * s.eff);
        return say(actor, `takes <b>${s.L * s.eff}</b> damage from the <b>Path Breaker</b> backlash for using another Path\u2019s power. +1 Ruin.`);
      case 'ruinClear': r.ruin = 0; await saveData(actor, d); return say(actor, 'lets their <b>Ruin</b> fade. Combat is over.');
      case 'antimatter': { const n = cur('ruin'); if (n < 1) return; r.ruin = 0; await saveData(actor, d);
        return rollTo(actor, `${n}d10[force]`, `<b>Antimatter Surge</b>, 15 ft cone, spending ${n} Ruin. CON save${s.pathDC != null ? ` against DC ${s.pathDC}` : ''} for half.`); }
      case 'spite': { const n = cur('ruin'); if (n < 1) return; r.ruin = n - 1; await saveData(actor, d);
        return say(actor, 'answers with <b>Spite</b>: one melee weapon attack against the creature that hit them. Blood for Ruin works on it even if already used this turn.'); }
      case 'scorched': { const n = cur('ruin'); if (n < 2) return; r.ruin = n - 2; await saveData(actor, d);
        return say(actor, `casts <b>Scorched Earth</b>. Enemies starting their turn within 10 ft take 1d8 + ${s.eff} fire, and it\u2019s difficult terrain for them. +1 Ruin at the start of each of their turns.`); }
      case 'scorchedRoll': return rollTo(actor, `1d8 + ${s.eff}`, '<b>Scorched Earth</b> burns.');
      case 'undying': { if (cur('undying') < 1) return; r.undying = 0; r.ruin = s.eff + 2; await saveData(actor, d);
        await actor.update({ 'system.attributes.hp.value': 1, 'system.attributes.death.success': 0, 'system.attributes.death.failure': 0 });
        return say(actor, `refuses to fall: <b>Ideal of the Undying</b> keeps them at 1 HP, and their Ruin is full (${s.eff + 2}).`); }
      case 'embers': await heal(actor, s.L + s.eff); return say(actor, `regains <b>${s.L + s.eff}</b> HP from <b>Embers Never Die</b>.`);
      case 'annihil': { const n = cur('ruin'); if (n < 3 || cur('annihil') < 1) return;
        const lost = Math.floor(Math.max(0, hp.value) / 2); r.ruin = 0; r.annihil = 0; await saveData(actor, d);
        await actor.update({ 'system.attributes.hp.value': hp.value - lost });
        return rollTo(actor, `4d12[force] + ${n}d12[force]`, `<b>Annihilation</b>: damage on a hit. Make a Path spell attack${s.pathAtk != null ? ` (${s.pathAtk < 0 ? '\u2212' : '+'}${Math.abs(s.pathAtk)})` : ''} first. Spent ${n} Ruin and lost ${lost} HP. A creature dropped to 0 is reduced to ash.`); }
      case 'singularity': await heal(actor, s.eff); return say(actor, `heals <b>${s.eff}</b> HP from <b>Infinite Singularity</b>.`);
      // Trailblaze
      case 'onward': { if (cur('onward') < 1 || cur('way') < 1) return; r.onward = cur('onward') - 1; r.way = cur('way') - 1; await saveData(actor, d);
        return say(actor, 'pushes <b>Onward!</b> That failed saving throw succeeds, and if a success would halve the damage, they take none.'); }
      case 'markResolve': case 'markGuide': case 'charge': case 'duet': case 'fateLink': case 'talk': {
        if (cur('way') < 1) return; r.way = cur('way') - 1; await saveData(actor, d);
        const st = choiceOf(d, 'wayStat');
        return say(actor, {
          markResolve: `gives an ally a <b>Mark of Resolve</b>. Once per turn, they add +${s.eff + 2} to an attack roll or ability check. When they succeed with it, the Wayfinder point comes back.`,
          markGuide: `raises a <b>Guidance beacon</b>. Allies within ${10 + 10 * s.eff} ft, them included, can react to add +${s.eff + 2} to a saving throw or subtract ${s.eff + 2} from a non-critical attack against them.`,
          charge: 'casts <b>Charge!</b> For 10 minutes, the ally they touch gets 10 ft more on one movement each turn.',
          duet: 'casts <b>Duet</b>. For 10 minutes, when either partner hits a creature, the other has advantage on attacks against it.',
          fateLink: 'casts <b>Fate Link</b>. For 5 minutes, half the damage either partner takes passes to the other, and each can use the other\u2019s stats on saving throws.',
          talk: `tries <b>Talk no Jutsu</b>. The creature makes a DC ${14 + s.eff} ${st || 'Wayfinder stat'} save or is charmed for one round, then remembers nothing.`
        }[id]); }
      case 'markBack': { r.way = Math.min(wayMax(d, s.eff, s.mods), cur('way') + 1); await saveData(actor, d);
        return say(actor, 'gets a Wayfinder point back: the <b>Mark of Resolve</b> worked. That ally can\u2019t take the Mark again until a short rest.'); }
      case 'duetRoll': return rollTo(actor, `${s.eff}d6`, '<b>Duet</b> bonus damage, of their element\u2019s type.');
      case 'resonate': { if (cur('resonate') < 1 || cur('way') < 2) return; r.resonate = 0; r.way = cur('way') - 2; await saveData(actor, d);
        return say(actor, 'casts <b>Resonate</b>, restoring one limited resource of an ally with their Mark or in their beacon. Every ally regains HP equal to their hit die\u2019s maximum \u00d7 their Intensity.'); }
      // Voracity
      case 'hungerTurn': {
        r.swallow = 0; const h = cur('hunger'), gulp = s.eff >= 4 && !!r.gulp, hz = s.eff >= 5 && !!r.horizonOn, nh = gulp ? h : Math.min(5, h + 1);
        r.hunger = nh; await saveData(actor, d);
        if (nh >= 5 && !hz) return rollTo(actor, `1d20 + ${s.wisSave}`, '<b>Starving</b>: DC 13 WIS save. On a failure, they must use their action to Maw the nearest creature they can see, friend or foe.');
        return say(actor, `starts their turn at <b>${nh} Hunger</b>${gulp ? ', held there while a creature is inside them' : ''}${hz ? '. <b>Event Horizon</b>: enemies within 30 ft make their STR save' : ''}.`); }
      case 'mawHit': { const mw = mawOf(d, s.eff, resX(s)); return rollTo(actor, `1d20 + ${mw.hit}`, `<b>Maw</b> attack (${mw.ab})`); }
      case 'mawDmg': { const mw = mawOf(d, s.eff, resX(s)), h = cur('hunger');
        return rollTo(actor, `1d${mw.die}[piercing] + ${mw.mod}${h ? ` + ${h}[Hunger]` : ''}`, `<b>Maw</b> damage, magical${h ? `, with ${h} Hunger` : ''}`); }
      case 'feedBullet':   // Bite the Bullet stopped all the damage, so this works even at Hunger 0
      case 'feed': { const h = cur('hunger'); if (id === 'feedBullet' ? !r.swallow : h < 1) return;
        r.swallow = 0;
        const gain = h + s.eff, hz = s.eff >= 5 && !!r.horizonOn, ap = s.eff >= 2 ? choiceOf(d, 'appetite') : '', healed = ap === 'flesh' ? Math.max(0, s.eff + s.pathMod) : 0;
        if (!hz) r.hunger = 0; await saveData(actor, d); await setTemp(actor, Math.max(hp.temp, gain)); if (healed) await heal(actor, healed);
        return say(actor, `<b>Feeds</b>: ${gain} temporary HP${healed ? ` and ${healed} HP back (Appetite for Flesh)` : ''}. ${hz ? 'Event Horizon keeps their Hunger up.' : 'Hunger back to 0.'}${s.eff >= 2 ? ' They can Taste it.' : ''}` +
          (ap === 'fear' ? ` Creatures of their choice within 10 ft that see them make a WIS save${s.pathDC != null ? ` (DC ${s.pathDC})` : ''} or are frightened.` : ap === 'magic' ? ` If it was concentrating on a spell of level ${s.eff} or lower, that spell ends.` : '')); }
      case 'hungerSpell': r.hunger = Math.min(5, cur('hunger') + 1); await saveData(actor, d); return say(actor, 'shrugs off a spell. <b>Appetite for Magic</b>: Hunger +1.');
      case 'hungerClear': r.hunger = 0; await saveData(actor, d); return say(actor, 'lets their <b>Hunger</b> settle to 0. Combat is over.');
      case 'bite': { if (cur('bite') < 1) return; r.bite = cur('bite') - 1; r.swallow = 1; await saveData(actor, d);
        return rollTo(actor, `1d10 + ${s.eff + s.pathMod}`, '<b>Bite the Bullet</b>: damage taken from the ranged attack drops by this much. At 0, they swallow the shot and can Feed on the attacker, even at Hunger 0.'); }
      case 'consume': { if (cur('consume') < 1) return; r.consume = cur('consume') - 1; await saveData(actor, d);
        return say(actor, `casts <b>Consume Magic</b>. A spell of level ${s.eff} or lower on what they bite or touch ends, and they gain temporary HP equal to 3 \u00d7 its level.`); }
      case 'devour': { if (cur('devour') < 1) return; r.devour = 0; r.devouring = 1; await saveData(actor, d);
        return say(actor, `casts <b>Devour Whole</b>. The creature makes a STR save${s.pathDC != null ? ` (DC ${s.pathDC})` : ''} or is swallowed: blinded, restrained and taking 3d6 acid each turn.`); }
      case 'gulpIn': if (!r.devouring) return; r.devouring = 0; r.gulp = 1; await saveData(actor, d); return say(actor, 'swallows the creature whole. Their Hunger holds while it\u2019s inside.');
      case 'gulpMiss': if (!r.devouring) return; r.devouring = 0; await saveData(actor, d); return say(actor, 'misses the meal: the creature saved against <b>Devour Whole</b>.');
      case 'gulpAcid': return rollTo(actor, '3d6[acid]', '<b>Devour Whole</b>: acid for the creature inside.');
      case 'gulpOut': r.gulp = 0; await saveData(actor, d); return say(actor, 'lets the swallowed creature out, prone within 5 ft.');
      case 'horizon': { if (cur('horizon') < 1) return; r.horizon = 0; r.horizonOn = 1; r.hunger = 5; await saveData(actor, d);
        return say(actor, 'becomes an <b>Event Horizon</b> (concentration, up to 1 minute). Their Hunger is 5. Each turn, enemies within 30 ft make a STR save or are pulled toward them.'); }
      case 'horizonRoll': return rollTo(actor, '3d6[necrotic]', '<b>Event Horizon</b>: half on a successful STR save, and no pull.');
      case 'horizonEnd': r.horizonOn = 0; await saveData(actor, d); return say(actor, 'lets <b>Event Horizon</b> end. They stay Starving until they Feed.');
    }
  }
}

async function focusReset(actor, n, auto) {
  const s = statsOf(actor), d = s.d;
  let msg = auto ? 'hits 6 Focus, and it resets.' : `switches target, consuming <b>${n}</b> Focus: +${n} to the next attack roll, and +${n * 2} damage if that first attack hits.`;
  if (d.path === 'Hunt' && s.eff >= 4 && n > 0) {
    const left = d.res.endure ?? s.eff;
    if (left > 0) { d.res.endure = left - 1; await saveData(actor, d); await heal(actor, s.hdMax); msg += ` <b>Endurance Chaser</b> heals ${s.hdMax} HP.`; }
  }
  return say(actor, msg);
}

/** Open the Path Intensity window for an actor. */
export function openPath(actor) {
  if (!actor || (!actor.isOwner && !actor.testUserPermission?.(game.user,'OBSERVER'))) return null;
  let app = open.get(actor.id);
  if (!app) { app = new PathIntensityApp(actor); open.set(actor.id, app); }
  app.render({ force: true });
  return app;
}
const rerender = actor => { const app = actor && open.get(actor.id); if (app && app.rendered) app.render(); };

/* ---------- Hooks ---------- */
Hooks.once('init', () => {
  game.settings.register(MOD, 'method', {
    name: 'Intensity method', hint: 'How Path Intensity is worked out for every character in this world.',
    scope: 'world', config: true, type: String, default: 'standard', choices: METHODS,
    onChange: () => open.forEach(app => app.render())
  });
  game.settings.register(MOD, 'dipMax', {
    name: 'Minor dip size (Option B)', hint: 'Under Option B, secondary classes with this many levels or fewer count at the standard rate.',
    scope: 'world', config: true, type: Number, default: 2, range: { min: 1, max: 5, step: 1 },
    onChange: () => open.forEach(app => app.render())
  });
  game.settings.register(MOD, 'approvals', { scope: 'world', config: false, type: Object, default: {}, onChange: () => open.forEach(app => app.render()) });
  game.settings.register(MOD, 'approvalsMoved', { scope: 'world', config: false, type: Boolean, default: false });
  game.settings.register(MOD, 'ahaAuto', {
    name: 'Roll AHA\u2019s turn automatically', hint: 'When AHA\u2019s turn comes up in the combat tracker, roll its d4 and post the result to chat.',
    scope: 'world', config: true, type: Boolean, default: true
  });
  game.settings.register(MOD, 'critFx', {
    name: 'Critical hit and fumble effects', hint: 'When an attack roll is a natural 20 or a natural 1, post a funny or dramatic effect for melee, ranged and spell attacks.',
    scope: 'world', config: true, type: String, default: 'both', choices: CRIT_MODES
  });
  game.settings.register(MOD, 'suitMishaps', {
    name: 'Space suit mishap warnings', hint: 'When a character wearing the space suit takes a hit at or above its mishap threshold, post a warning to chat.',
    scope: 'world', config: true, type: Boolean, default: true
  });
  game.modules.get(MOD).api = { open: openPath, rollAha, stats: statsOf, speciesItems };
});

// Approvals used to sit on the actor. Move them once, so nobody loses one their GM already gave.
Hooks.once('ready', async () => {
  if (!game.users.activeGM?.isSelf || game.settings.get(MOD, 'approvalsMoved')) return;
  const all = Object.assign({}, approvals());
  for (const actor of game.actors) { const v = readData(actor.getFlag(MOD, 'data')).approvedFor; if (Number.isInteger(v) && !(actor.id in all)) all[actor.id] = v; }
  await game.settings.set(MOD, 'approvals', all);
  await game.settings.set(MOD, 'approvalsMoved', true);
});

// A "Path Intensity" button on character sheets (ApplicationV2 sheets, Foundry v13 and newer)
Hooks.on('getHeaderControlsApplicationV2', (app, controls) => {
  const actor = app.document;
  if (!actor || actor.documentName !== 'Actor' || actor.type !== 'character') return;
  if (controls.some(c => c.action === 'hsrPathIntensity')) return;
  controls.push({ action: 'hsrPathIntensity', icon: 'fa-solid fa-star', label: 'Path Intensity', onClick: () => openPath(actor) });
});
// Older (Application v1) sheets
Hooks.on('getActorSheetHeaderButtons', (sheet, buttons) => {
  if (sheet.actor?.type !== 'character') return;
  buttons.unshift({ label: 'Path', class: 'hsr-pi-open', icon: 'fa-solid fa-star', onclick: () => openPath(sheet.actor) });
});
// Right-click an actor in the sidebar
const ctxEntry = {
  name: 'Path Intensity', icon: '<i class="fa-solid fa-star"></i>',
  condition: li => { const a = actorFromLi(li); return !!a && a.type === 'character' && a.testUserPermission(game.user, 'OBSERVER'); },
  callback: li => openPath(actorFromLi(li))
};
function actorFromLi(li) {
  const el = li instanceof HTMLElement ? li : li && li[0];
  return game.actors.get(el?.dataset?.entryId ?? el?.dataset?.documentId);
}
Hooks.on('getActorContextOptions', (app, options) => { options.push(ctxEntry); });
Hooks.on('getActorDirectoryEntryContext', (html, options) => { options.push(ctxEntry); });

// Keep the window up to date
Hooks.on('updateActor', (actor, changed, options, userId) => { noteUpdate(actor, changed, userId); rerender(actor); });
['createItem', 'updateItem', 'deleteItem'].forEach(h => Hooks.on(h, item => { if (item.parent?.documentName === 'Actor' && item.type === 'class') rerender(item.parent); }));

// Rests from the dnd5e sheet reset Path resources
Hooks.on('dnd5e.restCompleted', (actor, result, config) => {
  if (!actor?.isOwner || actor.type !== 'character') return;
  const s = statsOf(actor); if (!s.d.path) return;
  const long = config?.type === 'long' || result?.longRest === true;
  s.d.res = afterRest(s.d, long ? 'long' : 'short', s.eff, s.L);
  saveData(actor, s.d);
});

// Voracity: Hunger is 0 when you roll initiative
Hooks.on('dnd5e.rollInitiative', actor => {
  if (!actor?.isOwner) return;
  const d = dataOf(actor); if (d.path !== 'Voracity' || !(d.res && d.res.hunger)) return;
  d.res.hunger = 0; saveData(actor, d);
});

// AHA rolls on THEIR turn (one GM client does the rolling)
Hooks.on('updateCombat', (combat, changed) => {
  if (!('turn' in changed || 'round' in changed) || !game.users.activeGM?.isSelf) return;
  // Amber over the maximum (from Crystallize) fades when that character's turn ends
  const ended = combat.combatants.get?.(combat.previous?.combatantId)?.actor;
  if (ended && ended.type === 'character') {
    const s = statsOf(ended);
    if (s.d.path === 'Preservation' && s.d.res.amber > s.L * 2) { s.d.res.amber = s.L * 2; saveData(ended, s.d); }
  }
  if (!game.settings.get(MOD, 'ahaAuto')) return;
  const cb = combat.combatant, owner = cb && cb.getFlag(MOD, 'aha');
  const actor = owner && game.actors.get(owner);
  if (!actor) return;
  // AHA does nothing while every Elation Pathstrider in the fight is unconscious
  const present = elationIn(combat).filter(a => a.id !== undefined), crew = present.length ? present : [actor];
  if (crew.every(isDown)) return ui.notifications.info('AHA\u2019s turn is skipped: every Elation Pathstrider is unconscious.');
  rollAha(actor);
});

// Critical hit and fumble effects on dnd5e attack rolls (posted by the client that rolled)
Hooks.on('dnd5e.rollAttackV2', (rolls, data) => {
  const mode = game.settings.get(MOD, 'critFx'), roll = rolls && rolls[0];
  if (mode === 'off' || !roll || !(roll.isCritical || roll.isFumble)) return;
  // A public effects card must never reveal a private attack.
  const visibility = [data?.rollMode, data?.message?.rollMode, data?.message?.data?.rollMode,
    roll.options?.rollMode, game.settings.get('core','rollMode')];
  if (data?.message?.create === false || data?.message?.data?.whisper?.length || data?.message?.data?.blind ||
      visibility.some(v=>v && !['publicroll','public','roll'].includes(v))) return;
  const subject = data && data.subject, fx = critPick(attackKindOf(subject, roll), !!roll.isCritical, mode);
  if (!fx) return;
  const actor = subject && subject.actor;
  ChatMessage.create({ speaker: actor ? speaker(actor) : ChatMessage.getSpeaker(), content: critCard(fx),
    flags: { [MOD]: { fx: { atk: fx.atk, crit: fx.crit, name: fx.name } } } });
});
// "Another effect" on those cards
Hooks.on('renderChatMessageHTML', (message, html) => {
  const btn = html && html.querySelector && html.querySelector('[data-hsr-fx="again"]');
  if (!btn) return;
  if (!message.isOwner) { btn.remove(); return; }
  btn.addEventListener('click', async ev => {
    ev.preventDefault();
    const f = message.getFlag(MOD, 'fx'); if (!f) return;
    const mode = game.settings.get(MOD, 'critFx'), fx = critPick(f.atk, f.crit, mode === 'off' ? 'both' : mode, f.name);
    if (fx) await message.update({ content: critCard(fx), [`flags.${MOD}.fx`]: { atk: fx.atk, crit: fx.crit, name: fx.name } });
  });
});

// Space suit mishaps, checked on the client that changes the HP
Hooks.on('preUpdateActor', (actor, changes, options, userId) => {
  if (userId !== game.user.id || actor.type !== 'character' || !game.settings.get(MOD, 'suitMishaps')) return;
  const get = k => { const v = foundry.utils.getProperty(changes, `system.attributes.hp.${k}`); return v !== undefined ? v : changes[`system.attributes.hp.${k}`]; };
  const nv = get('value'), nt = get('temp');
  if (nv === undefined && nt === undefined) return;
  const old = hpOf(actor), hit = suitMishap(dataOf(actor).suit, old, { value: nv ?? old.value, temp: nt ?? old.temp });
  if (hit) say(actor, `<span class="hsr-pi-warn">Space suit mishap!</span> ${hit.zero ? 'They dropped to 0 HP.' : `${hit.dmg} damage meets the suit\u2019s threshold of ${hit.threshold}.`} The GM decides what breaks.`);
});
