# The Ashen Road, HD-2D: design spec

The game is HD-2D: a 3D world with 2D pixel-art characters in it, in the spirit of Octopath Traveler and Final Fantasy Resonance. This spec began as the plan for rebuilding the old 2D game that way. It lists every system that carried over, what was dropped, and how the build is put together. The rebuild is done (stage 5 below), and this is now the design reference for the game's rules and numbers. Data formats and module APIs are in `CONTRACT.md`.

**The rule for the rebuild was: port the design, not the code.** The old build was a reference for how things behave and for exact numbers. The new build was written fresh, and its engine, rendering, file layout and data formats are designed for HD-2D.

The old 2D build is kept on the `archive/v1-2d` branch (commit `b349a43`).

---

## 1. What changes

| | Old build | HD-2D build |
|---|---|---|
| World | flat 2D canvas, painted backgrounds | a real 3D stage (the ash road), low-poly and textured in dithered pixel art |
| Characters | Rin, Juno, Kit, the knight | **Kit only** |
| Enemies | six sprite sheets plus the Revenant | **variants of Kit** (section 5) |
| Light | baked into the art | real lights (braziers, embers, moon), bloom, shadows, tilt-shift depth of field |
| Camera | fixed | low and side-on, as now, with small moves on big moments |
| Engine | `engine.js`, one 2D canvas file | new modules built on three.js |
| Screens | DOM screens over the canvas | the same layouts and flow, restyled |

**Dropped:** Rin, Juno, the knight (Edric) and his ten stances, the stance picker, the six enemy sheets and the Revenant's sheet, the painted backgrounds, portraits, the 3D-to-pixel sprite pipeline (`tools/sprites/`, `tools/enemy/`, `tools/art/`), and the old engine. They all stay reachable at `v1-2d`.

**Kept:** every system in sections 3 and 4, as it plays today.

---

## 2. The look

- **Stages:** a run is three acts, each on its own stage (`content/acts.js`), with the same cards and rules throughout:
  - **Neon city** (act 1): a wet street at night in the rain, built for what the fight camera sees.
    - The board: steel deck plating with cyan seams on the player's side and magenta on the enemy's, between two neon light pylons in the same colours.
    - Behind it: a kerb, then a two-lane street where hover cars glide, steam rising from a grate, a parked hover-bike and a street sign with a lit arrow.
    - Across the street: a row of shopfronts (a ramen shop with its curtain and red lanterns, a pharmacy with its green cross, a store, an arcade, a bar, a shuttered shop) with glyph signs that stutter now and then. Behind them, a railway on a viaduct where a train passes.
    - Left: vending machines. Right: a bus shelter with a lit ad.
    - Every light lies in shimmering streaks on the wet asphalt, and a zebra crossing runs in front of the board.
    - Its own look: a light tilt-shift, a longer depth of field, and a cold grade with magenta in the shadows.
  - **Feudal Japan** (act 2): a shrine garden in autumn at the blue hour, built for what the fight camera sees.
    - Around the board: stone pavers in raked gravel, with fern-and-stone corners in front. Lit stone lanterns stand either side.
    - Behind it: a stepping-stone path to a shrine hall. Its paper screens glow, red paper lanterns sway under the eave, and a sacred rope hangs over the open door.
    - Left: a stone basin with a bamboo spout, and a tunnel of small torii receding into the trees.
    - Right: a koi pond with lily pads and a small lantern whose light lies on the water, beside a stand of bamboo.
    - Maples in red, orange and gold frame the corners and fade into layered, drifting mist. Light shafts slant through, and leaves fall.
    - Its own look: a tilt-shift band across the board, a longer depth of field so the hall reads, and a blue-hour grade.
  - **Castle** (act 3): a courtyard at night in heavy snow, built for what the fight camera sees.
    - The wall: the curtain wall's gatehouse stands open, its portcullis raised, with firelight deep in the passage. Arrow slits glow, red banners hang low, torches burn on the wall and on stands by the board, and icicles hang under the coping.
    - The yard: a snow-capped well with a bucket, a straw training dummy and a weapon rack, a market stall under a snowy awning lit by its lantern, a brazier, barrels and crates.
    - Around it: snowy firs at either side, fence posts with a sagging rope in the foreground corners, footprints across the snow, and low drifting snow-mist.
    - The board: cut stone, frosted at the edges, on a trodden path.
    - Its own look: tilt-shift and a moonlit blue grade.
  - Between acts: the boss's spoils (an elite's), a heal (Tuning → Acts), full flasks, a level, and a new road. Enemies grow stronger each act.
- **The ash road** (kept as an extra, in the Testing Grounds): a cracked stone road through grey ash fields, with dead trees, a broken waystone, two braziers and distant ruins against a dusk sky. Embers and ash drift through the air. The 3×6 board is laid into the road as worn flagstones: the player's 3×3 on the left, the enemy's on the right, with a visible seam between the halves.
- **Matching the sprite:** every surface is textured in hard-pixel art with ordered dithering, at a texel size close to Kit's own pixels, so the world and the sprite read as one piece. This is the main lesson from Octopath. The one thing to avoid is realistic 3D with sprites pasted on top.
- **Rendering:** the scene renders to a low-resolution buffer (about 640×360) and is scaled up with nearest-neighbour, so sprites and textures keep crisp pixels. Lighting, bloom and depth of field run inside that buffer: soft light, hard pixels.
- **Kit:** her sprite stands on a flat card that always faces the camera. It catches the scene's light, casts a soft shadow on the road, and is drawn at an integer scale so her pixels stay square.
- **Camera:** low and side-on, slightly raised, framing the whole board. It pushes in briefly on a posture break, a blink strike, a phase 2 and the boss's entrance, and it shakes on heavy hits.
- **Palette and tone:** grim, quiet dark fantasy. Ash greys, ember oranges, tarnished gold, cold moonlight. Kit's colours stay as drawn, and the world is lit darkly around her.
- **Telegraphs and hazards** are drawn on the flagstones themselves: glowing tile outlines that fill as an attack winds up, cracks as decals, holes as missing stones, fire as real flame with light.

---

## 3. Combat: everything carries over

All numbers below are today's defaults. They stay live-tunable in the new tuning rack (section 4).

### Board and movement
- A 3×6 grid. The player moves on columns 0–2, the enemy on columns 3–5, three rows each.
- Battle Network 6 timing. A step starts on the frame you press: the hitbox leaves the old panel after 50 ms, the player lands for 84 ms, then stands locked for 84 ms (218 ms per step). Nothing else can start during a step. A tap during a step is dropped, not buffered, and a held direction steps again the moment the lock ends.
- Kit's step uses her leap, land and rise frames.

