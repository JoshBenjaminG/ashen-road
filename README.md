# The Ashen Road (working title)

A roguelike deck builder crossed with a souls-like real-time duel, on a Mega Man Battle Network–style 3×6 grid. You play as a knight on the left 3×3 and fight on the right 3×3. Cards cost energy. You can guard, deflect, dodge and drink flasks, and holding A charges a Focus that pauses the fight for a card draft.

This repo is a **vertical slice**: one act on a branching road of eleven floors (fights, elites, events, the pedlar, campfires).
- **Main menu:** New Run, History, Testing Grounds.
- **Oath:** pick a starter deck and a bonus card.
- **Fight:** a normal enemy, then a reward screen.
- **? floor:** a random event.
- **Boss:** the Ashen Revenant.
- **Run summary**, then back to the menu.

## Run it
There's no build step. It's plain HTML, CSS and JS.
```
python3 -m http.server 8000
# open http://localhost:8000
```
It has to be served from a local server, not opened as a file, because the game fetches `assets/backgrounds.json`.

## Controls
| | Keyboard | Xbox pad |
|---|---|---|
| Move | WASD / arrows | D-pad / left stick |
| Play selected card / play slot | Space / 1–5 | X or RT |
| Select card | Q / E, wheel | LB / RB |
| Guard (hold) / deflect (press on impact) | K / Shift | LT |
| Dodge | L | B |
| Flask (tap) / Focus (hold) | F | A |
| Card info (animated demo popup) | I, or right-click a card | Y |
| Combine two cards (in the draft) | C on each, or shift-click | LB+RB on each |
| Pause | Esc / P | Menu |
| **Testing:** skip fight as a win | N | Pause → Skip fight |

These are the defaults. **Settings → Controls** (bottom right of the main menu) rebinds every fight control for keyboard/mouse and controller; the bindings are saved in the browser. Menus, the pause menu and the Focus draft always use the standard buttons above.

Holding guard while you're in the enemy's row and playing a sword card does a **blink strike**: you teleport in front of the enemy, hit, and blink back. The tuning rack beside the game changes most combat numbers live, and the values are saved in localStorage.

## Layout
```
index.html            stage, overlays, tuning rack, script tags
js/engine.js          combat: grid, cards, enemies, guard/deflect/blockstun, relic mods
js/run.js             run flow: floors, rewards, event ops, history (localStorage)
js/ui.js, css/ui.css  every out-of-combat screen (window.UI)
js/cardinfo.js        card info popup with a looping demo (window.CardInfo)
js/transitions.js     one-pass pixel transitions between floors: snapshot the old stage, swap, wipe the snapshot away (window.Transitions)
js/deckview.js        top bar (relics, map and deck icons) and the map/deck viewers you can open anywhere (window.DeckView)
js/poker.js           poker suits and values on card copies, hand rules for the combat draft (window.Poker)
js/assets.js          knight / revenant / tile sprites as base64 (generated, do not hand-edit)
js/content/           cards.js, enemies.js, events.js, sites.js, characters.js (content data); char_sprites.js (generated)
assets/               backgrounds and enemy sprite sheets
CONTRACT.md           data formats and APIs every part is built against
tools/                generators and test scripts (see below)
qa/                   screenshots from test scripts (git-ignored)
```

## Generated files: edit the source, not the output
| Output | Source | Regenerate |
|---|---|---|
| `js/content/cards.js` | `tools/cards/cards.src.js` + `tools/cards/card_icons.py` | `python3 tools/cards/build.py`, then `node tools/cards/validate.js` |
| `js/content/enemies.js` | `tools/enemy/gen_js.py` | `python3 tools/enemy/gen_js.py` |
| `assets/enemy_*.png` | `tools/enemy/`: one model module per enemy (`conscript.py`, `scav.py` (gravepicker), `keybearer.py`, `sapper.py`, `lancer.py`, `captain.py` = the lancer rig dressed as the elite) and its animation module | `python3 tools/enemy/render_set.py <id>`, then `build_sheet.py <id>`, then `gen_js.py` |
| `assets/bg_*.png` | `tools/art/` | `cd tools/art && python3 build_all.py` |
| `js/assets.js` | `tools/sprites/` (3D-to-pixel pipeline) | `tools/sprites/build_assets.py` |
| `assets/card_back.png`, `assets/map_icon.png`, `assets/flask_icon.png`, `assets/coin_icon.png` | `tools/art/card_back.py`, `map_icon.py`, `flask_icon.py`, `coin_icon.py` | run each script |
| `assets/char_knight.png`, `js/content/char_sprites.js` (knight) | knight variants: `tools/sprites/knight3d.py` (`set_variant`), poses in `kanim2.py` + card animations in `kanim3.py`. | `python3 tools/sprites/render_chars.py --preview` (about 3 min) |
| `assets/char_rin.png` and the `rin` entry of `char_sprites.js` | Josh's drawn sheets in `tools/sprites/src/`, mapped to frames in `tools/sprites/rin_sheet.py` | `python3 tools/sprites/rin_sheet.py` |
| `assets/char_juno.png`, `assets/portrait_juno.png` and the `juno` entry of `char_sprites.js` | `tools/sprites/src/juno_sheet.jpg` (a checkerboard JPEG sheet) and `juno_portrait.jpg`, cut and mapped in `tools/sprites/juno_sheet.py` | `python3 tools/sprites/juno_sheet.py` |
| `assets/char_kit.png` and the `kit` entry of `char_sprites.js` | `tools/sprites/src/kit_sheet.png` (a 2x pixel-art sheet on grey cells), cut back to 1x and mapped in `tools/sprites/kit_sheet.py` | `python3 tools/sprites/kit_sheet.py` |

