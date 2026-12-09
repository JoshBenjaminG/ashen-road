# The Ashen Road (working title)

A roguelike deckbuilder with real-time Battle Network combat, drawn HD-2D: a 3D stage with 2D pixel-art fighters, in the spirit of Octopath Traveler. You play Kit, the Stray, on the left 3×3 of a 6×3 board and fight whatever stands on the right. Each fight opens with a draft (Focus) where you build poker hands and fusions from your deck; then you move with Battle Network timing, play cards, guard, deflect, dodge and drink flasks.

This repo is a **vertical slice**: one act, the ash road, eleven floors on a branching map (fights, elites, events, the pedlar, campfires), ending at the Ashen Revenant.
- **Menu:** Continue, New Run, Ascension (once unlocked), History, Testing Grounds, Settings, over the night road. It opens with sconces lighting one by one down the road and the title catching fire; any key skips it.
- **The Oath:** Kit, her perk and attributes, and a parting gift card.
- **The road:** fights and their rewards, events, the pedlar, campfires (rest, smith, dig, and Attune to spend level points), the bloodstain from your last death, and the boss.
- **Run summary**, then back to the menu. Runs save as you go.

The old 2D build (with Rin, Juno and the knight) is kept on the `archive/v1-2d` branch.

## Run it
There's no build step: plain HTML and ES modules, with three.js pinned in `lib/`. Serve it from a local server (modules don't load from a file).
```
python3 -m http.server 8000
# open http://localhost:8000
```

## Controls
| | Keyboard and mouse | Xbox pad |
|---|---|---|
| Move | WASD / arrows | D-pad / left stick |
| Play the selected card / a slot | Space or J / 1–5 | X or RT |
| Select a card | Q / E, mouse wheel | LB / RB |
| Guard (hold) / deflect (press just before a hit) | K / Left Shift | LT |
| Dodge | L | B |
| Flask (tap) / Focus (hold) | F | A |
| Combine / fight (in the draft; fixed, not rebindable) | C / Enter | LB+RB together / Menu |
| Pause | Esc | Menu |
| Full screen (also a button by Tuning, and in Settings) | Alt+Enter | |
| Mute all sound | the Mute button by Tuning (or Sound in Settings) | |
| Deck, map, card info | Tab, M, I (or right-click a card) | X and View in menus, Y |
| **Testing:** win the fight / restart the Testing Grounds | N / R | |

These are the defaults. **Settings → Controls** rebinds every fight control (the Focus draft, like every menu, keeps its fixed buttons), up to two keyboard or mouse bindings and two pad bindings each, saved in the browser. Menus always use the standard buttons. The legend under the game shows the current bindings.

Guarding while you're in the enemy's row and playing a melee card (kick or palm) does a **blink strike**: Kit teleports in front of the enemy, hits, and blinks back. The **tuning rack** (the backquote key, or the Tuning button) changes nearly every number live; the values are saved in the browser.

## Layout
```
index.html          the page, its styles, the importmap for three.js
lib/                three.js 0.186.1, pinned (MIT)
src/main.js         modes, overlays, input routing, the frame loop
src/combat/         the fight (cards, Focus and the draft, guard/deflect/posture, enemies, hazards), poker hands, movement, shapes
src/run/run.js      the run: map, floors, rewards, event ops, pedlar, campfire, levels, Attune, saves, bloodstain, Ascension, history
src/ui/             screens and overlays, the HUD, the card demo, the controls legend, the floor wipe
src/render/         the post-FX pipeline, sprite cards, particles, the fight's view
src/stage/          the ash road: geometry, pixel textures, props
src/tuning.js       every tunable number, and the rack
src/input.js        keyboard, mouse and pad, the bindings
content/            the game's data: cards, icons, relics, enemies, events and sites, Kit, the enemies' looks
assets/             Kit's sprite sheet (generated), and music/ (the menu's song: a test track for now)
tools/              the checks and tests, and the sprite cutter
SPEC.md             the design: every system, its rules and numbers
CONTRACT.md         every data format, module API and saved key
qa/                 screenshots from the checks (git-ignored)
```

## Content
`content/` is the source: edit it by hand, then run `node tools/validate.mjs`. The formats are in `CONTRACT.md`.
- Every enemy is Kit in another palette and size (`content/variants.js`), so a new enemy needs a stats entry in `content/enemies.js` and a look in `content/variants.js`.
- Icons are small PNGs as data URIs in `content/icons.js`.

One file is generated: `assets/kit.png` and `assets/kit.json`, by `python3 tools/kit_sprite.py` from Josh's sheet in `tools/src/kit_sheet.png`. Don't hand-edit them. The cutter needs `Pillow` and `numpy`.

## Tests
- `python3 tools/check.py` is the check to run before a PR. It takes about two minutes and must end with `movement: ok`, `checks: ok` and `ERRORS []`.
  - It runs the headless tests below.
  - Then it loads the game in headless Chromium and plays it:
    - Battle Network movement, a card hit, a telegraph, dodge, flask, beam, lob, blink strike, Focus, fusion, posture break, KO and restart
    - a few seconds against every enemy
    - a winning and a losing run through the real screens
  - Around those it checks the wipe, rebinding a control, the pause menu, the viewers, card info, Attune, the bloodstain and the Ascension unlock.
  - Screenshots go to `qa/`.
  - It needs Playwright for Python: `pip install playwright && playwright install chromium`.
- `node tools/validate.mjs` checks the content against the contract.
- `node tools/test_rules.mjs` tests the fight rules (poker hands, the draft, steps, card damage, deflect, guard).
- `node tools/test_run.mjs` tests the run: every choice of every event, the pedlar, the campfire, rewards, the map, Attune, the bloodstain, Ascension and abandoning a run.
- `node tools/fairness.mjs` checks every enemy attack against Battle Network movement: each one can be stepped out of, deflected, guarded or rolled through.

## Working together
See `CLAUDE.md`. In short, `main` is always playable and work happens on short feature branches that merge through pull requests. Either person can merge. `CLAUDE.md` also tells each collaborator's Claude how to keep its person informed about conflicts and changes.
