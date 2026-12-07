# Working on this repo

Two people share this repo, each with their own Claude. Read `README.md` for the layout and `CONTRACT.md` for every data format and API, and follow these rules.

## Branches and PRs
- `main` is always playable. Never commit to it directly.
- Branch from the latest `main` for each piece of work, named after the work (`blockstun-tuning`, `event-ferryman`), optionally with an owner prefix (`josh/...`, `mason/...`).
- Keep branches short: a day or two. If a branch runs longer, merge `main` into it.
- Open a PR into `main` with a short description and what you tested. The other person reviews, plays and merges it.

## Before you open a PR
1. Serve the repo (`python3 -m http.server`) and check that the game loads with no console errors.
2. Run `python3 tools/lead/fullrun.py`. It must finish with `ERRORS []`.
3. If you touched content, run `node tools/cards/validate.js` and `node tools/events/validate.js`.
4. If you changed something visual, take a screenshot and actually look at it.

## Files that are generated
- Don't hand-edit `js/content/cards.js`, `js/content/enemies.js`, `js/assets.js`, `assets/enemy_*.png` or `assets/bg_*.png`. Edit their sources (see the README table) and regenerate.
- On a merge conflict in a generated file, resolve the source and regenerate. Never merge the output by hand.
- `js/assets.js` is one huge base64 line, so avoid touching it.

## Code conventions
- Plain browser JS: no modules, no build step, no external libraries, no network calls. Fonts from Google Fonts are the one exception and need fallbacks.
- `engine.js` is one big file, so keep edits there focused. Tell your collaborator when you're working in it, to avoid parallel edits.
- Screens never change run state. They call callbacks, and `run.js` owns the state.
- Content files only assign their own `CONTENT.*` keys.
- New tuning numbers go in `DEF` and get a row in the `CTRL` rack in `engine.js`, so they can be tuned live.

## Design vocabulary (Sekiro terms)
- **Guard:** hold guard to reduce damage. Each guarded hit fills your **posture** bar, and when it's full your posture breaks and you stagger.
- **Deflect:** guard pressed just before impact. You take no damage and the enemy's posture goes up.
- **Blockstun:** short after a melee hit, long after a ranged one. Each attack's `recovery` decides whether you act first.
- **Blink strike:** guard + a sword card in the enemy's row.

## Tone and art
Grim, quiet dark fantasy: ash, embers, tarnished gold. All art and writing must be original; never imitate existing games' characters, logos or lore. Pixel art is 480×270, scaled with nearest-neighbour, with ordered dithering and no anti-aliasing.
