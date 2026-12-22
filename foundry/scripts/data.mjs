/* Path Intensity data, generated from Astral Ledger by gen_data.py.
 Rules text from the "HSR DND reference book2". Regenerate from the app rather than editing by hand. */

const PATH_LORE = {
  Remembrance: 'THEIR path is one of collection and admiration. Look into the memories of the past and see how they shine brilliantly, use the past to predict the future. In the end, all will be remembered by THEM.',
  Hunt: 'THEIR path is one of dominance and competition. Competition breeds excellence and excellence creates heroes. Become THEIR piercing arrow and make fate kneel to you.',
  Enigmata: 'THEIR path is one of mystification and potential. Stride upon and create the uncertainty that causes new possibilities.',
  Harmony: 'THEIR path is one of Unity, Order, and Suggestion. All will join the flock and see the grace and dignity it offers. May your voice join the eternal and benevolent Chorus.',
  Destruction: 'THEIR path is one of unraveling and disassembly. It is THEIR fervent belief that all things in the universe were a mistake. All things in your path will unravel, and in the end, so too will you.',
  Voracity: 'THEIR path is one of hunger. Everything in the cosmos is something to be eaten, and nothing ever fills the void. Take what is in front of you, and then take more.'
};

// The Modular Space Suit System from the reference book. Prices are in credits; null means not listed.
// num is the number the book prints beside each part. scrap is the cost to build that quality from scrap, by scrap tier.
const SUIT_TIERS = [['factory', 'Factory Issue'], ['common', 'Common'], ['uncommon', 'Uncommon'], ['rare', 'Rare'], ['legendary', 'Legendary'], ['unique', 'Unique']];
const SCRAP_TIERS = [['c', 'Common'], ['u', 'Uncommon'], ['r', 'Rare'], ['l', 'Legendary'], ['x', 'Unique']];
const HELMET_TXT = 'Racial darkvision halved, class darkvision full';
const SUIT_PARTS = [
  { k: 'air', name: 'Air system', num: null, cells: { factory: [500000, '4 hours of air'], common: [700000, '+2 hours of air'], uncommon: [1400000, '+4 hours of air (Saves)'], rare: [4000000, '+6 hours of air'], legendary: [12000000, '+12 hours of air'], unique: [null, '+24 hours of air'] },
    hours: { factory: 4, common: 6, uncommon: 8, rare: 10, legendary: 16, unique: 28 },
    scrap: { common: { c: 25, u: 5 }, uncommon: { u: 25, r: 3 } } },
  { k: 'sensor', name: 'Sensor', num: 5, cells: { factory: [1000000, '+0 Luck'], common: [1500000, '+1 Luck'], uncommon: [4500000, '+2 Luck'], rare: [6500000, '+3 Luck'], legendary: [20000000, '+6 Luck'], unique: [null, '+10 Luck'] },
    luck: { factory: 0, common: 1, uncommon: 2, rare: 3, legendary: 6, unique: 10 },
    scrap: { common: { c: 50, u: 8 }, uncommon: { u: 50, r: 6 } } },
  { k: 'material', name: 'Material', num: 4, cells: { factory: [1500000, 'Mishap at 15 damage'], common: [2000000, 'Mishap at 20 damage'], uncommon: [5000000, 'Mishap at 30 damage'], rare: [8000000, 'Mishap at 35 damage'], legendary: [15000000, 'Mishap only at 0 HP'], unique: [null, 'No mishap, ever'] },
    mishap: { factory: 15, common: 20, uncommon: 30, rare: 35, legendary: 'zero', unique: null },
    scrap: { common: { c: 60, u: 10 }, uncommon: { u: 50, r: 8 } } },
  { k: 'lights', name: 'Lights', num: 3, cells: { factory: [500000, '15 ft cone, dim light'], common: [700000, '15 ft cone, bright light'], uncommon: [1200000, '20 ft cone, plus a 5 ft radius (bright / dim)'], rare: [2400000, '30 ft cone, plus a 10 ft radius (bright / dim)'], legendary: [6000000, '30 ft cone, plus a 20 ft radius (bright / bright)'], unique: [null, '45 ft radius of bright light'] },
    scrap: { common: { c: 25, u: 5 }, uncommon: { u: 25, r: 3 } } },
  { k: 'servos', name: 'Servos', num: 2, cells: { factory: [200000, '70% / 50%, speed \u221210 ft'], common: [200000, '70% / 50%, speed \u221210 ft'], uncommon: [200000, '70% / 50%, speed \u221210 ft'], rare: [10000000, '90% / 70%, speed \u22125 ft'], legendary: [15000000, '100% / 80%, no speed change'], unique: [null, '+1 to stats, speed +5 ft'] },
    speed: { factory: -10, common: -10, uncommon: -10, rare: -5, legendary: 0, unique: 5 },   // DM ruling: walking speed while wearing the suit
    scrap: { common: { c: 15, u: 2 } } },
  // DM ruling: the helmet has no darkvision of its own. While the suit is on, racial darkvision counts half and class darkvision counts in full.
  { k: 'helmet', name: 'Helmet', num: 1, cells: { factory: [500000, HELMET_TXT], common: [500000, HELMET_TXT], uncommon: [1500000, HELMET_TXT], rare: [1500000, HELMET_TXT], legendary: [10000000, HELMET_TXT], unique: [null, HELMET_TXT] },
    scrap: { common: { c: 25, u: 5 } } }
];
const WRITTEN = ['Preservation', 'Remembrance', 'Hunt', 'Erudition', 'Elation', 'Enigmata', 'Harmony', 'Destruction', 'Nihility', 'Trailblaze', 'Voracity'];
const OTHER = ['Abundance', 'Beauty', 'Equilibrium', 'Finality',
  'Order', 'Permanence', 'Propagation'];
const ALL_PATHS = WRITTEN.concat(OTHER);
// Two colours per Path for the card and banner art in the D&D Beyond-style layout
const PATH_ART = {
  Preservation: ['#E8B04B', '#7A4A12'], Remembrance: ['#BFE3FF', '#4A6FA5'], Hunt: ['#4FD1B0', '#1E5E57'], Erudition: ['#F2D27A', '#3B3F8F'],
  Elation: ['#FF7FB8', '#6B2C7A'], Enigmata: ['#B58CFF', '#2E1F5E'], Harmony: ['#FFD27A', '#C0507A'], Destruction: ['#FF6A4D', '#5A1414'],
  Nihility: ['#A68BD1', '#26203A'], Abundance: ['#8EE07A', '#2B5E2A'], Beauty: ['#FFB3D9', '#7A3B66'], Equilibrium: ['#CFE0F0', '#3E5468'],
  Finality: ['#E05A6A', '#2A0E18'], Order: ['#6FA8FF', '#1B2E6B'], Permanence: ['#D9B98A', '#4E3B26'], Propagation: ['#B5E05A', '#46561B'],
  Trailblaze: ['#FFB65C', '#6B3A12'], Voracity: ['#E8556F', '#3B0F2A']
};
const pathArtVars = p => { const a = PATH_ART[p]; return a ? `--pa:${a[0]};--pb:${a[1]}` : ''; };

// Primum Mobile → Path, from the Chrysos Heirs table and the "other examples" table
const PM_MAP = {
  'concord': 'Harmony', 'dominance': 'Order', 'lament': 'Remembrance', 'survival': 'Permanence',
  'self-negation': 'Nihility', 'devotion': 'Preservation', 'hatred': 'Destruction', 'critique': 'Erudition',
  'temperance': 'Beauty', 'restraint': 'Hunt', 'peace': 'Equilibrium', 'desire': 'Elation',
  'love': 'Trailblaze', 'discovery': 'Trailblaze', 'journey': 'Trailblaze',
  'unity': 'Harmony',
  'avoidance': 'Nihility', 'apathy': 'Nihility', 'fear': 'Nihility',
  'spite': 'Destruction', 'disgust': 'Destruction',
  'admiration': 'Remembrance',
  'sport': 'Hunt', 'ferocity': 'Hunt',
  'shelter': 'Preservation',
  'revelry': 'Elation', 'joy': 'Elation',
  'plenty': 'Abundance', 'opulence': 'Abundance',
  'understand': 'Erudition', 'perceive': 'Erudition',
  'balance': 'Equilibrium',
  'control': 'Order',
  'loneliness': 'Propagation',
  'hunger': 'Voracity', 'consumption': 'Voracity',
  'persistence': 'Permanence', 'eternity': 'Permanence',
  'obfuscation': 'Enigmata',
  'inevitable': 'Finality',
  'justice': 'Beauty', 'ideal': 'Beauty'
};
const PM_ALIASES = {
  'consumation': 'consumption', 'persistance': 'persistence', 'obusification': 'obfuscation',
  'self negation': 'self-negation', 'selfnegation': 'self-negation', 'understanding': 'understand',
  'perception': 'perceive', 'inevitability': 'inevitable'
};

// Language → Path energy, from the reference book. Common reads the character's own Path.
const LANGS = [
  ['Common', null], ['Celestial', 'Harmony'], ['Void Speak', 'Nihility'], ['Infernal', 'Destruction'],
  ['Elvish', 'Remembrance'], ['Orcish', 'Hunt'], ['Dwarvish', 'Preservation'], ['Goblin', 'Elation'],
  ['Halfling', 'Abundance'], ['Gnomish', 'Erudition'], ['Giant', 'Equilibrium'], ['Sylvan', 'Order'],
  ['Human', 'Propagation'], ['Abyssal', 'Voracity'], ['Draconic', 'Permanence'], ['Deep Speech', 'Enigmata'],
  ['Primordial', 'Finality'], ['Druidic', 'Beauty']
];

// Example Intensity 6 legendary items from the reference book
const EXAMPLES = {
  Preservation: { name: 'Amber Rose', items: [
    'A +3 mace dealing 2d6 + 3 + STR magical bludgeoning damage.',
    'Gains one major beneficial and one minor detrimental property when attuned.',
    '**Retribution.** When an attack against you is made at disadvantage for any reason, you can negate the disadvantage and let the attack go ahead normally. In exchange, choose one benefit for your next turn: if the attack hits, automatically hit back for extra damage equal to half the damage you took (no action needed), or deal guaranteed double damage on your next attack, with all damage over your natural roll treated as Force damage.'
  ] },
  Erudition: { name: 'Aether Cloak', items: [
    'A billowing cloak of shifting aether, earned by mastering aether manipulation.',
    '**Perception Glitch.** Attacks against you have disadvantage. When a melee attack misses you, use your reaction to teleport the attacker up to 5 ft away and make them lose sight of you.',
    '**Aether Copy.** As a bonus action, leave a non-sentient copy of yourself within 5 ft. When a creature comes within 5 ft of it, it explodes in a 5 ft radius: DC 15 CON save or stunned until the end of its next turn. Up to 3 copies at a time.',
    '**Echo.** Once per turn when you attack, copies that can see your target attack too, for 2d6 psychic damage each (2 copies max, 4d6 total). Copies don\u2019t benefit from your damage-boosting items.',
    '**Aether Strike.** Use INT for weapon attacks. Three times per long rest, replace an attack roll with your INT score.',
    '**Aether Affliction.** Once per short rest, apply Virus to a target within 60 ft. Its AC drops by 2 (DC 18 CON save; concentration, up to one minute).'
  ] }
};

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'];

const GENERIC = {
  1: 'Base passive & resource', 2: 'Path Aspects, Ideals & spells', 3: 'Advanced passives & spells',
  4: 'Higher-tier spells & upgrades', 5: 'Higher-tier spells & upgrades', 6: 'Legendary artifact'
};
const NOT_WRITTEN = 'Not written in the reference book yet.';
const g = t => ({ gap: true, t });
// Harmony's Chorus Die grows with Intensity: d6, then d8 at 3, then d10 at 5
const CHORUS_DIE = I => I >= 5 ? 10 : I >= 3 ? 8 : 6;
// Nihility's Silencer: Naught damage per negative effect, by Intensity (index 1 to 6)
const SILENCER = [0, 4, 12, 18, 24, 36, 42];
// Voracity's Maw grows with Intensity: d8, then d10 at 3, then d12 at 5
const MAW_DIE = I => I >= 5 ? 12 : I >= 3 ? 10 : 8;

