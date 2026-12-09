/* The pixel wipe between floors: an ordered-dither (Bayer 8×8) fade to black at a quarter of the game's resolution,
   then back. run(fn, ms) covers the screen over ms, calls fn while it's dark, then uncovers over ms. While it's
   covering, `covering` is true and the game takes no input. A run() asked for while fn is running calls its fn at once. */
const B8 = (() => { const b = [[0, 2], [3, 1]], m = []; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
  let v = 0; for (let s = 0; s < 3; s++) v += b[(y >> s) & 1][(x >> s) & 1] * (16 >> (2 * s)); m.push(v); } return m.map(v => v / 64); })();
const WW = 120, WH = 68;

export function createWipe(parent) {
  const cv = document.createElement('canvas'); cv.className = 'wipe'; cv.width = WW; cv.height = WH; cv.hidden = true; parent.append(cv);
  const g = cv.getContext('2d'); let st = null, inFn = false;
  function draw(cov) {
    g.clearRect(0, 0, WW, WH); if (cov <= 0) return;
    g.fillStyle = '#060508';
    for (let y = 0; y < WH; y++) for (let x = 0; x < WW; x++) {
      const edge = (x / WW) * .35;                     // the dark sweeps in from the left, dithered
      if (B8[(y & 7) * 8 + (x & 7)] < cov * 1.35 - edge) g.fillRect(x, y, 1, 1);
    }
  }
  return {
    run(fn, ms) {
      if (inFn || (st && st.swapped)) return fn();
      if (st) { const prev = st.fn; st.fn = () => { prev(); fn(); }; return; }
      st = { t: 0, ms, fn, swapped: false }; cv.hidden = false;
    },
    update(dt) {
      if (!st) return;
      st.t += dt; const k = st.t / st.ms;
      if (k >= 1 && !st.swapped) { st.swapped = true; inFn = true; try { st.fn(); } finally { inFn = false; } }
      draw(k < 1 ? k : Math.max(0, 2 - k));
      if (k >= 2) { st = null; cv.hidden = true; }
    },
    get covering() { return !!st && !st.swapped; },
    get active() { return !!st; },
  };
}
