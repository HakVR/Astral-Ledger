/* Path Intensity: rules logic and window markup. No Foundry calls here, so it can be tested on its own. */
import { WRITTEN, OTHER, ALL_PATHS, POWERS, GENERIC, NOT_WRITTEN, LANGS, EXAMPLES, PM_MAP, normPM, F, addF, fmt, g, ROMAN, PATH_LORE, SUIT_TIERS, SCRAP_TIERS, SUIT_PARTS, SPECIES_HSR, CRIT_FX, CHORUS_DIE, MAW_DIE } from './data.mjs';
import { cleanPlay } from './play.mjs';

export const MOD = 'hsr-path-intensity';
export const SAVE_NAMES = { WIS: 'Wisdom', CHA: 'Charisma', INT: 'Intelligence' };
export const METHODS = {
  standard: 'Standard: one Intensity every 2 levels',
  variant: 'Variant: multiclass adjustment',
  narrativeA: 'Narrative house rule, Option A',
  narrativeB: 'Narrative house rule, Option B (minor dip exemption)'
};

/* ---------- Saved data on the actor (flags.hsr-path-intensity.data) ---------- */
export const defaultSuit = () => ({ on: false, air: null, parts: {}, scrap: {} });
export const defaultData = () => ({ path: '', customPath: '', primum: '', saveAbility: 'WIS', memAbility: '', memBonus: 0, approvedFor: null, choices: {}, res: {}, suit: defaultSuit() });
function cleanSuit(s) {
  const out = defaultSuit();
  if (!s || typeof s !== 'object') return out;
  const tiers = SUIT_TIERS.map(t => t[0]);
  out.on = !!s.on;
  out.air = Number.isFinite(s.air) ? Math.max(0, Math.floor(s.air)) : null;
  if (s.parts && typeof s.parts === 'object') for (const p of SUIT_PARTS) if (tiers.includes(s.parts[p.k])) out.parts[p.k] = s.parts[p.k];
  if (s.scrap && typeof s.scrap === 'object') for (const [k] of SCRAP_TIERS) { const n = Math.floor(Number(s.scrap[k])); if (n > 0) out.scrap[k] = Math.min(99999, n); }
  return out;
}
export function readData(flag) {
  const d = {...defaultData(), ...cleanPlay(flag)};
  if (!flag || typeof flag !== 'object') return d;
  if (flag.path === '__custom' || ALL_PATHS.includes(flag.path)) d.path = flag.path;
  if (typeof flag.customPath === 'string') d.customPath = flag.customPath.slice(0, 60);
  if (typeof flag.primum === 'string') d.primum = flag.primum.slice(0, 60);
  if (SAVE_NAMES[flag.saveAbility]) d.saveAbility = flag.saveAbility;
  if (SAVE_NAMES[flag.memAbility]) d.memAbility = flag.memAbility;
  if (flag.memBonus != null && Number.isFinite(Number(flag.memBonus))) d.memBonus = Math.max(-30, Math.min(30, Math.trunc(Number(flag.memBonus))));
  if (Number.isInteger(flag.approvedFor)) d.approvedFor = flag.approvedFor;
  // Foundry expands dots in saved keys, so { "Hunt.arch": "sword" } comes back as { Hunt: { arch: "sword" } }. Accept both.
  if (flag.choices && typeof flag.choices === 'object') for (const [k, v] of Object.entries(flag.choices)) {
    if (v && typeof v === 'object') { for (const [k2, v2] of Object.entries(v)) if (typeof v2 === 'string') d.choices[`${k}.${k2}`] = v2; }
    else if (typeof v === 'string') d.choices[k] = v;
  }
  // Counters go into the window's HTML for everyone who can view the actor, so keep plain numbers only. null means "back to full".
  if (flag.res && typeof flag.res === 'object') for (const [k, v] of Object.entries(flag.res)) {
    if (/^[a-zA-Z]{1,20}$/.test(k) && (v === null || (typeof v === 'number' && Number.isFinite(v)))) d.res[k] = v === null ? null : Math.max(0, Math.min(99999, Math.trunc(v)));
  }
  d.suit = cleanSuit(flag.suit);
  return d;
}
/** Data as stored in the actor flag: choices nested by Path, because Foundry would expand dotted keys anyway. */
export function toFlag(d) {
  const choices = {};
  for (const [k,v] of Object.entries(d.choices || {})) {
    const [path,key,...rest]=k.split('.');
    if (!path || !key || rest.length || [path,key].some(x=>['__proto__','prototype','constructor'].includes(x))) continue;
    if (!Object.hasOwn(choices,path)) choices[path]={};
    choices[path][key]=v;
  }
  return Object.assign({}, d, { choices });
}
/** Turn a character file saved by Astral Ledger into module data. */
export function fromAppFile(json) {
  const s = json && typeof json === 'object' ? (json.state && typeof json.state === 'object' ? json.state : json) : null;
  if (!s) return null;
  // A Foundry export from the app carries the module's data under its flags
  const f = s.flags && s.flags[MOD] && s.flags[MOD].data;
  if (f && typeof f === 'object') return readData(f);
  if (!s.path && !s.classes) return null;
  return readData({
    ...cleanPlay({...s.build, defenses:s.build?.damageDefenses}),
    path: s.path, customPath: s.customPath, primum: s.mobile, saveAbility: s.saveAbility, memAbility: s.build && s.build.memoriaAbility, memBonus: s.build && s.build.memBonus,
    approvedFor: s.approvedFor, choices: s.choices, res: s.build && s.build.res, suit: s.build && s.build.suit
  });
}
/** Every character in a file saved by Astral Ledger: a character file, a backup of all characters, or a Foundry export. */
export function appFileCharacters(json) {
  if (!json || typeof json !== 'object') return [];
  const list = Array.isArray(json.characters) ? json.characters : [json];
  return list.map(c => {
    const data = fromAppFile(c), st = c && (c.state || c);
    // A Foundry export from the app is a whole dnd5e actor, so it can fill in the character sheet too
    const actor = c && c.type === 'character' && c.system && typeof c.system === 'object' && Array.isArray(c.items) ? c : null;
    return data ? { name: String((st && st.name) || 'Unnamed character').trim() || 'Unnamed character', data, actor } : null;
  }).filter(Boolean);
}
export const pathName = d => d.path === '__custom' ? (d.customPath.trim() || 'Custom Path').replace(/^the\s+/i, '') : d.path;
export const pathDisplay = d => d.path ? 'The ' + pathName(d) : 'No Path yet';

/* ---------- Intensity ---------- */
export function hdSize(item) {
  const s = (item && item.system) || {};
  const den = (s.hd && s.hd.denomination) || s.hitDice || 'd8';
  return parseInt(String(den).replace(/\D/g, ''), 10) || 8;
}
export function classRows(actor) {
  const items = actor && actor.items ? Array.from(actor.items) : [];
  return items.filter(i => i.type === 'class')
    .map((i, idx) => ({ id: i.id, name: i.name, level: Number(i.system && i.system.levels) || 0, idx, hd: hdSize(i) }))
    .filter(c => c.level > 0)
    .sort((a, b) => b.level - a.level || a.idx - b.idx);
}
export function compute(rows, mk, dipMax = 2) {
  const total = rows.reduce((s, c) => s + c.level, 0);
  let value, formula, terms;
  if (mk === 'standard' || mk === 'narrativeA') {
    value = F(total, 2);
    terms = rows.map((c, i) => Object.assign({}, c, { rank: i, div: 2, dip: false }));
    formula = rows.length > 1 ? `(${rows.map(c => c.level).join(' + ')}) / 2` : `${total} / 2`;
  } else {
    terms = rows.map((c, i) => {
      const dip = mk === 'narrativeB' && i > 0 && c.level <= dipMax;
      return Object.assign({}, c, { rank: i, dip, div: dip ? 2 : 2 * (i + 1) });
    });
    value = terms.reduce((acc, t) => addF(acc, F(t.level, t.div)), F(0, 1));
    formula = terms.length ? terms.map(t => `(${t.level} / ${t.div})`).join(' + ') : '0';
  }
  const floor = Math.floor(value.n / value.d), rem = value.n % value.d;
  const eligible = rem !== 0 && 4 * (value.d - rem) <= value.d;   // within 0.25 of the next whole number
  return { mk, total, terms, value, formula, floor, rem, eligible, decimal: fmt(value) };
}
export const effective = (c, d) => (c.eligible && d.approvedFor === c.floor + 1 ? c.floor + 1 : c.floor);

