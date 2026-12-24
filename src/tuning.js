const KEY = 'ashenHD.tuning.v1';

export const GROUPS = [
  { h: 'Arm cannon', rows: [
    { k: 'cannonRecoil', d: .1, min: 0, max: .6, step: .01, u: 'tiles', hint: 'A character with an arm cannon (the Dummy) is pushed back this far when a shot fires, then eases forward. Only for show: the tile it stands on does not change.' },
    { k: 'cannonRecoilMs', d: 220, min: 0, max: 800, step: 10, u: 'ms', hint: 'How long the push back lasts.' },
  ] },
  { h: 'Movement (Battle Network 6)', rows: [
    { k: 'stepDirs', d: 1, t: 'tog', hint: "On: Kit's steps back, up and down each have their own frames. Off: every direction uses the forward step." },
    { k: 'moveOut', d: 50, min: 0, max: 200, step: 2, u: 'ms', hint: 'The hitbox stays on the old panel this long.' },
    { k: 'moveIn', d: 84, min: 0, max: 250, step: 2, u: 'ms', hint: 'Landing on the new panel.' },
    { k: 'moveEnd', d: 84, min: 0, max: 250, step: 2, u: 'ms', hint: 'Locked in place after landing.' },
    { k: 'deadzone', d: .45, min: .1, max: .9, step: .05, u: '', hint: 'Left stick deadzone.' },
  ]},
  { h: 'Cards', rows: [
    { k: 'recovery', d: 180, min: 0, max: 600, step: 10, u: 'ms', hint: 'After playing a card, how long before you can act again.' },
    { k: 'buffer', d: 120, min: 0, max: 400, step: 10, u: 'ms', hint: 'A card pressed while busy still plays if you are free within this long.' },
    { k: 'hitOnStrike', d: 1, t: 'tog', hint: 'Cards hit when the strike frame lands (slash 55, thrust 60, cast 95 ms), not on the press.' },
    { k: 'energyOn', d: 0, t: 'tog', hint: 'Cards cost energy. Off for now.' },
    { k: 'regen', d: 1.5, min: .3, max: 5, step: .1, u: 's', hint: 'Seconds per energy, when energy is on.' },
  ]},
  { h: 'Card moves', rows: [
    { k: 'waveMs', d: 90, min: 30, max: 300, step: 10, u: 'ms', hint: 'Sonic Wave: how long it takes to cross each panel.' },
    { k: 'dashMs', d: 320, min: 120, max: 1000, step: 20, u: 'ms', hint: 'Dash: how long Kit stays at the end of the row before she is back where she started.' },
    { k: 'blinkCd', d: 2500, min: 0, max: 8000, step: 100, u: 'ms', hint: 'After a blink strike, how long before Kit can blink strike again. 0: no wait.' },
  ]},
  { h: 'Basic kick', rows: [
    { k: 'kickOn', d: 1, t: 'tog', hint: "Kit's basic kick: no card, its own button (U, or RT on a pad). It strikes only the panel in front of her. Also in the Testing Grounds' top bar." },
    { k: 'kickDmg', d: 10, min: 0, max: 100, step: 1, u: '', hint: 'Damage per kick. Also in the Testing Grounds\' top bar.' },
    { k: 'kickRec', d: 220, min: 0, max: 600, step: 10, u: 'ms', hint: 'After a kick, how long before Kit can act again.' },
  ]},
  { h: 'Future Events', rows: [
    { k: 'miniArcherAmmo', d: 30, min: 1, max: 120, step: 1, u: '', hint: 'Archer Defense: arrows in the quiver. Kit wins once they are all spent.' },
    { k: 'miniCannonAmmo', d: 40, min: 1, max: 160, step: 1, u: '', hint: "Crossing No-Man's Land: shots the cannons have. Kit wins once they are all spent." },
    { k: 'miniPupHp', d: 100, min: 1, max: 400, step: 5, u: '', hint: "Protector: the pup's HP." },
    { k: 'miniPupRunMs', d: 7000, min: 1000, max: 20000, step: 250, u: 'ms', hint: 'Protector: how long the pup stays on a column before it runs back one.' },
    { k: 'miniPupAim', d: .5, min: 0, max: 1, step: .05, u: '', hint: "Protector: the chance an enemy attack is aimed at the pup's panel instead of Kit's." },
  ]},
  { h: 'Impact', rows: [
    { k: 'hitstop', d: 70, min: 0, max: 200, step: 5, u: 'ms' },
    { k: 'squash', d: 1, t: 'tog' }, { k: 'ghosts', d: 1, t: 'tog', hint: 'Afterimages on steps, dodges and blinks.' },
    { k: 'rumble', d: 1, t: 'tog' }, { k: 'sound', d: 1, t: 'tog' }, { k: 'volume', d: .5, min: 0, max: 1, step: .05, u: '' },
    { k: 'rainVol', d: .075, min: 0, max: 2, step: .025, u: '×', hint: 'The rain on rainy stages (the neon city), under the master Volume.' },
    { k: 'retroVol', d: .6, min: 0, max: 2, step: .05, u: '×', hint: 'The retro sound pack (menus, map, rewards, panels, evading...), under the master Volume.' },
    { k: 'pauseSndVol', d: .4, min: 0, max: 2, step: .05, u: '×', hint: 'The pause menu opening and closing, on top of the retro pack level.' },
    { k: 'musicFade', d: 1400, min: 0, max: 5000, step: 100, u: 'ms', hint: 'One song fading out as the next one starts.' },
  ]},
  { h: 'Playtest 02', rows: [
    { k: 'pt02', d: 1, t: 'tog', hint: "New runs and the Testing Grounds start with the playtest's ten-card deck (Cannon, Long Sword, Wide Sword, Grenade, Brace, Quick Study), no bonus card and no starting relic. Saves already going keep their decks." },
    { k: 'ptStrikeDmg', d: 25, min: 0, max: 100, step: 5, u: '', hint: "Everything Burns' Ember Strike: once every attack is exhausted, using an empty slot strikes one tile ahead for this." },
    { k: 'ptStrikeRec', d: 1000, min: 100, max: 3000, step: 50, u: 'ms', hint: "The Ember Strike's recovery." },
    { k: 'ptGuardCut', d: .25, min: 0, max: 1, step: .05, u: '×', hint: "A guarding playtest enemy (the Shield bearer) takes this share of damage, and no posture, until a Hammer breaks its guard." },
    { k: 'ptGuardBreakMs', d: 2500, min: 0, max: 8000, step: 100, u: 'ms', hint: 'How long a broken guard stays down.' },
    { k: 'ptCopyLog', t: 'btn', label: 'Copy the playtest log', hint: 'Copies every reward shown, picked or skipped and every fight (cards played, damage by card, Block used, volley cancels, ripostes, holes, attacks lost to exhaust, Ember Strikes) as JSON.' },
    { k: 'ptClearLog', t: 'btn', label: 'Clear the playtest log', hint: 'Empties the playtest log in this browser.' },
    { k: 'ptRelicCommon', d: 90, min: 0, max: 400, step: 5, u: 'g', hint: "The pedlar's price for a common Playtest 02 relic." },
    { k: 'ptRelicUncommon', d: 130, min: 0, max: 400, step: 5, u: 'g', hint: "The pedlar's price for an uncommon Playtest 02 relic." },
    { k: 'ptRelicRare', d: 175, min: 0, max: 400, step: 5, u: 'g', hint: "The pedlar's price for a rare Playtest 02 relic." },
    { k: 'curseMax', d: 2, min: 0, max: 6, step: 1, u: '', hint: 'A deck holds at most this many curses, never two of the same name. A bargain that would break this is greyed out.' },
    { k: 'blockCap', d: 50, min: 0, max: 200, step: 5, u: '', hint: 'Block stacks up to this. Block soaks HP damage after guard and armour, and clears when the draft opens.' },
  ]},
  { h: 'Music', rows: [
    { k: 'battleMusic', d: 1, t: 'tog', hint: 'Fights have music: Against the Odds for elites, Neon Requiem in the neon city, Before You Were Born everywhere else.' },
    { k: 'sceneMusic', d: 1, t: 'tog', hint: 'The road has music: A Road Without End on the map, Stay a Little Longer at the campfire, The Ash Pedlar in the shop, Beneath the Water at events.' },
    { k: 'volMenu', d: 1, min: 0, max: 2, step: .05, u: '×', hint: 'Ashen Road, on the main menu. Each song is on top of the Music volume.' },
    { k: 'volMap', d: 1, min: 0, max: 2, step: .05, u: '×', hint: 'A Road Without End, on the map.' },
    { k: 'volCamp', d: 1, min: 0, max: 2, step: .05, u: '×', hint: 'Stay a Little Longer, at the campfire.' },
    { k: 'volPedlar', d: 1, min: 0, max: 2, step: .05, u: '×', hint: 'The Ash Pedlar, in the shop.' },
    { k: 'volEvent', d: 1, min: 0, max: 2, step: .05, u: '×', hint: 'Beneath the Water, at events and treasure doors.' },
    { k: 'volNeon', d: 1, min: 0, max: 2, step: .05, u: '×', hint: 'Neon Requiem, in fights in the neon city.' },
    { k: 'volElite', d: 1, min: 0, max: 2, step: .05, u: '×', hint: 'Against the Odds, in elite fights.' },
    { k: 'volBattle', d: .75, min: 0, max: 2, step: .05, u: '×', hint: 'Before You Were Born, in the other fights. It is mastered louder than the rest, so .75 matches them.' },
    { k: 'battleLoopStart', d: 20.1156, min: 0, max: 60, step: .001, u: 's', hint: 'Before You Were Born: where its loop jumps back to, the end of the build-up. The other songs loop where their composer marked.' },
    { k: 'battleLoopEnd', d: 123.3547, min: 60, max: 143, step: .001, u: 's', hint: 'Before You Were Born: where its loop jumps back from, and where its ending starts.' },
    { k: 'outroFade', d: 600, min: 0, max: 3000, step: 50, u: 'ms', hint: "Winning a fight, or leaving the main menu for the Oath: the loop fades out over this while the song's ending comes in." },
    { k: 'battleFallFade', d: 1500, min: 0, max: 5000, step: 100, u: 'ms', hint: 'When Kit falls, the music fades out over this.' },
    { k: 'draftDuck', d: .6, min: 0, max: 1, step: .05, u: '×', hint: 'Fight music plays at this share of its volume while you draft cards (1: no change).' },
    { k: 'battleInLab', d: 1, t: 'tog', hint: 'Play fight music in the lab too.' },
    { k: 'musicVisit', t: 'pick', label: 'Hear a song where it plays…', hint: 'Takes you where the song plays: the menu, the map, a campfire, the shop, an event, or a fight that plays it. Starts a test run if none is going.', opts: [
      ['menu', 'Ashen Road: main menu'], ['map', 'A Road Without End: map'], ['camp', 'Stay a Little Longer: campfire'], ['pedlar', 'The Ash Pedlar: shop'],
      ['event', 'Beneath the Water: event'], ['neon', 'Neon Requiem: neon city fight'], ['elite', 'Against the Odds: elite fight'], ['battle', 'Before You Were Born: Feudal Japan fight']] },
    { k: 'musicTestEnd', t: 'btn', label: 'Hear the loop seam', hint: 'Jump to 4 s before the playing song loops, to hear it jump back.' },
    { k: 'musicTestOutro', t: 'btn', label: 'Hear the ending', hint: "Play the playing song's ending now." },
  ]},
  { h: 'Fight intro', rows: [
    { k: 'clashOn', d: 1, t: 'tog', hint: 'Each fight opens with a clash: the screen dims, both fighters come in large, strike, and freeze in a flash.' },
    { k: 'clashLab', d: 1, t: 'tog', hint: 'In the Testing Grounds too (each restart).' },
    { k: 'clashMode', d: 0, min: 0, max: 3, step: 1, u: '', hint: '0: at random. 1: both attack. 2: Kit attacks, the enemy guards. 3: the enemy attacks, Kit guards.' },
    { k: 'clashBandSlow', d: .35, min: 0, max: 1, step: .05, u: '×', hint: 'How fast the band\'s streaks keep moving after the collision, as a share of their speed before it (0 stops them).' },
    { k: 'clashSize', d: 62, min: 30, max: 100, step: 2, u: '%', hint: 'How tall the fighters stand, as a share of the screen\'s height.' },
    { k: 'clashSpark', d: 0, t: 'tog', hint: 'The blue starburst where the two meet at the start of a fight. Off for now; the white flash stays.' },
    { k: 'clashDim', d: .6, min: 0, max: 1, step: .05, u: '', hint: 'How dark the fight is behind it.' },
    { k: 'clashFreeze', d: 1400, min: 0, max: 3000, step: 20, u: 'ms', hint: 'How long the freeze frame holds when they meet.' },
    { k: 'clashShake', d: 1.8, min: 0, max: 3, step: .1, u: '×', hint: 'How hard the camera and the clash shake when they collide; it fades away until the fight starts. 0 is none.' },
    { k: 'clashSpeed', d: 1, min: .3, max: 2, step: .05, u: '×', hint: 'How fast the whole clash plays (2 is twice as fast).' },
    { k: 'testClash', t: 'btn', label: 'Try it', hint: 'Play the clash now, over the fight going on.' },
  ]},
  { h: 'Dim attacks', rows: [
    { k: 'dimOn', d: 1, t: 'tog', hint: "Attacks marked dim (Battle Network's big ones): the screen dims and time stops while the enemy plays its attack, then it goes on." },
    { k: 'dimMs', d: 900, min: 100, max: 4000, step: 50, u: 'ms', hint: 'How long the dim holds, for an attack that does not set its own (dimMs).' },
    { k: 'dimDark', d: .65, min: 0, max: 1, step: .05, u: '', hint: 'How dark the world gets. The fighters stay lit.' },
    { k: 'dimFadeMs', d: 140, min: 0, max: 1000, step: 10, u: 'ms', hint: 'How long the dim takes to fall and to lift.' },
  ]},
  { h: 'Last Ember', rows: [
    { k: 'emberOn', d: 1, t: 'tog', hint: "Kit's signature card can be dealt: below the HP gate, each Focus may add it to the draft as an extra card, once per fight." },
    { k: 'emberLab', d: 0, t: 'tog', hint: 'Testing Grounds: deal Last Ember into every draft, whatever the HP.' },
    { k: 'emberGate', d: .66, min: 0, max: 1, step: .01, u: '', hint: 'Share of max HP below which Last Ember can be dealt.' },
    { k: 'emberChance', d: .25, min: 0, max: 1, step: .01, u: '', hint: 'Chance per Focus, while under the gate.' },
    { k: 'emberCritAt', d: .25, min: 0, max: 1, step: .01, u: '', hint: 'Share of max HP below which it is critical: the camera version plays and it deals +10%.' },
    { k: 'emberCutinMs', d: 700, min: 200, max: 3000, step: 50, u: 'ms', hint: 'How long the cut-in stops time.' },
    { k: 'emberCamMs', d: 1600, min: 200, max: 4000, step: 50, u: 'ms', hint: 'How long the critical version stops time: the cut-in, then the camera pushes in.' },
    { k: 'emberZoom', d: .3, min: 0, max: .8, step: .05, u: '', hint: 'Critical version, the wind-up: how far the camera closes in on Kit after the cut-in.' },
    { k: 'emberWhipZoom', d: .4, min: 0, max: .85, step: .05, u: '', hint: 'Critical version, the impact: how far the camera closes in on the enemy it whips to.' },
    { k: 'emberWhipMs', d: 120, min: 0, max: 600, step: 10, u: 'ms', hint: 'How long the whip from Kit to the enemy takes. 0: a hard cut.' },
    { k: 'emberWhipYaw', d: 12, min: -40, max: 40, step: 1, u: '°', hint: 'The impact shot swings round the enemy by this much, for an angle. Positive keeps swinging the way the camera travelled from Kit to the enemy, in flipped fights too.' },
    { k: 'emberWhipHold', d: 450, min: 0, max: 2000, step: 10, u: 'ms', hint: 'How long the impact shot holds on the enemy.' },
    { k: 'emberWhipOut', d: 500, min: 20, max: 2000, step: 10, u: 'ms', hint: 'How long the camera takes to ease back afterwards.' },
    { k: 'emberImpact', d: 1, t: 'tog', hint: 'Critical version: an impact frame as the cut lands.' },
    { k: 'emberShake', d: 1.2, min: 0, max: 3, step: .1, u: '', hint: 'Critical version: the shake when the cut lands.' },
  ]},
  { h: 'Impact frames', rows: [
    { k: 'impactOn', d: 1, t: 'tog', hint: 'Impact frames at big moments: a few frames of stark ink, then a brief slow-down. Flashes: turn off if that bothers you.' },
    { k: 'impactBreak', d: 1, t: 'tog', hint: 'When you break the enemy\'s posture.' },
    { k: 'impactPBreak', d: 1, t: 'tog', hint: 'When your posture breaks.' },
    { k: 'impactMs', d: 110, min: 0, max: 500, step: 10, u: 'ms', hint: 'How long the ink frames last (one frame is about 17 ms).' },
    { k: 'impactStyle', d: 0, min: 0, max: 2, step: 1, u: '', hint: '0: black and white ink. 1: its negative. 2: red and black.' },
    { k: 'impactFlicker', d: 1, t: 'tog', hint: 'Swap between ink and its negative while the frames last (not with red).' },
    { k: 'impactFlickMs', d: 34, min: 17, max: 500, step: 1, u: 'ms', hint: 'A posture break: how long each flash holds before it swaps to the other (34 is about every two frames). Higher is slower.' },
    { k: 'impactLines', d: 1, t: 'tog', hint: 'Impact lines bursting from where it happened.' },
    { k: 'impactSlow', d: .2, min: .02, max: 1, step: .02, u: '×', hint: 'How fast the world runs in the slow-down (1 is no slow-down).' },
    { k: 'impactSlowMs', d: 420, min: 0, max: 2000, step: 20, u: 'ms', hint: 'How long the slow-down holds, in real time.' },
    { k: 'impactRampMs', d: 380, min: 0, max: 2000, step: 20, u: 'ms', hint: 'How long it takes to ease back to full speed.' },
    { k: 'breakZoom', d: .3, min: 0, max: .8, step: .05, u: '', hint: 'A posture break (either side): how far the camera closes in on whoever broke. 0: it stays put.' },
    { k: 'breakZoomIn', d: 250, min: 20, max: 2000, step: 10, u: 'ms', hint: 'A posture break: how long the camera takes to close in.' },
    { k: 'breakZoomHold', d: 150, min: 0, max: 3000, step: 10, u: 'ms', hint: 'A posture break: how long it holds there.' },
    { k: 'breakZoomOut', d: 450, min: 20, max: 3000, step: 10, u: 'ms', hint: 'A posture break: how long it takes to pull back out.' },
    { k: 'breakFlash', d: .35, min: 0, max: 1, step: .05, u: '×', hint: 'The gold flash and light on the enemy when its posture breaks (1 was the old size; 0 is none).' },
    { k: 'testImpact', t: 'btn', label: 'Try a posture break', hint: "A posture break's impact and zoom now: on the enemy in a fight, or the middle of the screen." },
    { k: 'impactKO', d: 1, t: 'tog', hint: 'On the final blow that fells the enemy.' },
    { k: 'koImpactMs', d: 170, min: 0, max: 600, step: 10, u: 'ms', hint: "The enemy's final blow: how long its ink frames last." },
    { k: 'koFlickMs', d: 34, min: 17, max: 500, step: 1, u: 'ms', hint: "The enemy's final blow: how long each flash holds before it swaps. Higher is slower." },
    { k: 'koSlow', d: .12, min: .02, max: 1, step: .02, u: '×', hint: "The enemy's final blow: how fast the world runs in its slow-down." },
    { k: 'koSlowMs', d: 650, min: 0, max: 2000, step: 20, u: 'ms', hint: "The enemy's final blow: how long the slow-down holds." },
    { k: 'koRampMs', d: 550, min: 0, max: 2000, step: 20, u: 'ms', hint: "The enemy's final blow: how long it takes to ease back to full speed." },
    { k: 'koZoom', d: .35, min: 0, max: .8, step: .05, u: '', hint: "The enemy's final blow: how far the camera closes in on it. 0: it stays put." },
    { k: 'koZoomIn', d: 250, min: 20, max: 2000, step: 10, u: 'ms', hint: "The enemy's final blow: how long the camera takes to close in." },
    { k: 'koZoomHold', d: 700, min: 0, max: 3000, step: 10, u: 'ms', hint: "The enemy's final blow: how long it holds there." },
    { k: 'koZoomOut', d: 600, min: 20, max: 3000, step: 10, u: 'ms', hint: "The enemy's final blow: how long it takes to pull back out." },
    { k: 'testKoImpact', t: 'btn', label: 'Try a final blow', hint: "The enemy's final-blow impact now (in a fight), or in the middle of the screen." },
    { k: 'impactFall', d: 1, t: 'tog', hint: 'On the final blow that fells Kit: a long impact, time nearly stopped, and the camera closing in on her.' },
    { k: 'fallImpactMs', d: 550, min: 0, max: 1500, step: 10, u: 'ms', hint: "Kit's fall: how long its ink frames last." },
    { k: 'fallFlickMs', d: 34, min: 17, max: 500, step: 1, u: 'ms', hint: "Kit's fall: how long each flash holds before it swaps. Higher is slower." },
    { k: 'fallSlow', d: .04, min: .02, max: 1, step: .01, u: '×', hint: "Kit's fall: how fast the world runs in the slow-down." },
    { k: 'fallSlowMs', d: 2200, min: 0, max: 5000, step: 50, u: 'ms', hint: "Kit's fall: how long the slow-down holds." },
    { k: 'fallRampMs', d: 1400, min: 0, max: 4000, step: 50, u: 'ms', hint: "Kit's fall: how long it takes to ease back to full speed." },
    { k: 'fallZoom', d: .55, min: 0, max: .85, step: .05, u: '', hint: "Kit's fall: how far the camera closes in on her (0: not at all). It holds until the rewind." },
    { k: 'fallZoomMs', d: 900, min: 50, max: 3000, step: 50, u: 'ms', hint: "Kit's fall: how long the camera takes to close in." },
    { k: 'fallZoomOut', d: 900, min: 50, max: 3000, step: 50, u: 'ms', hint: "Kit's fall: how long the camera takes to pull back out when the rewind starts." },
    { k: 'testFallImpact', t: 'btn', label: "Try Kit's fall", hint: "Kit's fall impact and zoom now, in a fight (the camera pulls back after a few seconds)." },
  ]},
  { h: 'Card draft', rows: [
    { k: 'draftDeal', d: 5, min: 1, max: 8, step: 1, u: '', hint: 'Cards each Focus deals into the draft (relics like Seer\'s Lens add to it).' },
    { k: 'draftBlur', d: 1, min: 0, max: 4, step: .25, u: 'px', hint: 'How much the fight blurs behind the draft, in art pixels.' },
    { k: 'draftDim', d: .25, min: 0, max: .8, step: .05, u: '', hint: 'How much the fight darkens behind the draft.' },
    { k: 'drawAnim', d: 1, t: 'tog', hint: 'Deal the cards in from the deck each turn (GSAP).' },
    { k: 'drawMs', d: 480, min: 80, max: 1500, step: 10, u: 'ms', hint: 'How long one card takes to fly from the deck to its place.' },
    { k: 'drawStagger', d: 240, min: 0, max: 800, step: 10, u: 'ms', hint: 'The gap between one card leaving the deck and the next.' },
    { k: 'fanOverlap', d: .18, min: 0, max: .7, step: .01, u: '', hint: 'How much each card in the draft overlaps the one before it, as a share of its width (more when they would run off the screen).' },
    { k: 'fanAngle', d: 2, min: 0, max: 10, step: .25, u: '°', hint: 'How much each card turns from the middle of the fan.' },
    { k: 'fanArc', d: .012, min: 0, max: .08, step: .002, u: '', hint: 'How far the outer cards drop, for the arc (share of a card\'s height, growing outward).' },
    { k: 'fanLift', d: .1, min: 0, max: .4, step: .01, u: '', hint: 'How far the card under the cursor rises, as a share of its height.' },
    { k: 'fanGrow', d: 1.12, min: 1, max: 1.5, step: .01, u: '×', hint: 'How much the card under the cursor grows.' },
    { k: 'cardVol', d: .3, min: 0, max: 2, step: .05, u: '×', hint: 'The card-handling sounds overall (very quiet), under the master Volume.' },
    { k: 'cardFoley', d: 1, t: 'tog', hint: 'The draft uses the recorded card Foley (a real deck) instead of the card-handling pack. Playing cards in the fight and reshuffling keep the pack.' },
    { k: 'cardFoleyVol', d: 1, min: 0, max: 3, step: .05, u: '×', hint: 'The recorded Foley against the pack (on top of cardVol).' },
    { k: 'cardDealVol', d: 1.8, min: 0, max: 4, step: .1, u: '×', hint: 'The deal: each card drawn and landing (on top of cardVol; a little louder than the rest).' },
    { k: 'cardHoverVol', d: .35, min: 0, max: 2, step: .05, u: '×', hint: 'Moving across the cards (on top of cardVol).' },
    { k: 'cardPlayVol', d: .5, min: 0, max: 2, step: .05, u: '×', hint: 'A card flicked out in the fight, under its attack (on top of cardVol).' },
    { k: 'drawAfterClash', d: 350, min: 0, max: 1500, step: 25, u: 'ms', hint: 'After the opening clash, a beat before the cards are dealt, so its hit stands on its own.' },
    { k: 'drawTilt', d: 12, min: 0, max: 45, step: 1, u: '°', hint: 'How tilted a card leaves the deck, straightening as it lands.' },
  ]},
  { h: 'HUD', rows: [
    { k: 'hudBarW', d: 26, min: 10, max: 50, step: 1, u: '%', hint: "How far Kit's health and Focus run out of her portrait, as a share of the screen's width." },
    { k: 'hudCut', d: .85, min: 0, max: 2, step: .05, u: '', hint: 'The diagonal cut at their end: how far the bottom is cut back, as a share of the bars\' height.' },
    { k: 'hudHpShare', d: 1.6, min: .5, max: 3, step: .05, u: '×', hint: 'How thick the health bar is against the Focus gauge under it.' },
    { k: 'hudGhostMs', d: 450, min: 0, max: 2000, step: 50, u: 'ms', hint: 'After a hit, how long the health lost lingers (pale) before it drains away.' },
    { k: 'hudGhostDrain', d: .8, min: .1, max: 4, step: .1, u: '/s', hint: 'How fast it drains, in whole bars a second.' },
    { k: 'hudShake', d: 1.5, min: 0, max: 6, step: .25, u: 'px', hint: 'How hard a hit rattles the health (Kit\'s block and the enemy\'s bar), in art pixels at its strongest.' },
    { k: 'hudShakeMs', d: 260, min: 0, max: 1000, step: 10, u: 'ms', hint: 'How long the rattle takes to die away.' },
    { k: 'hudNumbers', d: 0, t: 'tog', hint: 'Show her HP as numbers on the bar.' },
    { k: 'hudFoeName', d: 0, t: 'tog', hint: "Show the enemy's name under its health (Boss · and Elite · too)." },
    { k: 'hudFlasks', d: 0, t: 'tog', hint: 'Show the flasks under the bars (hidden for now).' },
  ]},
  { h: 'HP portrait', rows: [
    { k: 'portOn', d: 1, t: 'tog', hint: "Kit's portrait by her HP bar: her chest up, reacting when she takes damage." },
    { k: 'portZoom', d: 1.25, min: .5, max: 4, step: .25, u: '×', hint: 'How far it zooms in on her: 1 is the size she is in the art (each pixel rounded to whole screen pixels).' },
    { k: 'portFlashMs', d: 180, min: 0, max: 800, step: 10, u: 'ms', hint: 'The red flash when she takes damage.' },
    { k: 'portFlash', d: .8, min: 0, max: 1, step: .05, u: '', hint: 'How red that flash gets.' },
    { k: 'portHurtMs', d: 450, min: 0, max: 1500, step: 10, u: 'ms', hint: 'How long it shows her hurt pose after a hit.' },
    { k: 'portDrop', d: 0, min: 0, max: 4, step: 1, u: 'px', hint: 'How far her head dips in the portrait while she is hurt (0: it stays where it is).' },
    { k: 'portShake', d: 2, min: 0, max: 6, step: 1, u: 'px', hint: 'How far it jolts on a hit, in art pixels.' },
    { k: 'portLow', d: .33, min: 0, max: 1, step: .01, u: '', hint: 'Below this share of her HP it stays in the hurt pose and pulses red.' },
    { k: 'portPulseMs', d: 900, min: 200, max: 3000, step: 50, u: 'ms', hint: 'One red pulse at low HP.' },
    { k: 'portPulse', d: .45, min: 0, max: 1, step: .05, u: '', hint: 'How red that pulse gets.' },
  ]},
  { h: 'Fight end', rows: [
    { k: 'endHoldMs', d: 1700, min: 0, max: 5000, step: 50, u: 'ms', hint: 'After a fight is won, how long Vanquished holds before the run moves on. A loss waits for YOU DIED and the rewind instead, if they take longer.' },
    { k: 'labRestartMs', d: 2600, min: 0, max: 6000, step: 100, u: 'ms', hint: 'In the Testing Grounds, how long after a fight ends before it starts again.' },
    { k: 'miniEndMs', d: 1800, min: 0, max: 5000, step: 50, u: 'ms', hint: 'After a Future Events minigame ends, how long before its result shows.' },
  ] },
  { h: 'Death', rows: [
    { k: 'youDiedOn', d: 1, t: 'tog', hint: 'When Kit falls, YOU DIED across the screen, after Elden Ring. The game moves on once it has held.' },
    { k: 'youDiedDelay', d: 600, min: 0, max: 3000, step: 50, u: 'ms', hint: 'From the fall to the banner starting to fade in.' },
    { k: 'youDiedFade', d: 1200, min: 0, max: 4000, step: 50, u: 'ms', hint: 'How long the banner takes to fade in.' },
    { k: 'youDiedHold', d: 1800, min: 0, max: 6000, step: 100, u: 'ms', hint: 'How long it stays up, faded in, before the game moves on.' },
    { k: 'youDiedGrow', d: .08, min: 0, max: .4, step: .01, u: '×', hint: 'How much the words grow while the banner is up.' },
    { k: 'youDiedDim', d: .25, min: 0, max: 1, step: .05, u: '', hint: 'How much the whole screen darkens behind the band.' },
    { k: 'testYouDied', t: 'btn', label: 'Try it', hint: 'Show the banner now, without dying.' },
    { k: 'rewindOn', d: 1, t: 'tog', hint: 'After YOU DIED, the last moments of the fight play backwards like a rewinding tape, then the run goes on.' },
    { k: 'rewindMs', d: 1500, min: 300, max: 5000, step: 100, u: 'ms', hint: 'How long the rewind plays.' },
    { k: 'rewindVol', d: 1, min: 0, max: 2, step: .05, u: '×', hint: 'The tape sound\'s volume, on top of the master volume.' },
    { k: 'rewindSpan', d: 3000, min: 500, max: 8000, step: 250, u: 'ms', hint: 'How much of the fight it winds back (longer than the rewind plays faster).' },
  ]},
  { h: 'Guard and deflect', rows: [
    { k: 'blockCut', d: .7, min: 0, max: 1, step: .05, u: '', hint: 'Share of damage a held guard stops.' },
    { k: 'blockPost', d: 2.2, min: 0, max: 5, step: .1, u: '×', hint: 'Posture a guarded hit costs you, per point of damage.' },
    { k: 'postRegen', d: 45, min: 5, max: 150, step: 5, u: '/s', hint: 'Your posture drains once you have not guarded a hit for 0.6 s.' },
    { k: 'gbreakMs', d: 900, min: 200, max: 2500, step: 50, u: 'ms', hint: 'How long you stagger when your posture breaks.' },
    { k: 'parryWin', d: 150, min: 40, max: 400, step: 10, u: 'ms', hint: 'Deflect window after pressing guard.' },
    { k: 'parryWhiff', d: 250, min: 0, max: 800, step: 10, u: 'ms', hint: 'Pressing again this soon opens no window: no mashing.' },
    { k: 'postGain', d: 34, min: 0, max: 100, step: 1, u: '', hint: 'Enemy posture per deflect.' },
    { k: 'breakMs', d: 2000, min: 500, max: 5000, step: 100, u: 'ms', hint: 'How long a broken enemy stays broken.' },
    { k: 'bstunMelee', d: 120, min: 0, max: 800, step: 10, u: 'ms' },
    { k: 'bstunRanged', d: 450, min: 0, max: 1200, step: 10, u: 'ms' },
  ]},
  { h: 'Flask and focus', rows: [
    { k: 'focusMs', d: 1200, min: 300, max: 3000, step: 50, u: 'ms', hint: 'Holding Focus this long slows time all the way to a stop, and the draft opens.' },
    { k: 'focusCurve', d: 1, min: .3, max: 3, step: .1, u: '', hint: 'How time slows while Focus charges. 1: evenly. Above 1: sharply at first. Below 1: late, near the stop.' },
    { k: 'focusDrainMs', d: 400, min: 0, max: 2000, step: 50, u: 'ms', hint: 'Let go early and a full charge drains away in this long, time speeding back up. 0: at once.' },
    { k: 'focusGrey', d: .5, min: 0, max: 1, step: .05, u: '', hint: 'How much colour drains from the picture as time slows. 0: none.' },
    { k: 'boutMs', d: 8000, min: 1000, max: 20000, step: 500, u: 'ms', hint: 'Focus unlocks this long into each bout.' },
    { k: 'slowMult', d: 1.8, min: 1, max: 4, step: .1, u: '×', hint: 'Steps take this much longer while drinking.' },
    { k: 'flaskHeal', d: 60, min: 10, max: 200, step: 5, u: 'HP' },
    { k: 'drinkMs', d: 900, min: 300, max: 2000, step: 50, u: 'ms' },
    { k: 'flasks', d: 3, min: 0, max: 9, step: 1, u: '' },
    { k: 'hitCancel', d: 1, t: 'tog', hint: 'Taking damage cancels a Focus charge.' },
    { k: 'turnBanner', d: 1, t: 'tog' }, { k: 'turnMs', d: 1300, min: 400, max: 3000, step: 50, u: 'ms' },
  ]},
  { h: 'Dodge', rows: [
    { k: 'dodgeOn', d: 0, t: 'tog', hint: 'Dodge is switched off for now. On: the dodge button rolls you through attacks again.' },
    { k: 'dodgeIf', d: 220, min: 50, max: 600, step: 10, u: 'ms', hint: 'Invulnerable for this long.' },
    { k: 'dodgeCd', d: 500, min: 0, max: 2000, step: 50, u: 'ms' },
  ]},
  { h: 'Card codes', rows: [
    { k: 'codes', d: 1, t: 'tog', hint: 'The cards picked in one draft must all be the same card, or all share a code (* goes with any). Off: any picks.' },
  ]},
  { h: 'Opponent', rows: [
    { k: 'enemyDmg', d: 1, min: 0, max: 3, step: .05, u: '×' },
    { k: 'bossSeqSpeed', d: 1, min: .5, max: 2, step: .05, u: '', hint: "Act bosses: how fast their sequences play. Above 1 every tell and impact comes sooner." },
    { k: 'bossRecScale', d: 1, min: .3, max: 2, step: .05, u: '', hint: "Act bosses: the recovery after each sequence, compared with its written length. The 1.3 s clean opening scales with it." },
    { k: 'bossPhase', d: 0, min: 0, max: 3, step: 1, u: '', hint: 'Act bosses: lock the phase for testing. 0 follows HP; 1 to 3 hold that phase.' },
    { k: 'bossSeq', d: 0, min: 0, max: 5, step: 1, u: '', hint: 'Act bosses: force one sequence for testing. 0 plays them normally; 1 to 5 repeat A to E.' },
    { k: 'bossTimeline', d: 0, t: 'tog', hint: "Act bosses: show the current phase, sequence and beat at the top of the fight, for testing." },
    { k: 'duoChance', d: .3, min: 0, max: 1, step: .05, u: '', hint: 'Chance that a regular fight (never an elite or boss) has two enemies: a second, different regular enemy joins it.' },
    { k: 'duoAtkRate', d: .333, min: .05, max: 1, step: .01, u: '', hint: 'While two enemies are alive, each attacks this often compared with fighting alone (0.33 = a third as often). Once one falls, the other attacks at its normal rate again.' },
    { k: 'duoStagger', d: 900, min: 0, max: 4000, step: 50, u: 'ms', hint: "Extra wait before the second enemy's first attack, so the two don't open together." },
    { k: 'duoHp', d: 1, min: .3, max: 1.5, step: .05, u: '', hint: "Each enemy's HP in a two-enemy fight, compared with fighting it alone." },
    { k: 'atkGap', d: 1900, min: 500, max: 5000, step: 50, u: 'ms', hint: 'Scales the time between attacks (1900 = as authored).' },
    { k: 'enemyMove', d: 1, t: 'tog' }, { k: 'enemyAtk', d: 1, t: 'tog' }, { k: 'seek', d: 1, t: 'tog' }, { k: 'punish', d: 1, t: 'tog' },
    { k: 'hazards', d: 1, t: 'tog' },
    { k: 'holeMs', d: 5000, min: 500, max: 20000, step: 250, u: 'ms', hint: 'How long a broken panel stays a hole before it repairs, unless the attack or card that broke it says otherwise.' },
    { k: 'crackMs', d: 0, min: 0, max: 30000, step: 500, u: 'ms', hint: 'How long a crack lasts before the panel mends. 0: it stays until it breaks.' },
    { k: 'crackStepBreak', d: 1, t: 'tog', hint: 'Battle Network rule: stepping off a cracked panel breaks it into a hole, for Kit and the enemy alike.' },
    { k: 'fireTick', d: 6, min: 0, max: 30, step: 1, u: 'HP' },
  ]},
  { h: 'Road: gold, pedlar, campfire', rows: [
    { k: 'goldStart', d: 60, min: 0, max: 500, step: 5, u: 'g' }, { k: 'goldFight', d: 35, min: 0, max: 200, step: 5, u: 'g', hint: 'Per won fight, ± 5. Elites pay 1.6×.' },
    { k: 'priceCommon', d: 45, min: 0, max: 300, step: 5, u: 'g' }, { k: 'priceUncommon', d: 70, min: 0, max: 300, step: 5, u: 'g' },
    { k: 'priceRare', d: 110, min: 0, max: 400, step: 5, u: 'g' }, { k: 'priceRelic', d: 130, min: 0, max: 400, step: 5, u: 'g' },
    { k: 'priceRemove', d: 60, min: 0, max: 300, step: 5, u: 'g' },
    { k: 'campFireVol', d: .35, min: 0, max: 2, step: .05, u: '×', hint: 'The campfire crackling while you are at one (it catches with the torch sound as you arrive).' },
    { k: 'restPct', d: 30, min: 0, max: 100, step: 5, u: '%', hint: 'Resting heals this share of max HP and refills the flasks.' },
    { k: 'digRelic', d: 35, min: 0, max: 100, step: 5, u: '%', hint: 'Chance that digging finds a relic; otherwise a pick of three cards.' },
    { k: 'pointsPerLevel', d: 1, min: 0, max: 5, step: 1, u: '', hint: 'Attribute points per floor finished.' },
    { k: 'mapWidth', d: 2, min: 1, max: 3, step: .25, u: '×', hint: 'The map is this many screens wide; the wheel pans it (up: on toward the boss; down: back).' },
    { k: 'mapStep', d: .5, min: .1, max: 2, step: .05, u: 'screens', hint: 'How far one wheel notch pans the map.' },
    { k: 'mapEase', d: 140, min: 0, max: 600, step: 10, u: 'ms', hint: 'How smoothly the map glides to where it was panned. 0: at once.' },
    { k: 'mapStick', d: 1.2, min: .2, max: 4, step: .1, u: 'screens/s', hint: "A pad's sticks pan the map this fast at full tilt (the d-pad picks the node)." },
    { k: 'mapFog', d: 0, t: 'tog', hint: 'The grid map\'s fog of war: tiles three or more columns ahead of yours are hidden. The boss always shows.' },
    { k: 'mapPitch', d: 89, min: 45, max: 89.5, step: .5, u: '°', hint: 'The grid map: how straight down the camera looks at the board. 90 would be straight down.' },
    { k: 'mapFit', d: 1.12, min: .8, max: 1.8, step: .02, u: '×', hint: 'The grid map: room around the board, the start and the boss. Higher is further out.' },
    { k: 'mapSeam', d: 1, t: 'tog', hint: 'The grid map: picking a fight tile glides the camera down into the fight (mapCamMs) with no screen wipe, and a won fight goes to its reward with no wipe either. Off: the wipe as before.' },
    { k: 'mapCamMs', d: 650, min: 0, max: 2000, step: 25, u: 'ms', hint: 'The grid map: how long the camera takes to rise overhead after a floor.' },
    { k: 'mapSwitch', d: .45, min: 0, max: 1, step: .05, hint: 'The grid map: the chance, per pair of neighbouring lanes per column, of a link that lets you change lanes. 0 keeps every lane straight; 1 links every pair.' },
    { k: 'mapLinkGap', d: .25, min: 0, max: 1, step: .05, hint: 'The grid map: how far each route line stops short of a tile\'s centre, in tiles.' },
    { k: 'mapHopMs', d: 420, min: 100, max: 1200, step: 20, u: 'ms', hint: 'The grid map: the head\'s hop to the tile you picked, before the floor starts.' },
    { k: 'chibiSize', d: .62, min: .3, max: 1.2, step: .02, u: 'tiles', hint: 'The grid map: the size of Kit\'s head on the board.' },
    { k: 'wipeMs', d: 260, min: 0, max: 900, step: 10, u: 'ms', hint: 'The pixel wipe between floors and into fights, each way. 0 is off.' },
  ]},
  { h: 'Sides', rows: [
    { k: 'flipHalf', d: 1, t: 'tog', hint: 'On by default. From halfway through each act on, fights flip (bosses never do): Kit stands on the right and the enemy on the left. Left and right swap with them, so right still steps toward Kit\'s back. Also in the Testing Grounds\' top bar.' },
    { k: 'flipLab', d: 0, t: 'tog', hint: 'Testing Grounds: fight flipped (each restart), to try the second half of an act.' },
  ]},
  { h: 'Treasure door', rows: [
    { k: 'doorChance', d: .1, min: 0, max: 1, step: .05, u: '', hint: 'Chance that a fight or elite has a door on your side. If it stands when you win, a rare ? opens beside you on the map.' },
    { k: 'doorHits', d: 2, min: 1, max: 6, step: 1, u: 'hits', hint: 'Enemy hits the door takes before it breaks.' },
    { k: 'doorLab', d: 0, t: 'tog', hint: 'Testing Grounds: always place a door.' },
  ]},
  { h: 'Camera', rows: [
    { k: 'camPan', d: 0, min: -4, max: 4, step: .05, u: '', hint: 'Slide the camera sideways, still facing the same way: positive moves it right, negative left. The map view ignores it.' },
    { k: 'camPitch', d: 25, min: 5, max: 60, step: 1, u: '°', hint: 'How far the camera looks down at the board.' },
    { k: 'camDist', d: 6.6, min: 3, max: 16, step: .1, u: '', hint: 'Distance from the board: the zoom. Lower is closer, at the same angle.' },
    { k: 'camFov', d: 34, min: 15, max: 60, step: 1, u: '°' },
    { k: 'camYaw', d: 0, min: -30, max: 30, step: 1, u: '°', hint: 'Turn the camera where it stands: positive points it right, negative left. The map view ignores it.' },
    { k: 'camLift', d: .3, min: -1, max: 3, step: .05, u: '', hint: 'Aim above the board: lowers it in the frame and shows more sky.' },
    { k: 'camSway', d: .5, min: 0, max: 2, step: .1, u: '', hint: 'A slow drift, so the diorama breathes.' },
    { k: 'zoomPixelSnap', d: 0, t: 'tog', hint: 'Off: sprites grow smoothly with a camera zoom. On: in whole-pixel steps (crisper pixels, but the growth steps).' },
    { k: 'pushAmt', d: .3, min: 0, max: .6, step: .02, u: '', hint: 'How far a push-in closes on its target (P to test).' },
    { k: 'pushMs', d: 700, min: 200, max: 2000, step: 50, u: 'ms' },
    { k: 'shake', d: 1, min: 0, max: 3, step: .1, u: '×' },
  ]},
  { h: 'Light', rows: [
    { k: 'exposure', d: 1.15, min: .3, max: 3, step: .05, u: '' },
    { k: 'moon', d: 1.1, min: 0, max: 4, step: .05, u: '', hint: 'Cold moonlight from behind-left; casts the shadows.' },
    { k: 'sky', d: .55, min: 0, max: 2, step: .05, u: '', hint: 'Dusk sky fill.' },
    { k: 'brazier', d: 7, min: 0, max: 30, step: .5, u: '', hint: 'Brazier light.' },
    { k: 'flicker', d: .25, min: 0, max: 1, step: .05, u: '' },
    { k: 'spriteGlow', d: .45, min: 0, max: 1, step: .05, u: '', hint: 'How much the sprites hold their own colours in the dark.' },
  ]},
  { h: 'Post', rows: [
    { k: 'bloom', d: .75, min: 0, max: 3, step: .05, u: '' },
    { k: 'bloomThresh', d: .82, min: 0, max: 2, step: .02, u: '' },
    { k: 'renderScale', d: 2, min: 0, max: 4, step: 1, u: '×', hint: 'How finely the 3D world is drawn: 1 is 480x270, 2 is 960x540 and so on (0: match the screen, up to 4). Sprites and textures stay hard-edged pixel art at every scale; light, fog and blur get smoother. Costs speed.' },
    { k: 'tiltShift', d: 1, min: 0, max: 2, step: .05, u: '×', hint: "The miniature look: blur above and below a band across the board, at this share of the stage's own amount (only some stages have it)." },
    { k: 'showFps', d: 0, t: 'tog', hint: 'Show frames per second and the time each frame takes (under 16.7 ms is 60 fps), with the render scale.' },
    { k: 'dof', d: .85, min: 0, max: 1, step: .05, u: '', hint: 'Tilt-shift blur on the background and foreground.' },
    { k: 'dofRange', d: 4, min: .5, max: 10, step: .1, u: '', hint: 'Depth kept sharp around the board.' },
    { k: 'vignette', d: .45, min: 0, max: 1, step: .05, u: '' },
    { k: 'saturation', d: .92, min: 0, max: 1.6, step: .02, u: '' },
    { k: 'levels', d: 48, min: 8, max: 256, step: 4, u: '', hint: 'Colour levels per channel, with ordered dithering. 256 is off.' },
  ]},
  { h: 'Air', rows: [
    { k: 'embers', d: 140, min: 0, max: 500, step: 10, u: '' },
    { k: 'ash', d: 220, min: 0, max: 800, step: 10, u: '' },
    { k: 'wind', d: .35, min: -2, max: 2, step: .05, u: '' },
  ]},
  { h: 'Main menu', rows: [
    { k: 'introOn', d: 1, t: 'tog', hint: 'Play the opening once per page load. Any key, click or button skips it.' },
    { k: 'introFullscreen', d: 1, t: 'tog', hint: 'Going full screen on the main menu plays the opening from the start, with Tuning and Scenes closed: one click to show it to someone.' },
    { k: 'introDark', d: 1900, min: 0, max: 6000, step: 100, u: 'ms', hint: 'Darkness and the moon, before the first sconce lights.' },
    { k: 'introGap1', d: 2100, min: 200, max: 5000, step: 50, u: 'ms', hint: 'Between the first sconce and the second: the long wait.' },
    { k: 'introGap', d: 850, min: 200, max: 3000, step: 50, u: 'ms', hint: 'Between each later sconce and the next.' },
    { k: 'music', d: .2, min: 0, max: 1, step: .05, u: '', hint: 'Music volume, under the master Volume (Settings has both).' },
    { k: 'settingsDuck', d: .5, min: 0, max: 1, step: .05, u: '×', hint: 'The menu music plays at this share of its volume while Settings is open (1: no change).' },
    { k: 'sconceVol', d: .45, min: 0, max: 2, step: .05, u: '×', hint: 'How loud a sconce is as it catches (1 was the old level).' },
    { k: 'fireVol', d: .1, min: 0, max: 2, step: .05, u: '×', hint: "The fires crackling on the menu: they start with the first sconce, and stay while you're on the menu." },
    { k: 'fireRise', d: 1.3, min: 1, max: 3, step: .05, u: '×', hint: 'How much louder the crackling gets once the second sconce is lit.' },
    { k: 'introSconces', d: 3, min: 1, max: 8, step: 1, u: '', hint: 'How many sconces light, nearest first.' },
    { k: 'introTitle', d: 1000, min: 0, max: 4000, step: 50, u: 'ms', hint: 'After the last sconce, until the blurred title starts to show.' },
    { k: 'introBlur', d: 2600, min: 300, max: 6000, step: 100, u: 'ms', hint: 'The title fading in, white and out of focus, before it snaps sharp and catches fire.' },
    { k: 'musicLead', d: 1200, min: 0, max: 15000, step: 50, u: 'ms', hint: 'How long before the title snaps (and catches fire) the menu\'s song starts. It fades in over this time and is at full volume on the snap.' },
    { k: 'musicFrom', d: 0, min: 0, max: 60, step: .1, u: 's', hint: 'Where in the song it starts playing.' },
    { k: 'replayIntro', t: 'btn', label: 'Replay the opening', hint: 'Play the menu\'s opening again, with its music, to try the timings. On the main menu only.' },
    { k: 'titleFire', d: 2.5, min: 0, max: 5, step: .1, u: '', hint: 'How hard the title burns once lit: more and taller flames. 0 puts it out.' },
    { k: 'menuSnow', d: 4000, min: 0, max: 8000, step: 50, u: '', hint: 'How many flakes are falling on the night road. 0 is none.' },
    { k: 'menuMoon', d: 1.8, min: 0, max: 4, step: .05, u: '', hint: 'Moonlight on the night road.' },
    { k: 'menuSconce', d: 9, min: 0, max: 30, step: .5, u: '', hint: 'A lit sconce\'s light.' },
    { k: 'menuFog', d: .026, min: 0, max: .12, step: .002, u: '', hint: 'Night fog down the road.' },
    { k: 'menuDof', d: .2, min: 0, max: 1.5, step: .05, u: '', hint: 'Depth of field on the night road.' },
    { k: 'menuDofRange', d: 22, min: 1, max: 60, step: 1, u: 'm', hint: 'How deep the night road stays sharp around the second sconce.' },
  ]},
  { h: 'Acts', rows: [
    { k: 'devMap', d: 0, t: 'tog', hint: 'Dev: every node on the map can be picked, any floor, the boss too. Off for real play.' },
    { k: 'jumpAct1', t: 'btn', label: 'Jump to act 1', hint: 'Dev: go to the start of act 1 now (a run starts with the starter deck if none is going).' },
    { k: 'jumpAct2', t: 'btn', label: 'Jump to act 2', hint: 'Dev: go to the start of act 2 now.' },
    { k: 'jumpAct3', t: 'btn', label: 'Jump to act 3', hint: 'Dev: go to the start of act 3 now.' },
    { k: 'acts', d: 3, min: 1, max: 3, step: 1, u: '', hint: 'How many acts a run has (content/acts.js lists them in order). Takes effect from the next act.' },
    { k: 'actHpStep', d: .25, min: 0, max: 1, step: .05, u: '×', hint: 'How much more HP enemies have each act: act 2 has 1 + this, act 3 has 1 + twice this.' },
    { k: 'actDmgStep', d: .15, min: 0, max: 1, step: .05, u: '×', hint: 'How much harder enemies hit each act, the same way.' },
    { k: 'actHeal', d: 1, min: 0, max: 1, step: .05, u: '', hint: 'How much of Kit\'s max HP comes back between acts (1 is all of it). Flasks refill too.' },
  ]},
  { h: 'Achievements', rows: [
    { k: 'achToastMs', d: 4000, min: 1000, max: 12000, step: 250, u: 'ms', hint: 'How long the achievement pop-up stays in the bottom right corner before it slides away.' },
    { k: 'achToastSnd', d: 1, t: 'tog', hint: 'A chime when an achievement pop-up appears.' },
    { k: 'achTest', t: 'btn', label: 'Show a test pop-up', hint: 'Shows the pop-up for First Blood without unlocking anything.' },
    { k: 'achReset', t: 'btn', label: 'Reset achievements', hint: 'Locks every achievement again in this browser and zeroes the fights-won count, so the pop-ups can be seen again.' },
  ]},
  { h: 'Cutscenes', rows: [
    { k: 'scenesOn', d: 1, t: 'tog', hint: 'Scenes play when their trigger fires. Off: only the Director plays them.' },
    { k: 'sceneCps', d: 48, min: 10, max: 160, step: 2, u: '/s', hint: 'How fast the words type out, in letters a second. Confirm shows them all at once.' },
    { k: 'sceneBlips', d: 1, t: 'tog', hint: 'A soft blip as the words type out.' },
    { k: 'sceneDim', d: .45, min: 0, max: 1, step: .05, u: '', hint: 'How dark the game is behind a scene (>> dim changes it within one).' },
  ]},
];

