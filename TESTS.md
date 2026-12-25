## 6.8.1 security and correctness verification

Hostile markup in every text field of a full backup, 293 fields over two passes, reached the page through 8 fields in 6.8.0 and none in 6.8.1. Checked on every main screen in Chromium. The desktop shell was built on Linux with stand-ins for the Windows storage code. It started, saved through the native bridge and blocked an injected script. Unit tests cover the corrected HP, movement, item order and critical dice rules. The reference comparison allows only those corrections and matched everything else in 560 generated cases. Foundry actions run against a small stand-in for Foundry. The release workflow ran against a fake GitHub command. The Windows build itself, a live Foundry world and a real GitHub release were not run.

## 6.8.0 crit and fumble table verification

Table data matches 5.7.0 exactly. All 100 d100 results were checked for weapon and spell attacks, and all 216 combinations of 3d6 in each fumble column. 7,500 random weapon attacks across 375, 768 and 1366 pixels showed the right table on every natural 20 and 1, and none otherwise. Settings, migration, Copy for Discord, private rolls and critical damage rules were checked. The existing engine, dice, storage, smoke, parity, play, navigation, homebrew, HP, health-dice, release UI, theme and mocked Foundry suites passed on Linux Electron with the Google Fonts link removed. They ran before the one-line Dice stats fix, which was then checked separately. The installed Windows app was not run for this version.

## 6.7.0 gameplay verification

18 Node engine and dice checks, two native storage tests, 560 generated parity cases and the temporary-profile native save-on-close check passed. Electron suites passed for health-dice, foundry, play, navigation, homebrew, HP, themes, release UI and generated smoke profiles. Run smoke.cjs with --generated for synthetic data. No live worlds or saves used. Foundry integration tests use mocks. Earlier performance measurements below apply to their original versions.

# Astral Ledger 6.6.2 verification

## Windows performance

45 launches of isolated test builds. Each version had nine fresh profiles and six repeat launches. The order rotated each round. Times are medians in milliseconds. Memory is private committed memory across the process tree in MiB, sampled 950 ms after launch during the repeat runs.

| Measurement | Mine 5.6.0 | Codex 6.6.1 | Patch 6.6.2 |
|---|---:|---:|---:|
| Fresh Home | 408.5 | 710.3 | 719.1 |
| Repeat Home | 311.9 | 357.3 | 340.4 |
| Open character | 31.5 | 29.3 | 21.4 |
| Open Builder | 31.6 | 33.5 | 33.4 |
| Launch through Builder | 374.8 | 419.8 | 395.1 |
| Details then Story | 19.3 | 10.9 | 6.9 |
| Switch character | 10.6 | 5.4 | 4.8 |
| Five Play panels | 33.2 | 39.5 | 31.6 |
| Ten name edits | 24.0 | 35.0 | 20.4 |
| Creator plus three steps | 28.7 | 43.5 | 38.4 |
| Save tab | 6.9 | 8.3 | 6.3 |
| Private MiB | 365.8 | 377.4 | 376.8 |

Home measures process creation until a character button has layout after dismissing the intro. Other actions use repeat runs and force layout after each interaction. Launch through Builder uses the median of per-run sums. Each fresh profile had a new browser folder, with Windows caches left intact. Fresh times varied widely, from 623 to 1309 ms for 6.6.2. No clear fresh-start or memory improvement. The first page script started about 116 ms later than Electron on repeat runs. That remains a major source of startup time.

The samples use hidden instrumented copies, sample characters, the project Electron runtime for Mine and disabled page transitions. They exclude human input and physical display presentation. Private memory is a snapshot, not peak RAM. The expanded interaction sequence differs from prior releases. Compare only within this table.

These numbers are archival. The startup-lab folder with the raw CSV files and scripts is kept with the original project and is not in this repository, so the steps here only work there. Run node startup-lab/compare.cjs to prepare isolated copies. Build the codex and patch comparison crates in release mode with src-tauri/target as CARGO_TARGET_DIR. Run startup-lab/compare.ps1 using PowerShell 7 with the defaults and then with -Fresh 6 -Warm 0. Save timings.csv separately after each run.

## Regression checks