/* ---------- Path powers ---------- */
export function tierData(d, n, eff, L) {
  const ctx = { I: Math.max(eff, n), L, choice: k => choiceOf(d, k) };
  const t = POWERS[d.path] && POWERS[d.path][n];
  if (n === 6) return { title: GENERIC[6], items: ['Create a legendary artifact with your DM.'].concat(t && t.extra ? t.extra(ctx) : []) };
  if (!t) return { title: GENERIC[n], items: [g(NOT_WRITTEN)] };
  return { title: typeof t.title === 'function' ? t.title(ctx) : t.title, items: t.items(ctx), choice: t.choice || null };
}
// Only a value the Path actually offers counts; anything else reads as "not chosen yet" (it used to crash the window)
const VALID_CHOICES = {};
Object.keys(POWERS).forEach(P => Object.values(POWERS[P]).forEach(t => { if (t && t.choice) VALID_CHOICES[P + '.' + t.choice.key] = new Set(t.choice.options.map(o => o.v)); }));
export const choiceOf = (d, k) => {
  const key = `${d.path}.${k}`, v = d.choices[key], ok = VALID_CHOICES[key];
  return typeof v === 'string' && (!ok || ok.has(v)) ? v : '';
};

/* ---------- Path resources ---------- */
// Memoria Manipulation follows the Path spell save ability
export const memAbilityOf = d => (SAVE_NAMES[d.saveAbility] && d.saveAbility) || (SAVE_NAMES[d.memAbility] && d.memAbility) || 'WIS';
/** Memoria Manipulation = Path spell save ability modifier + custom modifiers + Intensity × 2 + proficiency bonus. */
export const memTotal = (d, eff, memMod, prof) => (Number(memMod) || 0) + (Number(d.memBonus) || 0) + eff * 2 + (Number(prof) || 0);
const sign = n => (n >= 0 ? '+' : '\u2212') + Math.abs(n);
export function resources(d, eff, L, hdMax, hs = 0, x = {}) {
  const P = d.path, r = d.res || {}, out = [], ch = k => choiceOf(d, k);
  if (P === 'Remembrance') {   // every Remembrance Pathstrider is proficient, whatever their Intensity
    const ab = memAbilityOf(d), mod = x.memMod ?? 0, prof = x.prof ?? 2, cus = Number(d.memBonus) || 0, tot = memTotal(d, eff, mod, prof);
    out.push({ k: 'memoria', name: 'Memoria Manipulation', note: `Proficient. d20 ${sign(mod)} (${SAVE_NAMES[ab]})${cus ? ` ${sign(cus)} (custom)` : ''} + ${eff * 2} (Intensity \u00d7 2) + ${prof} (proficiency). Hold Shift or Alt for advantage, Ctrl for disadvantage.`, noCount: true,
      acts: [{ id: 'memoria', label: `Roll Memoria Manipulation (${sign(tot)})` }] });
  }
  if (!eff) return out;
  if (P === 'Preservation') {
    const max = L * 2, cur = r.amber ?? max;
    const spend = (id, label, n, at) => eff >= at ? [{ id, label: `${label} (${n} Amber)`, off: cur < n }] : [];
    out.push({ k: 'amber', name: 'Amber charges', note: 'All come back on a short rest. Spend them on temporary HP or Path spells.', max, cur,
      acts: [{ id: 'amberHp', label: 'Spend 5: +1 temp HP', off: cur < 5 }]
        .concat(spend('amberOath', 'Amber Oath', 1, 2), spend('amberFortress', 'Amber Fortress', 1, 3), spend('ireAmber', 'Ire of Amber', 3, 3),
          spend('bastion', 'Bastion Maker', 1, 4), spend('encase', 'Encase', 3, 5), spend('encaseKeep', 'Maintain Encase', 2, 5)) });
    if (eff >= 4) {
      const ccur = r.crystal ?? 1;
      out.push({ k: 'crystal', name: 'Crystallize', note: hs ? `Once per short rest, spend a spell slot to make Amber. Your highest slot left (level ${hs}) makes ${hs * hs}. Extra Amber fades at the end of your turn.` : 'Once per short rest, spend a spell slot to make Amber. This character has no spell slots left.', max: 1, cur: ccur,
        acts: [{ id: 'crystallize', label: hs ? `Crystallize: +${hs * hs} Amber` : 'Crystallize', off: !hs || ccur < 1 }] });
    }
  }
  if (P === 'Remembrance' && eff >= 2 && ch('ideal') === 'dahah') {
    out.push({ k: 'immolate', name: 'Immolate', note: 'Twice per long rest.', max: 2, cur: r.immolate ?? 2 });
    if (eff >= 3) {
      out.push({ k: 'interrupt', name: 'Interrupt Casting', note: `${eff} times per long rest (your Intensity).`, max: eff, cur: r.interrupt ?? eff });
      out.push({ k: 'slash', name: 'Slash N/ Burn', note: 'Once per long rest. Concentration, up to 1 hour.', max: 1, cur: r.slash ?? 1 });
    }
  }
  if (P === 'Remembrance' && eff >= 2 && ch('ideal') === 'sangrahak') {
    out.push({ k: 'worldrem', name: 'The World Remembers', note: 'Once per short rest. Lasts 2 hours.', max: 1, cur: r.worldrem ?? 1 });
    if (eff >= 3) out.push({ k: 'surge', name: 'Memoria Surge', note: 'Twice per long rest.', max: 2, cur: r.surge ?? 2 });
  }
  if (P === 'Remembrance' && eff >= 3 && ch('ideal') === 'mitram') {
    const cur = r.castle ?? 1;
    out.push({ k: 'castle', name: 'Castle', note: `Once per long rest, swap places with your memosprite. You both gain ${L + eff} temporary HP.`, max: 1, cur,
      acts: [{ id: 'castle', label: `Use Castle: +${L + eff} temp HP`, off: cur < 1 }] });
  }
  if (P === 'Hunt') {
    const chaser = eff >= 5 && ch('archetype') === 'chaser';
    out.push({ k: 'focus', name: 'Focus stacks', note: chaser ? 'Archetype of the Chaser: swapping targets keeps your Focus. It resets by itself at 6.' : 'Gain one each turn you stay on the same target.', max: chaser ? 6 : 99, cur: r.focus ?? 0,
      acts: chaser ? [] : [{ id: 'focusSwitch', label: 'Switch target', off: !(r.focus ?? 0) }] });
    if (eff >= 2) {
      out.push({ k: 'lux', name: 'Wake of the Lux Arrow', note: 'Uses left. Both come back on a short rest.', max: 2, cur: r.lux ?? 2 });
      out.push({ k: 'reign', name: 'Wrath of the Reignbow charges', note: 'One per level. These never reset.', max: L, cur: Math.min(L, r.reign ?? L) });
    }
    if (eff >= 3) {
      const ccur = r.clarion ?? 1;
      out.push({ k: 'clarion', name: 'Clarion Call', note: `Once per short rest. You and allies within 30 ft gain ${eff}d6 temporary HP, +10 ft speed and more.`, max: 1, cur: ccur,
        acts: [{ id: 'clarion', label: `Clarion Call: roll ${eff}d6 temp HP`, off: ccur < 1 }] });
      out.push({ k: 'luxrain', name: 'Lux Arrow Rain', note: 'Concentration, up to 10 minutes. Enemies starting their turn in the zone make a DC 16 DEX save.', noCount: true,
        acts: [{ id: 'luxRain', label: 'Roll Lux Arrow Rain (6d8)' }] });
    }
    if (eff >= 4) {
      out.push({ k: 'endure', name: 'Endurance Chaser', note: `Heal ${hdMax} HP when your Focus resets. Uses come back on a long rest.`, max: eff, cur: r.endure ?? eff });
      const pmax = Math.floor(eff / 2), pcur = Math.min(pmax, r.preempt ?? 0);
      out.push({ k: 'preempt', name: 'Preempt stacks', note: 'Gain one when you cast a Path spell. They expire after 10 minutes.', max: pmax, cur: pcur,
        acts: [{ id: 'preemptUse', label: 'Turn into Focus', off: !pcur }] });
    }
    if (eff >= 5 && ch('archetype') === 'sword') {
      const cur = Math.min(2, r.damocles ?? 2), blade = Math.min(3, r.blade || 0);
      out.push({ k: 'damocles', name: 'Sword of Damocles casts', note: 'Twice per long rest. Each cast gives the blade 3 activations while you concentrate.', max: 2, cur,
        acts: [{ id: 'damoclesCast', label: blade ? 'Recast (3 new activations)' : 'Cast: 3 activations', off: cur < 1 }] });
      if (blade) out.push({ k: 'blade', name: 'Blade activations', note: 'Each follow-up deals 4d12 force and gives temporary HP and 1 Focus.', max: 3, cur: blade,
        acts: [{ id: 'damoclesHit', label: 'Blade follows up: roll 4d12' }, { id: 'damoclesBreak', label: `Concentration broke: ${blade * 2}d12 psychic` }] });
    }
    if (eff >= 5 && ch('archetype') === 'arbiter') out.push({ k: 'arbiter', name: 'Eyes of the Arbiter', note: 'Once per long rest. Lasts 1 hour.', max: 1, cur: r.arbiter ?? 1 });
    if (eff >= 5 && ch('archetype') === 'stars') out.push({ k: 'starcall', name: 'Star Call', note: 'Once per long rest. DC 18 DEX save, 20d6 fire and 10d8 force, half on a success.', max: 1, cur: r.starcall ?? 1, acts: [{ id: 'starRoll', label: 'Roll Star Call damage' }] });
  }
  if (P === 'Erudition') {
    const carry = L + eff;
    out.push({ k: 'nodes', name: 'Informatics Nodes', note: `Make ${L} on a short rest, carry up to ${carry}.`, max: carry, cur: Math.min(carry, r.nodes ?? Math.min(L, carry)) });
    if (eff >= 4) {
      const smax = eff >= 5 ? 2 : 1;
      out.push({ k: 'stock', name: 'Stocked Path spells', note: eff >= 5 ? 'Two per long rest: one from Intensity 4 and one from Intensity 5, never the same spell twice.' : 'One per long rest: Create Anchor, Synapse Shutdown or Akashic Sight.', max: smax, cur: Math.min(smax, r.stock ?? smax) });
    }
  }
  if (P === 'Elation') {
    out.push({ k: 'aha', name: 'AHA', note: `Joins initiative at 10 + the highest Elation Intensity (${10 + eff} for you) and rolls 1d4 at the start of THEIR turn.`, noCount: true,
      acts: [{ id: 'ahaTurn', label: 'Roll AHA\u2019s turn' }, { id: 'ahaCombat', label: 'Add AHA to the combat' }] });
    if (eff >= 3 && ch('passive') === 'timing') {
      const cur = Math.min(eff, r.comedic ?? 0);
      out.push({ k: 'comedic', name: 'Comedic Timing charges', note: `Store one per short rest by choosing to fail a roll, up to ${eff}. They never expire.`, max: eff, cur, acts: [{ id: 'comedicUse', label: 'Spend: automatic success', off: !cur }] });
    }
    if (eff >= 4) out.push({ k: 'captive', name: 'Captive Audience traps', note: `Twice per short rest. DC ${12 + eff} STR save or prone and grappled.`, max: 2, cur: r.captive ?? 2 });
  }
  if (P === 'Enigmata') {
    out.push({ k: 'disguise', name: 'Disguise Self, free casts', note: `${eff} per short rest (your Intensity).`, max: eff, cur: Math.min(eff, r.disguise ?? eff) });
    out.push({ k: 'eword', name: 'Enigmatic Word', note: `Twice per short rest. Add or subtract ${eff} on a ${eff >= 2 ? 'skill check, saving throw or attack roll' : 'skill check or saving throw'} within 60 ft.`, max: 2, cur: r.eword ?? 2 });
    if (eff >= 2 && ch('school') === 'riddle') out.push({ k: 'perplex', name: 'Perplex', note: 'Cantrip, 60 ft. WIS save for half. On a failure, the target subtracts the damage from its next d20 roll.', noCount: true,
      acts: [{ id: 'perplex', label: `Roll Perplex (${eff}d6)` }] });
  }
  if (P === 'Harmony') {
    const max = chorusMax(eff, x.pathMod), die = CHORUS_DIE(eff), cur = Math.min(max, r.chorus ?? max);
    out.push({ k: 'chorus', name: 'Chorus Dice', note: `d${die} each, ${max} per long rest (Intensity + ${SAVE_NAMES[d.saveAbility] || 'Path ability'} modifier, minimum 1). Bestow one as a bonus action on a creature within 60 ft that can hear you.`, max, cur,
      acts: [{ id: 'chorusGive', label: `Bestow a Chorus Die (d${die})`, off: cur < 1 }, { id: 'chorusRoll', label: `Roll a Chorus Die (d${die})` }]
        .concat(eff >= 3 ? [{ id: 'dissonance', label: 'Dissonance (1 die)', off: cur < 1 }] : []) });
  }
  if (P === 'Destruction') {
    const rmax = eff + 2, ruin = Math.min(rmax, r.ruin ?? 0);
    out.push({ k: 'ruin', name: 'Ruin', note: `Gain 1 when you lose HP to Blood for Ruin or take damage from a hostile creature. Holds up to ${rmax}. It all fades when combat ends.`, max: rmax, cur: ruin,
      acts: [{ id: 'bloodRuin', label: `Blood for Ruin (take ${eff * 2}, +${eff * 4} fire)` }]
        .concat(eff >= 2 && ch('ideal') === 'breaker' ? [{ id: 'breakerHit', label: `Path Breaker backlash: take ${L * eff}` }] : [])
        .concat([{ id: 'ruinClear', label: 'Combat over: clear Ruin', off: !ruin }]) });
    if (eff >= 3) out.push({ k: 'ruinspells', name: 'Ruin spells', note: eff >= 4 ? 'Antimatter Surge spends all your Ruin, Spite spends 1, Scorched Earth spends 2.' : 'Antimatter Surge spends all your Ruin, Spite spends 1.', noCount: true,
      acts: [{ id: 'antimatter', label: ruin ? `Antimatter Surge (${ruin}d10 force)` : 'Antimatter Surge (needs Ruin)', off: ruin < 1 }, { id: 'spite', label: 'Spite (1 Ruin)', off: ruin < 1 }]
        .concat(eff >= 4 ? [{ id: 'scorched', label: 'Scorched Earth (2 Ruin)', off: ruin < 2 }, { id: 'scorchedRoll', label: `Burn damage (1d8 + ${eff})` }] : []) });
    if (eff >= 2 && ch('ideal') === 'undying') {
      const ucur = r.undying ?? 1;
      out.push({ k: 'undying', name: 'Ideal of the Undying', note: 'Once per long rest, when you drop to 0 HP but aren\u2019t killed outright, drop to 1 HP instead and set your Ruin to its maximum.', max: 1, cur: ucur,
        acts: [{ id: 'undying', label: 'Stay up at 1 HP', off: ucur < 1 }] });
    }
    if (eff >= 4) out.push({ k: 'embers', name: 'Embers Never Die', note: `Once per turn, when you drop a creature to 0 HP, regain ${L + eff} HP.`, noCount: true,
      acts: [{ id: 'embers', label: `Heal ${L + eff} HP` }] });
    if (eff >= 5) {
      const acur = r.annihil ?? 1;
      out.push({ k: 'annihil', name: 'Annihilation', note: 'Once per long rest. Costs all your Ruin (at least 3) and half your current HP. Make a Path spell attack; on a hit, 4d12 force + 1d12 per Ruin spent.', max: 1, cur: acur,
        acts: [{ id: 'annihil', label: ruin >= 3 ? `Cast Annihilation (4d12 + ${ruin}d12)` : 'Annihilation (needs 3 Ruin)', off: acur < 1 || ruin < 3 }] });
    }
  }
  if (P === 'Nihility' && eff >= 3) out.push({ k: 'singularity', name: 'Infinite Singularity', note: `Heal ${eff} HP when you deal Naught damage or apply a negative effect.`, noCount: true,
    acts: [{ id: 'singularity', label: `Heal ${eff} HP` }] });
  if (P === 'Trailblaze') {
    const wmax = wayMax(d, eff, x.mods), way = Math.min(wmax, r.way ?? wmax), w = eff >= 2 ? ch('will') : '', st = ch('wayStat');
    out.push({ k: 'way', name: 'Wayfinder points', note: `Intensity${st ? ` + ${st} modifier` : ''}: ${wmax} in all. The book doesn\u2019t say when they come back, so a long rest refills them here.`, max: wmax, cur: way });
    const ocur = Math.min(eff, r.onward ?? eff);
    out.push({ k: 'onward', name: 'Onward!', note: `${eff} per long rest, and each use costs a Wayfinder point.`, max: eff, cur: ocur,
      acts: [{ id: 'onward', label: 'Use Onward! on a failed save', off: ocur < 1 || way < 1 }] });
    if (eff >= 2) out.push({ k: 'wayspells', name: 'Wayfinder spells', note: 'Each costs 1 Wayfinder point.', noCount: true,
      acts: (w === 'resolve' ? [{ id: 'markResolve', label: `Mark of Resolve (+${2 + eff})`, off: way < 1 }, { id: 'markBack', label: 'Mark succeeded: point back', off: way >= wmax }]
        : w === 'guidance' ? [{ id: 'markGuide', label: `Guidance beacon (${10 + 10 * eff} ft)`, off: way < 1 }] : [])
        .concat([{ id: 'charge', label: 'Charge!', off: way < 1 }, { id: 'duet', label: 'Duet', off: way < 1 }, { id: 'duetRoll', label: `Duet bonus (${eff}d6)` }, { id: 'fateLink', label: 'Fate Link', off: way < 1 }])
        .concat(eff >= 3 ? [{ id: 'talk', label: `Talk no Jutsu (DC ${14 + eff})`, off: way < 1 }] : []) });
    if (eff >= 3) {
      const rc = r.resonate ?? 1;
      out.push({ k: 'resonate', name: 'Resonate', note: 'Once per long rest, for 2 Wayfinder points.', max: 1, cur: rc,
        acts: [{ id: 'resonate', label: 'Resonate (2 points)', off: rc < 1 || way < 2 }] });
    }
  }
  if (P === 'Voracity') {
    const h = Math.min(5, r.hunger ?? 0), mw = mawOf(d, eff, x), horizon = eff >= 5 && !!r.horizonOn, gulp = eff >= 4 && !!r.gulp, ap = eff >= 2 ? ch('appetite') : '';
    out.push({ k: 'hunger', name: h >= 5 ? 'Hunger: Starving' : 'Hunger', max: 5, cur: h,
      note: horizon ? 'Event Horizon: Feeding doesn\u2019t lower it, and you make no Starving saves.' : gulp ? 'A creature is inside you, so your Hunger doesn\u2019t rise.' : 'Rises by 1 at the start of each of your turns, up to 5. At 5 you\u2019re Starving. It\u2019s 0 when you roll initiative.',
      acts: [{ id: 'hungerTurn', label: 'Start of my turn' }, { id: 'mawHit', label: `Maw attack (${sign(mw.hit)})` },
        { id: 'mawDmg', label: `Maw damage (1d${mw.die} ${sign(mw.mod)}${h ? ` + ${h} Hunger` : ''})` }, { id: 'feed', label: `Feed (+${h + eff} temp HP)`, off: h < 1 }]
        .concat(ap === 'magic' ? [{ id: 'hungerSpell', label: 'Saved against a spell: +1', off: h >= 5 }] : [])
        .concat([{ id: 'hungerClear', label: 'Combat over: Hunger to 0', off: !h }]) });
    if (eff >= 3) {
      const pm = Number(x.pathMod) || 0, bc = Math.min(eff, r.bite ?? eff), cc = Math.min(eff, r.consume ?? eff);
      out.push({ k: 'bite', name: 'Bite the Bullet', note: `Reaction when a ranged attack hits you. ${eff} per long rest.`, max: eff, cur: bc,
        acts: [{ id: 'bite', label: `Bite the Bullet: reduce by 1d10 ${sign(eff + pm)}`, off: bc < 1 }]
          .concat(r.swallow ? [{ id: 'feedBullet', label: `Damage hit 0: Feed on the attacker (+${h + eff} temp HP)` }] : []) });
      out.push({ k: 'consume', name: 'Consume Magic', note: `Ends a spell of level ${eff} or lower. ${eff} per long rest.`, max: eff, cur: cc,
        acts: [{ id: 'consume', label: 'Consume Magic', off: cc < 1 }] });
    }
    if (eff >= 4) {
      const dcur = r.devour ?? 1;
      out.push({ k: 'devour', name: gulp ? 'Devour Whole: a creature is inside you' : 'Devour Whole', max: 1, cur: dcur,
        note: gulp ? 'It takes 3d6 acid at the start of each of your turns. If it deals 20+ to you in one turn, DC 15 CON save or spit it out.' : 'Once per long rest. STR save against your Path DC, or you swallow it.',
        acts: gulp ? [{ id: 'gulpAcid', label: 'Its acid damage (3d6)' }, { id: 'gulpOut', label: 'It\u2019s out' }]
          : r.devouring ? [{ id: 'gulpIn', label: 'It failed the save: swallowed' }, { id: 'gulpMiss', label: 'It saved' }] : [{ id: 'devour', label: 'Devour Whole', off: dcur < 1 }] });
    }
    if (eff >= 5) {
      const hc = r.horizon ?? 1;
      out.push({ k: 'horizon', name: horizon ? 'Event Horizon: active' : 'Event Horizon', max: 1, cur: hc,
        note: horizon ? 'Enemies within 30 ft make a STR save at the start of each of your turns: 3d6 necrotic and pulled 15 ft, or half and not pulled.' : 'Once per long rest. Concentration, up to 1 minute. Your Hunger becomes 5.',
        acts: horizon ? [{ id: 'horizonRoll', label: 'Pull damage (3d6 necrotic)' }, { id: 'horizonEnd', label: 'Event Horizon ended' }] : [{ id: 'horizon', label: 'Cast Event Horizon', off: hc < 1 }] });
    }
  }
  return out;
}
/** Trailblaze's Wayfinder points: Intensity, plus the chosen stat's modifier when it helps. */
export function wayMax(d, eff, mods) {
  const st = choiceOf(d, 'wayStat');
  return eff + (st && mods ? Math.max(0, Number(mods[st]) || 0) : 0);
}
/** Voracity's Maw: the best of STR, DEX and the Path ability, with its die growing by Intensity. */
export function mawOf(d, eff, x = {}) {
  const m = x.mods || {}, opts = [['STR', m.STR || 0], ['DEX', m.DEX || 0]].concat(SAVE_NAMES[d.saveAbility] ? [[d.saveAbility, m[d.saveAbility] || 0]] : []);
  const best = opts.reduce((a, o) => o[1] > a[1] ? o : a);
  return { ab: best[0], mod: best[1], hit: (x.prof ?? 2) + best[1], die: MAW_DIE(eff) };
}
/** Harmony's Chorus Dice: Intensity + Path ability modifier, minimum 1. */
export const chorusMax = (eff, pathMod) => Math.max(1, eff + (Number(pathMod) || 0));
/** What a rolled Chorus Die adds under the chosen Tempo. */
export function chorusExtras(n, I, tempo) {
  const out = [];
  if (tempo === 'adagio') { out.push(`The creature gains <b>${I + n}</b> temporary HP.`); if (I >= 3) out.push(`On a saving throw it adds <b>${n + I * 2}</b> in all.`); }
  if (tempo === 'allegro' && I >= 3) out.push('This number can be used twice within the 10 minutes.');
  if (tempo === 'prestissimo') { out.push(`On a spell save DC it adds <b>${Math.ceil(n / 2)}</b>.`); if (I >= 3) out.push(`On an attack or a DC that deals damage, <b>+${n + I}</b> damage.`); }
  return out;
}
/** Resources after a rest. Short rests: Amber, Lux Arrow, Captive Audience, Focus, Preempt, Nodes, Disguise Self, Enigmatic Word; Ruin fades. Long rests also refresh once-per-long-rest powers and Chorus Dice. */
export function afterRest(d, kind, eff, L) {
  const res = Object.assign({}, d.res || {});
  ['amber', 'lux', 'captive', 'crystal', 'worldrem', 'clarion', 'disguise', 'eword'].forEach(k => { res[k] = null; });
  res.focus = 0; res.preempt = 0; res.blade = 0; res.ruin = 0; res.hunger = 0; res.gulp = 0; res.horizonOn = 0; res.swallow = 0; res.devouring = 0;
  if (kind === 'long') ['endure', 'damocles', 'arbiter', 'starcall', 'castle', 'immolate', 'interrupt', 'slash', 'surge', 'stock', 'chorus', 'undying', 'annihil',
    'way', 'onward', 'resonate', 'bite', 'consume', 'devour', 'horizon'].forEach(k => { res[k] = null; });
  if (d.path === 'Erudition' && eff) { const carry = L + eff; res.nodes = Math.min(carry, (res.nodes ?? Math.min(L, carry)) + L); }
  return res;
}
/** I is this character's Intensity. lowest is the lowest Elation Intensity in the fight, which sets AHA's spell slot. */
export function ahaText(n, I, hpMax, lowest = I) {
  const cap = Math.ceil((hpMax || 0) * 0.1), mine = cap ? Math.min(I * I, cap) : I * I;
  return {
    1: 'Hehe, AHA is feeling lazy this turn. No action is taken.',
    2: 'AHA deals damage to every enemy of the Elation Pathstriders on the field. The GM sets how much.',
    3: `Every ally of the Elation Pathstriders gains ${I * I} temporary HP, up to 10% of each one\u2019s max HP (${mine} for this character).`,
    4: `AHA casts a random spell on THEIR Pathstriders, using a level ${Math.min(9, lowest)} slot (the lowest Elation Intensity in the party). Concentration lasts until AHA\u2019s next turn.`
  }[n];
}