/* Path powers. Each tier: title, items(ctx), optional choice.
   ctx.I = Intensity used for numbers (current, or the tier's own level while locked)
   ctx.L = total character level, ctx.choice(key) = chosen option */
const POWERS = {
  Preservation: {
    1: { title: 'Amber', items: c => [
      `Gain **${c.L * 2}** charges of Amber (character level × 2). Regain all charges on a short rest.`,
      `Spend 5 charges to gain 1 temporary hit point${c.L * 2 >= 5 ? `, up to **${Math.floor(c.L * 2 / 5)}** from a full pool` : ''}.`
    ] },
    2: { title: 'Amber Oath', items: c => [
      '**Amber Oath.** Intensity 2 Preservation spell. Casting time: 1 action. Range: 30 ft. Components: 1 charge of Amber. Duration: N/A. Path Resonance: Preservation.',
      `As an action on your turn, spend one charge of Amber to give every ally within 30 ft temporary HP equal to their hit die value plus your character level (**+${c.L}**).`
    ] },
    3: { title: 'Amber Fortress & Ire of Amber', items: c => {
      const pct = String(+(10 + 1.5 * Math.max(0, c.I - 3)).toFixed(1));
      return [
        '**Amber Fortress.** Intensity 3 Path Resonance. Casting time: 1 reaction. Range: 30 ft. Components: 1 Amber. Duration: instant.',
        'When a creature within 30 ft is attacked, before damage is calculated, use your reaction to raise a shield of amber between the attacker and the target. The target gains +4 AC until the start of its next turn. Spend more Amber for +1 AC per extra charge.',
        '**Ire of Amber.** Intensity 3 Path Resonance. Casting time: 1 bonus action. Range: 60 ft. Components: 3 Amber. Duration: two turns.',
        `Target a creature within 60 ft. It makes a saving throw against your Path spell save DC. On a failure, it takes psychic damage equal to **${pct}%** of its max HP whenever it attacks anyone other than you or moves away from you (10%, plus 1.5% for every Intensity past 3).`
      ];
    } },
    4: { title: 'Bastion Maker & Crystallize', items: () => [
      '**Bastion Maker.** Intensity 4 Path Resonance. Casting time: 1 action. Range: 10 ft radius centered on you. Components: 1 Amber. Duration: until destroyed.',
      'Create an immobile crystal dome with a 10 ft radius: AC 13, damage threshold 20, 50 HP. Choose up to 9 allies who can use their reactions to move through its wall. It\u2019s impenetrable to everyone else. For every 2 extra Amber spent, the dome\u2019s AC rises by 2, up to +10.',
      '**Crystallize.** Intensity 4 Path Resonance. Casting time: none. Components: a spell slot.',
      'Once per short rest, spend a spell slot to generate Amber equal to the highest level of spell slot, squared. Excess Amber made this way dissipates at the end of your turn.'
    ] },
    5: { title: 'Encase', items: () => [
      '**Encase.** Intensity 5 Path Resonance. Casting time: 1 action. Range: touch. Components: 3 Amber. Duration: until dismissed.',
      'Encase a creature you touch in amber. At the start of each of your turns, spend 2 Amber to maintain it. It ends if you don\u2019t.',
      'The target is blinded, deafened and incapacitated, its speed is 0, and it\u2019s immune to all damage except psychic. It leaves the initiative order and must reroll initiative if freed during the same combat. If combat ends while it\u2019s encased, the encasement is permanent.',
      'Encase can\u2019t affect creatures with Legendary Resistances or Legendary Actions, creatures with lair actions, or player characters.'
    ] },
    6: { extra: () => ['The artifact is automatically attuned and doesn\u2019t take an attunement slot.'] }
  },

  Remembrance: {
    1: { title: 'Memoria Manipulation', items: c => [
      'Gain proficiency in a unique skill, Memoria Manipulation. Every Remembrance Pathstrider is proficient in it.',
      `A Memoria Manipulation check adds your Path spell save ability modifier (INT, WIS or CHA), any custom modifiers, your Intensity × 2 (**+${c.I * 2}**) and your proficiency bonus.`,
      'Many Remembrance Path spells call for this check, so keep in mind what you add to it.'
    ] },
    2: {
      title: 'Manifest your Ideal',
      choice: { key: 'ideal', label: 'Ideal', options: [
        { v: 'dahah', name: 'Ideal of Dahah (Immolation)' },
        { v: 'sangrahak', name: 'Ideal of Sangrahak (the Collector)' },
        { v: 'mitram', name: 'Ideal of Mitram (Friends)' }
      ] },
      items: c => {
        const ch = c.choice('ideal');
        const mitram = [
          'One special pet of yours is enhanced and becomes a **memosprite**. It can be resummoned endlessly.',
          'It is incorporeal: it takes half damage from nonmagical bludgeoning, piercing and slashing damage, and it is vulnerable to psychic damage.',
          'It gains one unique memosprite talent (a passive) and one unique memosprite skill it can use on its turn. Work with your DM to create them.'
        ];
        const dahah = [
          '**Immolate.** Intensity 2 Path Resonance. Casting time: 1 reaction. Range: 15 ft. Components: 1 charge (2 total). Duration: instant.',
          'Twice per long rest, as a reaction, reroll a failed ability check, skill check or WIS saving throw as a Memoria Manipulation check, and take the new result. Every creature affected by the change except you forgets the original roll entirely.',
          'If the roll was made against another sentient being (INT 3 or higher), that being has advantage on all rolls contested by or against you for the next two hours.'
        ];
        const sangrahak = [
          '**The World Remembers.** Intensity 2 Path Resonance. Casting time: 1 minute. Range: 30 ft radius centered on you. Components: 1 charge per short rest. Duration: 2 hours.',
          'Once per short rest, gather the memoria of the area around you. While you\u2019re inside it:',
          'Make your next Arcana, History, Investigation, Religion, Insight, Nature, Perception or Survival check in the area as a Memoria Manipulation check instead.',
          'Help allies with their next check from that list automatically.',
          'Learn of any traps, deaths or strong Path magic cast in the last 3 days, and where they happened or are.'
        ];
        if (ch === 'dahah') return dahah;
        if (ch === 'sangrahak') return sangrahak;
        if (ch === 'mitram') return mitram;
        return ['Choose one of three Ideals. **Dahah** (Immolation) grants Immolate, **Sangrahak** (the Collector) grants The World Remembers, and **Mitram** (Friends) turns a special pet into a memosprite.', dahah[0], sangrahak[0]];
      }
    },
    3: {
      title: c => ({ dahah: 'Interrupt Casting & Slash N/ Burn', sangrahak: 'Memoria Surge & Guidance of Memories', mitram: 'Castle & More friends, stronger friends' })[c.choice('ideal')] || 'Ideal powers',
      items: c => {
        const ch = c.choice('ideal');
        const guidance = '**Guidance of Memories** (Sangrahak). After a long rest, choose a skill to gain temporary proficiency in for 8 hours. Only one can be active at a time.';
        const mitram = [
          `**Castle.** Once per long rest, swap positions with your memosprite. You both gain **${c.L + c.I}** temporary HP (your level + Intensity).`,
          '**More friends, stronger friends.** Another special summon you have can become a memosprite, with the same effects as your first.',
          `Your memosprites deal **+${c.I}** psychic damage on every attack (your Intensity) and heal an extra **${c.I * c.I}** (Intensity squared).`,
          'Increase two ability scores of your memosprites by 1. If you have only one memosprite, increase two of its scores by 2 instead. Memosprite scores can\u2019t go above 18.'
        ];
        const dahah = [
          `**Interrupt Casting.** Intensity 3 Path Resonance. Casting time: 1 reaction. Range: 30 ft. Components: 1 charge. Duration: instant. Usable **${c.I}** times per long rest (your Intensity).`,
          'Try to burn the idea of casting from someone\u2019s mind: make a Memoria Manipulation check against the target\u2019s WIS save. On a failure, it forgets its intent to cast the spell and can\u2019t try that spell again until its next turn. You must call this before the spell being cast is known.',
          '**Slash N/ Burn.** Intensity 3 Path Resonance. Casting time: 10 minutes. Range: self. Components: 1 charge (once per long rest). Duration: concentration, up to 1 hour.',
          'A cloak of memetic fire hides you and your companions from magical and nonmagical detection and erases your traces, so tracking the party becomes nearly impossible.',
          'For the duration, you and each creature you choose within 30 ft add your Memoria Manipulation modifier to Stealth checks. Spells cast during this time leave no trace, and critical failures on Stealth checks are negated.'
        ];
        const surge = [
          '**Memoria Surge.** Intensity 3 Path Resonance. Casting time: 1 reaction. Range: 60 ft. Components: 1 charge. Duration: instant.',
          'Twice per long rest, as a reaction to a creature\u2019s skill check, attack roll or saving throw, make a Memoria Manipulation check. For every point above 9, you can add or subtract 1 from that roll. Adding or subtracting 10 or more gives the target 2 levels of exhaustion.'
        ];
        if (ch === 'dahah') return dahah;
        if (ch === 'sangrahak') return surge.concat([guidance]);
        if (ch === 'mitram') return mitram;
        return ['What you gain depends on your Ideal:', dahah[0], dahah[2], surge[0], guidance, mitram[0], mitram[1]];
      }
    }
  },

  Hunt: {
    1: { title: 'Thrill of the Chase', items: () => [
      'In combat, damaging a single target grants 1 stack of Focus at the end of your turn, plus 1 more for each turn you stay on that target.',
      'Switching to a new target consumes your Focus: +1 to your next attack roll per stack, and if that first attack hits, +2 damage per stack consumed.'
    ] },
    2: { title: 'Aspects of the Chaser', items: c => [
      'After every long rest, select one Aspect of the Chaser:',
      '**Concussive Cadence.** Your first attack on your turn deals an extra 1d8 Force damage per Focus stack once it lands.',
      '**Wake of the Lux Arrow.** Twice per short rest, after rolling damage for a weapon attack, spell attack, or spell that calls for a saving throw, replace a number of dice equal to your Focus with their maximum value. Only the first instance of damage from the spell counts.',
      `**Wrath of the Reignbow.** Gain 1 charge for every level. Charges persist even while this Aspect isn\u2019t in use, and never reset. At 5 Focus, spend a charge to deal **${10 + 5 * Math.max(0, c.I - 3)}d10** magical piercing damage (10d10, +5d10 per Intensity past 3). Your Focus is then set to 5 for the rest of the combat and no longer resets.`
    ] },
    3: { title: 'Clarion Call & Lux Arrow Rain', items: c => [
      '**Clarion Call** (Path spell, Hunt). Casting time: instant. Range: self. Components: V, S, M. Duration: 10 minutes. Once per short rest.',
      `You and every ally within 30 ft gain: **${c.I}d6** temporary HP (1d6 per Intensity), +10 ft walking and running speed (to a maximum of 70 ft), immunity to being surprised, and advantage on one attack roll and one saving throw of your choice within the 10 minutes.`,
      'Allies lose the extra effects if they end a turn outside the area, except the advantage, which they keep.',
      '**Lux Arrow Rain** (Path spell, Hunt). Casting time: instant. Range: a 30 ft radius around a point within 60 ft. Components: V, S, M. Duration: concentration, up to 10 minutes.',
      'While you concentrate, every enemy that starts its turn in the zone takes 6d8 magical piercing damage, or half on a DC 16 DEX save. An enemy that rolls a 1 on the save takes the full 48 magical piercing damage (the most 6d8 can roll) and automatically fails any later saves in this zone.',
      'Damage from this spell doesn\u2019t reset your Focus when it hits targets inside the zone. Hitting a target outside it still resets your Focus.'
    ] },
    4: { title: 'Endurance Chaser & Spell Focus', items: c => [
      `**Endurance Chaser.** Whenever you reset your Focus, heal HP equal to the maximum value of your hit die. This works **${c.I}** times per long rest (your Intensity).`,
      `**Spell Focus.** When you cast a Path spell, gain 1 stack of Preempt. Preempt becomes Focus the next time you would gain Focus. You can hold up to **${Math.floor(c.I / 2)}** Preempt (half your Intensity), and stacks expire after 10 minutes.`
    ] },
    5: {
      title: c => ({ sword: 'Archetype of the Sword', chaser: 'Archetype of the Chaser', arbiter: 'Archetype of the Arbiter', stars: 'Archetype of Stars' })[c.choice('archetype')] || 'Archetype',
      choice: { key: 'archetype', label: 'Archetype', options: [
        { v: 'sword', name: 'Archetype of the Sword' }, { v: 'chaser', name: 'Archetype of the Chaser' },
        { v: 'arbiter', name: 'Archetype of the Arbiter' }, { v: 'stars', name: 'Archetype of Stars' }
      ] },
      items: c => {
        const all = {
          sword: ['**Sword of Damocles** (Path spell). Casting time: 1 action. Range: self. Duration: concentration, 3 activations. You can cast it twice per long rest.',
            'Call on your Lux Armory and manifest the ultimate blade of the Hunt. When you make a weapon or spell attack against a single creature, a spectral blade follows up. Its attack always hits, deals 4d12 force damage, gives you temporary HP equal to half the damage dealt, and grants 1 stack of Focus.',
            '**Live by the sword, die by the sword.** If your concentration on this spell breaks, take 2d12 psychic damage for each unused activation. This can\u2019t drop you below 1 HP.'],
          chaser: ['**Archetype of the Chaser** (permanent passive). When you make a weapon attack, you can move 10 ft, separate from your movement.',
            'Enemies have disadvantage on reaction attacks against you. When an opportunity attack damages you, use your reaction to attack that opponent if it\u2019s in range of your equipped weapon.',
            'Your Focus no longer resets when you swap targets. Instead, it resets automatically when it reaches 6 stacks.'],
          arbiter: ['**Eyes of the Arbiter** (Path spell). Casting time: 1 action. Range: self. Duration: 1 hour. Once per long rest.',
            'Once per turn, when any weapon attack is made within 120 ft of you, choose whether it hits or misses.',
            'When you make another character\u2019s attack hit, it deals maximum damage, and you gain 1 Focus for every 5 damage it deals above 30. When you make an attack against someone else miss, you can dash behind the attacker and make one free attack that doesn\u2019t reset your Focus.'],
          stars: ['**Star Call** (Path spell). Casting time: 2 actions. Range: 1 mile. Once per long rest.',
            'Choose 8 points within 1 mile of you. Each creature within a 20 ft radius sphere around any point makes a DC 18 DEX save. The spheres ignore cover and wrap around corners.',
            'Creatures in the spheres take 20d6 fire and 10d8 force damage, or half on a success. A creature in more than one sphere is affected only once. Any creature that takes more than 120 damage is stunned until the end of its next turn.']
        };
        const ch = c.choice('archetype');
        if (ch) return all[ch];
        return ['Select one Archetype. It can\u2019t be changed after you pick it, barring significant story events.',
          all.sword[0], all.chaser[0], all.arbiter[0], all.stars[0]];
      }
    }
  },

  Erudition: {
    1: { title: 'Informatics', items: c => {
      const d = `1d4 + ${c.I}`, sq = c.I * c.I;
      return [
        `On a short rest, generate **${c.L}** Nodes (your level). You can carry up to **${c.L + c.I}** (level + Intensity). Specify how many of each type you prepare.`,
        'As a bonus action, apply a Node to a creature within 60 ft. Target Nodes are for offensive Path magic, Protection Nodes for defensive Path magic, Data Nodes for gathering information.',
        '**Data Collection.** When you use a spell, attack or skill check on a creature, designate a Node type to apply to it.',
        `**Purge Node.** As a bonus action, destroy a Node for one effect. Target: +(${d}) to your next attack or spell attack roll against it, +${sq} damage on your next attack, or −(${d}) to its next saving throw. Protection: +(${d}) to its next attack or spell attack roll, ${sq} temporary HP, or +(${d}) to its next saving throw. Data: +(${d}) to a skill check about it, or −(${d}) to its contested checks against you.`
      ];
    } },
    2: { title: 'Logic Chain & Flash of Erudition', items: c => [
      '**Logic Chain.** Transfer effects between Nodes of the same type. Logic Chain Overload, Target Node (bonus action or action): 50% of the damage dealt to one Target Node holder hits every other creature with a Target Node, and that Node returns to you. Protection Node (reaction): 50% of the healing or temporary HP one holder gains goes to every other Protection Node holder; the Node stays. Data Node (action): copy the chosen Purge Node effect to every other Data Node; the Node stays.',
      `**Flash of Erudition.** As a reaction, add your Intensity (**+${c.I}**) to a failed ability check or saving throw, and optionally apply a Protection Node to the target. Doesn\u2019t stack with Flash of Genius; if you have Flash of Genius, add your INT modifier too, but lose Flash of Genius.`
    ] },
    3: {
      title: 'Analytical passive',
      choice: { key: 'passive', label: 'Passive', options: [
        { v: 'analysis', name: 'Combat Analysis' },
        { v: 'intuition', name: 'Adaptive Intuition' },
        { v: 'suave', name: 'Savvy & Suave' }
      ] },
      items: c => {
        const all = {
          analysis: `**Combat Analysis** (2 Nodes of any type or 1 Target Node). As a bonus action, roll INT contested by a visible creature\u2019s CON. On a success, learn **${c.I * 2}** of its vulnerabilities, resistances or immunities, plus its alignment. On a failure, make a Sleight of Hand, Stealth or Deception check or the target notices.`,
          intuition: `**Adaptive Intuition** (2 Nodes of any type or 1 Protection Node). When you fail a skill check, attack or save, lower that DC by your WIS modifier + ${c.I} until your next long rest. Allies close enough to hear you (within 60 ft, not blocked by walls) get the same benefit, and keep the lowered DC if they leave your range.`,
          suave: '**Savvy & Suave.** Flash of Erudition also adds your CHA modifier. Smooth Talking (2 Nodes of any type or 1 Data Node): when you use Flash of Erudition outside combat, add your CHA modifier an additional time. Beat a CHA check DC by 5 or more to apply Crippling Charisma: with 15+ CHA your lies are accepted implicitly, and a target with INT above 10 can no longer lie to you. Crippling Charisma wears off after a day or a long rest, whichever comes first.'
        };
        const ch = c.choice('passive');
        return ch ? [all[ch]] : ['Select one of three passives:', all.analysis, all.intuition, all.suave];
      }
    },
    4: { title: 'Critical Thinking & Implant Node', items: c => [
      '**Critical Thinking.** When you spend a Node on your Intensity 3 passive, you can apply it to any creature within 120 ft. Creatures can now hold multiple Nodes.',
      '**Implant Node** (upgrades Purge Node). Implanting a Node applies your chosen Purge effect immediately.',
      'Stock **one** of these Path spells once per long rest:',
      '**Create Anchor** (Path spell, Erudition). Casting time: 1 hour. Range: self. Components: one charge (1/1). Duration: until your next long rest.',
      `Create an Anchor of Erudition and assign it to 5 people, plus yourself as the 6th. No one on the anchor can be surprised while at least one of them isn\u2019t, and everyone on it can talk telepathically. Once per round on your turn, cleanse all negative effects from one of them. If that creature has a Protection Node, it also gains **${c.I * c.I}** temporary HP (your Intensity squared). Only one anchor can exist at a time.`,
      '**Synapse Shutdown** (Path spell, Erudition). Casting time: 1 action. Range: 120 ft. Components: one charge (1/1). Duration: until each target\u2019s long rest.',
      `Unleash a relentless stream of information on every creature with one of your Target Nodes. Each makes an INT saving throw against a DC equal to your Intensity squared (**DC ${c.I * c.I}**). They take 10d8 psychic damage (half on a save), and until their next long rest they subtract **${c.I}** from every skill check and attack roll, make INT checks with disadvantage, and lose all concentration, making concentration checks with disadvantage.`,
      'The high DC is intentional. Spells like this are meant to make powerful foes burn their Legendary Resistances, or use abilities that cleanse negative effects.',
      '**Akashic Sight** (Path spell, Erudition). Casting time: 10 minutes. Range: 60 ft. Components: one charge (1/1). Duration: concentration, up to 30 minutes.',
      'Dive into the mind of a creature with one of your Data Nodes. You hear its inner thoughts without it knowing, and know where it is and what it\u2019s doing. While you concentrate, it has disadvantage on all saves against you.'
    ] },
    5: { title: 'Passive upgrade & prepared spell', items: c => {
      const up = {
        analysis: '**Combat Analysis upgrade.** You can\u2019t have disadvantage against the analyzed target until you analyze a new creature.',
        intuition: '**Adaptive Intuition upgrade.** If your roll passes the lowered DC, you don\u2019t fail. Applies to you only, not allies.',
        suave: '**Savvy & Suave upgrade.** Smooth Talking works fully in combat.'
      };
      const ch = c.choice('passive');
      const spells = 'Prepare one more spell once per long rest: Create Anchor, Synapse Shutdown, Akashic Sight or Emulator. The same spell can\u2019t be stocked twice.';
      const emu = ['**Emulator** (Path spell, Erudition). Casting time: one short rest. Range: self. Components: one charge (1/1).',
        'Emulate a Path spell from any other Path that you\u2019ve seen, as long as it\u2019s available at Intensity 4 or lower. You can cast it twice this long rest, but once you use both charges you can\u2019t Emulate that spell again before your long rest. The emulated spell keeps its own casting conditions, and if they\u2019re stricter than Emulator\u2019s, those apply.'];
      return (ch ? [up[ch]] : ['Your Intensity 3 passive gains its upgrade:', up.analysis, up.intuition, up.suave]).concat([spells], emu);
    } }
  },

  Elation: {
    1: { title: 'AHA!', items: c => [
      `At the start of combat, **AHA** enters the initiative order at **${10 + c.I}** (10 + the highest Elation Intensity in the party). AHA\u2019s turn can\u2019t be advanced or held, and it\u2019s skipped while every Elation Pathstrider is unconscious.`,
      'At the start of each of THEIR turns, AHA rolls 1d4:',
      '**1.** Hehe, AHA is feeling lazy this turn. No action is taken.',
      '**2.** AHA deals damage to every enemy of the Elation Pathstriders on the field. If two opposing groups each have an Elation Pathstrider, that can hit literally everyone.',
      `**3.** Every ally of the Elation Pathstriders gains temporary HP equal to the Pathstrider\u2019s Intensity squared (**${c.I * c.I}**), up to 10% of each character\u2019s max HP, rounded up.`,
      `**4.** AHA casts a random spell on THEIR Pathstriders, using a spell slot equal to the lowest Elation Intensity in the party (**level ${Math.min(9, c.I)}** for you). Concentration spells last until AHA\u2019s next turn.`
    ] },
    2: {
      title: 'Elation skill',
      choice: { key: 'skill', label: 'Elation skill', options: [
        { v: 'spotlight', name: 'Spotlight' }, { v: 'airhorn', name: 'Airhorn' },
        { v: 'stage', name: 'All the World\u2019s your stage!' }, { v: 'custom', name: 'My own, made with my DM' }
      ] },
      items: c => {
        const all = {
          spotlight: '**Spotlight.** Give one character of your choice an action, a bonus action or movement, immediately.',
          airhorn: `**Airhorn.** All enemies take **${c.I}d6** psychic damage (1d6 per Intensity).`,
          stage: `**All the World\u2019s your stage!** All allies gain **1d4 + ${c.I}** Elative inspiration to add to any d20 roll of their choice. It expires at the end of their turn, used or not.`,
          custom: '**Your own Elation skill.** Design it with your DM.'
        };
        const how = 'Your Elation skill activates automatically at the end of AHA\u2019s turn, and is skipped if you\u2019re incapacitated. With several Pathstriders, skills go in order of highest Intensity, then alphabetically by character name.';
        const ch = c.choice('skill');
        return ch ? [all[ch], how] : ['Design an Elation skill with your DM. Until then, you can use one of these placeholders:', all.spotlight, all.airhorn, all.stage, how];
      }
    },
    3: {
      title: c => ({ deflect: 'Deflective Personality', timing: 'Comedic Timing' })[c.choice('passive')] || 'Elation passive',
      choice: { key: 'passive', label: 'Passive', options: [
        { v: 'deflect', name: 'Deflective Personality' }, { v: 'timing', name: 'Comedic Timing' }
      ] },
      items: c => {
        const all = {
          deflect: '**Deflective Personality.** Gain expertise in CHA saving throws. You can\u2019t be charmed or frightened unless you choose to fail the save. When a charm or fear effect hits you, the saving throw is reversed onto the caster of the ability or spell.',
          timing: `**Comedic Timing.** Once per short rest, before rolling, choose to fail any d20 roll your DM calls for and store one charge of Comedic Timing. Spend a charge at any time to automatically succeed on any d20 roll. Charges never expire, but you can store only **${c.I}** (your Intensity).`
        };
        const ch = c.choice('passive');
        return ch ? [all[ch]] : ['Select one passive:', all.deflect, all.timing];
      }
    },
    4: {
      title: 'Vicious Mockery, Captive Audience & your mask',
      choice: { key: 'mask', label: 'Mask', options: [
        { v: 'unicorn', name: 'Shape of the Unicorn' }, { v: 'hallowed', name: 'Shape of the Hallowed' }, { v: 'fractured', name: 'Shape of the Fractured' }
      ] },
      items: c => {
        const masks = {
          unicorn: `**Shape of the Unicorn.** As a reaction, you can become inspired by an ally, as long as your character can name one thing they like about theirs. The inspiration is **1d6 + ${c.I}**. You can\u2019t use this on the same ally again until they finish a short rest.`,
          hallowed: `**Shape of the Hallowed.** All enemies within 10 ft of you subtract **1d6 + ${c.I}** from all skill checks and saving throws.`,
          fractured: '**Shape of the Fractured.** When an enemy inflicts a debuff on you, you can choose to fail. When you do, take half damage from the spell or skill and spread the debuff to every enemy within a 10 ft radius.'
        };
        const ch = c.choice('mask');
        return [
          'Gain the **Vicious Mockery** spell from D&D 5e.',
          `**Captive Audience.** As an action, place a hidden trap, and detonate it as a reaction. Usable twice per short rest. Every creature within its 5 ft radius makes a **DC ${12 + c.I}** STR save (12 + your Intensity). On a failure, it\u2019s prone and grappled until the end of its next turn. A creature hit by a melee attack while prone and grappled this way is stunned instead, and makes a DC 12 CON save at the end of its turn to remove the stunned condition.`,
          'Your mask takes an even more unique shape. Putting it on takes an action, and while you wear it you subtract your CHA modifier from any WIS saves you make.'
        ].concat(ch ? [masks[ch]] : ['Choose the shape your mask takes:', masks.unicorn, masks.hallowed, masks.fractured]);
      }
    },
    5: { title: 'Elation skill, enhanced', items: () => ['Work with your DM to give your Elation skill two more effects.'] }
  },

  Enigmata: {
    1: {
      title: 'Enigmatic Background, Disguise Self & Enigmatic Word',
      choice: { key: 'background', label: 'Enigmatic Background', options: [
        { v: 'created', name: 'Created with Intention (History Fictionologist)' }, { v: 'agent', name: 'Obfuscation Agent' }
      ] },
      items: c => {
        const all = {
          created: '**Created with Intention (History Fictionologist).** Your character realizes they aren\u2019t real: the Enigmata created them to muddy the history of a certain event near where they came to be. You are inconspicuous to every NPC when you first meet them. Your Persuasion and Deception checks have advantage against anyone you haven\u2019t provoked and aren\u2019t in active combat with. You gain knowledge of the Remembrance and Permanence Path energies. Roleplay suggestion: you may or may not be having an identity crisis.',
          agent: '**Obfuscation Agent.** You are an enigmatic enthusiast, and your top priority is to undermine the credibility of historical documentation. Gain expertise in Deception or Persuasion. You often know what people are using to get information, or where they meet to share it.'
        };
        const ch = c.choice('background');
        return ['**From Intensity 0**, as soon as you walk this Path: select an Enigmatic Background. It replaces your character\u2019s original background.']
          .concat(ch ? [all[ch]] : [all.created, all.agent], [
            `**Disguise Self.** Gain the Disguise Self spell from D&D 5e. Cast it for free **${c.I}** time${c.I === 1 ? '' : 's'} per short rest (your Intensity).`,
            `**Enigmatic Word.** When a creature within 60 ft that can hear or see you makes a skill check or saving throw, add or subtract **${c.I}** (your Intensity). It\u2019s a reaction in combat, and you can use it twice per short rest.`
          ]);
      }
    },
    2: {
      title: c => ({ morph: 'School of Morph', riddle: 'School of Riddle', mirage: 'School of Mirage', screen: 'School of Screen' })[c.choice('school')] || 'Enigmatic Word, improved & your Enigmatic School',
      choice: { key: 'school', label: 'Enigmatic School', options: [
        { v: 'morph', name: 'Morph' }, { v: 'riddle', name: 'Riddle' }, { v: 'mirage', name: 'Mirage' }, { v: 'screen', name: 'Screen' }
      ] },
      items: c => {
        const all = {
          morph: '**Morph.** While Disguise Self is active, you gain every proficiency of the person you are disguised as, as long as they are a named NPC you have interacted with for longer than 5 minutes.',
          riddle: `**Riddle.** Gain the cantrip **Perplex**. Casting time: 1 action. Range: 60 ft. Target: a creature in range that can see or hear you. Components: V. Duration: instant. School: PATH (Enigmata). The target makes a WIS save. It takes **${c.I}d6** damage (1d6 per Intensity), halved on a success. If it fails, it also subtracts the damage it took from its next d20 roll, whatever that roll is.`,
          mirage: '**Mirage.** You can\u2019t be detected through non-magical means.',
          screen: '**Screen.** You can\u2019t roll below a 5 on a skill check made to confirm information from a creature. A 1 still counts as a critical failure.'
        };
        const ch = c.choice('school');
        return ['**Enigmatic Word** can now also be used on attack rolls and spell attack rolls, and on yourself.']
          .concat(ch ? [all[ch]] : ['Select one Enigmatic School:', all.morph, all.riddle, all.mirage, all.screen]);
      }
    }
  },

  Harmony: {
    1: { title: 'Chorus', items: c => [
      'Your Path ability is the one you chose for your Path spell save DC: INT, WIS or CHA.',
      `**Chorus.** You have Chorus Dice equal to your Intensity (**${c.I}**) plus your Path ability modifier, minimum 1. Regain all of them on a long rest.`,
      `Your Chorus Die is a **d${CHORUS_DIE(c.I)}**: a d6 at Intensity 1, a d8 at Intensity 3 and a d10 at Intensity 5.`,
      'As a bonus action, bestow a Chorus Die on one creature within 60 ft that can hear you. For the next 10 minutes, it can add the die to one ability check or saving throw. Each creature can hold only one Chorus Die at a time.'
    ] },
    2: {
      title: c => ({ adagio: 'Adagio & Tuning', allegro: 'Allegro & Tuning', prestissimo: 'Prestissimo & Tuning' })[c.choice('tempo')] || 'Tempo & Tuning',
      choice: { key: 'tempo', label: 'Tempo', options: [
        { v: 'adagio', name: 'Adagio' }, { v: 'allegro', name: 'Allegro' }, { v: 'prestissimo', name: 'Prestissimo' }
      ] },
      items: c => {
        const all = {
          adagio: `**Adagio.** When a creature uses your Chorus Die, it gains temporary HP equal to your Intensity (**${c.I}**) plus the number rolled on the die.`,
          allegro: '**Allegro.** When you bestow a Chorus Die, every ally within 15 ft of that creature also gains a 1d4 Chorus Die if it doesn’t already have one. An ally that already holds a Chorus Die adds 2 to the number rolled when it uses it.',
          prestissimo: '**Prestissimo.** Your Chorus Die can also raise a caster’s spell save DC for a moment, before the result of a save against it is announced. The DC goes up by half the number rolled, rounded up.'
        };
        const ch = c.choice('tempo');
        return (ch ? [all[ch]] : ['Select a Tempo. It changes how your Chorus Dice work:', all.adagio, all.allegro, all.prestissimo]).concat([
          `**Tuning** (every Tempo gains it). Casting time: 1 action. Range: **${20 * c.I} ft** (20 ft per Intensity). Components: V, S. Duration: **${2 * c.I} minutes** (2 minutes per Intensity).`,
          'Change the emotion of one creature in range to Happy, Sad, Angry or Empty. If you spend a Chorus Die, you can make the emotion something more specific, as long as you can explain the effect you want to your DM. It may have unintended effects.'
        ]);
      }
    },
    3: {
      title: c => `${({ adagio: 'Adagio', allegro: 'Allegro', prestissimo: 'Prestissimo' })[c.choice('tempo')] || 'Tempo upgrade'}, Harmonic Healing & Dissonance`,
      items: c => {
        const all = {
          adagio: `**Adagio.** When your Chorus Die is used on a saving throw, add your Intensity × 2 (**+${c.I * 2}**) to the result.`,
          allegro: '**Allegro.** When any Chorus Die is rolled, the number can be used twice within its 10 minutes. The creature still counts as holding a Chorus Die until both uses are spent.',
          prestissimo: `**Prestissimo.** When your Chorus Die is used on an attack roll or to change a spell save DC, add the number rolled plus your Intensity (**+${c.I}**) to the damage dealt, if any damage was dealt.`
        };
        const ch = c.choice('tempo');
        return (ch ? [all[ch]] : ['Your Tempo improves:', all.adagio, all.allegro, all.prestissimo]).concat([
          `**Harmonic Healing** (every Tempo). Casting time: 1 bonus action. Range: **${20 * c.I} ft** (20 ft per Intensity). Components: V, S and a number of Chorus Dice. Duration: concentration, up to 10 minutes.`,
          `Spend up to your Intensity (**${c.I}**) in Chorus Dice and choose one creature in range. For 10 minutes, while your concentration lasts, it rolls that many of your Chorus Dice at the start of each of its turns and heals that much.`,
          '**Dissonance** (every Tempo). Casting time: 1 action. Range: touch. Components: 1 Chorus Die. Duration: instant.',
          'Cancel the concentration of one creature you touch, nonmagically. Against concentration on a spell, every other spell level above 2nd costs one more Chorus Die: a 4th-level spell takes 2, a 6th-level spell takes 3, and so on.'
        ]);
      }
    }
  },

  Destruction: {
    1: { title: 'Blood for Ruin', items: c => [
      `**Blood for Ruin.** When you deal damage to a creature with an attack, you can take damage equal to double your Intensity (**${c.I * 2}**). The creature takes extra fire damage equal to double what you took (**${c.I * 4}**). You can’t reduce or prevent the damage you take.`,
      `Each time you lose hit points to Blood for Ruin, or take damage from a hostile creature, gain 1 stack of **Ruin**. You can hold up to your Intensity + 2 (**${c.I + 2}**). All Ruin fades when combat ends.`
    ] },
    2: {
      title: c => ({ annihilation: 'Ideal of Annihilation', defiance: 'Ideal of Defiance', undying: 'Ideal of the Undying', breaker: 'Ideal of the Path Breaker' })[c.choice('ideal')] || 'Ideal of Destruction',
      choice: { key: 'ideal', label: 'Ideal', options: [
        { v: 'annihilation', name: 'Ideal of Annihilation' }, { v: 'defiance', name: 'Ideal of Defiance' },
        { v: 'undying', name: 'Ideal of the Undying' }, { v: 'breaker', name: 'Ideal of the Path Breaker' }
      ] },
      items: c => {
        const all = {
          annihilation: '**Ideal of Annihilation.** Creatures that take damage from your Blood for Ruin can’t regain hit points until the start of your next turn.',
          defiance: `**Ideal of Defiance.** While you are at or below half your hit point maximum, add your Intensity (**+${c.I}**) to the damage of your weapon attacks, and you have advantage on Constitution saving throws.`,
          undying: '**Ideal of the Undying.** Once per long rest, when you drop to 0 hit points but aren’t killed outright, you drop to 1 hit point instead and your Ruin is set to its maximum.',
          breaker: `**Ideal of the Path Breaker.** Choose a Path you want to bring to an end. Alongside your Destruction powers, you gain that Path’s powers too. Using Path spells and abilities other than Destruction deals damage to you equal to your character level × your Intensity (**${c.L * c.I}**). You can’t reduce this damage in any way. Gain 1 Ruin each time you take it.`
        };
        const ch = c.choice('ideal');
        return ['Select one Ideal of Destruction. It can’t be changed except through significant story events.']
          .concat(ch ? [all[ch]] : [all.annihilation, all.defiance, all.undying, all.breaker]);
      }
    },
    3: { title: 'Antimatter Surge & Spite', items: () => [
      '**Antimatter Surge.** Intensity 3 Path Resonance (Destruction). Casting time: 1 action. Range: self (15 ft cone). Components: all of your Ruin (at least 1). Duration: instant.',
      'Release everything you have taken. Each creature in the cone makes a CON saving throw against your Path spell save DC, taking 1d10 force damage per stack of Ruin spent on a failure, or half as much on a success.',
      '**Spite.** Intensity 3 Path Resonance (Destruction). Casting time: 1 reaction, which you take when a creature within your reach hits you with a melee attack. Range: self. Components: 1 Ruin. Duration: instant.',
      'Make one melee weapon attack against the creature that hit you. You can use Blood for Ruin on this attack even if you have already used it this turn.'
    ] },
    4: { title: 'Embers Never Die & Scorched Earth', items: c => [
      `**Embers Never Die.** Once per turn, when you reduce a creature to 0 hit points, you regain hit points equal to your character level + your Intensity (**${c.L + c.I}**).`,
      '**Scorched Earth.** Intensity 4 Path Resonance (Destruction). Casting time: 1 bonus action. Range: self (10 ft radius). Components: 2 Ruin. Duration: concentration, up to 1 minute.',
      `The ground around you burns. Each enemy that starts its turn within 10 ft of you takes **1d8 + ${c.I}** fire damage (1d8 + your Intensity), and the area is difficult terrain for your enemies. While the spell lasts, you gain 1 Ruin at the start of each of your turns.`
    ] },
    5: { title: 'Annihilation & Unbroken', items: () => [
      '**Annihilation.** Intensity 5 Path Resonance (Destruction). Casting time: 1 action. Range: 60 ft. Components: all of your Ruin (at least 3) and half your current hit points; this loss can’t be reduced or prevented. Duration: instant. Once per long rest.',
      'Make a Path spell attack against one creature in range. On a hit, it takes 4d12 force damage plus 1d12 force damage per stack of Ruin spent. A creature reduced to 0 hit points by this spell is reduced to ash.',
      '**Unbroken.** You can’t be frightened, and while you have at least 1 Ruin you have advantage on death saving throws.'
    ] }
  },

  Nihility: {
    1: {
      title: c => ({ self: 'Negation of the Self', other: 'Negation of the Other' })[c.choice('tendency')] || 'Nihilistic tendency',
      choice: { key: 'tendency', label: 'Nihilistic tendency', options: [
        { v: 'self', name: 'Negation of the Self' }, { v: 'other', name: 'Negation of the Other' }
      ] },
      items: c => {
        const other = [
          '**Negation of the Other** gains these Path spells:',
          '**Event Horizon.** Casting time: 1 bonus action. Duration: concentration, up to 1 minute. School: PATH (Nihility). Components: V, S.',
          `When a creature tries to move into or out of a square within 5 ft of you, it makes a **DC ${14 + c.I}** saving throw (14 + your Intensity) with the lowest of its INT, WIS and CHA. On a failure, it can’t move out of the area and takes **${c.L + c.I}** psychic damage (your character level + Intensity). It rerolls the check at the start of each turn.`,
          '**Peak of the Void.** Casting time: 1 action. Duration: 10 minutes, or until the target saves. Target: one creature that can see you, with no range limit. School: PATH (Nihility). Components: V, S.',
          `The target’s speed is halved. At the end of each of its turns, it makes a **DC ${12 + c.I}** WIS save (12 + your Intensity). When it succeeds, it can’t move during its next turn.`
        ];
        const self = [
          '**Negation of the Self** gains these Path passives:',
          `**Shattering Glance.** At the start of your turn, choose a creature you can see. Its AC is reduced by half your Intensity, rounded down (**${Math.floor(c.I / 2)}**). The effect stays on that creature until you move it to another. **This enrages Legendary foes. Expect their ire.**`,
          `**Silencer.** When you deal damage to an enemy with an attack, deal an extra **${SILENCER[Math.min(6, c.I)]}** Naught damage for each negative magical effect on the creature you’re targeting. This extra damage applies to only one target. By Intensity: 4, 12, 18, 24, 36, 42.`,
          'Naught damage is a unique damage type. No creature can be naturally resistant, immune or vulnerable to it.'
        ];
        const ch = c.choice('tendency');
        return ['Select one Nihilistic tendency. It can’t be changed except through major character story events.']
          .concat(ch === 'other' ? other : ch === 'self' ? self : self.concat(other));
      }
    },
    2: {
      title: c => ({ self: 'Haunting Strikes & Word of Despair', other: 'Negative Touch & Echoing Regret' })[c.choice('tendency')] || 'Tendency powers',
      items: c => {
        const other = [
          `**Negative Touch** (Negation of the Other). When you prompt a saving throw, your target takes extra Naught damage equal to half the damage the spell, effect or attack deals. If the saving throw doesn’t lead to damage, you deal Naught damage equal to your Intensity squared (**${c.I * c.I}**).`,
          '**Echoing Regret.** Casting time: 1 reaction. Duration: instant. School: PATH (Nihility). Target: one creature you can see within 60 ft. Components: V, S.',
          `When a creature you can see takes damage after failing a saving throw, you can use your reaction to make it take a **DC ${10 + c.I}** WIS save (10 + your Intensity). It takes psychic damage equal to the damage that triggered the reaction, halved on a failed save. A creature that fails also has its reaction stolen: if it had one, it replaces your own.`
        ];
        const self = [
          '**Haunting Strikes** (Negation of the Self). You have automatic advantage, which can’t be cancelled, on attacks against creatures with at least two negative magical effects on them, whatever their source.',
          '**Word of Despair.** Casting time: 1 action. Target: one creature you can see within 60 ft. Components: V, S. Duration: instant. School: PATH (Nihility).',
          `The target makes a **DC ${12 + c.I}** WIS save (12 + your Intensity). All of its beneficial effects (concentration and magically positive effects) are replaced with negative effects, by how many it had:`,
          '**1 effect:** Exhaustion 1.',
          '**2 effects:** Exhaustion 2, no reactions.',
          '**3 effects:** Exhaustion 3, no reactions, no bonus actions.',
          '**4 effects:** Exhaustion 4, no reactions, no bonus actions, silenced.',
          '**5 or more effects:** one more level of exhaustion for each effect from the 5th up.'
        ];
        const ch = c.choice('tendency');
        return ch === 'other' ? other : ch === 'self' ? self : ['What you gain depends on your tendency:'].concat(self.slice(0, 3), other);
      }
    },
    3: {
      title: c => c.choice('tendency') === 'self' ? 'Infinite Singularity & Numbing Void' : 'Infinite Singularity, Numbing Void & Double Negative',
      items: c => {
        const both = [
          `**Infinite Singularity** (both tendencies). When you deal Naught damage or apply a negative effect, heal hit points equal to your Intensity (**${c.I}**).`,
          '**Numbing Void** (both tendencies). You are resistant to Naught damage.'
        ];
        const dbl = '**Double Negative** (Negation of the Other). When you roll an attack or a spell attack, or prompt a saving throw, you can choose to guarantee its success. If you do, you take Naught damage equal to the difference between the roll and the DC, squared, and your hit point maximum drops by the same amount. For example, a roll of 10 against DC 15 is a difference of 5, so you take 25 Naught damage.';
        return c.choice('tendency') === 'self' ? both : both.concat([dbl]);
      }
    }
  },

  Trailblaze: {
    1: {
      title: 'Wayfinder & Onward!',
      choice: { key: 'wayStat', label: 'Wayfinder stat', options: [
        { v: 'STR', name: 'Strength' }, { v: 'DEX', name: 'Dexterity' }, { v: 'CON', name: 'Constitution' },
        { v: 'INT', name: 'Intelligence' }, { v: 'WIS', name: 'Wisdom' }, { v: 'CHA', name: 'Charisma' }
      ] },
      items: c => {
        const st = c.choice('wayStat');
        return [
          `**Wayfinder.** You can store Wayfinder points equal to your Intensity (**${c.I}**). Choose one of your primary stats (STR, DEX, CON, INT, WIS or CHA): you can also add its modifier to your maximum.${st ? ` Your stat: **${st}**.` : ''}`,
          `**Onward!** ${c.I} time${c.I === 1 ? '' : 's'} per long rest (your Intensity), spend a Wayfinder point to succeed on a saving throw you failed. If succeeding on the save would halve the damage, you take no damage instead.`,
          g('The book doesn’t say when spent Wayfinder points come back. The sheet refills them on a long rest, so check with your DM.')
        ];
      }
    },
    2: {
      title: c => ({ resolve: 'Mark of Resolve & Path spells', guidance: 'Mark of the Guide & Path spells' })[c.choice('will')] || 'Willpower & Path spells',
      choice: { key: 'will', label: 'Source of willpower', options: [
        { v: 'resolve', name: 'Resolve' }, { v: 'guidance', name: 'Guidance' }
      ] },
      items: c => {
        const all = {
          resolve: `**Mark of Resolve** (Resolve). Spend a Wayfinder point to give one ally a Mark of Resolve. Once per turn, they can add **+${2 + c.I}** (2 + your Intensity) to an attack roll or ability check. If they still fail, the Mark stays on them. When they succeed on a roll they used it on, your Wayfinder point comes back to you, and that ally can’t receive Mark of Resolve again until they finish a short rest.`,
          guidance: `**Mark of the Guide** (Guidance). Spend a Wayfinder point to create a Guidance beacon on yourself: a zone with a **${10 + 10 * c.I} ft** radius (10 + 10 × your Intensity) around you. Allies inside it, you included, gain these benefits, each once per turn and each as a reaction: add **+${2 + c.I}** (2 + your Intensity) to a saving throw, or subtract **${2 + c.I}** from a non-critical attack roll against them.`
        };
        const ch = c.choice('will');
        return (ch ? [all[ch]] : ['Select one source of willpower:', all.resolve, all.guidance]).concat([
          'Every source of willpower gains these Path spells:',
          '**Charge!** Range: touch. Components: 1 Wayfinder point. Duration: 10 minutes.',
          'One ally you touch gets an extra 10 ft of movement on one movement each turn.',
          '**Duet.** Components: 1 Wayfinder point. Duration: 10 minutes.',
          'You and one ally gain Duet. When either of you hits a creature with an attack or spell, the other has advantage on attacks and spell attacks against that creature. Only two creatures can share one casting of Duet.',
          `If either of you already has advantage against a creature for any reason, your Duet partner deals an extra 1d6 damage per Intensity they have, of their element’s damage type. Yours is **${c.I}d6**.`,
          '**Fate Link.** Components: 1 Wayfinder point. Duration: 5 minutes.',
          'You and one other willing ally are linked: half the damage either of you takes is passed to the other, and on saving throws you can use your partner’s stats instead of your own. You can’t Fate Link the same ally again until they finish a long rest.'
        ]);
      }
    },
    3: {
      title: c => `${({ resolve: 'Watchful Eye', guidance: 'Indomitable Presence' })[c.choice('will')] || 'Willpower upgrade'}, Resonate & Talk no Jutsu`,
      items: c => {
        const all = {
          resolve: '**Watchful Eye** (Resolve). When your Mark of Resolve ends, you can use your reaction to put it on another ally.',
          guidance: '**Indomitable Presence** (Guidance). Once per your turn, when an ally inside your Guidance beacon takes damage, you can apply your own resistances and immunities to that damage, including ones from magic items, potions and other standard sources.'
        };
        const ch = c.choice('will'), st = c.choice('wayStat');
        return (ch ? [all[ch]] : ['Your willpower improves:', all.resolve, all.guidance]).concat([
          '**Resonate** (every willpower). Components: 2 Wayfinder points. Once per long rest.',
          'Restore one limited resource of an ally who has your Mark of Resolve or is inside your Guidance beacon. Choose one: a species feature, a class feature, a Path spell, a Path ability, or 1 spell slot of the highest level they have. At the same time, every ally, wherever they are, regains hit points equal to the maximum of their hit die times their Intensity.',
          '**Talk no Jutsu** (every willpower). Components: 1 Wayfinder point. Target: one creature that isn’t legendary.',
          `It makes a **DC ${14 + c.I}** saving throw (14 + your Intensity) with the stat you chose for your Wayfinder points${st ? ` (**${st}**)` : ''}. On a failure, it’s charmed by you for one round: it listens to you and follows your orders as if it had always been your ally, though it keeps its instinct for self-preservation. When the spell ends, it remembers nothing of what happened.`
        ]);
      }
    }
  },

  Voracity: {
    1: { title: 'Maw & Hunger', items: c => [
      `**Maw.** Your jaw opens far wider than it should. Your Maw is a natural melee weapon you’re proficient with. It deals **1d${MAW_DIE(c.I)}** piercing damage, counts as magical, and uses your choice of STR, DEX or your Path ability modifier for its attack and damage rolls. Its die is a d8, a d10 at Intensity 3 and a d12 at Intensity 5.`,
      'You can eat almost anything without harm, and you have advantage on saving throws against being poisoned.',
      '**Hunger.** Your Hunger is 0 when you roll initiative. It rises by 1 at the start of each of your turns, up to 5, and drops back to 0 when combat ends. Once per turn, when you hit with your Maw, add your Hunger to the damage.',
      `**Feed.** Once per turn, when you hit a creature with your Maw while your Hunger is 1 or more, you can Feed on it after the damage is dealt. You gain temporary hit points equal to your Hunger plus your Intensity (**Hunger + ${c.I}**), and your Hunger drops to 0.`,
      '**Starving.** While your Hunger is 5, you are Starving. If you’re Starving at the start of your turn, after your Hunger rises, make a DC 13 WIS saving throw. On a failure, you must use your action to make a Maw attack against the nearest creature you can see, friend or foe, moving toward it first if you need to.'
    ] },
    2: {
      title: c => ({ flesh: 'Taste & Appetite for Flesh', magic: 'Taste & Appetite for Magic', fear: 'Taste & Appetite for Fear' })[c.choice('appetite')] || 'Taste & Appetite',
      choice: { key: 'appetite', label: 'Appetite', options: [
        { v: 'flesh', name: 'Appetite for Flesh' }, { v: 'magic', name: 'Appetite for Magic' }, { v: 'fear', name: 'Appetite for Fear' }
      ] },
      items: c => {
        const all = {
          flesh: `**Appetite for Flesh.** When you Feed, you also regain hit points equal to your Intensity plus your Path ability modifier (**${c.I} +** your modifier).`,
          magic: `**Appetite for Magic.** When you succeed on a saving throw against a spell, your Hunger rises by 1. Creatures have disadvantage on CON saving throws to keep concentration against damage from your Maw. When you Feed on a creature concentrating on a spell of level ${c.I} or lower (your Intensity), that spell ends.`,
          fear: '**Appetite for Fear.** When you Feed, each creature of your choice within 10 ft of you that can see you makes a WIS saving throw against your Path spell save DC. On a failure, it’s frightened of you until the end of its next turn. On a success, it’s immune to this effect for 24 hours.'
        };
        const ch = c.choice('appetite');
        return [
          '**Taste.** When you Feed on a creature, or spend 1 minute eating part of a creature that died within the last hour, you can Taste it. Choose one of these that it has. You keep it for 1 hour, or until you Taste something else:',
          '**Resistance** to one damage type it resists or is immune to.',
          '**A speed** it has (climb, swim, burrow or fly), up to your walking speed. With a Tasted fly speed, you fall at the end of each of your turns if you’re still in the air.',
          '**A sense:** darkvision, blindsight or tremorsense, out to 30 ft or its own range, whichever is shorter.',
          '**A damage type** its attacks deal. Your Maw deals that type instead of piercing.',
          'Your DM has the final say on what a creature has to offer.',
          'Select one Appetite. It can’t be changed except through significant story events.'
        ].concat(ch ? [all[ch]] : [all.flesh, all.magic, all.fear]);
      }
    },
    3: { title: 'Bite the Bullet & Consume Magic', items: c => [
      `**Bite the Bullet.** Intensity 3 Path Resonance (Voracity). Casting time: 1 reaction, which you take when you’re hit by a ranged attack. Range: self. Components: 1 Charge (**${c.I}** per long rest, your Intensity). Duration: instant.`,
      `You catch it in your teeth. The damage you take from the attack is reduced by **1d10 + ${c.I}** + your Path ability modifier (1d10 + your Intensity + your Path ability modifier). If that brings the damage to 0, you swallow the shot and can Feed on the attacker as if you had hit it with your Maw, even if your Hunger is 0.`,
      `**Consume Magic.** Intensity 3 Path Resonance (Voracity). Casting time: 1 action. Range: touch. Components: 1 Charge (**${c.I}** per long rest, your Intensity). Duration: instant.`,
      `Make a Maw attack against a creature, or touch an object or a willing creature. On a hit or touch, choose one spell on the target of level ${c.I} or lower (your Intensity). The spell ends, and you gain temporary hit points equal to three times its level.`
    ] },
    4: { title: 'Refined Palate & Devour Whole', items: () => [
      '**Refined Palate.** You can keep two Tastes at once. When you gain a third, choose which one you lose. A Tasted fly speed no longer makes you fall.',
      '**Devour Whole.** Intensity 4 Path Resonance (Voracity). Casting time: 1 action. Range: 5 ft. Components: 1 Charge (once per long rest). Duration: until the creature escapes.',
      'One creature your size or smaller within range makes a STR saving throw against your Path spell save DC. On a failure, you swallow it, and you can Taste it. While swallowed, it’s blinded and restrained, has total cover against everything outside you, and takes 3d6 acid damage at the start of each of your turns. You can hold only one creature this way, and your Hunger doesn’t rise while it’s inside you.',
      'If it deals 20 or more damage to you in one turn, you must succeed on a DC 15 CON saving throw or spit it out, prone, into a space within 5 ft of you. It also escapes if you’re incapacitated.'
    ] },
    5: { title: 'Event Horizon', items: () => [
      '**Event Horizon.** Intensity 5 Path Resonance (Voracity). Casting time: 1 action. Range: self (30 ft radius). Components: 1 Charge (once per long rest). Duration: concentration, up to 1 minute.',
      'You become a hole in the world that everything falls toward. When you cast this spell, your Hunger becomes 5. At the start of each of your turns, each enemy within range makes a STR saving throw against your Path spell save DC. On a failure, it takes 3d6 necrotic damage and is pulled up to 15 ft straight toward you. On a success, it takes half as much damage and isn’t pulled.',
      'While the spell lasts, Feeding doesn’t lower your Hunger, and you don’t make saving throws for Starving. THEIR hunger is never satisfied: when the spell ends, you’re still Starving until you Feed.'
    ] }
  }
};

