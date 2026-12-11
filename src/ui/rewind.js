import { T } from '../tuning.js';

const SVG = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="vhs-split" color-interpolation-filters="sRGB">'
  + '<feColorMatrix in="SourceGraphic" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r"/><feOffset in="r" dx="3" result="r2"/>'
  + '<feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g"/>'
  + '<feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b"/><feOffset in="b" dx="-3" result="b2"/>'
  + '<feBlend in="r2" in2="g" mode="screen" result="rg"/><feBlend in="rg" in2="b2" mode="screen"/></filter></svg>';

export function createRewind({ stageEl, canvas, sfx = {}, clip = null }) {
  const root = document.createElement('div'); root.className = 'rewind'; root.hidden = true;
  root.innerHTML = '<div class="rw-lines"></div><div class="rw-band"></div><div class="rw-band b2"></div>';
  stageEl.append(root); stageEl.insertAdjacentHTML('beforeend', SVG);
  const band = root.querySelector('.rw-band'), band2 = root.querySelector('.b2');
  let buf = [], t = -1, started = false, whine = 0, tape = null;

  const snap = s => s ? { c: s.frame, x: s.root.position.x, z: s.root.position.z, l: s.lift, v: s.root.visible } : null;
  const pose = (s, q) => { if (!s || !q) return; s.setFrame(q.c); s.root.position.set(q.x, 0, q.z); s.lift = q.l; s.root.visible = q.v; s.pivot.scale.set(1, 1, 1); };
  function end() { t = -1; root.hidden = true; canvas.style.filter = ''; canvas.style.transform = ''; if (tape) { tape.stop(); tape = null; } }

  return {
    reset() { buf = []; started = false; end(); },
    record(kit, foe, dt) {
      if (t >= 0) return;
      buf.push({ dt, k: snap(kit), f: snap(foe) });
      let span = 0; for (let i = buf.length - 1; i >= 0; i--) { span += buf[i].dt; if (span > T.rewindSpan) { buf.splice(0, i); break; } }
    },
    play() { if (started || !T.rewindOn) return; started = true; if (!buf.length) return; t = 0; whine = 0; root.hidden = false;
      tape = clip ? clip('rewind', T.rewindMs, T.rewindVol) : null; },
    stop() { end(); },
    update(dt) {
      if (t < 0) return;
      t += dt; whine -= dt;
      if (!tape && whine <= 0) { whine = 260; sfx.rewind && sfx.rewind(); }
      const u = t / Math.max(1, T.rewindMs), h = stageEl.clientHeight || 1;
      band.style.transform = `translateY(${(1 - (u * 2.3 % 1)) * h * 1.1 - h * .1}px)`;
      band2.style.transform = `translateY(${(1 - ((u * 2.3 + .45) % 1)) * h * 1.1 - h * .1}px)`;
      canvas.style.filter = 'url(#vhs-split) saturate(.65) contrast(1.15) brightness(1.05)';
      canvas.style.transform = `translate(${(Math.random() * 2 - 1).toFixed(1)}px, ${Math.random() < .2 ? 1 : 0}px)`;
      if (u >= 1.5) end();
    },
    apply(kit, foe) {
      if (t < 0 || !buf.length) return;
      const u = Math.min(1, t / Math.max(1, T.rewindMs)), q = buf[Math.max(0, Math.round((1 - u) * (buf.length - 1)))];
      pose(kit, q.k); pose(foe, q.f);
    },
    get active() { return t >= 0; },
    get started() { return started; },
    get taped() { return !!tape; },
    get len() { return T.rewindOn ? T.rewindMs : 0; },
  };
}