/* ---------- Modular Space Suit System ---------- */
export const CB = { cb: 1, cp: 1, sp: 10, ep: 50, gp: 100, pp: 1000 };   // campaign rate: 1 cp = 1 cb, 1 gp = 100 cb
const fmtN = n => (Math.round(n * 100) / 100).toLocaleString('en-US');
export const credits = n => n == null ? 'Price not listed' : `${n.toLocaleString('en-US')} cb (${fmtN(n / CB.gp)} gp)`;
export const purseCb = cur => ['cp', 'sp', 'ep', 'gp', 'pp'].reduce((t, k) => t + (Number(cur && cur[k]) || 0) * CB[k], 0);
const sgn = n => n > 0 ? `+${n}` : n < 0 ? `\u2212${-n}` : '\u00b10';
export const mishapText = m => m == null ? 'No mishaps' : m === 'zero' ? 'Mishap only at 0 HP' : `Mishap at ${m}+ damage`;
const scrapName = k => (SCRAP_TIERS.find(x => x[0] === k) || [k, k])[1];
export function suitInfo(suit) {
  const s = suit || defaultSuit(), t = k => (s.parts && s.parts[k]) || 'factory', P = k => SUIT_PARTS.find(p => p.k === k);
  const hours = P('air').hours[t('air')], prices = SUIT_PARTS.map(p => p.cells[t(p.k)][0]);
  return {
    on: !!s.on, hours, air: s.air == null ? hours : Math.min(s.air, hours), luck: P('sensor').luck[t('sensor')], mishap: P('material').mishap[t('material')],
    lights: P('lights').cells[t('lights')][1], servos: P('servos').cells[t('servos')][1], speedMod: P('servos').speed[t('servos')],
    total: prices.reduce((a, n) => a + (n || 0), 0), unpriced: prices.some(n => n == null), tier: t, scrap: s.scrap || {}
  };
}
export function scrapCost(p, tv, stash) {
  if (tv === 'factory') return '';
  const need = p.scrap && p.scrap[tv];
  if (!need) return tv === 'common' || tv === 'uncommon' ? 'The book lists no scrap build at this quality.' : 'Scrap cost not written in the book yet.';
  const ok = Object.keys(need).every(k => (stash[k] || 0) >= need[k]);
  return `Scrap: ${Object.keys(need).map(k => `${need[k]} ${scrapName(k)}`).join(' + ')}${ok ? '. You have enough.' : ''}`;
}
/** Did this HP change set off a suit mishap? old/now are { value, temp }. */
export function suitMishap(suit, old, now) {
  const si = suitInfo(suit);
  if (!si.on || si.mishap == null) return null;
  const dmg = (old.value + old.temp) - (now.value + now.temp);
  if (dmg <= 0) return null;
  if (si.mishap === 'zero') return old.value > 0 && now.value <= 0 ? { dmg, zero: true } : null;
  return dmg >= si.mishap ? { dmg, threshold: si.mishap } : null;
}