export const DEF = Object.fromEntries(GROUPS.flatMap(g => g.rows.filter(r => r.t !== 'btn').map(r => [r.k, r.d])));
export const RACK_ACTIONS = {};
export const T = { ...DEF };
const RESET = { 1: ['titleFire', 'menuSnow'], 2: ['clashFreeze'], 3: ['clashShake'], 4: ['clashFreeze', 'clashBandSlow'], 5: ['camPitch', 'camDist', 'camLift'], 6: ['camPitch', 'camDist', 'camFov'], 7: ['rainVol'], 8: ['rainVol'], 9: ['portZoom'], 10: ['drawStagger', 'drawMs'], 11: ['portZoom', 'hudHpShare'], 12: ['portZoom'] };
try {
  const saved = JSON.parse(localStorage.getItem(KEY) || '{}'), done = +(localStorage.getItem(KEY + '.reset') || 0);
  for (const [n, keys] of Object.entries(RESET)) if (+n > done) for (const k of keys) delete saved[k];
  Object.assign(T, saved); localStorage.setItem(KEY + '.reset', String(Math.max(0, ...Object.keys(RESET).map(Number))));
} catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(Object.entries(T).filter(([k, v]) => DEF[k] !== v)))); } catch (e) {} };
export const tuningText = () => JSON.stringify(Object.fromEntries(Object.entries(T).filter(([k, v]) => k in DEF && DEF[k] !== v)));
export function applyTuning(text) {
  let o; try { o = JSON.parse(text); } catch (e) { return -1; }
  if (!o || typeof o !== 'object' || Array.isArray(o)) return -1;
  const got = Object.entries(o).filter(([k, v]) => k in DEF && typeof DEF[k] === 'number' && typeof v === 'number' && isFinite(v));
  Object.assign(T, DEF, Object.fromEntries(got)); save(); return got.length;
}
const rackRows = {};
export function refreshRack(k) { if (rackRows[k]) rackRows[k](); }
export function setT(k, v) { T[k] = v; save(); }

