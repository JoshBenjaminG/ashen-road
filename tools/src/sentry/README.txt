HOLLOW SENTRY   /   ASH
Left-facing. Draw at 1:1 on a 480 × 270 battlefield with nearest-neighbor
sampling. Cells have no padding between them. Frame and row indices start at 0.

Use one defeat clip. Play it once, then remove the actor.
• Sentry-Ash.png is the smooth version. 16 frames at 50 ms each.
• Sentry-Standard.png row 4 fits the original layout. 8 frames at 100 ms each.
Keep the pivot at (32,60) for the full clip, even as the body disappears.
The last frame is intentionally transparent. Disable any separate ground
shadow as the boots dissolve. Use fixed cells if your cutter trims empties.

Sentry-Standard.png has 64 × 64 cells, eight columns. Rows 0–4 are idle, step,
guard, hit and fall. Sentry-Attack.png has 80 × 64 cells with pivot (40,60).
Slash impact is frame 4. Sentry.json contains suggested clip durations in ms.

Individual PNGs are in frames/. For optional source editing, install
@napi-rs/canvas with npm and run node export.cjs to rebuild all sheets and
individual frames from sentry.js. No build is required to use the PNGs.