/* ---------- Critical hit and fumble tables ---------- */
export const CRIT_MODES = { both: 'Funny and dramatic', dramatic: 'Dramatic only', funny: 'Funny only', off: 'Off' };
const ATK_NAME = { melee: 'Melee', ranged: 'Ranged', spell: 'Spell' };
export function critPick(atk, crit, mode = 'both', avoid = '', rand = Math.random) {
  if (mode === 'off' || !CRIT_FX[atk]) return null;
  let list = CRIT_FX[atk][crit ? 'crit' : 'fumble'].filter(x => mode === 'both' || x[0] === (mode === 'funny' ? 'f' : 'd'));
  if (avoid && list.length > 1) list = list.filter(x => x[1] !== avoid);
  const x = list[Math.floor(rand() * list.length)];
  return x ? { atk, crit: !!crit, tone: x[0], name: x[1], text: x[2] } : null;
}
/** melee, ranged or spell, from a dnd5e attack activity and its roll */
export function attackKindOf(subject, roll) {
  const t = (subject && subject.attack && subject.attack.type) || {};
  if (t.classification === 'spell' || (subject && subject.item && subject.item.type === 'spell')) return 'spell';
  const mode = String((roll && roll.options && roll.options.attackMode) || '');
  if (t.value === 'ranged' || /^(ranged|thrown)/.test(mode)) return 'ranged';
  return 'melee';
}
export function critCard(fx, canReroll = true) {
  return `<div class="hsr-pi-fx ${fx.crit ? 'crit' : 'fumble'}"><span class="hsr-pi-fx-k">${fx.crit ? 'Critical hit' : 'Fumble'} · ${ATK_NAME[fx.atk]} · ${fx.tone === 'f' ? 'Funny' : 'Dramatic'}</span>` +
    `<b>${esc(fx.name)}</b><p>${esc(fx.text)}</p>${canReroll ? '<button type="button" data-hsr-fx="again"><i class="fa-solid fa-dice"></i> Another effect</button>' : ''}</div>`;
}

