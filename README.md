# Astral Ledger 6.8.1

This Windows x64 preview uses the campaign content from 5.6.0. The Windows app and browser page run the same Rust calculations through WebAssembly. Tauri handles the Windows window and file access. On first use the Windows app copies earlier preview records into SQLite. It leaves the original 5.6.0 Electron profile separate. The critical hit and fumble tables from 5.7.0 are included from 6.8.0.

## New in 6.8.1

Security. Character files, backups and campaigns are checked on import, so hidden code in a shared file cannot run. The Windows app and the packaged page also block any script that did not ship with them.

Saves. The character list is saved again if storage was full. Lists load past 200 rows and quantities past 9,999. A portrait stays with the character it was picked for. Closing warns when a character file could not be read. A deleted character whose file is locked does not return as a new one.

Rules. Every level grants at least 1 HP. Monk and Barbarian movement checks worn armor instead of a typed AC. Magic items apply in a fixed order and Primal Champion no longer lowers a Belt of Giant Strength. Critical dice double up to 2,000. Background changes keep skills from other sources. Homebrew weapon training adds to typed proficiencies. Ammunition is added as a bundle with weight per piece. Characters on 2024 rules use the SRD 5.2 spells. Characters with low Constitution, and armored Monks or Barbarians, may show different numbers after updating.

Foundry exports keep the sheet's AC and all damage dice, bonuses and types.

## New in 6.8.0

A natural 20 on an attack rolls d100 on the weapon or spell critical hit table. A natural 1 rolls 3d6 on the fumble table using the melee, ranged or spell column. The roll card shows the roll and result. Read all three tables in Rules > Crits & fumbles. Dice stats switches between the tables, the older random effects and Off. Anyone who had random effects on is moved to the tables once. Off stays off. Dice stats no longer stops loading after ten d20 rolls. The Foundry module still uses the random effects.

The Disarm wording follows the DMG option, since the tables refer to it without including it. Magical Disarm is assumed to use a spell attack.

## New in 6.7.0

In Builder → Play, open Health & damage beside the pinned rolls or use the Max dropdown. Preview a hit, pick its type, set its defense and apply it. Saved defenses are character-specific. The original quick Damage button stays untyped. Review recent changes and undo the last adjustment while its HP and concentration state still match. The history keeps the original entry and logs the reversal. Maximum HP reductions leave at least one point of capacity on a character with positive maximum HP. Clearing the reduction does not heal. Optional massive damage marks three failures when excess damage reaches the maximum. Injury reminders are editable notes.

Dice options sets the character's critical damage rule. Private rolls on this device stay out of roll history, statistics and campaign logs. Copy for Discord writes text to the clipboard only. Pinned formulas can reroll selected faces once and explode maximum faces up to 20 times per die. These use pool rules rather than d20 check rules.

Foundry export includes typed defenses, adjusted HP, injury notes and roll presets. Install the optional Path Intensity 1.6.1 module with https://github.com/HakVR/Astral-Ledger/releases/download/foundry-manifest/module.json in Foundry Setup.

## New in 6.6.2

Play and Creator now update the panels in use. Character summaries are built when needed. Folder checks reuse unchanged records, and hidden theme canvases release their drawing buffers. See TESTS.md for measured timings and limitations.

## Navigation

Use the arrows, mouse side buttons or Alt + Left/Right to revisit screens. Details includes Overview, Powers and Story.

Open Details > Powers and expand Class levels & Intensity to change classes, method and house rules or review the calculation. Guided and Advanced now use your theme. Close older preview versions first.

Creator > Advanced opens a single editor. Select a section or use Show all for the full page. Overrides keeps manual adjustments together.

## Health and homebrew

Builder > Creator > Class > Manage HP previews the fixed total, average, maximum rolls, bonuses and override. Apply commits and Cancel discards. A blank override restores automatic calculation. Existing characters keep their previous HP and need Tough enabled manually if applicable. For new characters the app recognizes Tough from active ability improvement feats, lineage and supported backgrounds. Use the checkbox to correct it. Prior rolled level adjustments and unlabelled bonuses share the modifier. Use named sources for custom flat or per-level effects. Avoid counting the same effect twice.

