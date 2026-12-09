# Vertical Slice: shared contract

Read this whole file before you write anything. Every agent builds against it. If you need something it doesn't define, pick the simplest thing that fits, write it down in your report, and keep going. **Don't edit files owned by another agent.**

## The game in one paragraph
A roguelike deck builder crossed with a souls-like real-time duel on a Mega Man Battle Network 3×6 grid. The player (a knight) stands on the left 3×3 (cols 0–2), the enemy on the right 3×3 (cols 3–5). Combat is real time: move on your 3×3, play cards from a 5-slot hand (they cost energy, which regenerates), parry (any telegraphed enemy attack can be parried), dodge, and drink a flask (3 charges). Holding A charges a **Focus**, which pauses the fight and opens a draft. The draft deals 6 cards from the draw pile and you pick some to fill empty hand slots. Focus unlocks 8 s into each bout. The tone is grim, quiet dark fantasy: ash, embers, tarnished gold, moonlit ruins. All art is **original**; never imitate Elden Ring, Dark Souls or any other existing IP.

## The slice we're building: one act (see "The road" below)
1. **Main menu**: New Run · History · Testing Grounds (the old sandbox).
2. **Floor 1: Oath (setup)**: choose a starter deck (Rin's Vanguard, Juno's Duelist or Kit's Brawler), then choose 1 bonus card from 3.
3. **Floor 2: Fight**: a normal, *not intimidating* first enemy (random from the normal pool).
4. **Reward** (after each won normal fight): pick **one** of 3 cards or 1 relic, or skip.
5. **Floor 3: ? (event)**: a random event with choices that modify the deck or run.
6. **Floor 4: Boss**: Ashen Revenant (the existing enemy).
7. **Run summary**: a floor-by-floor log of what happened and the result. Then back to the menu.
- Defeat at any point ends the run and goes to the summary (result `defeat`). History lists past runs (localStorage).
- A **map** screen between floors shows the 4 floors as a vertical path, StS-style, with the current node highlighted.
- HP carries between fights. Flasks refill at the start of every fight. Max HP starts at 200.

## Files and owners
```
ashen-road/   (repo root)
  index.html            lead (shell: stage, overlays, tuning rack, script tags)
  js/assets.js          lead (existing knight/revenant/tiles sprites: window.ASSET)
  js/engine.js          lead (combat, generalized from the old lab)
  js/run.js             lead (run state machine, history, glue)
  js/ui.js, css/ui.css  UI agent  → window.UI
  js/content/cards.js   cards agent → CONTENT.cards, CONTENT.starters, CONTENT.relics, CONTENT.cardIcons, CONTENT.relicIcons
  js/content/events.js  events agent → CONTENT.events
  js/content/sites.js   lead → CONTENT.sites (pedlar and campfire prose)
  js/content/enemies.js enemy agent → CONTENT.enemies, CONTENT.encounters
  assets/enemy_<id>.png enemy agent (sprite sheets)
  assets/bg_<id>.png    art agent (480×270 backgrounds) + assets/backgrounds.json manifest
  qa/                   product lead (reports, screenshots)
  tools/<agent>/        each agent's scratch scripts (keep your generators here so they can be rerun)
```
Every content file starts with `window.CONTENT=window.CONTENT||{};` and only assigns its own keys. Plain browser JS: no modules, no build step, no external libraries, no network.

The sprite pipeline that made the knight and the revenant is `tools/sprites/`. Key files in it: `px3d.py` (3D SDF raymarch → pixel art renderer), `knight3d.py`, `rev3d.py`, `rposes.py`, `ranim.py` (how the revenant was built and animated), `juno_sheet.py` (Juno: her sheet is a checkerboard JPEG, so it finds the cells, keys out the checkerboard and frame numbers, shrinks to 0.65 and snaps to one palette; it also keys her portrait off white), `kit_sheet.py` (Kit: her sheet is 2x pixel art on grey cells, so it cuts each cell back to 1x and keeps her own 16 colours; each cell is cropped tight, so frames are placed by her hips (the skirt's centre) and the bottom of her body; she is about 48 px tall, and her frame is 128 px wide for the kick arcs), `rin_sheet.py` (Rin: her fight sprite is cut from drawn 64x64 sheets in `src/` and placed with her feet on the anchor; the art is not redrawn, only breath shifts and code effects are added. `rin3d.py` and `rinanim.py` are the retired 3D attempt), `anim.py`, `scene.py` (the current backdrop, tiles and flames), `icons.py` and `px.py` (22×22 card icons), `pal.py`.

## Shared visual language
- Low-res pixel art. The game renders at **480×270** and scales up with nearest-neighbour. Hard pixels only: no anti-aliasing, no soft blur. Use ordered (Bayer 4×4) dithering for gradients, as `scene.py` does.
- Palette anchors: ink `#0b090e`, bg `#0d0b10`, panel `#16131a`, line `#2c2630` / `#4a3d33`, text `#ece6d8`, muted `#a39a8c`, gold `#e0bf62` / `#e6bb55` / `#d9a843`, ember `#ff8a2a` / `#ec6418` / `#c2501c`, blood `#86262a` / `#b8382f`, teal-steel `#5f858c`, focus mint `#c8f2e6`, heal green `#b9e07a`.
- Fonts in DOM UI: "Pixelify Sans" (headings, numbers) and Inter (body), already loaded by the page.

## Arena layout (art and enemy agents)
- Board origin x0=60, y0=137. Tile pitch 60×33, tile face 58×25. Columns 0..5, rows 0..2. Tile centre x = 60+(c+.5)*60; a sprite's **foot point** for row r is y = 137+r*33+19.
- The board covers roughly x 60–420, y 137–236. The bottom band y 238–270 holds the boss bar and fog. The top-left x 8–200, y 8–50 holds the player HUD. Backgrounds must keep these areas calm enough to read over.

## Data formats

### Cards (`CONTENT.cards[id]`)
```js
{
  id:'cleave', n:'Cleave', cost:1,            // energy cost 0..5
  dmg:80,                                     // damage per hit (0 for none)
  hits:1,                                     // optional; multi-hit, ~90 ms apart
  shape:'ahead1',                             // see shapes below
  anim:'slash',                               // knight animation: 'slash' | 'thrust' | 'cast'
  fx:'slash',                                 // effect: 'slash' | 'wide' | 'thrust' | 'beam' | 'lob' | 'burst' | 'heal' | 'ward'
  c:'#e0bf62',                                // accent colour
  area:'1 tile ahead',                        // short shape text shown on the card
  text:'',                                    // optional rules text for extra effects, keep it under ~60 chars
  heal:0, guard:0, guardMs:0, posture:0, energy:0, flask:0, step:0, vsBroken:1, exhaust:false,
  rarity:'starter'|'common'|'uncommon'|'rare'|'curse',
  unplayable:false,                           // curses: sit in the draft and in the hand, do nothing
  up:{dmg:110}                                // upgraded version: overrides merged on top. Deck entry 'cleave+' means upgraded.
}
```
Shapes (relative to the player's tile; anything off the board is dropped; the enemy occupies one tile and is hit if any listed tile matches it):
- `'ahead1'` [[1,0]] · `'ahead2'` [[1,0],[2,0]] · `'column'` the whole column one ahead · `'row'` beam along the row, hits the first enemy · `'lob3'` lands 3 ahead after 380 ms · `'lob2'` lands 2 ahead · `'self'` no target
- or an explicit `tiles:[[dc,dr],...]` array (e.g. `[[2,-1],[2,0],[2,1]]`), with `shape:'tiles'`
Extra effects (all optional, all resolve when the card is played):
- `heal`: HP restored · `guard`+`guardMs`: incoming damage reduced by `guard` (0..1) for `guardMs` · `posture`: posture added to the enemy on hit · `energy`: energy refunded on play · `flask`: +n flask charges this fight
- `step`: move ±1 column before the effect (stays on your side) · `vsBroken`: damage multiplier vs a posture-broken enemy (base game already doubles; this multiplies again) · `exhaust`: removed for the rest of the fight
Balance anchors: player max HP 200; the boss has 600 HP; a normal enemy has 260–340 HP; energy regenerates 1 per 1.5 s, max 5. Cleave (1 energy, 80, ahead1) is the baseline: 80 dmg per energy at the shortest range.

### Characters (`CONTENT.characters`, keyed by starter id)
`{id, n, title, sprite, portrait?, maxHp, flasks, perk:{n, text, mods}}`. One character per starter deck; `portrait` is a drawn image the character select shows in place of the sprite (`portraitArt:true` for a painted illustration, shown smooth; `portraitFace` is the thumbnail's focus point as CSS object-position). `sprite` is `'knight'` (the original sheet in `assets.js`) or a key in `CONTENT.charSprites`, which `tools/sprites/render_chars.py` generates along with `assets/char_<id>.png`. A character sheet holds the shared action frames plus one fixed stance's frames. A sheet may add frames the others lack: the engine checks with `hasF(name)` (Rin's `s2_land2` makes her step three beats: dash, land, land2). `KSEQ` timings are shared by every character. `perk.mods` uses the relic mod keys, plus `blockPostMult` (scales the posture a guarded hit costs). The Oath screen shows the characters only; the deck contents and the starting relic are found during play.

### Fusions (`CONTENT.fusions`)
`[[partA, partB, resultId], ...]`, unordered. In the draft the player marks one card and then a partner (C / LB+RB on each). A valid pair becomes one card, `resultId`, upgraded if either part was. Result cards have `rarity:'fusion'`; rewards, events and transforms never offer them. When a fused card is played, its two parts go back to the discard, so the deck is unchanged after the fight.

### Starter decks (`CONTENT.starters`, an array: Vanguard (Rin), Duelist (Juno), Brawler (Kit))
```js
{ id:'vanguard', n:'Vanguard', blurb:'Close-range steel. Hits hard if you stand your ground.', deck:['cleave','cleave',...], relic:'oath_ring'|null, c:'#e0bf62' }
```
Each starter has about 10 cards (8–12). `CONTENT.bonusPool` is an array of card ids offered on floor 1 (3 are drawn at random).

### Relics (`CONTENT.relics[id]`)
```js
{ id:'ember_locket', n:'Ember Locket', text:'Start each fight with 1 more energy.', rarity:'common'|'uncommon'|'rare'|'boss', mods:{energyStart:1} }
```
`mods` keys the engine understands (values add, except `*Mult` keys, which multiply):
`maxHp, flasks, flaskHeal, energyStart, energyMax, regenMult` (<1 is faster), `parryWin` (+ms), `postGain`, `breakMs`, `boutMs` (± ms), `dmgMult, winHeal` (heal after winning a fight), `parryEnergy` (energy on a successful parry), `parryHeal, dodgeCd` (± ms), `dealt` (+ cards dealt per draft, base 6), `guardStart` (a guard 0..1 for the first 5 s of each fight).

### Icons
`CONTENT.cardMinis[id]` (generated by `tools/cards/build.py` from each icon) is a highly simplified 14×14 version: 4 flat colours with a dark outline. In fights the hand shows as a stack of these above the knight's head; the front one is the selected card.
`CONTENT.cardIcons[id]` and `CONTENT.relicIcons[id]` are `data:image/png;base64,...` URIs, 22×22 pixel art (relics may be 16×16 or 22×22), drawn in the `icons.py` / `px.py` style. Every card and relic needs one.

### Enemies (`CONTENT.enemies[id]`)
```js
{
  id:'hollow', name:'Hollow Squire', hp:300, tier:'normal'|'boss',
  sheet:'assets/enemy_hollow.png', w:120, h:110, ax:58, foot:102, cols:8,   // frame size, anchor x, foot y, frames per sheet row
  frames:['idle0',...],                                                      // frame names in sheet order (row-major)
  anim:{
    idle:{frames:['idle0','idle1',...], ms:200},
    wind:['wind1','wind2','windhold'],      // default wind-up: frame 0 for 100 ms, frame 1 until 220 ms, then alternates 1 and 2
    strike:[['strike1',70],['strike2',110],['strike3',60],['rec',150]],   // default strike sequence (plays once the telegraph lands)
    hurt:['hurt','hurt_rec'],               // heavy, light
    broken:['kneel_in','kneel','kneel2'],   // posture break / death pose
    move:null                               // optional frame shown while sliding between tiles
  },
  move:{every:[800,1700], ms:130},          // or null to stay still
  gap:[1900,3400],                          // ms between attacks (random in range)
  postureMult:1,                            // multiplies posture gained from parries
  breakMs:2000,
  attacks:[
    { id:'chop', name:'Chop', w:3, pattern:'target', windup:780, dmg:20, parryable:true, kind:'physical',
      fx:'slash'|'flame'|'shock'|'thrust', anim:{wind:[...], strike:[...]},   // anim optional: override the defaults
      repeat:{n:2, gap:260} },               // optional follow-up hits of the same pattern
  ],
  phase2:{at:.5, gapMult:.8, banner:'The revenant burns brighter', attacks:[...]}  // optional; attacks are added at 50% HP
}
```
Reach and recovery (added after the review): `range:'melee'|'ranged'` (default: melee if fx is slash/thrust, else ranged). A guarded melee hit locks the player for a short blockstun (~120 ms), a guarded ranged hit for a long one (~450 ms); `blockstun` (ms) overrides it per attack. `recovery` (ms) is the minimum time the enemy stays committed after the hit lands; if it outlasts the player's blockstun, the player acts first.
Pattern `'blink'`: telegraphs the player's tile, then the enemy teleports to the tile in front of it (one column toward the enemy side, which may be on the player's side), strikes, and blinks home when its recovery ends.
Attack patterns (always tiles on the player's 3×3, cols 0..2):
`'target'` (the player's tile when the telegraph starts) · `'enemyRow'` (the enemy's row, all 3 player columns) · `'playerRow'` · `'playerCol'` · `'cross'` (target + orthogonal neighbours) · `'around'` (target + 8 neighbours) · `'random3'` / `'random4'` (n random tiles) · `'checker'` (alternating tiles) · `'col0'` / `'col1'` / `'col2'` · `'front'` (col 2, all rows) · or an explicit `tiles:[[c,r],...]`.
`CONTENT.encounters = { normal:['hollow',...], elite:['captain'], boss:['revenant'] }`. `tier:'elite'` enemies fight at their own numbers; elite nodes use them.

#### Battle Network-style attack options (added with the encounter retune)
- `pattern:'wave'` + `travel` (ms per panel): a shockwave runs down a row from your front column (col 2) to the back (col 0). The front panel lands at `windup` and each panel after it `travel` ms later. `row:'player'` aims it at your row; otherwise it runs along the enemy's row.
- `seek:true`: before the wind-up the enemy steps into your row (rack: `seek`). Use it on `wave` and `enemyRow` attacks.
- `aligned:true`: the attack is only picked while you share the enemy's row.
- `then:{...attack, gap}`: a follow-up attack (any pattern) telegraphed `gap` ms after this one lands. It aims at wherever you are then. It can chain further.
- `guard:false`: guarding doesn't help. With `parryable:false` too, the telegraph is red-and-white and the only answers are stepping out or a dodge roll.
- `leave:{k:'crack'|'hole'|'fire', ms}`: the hit panels on your side change. A **crack** breaks into a hole when you step off it. A **hole** can't be entered. A **fire** panel burns for `rack.fireTick` every 0.5 s, unguardable. There are never more than four broken panels at once. A panel you're standing on cracks rather than holes. All of them mend after `ms` (rack: `holeMs`, `crackMs`). All panels mend at the start of each fight.
- Enemy-level `punish` (ms): raising a flask shortens its next attack's wait to this (rack: `punish`).
- The fight config takes `enemyHpMult` and `enemyDmgMult` (elites, ascension). Rack `enemyDmg` multiplies every hit.
- `node tools/enemy/fairness.js` checks every attack against BN6 movement: a 250 ms reaction, then 50 ms to the hitbox switch and 218 ms per further step. It prints the dodge margin for each attack and fails on any attack that can't be stepped out of, deflected, guarded or rolled through.
The revenant entry (reusing the old sheet in `window.ASSET.rev`) is written by the **lead** in engine.js; enemy agents don't redefine it.

### Events (`CONTENT.events[id]`)
```js
{
  id:'drowned_chapel', title:'The Drowned Chapel', bg:'shrine',          // bg = a key in assets/backgrounds.json
  body:'Two or three short paragraphs of prose. Second person, present tense. \n\n separates paragraphs.',
  choices:[
    { label:'Kneel at the font', hint:'Lose 20 HP. Upgrade a card.', req:{minHp:21},     // hint = plain outcome text shown on the button
      ops:[{op:'hp',n:-20},{op:'upgrade',pick:true}], result:'Short text shown after choosing.' },
    { label:'Leave', ops:[], result:'...' }
  ]
}
```
Ops (the lead's run.js executes them in order):
`{op:'hp',n}` (+heal / −damage, never below 1) · `{op:'maxHp',n}` · `{op:'addCard',id}` · `{op:'addCard',pool:'common'|'uncommon'|'rare'|'curse'}` (random by rarity) ·
`{op:'removeCard',pick:true}` / `{op:'removeCard',random:true}` · `{op:'upgrade',pick:true}` / `{op:'upgrade',random:true}` / `{op:'upgrade',all:'cleave'}` ·
`{op:'transform',pick:true}` (replace with a random non-starter, non-curse card) · `{op:'duplicate',pick:true}` · `{op:'relic',id}` / `{op:'relic',pool:'common'}` ·
`{op:'flasks',n}` (permanent extra flask charges, +/-) · `{op:'chance',p:.5,then:[ops],else:[ops],thenText:'',elseText:''}` · `{op:'fight',enemy:id}` (optional: starts a fight; rewards as normal).
`req` keys: `minHp`, `hasCard` (card id), `minDeck` (deck size). A choice whose req fails is shown disabled with the reason.

### Backgrounds (`assets/backgrounds.json`)
```json
{ "menu":"assets/bg_menu.png", "map":"assets/bg_map.png", "shrine":"assets/bg_shrine.png", "road":"assets/bg_road.png", ... }
```
Arena backgrounds (`road`, and any others) are drawn under the board in combat, so they follow the arena layout above and leave the board area as ground. The engine still draws the tiles, braziers (optional per encounter) and fog over them. Menu and event backgrounds sit behind DOM panels, so a darker centre band or vignette helps.

## UI API (`window.UI`, built by the UI agent)
The stage is `<div class="fig" id="fig">` (16:9, contains the game canvas). The UI agent renders screens into `<div id="screen" class="screen" hidden></div>`, an absolutely positioned overlay inside `.fig` that the lead adds. Screens are DOM, styled by `css/ui.css`, pixel-styled to match the game. They must work at the stage's real size (roughly 640–1100 px wide) and below 700 px wide too.
```js
UI.init({root:document.getElementById('screen'), content:CONTENT, backgrounds:{...}})
UI.show(name, props)   // replaces the current screen
UI.hide()
UI.input(action)       // the lead forwards every input while a screen is open; return true if handled
UI.card(id, opts)      // returns an HTML string for one card (deck entry ids may end in '+'); reused by the lead
```
Input actions forwarded by the lead: `'up','down','left','right','use','flask','dodge','go','pause','prev','next'`.
Keyboard: arrows/WASD move, Space/J = `use`, F = `flask`, L = `dodge`, Enter = `go`, Esc/P = `pause`. Xbox: D-pad/stick, A = `flask`, B = `dodge`, X = `use`, Menu = `pause`.
**Confirm** = `use`, `flask` or `go`. **Back** = `dodge` (also `pause` on sub-screens). Every screen must also work with the mouse (click) and touch. A visible focus ring (`#c8f2e6`) follows keyboard/pad focus.

Screens and props (callbacks are how a screen reports back; it never mutates run state itself):
- `'menu'` `{onNewRun, onHistory, onLab, onSettings, hasHistory}`: Settings sits bottom right.
- `'settings'` `{focus, onControls, onBack}`: a list of settings pages (only Controls so far).
- `'controls'` `{controls: Engine.controls, onBack}`: rebinding, see "Controls (rebinding)" below.
- `'history'` `{runs:[RunRecord...], onBack}`: newest first; each row shows the date, starter, floors cleared, result and the killer/boss; it expands to show the floor log.
- `'oath'` `{starters, bonusIds:[3 ids], onConfirm({starterId, bonusId|null}), onBack}`: step 1 pick a starter (show its deck as a compact list and its relic), step 2 pick a bonus card (or skip).
- `'map'` `{floors:[{type:'oath'|'fight'|'event'|'boss', label, state:'done'|'current'|'locked'}], run, onEnter}`: a vertical path, bottom to top. Shows run HP, deck size and relics. Confirm enters the current floor. Includes a "Deck" button that opens a deck viewer (read only).
- `'reward'` `{cards:[3 ids], relic:id|null, run, onPick({type:'card'|'relic', id}|null)}`: pick one or skip.
- `'event'` `{event, run, canChoose(choice)->{ok, why}, onChoose(index)}`, then `UI.show('eventResult', {event, text, onContinue})`.
- `'cardPick'` `{title, prompt, deck:[entry ids], filter?(entry)->bool, preview?(entry)->entry (shows before→after for upgrades), onPick(index|null), cancellable}`: used by remove, upgrade, transform and duplicate.
- `'summary'` `{run:RunRecord, onDone}`: a victory or defeat banner, then floor-by-floor rows (icon, floor name, what happened, HP after), final deck and relics, time, stats. Continue → menu.

RunRecord (written by run.js, stored in localStorage `gridSlice.history.v1`):
```js
{ id, startedAt, endedAt, result:'victory'|'defeat'|'abandoned', starter:'vanguard', hp, maxHp,
  deck:['cleave','cleave+',...], relics:['ember_locket'], floorsCleared:3, killedBy:'Ashen Revenant'|null,
  log:[{floor:1, type:'oath', title:'Oath', text:'Chose Vanguard. Took Ember Bolt.', hpAfter:200}, ...],
  stats:{parries, damageDealt, damageTaken, flasksUsed, cardsPlayed, timeMs} }
```
Run object (`run`) passed to screens: `{hp, maxHp, deck, relics, floor, flasks, starter}`.

## Quality bar
- Test your own output before reporting. Render previews and actually look at them (the Read tool shows images). For JS, load it in headless Chromium (Playwright for Python is installed: `from playwright.sync_api import sync_playwright`) and check for console errors.
- In your final report: the files you wrote, every content id, anything in this contract you couldn't follow or had to extend, and known issues. Keep it short.

## Top bar, deck and map viewers (`js/deckview.js`)
- The bar: HP bar and flask (charges shown inside the flask) on the left; relics, map icon (when `floors` is set) and the card-back deck icon on the right. No other text.
- `DeckView.set({deck, relics, floors, hp, maxHp, flasks, force})`: `floors` is the map screen's list (`{type,label,state}`); with `force` and no `floors`, the previous floors are kept. `run.js` calls it on every screen and before each fight; `Engine.startLab` calls it with the lab deck.
- `DeckView.tick(visible, live)`: called by the engine every frame; in combat `live` is `{hp, maxHp, flasks}` so the bar shows current values. The bar shows out of combat while a run has a deck (and on screens that pass `force:true`: the Parting Gift with the chosen starter deck, and the run summary), and in combat only while paused or during a Focus draft. Never mid-fight.
- `DeckView.show('deck'|'map')` / `DeckView.close()` / `DeckView.open` / `DeckView.view` / `DeckView.input(action)`. While open it takes all input (`press()` routes to it first) and the fight stays frozen.
- `deck` action (`V`, pad View): opens the deck, then the map, then closes. `map` action (`M`) opens the map. Clicking an icon opens that viewer; clicking it again closes it.
- Bar focus: on the map and the card reward screen, `info` (Y / I) calls `DeckView.focusBar()`, which starts on the deck icon. Left/right move between the flask, relics, map and deck; landing on the flask or a relic shows its info below it (mouse hover does the same); A/Space on the map or deck opens that viewer; B, Y or down returns focus to the road. `DeckView.active` is true while a viewer is open or the bar is focused, and `press()` routes input to it.
- `CardInfo.mini(entry, anchorEl)`: the demo alone, small, under a card. Takes no input (`CardInfo.open` stays false); `CardInfo.mini(null)` hides it. The reward screen shows it for the focused card.

## The road, gold, pedlar and campfire
- Floors: see "The road" below for the branching map. Node types: oath, fight, elite, event, shop, camp, boss. Backgrounds `bg_shop.png`, `bg_camp.png` (tools/art/bg_shop.py, bg_camp.py).
- Gold: `run.gold`, starts at `goldStart`; every won fight except the boss pays `goldFight` ± 5. Shown in the top bar (coin + number; a +N/−N pops off it when it changes). `DeckView.set` takes `gold`.
- Pedlar: three cards (rolled like rewards), one relic, and a one-time card removal. Prices from `priceCommon` / `priceUncommon` / `priceRare` / `priceRelic` / `priceRemove`. Stock is kept while you stay on the floor; buying re-shows the shop with that slot sold. `show('shop', {site, items, gold, focus, again, canRemove, onBuy(i), onLeave})`; items are `{kind:'card'|'relic'|'remove', id, price, sold}`.
- Campfire: shown with the event screens. You make one choice:
  - **Rest** heals `restPct`% of max HP and refills flasks.
  - **Smith** upgrades one card you pick. Backing out of the picker returns you to the fire without using up the choice. Smith is disabled when no card can be upgraded.
  - **Dig** always finds something: `digRelic`% of the time a relic, otherwise a pick of three cards ("Unearthed": the reward screen with `title`, `bg` and no relic).

  Attune is free, before and after the choice. After it, you can Attune or Move on.
- All of those numbers are in DEF and the "Road" section of the tuning rack.
- `CONTENT.sites`: `{shop:{title,bg,label,removeName}, campfire:{title,bg,label,body,rest:{label,result},smith:{label,title,result},dig:{label,relic,cards},after,leave:{label},attune:{label,title}}}`.

## Poker suits, values and hands (`js/poker.js`)
- Deck entries carry a per-copy suit and value: `'<id>[+][@<value><suit>|@W][#n]'`, e.g. `'cleave@7s'`, `'cleave+@12h'` (upgraded queen of hearts), `'second_wind@W'` (wild). Values 2–14 (J=11 … A=14), suits `s h d c`. Fused cards in the draft keep their first part's tag: `'ember_blade@7s#3'`.
- Always parse entries with `Poker.parse(e)` → `{id, up, tag, fuse, rank, suit, wild}`; `Poker.baseId`, `Poker.isUp`, `Poker.upgrade(e)` (adds the '+' in the right place), `Poker.strip(e)` (id + '+'). Never test `endsWith('+')` or append '+' by hand.
- `Poker.ensure(e)` gives an untagged entry its own random suit and value (or `@W` for cards with `wild:true`). run.js tags the deck on every screen and before each fight; rewards, the gift and the pedlar's cards are tagged when they're rolled, so you see a card's suit before you take it. The engine tags anything untagged when a fight starts (the lab deck rolls new tags each time).
- Wild cards (`wild:true` in cards.src.js): Steady Breath, Second Wind, Ashen Draught. A wild counts as any suit and value.
- Draft rule (rack: Poker hands → `poker`): the cards picked together must make a hand, exactly, with no kickers: one card (high card), pair, three of a kind, two pair or four of a kind (4 cards), straight, flush, full house, straight flush or five of a kind (5 cards; ace high or low). A card can be picked only if the picks can still grow into a hand with cards in the draft (`Poker.feasible`); Fight is refused on a half-built hand. Cards already held from earlier bouts don't count.
- Bonus (rack `pokerBonus`, a scale): `Poker.HANDS[key].b` × scale added to card damage for the bout: pair 5%, two pair 10%, trips 15%, straight 20%, flush 22%, full house 30%, quads 40%, straight flush 50%, five of a kind 60%.

## Energy (switched off for now)
- Rack `energyOn` (default off). Off: playing a card costs nothing, no cost is shown on any card face (`body[data-energy=off]` hides `.cost`, `.ui-cost`, `.ui-mc`, `.cinfo-cost` and the hand-stack cost badge), the energy bar under the stage is hidden, and `energy` card effects do nothing. The cost field stays in the data so it can come back.
- Cards and relics that only worked through energy were changed: Steady Breath is "Step back." (upgrade adds a short guard); Second Wind is "Clear your posture. Exhaust." (new card key `calm:true`: resets the player's posture); Ember Locket +15 max HP; Emberheart +15% card damage; Black Censer +15 posture per deflect; Revenant's Cinder +25% card damage, −25 max HP; Maren's perk Kindled +10% card damage.

## Card animations (`tools/sprites/kanim3.py`)
- Each card animation is a full sequence: anticipation, strike (slash smear arc, thrust speed lines, cast ember at the blade's point), held follow-through, and three recovery frames that ease back into the stance with a small settle.
  - Shared frames: `sl_wind sl_hi sl_mid sl_lo sl_follow sl_hold`, `th_wind th_push th_ext th_hold th_hold2`, `cs_gather cs_up cs_peak cs_fw cs_fw2`.
  - Per stance: `s<i>_sl_rec1..3`, `s<i>_th_rec1..3`, `s<i>_cs_rec1..3`.
  - Timings are in `KSEQ` in engine.js (and `kanim3.SEQ`; keep them in step). Slash and thrust run about 0.4 s, cast about 0.45 s.
- `STRIKE` (engine.js) is when the blade connects: slash 55 ms, thrust 60 ms, cast 95 ms. With the rack's `hitOnStrike` on (the default), a card's hit lands then instead of on the press.
- Recovery frames give way to moving, guarding, dodging, drinking and focus, so you never wait on them. The player can act again after `recovery` (180 ms) as before.
- All three characters, Edric included, now draw from `assets/char_<id>.png` (indexed PNGs). Edric's sheet holds all ten stances for the Testing Grounds. `ASSET.knight` in assets.js is only the fallback while a sheet loads, and the engine maps new frame names onto its old 3-pose set (`oldName`).
- The card info popup plays the same sequence, timed so the strike lands on the demo's hit.

## Flasks carry over (rack `flaskCarry`, on by default)
- A run's flask capacity is 3 + `run.flasks` (character and event bonuses) + relic `flasks` mods. `run.flaskNow` is what's left in them (`null` means full).
- Fights start with what's left (`startFight({flasksNow})`) and hand back what remains (`out.flasks`, capped at capacity, so Ashen Draught's extra charge is for that fight only).
- Resting at a campfire heals and refills the flasks. Event `flasks` ops change the capacity and the current charges together.
- Off: flasks refill at the start of every fight, as before. The Testing Grounds always refill.

## Levels and attributes
- `CONTENT.attributes` (characters.js) lists six attributes: Vigor, Resolve, Might, Kindling, Grace and Devotion. Each character has base `attrs`, where 10 is neutral.
- `CONTENT.attrMods(attrs)` turns attributes into fight mods:
  - Might → `meleeMult` (+4%/pt on slash and thrust cards);
  - Kindling → `castMult` (+5%/pt on cast cards);
  - Grace → `parryWin` (+6 ms/pt);
  - Devotion → `flaskHeal` (+5/pt);
  - Resolve → `blockPostMult` (−4%/pt, floor 0.4).
  Vigor is max HP: +10 per point, applied to `run.maxHp` when spent. Characters' `maxHp` = 100 + 10 × Vigor.
- run.js merges these with the character's perk mods (`fightMods()`) for every fight.
- You level up after every floor you finish (`next()`): `run.level` +1 and `run.points` + rack `pointsPerLevel`. The map plays a "Level up" flourish (`show('map', {levelUp:{from,to,pts}})`) with `Engine.sfx('level')`.
- Points are spent at a campfire through **Attune**, which opens `show('attrs', {...})`. It's free and offered both before and after the Rest/Dig choice. Unspent points carry over.
- The top bar shows a level badge with unspent points. Its info box lists the attributes.
- The event screen takes an optional `aside: {label, badge, pts, onPick}`. It's a side action shown apart from the choices, right-aligned above them behind a dashed rule. The campfire uses it for Attune, so Rest or Dig reads as the one choice. The campfire choices have no hint text.

## Movement: Battle Network 6 timing (style `bn`, the default)
Taken from the BN6 Falzar disassembly (dism-exe/bn6f): `sub_80EB04C` and its phase handlers, asm31.s:108006–108215.
- A step starts on the frame the direction is pressed. The hitbox stays on the old panel for `moveOut` (50 ms, 3 frames), then moves to the new panel. The player lands for `moveIn` (84 ms, 5 frames), then stands locked for `moveEnd` (84 ms, 5 frames). That's 218 ms (13 frames) per step.
- No card or other action can start during a step (`canAct()` is false while `P.mv` is set). A direction tapped during a step is dropped, not buffered. A held direction starts the next step on the frame the lock ends, so holding moves one panel every 13 frames.
- Sprite: `dash` during the wind-up, `land` while arriving, then idle.
- The rack has the three times and the old `tween` and `snap` styles. Settings saved before this change move to `bn` once (`movev: 2`).

## The road: a branching act map (`js/run.js` `genMap`)
- Eleven rows, left to right: the Oath, then nine rows of 2–4 nodes each, then the boss. Row 1 is always fights and the row before the boss is always campfires. The other rows are weighted mixes of fight, elite, event, pedlar and campfire (`ROW_TYPES`). Every map has at least one pedlar and one elite.
- Edges come from a monotone staircase between each pair of rows, so they never cross and every node has a way in and a way out. A pedlar, elite or campfire never leads straight into another of the same type.
- Run state:
  - `run.map = {rows:[[{id,row,lane,type,next:[ids]}]]}`
  - `run.node` is the node you're at;
  - `run.path` lists the nodes you've taken;
  - `run.floor` is the row;
  - `run.choosing` is true while the map is waiting for a choice.
- `mapView()` is what the UI and DeckView get: the same rows, each node with a `state` of `done`, `here`, `current` (a choice), `passed` or `locked`. `UI.show('map',{map, run, levelUp, onEnter:id})`.
- **Elite** nodes fight `CONTENT.encounters.elite` (enemies with `tier:'elite'`; the first is the Cindermarch Captain). If there's none, a normal enemy stands in with ×1.5 HP and ×1.25 damage. Elites pay 1.6× gold and always offer an uncommon or rare relic.

## The bloodstain (souls)
- When you die, the gold you carried stays on the floor (map row) where you fell, in `localStorage['gridSlice.bloodstain.v1'] = {gold, row, enemy, at}`.
- The next run marks a random node on that row with a pulsing red blot. Map tooltip: "Your bloodstain lies here". Clearing that node gives the gold back, logs a `stain` entry ("Bloodstain") and shows a notice on the map.
- If you die before you take it back, it's gone, and your new death leaves the new stain. A run that ends any other way (victory, abandoning) leaves an unrecovered stain where it was.
- The summary shows "Gold left where you fell". The history record has `lostGold`.

## Save and resume
- The run is saved to `localStorage['gridSlice.run.v1']` at three points: on the map, when you enter a floor, and before a fight's reward. It's cleared when the run ends.
- The menu shows **Continue** with the floor, HP and ascension.
  - From the map, you resume on the map.
  - From a reward, you resume at the reward.
  - Mid-floor (in a fight, an event, the pedlar or a campfire), you start that floor over.
- **New Run** over a saved run files the saved one in history as abandoned.

## Ascension
- Tiers unlock one at a time. Winning at your highest unlocked tier unlocks the next, up to 5. `localStorage['gridSlice.ascension.v1'] = {unlocked, pick}`.
- Once any tier is unlocked, the menu shows an Ascension item. Pressing it cycles through off, 1, 2 and up to your highest unlocked tier.
- Effects stack:
  1. Enemies deal 15% more damage.
  2. Enemies have 15% more HP.
  3. You start with one fewer flask charge.
  4. Resting heals a third less.
  5. Elites and the Revenant hit 20% harder still.
- `run.asc` is shown in the map header and the summary. History records `asc` and `ascUnlocked`.

## Event ops added
- `{op:'gold',n}`: gain or lose gold (never below 0).
- `req.minGold`: the choice needs that much gold.
- The validator allows up to 2 events with a `fight` op.

## Controls (rebinding)
- Fight controls are rebindable from **Settings → Controls**. Saved in `localStorage['gridSlice.controls.v1'] = {kb:{action:[code,...]}, pad:{action:[button,...]}}`, up to 2 per action and device. Keyboard entries are `KeyboardEvent.code` strings plus `Mouse0`–`Mouse4` and `WheelUp`/`WheelDown`; pad entries are standard-mapping button indexes. A key or button belongs to one action at a time: binding it again moves it.
- Bindings apply **only in a fight**. Screens, the pause menu, the Focus draft, card info and the deck viewer always use the standard map (the actions above under UI API), so a bad binding can't lock anyone out of a menu. In a fight, `Esc` and the pad's Menu button still pause if they aren't bound to anything else; the left stick always moves; `N` (skip fight, testing) is fixed.
- Mouse bindings only fire on the stage (`#fig`). Clicking cards in the hand and right-click card info on the hand are unchanged.
- `Engine.controls`: `actions` ([{id,label}]), `get(dev)`, `defaults(dev)`, `bind(dev, action, slot, value|'clear')` → the action it took the input from (or null), `reset(dev?)`, `capture(dev, cb)` (the next key/mouse/wheel or pad button goes to `cb` instead of the game; Esc → `cb(null)`, Backspace/Delete → `cb('clear')`, 6 s timeout → `cb(null)`), `cancel()`, `capturing`, `keyName(code)`, `padName(i)`, `padConnected`.
- The in-fight legend under the stage is written from the bindings.