/* ---------- Star Rail species ---------- */
export const SPECIES_KEYS = Object.keys(SPECIES_HSR);
const FIXED_SKILLS = { Borisin: ['itm'], Halovian: ['prf'] };
export function speciesTraits(key, sub, L) {
  const sp = SPECIES_HSR[key]; if (!sp) return [];
  const s = sub && sp.subs && sp.subs[sub];
  let tr = sp.traits.filter(t => !(s && s.drop && s.drop.includes(t[0])));
  if (s) tr = tr.concat(s.traits);
  return tr.map(([n, t]) => [n, typeof t === 'function' ? t(L) : t]);
}
function usesFor(text) {
  if (/once per long rest/i.test(text)) return { max: '1', spent: 0, recovery: [{ period: 'lr', type: 'recoverAll' }] };
  if (/times per long rest equal to your proficiency bonus/i.test(text)) return { max: '@prof', spent: 0, recovery: [{ period: 'lr', type: 'recoverAll' }] };
  return null;
}
/** Item data for giving a character a Star Rail species: one dnd5e species item, plus a feature for each trait. */
export function speciesItems(key, sub = '') {
  const sp = SPECIES_HSR[key]; if (!sp) return null;
  const s = sub && sp.subs && sp.subs[sub] ? sp.subs[sub] : null;
  const traits = speciesTraits(key, s ? sub : '', 1);   // level 1 wording stays true as the character levels up
  const swim = traits.some(t => t[0] === 'Swim Speed') ? '30' : '';
  const flags = { [MOD]: { species: key, sub: s ? sub : '' } };
  const desc = `<p><em>${esc(sp.lore)}</em></p>${s ? `<p><em>${esc(s.lore)}</em></p>` : ''}<p><strong>Look.</strong> ${esc(sp.look)}</p>` +
    `<p><strong>Creature type:</strong> ${esc(sp.type)} · <strong>Size:</strong> ${esc(sp.sizes)} · <strong>Speed:</strong> ${sp.speed} ft${swim ? `, swim ${swim} ft` : ''} · <strong>Lifespan:</strong> ${esc((s && s.life) || sp.life)}</p>` +
    `<ul>${traits.map(([n, t]) => `<li><strong>${esc(n)}.</strong> ${esc(t)}</li>`).join('')}</ul>` +
    `<h3>Quirks (d6)</h3><ol>${sp.quirks.map(q => `<li>${esc(q)}</li>`).join('')}</ol><p>From the HSR D&amp;D reference book, via Astral Ledger.</p>`;
  const race = {
    name: s ? `${key} (${sub})` : key, type: 'race', img: 'icons/svg/aura.svg', flags,
    system: { description: { value: desc }, advancement: {}, movement: { walk: String(sp.speed), swim }, senses: { ranges: { darkvision: sp.dv || null } },
      type: { value: 'humanoid', subtype: /mechanical/i.test(sp.type) ? 'Mechanical' : '' } }
  };
  const feats = traits.filter(([n]) => n !== 'Swim Speed').map(([n, t]) => {
    const system = { description: { value: `<p>${esc(t)}</p>` }, type: { value: 'race' }, requirements: s ? `${key} (${sub})` : key };
    const uses = usesFor(t); if (uses) system.uses = uses;
    return { name: n, type: 'feat', img: 'icons/svg/upgrade.svg', flags, system };
  });
  return { race, feats, skills: FIXED_SKILLS[key] || [] };
}

