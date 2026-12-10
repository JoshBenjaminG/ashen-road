/* Cutscenes: the cast and every scene. The format is in CONTRACT.md, "Cutscenes". Edit this file by hand or with the
   Scene Director (the Scenes button by Tuning), whose Download writes this whole file. */

/* who can appear. n: the name on their bubbles. look: 'kit', an enemy id from content/variants.js (Kit recoloured) or
   'shadow' (a silhouette). side: where they stand by default. Every character has the expressions neutral wary angry bold
   hurt down shock rise, drawn as poses of Kit's sheet; poses: { expression: pose } adds or changes one (poses: idle step kick
   palm rising guard deflect hurt kneel). art: { expression: 'assets/cast/....png' } replaces the pose once there's real art. */
export const CAST = {
  kit: { n: "Kit", color: "#e0bf62", look: "kit", side: "left", poses: { neutral: "idle", wary: "idle", angry: "idle", bold: "idle", hurt: "idle", down: "idle", shock: "idle", rise: "idle" } },
  conscript: { n: "Hollow Conscript", color: "#ff8a2a", look: "conscript", side: "right" },
  gravepicker: { n: "Gravepicker", color: "#b9e07a", look: "gravepicker", side: "right" },
  keybearer: { n: "The Keybearer", color: "#e6bb55", look: "keybearer", side: "right" },
  sapper: { n: "Cinder Sapper", color: "#ffc46a", look: "sapper", side: "right" },
  lancer: { n: "Ash Lancer", color: "#9fb4c4", look: "lancer", side: "right" },
  captain: { n: "Cindermarch Captain", color: "#d24a3a", look: "captain", side: "right" },
  revenant: { n: "Ashen Revenant", color: "#ff8a2a", look: "revenant", side: "right" },
  stranger: { n: "???", color: "#a39a8c", look: "shadow", side: "right" },
};

export const SCRIPT = `=== example_setting_out
title: Example: setting out
on: oath_sworn
when: once per run
note: An example of the format: rewrite it or delete it.
note: Plays on every new run, after the Oath, over the map.

Narrator: The road runs east, under ash that never stops falling.
Kit (left, wary): Ten floors to the Revenant.
// a beat of silence before she commits
>> wait 600
Kit (think): Don't count them. Just walk.


=== example_first_conscript
title: Example: the first conscript
on: fight_start conscript
when: once per run
note: Shows an enemy's cutout (Kit recoloured), a shout and a shake.

Conscript (right): ...
Kit (left, wary): You were somebody, once.
>> shake 1
Conscript (angry, shout): ASH. ALL OF IT, ASH.
Kit (bold): Then I'll put you to rest.


=== example_revenant_rises
title: Example: the Revenant rises
on: phase2 revenant
note: Plays every time the boss reaches its second phase. A flash, a big shake, a cutout that pops in.

>> flash #ff8a2a
>> shake 3
Revenant (right, shout, pop): You walked all this way to burn.
Kit (left, hurt): ...
Kit (whisper): Not yet.
`;