const lv5 = txt => L => L >= 5 ? txt : `Unlocks at 5th level. ${txt}`;
const SPECIES_HSR = {
  'Foxian': { hsr: true, size: 'Medium', sizes: 'Small or Medium (your choice)', speed: 30, dv: 60, asi: {}, langs: 'Not listed in the book', type: 'Humanoid', life: '300 to 400 years',
    lore: 'Foxians are fox-eared, fox-tailed people spread across the stars and tightly allied with the Xianzhou Alliance. Their history is scarred by the Borisin, who once hunted and enslaved them. That memory made them a people of pilots, traders, and sharpshooters who refuse to be cornered.',
    look: 'Tall fox ears, one or more full tails, and sharp eyes. Fur runs from snow white to deep russet to ink black. Ears flatten or perk with every mood.',
    quirks: ['Your tail gives away your lies, so you keep it tucked behind you.', 'You haggle out of habit, even over gifts.', 'You carry a worn talisman from an ancestor who escaped the Borisin.', 'You can name any starskiff by the sound of its engine.', 'You groom your tail when you’re anxious. Very thoroughly.', 'Xianzhou natives call you “young” at forty. You laugh, then it stings.'],
    traits: [
      ['Fox Senses', 'You have darkvision out to 60 feet and advantage on Perception checks that rely on hearing or smell.'],
      ['Starskiff Born', 'You gain proficiency with one vehicle type (starskiffs and airships count) and one of Insight, Persuasion, or Deception.'],
      ['Slip the Leash', 'You have advantage on checks and saves to avoid or escape being grappled or restrained. When you escape one, you can move 5 feet without provoking opportunity attacks.'],
      ['Helm Master’s Eye', lv5('Bonus action, once per long rest. For 1 minute, your ranged attacks ignore half and three-quarters cover, long range doesn’t impose disadvantage on you, and once per turn a ranged hit deals an extra 1d6 piercing damage as foxfire.')]] },
  'Vidyadhara': { hsr: true, size: 'Medium', sizes: 'Small or Medium (your choice)', speed: 30, dv: 0, asi: {}, langs: 'Not listed in the book', type: 'Humanoid', life: 'Centuries per life, then rebirth',
    lore: 'The Vidyadhara descend from dragons and carry that blood in horns, tails, and a deep bond with water. They don’t truly end: when a Vidyadhara dies, they return to an egg and hatch again, usually with their past life erased. Their elders guard that cycle closely, and one who remembers too much is met with awe or suspicion.',
    look: 'Antler-like horns, a long scaled tail (often hidden), pointed ears, and eyes like still water. Some have scales along the cheeks or wrists. Hair tends toward teal, white, or deep blue.',
    quirks: ['You dream of places you’ve never been. You suspect you have been.', 'Elders who knew your past self make you politely uncomfortable.', 'You wear a shard of your hatching shell on a cord.', 'Stagnant water bothers you. You will clean a fountain uninvited.', 'Someone once called you by your past life’s name, and you answered.', 'Xianzhou natives call you “young” at forty. You laugh, then it stings.'],
    traits: [
      ['Swim Speed', 'You have a swim speed of 30 feet.'],
      ['Child of the Tide', 'You can breathe air and water.'],
      ['Cloudhymn Arts', L => `You know the Shape Water cantrip. ${L >= 3 ? 'You' : 'At 3rd level, you'} can cast Healing Word once per long rest without a slot, and with spell slots you have.`],
      ['Echo of Past Lives', 'Once per long rest, when you fail an ability check, you can reroll it as a past life’s skill surfaces. You must use the new roll.'],
      ['Cycle of Rebirth', 'You have advantage on death saving throws. If you die, your body dissolves into water and leaves behind a pearl-like egg. The egg counts as your body for spells that return the dead, even if the rest of you was destroyed. If no one revives you within a year, it hatches a new Vidyadhara with none of your memories.'],
      ['Dragon’s Awakening', lv5('Bonus action, once per long rest. For 1 minute, water coils around you in a dragon’s shape. You gain a fly speed equal to your walking speed, and once per turn when you hit a creature you can push it up to 10 feet.')]] },
  'Xianzhou Native': { hsr: true, size: 'Medium', sizes: 'Small or Medium (your choice)', speed: 30, dv: 0, asi: {}, langs: 'Not listed in the book', type: 'Humanoid', life: 'Several centuries',
    lore: 'Xianzhou natives are a long-life people whose ancestors received the gift of Abundance, letting them live for centuries. The price is mara: in old age, memories can rot and flesh can overgrow until the afflicted become mara-struck. Their whole culture runs on discipline and vigilance, because the end may come as madness, not peace.',
    look: 'Human, often in flowing Xianzhou dress. Elders look decades younger than they are. Late in life, a few show faint jade tints in the eyes or vine-like veins.',
    quirks: ['You measure time in decades and forget others don’t.', 'You keep a list of every friend you’ve outlived.', 'Every morning you check the mirror for signs of mara.', 'You’ve mastered one deeply obscure art, like tea grading or kite calligraphy.', 'You distrust anyone who promises to live forever.', 'You’ve nursed a grudge for two hundred years, and you’re proud of it.'],
    traits: [
      ['Centuries of Practice', 'You gain proficiency in one skill of your choice and one Origin feat of your choice.'],
      ['Unfading Body', 'You don’t suffer the frailty of old age, and you have advantage on saves against disease and against being poisoned.'],
      ['Mara’s Bargain', 'Once per long rest, when you fail a saving throw, you can draw on Abundance to succeed instead and gain one Mara mark. A long rest removes one mark. At three marks you become mara-struck until your next long rest, which clears all marks. The GM picks one symptom: overgrown flesh (speed reduced by 10 feet), memory rot (lose one skill proficiency), or fury (each turn you must attack the nearest creature unless you succeed on a DC 13 Wisdom save).'],
      ['Swordmaster’s Calm', lv5('Bonus action, once per long rest. For 1 minute, you can’t be charmed or frightened, and when a creature within 5 feet of you misses you with an attack, you can use your reaction to make one weapon attack against it.')]] },
  'Borisin': { hsr: true, size: 'Medium', sizes: 'Medium', speed: 30, dv: 60, asi: {}, langs: 'Not listed in the book', type: 'Humanoid', life: 'Long-lived and very hard to kill',
    lore: 'The Borisin are wolf-headed Denizens of Abundance, the Xianzhou’s ancient enemies and the Foxians’ old slavers. Their blood carries Moon Rage, a curse-gift that swells them into towering beasts. A playable Borisin is an exile, a deserter, or someone raised outside the warbands, fighting both what their blood wants and what everyone assumes about them.',
    look: 'Wolf heads with heavy jaws, thick fur, and broad, scarred frames. Their eyes catch light like a predator’s.',
    quirks: ['You keep your muzzle covered in cities to avoid a panic.', 'You’ve sworn never to own another person, and you’ll fight anyone who does.', 'Full moons make you pace all night.', 'You owe your life to a Foxian who showed you mercy.', 'You eat fast and guard your plate, and you’re embarrassed by it.', 'You still hum warband songs when you think no one’s listening.'],
    traits: [
      ['Wolf Senses', 'You have darkvision out to 60 feet and advantage on Survival checks to track by scent.'],
      ['Fangs', 'Your bite is a natural weapon that deals 1d6 + your Strength modifier piercing damage.'],
      ['Feared Name', 'You gain proficiency in Intimidation.'],
      ['Abundant Flesh', 'Once per long rest, when you drop to 0 Hit Points but aren’t killed outright, you drop to 1 instead as your wounds knit shut.'],
      ['Moon Rage', lv5('Bonus action, once per long rest. For 1 minute you become Large (if there’s room), your speed increases by 10 feet, your bite deals 1d10, and you have advantage on Strength checks and saves. You can’t cast spells or concentrate. At the start of each of your turns, if no enemy is within 30 feet, succeed on a DC 10 Wisdom save or attack the nearest creature, friend or foe.')]] },
  'Halovian': { hsr: true, size: 'Medium', sizes: 'Small or Medium (your choice)', speed: 30, dv: 0, asi: {}, langs: 'Not listed in the book', type: 'Humanoid', life: 'About a human span',
    lore: 'Halovians are a haloed, winged people best known from Penacony, where their voices carry through the Dreamscape. A ring of light floats above each Halovian’s head, and small wings grow at their temples. They prize harmony in song, community, and purpose, and many hear other people’s emotions as tones.',
    look: 'A softly glowing halo, feathered wings at the temples that lift or droop with mood, and bright, clear eyes. Their speaking voices carry a faint resonance.',
    quirks: ['You hum constantly and only notice when someone hums along.', 'Your temple wings betray your mood, so you’ve tried pinning them flat.', 'Discord physically bothers you: arguments, sour notes, crooked frames.', 'You collect recordings of everyday sounds like rain, markets, and laughter.', 'You believe everyone has a “true note,” and you’re listening for your friends’.', 'Your halo dimmed once in grief. You fear it happening again.'],
    traits: [
      ['Halo', 'Your halo sheds dim light in a 10-foot radius. As a bonus action you can brighten it to bright light in 10 feet, or dim it out until you brighten it again. You know the Guidance cantrip.'],
      ['Perfect Pitch', 'You gain proficiency in Performance, and your singing is clearly heard within 30 feet over any ordinary noise.'],
      ['Emotional Tone', 'You have advantage on Insight checks to read a creature’s emotions.'],
      ['Harmonic Note', 'Reaction, a number of times per long rest equal to your proficiency bonus. When an ally within 30 feet who can hear you rolls an attack or a save, before the result is announced, you sing a note and they add 1d4 to the roll.'],
      ['Ascending Hymn', lv5('Bonus action, once per long rest. For 1 minute your halo blazes and your wings spread as you sing. At the start of each of your turns, you and each ally within 15 feet who can hear you gain temporary Hit Points equal to your proficiency bonus, and those allies have advantage on saves against being charmed or frightened.')]] },
  'Intellitron': { hsr: true, size: 'Medium', sizes: 'Medium', speed: 30, dv: 0, asi: {}, langs: 'Not listed in the book', type: 'Humanoid (mechanical)', life: 'Indefinite with maintenance',
    lore: 'Intellitrons are mechanical lifeforms whose civilization on Planet Screwllum runs on logic and impeccable etiquette. Their history includes hard conflict with organic peoples and the long, careful work of understanding them. An Intellitron adventurer is usually an emissary, a scholar, or a wanderer studying the delightful inefficiency of flesh.',
    look: 'Sleek metal frames with a smooth visor or display for a face. Many wear formal coats or capes as a courtesy to organics. A faint whir rises when they think hard.',
    quirks: ['You apologize to doors you open too forcefully.', 'You state odds out loud, to three decimal places.', 'Organic sleep fascinates you. You watch it with polite interest.', 'You keep a list of idioms and are still decoding “break a leg.”', 'Your etiquette stays perfect, even mid-battle.', 'You’re quietly testing whether your emotions are simulated or felt.'],
    traits: [
      ['Mechanical Body', 'You don’t need to eat, drink, or breathe. You’re immune to disease, have resistance to poison damage, and have advantage on saves against being poisoned.'],
      ['Standby Mode', 'Instead of sleeping, you spend 4 hours in standby, fully aware of your surroundings, to gain the benefits of a long rest.'],
      ['Integrated Archive', 'You gain proficiency in one of Arcana, History, Investigation, or Nature, and with one tool of your choice.'],
      ['Predictive Calculation', 'Reaction, a number of times per long rest equal to your proficiency bonus. When a creature you can see rolls an attack against you, before the result is announced, add your Intelligence modifier (minimum +1) to your AC against that attack.'],
      ['Overclock', lv5('Bonus action, once per long rest. For 1 minute you can Dash or Disengage as a bonus action, you have advantage on Intelligence checks and Dexterity saves, and once on each of your turns you can add your Intelligence modifier to one damage roll. When it ends, your speed is halved until the end of your next turn while you cool down.')]] },
  'Iron Cavalry Gene-Soldier': { hsr: true, size: 'Medium', sizes: 'Medium', speed: 30, dv: 0, asi: {}, langs: 'Not listed in the book', type: 'Humanoid', life: 'Unchecked, Entropy Loss Syndrome rarely lets them pass 25 years',
    lore: 'Glamoth engineered the Iron Cavalry to fight the Swarm: gene-tailored warriors bonded to heavy battle armor and built for war alone. Their bodies suffer Entropy Loss Syndrome and slowly come apart without constant medical care. Few survived the war, and most of those are searching for a reason to exist beyond it.',
    look: 'Human, but a little too symmetrical. Old implant ports scar the neck and spine, and the eyes glow faintly under strain. They rarely go far from their armor.',
    quirks: ['You still salute officers who aren’t yours.', 'You count your medicine doses obsessively.', 'You’ve never had a birthday and want to know what one is like.', 'You keep a list of small things to try before your body gives out.', 'You sleep sitting up, armor within reach.', 'Real fireflies make you stop and stare.'],
    traits: [
      ['Combat Programming', 'You have advantage on Initiative rolls, and you can don or doff armor in half the normal time.'],
      ['Thermal Vent', 'Reaction, a number of times per long rest equal to your proficiency bonus. When a creature within 5 feet hits you with a melee attack, you vent heat and it takes fire damage equal to 1d6 + your proficiency bonus.'],
      ['Entropy Loss Syndrome', 'When you spend Hit Point Dice during a short rest, you regain only half the rolled Hit Points unless you were treated during that rest (a use of a healer’s kit or a DC 10 Medicine check, which you can make on yourself).'],
      ['Complete Combustion', lv5('Bonus action, once per long rest. For 1 minute your body burns past its limits: you gain temporary Hit Points equal to your level, your speed increases by 10 feet, you ignore difficult terrain, and your weapon hits deal an extra 1d6 fire damage. When it ends, you gain 1 Exhaustion level.')]],
    subs: { 'Rekindled': { asi: {}, drop: ['Entropy Loss Syndrome'], life: 'About 80 years, a full human span',
      lore: 'A Rekindled soldier has been cured of Entropy Loss Syndrome, whether by rare treatment, a stranger’s kindness, or something close to a miracle. For the first time, their body holds together on its own, and the fire that once consumed them now only keeps them warm.',
      traits: [
        ['Will to Live', 'You have advantage on death saving throws. When you regain Hit Points while at 0, you also gain temporary Hit Points equal to your level.'],
        ['Kindling', 'Bonus action, a number of times per long rest equal to your proficiency bonus. You share a spark of your fire with an ally you can see within 30 feet. They gain temporary Hit Points equal to 1d6 + your proficiency bonus and have advantage on saves against being frightened until the start of your next turn.']] } } },
  'Aurumaton': { hsr: true, size: 'Medium', sizes: 'Medium', speed: 25, dv: 0, asi: {}, langs: 'Not listed in the book', type: 'Humanoid (mechanical)', life: 'Indefinite; the sigils fade first',
    lore: 'Aurumatons are golden automatons forged by Xianzhou artisans to guard gates, haul cargo, and fight beside the Cloud Knights. Most obey the sigils etched into their frames without question. A rare few awaken as those directives fade, and begin choosing for themselves. The Xianzhou are wary of machines that think, so an awakened Aurumaton is watched closely.',
    look: 'Gilded plating etched with Xianzhou sigils, jade-inlaid joints, and a lantern-like core glowing in the chest. Their footsteps are heavy and perfectly even.',
    quirks: ['You recite your original directive every dawn, though you no longer follow it.', 'You polish your plating when you’re stressed.', 'You hold every door open. You were a gatekeeper once.', 'You can’t decide whether to call the artisan who forged you “parent.”', 'You keep the faded sigil plate that once controlled you.', 'You love tea but can’t drink it. You just like holding the warm cup.'],
    traits: [
      ['Gilded Plating', 'While you aren’t wearing armor, your base AC is 13 + your Constitution modifier. A shield still applies.'],
      ['Golden Frame', 'You don’t need to eat, drink, or breathe, and magic can’t put you to sleep.'],
      ['Residual Directive', 'Choose the directive you were forged for, and gain its skill: Guard (Perception), Haul (Athletics), Herald (Persuasion), or Strike (Intimidation).'],
      ['Bulwark Stance', 'Reaction, a number of times per long rest equal to your proficiency bonus. When a creature you can see attacks an ally within 5 feet of you, you become the attack’s target instead, as long as you’re within its reach or range.'],
      ['Gate Unsealed', lv5('Bonus action, once per long rest. For 1 minute your core flares: you have resistance to bludgeoning, piercing, and slashing damage, your reach increases by 5 feet, and any enemy that starts its turn within your reach has its speed halved.')]] }
};