In Builder choose Homebrew. A class or subclass feature can be entered on each line as level | name | description. Select each definition by name in Creator. Class templates use standard ability improvement levels and allow choices from all skills. Weapon dice use forms like 2d6. Write properties like finesse or two-handed in lowercase. Feature and spell descriptions are reference text. Special mechanics require manual tracking.

Back up everyone includes the shared library. The backup can include private content from other characters. Import merges new names and keeps existing definitions. Single character files do not include that library. Linked weapons, species, classes and subclasses are edited in place with fixed names and cannot be deleted in this build. Earlier previews share storage and do not understand the new fields. Avoid reopening them on the same profile after updating.

## Sheet layout

Close older previews before starting 6.6.2. Versions 6.2.0 through 6.6.2 share the same preview database. Keep a separate Back up everyone file before switching versions.

Open Builder and choose Play to see the compact sheet on wide windows. On narrower screens the controls stack and Skills is available in the sheet navigation. Classic sheet remains available for printing.

In Builder, choose Creator and Guided. Settings, Class, Background, Species, Abilities, Skills, Equipment, Path and Review use the same character data. Open a feature or Path tier for details. The header shows usable Intensity and the Path summary includes the exact fractional value. Only unlocked Path choices are editable in this panel. The 11 written Paths have tier descriptions. Advanced includes a dedicated Overrides section.

## Try it

1. On Windows 10 or 11 x64, close older previews. Extract the Setup ZIP and run Astral Ledger Setup 6.8.1.exe. If using the portable version, keep WebView2Loader.dll beside Astral Ledger Preview.exe. Microsoft Edge WebView2 Runtime is required.
2. Open Astral Ledger Preview.exe. The unsigned preview uses a separate roster. An empty profile starts with a sample character.
3. To bring in 5.6.0 characters, use Load from file with a copy of an exported single character or an all-character backup. Avoid Foundry Actor files. Check your sheet, powers and counters before using it in play.
4. Open Characters folder and choose Check now before closing if you need the latest JSON immediately. The folder defaults to Documents\Astral Ledger Preview\Characters. Changing the folder selects a parent for a dedicated preview subfolder.
5. To recover a previous character, copy a file from Recovery to a separate location and use Load from file. Up to 20 previous versions per filename are retained. They contain character data, so keep the folder private.

## Limits

Keep 5.6.0 and your original backups. The Windows app stores data in %LOCALAPPDATA%\app.astralledger.preview\ledger.sqlite3 and waits for saves on normal close. If a save fails, check disk space and retry. If you choose to close with JSON copies pending, use Check now when the folder is available again. Forced termination can lose recent edits.

Use Save > Back up everyone for characters, campaigns, session logs, dice history, pins, archive status and tags. Keep this file private. Individual JSON files contain the character only. Older backups can restore only what they recorded. Imports add copies. Deleted characters are separate from the backup. Use Save > Deleted characters to restore one before exporting. Removing it from this list leaves separate file versions and backups intact.

The standalone HTML uses browser storage with browser quotas. The desktop database avoids that quota, though large rosters still need memory and disk space. Earlier previews share the JSON folder. Avoid switching back and forth because older previews cannot read updates from SQLite. File changes are checked on focus, on save, every 15 seconds while visible and on Check now. Avoid concurrent editing. The app can detect timestamp changes but cannot guarantee safety against simultaneous writes or disk failure. The preview does not update Foundry.

## Source and verification

The web directory can be served as static files together. The Rust host is in src-tauri. The local build.ps1 and test.ps1 use the project-local Windows GNU tools cache and locked Cargo dependencies. On another PC with a standard Windows MSVC Rust setup and Tauri build prerequisites, use cargo build --release --locked and cargo test --release --locked inside src-tauri. The smoke feature is exclusively for a hidden temporary-profile test executable. Run build.ps1 again before packaging. The JavaScript integration test uses the original project's Electron runtime with a temporary profile and fake folder bridge.

The engine crate in engine/src builds for wasm32-unknown-unknown. The engine.ps1 script rebuilds web/engine.js from Rust, and web/rules.js loads the embedded binary without network access. JavaScript still handles UI events, character state, reference and class content, choice controls, Path descriptions and conditional displays, save compatibility, and export formatting. The standalone HTML embeds the engine and omits the native file bridge. Use a separate browser profile when testing alongside a browser copy of 5.6.0 because local storage keys are intentionally compatible. See TESTS.md for the isolated startup and memory measurements.