### Cards and the hand
- A 5-slot hand. Selecting a card and playing it are separate inputs, and the number keys play a slot directly. The selected card shows over Kit's head. There's no row of hand cards under the stage.
- **Full screen** fills the screen edge to edge on any shape of screen. A wider or taller screen shows a little more of the stage at the sides or above and below, and pixel art stays the same size.
- Every card has a **shape** (the tiles it hits): 1 ahead, 2 ahead, the column ahead, a beam along the row, a lob landing 2 or 3 ahead after 380 ms, self, or an explicit tile list.
- **Effects:** damage, several hits about 90 ms apart, heal, a timed guard, posture added to the enemy, a step of ±1 column before the effect, a multiplier against a broken foe, exhaust (gone for the rest of the fight), +1 flask charge, clearing your posture.
- **Hit timing:** a card connects on its animation's strike frame (slash 55 ms, thrust 60 ms, cast 95 ms). Its recovery gives way at once to moving, guarding, dodging, drinking and Focus, and the player can act again after 180 ms.
- **Upgrades** (`+`): each card has an upgraded version.
- **Energy:** cards keep their costs (0–5), but energy stays switched off by default. When it's on, energy regenerates 1 per 1.5 s up to 5.
- **Kit's moves:** slash cards play her spin kick, thrust cards her palm strike, and cast cards her rising strike.
- **Shots, waves and panel tricks** (after Battle Network's chips):
  - **Cannon** and **Gatling Gun** shoot down the row and hit the first enemy in it. Gatling Gun fires six shots, 90 ms apart, each hitting wherever the enemy is then.
  - **Grenade** lands 3 panels ahead after a short delay, like Fire Pot.
  - **Sonic Wave** runs along the ground from the panel in front of Kit to the end of the row, one panel per `waveMs` (90 ms). It hits the enemy if it's on the panel the wave reaches. A hole stops it.
  - **Wood Strike** hits the enemy's back column (all three rows) from behind, wherever Kit stands.
  - **Dash** sends Kit down her row to the end (or just short of an enemy at the back), hitting the enemy if it's in that row. She's back where she started `dashMs` (320 ms) later.
  - **Panel Steal** makes the enemy's front column Kit's for 10 s (15 s upgraded). An enemy standing on it is shoved back a column. She can step onto it, and the enemy's attacks reach it. When it ends the column goes back, and Kit steps back with it if she's on it.
  - **Enemies use panels too.** The Keybearer's **Seize the Gate** is telegraphed on Kit's front column. When it lands, that column is the enemy's for 8 s: Kit is pushed back off it, and the enemy may step onto it. The Sapper's **Tear and Hurl** steps into her row and tears up a panel on its side as the telegraph starts. The panel is the one in front of it, or the one it stands on, which cracks. It throws the panel down her row when the attack lands.
  - **Steals cancel each other.** A Panel Steal first wins back a column the enemy holds, and Seize the Gate first wins back a column Kit holds. Whoever is left on the wrong side of the border steps back.
  - **Crack** breaks the panel in front of Kit, on either side, for 4 s (cracks it if an enemy stands there). It throws the panel down the row, and the panel hits the first enemy in it. Enemies don't step into holes.

### Focus and the draft
- The flask button drinks. Holding the **Focus** button (its own button: G, or Y on a pad) charges Focus, which unlocks 8 s into each bout.
- **Focus stops time.** While it charges, the whole fight slows (Kit, the enemy, shots, panels and the stage alike) and the colour drains from the picture. After 1.2 s of holding, time stops: that stop is the draft. How it slows is `focusCurve`; how grey it gets is `focusGrey`.
- Let go before the stop and the charge drains away over 0.4 s (`focusDrainMs`), time speeding back up. Hold again to pick up from where it is.
- Focus pauses the fight and deals 5 cards from the draw pile (`draftDeal`; Seer's Lens adds 1). You pick cards to fill empty hand slots, then press Fight. Cards you don't pick stay in the draft, and the next Focus only deals into the empty places. There's no panel: the cards are held in a loose fan in the middle of the screen (each overlapping the last a little, on a gentle arc; `fanOverlap`, `fanAngle`, `fanArc`), and the card under the cursor or the mouse lifts, straightens, grows and comes to the front so it reads clearly (`fanLift`, `fanGrow`). They sit over the fight, which blurs and darkens behind them (`draftBlur`, `draftDim`). Each card new to the draft, including those a spell draws, is dealt from a deck at the bottom left, turning face up as it flies to its place, one after another about a quarter second apart (GSAP; `drawAnim`, `drawMs` 480 ms, `drawStagger` 240 ms, `drawTilt`).
- **Spells** only work in the draft. Picking one casts it at once instead of selecting it: it goes to the discard pile, never to the hand, and it doesn't count toward the code rule. Cards a spell draws come into the empty places first, then new places at the end, so the draft can grow past 5; the extra places go again as they empty. Disgraceful Charity's discards are your next picks (the draft dims and Fight waits until they're done). Discarding is only for the fight: the cards stay in your deck. A draft of more than 8 wraps onto two rows.
- **Card codes** (after Battle Network's chip codes; they replace the poker hands, which are gone along with their damage bonus):
  - Every card has five codes from the letters A to S, and some have the wild code `*` among their five. Each copy in a deck carries one of its card's codes, rolled when the copy is made. Cards found in a run come with a random code; the starter deck's codes are fixed.
  - Steady Breath, Second Wind and Ashen Draught are always `*`. So is a fused card, so fusing never breaks a pick.
  - **The draft rule:** the cards picked together in one draft must all be the same card (whatever their codes), or all share one code, with `*` going with any. A pick that breaks the rule is refused with the fail sound. Tuning → Card codes switches the rule off (`codes`).
- **Fusions:** in the draft, mark two cards that combine and they become one stronger card for that play. Afterwards both parts return to the discard pile, so the deck is unchanged. There are 11 recipes (section 6).
- **What's on screen:** cards show only their name, icon, damage and code (a letter, or `*`). Card info (I, Y, or right-click) has the rest: the area, the rules text, a demo. The draft shows only the cards. Mark a card to fuse with C, shift-click, or LB+RB together on a pad. The map is drawn as in the original build: diamond nodes with pixel icons and dotted paths, and no words at all: no node names (not even the boss's), no heading, no legend. The icons say what each node is. It's two screens wide (`mapWidth`) and opens on where you are; the wheel pans it (up: on toward the boss; down: back toward the Oath; `mapStep`, half a screen, per notch), gliding there (`mapEase`). On a pad, either stick pans it smoothly (`mapStick`) and the d-pad picks the node. Moving the focus to a node off screen glides to it, and the edges fade where there's more road.
- Taking a hit, playing a card, guarding or dodging while charging cancels Focus, and time snaps back; press Focus again to charge again.

### Defence
- **Guard** (hold): takes 70% off a hit. Each guarded hit fills your posture by 2.2× its damage, and posture drains at 45 per second once you haven't guarded a hit for 0.6 s.
- **Deflect** (press guard just before impact, within 150 ms): no damage, and the enemy gains 34 posture. Pressing again within 250 ms opens no new window, so mashing doesn't work.
- **Posture break:** when the enemy's posture fills, it is broken for 2 s. Card damage doubles against a broken foe, and some cards multiply it again. When your own posture fills, you stagger for 900 ms.
- **Blockstun:** about 120 ms after a guarded melee hit, about 450 ms after a ranged one. Each attack's recovery decides whether you act first.
- **Blink strike:** hold guard while standing in the enemy's row and play a slash or thrust card. Kit blinks to the tile in front of the nearest enemy in her row, strikes, and blinks back 0.3 s later. Then she can't blink strike again for 2.5 s (`blinkCd`). Of the Playtest cards, the ones that reach one or two tiles ahead blink: Long Sword, Shield Bash, Finisher, Hammer, Summon Black, Headbutt, Ashen Blade and Regret; column, wave and row cards don't. There's no blink onto a hole, an enemy, a prop or the door. The balance bots blink strike too (`--blink`: sharp .9, average .6, new .25).
- **Basic kick:** Kit's one move without a card, on its own button (U, or RT on a pad; rebindable). A side kick that strikes only the panel in front of her, for a flat 10 (`kickDmg`, 0 to 100; Strength and other card bonuses don't add to it), connecting 45 ms in, then 220 ms of recovery (`kickRec`). It plays even with an empty hand and goes through the same input buffer as cards. `kickOn` (on by default) switches it off; the controls legend and Settings then leave it out. The Testing Grounds' top bar has a Kick: On/Off button and a Kick damage slider.
- **Dodge roll:** switched off for now (`dodgeOn`, off by default): the button does nothing, and the controls legend and Settings leave it out. When on: 220 ms of invulnerability, then a 500 ms cooldown.

### Flasks
- 3 charges by default, healing 60 HP each and taking 900 ms to drink. While drinking you can't play cards, guard or dodge, and the heal lands just past halfway.
- Flasks carry over between fights. Resting at a campfire refills them.
- Raising a flask makes the enemy's next attack come sooner (its `punish` time).

### The treasure door
- After Battle Network's chests: a fight or elite has a **10% chance** (`doorChance`) of a pixel-art door standing on one of Kit's back two columns, off her start tile. It **takes up its square**: Kit can't stand on it.
- The enemy's attacks hit it when they land on its tile. The first hit cracks it; the second breaks it (`doorHits`). Kit's own cards never touch it.
- If it's **still standing when you win**, a gold **Door** node opens on the map in your current row, right beside you. It joins from where you are and leads on to the same places, so it's a side step you can take or leave. Behind it is a **rare ?**: one of the events marked `rare: true` (The Gilded Vault, The Quiet Armoury), which never show at an ordinary ?.
- The Testing Grounds can always place one (`doorLab`).

### Enemies
- **Act bosses.** Each act ends with its own boss, who plays scripted sequences rather than random attacks:
  - **The Architect** (act 1, 680 HP): Signal Shots down your row, a Delayed Fare on your tile, an Express down your column, and a Return Ticket that strikes your tile twice, 900 ms apart. Lead her marks away before you move.
  - **The Blind Ronin** (act 2, 720 HP): every combo opens with the same First Cut, then branches: a Return Cut, Falling Moon, Pursuit or his Last Lesson. His Still Water stance blocks the first direct hit and counters down your row; Hammer breaks it.
  - **The Hollow Sovereign** (act 3, 880 HP): Royal Cut, Crownfall, a Procession down the outer rows that can end in a Reversal down the middle, Toll and a Judgment cross.
  - Each has three phases, starting at about 55% (the Sovereign 60%) and 25% (30%) HP, each adding a sequence. Attacks that can't be guarded flash white; ordinary steps always escape them. The Captain stays an elite and the Revenant stays in the game for testing.
- **Two-enemy fights.** A regular fight has a 30% chance (`duoChance`) of a second, different regular enemy; elites and bosses fight alone. The second stands on the back column, off the first one's row. Each moves and attacks on its own, never onto the other's tile; while both are alive each attacks a third as often (`duoAtkRate`), and never while the other has an attack telegraphed. Once one falls the other attacks at its normal rate. The HUD's bar shows their HP together; each has its own posture bar. The Testing Grounds has a Second picker, and the playtest Pair is a two-enemy fight.
- Every attack is **telegraphed** on your tiles and lands at the end of its wind-up.
- **Patterns:** your tile; a cross; your tile and its 8 neighbours; your row; your column; the enemy's row; one column; the front column; random tiles; a checkerboard; an explicit tile list.
- **Movement attacks:** a **wave** runs down a row panel by panel. A **blink** jumps in front of you, strikes, and jumps home.
- **Modifiers:**
  - **Seek:** the enemy steps into your row first.
  - **Aligned:** the attack is only picked while you share the enemy's row.
  - **Follow-ups:** a second attack aims wherever you are when the first lands, and chains can run further.
  - **Repeats:** the same attack several times in a row.
  - **Unguardable** and **undeflectable** attacks.
- **Phase 2** at half HP: new attacks are added, the gaps between attacks shrink, and a banner names the change.
- **Panel hazards:**
  - **Panels crack and break as in Battle Network.** Every panel is whole, **cracked** or a **hole**. Ordinary attacks leave panels alone; only attacks and cards that crack or break them change them.
  - A **crack** effect cracks a whole panel, and a second one breaks a cracked panel into a hole. Cracking attacks: the Keybearer's Key Slam and Lockfall, the Sapper's Hammer Drop, the Captain's Judgement follow-up, the Revenant's Slam, the Blind Ronin's Falling Moon (its centre tile only), and Kit's Fault Line on the enemy's panels.
  - **Breaking** effects make a hole at once: the Gravepicker's Grave Dig (5 s), the Sapper's Tear and Hurl (the panel in front of it), and Kit's Crack (4 s).
  - **Stepping off a cracked panel breaks it** (`crackStepBreak`, on), for Kit and enemies alike. A panel someone stands on never breaks under them: it holds, cracked, and breaks when they step off.
  - A **hole** can't be entered and repairs after `holeMs` (5 s) unless what broke it set its own time. Cracks stay until they break (`crackMs` 0; set it to let them mend).
  - **Deflects:** an enemy attack Kit deflects leaves nothing on the panel she stands on (a crack, a hole, fire), and a flame attack's fire burst doesn't play there; its other panels still take it.
  - **Fire** burns you for 6 every 0.5 s and can't be guarded. It burns on top of a panel for its own time, then the panel shows its state again.
  - **The grid map** never shows a fight's damage: its tiles are always whole.
- **Fairness:** every attack must be avoidable with Battle Network movement (a 250 ms reaction, then a step), or by deflecting, guarding or rolling. The fairness check is ported too.

### Feel
- Hitstop (70 ms), screen shake, squash and stretch, afterimages on dashes, dust, a bump when you walk into an edge, controller rumble, and sound effects.
- **The retro sound pack** (`assets/sfx/retro/`, 151 synthesised one-shots in 57 events; most are now the grounded replacements, all but the time, progress and run sounds; its README and manifest.csv are there, and `src/sfxbank.js` lists them): menus (cursor, confirm, back, pause, settings, the screen wipe), the map (moving between nodes, choosing one, panning, a Door appearing, the bloodstain), rewards, the pedlar (buy, not enough gold, remove), the campfire's rest, smith and dig, level up and Attune, events (choosing, the result), the deck, card info and Cardbase opening, the run won or lost and Ascension unlocked; and in fights, panels cracking, breaking and catching fire, evading, the enemy's steps, the treasure door, the dim lifting and a sting under every impact frame. Each play picks a variant at random, never the same twice running; `retroVol` sets the level. Attacks (wind-ups, hits, card plays, beams) keep the synthesised sounds, and the title's lock-in has no sound. Enemy voices aren't in it yet.
- **Card handling** (`assets/sfx/card/`, from Ashen_Road_Card_Handling_SFX.zip: dry cardstock, felt and wood, 45 one-shots in 13 events; `src/sfxbank.js` lists them as `CARD`): very quiet (`cardVol`). Each card dealt into the draft makes the same sound as picking a card as it leaves the deck, then lands (a little louder: `cardDealVol`); moving across the cards brushes them (`cardHoverVol`); picking and unpicking, a refused pick, marking and fusing, discarding (Disgraceful Charity), a spell leaving the draft, Fight (the picked cards gathered into the hand), a reshuffle, and each card played in the fight, under its attack (`cardPlayVol`).
- **Recorded card Foley** (`assets/sfx/card_foley/`, from Ashen_Road_Recorded_Card_Foley.zip: a real deck, CC0, Vrymaa on Freesound 734631; `src/sfxbank.js` `FOLEY`): in the draft it takes the place of the card-handling pack (`cardFoley`, `cardFoleyVol`): the deal (draws only; each recording carries its own landing), moving across the cards, picking and letting go, a refused pick, fusing, discarding, spells and Fight. Its handling takes were matched to those by length and loudness, not by ear. Cards played in the fight and the reshuffle keep the pack.
- **Rain** (`assets/sfx/rain.mp3`, crossfaded into a seamless loop) plays whenever a rainy stage is on screen (the neon city), `rainVol` (.075).
- The TURN banner (1.3 s) at the start of each bout: "Turn 1", "Turn 2" and so on, counting the drafts. Pixel wipes between floors (420 ms).

### HUD (same layout, restyled)
- Top left: Kit's portrait, with her health (red) and her Focus gauge under it running out of its right side and ending in one diagonal cut; the remaining health and the Focus filled keep that diagonal at their ends, as in Street Fighter 6. They're smooth, high-resolution shapes, not pixel art. After a hit, the health lost lingers pale for a moment, then drains (`hudGhostMs`, `hudGhostDrain`); below a third of her HP the bar pulses. No name or numbers (`hudNumbers` shows the HP); the flasks are hidden for now (`hudFlasks`). Tuning → HUD sets the length, the cut and the thickness. The portrait (a short, wide window on her eyes, as in Battle Network: 24 × 11 art pixels from the sprite sheet, centred on her eyes; in a frame where her eyes don't show, such as the crouch of her hurt pose, it finds her head by matching it against her idle frame, so her head stays in the same place): damage flashes it red and shows her hurt pose with a sideways jolt (`portDrop` adds a dip, 0 by default), and below a third of her HP it stays hurt and pulses red (the HP portrait rows). Top right: the enemy's health, mirroring Kit's: a single bar of her health's thickness with the same diagonal cut on its left end, draining toward the corner, with the same pale lingering chunk; the boss's is longer with a gold edge, and a gold tick marks where its second phase begins. No name (`hudFoeName` shows it) or numbers (`hudNumbers`). A hit rattles the block it lands on, Kit's (portrait, health and Focus together) or the enemy's health, a quick jitter that dies away (`hudShake`, `hudShakeMs`).
- Posture bars float over each fighter's head while they're filling, and flash when broken.
- Above Kit's head: the hand as a stack of square card tiles, after Battle Network's chips. Each tile is a bevelled grey frame round the card's pixel icon, drawn on the art grid. The selected card is on top and the ones after it stack behind it, each a little up and to the right. The top card's name is at the bottom left of the screen.
- The Focus meter, and the controls legend under the stage, written from the current bindings.

---

### Playtest 02: the card set
The 48 Playtest 02 cards are the game's cards (Tuning › Playtest 02, `pt02`, on by default; off brings back the old cards, relics and fusions, which stay in the code).
- **The cards** are wild and deal their printed damage. Attacks, Skills, Draft cards (played in Focus) and Powers (one of each, for the fight). Block (from Brace, Sidestep and the rest) soaks damage after guard and clears when the draft opens. Some cards leave objects on the board: rock cubes, black bombs, grass, Checkmate marks.
- **A run** starts with ten cards (Cannon ×2, Long Sword ×2, Wide Sword, Grenade, Brace ×2, Quick Study ×2) and no relic. Each reward offers one simple card, one related to a kit you own, and one of anything. No fusions.
- **Upgrades.** Every playtest card has a + version, from the Smith at the campfire or an upgrade event; the Smith shows what changes ("60 → 80") beside the card. Each copy is upgraded on its own, at most once, and keeps its numbers through every draw, repeat and planted object. A + Power played over its base copy replaces it; a base copy can't undo a + copy.
- **Curses.** Six, each taking a draft slot and impossible to ready: Dead Letter (nothing more), Blood Debt (left in the draft at close: lose 5 HP, not below 1), Lead Thread (at close: the next Block gain is 15 less), Lost Hour (at close: one fewer card next Focus), Toll (when drawn: lose up to 6 gold) and Sealed Fate (when drawn: no searching piles this draft). Each copy's penalty fires once a fight, then shows spent. Quick Study can discard a curse and Sacrifice can exhaust one; nothing else reaches it. Curses come only from two bargain events, The Unsent Letter (more gold) and The Red Forge (two upgrades), and a deck holds at most two (`curseMax`), never two alike. The pedlar's removal takes one out.
- **Relics.** Twelve, four per tier, each reacting to one moment of a fight: the first sword hit, the opening draft closing, fire on grass, a card-driven move, the fourth hit of one attack, the third exhaust, a hole or panel steal, a push, a repeat landing, a curse drawn, HP at 30% or less, or a Checkmate mark expiring empty. They come from elite and boss rewards, the pedlar's relic slot (90, 130 or 175 gold by tier), digging at the campfire and the events that give one, and only when the deck can use them (Hourglass Heart needs Checkmate, Ash Locket a curse, and so on). They show in the fight's top bar, greyed once spent.
- **The Testing Grounds** has a Kit picker: the starter plus a kit's six cards, its first two in the opening draft. Five playtest enemies test particular things: the Duelist, the Runner, the Shield Bearer (guards until hit by a guard breaker), the Pair (a stand-in second target) and Endurance (1600 HP).
- **The log** (Tuning › Playtest 02: Copy log, Clear log) records every offer, pick and fight.

## 4. The run, screens and tools: everything carries over

- **The campfire** has the menu's fire sounds: the torch catches as you arrive (the sconce sound, `sconceVol`), then the fire crackles for as long as you're there (`campFireVol`).
- **Settings over the main menu** sinks the menu music to half its volume (`settingsDuck`), gliding down and back up.
- **Main menu:** just New Run and Options, with no subtitles. New Run opens Continue (when a run is saved), Start New Run and Future Events. Options opens History, Achievements, Future Events, Testing Grounds and Settings (the settings overlay). Each has Back at the end, Esc or B goes back too, and leaving a page returns to the item it was opened from. Once any Ascension tier is unlocked, Start New Run first asks which to play (Off or a tier; the highlighted one says what it adds, and it remembers the last pick), then the Oath. The title and the items stand in a column on the left, over the menu's own scene, the night road (`src/stage/nightroad.js`): a long cobbled road under a full moon high on the right, with iron sconces down both sides.
  - **The opening,** once per page load (`src/ui/menuintro.js`):
    1. Darkness: only the moon and the moonlit road.
    2. The sconces light one at a time, nearest first, each with a flare and sparks: the first at 1.9 s, a long wait (2.1 s), then the rest 0.85 s apart (3 in all).
    3. The title fades in white and out of focus, too soft to read.
    4. It snaps sharp with a flash and catches fire: pixel flames lick up off the letters and embers drift away (`src/ui/titlefire.js`). The menu items snap into place at the same moment.
  - **The items** have no highlight box. Each has a small iron sconce beside it, which lights (a pixel flame and a warm glow) while that item is active, whether hovered or chosen with keys or a pad.
  - Any key, click or pad button skips it, and that press does nothing else.
  - Going full screen on the main menu plays it again from the start, with the Tuning and Scenes panels closed, so it can be shown to someone in one click (`introFullscreen`). Back on the menu later, the scene is already lit and the title already burning.
  - The timings, the light, the fog and how hard the title burns are in the tuning rack, under Main menu.
  - **The fires' sound:** each sconce catches with a soft whoomp (`sconceVol`, 0.45 of the old level). From the first sconce, the fires crackle (a minute of a real fireplace, `assets/sfx/fire.mp3`, looped seamlessly, `fireVol`). From the second, they're 30% louder (`fireRise`). The crackle stays on the menu's night road and fades whenever you leave it.
  - **Music:** the menu's song (Ashen Road, solo piano) is silent through the opening until `musicLead` ms before the title's snap, then fades in over that lead (from `musicFrom` s into the song) and reaches full volume on the snap; skipping starts it where it would be at the snap. The rack's Replay the opening button replays it to try timings. It loops on the night road; starting a run plays its ending over the Oath. Browsers allow no sound before the first key or click on the page, so on a fresh load it starts on that first press. Settings has its volume (Music, under the master Volume).
- **Oath:** Kit's character card (her perk and stats), then a bonus card picked from 3. With one character the select screen is simple, but it stays a screen so more characters can return later.
- **The grid map** (the default): the combat board seen from overhead is the map. Six columns of three tiles, the start off the board to the left and the boss off it to the right: eight floors an act. The three rows are lanes. From the start you may take any of column 1's three tiles; after that you go straight on in your lane, or take one of the lane changes, drawn as diagonal lines to the lane beside you (each pair of neighbouring lanes gets one between each pair of columns 45% of the time, `mapSwitch`; they never cross). The boss follows column 6. Lines join the tiles: gold from Kit to the tiles she can take, solid along the way she came, dashed ahead. Each tile is drawn from the road's mix averaged over its middle rows (about 41% fights, 24% events, 16% campfires, 11% elites, 9% pedlars), and every act has at least one pedlar, elite and campfire. Columns 1 and 2 never hold an elite (`GRID_NO_ELITE`): their tiles are drawn from the same mix without elites. Nothing of it shows in a fight.
  - After a floor (the reward, an event, the pedlar, a campfire), Continue doesn't open a map screen: the camera rises over the board (`mapCamMs`) to look straight down (`mapPitch`, framed by `mapFit`), Kit's fighter puffs away and a cute 2D head (a placeholder for now: `src/render/chibi.js`) pops in on the tile she last chose (the start, at an act's beginning). Each tile shows its icon; the three you can take glow. Pick one and the head hops there (`mapHopMs`), then the floor starts.
  - A **Main menu** button sits at the bottom left: the run is saved there, and Continue on the menu comes back to the same spot. It does nothing while the head is mid-hop.
  - **Fog of war** (Tuning → `mapFog`, off by default): tiles three or more columns ahead of Kit's are hidden. The boss always shows.
  - The **Door** on the grid: a door that stands turns a random tile of the next column gold (a rare ?); fights in column 6 have no door. The **bloodstain** marks a tile in the column you fell in.
  - The map viewer (M, or the top bar) shows the grid drawn flat. **In a fight**, M (or the pause menu's The road) shows it small at the top, and the fight carries on; M again hides it.
  - **Map** in the Testing Grounds' top bar picks Grid or Road for new runs and acts (a map already made keeps its own).
  - **Flip at half act** in the Testing Grounds' top bar (`flipHalf`, on by default): from halfway through each act on (the floor's row times two at least the act's rows: column 4 of the grid on, and the boss), fights flip, with Kit on the right and the enemy on the left. Bosses never flip: a boss always stands on the right, in a run and in the Testing Grounds. Only the view flips: the board, the sprites' facing, the effects and the HUD (Kit's health bar and portrait move to the top right, the enemy's to the top left) are mirrored, and left and right swap so that right still steps toward Kit's back. The rules are the same. `flipLab` flips the Testing Grounds' own fight, to try it.
- **The road** (the old map, behind the Testing Grounds' Map switch): a branching map of eleven rows. The Oath, then nine rows of 2–4 nodes, then the boss. Row 1 is always fights, and the row before the boss is always campfires. The other rows mix fights, elites, events, the pedlar and campfires by weight. Paths never cross, every node has a way in and out, no pedlar, elite or campfire leads straight into another, and every map has at least one pedlar and one elite.
- **Elites** have the elite enemy's own numbers. If none is defined, a normal enemy stands in with ×1.5 HP and ×1.25 damage. Elites pay 1.6× gold and always offer an uncommon or rare relic.
- **Music:** every song has an opening that plays once, a middle that loops seamlessly for as long as you stay, and a composed ending.
  - **Fights:** elites play Against the Odds, fights in the neon city (its boss too) play Neon Requiem, and the rest play Before You Were Born (piano; its loop is 0:20.12–2:03.35). A win fades the loop into the song's ending, which carries over the victory and the reward screen. A loss fades it out under the rewind. The music dips while you draft.
  - **The road:** the map plays A Road Without End, the campfire Stay a Little Longer, the pedlar The Ash Pedlar, and events and treasure doors Beneath the Water. Moving on fades one song out as the next begins.
  - Each song has its own volume in the rack, under Music. The rack's song picker takes you where a song plays (the menu, the map, a campfire, the shop, an event, or a fight that plays it), starting a test run if none is going.
- **Rewards** after each won fight: one of 3 cards or a relic, or skip.
- **Gold:** you start with 60, and each fight pays 35 ± 5 (none from the boss). It's shown in the top bar.
- **The pedlar:** 3 cards, 1 relic and one card removal. Prices: common 45, uncommon 70, rare 110, relic 130, removal 60.
- **Campfire:** one choice. **Rest** heals 30% of max HP and refills flasks. **Smith** upgrades a card. **Dig** finds a relic 35% of the time, otherwise a pick of 3 cards. **Attune** is free, before or after the choice.
- **Events:** the 8 events and their choices (section 6), with the same operations: HP, max HP, add, remove, upgrade, transform and duplicate cards, relics, flasks, gold, chance and fights.
- **Relics:** the 10 relics and their effects (section 6).
- **Levels and attributes:** you gain a level and 1 point after every floor, spent at campfires through Attune. The six attributes, where 10 is neutral:
  - **Vigor:** +10 max HP per point.
  - **Resolve:** guarded hits build 4% less posture per point, down to a floor of 40%.
  - **Might:** +4% slash and thrust damage per point.
  - **Kindling:** +5% cast damage per point.
  - **Grace:** +6 ms deflect window per point.
  - **Devotion:** flasks heal 5 more per point.
- **The bloodstain:** when you die, your gold stays on that map row. The next run marks a node there, and clearing it returns the gold. If you die again first, the old stain is lost. A stain you don't reach (you win, or abandon the run) waits for the run after. The menu says nothing about it; you find it on the map.
- **Save and resume:** the run is saved on the map, when you enter a floor, and before a reward. Continue resumes on the map or at the reward. A run left mid-floor restarts that floor.
- **Ascension 1–5**, unlocked one tier at a time by winning at your highest tier, and chosen after New Run. The effects stack:
  1. Enemies deal 15% more damage.
  2. Enemies have 15% more HP.
  3. One fewer flask charge.
  4. Resting heals a third less.
  5. Elites and the boss hit 20% harder still.
- **History and run summary:** a floor-by-floor log with HP, the final deck and relics, time and stats, plus gold left where you fell.
- **Top bar, deck and map viewers, card info:** the HP and flask bar, gold, level badge, relics, and map and deck icons. Map and deck viewers open from anywhere, and the card info popup plays a looping demo of the card.
- **Settings → Controls:** every fight control can be rebound for keyboard/mouse and controller (up to 2 bindings each, saved in the browser). Menus always use the standard buttons. Xbox pad support throughout. Settings also holds sound, volume and rumble.
  - Menus: arrows or WASD, d-pad or stick to move; Enter, Space or A to choose; Esc, Backspace or B to go back; Tab or X the deck, M or View the map, I or Y card info, right-click a card for its info.
  - Kept for the system, so they can't be bound: Esc, Tab, M, I, Backspace, `, and the testing keys R, N, P.
- **The opening clash:** every fight opens like a trainer battle in Pokémon Platinum. The fight dims, a band in the stage's colours sweeps across, and Kit and her opponent come in large from either side. Both attack, or one attacks and the other guards (at random); they meet in a flash (the blue starburst is off for now: `clashSpark`); the cards are dealt a beat after it ends (`drawAfterClash`) and freeze (1.4 s), shaking hard at the collision and less and less until the fight starts; the band slows at the collision but keeps moving. About 2 s; confirm or Esc skips it. Tuning → Fight intro sets it (on/off, the Testing Grounds too, who attacks, size, dimness, the freeze, speed) and its Try it button plays it.
- **YOU DIED:** when Kit falls, after Elden Ring: the screen darkens a little, a dark band fades in across the middle, and YOU DIED in red serif capitals slowly grows on it, in place of the small Fallen banner. The fight's end waits for it (about 3.6 s from the fall). Tuning → Death sets it (on/off, delay, fade, hold, growth, dimness) and its Try it button shows it.
- **The rewind:** after YOU DIED, the partner winds time back. The banner fades, and the last 3 s of the fight (`rewindSpan`) play backwards on the stage over 1.5 s (`rewindMs`): Kit and the enemy, frame by frame, from the fall back. It has a worn-tape look: scanlines, tracking bands rolling up, the colours split, and a little jitter. A tape rewinding plays under it (`assets/sfx/rewind.mp3`), sped up to fit the rewind, with its pitch rising like a tape's. Its volume is `rewindVol`. Until the clip has loaded, a synthesised whine stands in. Then the next screen comes, as before. It only draws, and the fight's state is untouched. Tuning → Death turns it off (`rewindOn`).
- **Impact frames:** when you break the enemy's posture, or yours breaks, the picture cuts for a few frames (about 110 ms) to an anime impact frame: the world vanishes and the two fighters stand as hard silhouettes on a flat ground with impact lines bursting from whoever broke, flickering between ink (black on white) and its negative (or black on red), each flash holding `impactFlickMs` (34 ms; the final blows have their own, `koFlickMs` and `fallFlickMs`). Then the world slows to a fifth of its speed, holds, and eases back (about 0.8 s in all). Tuning → Impact frames sets every part, and its Try it button fires one.
- **The camera at these moments** (Tuning → Impact frames): a posture break, either side, closes in on whoever broke (`breakZoom`, in `breakZoomIn`, held `breakZoomHold`, out `breakZoomOut`); the enemy's final blow likewise (`koZoom`, `koZoomIn`, `koZoomHold`, `koZoomOut`); Kit's fall closes in and holds until the rewind (`fallZoom`, `fallZoomMs`, out `fallZoomOut`). The time rows: `impactMs`, `impactSlow`, `impactSlowMs`, `impactRampMs` for posture breaks; the `ko` rows and the `fall` rows for the two final blows. Sprites grow smoothly with any of these zooms (`zoomPixelSnap` on: in whole-pixel steps).
- **The final blow on the enemy** gets a bigger one: about 170 ms of ink frames on it, then the world slows to an eighth of its speed for 0.65 s and eases back over 0.55 s (the `ko` rows; `impactKO`; Try a final blow).
- **Kit's fall** gets the biggest: 550 ms of ink frames on her, then the world at 0.04× for 2.2 s, easing back over 1.4 s, while the camera closes in on her (`fallZoom`, over `fallZoomMs`) and the sprites grow smoothly with it (`zoomPixelSnap` makes that whole-pixel steps). It lands with YOU DIED, holds through it, and pulls back out when the rewind starts (the `fall` rows; `impactFall`; Try Kit's fall). `rig.zoom(target, amount, ms)` and `rig.release(ms)` do the held zoom; `SPRITE_ZOOM.k` (sprite.js) scales every sprite.
- **Pause:** Esc (or the pad's Menu button, outside the draft) pauses a fight: Resume, the road, Settings, and Abandon the run (it asks first) or, in the Testing Grounds, Restart and Leave. Any overlay over a fight pauses it. The deck (Tab) and card info (I) open from their keys, not from this menu.
- **Transitions:** a dithered pixel wipe to black and back between floors, into and out of fights, and from the menu into a run (`wipeMs` in the tuning rack; 0 turns it off). Nothing takes input while it darkens.
- **Testing Grounds:** a sandbox fight with a fixed deck, against a regular enemy (the Hollow Conscript) unless you pick another with Opponent in the top bar, an endless restart, and the testing skip (N wins the fight).
- **Dim attacks** (an attack's `dim: true`, after Battle Network's big ones): the world darkens, the fighters stay lit, and time stops while the enemy plays its attack's move (`dimMs`, 0.9 s by default); then the telegraph and the hit go on as usual. Tuning → Dim attacks: `dimOn`, `dimMs`, `dimDark`, `dimFadeMs`.
- **Fight end** (Tuning): how long a won fight holds before the run moves on (`endHoldMs`, 1.7 s), how long the Testing Grounds waits before restarting (`labRestartMs`, 2.6 s), and how long a Future Events minigame waits before its result (`miniEndMs`, 1.8 s). A loss still waits for YOU DIED and the rewind. A new fight clears any banner left over from the last one.
- **Tuning IDE** (top bar, beside Tuning; `src/ui/tuneide.js`): the same variables as the rack, laid out like a code editor in a window over the game that you can drag and resize. The explorer lists every group (alphabetical, as in the rack) plus All variables and Changed, with a count of changed values on each. Each group opens as a tab; each variable is a line, `name = value`, with its unit and hint. Type a number and press Enter, nudge it with the arrow keys (Shift ×10, Alt ×0.1) or the mouse wheel, click `true`/`false` to flip a switch, and run the rack's buttons from their lines. Changes apply live and save just like the rack, and the two stay in step. A gold bar marks a changed line (↺ in its gutter reverts it); a red one marks a number outside the rack's slider range, which the IDE allows. The panel below lists Changes (with Revert), Problems (out of range, with Clamp) and an Output log. Search filters every group; Ctrl+P finds a variable (`>` for commands). Undo and Redo (Ctrl+Z, Ctrl+Shift+Z) cover single edits, Paste and Reset all. Copy and Paste use the rack's format. Keys pressed inside the IDE never reach the game.
- **Attack Lab** (Testing Grounds): build an attack (kind, tiles, wind-up, hits and gap, damage, recovery, range, look, deflect/guard, seek, what it leaves) and the enemy does it, once or on a loop; its own attacks stop while the Lab is open. Copy as data gives it in `content/enemies.js`'s format.
  - **Boss sequences:** against an act boss, the Lab opens with its sequences. Pick one to see its beats on a timeline (each move's tell to its hits, steps, Still Water and the recovery for the current phase; orange can be guarded, red and white must be stepped out of), then play it once or on a loop, with a playhead following along. Stop hands the boss back to its own sequences.
- **Cardbase:** the Cards button (by Full screen) lists every card by rarity, each opening its card info; card info now lists the card's codes.
- **Cutscenes:** in the manner of The World Ends with You. Character cutouts slide in from the sides, the speaker lit and the rest dimmed, and talk in comic speech bubbles (say, shout, think, whisper) whose words type out; captions for narration; letterbox bars and the game dimmed behind. Directions shake the screen, flash, pause, play sounds, bring characters on and off, and set flags. Scenes are written as a screenplay in `content/scenes.js` and played by triggers along the run (a new run, the Oath, a floor or node, an event, a fight's start, low HP, a boss's second phase, a win, a death, the win of the run), with conditions (once, once per run, first run, Ascension, flags, chance). A fight holds still while one plays. The **Scene Director** (the Scenes button) lists every scene in a dropdown and edits its trigger, conditions, notes and beats, plays it from any beat, and downloads the file. Until there's character art, cutouts are Kit's sprite in each character's palette, with poses for expressions.
- **Tuning rack:** every combat and road number is live-tunable and saved in the browser, with the same sections as today (minus the knight's stances), plus a new **Look** section: camera, light, bloom, blur and ember density. **Restart the game**, at the bottom, loads the game again to the main menu, keeping the Tuning and saved runs. (YOU DIED fades by itself once it has held, so its Try it works anywhere, the main menu too.) **Copy** puts the settings you've changed on the clipboard as JSON, to send someone or keep. **Paste** sets the rack from such a copy, with everything else back to its default. Where the clipboard is blocked, a box opens: Copy fills it to copy by hand, and Paste takes what you paste into it.

---

## 5. Kit and her variants

**Kit, the Stray** (Brawler): 200 HP, 3 flasks. Attributes: Vigor 10, Resolve 9, Might 14, Kindling 8, Grace 13, Devotion 10. Perk, Light Feet: the dodge is ready 150 ms sooner. Starter deck, with fixed codes: Cleave A, Cleave A, Cleave B, Pommel Strike A, Pommel Strike `*`, Closing Step B, Closing Step F, Lunge A, Sweeping Arc B, Sweeping Arc C, plus the Ember Locket. (Light Feet does nothing while dodge is off.) Her sprite comes from `tools/sprites/src/kit_sheet.png`, at 1×.

**Kit's sprite** is her sword-fighter sheet (`tools/src/kit/`): idle, move, guard, parry, hit and dash, and three attacks, a descending slash (slash cards), a side kick with the sword out (thrust cards) and a rising slash (cast cards), each timed so its contact frame lands on the game's hit.

**The Hollow Sentry** has its own sprite (`tools/src/sentry/`), drawn facing left: idle, step, guard, hit and a sword slash, and when it dies it burns away to ash over 0.8 s. It cuts at the target, or sends an advancing cut along the ground; its shield makes its posture slower to break.

**The Crimson Sentinel** is a regular enemy with its own sprite, a knight in slate armour with a red crest, drawn facing left (`assets/crimson.*`, built by `tools/src/crimson/build.py`). It has 330 HP and a slightly armoured posture (0.95). Its Crimson Cleave is an overhead cut on your tile, its Sentinel's Lunge blinks in front of you and thrusts, and its Thrown Dirk flies down its own row while you share it (ranged, so a guarded dirk gives the long blockstun). At half HP it lowers its visor: Dirk and Cleave throws, then cuts wherever you are, and Twin Lunge thrusts down your row twice. Slash attacks play its overhead cut, thrust attacks its lunge, and the dirk its throw (the knife is drawn in the frames, so the dirk has no shot of its own). It's in the regular encounter pool for every act, and the Testing Grounds lists it.

**The other enemies** keep their names, HP, timing and attack lists. Their look is Kit's old sprite (the enemy base, `assets/foe_base`), facing left, made distinct by:
- **A palette swap:** the base uses 17 colours, so hair, jacket, skirt and skin can each be recoloured cleanly.
- **The base's look:** the cutter (`tools/kit_sprite.py`, `restyle`) shortens the old sheet's tail and gives its hair an accent role, `hairAccent`; an enemy that doesn't set it takes its own `hairDark` there.
- **Size:** whole-number scales, so their pixels stay square: normal enemies and the elite 1×, the boss 2×.
- **Light and effects:** a coloured rim light, plus an ember aura or a smoke trail for the elite and the boss.

| Enemy | HP | Proposed look |
|---|---|---|
| Hollow Conscript | 340 | ash-grey hair, rust-brown uniform |
| Gravepicker | 290 | bone-white hair, mud-green coat, hunched |
| The Keybearer | 350 | iron-black hair, tarnished-gold trim |
| Cinder Sapper | 320 | soot-black hair, ember-orange jacket |
| Ash Lancer | 300 | pale steel-blue hair, grey coat |
| Crimson Sentinel | 330 | its own sprite: slate armour, red crest |
| Cindermarch Captain (elite) | 560 | crimson and gold, ember aura |
| Ashen Revenant (boss, testing only) | 640 | charcoal and white-hot orange, 2×, ember aura and burning trail |
| The Architect (act 1 boss) | 680 | signal-officer navy with luminous cyan cuffs; placeholder |
| The Blind Ronin (act 2 boss) | 720 | lacquer black and deep red with a white blindfold; placeholder |
| The Hollow Sovereign (act 3 boss) | 880 | dark mantle with a gold crown, 2×; placeholder |

**Their animations come from Kit's frames:** the wind-up is the matching attack's first frames (melee attacks use the kick, ranged ones the rising strike), the strike plays the rest of that attack, hurt uses her recoil, and a posture break or defeat uses her kneel.

---

**The Dummy** is an optional second character with Kit's stats, perk and cards: a faceless white mannequin in a low, hunched stance. Shot cards make an arm cannon flash onto its fist: a ball grows at the muzzle (the cause), then a gold wave bursts out and cracks apart (the effect), while the game pushes the Dummy back a little (Tuning → Arm cannon). Chosen on the Oath or in the Testing Grounds.

## 6. Content carried over as data

Names, numbers and text carry over. The data format may change.

- **Cards (43, plus 11 fusions, 2 curses and 1 versus-only card).**
  - **Starter:** Cleave, Sweeping Arc, Lunge, Ember Bolt, Fire Pot.
  - **Common:** Closing Step, Cinder Step, Ember Scatter, Brace, Riposte, Shield Bash, Pommel Strike, Steady Breath.
  - **Uncommon:** Mend, Far Reap, Brimstone Jar, Headsman's Cut, Mercy Stroke, Second Wind, Ashen Draught, Vigil.
  - **Rare:** Oathbreaker, Funeral Pyre, Ashfall.
  - **Shots, waves and panel tricks:** Cannon, Grenade, Sonic Wave and Crack (common); Gatling Gun, Wood Strike, Dash and Panel Steal (uncommon). The Testing Grounds deck has one of each.
  - **After Yu-Gi-Oh!:** Pot of DeerG (rare spell: draw 2), Swordsman (uncommon spell: draw 2 sword cards), Disgraceful Charity (uncommon spell: discard 2 you choose, then draw 2), Self-Destruct Button (rare: Kit takes 400, then the enemy does; at 200 HP she falls first and loses), Reversal Cannon (uncommon: fires back the enemy's last attack, mirrored onto its side, at its damage), Goblin Mode (rare: nothing happens). The Testing Grounds deck has one of each.
  - **More spells:** Pinwheel (rare: draw 7), Bull Market (common: draw 1 now and 1 more in the next draft), Neuter (rare: every non-spell in the draw pile goes to the discard; a reshuffle brings them back, as with any discard), Silencer (uncommon: the one spell picked and played like a card; the next card played after it works, then leaves the deck for good, from the run as well as the fight). The Testing Grounds deck has one of each.
  - **Versus only:** Ultimate Limiter (spell: the opponent plays at most 4 cards next turn). There's no versus mode yet, so solo runs never offer it, and casting it does nothing.
  - **Sword cards** (`sword: true`, for Swordsman): Cleave, Sweeping Arc, Lunge, Riposte, Pommel Strike, Far Reap, Headsman's Cut, Oathbreaker.
  - **Curse:** Dread, Rust.
- **Fusions:** Cleave + Ember Bolt → Ember Blade, Cleave + Cleave → Twin Cleave, Cleave + Shield Bash → Breaker, Sweeping Arc + Fire Pot → Wildfire Arc, Lunge + Ember Bolt → Searing Lance, Ember Bolt + Ember Bolt → Ember Torrent, Fire Pot + Fire Pot → Firestorm, Brace + Riposte → Iron Answer, Cannon + Cannon → Hi Cannon, Grenade + Fire Pot → Cluster Bomb, Crack + Sonic Wave → Fault Line (a ground wave that cracks the enemy's panels it crosses; an enemy stepping off a cracked panel leaves a hole).
- **Bonus pool (the Oath's offers):** Closing Step, Cinder Step, Ember Scatter, Brace, Riposte, Shield Bash, Pommel Strike, Mercy Stroke, Brimstone Jar, Second Wind.
- **Relics:** Ember Locket, Oath Ring, Warden's Seal and Cracked Gourd (common); Gravedigger's Coin, Headsman's Hood and Seer's Lens (uncommon); Emberheart and Black Censer (rare); Revenant's Cinder (boss).
- **Events:** The Ember Keeper, The Drowned Bells, The Oathbreaker, The Sealed Reliquary, The Ash Scribe, The Last Pilgrim, The Gravedigger's Wager, The Blind Armorer.
- **Prose:** the pedlar and campfire texts.
- **Validators:** the card and event checks, as loosened in PR #66.

---

## 7. How it's built

- **Where:** built in an `hd2d/` folder on `main` through normal PRs, then moved to the repo root in the swap (stage 5).
- **Tech:** plain browser JavaScript (ES modules) with no build step, plus **three.js**, pinned and kept in `lib/`. It runs from a local server, and as an artifact.
- **Layout:**
  ```
  index.html                   the page, its styles, and the importmap for three.js
  lib/                         three.js, pinned
  src/main.js                  modes, overlays, input routing, the frame loop
  src/render/                  post-FX pipeline, sprite cards, particles, the fight's view
  src/stage/                   the stages (stage.js swaps them around the board), their pixel textures and props
  src/combat/                  grid, movement, shapes, card codes, the fight (cards, Focus/draft, guard/deflect/posture, enemies, hazards)
  src/run/                     the run: map, rewards, events, pedlar, campfire, levels, Attune, saves, bloodstain, ascension, history
  src/ui/                      screens and overlays, HUD, card demo, legend, wipe
  src/tuning.js, input.js, camera.js, audio.js
  content/                     cards, icons, relics, events, sites, enemies, Kit, her variants (data; the source)
  assets/                      the sprites: Kit, the Sentry, the enemy base (generated by tools/kit_sprite.py)
  tools/                       the checks and tests, and the sprite cutter
  ```
  Combat runs on a fixed time step and knows nothing about rendering, so its rules can be tested headless.
- **Tests:** `tools/check.py` (headless browser: movement, combat, every enemy, a winning and a losing run through the real screens, and the overlays), `tools/test_rules.mjs`, `tools/test_run.mjs` and `tools/fairness.mjs`. See "Before you open a PR" in `CLAUDE.md`.

### Stages
Each stage ends playable, with a new artifact for you to try. All five are done: stage 1 (PR #68), stage 2 (PR #69), stage 3, stage 4 (PRs #71 and #72) and stage 5 (the swap).

1. **The stage and Kit.** The ash road in 3D, lighting and effects, the camera, and Kit moving on the board with Battle Network timing. A sandbox to judge the look.
2. **Combat core.** Cards and the hand, Focus with card codes and fusions, guard, deflect and posture, blockstun, dodge, flasks, the blink strike, hit feel, and one enemy (the Hollow Conscript variant) with telegraphs and hazards.
3. **Every enemy.** All five normal enemies, the Captain and the Revenant, phase 2, and the fairness check.
4. **The run and screens.** Menu, Oath, map, rewards, events, pedlar, campfire, levels and Attune, saves, bloodstain, ascension, history and summary. The top bar and viewers, card info, transitions, the TURN banner, settings and controls, the Testing Grounds and the tuning rack. `fullrun` passes.
5. **The swap.** The HD-2D build moves to the repo root, the old files are deleted (they stay on `archive/v1-2d`), and README, CLAUDE.md and CONTRACT.md are rewritten for the new build. The art rules are updated too: hard pixels in sprites and textures, soft light allowed. The ported content files become the source.

---

## 8. Open questions

- **Kit's missing poses:** there's no flask-drinking pose, so she stands while drinking. Drawn frames for drinking and a defeat would help.
- **No portrait:** the Oath shows her sprite large until one is drawn.
- **Code-made scenery:** the textures and props start out generated in code. Your own drawn textures, tiles or props can replace them at any point.
- **Mason:** any system added to the old engine after `b349a43` would need porting from `archive/v1-2d`. None had been when the swap landed.