`js/content/events.js` and `js/content/sites.js` are hand-written. Check it with `node tools/events/validate.js`.

Python tools need `numpy`, `scipy` and `Pillow`. The browser tests need Playwright for Python (`pip install playwright && playwright install chromium`).

## Tests
- `python3 tools/lead/fullrun.py` plays a winning run and a losing run through the real UI in headless Chromium, side by side (ports 8765 and 8766), and prints any console errors. It takes about 20–50 s, depending on the road.
  - `--quick`: the winning run walks a short road (fight > pedlar > event > campfire > boss). About 12 s. Use it while iterating; run the full check before a PR.
  - `--win` / `--lose`: one run only. `--port N` picks the port.
  - For speed, it switches screen transitions and the TURN banner off, waits for each screen to change rather than for a fixed time, and plays only the first fight for real (later fights use the testing skip, N). It fails if the win run doesn't end in victory or the lose run in defeat.
- `tools/review/` holds review scripts: events, rewards, relic mods, input, defeat paths.
- `node tools/cards/validate.js` and `node tools/events/validate.js` check the content data.
- `node tools/enemy/fairness.js` checks every enemy attack's wind-up against Battle Network 6 movement.

## HD-2D rebuild (in progress)
The game is being rebuilt in `hd2d/` as an HD-2D version: a 3D stage with Kit as a 2D pixel sprite. The plan, and every system that carries over, is in `hd2d/SPEC.md`. The 2D build at the repo root stays playable until the new one catches up; it's kept on the `archive/v1-2d` branch.
```
python3 -m http.server 8000
# open http://localhost:8000/hd2d/
```
- Built on three.js 0.186.1, kept in `hd2d/lib/` (no CDN, no build step). Modules are plain ES modules.
- `hd2d/assets/kit.png` and `kit.json` are generated by `python3 tools/hd2d/kit_sprite.py` from `tools/hd2d/src/kit_sheet.png`; don't hand-edit them.
- `hd2d/content/cards.js`, `enemies.js` and `events.js` are ported from the 2D build's content by `node tools/hd2d/port_content.mjs`; don't hand-edit them before the swap.
- `node tools/hd2d/test_rules.mjs` tests the fight rules headless (poker hands, the draft, steps, card damage, deflect, guard).
- `node tools/hd2d/test_run.mjs` tests the run headless: every choice of every event, the pedlar, the campfire, rewards, the map, Attune, the bloodstain, Ascension and abandoning a run.
- `node tools/hd2d/fairness.mjs` checks every enemy attack against Battle Network movement (step out, deflect, guard or roll).
- `python3 tools/hd2d/check.py` runs those, then loads the build in headless Chromium: Battle Network movement, a card hit, a telegraph, dodge, flask, beam, lob, blink strike, Focus, fusion, posture break, KO and restart, then a few seconds against every enemy, then a winning and a losing run through the real screens. Around those it checks the wipe, rebinding a control in Settings, the pause menu, the deck viewer and card info, the top bar's viewers, Attune, the bloodstain and the Ascension unlock. It reports console errors and saves screenshots to `qa/`.

## Working together
See `CLAUDE.md`. In short: `main` is always playable, work happens on short feature branches, and changes merge through pull requests. `CLAUDE.md` also tells each collaborator's Claude to branch before editing, to check for unmerged work at the start of a session, and to ask before merging anything.
