# The Ashen Road (working title)

A roguelike deckbuilder with real-time Battle Network combat, drawn HD-2D: a 3D stage with 2D pixel-art fighters, in the spirit of Octopath Traveler. You play Kit, the Stray, on the left 3×3 of a 6×3 board and fight whatever stands on the right. Each fight opens with a draft (Focus) where you pick cards that share a code (or are the same card) and make fusions; then you move with Battle Network timing, play cards, guard, deflect and drink flasks.

A run is **three acts**, each on its own stage: a rainy **neon city** with hover cars, **feudal Japan** at dusk in autumn, and a **castle** courtyard at night. Each act is played on the **grid map**: the combat board itself seen from overhead, 6 columns of 3 tiles (fights, elites, events, the pedlar, campfires), with you starting off the board on the left and the boss waiting off it on the right. After each floor the camera rises over the board and Kit sits on her last tile as a little head; you pick any tile of the next column and she hops there. Fog of war is a Tuning switch (`mapFog`). The old branching road (eleven floors) is still there behind **Map** in the Testing Grounds' top bar. Each act ends at its boss; then the boss's spoils, a heal, and the next act's road. The acts are in `content/acts.js`; Tuning → Acts sets how many a run has (1 to 3), how much stronger enemies get each act and the heal between acts. For testing, it also has **Jump to act 1/2/3** (from anywhere; with no run going, one starts with the starter deck) and **devMap**, which makes every node on the map pickable, the boss included. The ash road, the first stage built, is kept as an extra: the Testing Grounds can fight on any stage (Stage, by Opponent in the top bar).
- **Menu:** New Run and Options, over the night road, with no subtitles. New Run has Continue (with a run saved), Start New Run and Future Events; Options has History, Achievements, Future Events, Testing Grounds and Settings (sound, controls and the rest). Once an Ascension tier is unlocked, Start New Run asks which to play before the Oath. It opens with sconces lighting one by one down the road and the title catching fire; any key skips it. To show it to someone, press Full screen (or Alt+Enter) on the main menu: the opening plays again from the start, with Tuning and Scenes closed (`introFullscreen` in Tuning turns this off).
- **The Oath:** Kit, her perk and attributes, and a parting gift card.
- **The road:** fights and their rewards, events, the pedlar, campfires (rest, smith, dig, and Attune to spend level points), the bloodstain from your last death, and the boss.
- **Run summary**, then back to the menu. Runs save as you go.
- **Future Events:** a page on the main menu with three short survival games (the code calls them minigames), no cards or kick in any of them. **Archer Defense**: one lane, Kit against an archer firing at her panel or down the lane until its 30 arrows run out; its posture never breaks. **Crossing No-Man's Land**: three cannons fire on the whole arena, faster than any enemy and overlapping, until their 40 shots run out. **Protector**: a pup on Kit's front column runs back a column every 7 s while a regular enemy fights; some blows go for the pup, and Kit takes them for it by standing on it. If a hole opens under the pup, it hops to the nearest safe panel in its column. Get it off the back to win. Kit starts each at full HP. Each ends on Try again, another event or the main menu. Tuning → Future Events has the ammo, the pup's HP and pace, and how often enemies aim at the pup; the list is `content/minigames.js`.
- **Achievements:** 20 of them, listed in `content/achievements.js` (the format is in `CONTRACT.md`). The menu's Achievements page shows which are unlocked and when; they're saved in the browser and carry across runs. The first time one unlocks, a pop-up in the bottom right corner names it (Tuning → Achievements has a test pop-up and a reset).

The old 2D build (with Rin, Juno and the knight) is kept on the `archive/v1-2d` branch.

## Run it
There's no build step: plain HTML and ES modules, with three.js and GSAP pinned in `lib/`. Serve it from a local server (modules don't load from a file).
```
python3 -m http.server 8000
# open http://localhost:8000
```

## Controls
| | Keyboard and mouse | Xbox pad |
|---|---|---|
| Move | WASD / arrows | D-pad / left stick |
| Play the selected card / a slot | Space or J / 1–5 | X |
| Basic kick (no card: the panel in front of Kit) | U | RT |
| Select a card | Q / E, mouse wheel | LB / RB |
| Guard (hold) / deflect (press just before a hit) | K / Left Shift | LT |
| Dodge (off for now: Tuning → Dodge) | L | B |
| Flask | F | A |
| Focus (hold: time slows to a stop, then the draft) | G | Y |
| Combine / fight (in the draft; fixed, not rebindable) | C / Enter | LB+RB together / Menu |
| Pause | Esc | Menu |
| Full screen (also a button by Tuning, and in Settings) | Alt+Enter | |
| Mute all sound | the Mute button by Tuning (or Sound in Settings) | |
| Deck, map, card info | Tab, M, I (or right-click a card) | X and View in menus, Y |
| **Testing:** win the fight / restart the Testing Grounds | N / R | |