const CRIT_FX = {
  melee: {
    crit: [
      ['d', 'Guard Shattered', 'Your strike breaks through their defense. The target has disadvantage on its next attack roll.'],
      ['d', 'Staggering Force', 'The blow drives the target 10 feet away from you, and its speed is halved until the end of its next turn.'],
      ['d', 'Opening Exposed', 'The next attack roll against the target before the start of your next turn has advantage.'],
      ['d', 'Weakness Break', 'Like breaking a Toughness bar, the target reels. It can\u2019t take reactions until the start of its next turn.'],
      ['d', 'Deep Wound', 'The target takes 1d6 damage at the start of each of its turns until it or an ally uses an action to bind the wound.'],
      ['d', 'Momentum', 'You can immediately move up to 10 feet without provoking opportunity attacks.'],
      ['f', 'Free Haircut', 'Your swing also gives the target an unfortunate new haircut. It has disadvantage on its next Charisma check.'],
      ['f', 'The Perfect Bonk', 'The hit makes such a satisfying sound that every ally within 30 feet gains 1 temporary hit point from pure morale.'],
      ['f', 'Pom-Pom Approves', 'Somewhere aboard the Astral Express, Pom-Pom cheers. Gain Inspiration if you don\u2019t already have it.'],
      ['f', 'Trash Can Encounter', 'The target stumbles into the nearest container. If one is within 5 feet, it ends up wearing it and has disadvantage on its next attack roll.'],
      ['f', 'Signature Pose', 'You strike a pose so stylish the target must succeed on a DC 10 Wisdom save or stare in awe, losing its reaction until your next turn.'],
      ['f', 'Weapon Twirl', 'You twirl your weapon dramatically afterward. No extra effect, but the table is required to applaud.']
    ],
    fumble: [
      ['d', 'Overextended', 'You lunge too far. The next attack roll against you before your next turn has advantage.'],
      ['d', 'Lost Grip', 'Your weapon slips from your hand and lands 5 feet away in a direction the DM chooses.'],
      ['d', 'Twisted Ankle', 'Your speed is halved until the end of your next turn.'],
      ['d', 'Counter Opening', 'The target can use its reaction to make one melee attack against you.'],
      ['d', 'Notched Edge', 'Your weapon takes a \u22121 penalty to damage rolls until you repair it during a short rest.'],
      ['d', 'Off Balance', 'Make a DC 10 Dexterity save. On a failure, you fall prone.'],
      ['f', 'Pocket Explosion', 'Something in your pockets bursts open. 1d10 coins scatter across the floor.'],
      ['f', 'Innocent Pot', 'You strike a nearby pot, crate or curtain instead. It is destroyed. It did nothing to deserve this.'],
      ['f', 'Voice Crack', 'Your battle cry cracks mid-shout. You have disadvantage on your next Intimidation check this encounter.'],
      ['f', 'Stuck Fast', 'Your weapon sticks in the floor, a table or a wall. Use your object interaction or 5 feet of movement to pull it free.'],
      ['f', 'Cape Tangle', 'Your cloak, hair or scarf wraps around your face. You have disadvantage on your next attack roll.'],
      ['f', 'Home Run Spin', 'You swing like the Trailblazer going for a home run and spin in a full circle. You take a \u22122 penalty to AC until the start of your next turn.']
    ]
  },
  ranged: {
    crit: [
      ['d', 'Pinned', 'The shot pins the target to a nearby surface. Its speed is 0 until it uses an action to pull free.'],
      ['d', 'Called Shot', 'You hit a weak point. The target has disadvantage on its next attack roll or ability check, your choice.'],
      ['d', 'Through and Through', 'The shot passes through. Another creature directly behind the target, within 10 feet, takes half the damage.'],
      ['d', 'Disarming Shot', 'The target drops one item it is holding. The DM chooses if it holds more than one.'],
      ['d', 'Hunter\u2019s Focus', 'The Hunt guides your aim. Your next ranged attack against this target before the end of your next turn has advantage.'],
      ['d', 'Marked', 'The shot leaves a glowing trace. The target sheds dim light in a 5-foot radius and can\u2019t benefit from being invisible until the end of your next turn.'],
      ['f', 'Trick Shot', 'The shot ricochets off three surfaces before it hits. Nobody can explain it, and you refuse to.'],
      ['f', 'Hat Trick', 'You knock the target\u2019s helmet, hat or snack clean off. If it wore a helmet, its AC drops by 1 until it puts it back on.'],
      ['f', 'Cool Twang', 'The shot sounds so cool you have advantage on your next Intimidation or Performance check this encounter.'],
      ['f', 'Photo Finish', 'March 7th would have taken a picture. Describe it in slow motion and gain 1d4 temporary hit points from pure confidence.'],
      ['f', 'Bullseye!', 'You yell it, loudly. Each ally who can hear you gets +1 on their next attack roll.'],
      ['f', 'Recovered', 'Your ammunition bounces back into reach. You recover it automatically.']
    ],
    fumble: [
      ['d', 'Snapped String', 'Your bowstring snaps or your weapon jams. Use an action to fix it before you fire again. A thrown weapon is simply dropped.'],
      ['d', 'Stray Shot', 'The shot veers toward the creature nearest the target. Roll the attack again against it. On a hit, it takes half damage.'],
      ['d', 'Spilled Ammunition', 'Your quiver or pouch spills. 1d6 pieces of ammunition fall to the ground.'],
      ['d', 'Exposed', 'You lean out too far. You lose the benefit of cover until the start of your next turn.'],
      ['d', 'Pulled Muscle', 'You strain something. You have disadvantage on your next ranged attack roll.'],
      ['d', 'Startled', 'The miss rattles you. You can\u2019t take reactions until the start of your next turn.'],
      ['f', 'Unicorn Mode', 'The shot goes straight up and lands in your own hair or helmet. You look like a unicorn until someone points it out.'],
      ['f', 'Bird Strike', 'You hit a bird, a bat or a very unlucky moth. It\u2019s fine. It\u2019s angry.'],
      ['f', 'Twang to the Face', 'The string snaps back against your cheek. You take 1 damage, mostly to your pride.'],
      ['f', 'Pocket Lint', 'You reach for ammunition and throw a handful of lint. Describe it with confidence.'],
      ['f', 'Broken Window', 'The shot smashes the nearest window, lamp or vase. Someone will want to be paid for that.'],
      ['f', 'Lag Spike', 'Your scope glitches like Silver Wolf got into it. Take a \u22122 penalty on your next ranged attack roll.']
    ]
  },
  spell: {
    crit: [
      ['d', 'Overcharged', 'The spell surges. Roll one extra damage die of the spell\u2019s type.'],
      ['d', 'Weakness Broken', 'The target\u2019s guard shatters. It can\u2019t take reactions and its speed is halved until the start of its next turn.'],
      ['d', 'Arcane Echo', 'An echo of the spell lingers. As a bonus action this turn, you can deal 1d6 force damage to the target.'],
      ['d', 'Spell Lock', 'If the target is concentrating on a spell, it makes its concentration saving throw with disadvantage.'],
      ['d', 'Mana Rebound', 'Energy flows back into you. Gain temporary hit points equal to your spellcasting modifier.'],
      ['d', 'Path Resonance', 'Your Path answers the call. Add your Working Intensity to this attack\u2019s damage.'],
      ['f', 'Glitter Bomb', 'The spell bursts into harmless glitter as well. The target has disadvantage on Stealth checks until it takes a bath.'],
      ['f', 'Wrong Colour', 'The spell comes out a shocking colour. The target must succeed on a DC 10 Wisdom save or lose its reaction, confused.'],
      ['f', 'Dramatic Thunder', 'Thunder rumbles right on cue. You have advantage on your next Intimidation check against anyone who saw it.'],
      ['f', 'Named Attack', 'If you shouted the spell\u2019s name, add 2 damage. If you didn\u2019t, you may shout it now.'],
      ['f', 'An Aeon\u2019s Glance', 'An Aeon of your Path notices you for a heartbeat. Roll a d6. On a 6, gain Inspiration.'],
      ['f', 'Static Hair', 'The target\u2019s hair stands on end for the rest of the scene. It has disadvantage on its next Charisma check.']
    ],
    fumble: [
      ['d', 'Backlash', 'The magic recoils. You take 1d4 force damage plus the spell\u2019s level. A cantrip counts as level 1.'],
      ['d', 'Broken Focus', 'If you are concentrating on a spell, make a DC 10 Constitution save to keep it.'],
      ['d', 'Wild Surge', 'The spell veers toward a creature of the DM\u2019s choice within 10 feet of the target. Roll the attack again against it.'],
      ['d', 'Scattered Components', 'Your focus or pouch slips. You can\u2019t cast spells with material components until you use an action to recover it.'],
      ['d', 'Ringing Ears', 'Arcane feedback leaves you deafened until the end of your next turn.'],
      ['d', 'Beacon', 'Leftover magic outlines you in light. You can\u2019t hide, and you shed bright light in 10 feet until your next turn.'],
      ['f', 'Bubbles', 'Instead of the spell, a stream of bubbles. They smell faintly of strawberries.'],
      ['f', 'Wrong Spell', 'You accidentally cast Prestidigitation. Something nearby becomes slightly cleaner, warmer or pink.'],
      ['f', 'Singed Eyebrows', 'The spell singes your eyebrows. You take 1 fire damage and look surprised for the rest of the day.'],
      ['f', 'Squeaky Voice', 'Your voice goes high and squeaky until the end of your next turn. Verbal components still work, but nobody takes you seriously.'],
      ['f', 'Snack Summoned', 'A random snack appears in your hand. It\u2019s slightly stale. No other effect.'],
      ['f', 'Stellaron Hiccup', 'Until the end of your next turn, tiny stars pop out every time you speak. You have disadvantage on Stealth checks.']
    ]
  }
};

const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) { const t = a % b; a = b; b = t; } return a || 1; };
const F = (n, d) => { const k = gcd(n, d); return { n: n / k, d: d / k }; };
const addF = (x, y) => F(x.n * y.d + y.n * x.d, x.d * y.d);
const fmt = f => {
  if (f.d === 1) return String(f.n);
  const v = f.n / f.d, fl = Math.floor(v);
  for (let p = 2; p <= 6; p++) {
    const s = v.toFixed(p), x = parseFloat(s);
    if (x !== fl && x !== fl + 1) return s;
  }
  return v.toFixed(6);
};
const normPM = s => {
  let k = String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');
  if (PM_ALIASES[k]) k = PM_ALIASES[k];
  return PM_MAP[k] ? k : null;
};

export { PATH_LORE, SUIT_TIERS, SCRAP_TIERS, SUIT_PARTS, WRITTEN, OTHER, ALL_PATHS, PM_MAP, PM_ALIASES, LANGS, EXAMPLES, ROMAN, GENERIC, NOT_WRITTEN, g, CHORUS_DIE, MAW_DIE, SILENCER, POWERS, SPECIES_HSR, CRIT_FX, gcd, F, addF, fmt, normPM };