All saves used for tests were fixtures, generated characters or records in isolated profiles. The reference for behavior was the previous desktop preview, based on the 5.6.0 campaign rules and earlier dice fixes.

| Check | Result |
|---|---|
| Rust WebAssembly release build and Tauri Windows release build | Passed |
| HP management | Level 12 Rogue with CON +2 and Tough yielded 63 from dice, 111 fixed, 105 average, 144 possible. Checked modifier, override, Cancel, Apply, temporary HP and named per-level bonuses. |
| Homebrew | Class, subclass, weapon, spell, item, species and feat created, then restored to an isolated profile at 375 and 1366 pixels. |
| Creator and Play | Checked the equipment handoff, all 66 written Path tiers in Creator, changing Hunt archetypes and using Sword of Damocles in Play. |
| Navigation and character creation | Checked all three main tabs, all three Details sections, three Builder modes, nine steps, Guided and Advanced, Back and Next, viewport bounds and character persistence after reload at four widths using Discord Dark and Firefly. |
| WebAssembly tests with Node | 12 tests passed, including 6,160 Intensity comparisons over four methods, 100 coin exchanges, independent rule assertions and fixed rolls |
| JavaScript reference comparison | 560 generated cases. Zero rejected, zero mismatches on compared fields |
| SQLite | Passed one-time migration, 12 MB record, failed transaction rollback, removal and reopen |
| Desktop bridge simulation | Passed batched writes, edits during save, failed close and retry |
| Backup and deletion | Passed campaign ID remapping, log and dice history, archive, pins, tags, deletion, restore and removal confirmation |
| Rust folder test | Passed path restrictions, stale timestamp rejection, read/write, rename, removal and recovery copies |
| Windows WebView2 smoke build | Started hidden, ran the engine, edited notes at close and verified the edit in both SQLite and JSON in a temporary profile |
| Interface and file bridge simulation | Passed generated character load, switching, Foundry Actor generation, external rename, missing file prompt, recreation, competing edits, valid and invalid quick rolls |
| Gameplay flows in the shared interface and standalone HTML | Passed at 375, 768, 1366 and 2544 CSS pixels in isolated Chromium windows |
| Campaign rules | Exercised 66 tier views across 11 written Paths, 140 generic card records, personalized card data, disabled unfinished Paths, six Rules tabs, three main tabs, eight sheet tabs |
| Game actions | Verified canceled and confirmed concentration replacement, Sword of Damocles, both rest lengths, Amber, Wayfinder, Ruin, Hunger, Feed, initiative, advancing a round and reopening a character |
| PDF and ZIP | Verified PDF signatures with a test canvas in A4 and Letter formats, and ZIP signature. No physical printing |

The comparison checks Intensity terms, class statistics, saving throws, skills, spell and pact slots, weapons, rest transitions, suit statistics, currency, class and Path resources, and seeded dice samples. It ignores generated IDs. Filling a real profile to its quota was outside this test.

## Repeat locally

Run from next in PowerShell with the existing project-local compiler and dependencies. Run the native smoke build only in a test session. Its executable is hidden and exits automatically. Rebuild the normal app before packaging.

~~~powershell
.\test.ps1
node --test tests/engine.cjs tests/storage.cjs
..\node_modules\electron\dist\electron.exe tests/smoke.cjs --generated
..\node_modules\electron\dist\electron.exe tests/parity.cjs
..\node_modules\electron\dist\electron.exe tests/play.cjs
.\native-test.ps1
.\src-tauri\target\release\astral-ledger-preview.exe
.\build.ps1
node package.cjs
..\node_modules\electron\dist\electron.exe tests/homebrew.cjs --standalone
..\node_modules\electron\dist\electron.exe tests/navigation.cjs --standalone
..\node_modules\electron\dist\electron.exe tests/release-ui.cjs
..\node_modules\electron\dist\electron.exe tests/release-ui.cjs --standalone
..\node_modules\electron\dist\electron.exe tests/play.cjs --standalone
~~~

## Limits

No live Foundry import, physical phone, physical printer, long campaign, cloud sync, crash during a file write, every homebrew combination, or clean Windows installation was tested. Automated window checks verify behavior and do not certify visual appearance. The Windows package is unsigned and requires WebView2. No change was made to the separate Foundry module or any web deployment.