export function buildRack(el) {
  const fmt = (r, v) => (Math.abs(v) >= 100 || Number.isInteger(r.step) ? Math.round(v) : (+v).toFixed(2)) + (r.u ? ' ' + r.u : '');
  el.innerHTML = '';
  const abc = (a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' });
  for (const g of [...GROUPS].sort((a, b) => abc(a.h, b.h))) {
    const det = document.createElement('details');
    const sum = document.createElement('summary'); sum.textContent = g.h; det.append(sum);
    for (const r of [...g.rows].sort((a, b) => abc(a.label || a.k, b.label || b.k))) {
      const row = document.createElement('label'); row.className = 'rk';
      const name = document.createElement('span'); name.textContent = r.k; if (r.hint) row.title = r.hint;
      if (r.t === 'btn') {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'rkbtn'; b.textContent = r.label || r.k; if (r.hint) b.title = r.hint;
        b.addEventListener('click', () => RACK_ACTIONS[r.k]?.()); det.append(b); continue;
      }
      if (r.t === 'pick') {
        const sel = document.createElement('select'); sel.className = 'rksel'; if (r.hint) sel.title = r.hint;
        sel.innerHTML = `<option value="">${r.label}</option>` + r.opts.map(([v, t]) => `<option value="${v}">${t}</option>`).join('');
        sel.addEventListener('change', () => { const v = sel.value; sel.value = ''; sel.blur(); if (v) RACK_ACTIONS[r.k]?.(v); });
        det.append(sel); continue;
      }
      if (r.t === 'tog') {
        row.classList.add('tog');
        const inp = document.createElement('input'); inp.type = 'checkbox'; inp.checked = !!T[r.k];
        inp.addEventListener('change', () => { T[r.k] = inp.checked ? 1 : 0; save(); });
        rackRows[r.k] = () => { inp.checked = !!T[r.k]; };
        row.append(name, inp); det.append(row); continue;
      }
      const val = document.createElement('output'); val.textContent = fmt(r, T[r.k]);
      const inp = document.createElement('input'); Object.assign(inp, { type: 'range', min: r.min, max: r.max, step: r.step, value: T[r.k] });
      inp.addEventListener('input', () => { T[r.k] = +inp.value; val.textContent = fmt(r, T[r.k]); save(); });
      rackRows[r.k] = () => { inp.value = T[r.k]; val.textContent = fmt(r, T[r.k]); };
      row.append(name, val, inp); det.append(row);
    }
    el.append(det);
  }
  const io = document.createElement('div'); io.className = 'rk-io';
  const copyB = document.createElement('button'), pasteB = document.createElement('button');
  copyB.type = pasteB.type = 'button'; copyB.textContent = 'Copy'; pasteB.textContent = 'Paste';
  copyB.title = 'Put the settings you have changed on the clipboard, to send someone or keep.'; pasteB.title = 'Set the Tuning from copied settings (everything else goes back to its default).';
  const box = document.createElement('textarea'); box.className = 'rk-box'; box.hidden = true; box.spellcheck = false; box.setAttribute('aria-label', 'Tuning settings');
  const flash = (b, t) => { const t0 = b.textContent; b.textContent = t; setTimeout(() => { b.textContent = t0; }, 1100); };
  const take = text => { const n = applyTuning(text); if (n < 0) return false; buildRack(el); const p = el.querySelector('.rk-io button:last-child'); if (p) flash(p, 'Pasted'); return true; };
  copyB.addEventListener('click', async () => {
    const text = tuningText();
    try { await navigator.clipboard.writeText(text); box.hidden = true; flash(copyB, 'Copied'); }
    catch (e) { box.hidden = false; box.value = text; box.dataset.mode = 'copy'; box.focus(); box.select(); }
  });
  pasteB.addEventListener('click', async () => {
    try { const text = await navigator.clipboard.readText(); if (!take(text)) flash(pasteB, 'Not settings'); }
    catch (e) { box.hidden = false; box.value = ''; box.dataset.mode = 'paste'; box.focus(); }
  });
  box.addEventListener('input', () => { if (box.dataset.mode === 'paste' && take(box.value)) box.hidden = true; });
  io.append(copyB, pasteB); el.append(io, box);
  const reset = document.createElement('button'); reset.type = 'button'; reset.textContent = 'Reset all';
  reset.addEventListener('click', () => { Object.assign(T, DEF); save(); buildRack(el); });
  const restart = document.createElement('button'); restart.type = 'button'; restart.textContent = 'Restart the game';
  restart.title = 'Load the game again from the start (the main menu). Your Tuning and saved runs stay.';
  restart.addEventListener('click', () => location.reload());
  el.append(reset, restart);
}