/* ---------- Path energies from known languages ---------- */
const LANG_KEYS = { common: 'Common', celestial: 'Celestial', infernal: 'Infernal', elvish: 'Elvish', orc: 'Orcish', orcish: 'Orcish', dwarvish: 'Dwarvish', goblin: 'Goblin', halfling: 'Halfling', gnomish: 'Gnomish', giant: 'Giant', sylvan: 'Sylvan', abyssal: 'Abyssal', draconic: 'Draconic', deep: 'Deep Speech', primordial: 'Primordial', aquan: 'Primordial', auran: 'Primordial', ignan: 'Primordial', terran: 'Primordial', druidic: 'Druidic' };
export function energies(langKeys, custom, d) {
  const names = new Set();
  for (const k of langKeys || []) { const n = LANG_KEYS[String(k).toLowerCase()]; if (n) names.add(n); }
  String(custom || '').split(/[;,]/).map(s => s.trim().toLowerCase()).forEach(s => {
    if (!s) return;
    if (s.includes('void')) names.add('Void Speak');
    else if (s === 'human' || s.includes('human')) names.add('Human');
    else { const hit = LANGS.find(([l]) => l.toLowerCase() === s); if (hit) names.add(hit[0]); }
  });
  return LANGS.filter(([l]) => names.has(l)).map(([l, p]) => ({ lang: l, path: p || (d.path ? pathName(d) : 'your own Path') }));
}

