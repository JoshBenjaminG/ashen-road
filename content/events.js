// Events and the sites (pedlar, campfire) the road can hold. This is the source: edit it by hand
// (fields: CONTRACT.md, "Events"). Every choice's ops are listed there too.

export const EVENTS = {
  ember_keeper: {
    id: "ember_keeper",
    title: "The Ember Keeper",
    bg: "shrine",
    body: "A brazier stands in the ruined nave, and in it a single coal still glows. An old woman kneels beside it, feeding it splinters from the pews. Her hands are black to the wrist.\n\n“It was lit the day the king swore his oath,” she says, without looking up. “It goes out the day the last of us forgets.”\n\nShe holds out a knife, handle first. The coal pulses, faint as a held breath.",
    choices: [
      {
        label: "Bleed into the coal",
        hint: "Lose 30 HP. Upgrade 2 cards.",
        req: { minHp: 31 },
        ops: [{ op: "hp", n: -30 }, { op: "upgrade", pick: true }, { op: "upgrade", pick: true }],
        result: "The coal drinks and brightens. For a moment the old warmth is in your hands, and some of it stays.",
      },
      {
        label: "Fill your flask from the embers",
        hint: "Lose 20 Max HP. Gain 1 flask charge for the run.",
        ops: [{ op: "maxHp", n: -20 }, { op: "flasks", n: 1 }],
        result: "She ladles ash and light into your flask. It grows warm against your hip, and something under your ribs grows cold to match.",
      },
      {
        label: "Warm your hands and go",
        hint: "Heal 25 HP.",
        ops: [{ op: "hp", n: 25 }],
        result: "You sit with her a while. Neither of you speaks.",
      },
    ],
  },
  drowned_bells: {
    id: "drowned_bells",
    title: "The Drowned Bells",
    bg: "shrine",
    body: "The chapel floor gave way long ago. Where the bell tower stood there is a well of black water, wide as a road, and the bells hang somewhere beneath it.\n\nYou hear one. It rises through the water rather than the air, low and slow, so you feel it in your teeth before your ears.\n\nA rope runs from a beam above you down into the dark. Something is tied to it a body’s length below the surface, turning slowly. The water is very cold.",
    choices: [
      {
        label: "Climb down the rope",
        hint: "50%: gain an uncommon relic. 50%: lose 35 HP.",
        req: { minHp: 36 },
        ops: [
          {
            op: "chance",
            p: 0.5,
            then: [{ op: "relic", pool: "uncommon" }],
            else: [{ op: "hp", n: -35 }],
            thenText: "Your fingers close on a reliquary lashed to the rope. You come up gasping, holding it.",
            elseText: "The rope parts under your weight. You drag yourself back onto the stones, half drowned and empty-handed.",
          },
        ],
        result: "You go down hand over hand into the cold.",
      },
      {
        label: "Toll the drowned bell",
        hint: "Lose 10 Max HP. Remove a card.",
        req: { minDeck: 10 },
        ops: [{ op: "maxHp", n: -10 }, { op: "removeCard", pick: true }],
        result: "The bell answers from below. When the sound fades, something you carried has gone down with it.",
      },
      {
        label: "Leave the bells to sleep",
        hint: "No effect.",
        ops: [],
        result: "You back away from the edge. The tolling follows you a long way.",
      },
    ],
  },
  oathbreaker: {
    id: "oathbreaker",
    title: "The Oathbreaker",
    bg: "road",
    body: "An iron cage hangs from a dead tree at the roadside. The man inside has been there long enough that the crows have given up on him. His tabard is cut to rags where the crest was.\n\n“You have the look of someone who still keeps their word,” he says. His voice is dry as old paper. “I broke mine. It taught me things.”\n\nHe presses a hand to the bars. The skin over his knuckles is grey, and it does not bleed.",
    choices: [
      {
        label: "Learn what he learned",
        hint: "Add a random rare card. Add a curse.",
        ops: [{ op: "addCard", pool: "rare" }, { op: "addCard", pool: "curse" }],
        result: "He teaches you with a whisper and a turn of the wrist. When you walk on, his voice walks with you.",
      },
      {
        label: "Hear his confession",
        hint: "Transform a card.",
        ops: [{ op: "transform", pick: true }],
        result: "He tells you what he swore and why he broke it. Afterwards, one of your old habits no longer fits your hand.",
      },
      {
        label: "Leave him where he hangs",
        hint: "No effect.",
        ops: [],
        result: "He laughs as you go, a dry sound like a page turning.",
      },
    ],
  },
  sealed_reliquary: {
    id: "sealed_reliquary",
    title: "The Sealed Reliquary",
    bg: "shrine",
    body: "Behind the altar, a reliquary of tarnished gold sits in a niche, its lid sealed with grey wax and a single thumbprint. Something inside gives off a faint warmth.\n\nAt the foot of the altar a figure in rusted mail kneels with its sword across its knees. It has knelt so long that ash has drifted into the folds of its cloak. You cannot tell whether it breathes.\n\nWhen you step closer, its helm turns a finger’s width toward you, and stops.",
    choices: [
      {
        label: "Break the seal",
        hint: "Gain an uncommon relic. Then fight the guardian and win a normal reward.",
        ops: [{ op: "relic", pool: "uncommon" }, { op: "fight", enemy: "conscript" }],
        result: "The wax cracks under your thumb. Behind you, mail scrapes on stone as the guardian rises.",
      },
      {
        label: "Kneel beside the guardian",
        hint: "Upgrade a random card.",
        ops: [{ op: "upgrade", random: true }],
        result: "You kneel until your knees ache, and something you know settles deeper into you. The guardian has not moved.",
      },
      {
        label: "Leave it sealed",
        hint: "No effect.",
        ops: [],
        result: "You leave the warmth where it is. The helm turns back as you go.",
      },
    ],
  },
  ash_scribe: {
    id: "ash_scribe",
    title: "The Ash Scribe",
    bg: "shrine",
    body: "In a side chapel, a scribe sits at a lectern beneath a hole in the roof. Ash settles on the page as he writes, and he writes around it. The book is a roll of oaths: names, vows, and a line drawn through each one that was broken.\n\nHe finds your name without asking for it.\n\n“I can write a thing twice, and it will be twice as true,” he says. “Or I can strike it out. Ink costs what it costs.”",
    choices: [
      {
        label: "Have it written twice",
        hint: "Lose 15 HP. Duplicate a card.",
        req: { minHp: 16 },
        ops: [{ op: "hp", n: -15 }, { op: "duplicate", pick: true }],
        result: "He pricks your thumb and wets the nib. The second line is darker than the first.",
      },
      {
        label: "Have it struck out",
        hint: "Lose 25 HP. Remove 2 cards.",
        req: { minHp: 26, minDeck: 12 },
        ops: [{ op: "hp", n: -25 }, { op: "removeCard", pick: true }, { op: "removeCard", pick: true }],
        result: "He draws two careful lines and blots them with ash. You feel lighter, and a little emptier.",
      },
      {
        label: "Keep your name as it is",
        hint: "No effect.",
        ops: [],
        result: "He nods and returns to his page. The ash keeps falling.",
      },
    ],
  },
  last_pilgrim: {
    id: "last_pilgrim",
    title: "The Last Pilgrim",
    bg: "road",
    body: "A pilgrim sits against a milestone with her legs stretched out on the road, as if she has only stopped to rest. Her lantern is out. Her lips are blue, and the flask in her lap is empty.\n\nA small reliquary hangs from a cord around her neck. When your shadow falls across her, she opens her eyes.\n\n“I was taking it to the flame,” she says. “Is the flame still lit?”",
    choices: [
      {
        label: "Give her your flask",
        hint: "Lose 1 flask charge for the run. Gain a common relic.",
        ops: [{ op: "flasks", n: -1 }, { op: "relic", pool: "common" }],
        result: "She drinks, and a little colour returns to her lips. She presses the reliquary into your hand and asks you to carry it the rest of the way.",
      },
      {
        label: "Tell her it is still lit",
        hint: "Add a random uncommon card.",
        ops: [{ op: "addCard", pool: "uncommon" }],
        result: "She smiles and closes her eyes. Her lips go on moving after her breath has stopped, and you learn the prayer by heart.",
      },
      {
        label: "Walk on",
        hint: "No effect.",
        ops: [],
        result: "You step around her. Behind you, she asks again, more quietly.",
      },
    ],
  },
  gravediggers_wager: {
    id: "gravediggers_wager",
    title: "The Gravedigger’s Wager",
    bg: "road",
    body: "A row of fresh graves runs beside the road, each marked with a stick and a scrap of cloth. At the end of the row a gravedigger leans on his spade, rattling something in a closed fist.\n\n“Knucklebones,” he says, and opens his hand. They are small and yellow and very old. “I dig for whoever loses. Most days that’s me.”\n\nHe nods at your purse, then at the open grave beside him, as if the two are the same kind of hole.",
    choices: [
      {
        label: "Wager 40 gold",
        hint: "Lose 40 gold. 50%: win 100 gold.",
        req: { minGold: 40 },
        ops: [
          { op: "gold", n: -40 },
          {
            op: "chance",
            p: 0.5,
            then: [{ op: "gold", n: 100 }],
            else: [],
            thenText: "The bones come up all crowns. He pays you out of a sack that clinks like teeth.",
            elseText: "The bones come up all blanks. He pockets your gold and pats the earth beside him, kindly.",
          },
        ],
        result: "He throws without looking.",
      },
      {
        label: "Dig the next grave for him",
        hint: "Lose 15 HP. Upgrade a random card.",
        req: { minHp: 16 },
        ops: [{ op: "hp", n: -15 }, { op: "upgrade", random: true }],
        result: "The earth is cold and full of stones. By the time the hole is deep enough, your hands remember something they had forgotten.",
      },
      {
        label: "Walk on",
        hint: "No effect.",
        ops: [],
        result: "Behind you the bones rattle again, and the gravedigger laughs at his own luck.",
      },
    ],
  },
  blind_armorer: {
    id: "blind_armorer",
    title: "The Blind Armorer",
    bg: "shrine",
    body: "The armory burned years ago, but the forge at its heart is still warm. A woman works the bellows with her foot, her eyes milk-white, listening to the coals instead of watching them.\n\nRacks of blades line the walls, blackened and warped. One near the door is clean. Something moves among the racks at the back, heavy and slow, dragging iron across the floor.\n\n“Bring me what you carry,” she says. “Steel tells me where it has been.”",
    choices: [
      {
        label: "Pay her to work your steel",
        hint: "Lose 50 gold. Upgrade a card. Remove a card.",
        req: { minGold: 50, minDeck: 8 },
        ops: [{ op: "gold", n: -50 }, { op: "upgrade", pick: true }, { op: "removeCard", pick: true }],
        result: "She runs a thumb down each edge and sets one aside. “That one lies,” she says, and drops it in the coals.",
      },
      {
        label: "Take the clean blade from the rack",
        hint: "Add a random rare card. Then fight what lives at the back.",
        ops: [{ op: "addCard", pool: "rare" }, { op: "fight", enemy: "sapper" }],
        result: "The blade comes free with a sound like a held breath let go. At the back of the armory, the dragging stops, and something turns toward you.",
      },
      {
        label: "Warm yourself at her forge",
        hint: "Heal 20 HP.",
        ops: [{ op: "hp", n: 20 }],
        result: "She works on, and you sit by the coals until your hands stop shaking.",
      },
    ],
  },
  // ---- rare: only behind a treasure door (rare: true) ----
  gilded_vault: {
    id: "gilded_vault",
    title: "The Gilded Vault",
    rare: true,
    bg: "shrine",
    body: "The door you kept standing swings inward on a room the ash never reached. The air is dry and still. Gold leaf curls from the walls, and on a stone shelf three things wait, set out as if for a guest: a reliquary bound in wire, a sword in a lacquered sheath, and a purse heavy enough to tear its stitching.\n\nThere is room in your pack for one.",
    choices: [
      {
        label: "Open the reliquary",
        hint: "Gain a rare relic.",
        ops: [{ op: "relic", pool: "rare" }],
        result: "Inside, on a bed of grey silk, something old is still warm.",
      },
      {
        label: "Draw the sword",
        hint: "Add a rare card to your deck.",
        ops: [{ op: "addCard", pool: "rare" }],
        result: "It leaves the sheath without a sound, as if it had been waiting to.",
      },
      {
        label: "Take the purse",
        hint: "Gain 150 gold.",
        ops: [{ op: "gold", n: 150 }],
        result: "The stitching gives on the way out. You catch most of it.",
      },
    ],
  },
  quiet_armoury: {
    id: "quiet_armoury",
    title: "The Quiet Armoury",
    rare: true,
    bg: "shrine",
    body: "Behind the door, racks of arms stand in rows under a skylight choked with ash. Nothing here has rusted. A whetstone sits by the forge, and the forge, impossibly, is lit.\n\nA cot in the corner still has its blanket folded.",
    choices: [
      {
        label: "Work your steel",
        hint: "Upgrade 3 cards.",
        ops: [{ op: "upgrade", pick: true }, { op: "upgrade", pick: true }, { op: "upgrade", pick: true }],
        result: "The forge takes everything you give it and asks for nothing.",
      },
      {
        label: "Take two blades from the rack",
        hint: "Lose 8 Max HP. Add 2 rare cards to your deck.",
        ops: [{ op: "maxHp", n: -8 }, { op: "addCard", pool: "rare" }, { op: "addCard", pool: "rare" }],
        result: "They are heavier than they look, and so are you.",
      },
      {
        label: "Sleep on the cot",
        hint: "Heal to full.",
        ops: [{ op: "hp", n: 999 }],
        result: "You wake not knowing how long it's been. The forge is still lit.",
      },
    ],
  },
};

export const SITES = {
  shop: { title: "The Ash Pedlar", bg: "shop", label: "Pedlar", removeName: "Remove a card" },
  campfire: {
    title: "Campfire",
    bg: "camp",
    label: "Campfire",
    attune: { label: "Attune", title: "Attune" },
    body: "Someone kept this fire before you. The stones are blackened deep, and a spade stands in a mound of turned ash beside them, as if whoever dug here meant to come back.\n\nThe wood is dry. The night is long.",
    rest: {
      label: "Rest",
      result: "You sleep with your back to the stones. When you wake the fire is low and the ache has gone out of you.",
    },
    smith: {
      label: "Smith",
      title: "Smith a card",
      result: "You lay the steel in the coals until it glows the colour of the sky at dusk, then work it on a flat stone until the edge holds the firelight.",
    },
    dig: {
      label: "Dig",
      relic: "Under the ash the spade strikes metal. You lift it out, still warm.",
      cards: "The spade turns up a bundle wrapped in oilcloth. Inside, pages of someone’s teaching, kept dry.",
    },
    after: "The fire has burned down to coals. You could sit with it a while longer, or take to the road.",
    leave: { label: "Move on" },
  },
};