These are the defaults. **Settings → Controls** rebinds every fight control (the Focus draft, like every menu, keeps its fixed buttons), up to two keyboard or mouse bindings and two pad bindings each, saved in the browser. Menus always use the standard buttons. The legend under the game shows the current bindings.

Guarding while you're in the enemy's row and playing a close melee card (a slash or thrust card; for the Playtest cards, one that reaches one or two tiles ahead, like Long Sword or Hammer) does a **blink strike**: Kit teleports in front of the nearest enemy in her row, hits, and blinks back. The **tuning rack** (the backquote key, or the Tuning button) changes nearly every number live; the values are saved in the browser.

## Layout
```
index.html          the page, its styles, the importmap for three.js
lib/                three.js 0.186.1 (MIT) and GSAP 3.15.1 (lib/gsap/, standard no-charge license), pinned
src/main.js         modes, overlays, input routing, the frame loop
src/combat/         the fight (cards, Focus and the draft, guard/deflect/posture, enemies, hazards), card codes, movement, shapes
src/run/run.js      the run: map, floors, rewards, event ops, pedlar, campfire, levels, Attune, saves, bloodstain, Ascension, history
src/scenes/         cutscenes: the script format, the player (cutouts and bubbles), triggers, the Scene Director
src/ui/             screens and overlays, the HUD, the card demo, the controls legend, the floor wipe
src/render/         the post-FX pipeline, sprite cards, particles, the fight's view
src/stage/          the stages: stage.js swaps them around the board; neoncity, feudaljapan, castle, ashroad; the menu's night road
src/tuning.js       every tunable number, and the rack
src/input.js        keyboard, mouse and pad, the bindings
content/            the game's data: cards, icons, relics, enemies, events and sites, Kit, the enemies' looks, cutscenes
assets/             Kit's sprite sheet (generated), and music/ (the soundtrack: one MP3 per song, each with an opening, a loop and an ending)
tools/              the checks and tests, and the sprite cutter
SPEC.md             the design: every system, its rules and numbers
CONTRACT.md         every data format, module API and saved key
qa/                 screenshots from the checks (git-ignored)
```

## Content
`content/` is the source: edit it by hand, then run `node tools/validate.mjs`. The formats are in `CONTRACT.md`.
- A new enemy needs a stats entry in `content/enemies.js` and a look in `content/variants.js`: either its own sprite (`sheet`, built by `tools/kit_sprite.py` from a folder in `tools/src/`, like the Hollow Sentry) or the enemy base, Kit's old art, in another palette and size.
- Icons are small PNGs as data URIs in `content/icons.js`.

## Cutscenes
Scenes in the manner of The World Ends with You: character cutouts slide in from the sides and talk in comic speech bubbles over the dimmed game, with letterbox bars. They live in `content/scenes.js`: the cast, and every scene as one screenplay-like text (the format is in `CONTRACT.md`, "Cutscenes").
```
=== first_conscript
title: The first conscript
on: fight_start conscript
when: once
note: Kit's first real fight. Keep it short.

Conscript (right): ...
Kit (left, wary): You were somebody, once.
>> shake 1
```
- **The Attack Lab** (Testing Grounds, the Attack Lab button by the Opponent and Stage pickers): build an enemy attack and the enemy does it. Normal or Dim (the screen dims and time stops while the enemy plays its move, then it goes on), kind (instant, wave, blink), which of Kit's tiles it hits (a preset, or click tiles on a 3×3 grid), wind-up, number of hits and the time between them, damage, recovery, range, look, whether it can be deflected or guarded, whether it steps into Kit's row first, and what it leaves on the panels. Attack now, or Keep attacking every so often; while the Lab is open the enemy's own attacks stop (unless you tick them back on). Copy as data puts the attack on the clipboard in `content/enemies.js`'s format. It shares Tuning's place: one at a time. Against an act boss it also previews the boss's sequences on a timeline and plays any one of them, once or on a loop.
- **The Cardbase** (the Cards button by Full screen): every card in the game, grouped by rarity, with all its codes on the tag. Choose one for its card info (the demo, the facts, the upgrade); "Show upgraded" shows them all upgraded. It works from anywhere, and pauses a fight.
- **The Scene Director** (the Scenes button by Tuning): a dropdown of every scene; what plays it (a trigger and which enemy, floor, event or node) and when (once, once per run, first run, Ascension, flags, a chance); notes on the scene and on each beat; an editor for each beat (who, side, expression, bubble, entrance, the words, or a direction); Play, or play from any beat. The Script tab shows the same scene as text, and the Cast tab who can appear and how they look.
- **Your edits are a draft in your browser**, and the game plays them at once. To put them in the repo, Save → Download scenes.js, and replace `content/scenes.js` with it (or hand it to Claude to commit).
- **Triggers:** the main menu, a new run, the Oath sworn, a floor, a kind of node, an event, a fight's start, Kit's HP below a share, a boss's second phase, a fight won, Kit falling, the run won, or nothing (the Director only).
- **Cutouts:** until a character has art, their cutout is a frame of Kit's sprite in their palette, outlined like a sticker, and each expression is a pose (wary is her guard, hurt her flinch). Give an expression an image path in the Cast tab to use real art.
- In a fight, the fight holds still while a scene plays. Confirm (Enter, Space, A, or a click) finishes the words and moves on; Esc or B skips the scene. Tuning → Cutscenes turns them off, and sets the typing speed.

