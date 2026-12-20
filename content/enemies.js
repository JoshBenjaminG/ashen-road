
export const ENEMIES = {
  conscript: {
    id: "conscript",
    name: "Hollow Conscript",
    hp: 340,
    tier: "normal",
    move: { every: [1600, 2800], ms: 170 },
    gap: [1500, 2300],
    postureMult: 1.15,
    breakMs: 2200,
    punish: 650,
    attacks: [
      {
        id: "chop",
        name: "Overhead Chop",
        w: 3,
        pattern: "target",
        windup: 640,
        dmg: 26,
        parryable: true,
        kind: "physical",
        range: "melee",
        fx: "slash",
      },
      {
        id: "quake",
        name: "Quaking Cleave",
        w: 3,
        pattern: "wave",
        seek: true,
        travel: 230,
        windup: 660,
        dmg: 22,
        parryable: true,
        kind: "physical",
        range: "melee",
        fx: "slash",
      },
    ],
    phase2: {
      at: 0.5,
      gapMult: 0.85,
      banner: "The conscript remembers its drill",
      attacks: [
        {
          id: "twin_chop",
          name: "Twin Chop",
          w: 2,
          pattern: "target",
          windup: 600,
          dmg: 18,
          parryable: true,
          kind: "physical",
          range: "melee",
          fx: "slash",
          repeat: { n: 2, gap: 240 },
        },
        {
          id: "drill",
          name: "Drill and Cleave",
          w: 2,
          pattern: "target",
          windup: 620,
          dmg: 20,
          parryable: true,
          kind: "physical",
          range: "melee",
          fx: "slash",
          then: {
            id: "drill_wave",
            name: "Drill and Cleave",
            pattern: "wave",
            row: "player",
            travel: 210,
            windup: 560,
            dmg: 20,
            parryable: true,
            kind: "physical",
            range: "melee",
            fx: "slash",
            gap: 200,
          },
        },
      ],
    },
  },
  sentry: {
    id: "sentry",
    name: "Hollow Sentry",
    hp: 300,
    tier: "normal",
    move: { every: [1700, 2900], ms: 180 },
    gap: [1600, 2400],
    postureMult: 0.9,
    breakMs: 2000,
    punish: 650,
    attacks: [
      {
        id: "sentry_cut",
        name: "Sentry's Cut",
        w: 3,
        pattern: "target",
        windup: 620,
        dmg: 36,
        parryable: true,
        kind: "physical",
        range: "melee",
        fx: "slash",
      },
      {
        id: "advancing_cut",
        name: "Advancing Cut",
        w: 2,
        pattern: "wave",
        seek: true,
        travel: 240,
        windup: 680,
        dmg: 30,
        parryable: true,
        kind: "physical",
        range: "melee",
        fx: "slash",
      },
    ],
  },
  crimson: {
    id: "crimson",
    name: "Crimson Sentinel",
    hp: 330,
    tier: "normal",
    move: { every: [1500, 2600], ms: 180 },
    gap: [1500, 2300],
    postureMult: 0.95,
    breakMs: 2000,
    punish: 650,
    attacks: [
      {
        id: "crimson_cleave",
        name: "Crimson Cleave",
        w: 3,
        pattern: "target",
        windup: 620,
        dmg: 32,
        parryable: true,
        kind: "physical",
        range: "melee",
        fx: "slash",
      },
      {
        id: "sentinel_lunge",
        name: "Sentinel's Lunge",
        w: 2,
        pattern: "blink",
        windup: 660,
        dmg: 34,
        parryable: true,
        kind: "physical",
        range: "melee",
        fx: "thrust",
        recovery: 600,
      },
      {
        id: "thrown_dirk",
        name: "Thrown Dirk",
        w: 3,
        aligned: true,
        pattern: "enemyRow",
        windup: 480,
        dmg: 22,
        parryable: true,
        kind: "physical",
        range: "ranged",
        fx: "dirk",
      },
    ],
    phase2: {
      at: 0.5,
      gapMult: 0.85,
      banner: "The sentinel lowers its visor",
      attacks: [
        {
          id: "dirk_and_cleave",
          name: "Dirk and Cleave",
          w: 2,
          aligned: true,
          pattern: "enemyRow",
          windup: 460,
          dmg: 20,
          parryable: true,
          kind: "physical",
          range: "ranged",
          fx: "dirk",
          then: {
            id: "dirk_and_cleave2",
            name: "Dirk and Cleave",
            pattern: "target",
            windup: 540,
            dmg: 26,
            parryable: true,
            kind: "physical",
            range: "melee",
            fx: "slash",
            gap: 160,
          },
        },
        {
          id: "twin_lunge",
          name: "Twin Lunge",
          w: 2,
          pattern: "playerRow",
          windup: 600,
          dmg: 24,
          parryable: true,
          kind: "physical",
          range: "melee",
          fx: "thrust",
          repeat: { n: 2, gap: 260 },
        },
      ],
    },
  },
  gravepicker: {
    id: "gravepicker",
    name: "Gravepicker",
    hp: 290,
    tier: "normal",
    move: { every: [700, 1400], ms: 120 },
    gap: [1300, 2100],
    postureMult: 1,
    breakMs: 1900,
    punish: 450,
    attacks: [
      {
        id: "gaff_jab",
        name: "Gaff Jab",
        w: 3,
        pattern: "target",
        windup: 540,
        dmg: 22,
        parryable: true,
        kind: "physical",
        range: "melee",
        fx: "thrust",
        repeat: { n: 1, gap: 240 },
      },
      {
        id: "hook_rake",
        name: "Hook and Pin",
        w: 2,
        pattern: "playerRow",
        windup: 620,
        dmg: 30,
        parryable: true,
        kind: "physical",
        range: "melee",
        fx: "slash",
        then: {
          id: "pin",
          name: "Hook and Pin",
          pattern: "playerCol",
          windup: 520,
          dmg: 24,
          parryable: true,
          kind: "physical",
          range: "melee",
          fx: "thrust",
          gap: 180,
        },
      },
      {
        id: "gaff_lunge",
        name: "Grave Lunge",
        w: 2,
        pattern: "blink",
        windup: 640,
        dmg: 36,
        parryable: true,
        kind: "physical",
        range: "melee",
        fx: "thrust",
        recovery: 620,
      },
      {
        id: "grave_dig",
        name: "Open Graves",
        w: 2,
        pattern: "random3",
        windup: 720,
        dmg: 21,
        parryable: true,
        kind: "physical",
        range: "ranged",
        fx: "thrust",
        leave: { k: "hole", ms: 5000 },
      },
    ],
    phase2: {
      at: 0.5,
      gapMult: 0.85,
      banner: "The gravepicker grows frantic",
      attacks: [
        {
          id: "frantic_jabs",
          name: "Frantic Jabs",
          w: 2,
          pattern: "target",
          windup: 520,
          dmg: 16,
          parryable: true,
          kind: "physical",
          range: "melee",
          fx: "thrust",
          repeat: { n: 3, gap: 220 },
        },
      ],
    },
  },
  keybearer: {
    id: "keybearer",
    name: "The Keybearer",
    hp: 350,
    tier: "normal",
    move: { every: [1500, 2600], ms: 160 },
    gap: [1500, 2300],
    postureMult: 1,
    breakMs: 2100,
    attacks: [
      {
        id: "seize_gate",
        name: "Seize the Gate",
        w: 1,
        pattern: "front",
        windup: 900,
        dmg: 21,
        parryable: true,
        kind: "physical",
        range: "ranged",
        fx: "shock",
        steal: 8000,
      },
      {
        id: "key_slam",
        name: "Key Slam",
        w: 3,
        pattern: "target",
        windup: 620,
        dmg: 39,
        parryable: true,
        kind: "physical",
        range: "melee",
        fx: "slash",
        leave: { k: "crack" },
      },
      {
        id: "key_sweep",
        name: "Turning Sweep",
        w: 2,
        pattern: "enemyRow",
        seek: true,
        windup: 640,
        dmg: 33,
        parryable: true,
        kind: "physical",
        range: "melee",
        fx: "slash",
      },
      {
        id: "through_door",
        name: "Through the Door",
        w: 2,
        pattern: "blink",
        windup: 660,
        dmg: 39,
        parryable: true,
        kind: "physical",
        range: "melee",
        fx: "slash",
        recovery: 660,
      },
      {
        id: "lockfall",
        name: "Lockfall",
        w: 2,
        pattern: "random4",
        windup: 760,
        dmg: 27,
        parryable: true,
        kind: "physical",
        range: "ranged",
        fx: "shock",
        leave: { k: "crack" },
      },
    ],
    phase2: {
      at: 0.5,
      gapMult: 0.85,
      banner: "Somewhere, a lock turns",
      attacks: [
        {
          id: "turn_the_lock",
          name: "Turn the Lock",
          w: 2,
          pattern: "cross",
          windup: 760,
          dmg: 33,
          parryable: true,
          kind: "physical",
          range: "ranged",
          fx: "shock",
          then: {
            id: "door_slam",
            name: "Turn the Lock",
            pattern: "target",
            windup: 520,
            dmg: 30,
            parryable: true,
            kind: "physical",
            range: "melee",
            fx: "slash",
            gap: 160,
          },
        },
      ],
    },
  },
  sapper: {
    id: "sapper",
    name: "Cinder Sapper",
    hp: 320,
    tier: "normal",
    move: { every: [1800, 3000], ms: 180 },
    gap: [1500, 2300],
    postureMult: 1.1,
    breakMs: 2200,
    punish: 600,
    attacks: [
      {
        id: "tear_hurl",
        name: "Tear and Hurl",
        w: 1,
        pattern: "playerRow",
        seek: true,
        windup: 760,
        dmg: 22,
        parryable: true,
        kind: "physical",
        range: "ranged",
        fx: "thrust",
        rip: 5000,
      },
      {
        id: "hammer_drop",
        name: "Hammer Drop",
        w: 3,
        pattern: "target",
        windup: 620,
        dmg: 26,
        parryable: true,
        kind: "physical",
        range: "melee",
        fx: "slash",
        leave: { k: "crack" },
      },
      {
        id: "cinder_quake",
        name: "Cinder Quake",
        w: 3,
        pattern: "wave",
        seek: true,
        travel: 220,
        windup: 640,
        dmg: 22,
        parryable: true,
        kind: "fire",
        range: "melee",
        fx: "flame",
        leave: { k: "fire", ms: 1600 },
      },
      {
        id: "charge_toss",
        name: "Blasting Charges",
        w: 2,
        pattern: "random3",
        windup: 760,
        dmg: 16,
        parryable: false,
        kind: "fire",
        range: "ranged",
        fx: "flame",
        leave: { k: "fire", ms: 2000 },
      },
    ],
    phase2: {
      at: 0.5,
      gapMult: 0.85,
      banner: "The sapper lights the long fuse",
      attacks: [
        {
          id: "double_quake",
          name: "Double Quake",
          w: 2,
          pattern: "wave",
          seek: true,
          travel: 200,
          windup: 620,
          dmg: 18,
          parryable: true,
          kind: "fire",
          range: "melee",
          fx: "flame",
          then: {
            id: "double_quake2",
            name: "Double Quake",
            pattern: "wave",
            row: "player",
            travel: 200,
            windup: 520,
            dmg: 18,
            parryable: true,
            kind: "fire",
            range: "melee",
            fx: "flame",
            gap: 160,
          },
        },
      ],
    },
  },
  lancer: {
    id: "lancer",
    name: "Ash Lancer",
    hp: 300,
    tier: "normal",
    move: { every: [1100, 2000], ms: 140 },
    gap: [1400, 2200],
    postureMult: 1,
    breakMs: 2000,
    attacks: [
      {
        id: "thrust_line",
        name: "Long Thrust",
        w: 3,
        pattern: "playerRow",
        windup: 600,
        dmg: 33,
        parryable: true,
        kind: "physical",
        range: "melee",
        fx: "thrust",
      },
      {
        id: "lance_throw",
        name: "Lance Throw",
        w: 3,
        aligned: true,
        pattern: "enemyRow",
        windup: 500,
        dmg: 30,
        parryable: true,
        kind: "physical",
        range: "ranged",
        fx: "thrust",
      },
      {
        id: "wall_of_points",
        name: "Wall of Points",
        w: 2,
        pattern: "col2",
        windup: 640,
        dmg: 27,
        parryable: true,
        kind: "physical",
        range: "melee",
        fx: "thrust",
        then: {
          id: "wall2",
          name: "Wall of Points",
          pattern: "col1",
          windup: 480,
          dmg: 27,
          parryable: true,
          kind: "physical",
          range: "melee",
          fx: "thrust",
          gap: 60,
          then: {
            id: "wall3",
            name: "Wall of Points",
            pattern: "col0",
            windup: 480,
            dmg: 27,
            parryable: true,
            kind: "physical",
            range: "melee",
            fx: "thrust",
            gap: 60,
          },
        },
      },
      {
        id: "lancer_lunge",
        name: "Couched Lunge",
        w: 2,
        pattern: "blink",
        windup: 640,
        dmg: 36,
        parryable: true,
        kind: "physical",
        range: "melee",
        fx: "thrust",
        recovery: 600,
      },
    ],
    phase2: {
      at: 0.5,
      gapMult: 0.85,
      banner: "The lancer sets his feet",
      attacks: [
        {
          id: "skewer",
          name: "Skewer",
          w: 2,
          pattern: "playerRow",
          windup: 560,
          dmg: 27,
          parryable: true,
          kind: "physical",
          range: "melee",
          fx: "thrust",
          then: {
            id: "skewer2",
            name: "Skewer",
            pattern: "playerCol",
            windup: 500,
            dmg: 27,
            parryable: true,
            kind: "physical",
            range: "melee",
            fx: "thrust",
            gap: 120,
          },
        },
      ],
    },
  },
  captain: {
    id: "captain",
    name: "Cindermarch Captain",
    hp: 560,
    tier: "elite",
    move: { every: [1000, 1800], ms: 140 },
    gap: [1200, 2000],
    postureMult: 0.8,
    breakMs: 1800,
    punish: 450,
    attacks: [
      {
        id: "brand_thrust",
        name: "Branding Thrust",
        w: 3,
        pattern: "playerRow",
        windup: 580,
        dmg: 26,
        parryable: true,
        kind: "physical",
        range: "melee",
        fx: "thrust",
        then: {
          id: "brand2",
          name: "Branding Thrust",
          pattern: "target",
          windup: 480,
          dmg: 22,
          parryable: true,
          kind: "physical",
          range: "melee",
          fx: "thrust",
          gap: 120,
        },
      },
      {
        id: "cinder_march",
        name: "Cinder March",
        w: 2,
        pattern: "col2",
        windup: 620,
        dmg: 20,
        parryable: true,
        kind: "fire",
        range: "melee",
        fx: "flame",
        leave: { k: "fire", ms: 1200 },
        then: {
          id: "march2",
          name: "Cinder March",
          pattern: "col1",
          windup: 480,
          dmg: 20,
          parryable: true,
          kind: "fire",
          range: "melee",
          fx: "flame",
          gap: 60,
          then: {
            id: "march3",
            name: "Cinder March",
            pattern: "col0",
            windup: 480,
            dmg: 20,
            parryable: true,
            kind: "fire",
            range: "melee",
            fx: "flame",
            gap: 60,
          },
        },
      },
      {
        id: "banner_wave",
        name: "Banner of Ash",
        w: 2,
        pattern: "wave",
        seek: true,
        travel: 190,
        windup: 600,
        dmg: 24,
        parryable: false,
        guard: false,
        kind: "fire",
        range: "ranged",
        fx: "flame",
        leave: { k: "fire", ms: 1800 },
      },
      {
        id: "captain_lunge",
        name: "Captain's Lunge",
        w: 2,
        pattern: "blink",
        windup: 620,
        dmg: 30,
        parryable: true,
        kind: "physical",
        range: "melee",
        fx: "thrust",
        recovery: 560,
      },
      {
        id: "captain_throw",
        name: "Hurled Lance",
        w: 2,
        aligned: true,
        pattern: "enemyRow",
        windup: 480,
        dmg: 24,
        parryable: true,
        kind: "physical",
        range: "ranged",
        fx: "thrust",
      },
    ],
    phase2: {
      at: 0.5,
      gapMult: 0.8,
      banner: "The captain calls the march",
      attacks: [
        {
          id: "judgement",
          name: "Judgement",
          w: 2,
          pattern: "around",
          windup: 820,
          dmg: 30,
          parryable: true,
          kind: "physical",
          range: "melee",
          fx: "slash",
          then: {
            id: "judgement2",
            name: "Judgement",
            pattern: "cross",
            windup: 560,
            dmg: 22,
            parryable: true,
            kind: "fire",
            range: "ranged",
            fx: "flame",
            gap: 160,
            leave: { k: "crack" },
          },
        },
      ],
    },
  },
  revenant: {
    id: "revenant",
    name: "Ashen Revenant",
    hp: 640,
    tier: "boss",
    move: { every: [900, 1700], ms: 130 },
    gap: [1200, 2100],
    postureMult: 0.85,
    punish: 500,
    attacks: [
      {
        id: "sweep",
        name: "Ash Wave",
        w: 2,
        pattern: "wave",
        seek: true,
        travel: 200,
        windup: 600,
        dmg: 15,
        parryable: false,
        guard: false,
        kind: "fire",
        range: "ranged",
        fx: "flame",
        leave: { k: "fire", ms: 2200 },
      },
      {
        id: "slam",
        name: "Mace Slam",
        w: 2,
        pattern: "target",
        windup: 620,
        dmg: 32,
        parryable: true,
        kind: "physical",
        range: "melee",
        fx: "flame",
        leave: { k: "crack" },
      },
      {
        id: "leap",
        name: "Leaping Slam",
        w: 1,
        pattern: "blink",
        windup: 700,
        dmg: 34,
        parryable: true,
        kind: "physical",
        range: "melee",
        fx: "slash",
        recovery: 700,
      },
    ],
    phase2: {
      at: 0.5,
      gapMult: 0.8,
      banner: "The revenant burns brighter",
      attacks: [
        {
          id: "pyre",
          name: "Pyre",
          w: 1,
          pattern: "cross",
          windup: 760,
          dmg: 26,
          parryable: true,
          kind: "fire",
          range: "ranged",
          fx: "flame",
          leave: { k: "fire", ms: 2600 },
        },
        {
          id: "double",
          name: "Twin Slam",
          w: 1,
          pattern: "target",
          windup: 600,
          dmg: 22,
          parryable: true,
          kind: "physical",
          range: "melee",
          fx: "flame",
          repeat: { n: 2, gap: 260 },
        },
        {
          id: "embers",
          name: "Ember Rain",
          w: 1,
          pattern: "random4",
          windup: 760,
          dmg: 18,
          parryable: false,
          guard: false,
          kind: "fire",
          range: "ranged",
          fx: "flame",
          leave: { k: "fire", ms: 2000 },
          then: {
            id: "embers_wave",
            name: "Ember Rain",
            pattern: "wave",
            row: "player",
            travel: 190,
            windup: 560,
            dmg: 22,
            parryable: true,
            kind: "fire",
            range: "ranged",
            fx: "flame",
            gap: 220,
          },
        },
      ],
    },
  },
  pt_duelist: {
    id: "pt_duelist", name: "Duelist", hp: 520, tier: "playtest",
    move: { every: [2200, 3200], ms: 160 }, gap: [1700, 2600], postureMult: 1, breakMs: 2200, punish: 650,
    attacks: [
      { id: "pt_row", name: "Row Shot", w: 3, pattern: "playerRow", aligned: true, windup: 760, dmg: 22, parryable: true, kind: "physical", range: "ranged", fx: "beam" },
      { id: "pt_rush", name: "Rush", w: 2, pattern: "blink", windup: 620, dmg: 30, parryable: true, kind: "physical", range: "melee", fx: "thrust", recovery: 900 },
    ],
  },
  pt_runner: {
    id: "pt_runner", name: "Runner", hp: 480, tier: "playtest",
    move: { every: [500, 900], ms: 120 }, gap: [1600, 2400], postureMult: 1, breakMs: 2000, punish: 600,
    attacks: [
      { id: "pt_fire", name: "Standing Fire", w: 3, pattern: "playerRow", windup: 1000, dmg: 24, parryable: true, kind: "physical", range: "ranged", fx: "beam", recovery: 1000 },
    ],
  },
  pt_shield: {
    id: "pt_shield", name: "Shield Bearer", hp: 560, tier: "playtest", ptGuard: { open: 900 },
    move: { every: [2400, 3400], ms: 180 }, gap: [1900, 2800], postureMult: .9, breakMs: 2200, punish: 650,
    attacks: [
      { id: "pt_pair_cut", name: "Two Cuts", w: 3, pattern: "target", windup: 640, dmg: 22, parryable: true, kind: "physical", range: "melee", fx: "slash", repeat: { n: 1, gap: 260 } },
    ],
  },
  pt_pair: {
    id: "pt_pair", name: "Pair", hp: 420, tier: "playtest", ptPartner: { enemy: "gravepicker", hp: 300 },
    move: { every: [1800, 2800], ms: 170 }, gap: [1800, 2700], postureMult: 1, breakMs: 2200, punish: 650,
    attacks: [
      { id: "pt_chop", name: "Chop", w: 3, pattern: "target", windup: 660, dmg: 24, parryable: true, kind: "physical", range: "melee", fx: "slash" },
    ],
  },
  pt_endurance: {
    id: "pt_endurance", name: "Endurance", hp: 1600, tier: "playtest",
    move: { every: [1800, 2800], ms: 170 }, gap: [1600, 2400], postureMult: .8, breakMs: 2000, punish: 650,
    attacks: [
      { id: "pt_e_chop", name: "Chop", w: 3, pattern: "target", windup: 640, dmg: 20, parryable: true, kind: "physical", range: "melee", fx: "slash" },
      { id: "pt_e_row", name: "Row Shot", w: 2, pattern: "playerRow", windup: 760, dmg: 18, parryable: true, kind: "physical", range: "ranged", fx: "beam" },
      { id: "pt_e_cross", name: "Cross", w: 1, pattern: "cross", windup: 820, dmg: 22, parryable: true, kind: "physical", range: "ranged", fx: "burst" },
    ],
  },
  architect: {
    "id": "architect",
    "name": "The Architect",
    "hp": 680,
    "tier": "boss",
    "start": [
      4,
      1
    ],
    "move": {
      "ms": 140
    },
    "gap": [
      1300,
      1300
    ],
    "postureMult": 1,
    "breakMs": 1600,
    "attacks": [
      {
        "id": "signal",
        "name": "Signal Shot",
        "pattern": "playerRow",
        "lock": "row",
        "windup": 620,
        "dmg": 12,
        "range": "ranged",
        "fx": "thrust",
        "parryable": true,
        "kind": "physical"
      },
      {
        "id": "fare",
        "name": "Delayed Fare",
        "pattern": "target",
        "lock": "tile",
        "windup": 900,
        "dmg": 33,
        "fx": "shock",
        "parryable": false,
        "guard": false,
        "kind": "physical",
        "range": "melee"
      },
      {
        "id": "express",
        "name": "Express",
        "pattern": "playerCol",
        "lock": "col",
        "windup": 650,
        "dmg": 36,
        "range": "ranged",
        "parryable": false,
        "guard": false,
        "kind": "physical"
      },
      {
        "id": "ticket",
        "name": "Return Ticket",
        "pattern": "target",
        "lock": "tile",
        "windup": 900,
        "dmg": 27,
        "fx": "shock",
        "parryable": false,
        "guard": false,
        "kind": "physical",
        "range": "melee"
      }
    ],
    "seqs": {
      "A": {
        "name": "Departure",
        "rec": 750,
        "beats": [
          {
            "move": "signal",
            "tell": 0,
            "hits": [
              620,
              940,
              1260
            ]
          }
        ]
      },
      "B": {
        "name": "Inspection",
        "rec": 900,
        "beats": [
          {
            "move": "fare",
            "tell": 0,
            "hits": [
              900
            ]
          },
          {
            "move": "signal",
            "tell": 500,
            "hits": [
              1120,
              1440,
              1760
            ]
          }
        ]
      },
      "C": {
        "name": "Platform change",
        "rec": 1150,
        "beats": [
          {
            "move": "express",
            "tell": 0,
            "hits": [
              650
            ]
          },
          {
            "step": "front",
            "at": 650
          },
          {
            "move": "signal",
            "tell": 900,
            "hits": [
              1520,
              1840,
              2160
            ]
          }
        ]
      },
      "D": {
        "name": "Last train",
        "rec": 1200,
        "beats": [
          {
            "move": "ticket",
            "tell": 0,
            "hits": [
              900,
              1800
            ]
          },
          {
            "move": "express",
            "tell": 950,
            "hits": [
              1600
            ]
          }
        ]
      }
    },
    "phases": [
      {
        "at": 1,
        "open": [
          "A",
          "B",
          "C"
        ],
        "bag": [
          "A",
          "B",
          "C"
        ]
      },
      {
        "at": 0.55,
        "open": [
          "D"
        ],
        "bag": [
          "B",
          "C",
          "D",
          "A"
        ]
      },
      {
        "at": 0.25,
        "open": [],
        "bag": [
          "B",
          "C",
          "D",
          "A"
        ],
        "recCut": {
          "A": 150,
          "B": 150
        }
      }
    ]
  },
  blind_ronin: {
    "id": "blind_ronin",
    "name": "The Blind Ronin",
    "hp": 720,
    "tier": "boss",
    "start": [
      3,
      1
    ],
    "move": {
      "ms": 140
    },
    "gap": [
      1150,
      1150
    ],
    "postureMult": 0.85,
    "breakMs": 1500,
    "attacks": [
      {
        "id": "first_cut",
        "name": "First Cut",
        "pattern": "playerRow",
        "lock": "row",
        "windup": 520,
        "dmg": 16,
        "fx": "slash",
        "parryable": true,
        "kind": "physical",
        "range": "melee"
      },
      {
        "id": "return_cut",
        "name": "Return Cut",
        "pattern": "playerCol",
        "lock": "col",
        "windup": 350,
        "dmg": 17,
        "fx": "slash",
        "parryable": true,
        "kind": "physical",
        "range": "melee"
      },
      {
        "id": "falling_moon",
        "name": "Falling Moon",
        "pattern": "target",
        "lock": "tileV",
        "windup": 800,
        "dmg": 32,
        "fx": "shock",
        "leave": {
          "k": "crack",
          "center": true
        },
        "parryable": false,
        "guard": false,
        "kind": "physical",
        "range": "melee"
      },
      {
        "id": "pursuit",
        "name": "Pursuit",
        "pattern": "playerRow",
        "lock": "front2",
        "windup": 450,
        "dmg": 20,
        "fx": "thrust",
        "parryable": true,
        "kind": "physical",
        "range": "melee"
      },
      {
        "id": "counter",
        "name": "Still Water",
        "pattern": "playerRow",
        "lock": "row",
        "windup": 450,
        "dmg": 22,
        "fx": "slash",
        "parryable": true,
        "kind": "physical",
        "range": "melee"
      }
    ],
    "seqs": {
      "A": {
        "name": "Two strokes",
        "rec": 900,
        "enter": "frontRow",
        "beats": [
          {
            "move": "first_cut",
            "tell": 0,
            "hits": [
              520
            ]
          },
          {
            "move": "return_cut",
            "tell": 600,
            "hits": [
              950
            ]
          }
        ]
      },
      "B": {
        "name": "False rhythm",
        "rec": 1350,
        "enter": "frontRow",
        "beats": [
          {
            "move": "first_cut",
            "tell": 0,
            "hits": [
              520
            ]
          },
          {
            "move": "falling_moon",
            "tell": 600,
            "hits": [
              1400
            ]
          }
        ]
      },
      "C": {
        "name": "Pursuit",
        "rec": 950,
        "enter": "frontRow",
        "beats": [
          {
            "move": "first_cut",
            "tell": 0,
            "hits": [
              520
            ]
          },
          {
            "move": "return_cut",
            "tell": 600,
            "hits": [
              950
            ]
          },
          {
            "move": "pursuit",
            "tell": 1080,
            "hits": [
              1530
            ]
          }
        ]
      },
      "D": {
        "name": "Last Lesson",
        "rec": 1500,
        "enter": "frontRow",
        "maxIn": [
          1,
          3
        ],
        "beats": [
          {
            "move": "first_cut",
            "tell": 0,
            "hits": [
              700
            ]
          },
          {
            "move": "return_cut",
            "tell": 730,
            "hits": [
              1080
            ]
          },
          {
            "move": "pursuit",
            "tell": 1080,
            "hits": [
              1530
            ]
          },
          {
            "move": "falling_moon",
            "tell": 1530,
            "hits": [
              2330
            ]
          }
        ]
      },
      "E": {
        "name": "Still Water",
        "rec": 700,
        "recHit": 1000,
        "beats": [
          {
            "stance": 900,
            "at": 0
          }
        ],
        "counter": {
          "move": "counter",
          "ms": 450,
          "lock": "row"
        }
      }
    },
    "phases": [
      {
        "at": 1,
        "open": [
          "A",
          "B",
          "E"
        ],
        "bag": [
          "A",
          "B",
          "E"
        ]
      },
      {
        "at": 0.55,
        "open": [
          "C"
        ],
        "bag": [
          "A",
          "C",
          "B",
          "E"
        ]
      },
      {
        "at": 0.25,
        "open": [
          "D"
        ],
        "bag": [
          "C",
          "B",
          "D",
          "E"
        ]
      }
    ]
  },
  hollow_sovereign: {
    "id": "hollow_sovereign",
    "name": "The Hollow Sovereign",
    "hp": 880,
    "tier": "boss",
    "start": [
      4,
      1
    ],
    "move": {
      "ms": 140
    },
    "gap": [
      1300,
      1300
    ],
    "postureMult": 0.8,
    "breakMs": 1800,
    "attacks": [
      {
        "id": "royal_cut",
        "name": "Royal Cut",
        "pattern": "playerRow",
        "lock": "row",
        "windup": 550,
        "dmg": 22,
        "fx": "slash",
        "parryable": true,
        "kind": "physical",
        "range": "melee"
      },
      {
        "id": "crownfall",
        "name": "Crownfall",
        "pattern": "playerCol",
        "lock": "col",
        "windup": 750,
        "dmg": 28,
        "fx": "shock",
        "parryable": false,
        "guard": false,
        "kind": "physical",
        "range": "melee"
      },
      {
        "id": "procession",
        "name": "Procession",
        "pattern": "playerRow",
        "lock": "row0",
        "windup": 700,
        "dmg": 18,
        "fx": "slash",
        "parryable": true,
        "kind": "physical",
        "range": "melee"
      },
      {
        "id": "reversal",
        "name": "Reversal",
        "pattern": "playerRow",
        "lock": "row1",
        "windup": 550,
        "dmg": 26,
        "fx": "slash",
        "parryable": false,
        "guard": false,
        "kind": "physical",
        "range": "melee"
      },
      {
        "id": "toll",
        "name": "Toll",
        "pattern": "target",
        "lock": "tile",
        "windup": 850,
        "dmg": 20,
        "fx": "shock",
        "parryable": false,
        "guard": false,
        "kind": "physical",
        "range": "melee"
      },
      {
        "id": "judgment",
        "name": "Judgment",
        "pattern": "cross",
        "lock": "cross",
        "windup": 900,
        "dmg": 32,
        "fx": "slash",
        "parryable": true,
        "kind": "physical",
        "range": "melee"
      }
    ],
    "seqs": {
      "A": {
        "name": "Audience",
        "rec": 1050,
        "enter": "home",
        "beats": [
          {
            "move": "royal_cut",
            "tell": 0,
            "hits": [
              550
            ]
          },
          {
            "move": "crownfall",
            "tell": 700,
            "hits": [
              1450
            ]
          }
        ]
      },
      "B": {
        "name": "Procession",
        "rec": 1250,
        "enter": "front",
        "beats": [
          {
            "move": "procession",
            "tell": 0,
            "hits": [
              700
            ],
            "lock": "row0"
          },
          {
            "move": "procession",
            "tell": 0,
            "hits": [
              1100
            ],
            "lock": "row2"
          }
        ]
      },
      "C": {
        "name": "Sentence",
        "rec": 1400,
        "enter": "home",
        "beats": [
          {
            "move": "toll",
            "tell": 0,
            "hits": [
              850
            ]
          },
          {
            "move": "royal_cut",
            "tell": 400,
            "hits": [
              950
            ]
          },
          {
            "move": "judgment",
            "tell": 1200,
            "hits": [
              2100
            ]
          }
        ]
      },
      "D": {
        "name": "False refuge",
        "rec": 1450,
        "enter": "front",
        "beats": [
          {
            "move": "procession",
            "tell": 0,
            "hits": [
              700
            ],
            "lock": "row0"
          },
          {
            "move": "procession",
            "tell": 0,
            "hits": [
              1100
            ],
            "lock": "row2"
          },
          {
            "move": "reversal",
            "tell": 1150,
            "hits": [
              1700
            ]
          },
          {
            "move": "crownfall",
            "tell": 1800,
            "hits": [
              2550
            ]
          }
        ]
      },
      "E": {
        "name": "Empty throne",
        "rec": 1600,
        "enter": "front",
        "noRepeat": true,
        "beats": [
          {
            "move": "judgment",
            "tell": 0,
            "hits": [
              900
            ]
          },
          {
            "move": "crownfall",
            "tell": 1050,
            "hits": [
              1800
            ]
          },
          {
            "move": "procession",
            "tell": 1950,
            "hits": [
              2650
            ],
            "lock": "row0"
          },
          {
            "move": "procession",
            "tell": 1950,
            "hits": [
              3050
            ],
            "lock": "row2"
          },
          {
            "move": "reversal",
            "tell": 3100,
            "hits": [
              3650
            ]
          }
        ]
      }
    },
    "phases": [
      {
        "at": 1,
        "open": [
          "A",
          "B",
          "C"
        ],
        "bag": [
          "A",
          "B",
          "C"
        ]
      },
      {
        "at": 0.6,
        "open": [
          "D"
        ],
        "bag": [
          "D",
          "C",
          "A",
          "B"
        ]
      },
      {
        "at": 0.3,
        "open": [
          "E"
        ],
        "bag": [
          "D",
          "B",
          "E",
          "A"
        ]
      }
    ]
  },
  mini_archer: {
    id: "mini_archer",
    name: "Hollow Archer",
    hp: 999,
    tier: "minigame",
    move: null,
    gap: [380, 720],
    postureMult: 0,
    attacks: [
      { id: "arrow", name: "Arrow", w: 3, pattern: "target", windup: 460, dmg: 20, parryable: true, kind: "physical", range: "ranged", fx: "arrow" },
      { id: "volley", name: "Volley", w: 2, pattern: "playerRow", windup: 560, dmg: 16, parryable: true, kind: "physical", range: "ranged", fx: "arrow" }
    ]
  },
  mini_cannons: {
    id: "mini_cannons",
    name: "Cannon Line",
    hp: 999,
    tier: "minigame",
    start: [5, 1],
    move: null,
    gap: [260, 520],
    overlap: true,
    postureMult: 0.01,
    breakMs: 600,
    attacks: [
      { id: "shell", name: "Shell", w: 3, pattern: "target", windup: 540, dmg: 18, parryable: true, kind: "physical", range: "ranged", fx: "cannon" },
      { id: "row_shot", name: "Row Shot", w: 2, pattern: "playerRow", windup: 640, dmg: 15, parryable: true, kind: "physical", range: "ranged", fx: "cannon" },
      { id: "column_shot", name: "Column Shot", w: 2, pattern: "playerCol", windup: 640, dmg: 15, parryable: true, kind: "physical", range: "ranged", fx: "cannon" },
      { id: "scatter", name: "Scatter", w: 2, pattern: "random3", windup: 580, dmg: 15, parryable: true, kind: "physical", range: "ranged", fx: "cannon" }
    ]
  }
};

export const PT_FIXTURES = ["pt_duelist", "pt_runner", "pt_shield", "pt_pair", "pt_endurance"];

export const ENCOUNTERS = { normal: ["conscript", "gravepicker", "keybearer", "sapper", "lancer", "sentry", "crimson"], elite: ["captain"], boss: ["architect", "blind_ronin", "hollow_sovereign", "revenant"] };
