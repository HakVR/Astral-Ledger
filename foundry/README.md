# Astral Ledger: Path Intensity for Foundry VTT

Brings the Honkai: Star Rail Path system from **Astral Ledger** into Foundry VTT, for the D&D 5e system.

## 1.6.1 · Fixes

- Resource counters from an actor or imported file are read as plain numbers, so they cannot put code in another player's window.
- Only a GM can approve rounding Intensity up. The approval is stored in the world. Existing approvals move over once. An imported file can no longer approve itself.
- Changing species puts the old species back if anything fails.
- Two owners changing HP at the same moment keep both changes.
- What you typed in Play stays when the actor updates.
- Crystallize needs an unspent spell slot and spends it. Amber over the maximum fades when that character's turn ends in combat.
- Preempt that brings a Chaser to 6 Focus resets it and uses Endurance Chaser.
- After Bite the Bullet, a button lets you Feed at Hunger 0.
- Devour Whole asks whether the target failed its save before it counts as swallowed.
- AHA uses the lowest Elation Intensity in the fight for its spell slot and skips its automatic turn while every Elation Pathstrider is down.

## 1.6.0 · Play

The new **Play** tab previews healing and damage before changing an owned actor. Choose a damage type and check the defense. Automatic mode checks the actor's matching damage traits first and uses the imported Ledger defense if none match. Override it for conditional effects. Temporary HP absorbs damage first. The tab records up to 20 changes on the actor and allows reversal of the latest change while the HP totals still match. Undo affects HP and temporary HP only. It cannot recall messages or reverse unrelated effects. Imported injuries and maximum HP reductions are shown as notes so existing adjustments are never applied twice.

Select an imported roll or type a formula such as `2d6+DEX+PB`. The dice use current actor modifiers. Reroll faces are comma-separated, once per die. Explosions stop after 20 extra dice per original die. Limits are 1,000 starting dice and 4,096 total rolls. Critical options double the dice, add maximum dice or double the total. The imported preference is marked in the list. Critical mode starts off for each fresh view. Rolls start local to the player. Clear **Local only** to post a result publicly in chat. Actor data including injuries, formulas and HP history resides in Foundry actor flags, so avoid storing private notes there.

Use a full Foundry actor export for classes, stats, equipment, spells and features. A Path import brings over module settings and quick rolls while leaving the actor's core sheet intact. These are snapshots. There is no automatic two-way synchronization.

- Works out each character's **Path Intensity** from their class items, using the method the GM picks for the world, and shows it in an Intensity ring with the six Path tiers lit as they unlock.
- Shows **all six Path power tiers**, with the numbers filled in for that character and the choices saved (Ideals, Archetypes, Schools, passives, masks and so on).
- Tracks **Path resources**: Amber, Focus, Lux Arrow, Reignbow, Endurance Chaser, Preempt, Sword of Damocles, Star Call, Castle, Nodes, Comedic Timing, Captive Audience, Disguise Self, Enigmatic Word, AHA, Chorus Dice, Ruin, Ideal of the Undying, Annihilation, Wayfinder points, Onward!, Resonate, Hunger, Bite the Bullet, Consume Magic, Devour Whole and Event Horizon.
- Rolls **Memoria Manipulation** for Remembrance characters: d20 + the chosen ability + Intensity × 2, with advantage or disadvantage.
- Gives a character one of the eight **Star Rail species** (Foxian, Vidyadhara, Xianzhou Native, Borisin, Halovian, Intellitron, Iron Cavalry Gene-Soldier or Rekindled, Aurumaton) as a real dnd5e species item, with a feature for each trait.
- Tracks the **Modular Space Suit System**: part qualities, prices, scrap costs, air, and a chat warning when a hit meets the suit's mishap threshold.
- Posts a funny or dramatic **critical hit or fumble effect** to chat when a melee, ranged or spell attack rolls a natural 20 or 1.
- Resets resources when a character takes a **short or long rest** from their sheet.
- Posts Path rolls and effects to **chat** and applies healing and temporary HP to the actor.
- **AHA** can join the combat tracker at 10 + Intensity and rolls its d4 automatically on THEIR turn.
- Shows the **Path energies** a character can read from the languages they know.

Rules text comes from the "HSR DND reference book2". Paths with written powers: Preservation, Remembrance, Hunt, Erudition, Elation, Enigmata (Intensity 1 and 2 so far), Harmony (Intensity 1 to 3), Destruction (Intensity 1 to 5), Nihility (Intensity 1 to 3), Trailblaze (Intensity 1 to 3) and Voracity (Intensity 1 to 5).

## Requirements

- Foundry Virtual Tabletop version 13 or newer (built for v14)
- The D&D 5e (dnd5e) game system, version 5 or newer (built for 5.3.3)

## Install

In Foundry Setup, open Add-on Modules, choose Install Module and paste this Manifest URL.

https://github.com/HakVR/Astral-Ledger/releases/download/foundry-manifest/module.json


**From the zip**