/* ---------- Window markup ---------- */
export const esc = s => String(s ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const md = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
const item = x => (x && x.gap) ? `<li class="pi-gap">${esc(x.t)}</li>` : `<li>${md(x)}</li>`;

export function renderHTML(v) {
  const d = v.data, c = v.calc, eff = v.eff, L = c.total;
  const tabs = [['overview', 'Overview', 'fa-compass'], ['powers', 'Powers', 'fa-star'], ['resources', 'Resources', 'fa-gem'],
    ['play','Play','fa-dice'], ['species', 'Species', 'fa-paw'], ['gear', 'Space suit', 'fa-user-astronaut'], ['energies', 'Energies', 'fa-language']];
  const dis = v.editable ? '' : ' disabled';
  const frac = c.rem ? (c.value.n / c.value.d) - c.floor : 0, rounded = eff > c.floor, circ = 2 * Math.PI * 42;
  const arc = rounded ? circ : circ * frac;
  const ring = `<div class="pi-ring" title="Working Intensity"><svg viewBox="0 0 100 100" aria-hidden="true"><circle class="pi-ring-bg" cx="50" cy="50" r="42"/>` +
    `<circle class="pi-ring-arc" cx="50" cy="50" r="42" stroke-dasharray="${arc.toFixed(1)} ${circ.toFixed(1)}" transform="rotate(-90 50 50)"/></svg>` +
    `<div class="pi-ring-txt"><span>Intensity</span><b>${eff}</b><small>${!L ? 'add a class' : c.rem ? (rounded ? `${esc(c.decimal)}, rounded up` : `exactly ${esc(c.decimal)}`) : '&nbsp;'}</small></div></div>`;
  const sub = [`Level ${L}`, v.species, v.pathDC != null && d.path ? `Path DC ${v.pathDC}` : ''].filter(Boolean).map(esc).join(' · ');
  const nodes = `<div class="pi-nodes" role="list">${[1, 2, 3, 4, 5, 6].map(n => `<button type="button" role="listitem" class="pi-node${eff >= n ? ' on' : ''}" data-action="tier" data-n="${n}" title="Intensity ${n}: ${eff >= n ? 'unlocked' : 'locked'}"><i class="fa-solid ${eff >= n ? 'fa-star' : 'fa-lock'}"></i><span>${ROMAN[n - 1]}</span></button>`).join('<i class="pi-link" aria-hidden="true"></i>')}</div>`;
  const head = `<header class="pi-head"><div class="pi-who"><span class="pi-kicker"><i class="fa-solid fa-diamond"></i> ${esc(pathDisplay(d))}</span><h2>${esc(v.name)}</h2>` +
    `<span class="pi-sub">${sub}</span>${nodes}</div>${ring}</header>`;
  const nav = `<nav class="pi-tabs" role="tablist">${tabs.map(([k, l, ic]) => `<button type="button" role="tab" data-action="piTab" data-tab="${k}" aria-selected="${v.tab === k}" title="${l}"><i class="fa-solid ${ic}"></i><span>${l}</span></button>`).join('')}</nav>`;

  let body = '';
  if (v.tab === 'play') body = v.play || '';
  else if (v.tab === 'overview') {
    const pmKey = normPM(d.primum), pmPath = PM_MAP[pmKey];
    const opts = `<option value="">Choose a Path…</option><optgroup label="Powers written in the reference book">${WRITTEN.map(p => `<option value="${p}"${d.path === p ? ' selected' : ''}>The ${p}</option>`).join('')}</optgroup>` +
      `<optgroup label="Other Paths (powers not written yet)">${OTHER.map(p => `<option value="${p}"${d.path === p ? ' selected' : ''}>The ${p}</option>`).join('')}</optgroup>` +
      `<option value="__custom"${d.path === '__custom' ? ' selected' : ''}>A Path of my own…</option>`;
    // each choice shows the actor's score and modifier, e.g. "Wisdom 16 (+3)"
    const abLabel = (k, n) => { const m = v.mods ? Number(v.mods[k]) || 0 : null, sc = v.scores ? v.scores[k] : null; return m == null ? n : `${n}${sc != null ? ` ${sc}` : ''} (${m < 0 ? `\u2212${-m}` : `+${m}`})`; };
    const abil = (f, cur) => `<select data-field="${f}"${dis}>${Object.entries(SAVE_NAMES).map(([k, n]) => `<option value="${k}"${cur === k ? ' selected' : ''}>${esc(abLabel(k, n))}</option>`).join('')}</select>`;
    body = (PATH_LORE[d.path] ? `<p class="pi-lore">${esc(PATH_LORE[d.path])}</p>` : '') + `<div class="pi-grid">` +
      `<label class="pi-field"><span>Path</span><select data-field="path"${dis}>${opts}</select></label>` +
      (d.path === '__custom' ? `<label class="pi-field"><span>Path name</span><input type="text" data-field="customPath" value="${esc(d.customPath)}" maxlength="60"${dis}></label>` : '') +
      `<label class="pi-field"><span>Primum Mobile</span><input type="text" data-field="primum" value="${esc(d.primum)}" maxlength="60" placeholder="Restraint, Lament, Desire…"${dis}>` +
      (pmPath ? `<small>Points to <b>The ${esc(pmPath)}</b>${d.path && d.path !== pmPath ? ', a different Path than you picked. That can make for great roleplay.' : '.'}</small>` : '<small>The single emotion or desire that drives this character. It has no mechanical effect.</small>') + '</label>' +
      `<label class="pi-field"><span>Path spell save ability</span>${abil('saveAbility', d.saveAbility)}` +
      `<small>${v.pathDC != null ? `Path spell save DC <b>${v.pathDC}</b> (8 + proficiency + ${esc(SAVE_NAMES[d.saveAbility])} modifier).` : ''}</small></label>` +
      (d.path === 'Remembrance' ? `<label class="pi-field"><span>Memoria Manipulation custom modifier</span><input type="number" data-field="memBonus" value="${Number(d.memBonus) || 0}" min="-30" max="30" step="1"${dis}>` +
        `<small>Memoria Manipulation is <b>${sign(memTotal(d, v.eff ?? 0, v.memMod, v.prof))}</b>: ${esc(SAVE_NAMES[memAbilityOf(d)])} ${sign(v.memMod ?? 0)} + this modifier + Intensity × 2 + proficiency.</small></label>` : '') +
      `</div><div class="pi-card"><h3>How Intensity is worked out</h3>` +
      (v.rows.length ? `<p class="pi-method">${esc(METHODS[c.mk] || c.mk)} <span class="pi-muted">(set by the GM for this world)</span></p>` +
        `<p class="pi-formula">${esc(c.formula)} = <b>${esc(c.decimal)}</b></p>` +
        `<ul class="pi-classes">${c.terms.map(t => `<li><span>${esc(t.name)} ${t.level}</span><span class="pi-muted">${t.dip ? 'counted as a minor dip, ' : ''}÷ ${t.div}</span></li>`).join('')}</ul>`
        : `<p class="pi-note pi-noclass"><b>No class levels found on ${esc(v.name)}.</b> Path Intensity comes from the character\u2019s classes: one Intensity every 2 levels. Add a class on the character sheet (or drag one in from the Classes compendium) and Intensity fills in here. Made the character in Astral Ledger? Save a <b>Foundry export</b> from the app\u2019s Save tab and press <b>Import from Astral Ledger</b> below to fill in the whole sheet.</p>`) +
      (c.eligible ? (v.isGM
        ? `<label class="pi-check"><input type="checkbox" data-field="approve"${d.approvedFor === c.floor + 1 ? ' checked' : ''}> Approve rounding up to Intensity ${c.floor + 1} (${esc(c.decimal)} is within 0.25)</label>`
        : `<p class="pi-note">${esc(c.decimal)} is close to ${c.floor + 1}. ${d.approvedFor === c.floor + 1 ? 'Your GM approved rounding up.' : 'Ask your GM whether to round up.'}</p>`) : '') +
      '</div>' +
      (v.editable ? `<div class="pi-actions"><button type="button" data-action="importFile"><i class="fa-solid fa-file-import"></i> Import from Astral Ledger</button></div>` : '');
  } else if (v.tab === 'powers') {
    if (!d.path) body = '<p class="pi-empty">Choose a Path on the Overview tab to see its powers.</p>';
    else {
      body = (WRITTEN.includes(d.path) ? '' : `<p class="pi-note">The reference book doesn’t have powers written for ${esc(pathDisplay(d))} yet, so most tiers are placeholders.</p>`) +
        [1, 2, 3, 4, 5, 6].map(n => {
          const td = tierData(d, n, eff, L), on = eff >= n, ch = td.choice;
          const pick = ch ? `<label class="pi-choice"><span>${esc(ch.label)}</span><select data-field="choice" data-key="${esc(ch.key)}"${dis}><option value="">Not chosen yet</option>${ch.options.map(o => `<option value="${esc(o.v)}"${choiceOf(d, ch.key) === o.v ? ' selected' : ''}>${esc(o.name)}</option>`).join('')}</select></label>` : '';
          const ex = n === 6 && EXAMPLES[d.path] ? `<details class="pi-example"><summary>Example from the book: ${esc(EXAMPLES[d.path].name)}</summary><ul>${EXAMPLES[d.path].items.map(x => `<li>${md(x)}</li>`).join('')}</ul></details>` : '';
          return `<article class="pi-tier${on ? ' on' : ''}" id="pi-tier-${n}"><header><span class="pi-num">${ROMAN[n - 1]}</span><h3>${esc(td.title)}</h3><span class="pi-state">${on ? 'Unlocked' : `Unlocks at Intensity ${n}`}</span></header>${pick}<ul>${td.items.map(item).join('')}</ul>${ex}</article>`;
        }).join('');
    }
  } else if (v.tab === 'resources') {
    const list = resources(d, eff, L, v.hdMax, v.hs || 0, { memMod: v.memMod, pathMod: v.pathMod, mods: v.mods, prof: v.prof });
    body = list.length ? list.map(x => `<div class="pi-res" data-res="${x.k}"><div class="pi-res-txt"><b>${esc(x.name)}</b><small>${esc(x.note)}</small></div>` +
        (x.noCount ? '' : `<div class="pi-res-ctl"><button type="button" data-action="res" data-k="${x.k}" data-d="-1" aria-label="One less"${x.cur <= 0 || !v.editable ? ' disabled' : ''}>−</button><span class="pi-res-num">${x.cur}${x.max < 99 ? `<small> / ${x.max}</small>` : ''}</span><button type="button" data-action="res" data-k="${x.k}" data-d="1" aria-label="One more"${x.cur >= x.max || !v.editable ? ' disabled' : ''}>+</button></div>`) +
        (x.acts && x.acts.length ? `<div class="pi-res-acts">${x.acts.map(a => `<button type="button" data-action="act" data-id="${a.id}"${a.off || !v.editable ? ' disabled' : ''}>${esc(a.label)}</button>`).join('')}</div>` : '') + '</div>').join('') +
        (v.editable ? '<div class="pi-actions pi-rest"><button type="button" data-action="rest" data-kind="short"><i class="fa-solid fa-mug-hot"></i> Reset for a short rest</button><button type="button" data-action="rest" data-kind="long"><i class="fa-solid fa-bed"></i> Reset for a long rest</button></div><p class="pi-muted">Resources also reset when this character takes a rest from the sheet.</p>' : '')
      : `<p class="pi-empty">${d.path ? (eff ? 'This Path has no resources to track.' : 'Path resources start at Intensity 1.') : 'Choose a Path on the Overview tab first.'}</p>`;
  } else if (v.tab === 'species') {
    const key = SPECIES_HSR[v.speciesKey] ? v.speciesKey : SPECIES_KEYS[0], sp = SPECIES_HSR[key];
    const subs = sp.subs ? Object.keys(sp.subs) : [], sub = subs.includes(v.speciesSub) ? v.speciesSub : '';
    const s = sub ? sp.subs[sub] : null, traits = speciesTraits(key, sub, L);
    body = `<p class="pi-muted pi-intro">The eight Star Rail species from the reference book. Giving one to ${esc(v.name)} adds a D&amp;D 5e species item (speed, darkvision and creature type) and a feature for each trait, with uses that reset on a long rest.</p>` +
      `<div class="pi-grid"><label class="pi-field"><span>Species</span><select data-ui="speciesKey">${SPECIES_KEYS.map(k => `<option value="${esc(k)}"${k === key ? ' selected' : ''}>${esc(k)}</option>`).join('')}</select></label>` +
      (subs.length ? `<label class="pi-field"><span>Subrace</span><select data-ui="speciesSub"><option value="">None</option>${subs.map(k => `<option value="${esc(k)}"${k === sub ? ' selected' : ''}>${esc(k)}</option>`).join('')}</select></label>` : '') + '</div>' +
      `<article class="pi-card pi-species"><h3>${esc(key)}${sub ? ` <span class="pi-muted">(${esc(sub)})</span>` : ''}</h3><p class="pi-lore">${esc(sp.lore)}</p>${s ? `<p class="pi-lore">${esc(s.lore)}</p>` : ''}` +
      `<p><b>Look.</b> ${esc(sp.look)}</p><dl class="pi-facts"><div><dt>Type</dt><dd>${esc(sp.type)}</dd></div><div><dt>Size</dt><dd>${esc(sp.sizes)}</dd></div><div><dt>Speed</dt><dd>${sp.speed} ft${traits.some(t => t[0] === 'Swim Speed') ? ', swim 30 ft' : ''}</dd></div><div><dt>Darkvision</dt><dd>${sp.dv ? sp.dv + ' ft' : 'None'}</dd></div><div><dt>Lifespan</dt><dd>${esc((s && s.life) || sp.life)}</dd></div></dl>` +
      `<ul class="pi-traits">${traits.map(([n, t]) => `<li><b>${esc(n)}.</b> ${esc(t)}</li>`).join('')}</ul>` +
      `<details class="pi-example"><summary>Quirks (d6)</summary><ol>${sp.quirks.map(q => `<li>${esc(q)}</li>`).join('')}</ol></details></article>` +
      (v.editable ? `<div class="pi-actions"><button type="button" data-action="giveSpecies"><i class="fa-solid fa-user-plus"></i> Give ${esc(v.name)} this species</button><button type="button" data-action="quirk"><i class="fa-solid fa-dice-six"></i> Roll a quirk</button></div>` : '') +
      `<p class="pi-muted">Ability score bonuses aren’t in the book, so none are added. Skill choices, cantrips and Small size are left for you to set on the sheet${FIXED_NOTE[key] ? `; ${FIXED_NOTE[key]}` : ''}.</p>`;
  } else if (v.tab === 'gear') {
    const si = suitInfo(d.suit);
    body = `<div class="pi-suit-top"><label class="pi-check pi-wear"><input type="checkbox" data-field="suitOn"${si.on ? ' checked' : ''}${dis}> Wearing the space suit</label><span class="pi-muted">Suit value: ${esc(credits(si.total))}${si.unpriced ? ' (some parts unpriced)' : ''}${v.purse != null ? `. Purse: ${esc(v.purse.toLocaleString('en-US'))} cb` : ''}</span></div>` +
      `<div class="pi-chips"><span>Air <b>${si.air}</b> of ${si.hours} h</span><span>Luck <b>+${si.luck}</b></span><span><b>${esc(mishapText(si.mishap))}</b></span><span>Speed <b>${sgn(si.speedMod)} ft</b></span><span>Darkvision: <b>racial half, class full</b></span><span>Servos <b>${esc(si.servos)}</b></span></div>` +
      `<div class="pi-air"><span>Air left</span><b>${si.air} h</b><button type="button" data-action="suitAir" data-d="-1"${dis}>− 1 hour</button><button type="button" data-action="suitAir" data-d="1"${dis}>+ 1 hour</button><button type="button" data-action="suitAir" data-d="refill"${dis}>Refill</button></div>` +
      `<div class="pi-parts">${SUIT_PARTS.map(p => { const tv = si.tier(p.k), cell = p.cells[tv], sc = scrapCost(p, tv, si.scrap);
        return `<div class="pi-part"><div class="pi-part-h"><b>${esc(p.name)}${p.num ? ` <i class="pi-pnum" title="The number the book gives this part">${p.num}</i>` : ''}</b><span class="pi-muted">${esc(credits(cell[0]))}</span></div>` +
          `<select data-field="suitPart" data-key="${p.k}" aria-label="${esc(p.name)} quality"${dis}>${SUIT_TIERS.map(([k, l]) => `<option value="${k}"${k === tv ? ' selected' : ''}>${l}</option>`).join('')}</select>` +
          `<span class="pi-part-fx">${esc(cell[1])}</span>${sc ? `<small class="pi-muted">${esc(sc)}</small>` : ''}</div>`; }).join('')}</div>` +
      `<div class="pi-scrap"><span>Scrap you hold</span>${SCRAP_TIERS.map(([k, l]) => `<label>${l}<input type="number" min="0" max="99999" step="1" data-field="scrap" data-key="${k}" value="${si.scrap[k] || 0}"${dis}></label>`).join('')}</div>` +
      `<p class="pi-muted">While the suit is on, a single hit at or above the mishap threshold posts a mishap warning to chat. The Servos change walking speed while it’s worn (Factory to Uncommon −10 ft, Rare −5 ft, Legendary none, Unique +5 ft), and racial darkvision counts half while class darkvision counts in full; neither is changed on the token automatically. Prices are in cb (1 cp = 1 cb, 1 sp = 10, 1 ep = 50, 1 gp = 100, 1 pp = 1,000). Your GM decides what Luck and the part numbers do. Parts can be built from scrap with Tinker’s Tools or a Fabrication bench; scrap trades down at The Ramble at roughly 1 Unique = 4 Legendary, 1 Legendary = 3 Rare, 1 Rare = 2 Uncommon, 1 Uncommon = 2 Common.</p>`;
  } else {
    const en = v.energies;
    body = `<p class="pi-muted pi-intro">Each language a character knows lets them recognise one Path’s energy. Common reads their own Path. Your GM decides what other sources reveal.</p>` +
      (en.length ? `<ul class="pi-energies">${en.map(e => `<li><span>${esc(e.lang)}</span><b>${esc(e.path)}</b></li>`).join('')}</ul>` : '<p class="pi-empty">No mapped languages on this actor yet. Add languages on the character sheet.</p>');
  }
  return `<div class="pi-wrap">${head}${nav}<div class="pi-body">${body}</div></div>`;
}
const FIXED_NOTE = { Borisin: 'Intimidation proficiency is added for you', Halovian: 'Performance proficiency is added for you' };