The sprites are generated: `assets/kit.*` (Kit), `assets/sentry.*` (the Hollow Sentry) and `assets/foe_base.*` (the frames the palette-swapped enemies share), by `python3 tools/kit_sprite.py` from `tools/src/kit/`, `tools/src/sentry/` and `tools/src/kit_sheet.png`. Don't hand-edit them. The cutter needs `Pillow` and `numpy`.

The Dummy, the second playable character, is `assets/dummy.*` and `assets/dummy_cutin.png`, built by `python3 tools/dummy_sprite.py` from the frames in `tools/src/dummy/` (96 or 112×64 PNGs, the feet at 30, 60). Pick the character with the arrows by the name on the Oath, or with Character in the Testing Grounds; the browser remembers it.

## Tests
- `python3 tools/check.py` is the check to run before a PR. It must end with `movement: ok`, `checks: ok` and `ERRORS []`. The headless tests take a few seconds; the browser part, about two minutes, runs in three browsers at once (the menu and runs; the opening and the playtest run; the Testing Grounds), draws the 3D scene only for its screenshots, and is skipped when a branch changes only numbers in content or Tuning, docs, `notes/` or test tools (`--full` forces it, `--base REF` compares against another branch).
  - It runs the headless tests below.
  - Then it loads the game in headless Chromium and plays it:
    - Battle Network movement, a card hit, a telegraph, dodge, flask, beam, lob, blink strike, Focus, fusion, posture break, KO and restart
    - a few seconds against every enemy
    - a winning and a losing run through the real screens
    - a Playtest 02 run: the starter deck, a curse refusing to be readied, a reward, the pedlar's relic slot, the Smith's preview and upgrade, and a relic in a fight
  - Around those it checks the wipe, rebinding a control, the pause menu, the viewers, card info, Attune, the bloodstain and the Ascension unlock.
  - Screenshots go to `qa/`.
  - It needs Playwright for Python: `pip install playwright && playwright install chromium`.
- `node tools/validate.mjs` checks the content against the contract.
- `node tools/test_rules.mjs` tests the fight rules (card codes, the draft, steps, card damage, deflect, guard).
- `node tools/test_run.mjs` tests the run: every choice of every event, the pedlar, the campfire, rewards, the map, Attune, the bloodstain, Ascension and abandoning a run.
- `node tools/test_bosses.mjs` tests the three act bosses: their acceptance checks (every move in a sequence can be escaped by stepping, a break cancels what's pending, Still Water counters once) and two minutes of each, through every phase.
- `node tools/test_pt.mjs` tests the Playtest 02 cards, upgrades, curses and relics: each one's rules and the combinations the playtest asks about.
- `node tools/fairness.mjs` checks every enemy attack against Battle Network movement: each one can be stepped out of, deflected, guarded or rolled through.
- `node tools/balance_sim.mjs --runs=10000 --workers=4 --skill=average` has a bot play whole Playtest 02 runs and writes one line per run to `qa/balance_runs.jsonl` (`--skill` is `sharp`, `average` or `new`; `--lab=1` fights every enemy with the starter deck plus two copies of each card instead). `node tools/balance_report.mjs <files>` turns those into per-enemy, per-card, per-relic and per-curse tables in `qa/balance_summary.json`.

## Working together
See `CLAUDE.md`. In short, `main` is always playable and work happens on short feature branches that merge through pull requests. Either person can merge. `CLAUDE.md` also tells each collaborator's Claude how to keep its person informed about conflicts and changes.