1. Close Foundry and back up any current module outside your modules directory. Extract `hsr-path-intensity.zip` into a folder named `hsr-path-intensity`. Check that `module.json` is directly inside that folder.
2. Put that folder in your Foundry user data folder, under `Data/modules/`. The result should be `Data/modules/hsr-path-intensity/module.json`. (Foundry's Setup screen shows the User Data Path under Configuration. On Windows it's usually `C:\Users\<you>\AppData\Local\FoundryVTT\Data`.)
3. Restart Foundry, or return to Setup. The module appears in the Add-on Modules tab.
4. Open your world, go to **Game Settings → Manage Modules**, tick **Astral Ledger: Path Intensity for Foundry**, and save.

**From a link, so your group gets updates** — see *Sharing it with your group* below.

## Use

- **Open it:** in a character sheet, open the **⋯** menu in the header and choose **Path Intensity**, or right-click a character in the Actors sidebar and choose **Path Intensity**.
- **Overview:** choose the Path, the Primum Mobile and the Path spell save ability (and the Memoria Manipulation ability for Remembrance). You'll see the Path spell save DC and exactly how Intensity was worked out. When Intensity is within 0.25 of the next whole number, the GM gets a box to approve rounding up.
- **Powers:** every tier, unlocked or not, with your numbers and choices. Click a tier in the header to jump to it.
- **Resources:** − and + buttons, plus one-tap actions such as **Roll Memoria Manipulation**, **Switch target**, **Cast Amber Oath**, **Blade follows up**, **Roll Perplex**, **Roll AHA's turn**, **Add AHA to the combat**, **Bestow a Chorus Die**, **Blood for Ruin**, **Antimatter Surge**, **Mark of Resolve**, **Start of my turn** (Hunger, with the Starving save), **Maw attack** and **Feed**. Rolling initiative sets a Voracity character's Hunger to 0. Hold Shift or Alt for advantage on Memoria Manipulation, Ctrl for disadvantage.
- **Species:** pick a species (and subrace), read its traits and quirks, then **Give this species**. It replaces any species the character already has (it asks first), sets speed, darkvision and creature type, adds each trait as a feature on the Features tab with its uses, and adds the fixed skill for Borisin (Intimidation) and Halovian (Performance). Ability score bonuses aren't in the book, so none are added. Skill choices, cantrips and Small size are left for you to set on the sheet.
- **Space suit:** tick **Wearing the space suit**, pick each part's quality, track air, and enter the scrap you hold to see which builds you can afford. While it's worn, a single hit at or above the mishap threshold posts a warning to chat. The helmet's darkvision isn't added to the token automatically.
- **Energies:** which Path energies this character can recognise.

### Settings (GM)

- **Intensity method:** Standard, Variant multiclass, or the narrative house rules A and B.
- **Minor dip size (Option B):** how small a secondary class counts as a dip.
- **Roll AHA's turn automatically:** on or off.
- **Critical hit and fumble effects:** funny and dramatic, dramatic only, funny only, or off. Each card has an **Another effect** button for whoever rolled it.
- **Space suit mishap warnings:** on or off.

### Bringing characters from Astral Ledger

- **Import a character file:** on the Overview tab, press **Import from Astral Ledger** and pick a file saved from the app. A character file brings over the Path, Primum Mobile, save ability, Memoria ability, choices, resources and space suit.
- **Fill in the whole sheet:** pick a **Foundry export** from the app's Save tab instead, and choose **Fill in the sheet**. The actor gets the character's name, abilities, classes, HP, AC, skills, features, gear, spells and Path, replacing what was on the sheet. Choose **Path only** to keep the sheet and bring just the Path.
- **Foundry export:** characters exported from the app's Save tab carry their Path data, so an imported actor is ready to go.

### For macros

```js
const pi = game.modules.get('hsr-path-intensity').api;
pi.open(actor);                      // open the window
pi.rollAha(actor);                   // roll AHA's turn to chat
pi.stats(actor);                     // { d, rows, c, eff, L, hdMax, hs, memMod, species, pathDC }
pi.speciesItems('Foxian');           // the item data the Species tab creates
```

## Sharing it with your group

Share the module ZIP with your GM for manual installation. If a release provides an accessible manifest, paste its module.json link into Foundry’s **Install Module** screen. Keep a backup before updating.

## Good to know

- Path data is stored on each actor under `flags.hsr-path-intensity.data`. Choices are stored by Path (for example `choices.Hunt.arch`).
- Path spells aren't added as items. The window shows their text, and the resource buttons handle the rolls.
- Crit and fumble effects listen for dnd5e attack rolls, so they work with weapons, spells and natural attacks rolled from the sheet.
- The new Play features have automated checks using a simulated actor and dice. They still need a live Foundry test in a disposable world. Use a backup before importing onto a character.
- The Jost font is included under the SIL Open Font License (`fonts/OFL.txt`).

A fan-made tool. Honkai: Star Rail belongs to HoYoverse and D&D to Wizards of the Coast; this isn't affiliated with either.
