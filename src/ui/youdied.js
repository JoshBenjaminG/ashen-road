import { T } from '../tuning.js';

export function createYouDied({ stageEl, sfx = {} }) {
  const root = document.createElement('div'); root.className = 'died'; root.hidden = true;
  root.innerHTML = '<div class="died-dim"></div><div class="died-band"></div><div class="died-word">YOU DIED</div>';
  stageEl.append(root);
  const dimEl = root.querySelector('.died-dim'), bandEl = root.querySelector('.died-band'), wordEl = root.querySelector('.died-word');
  let t = -1, out = -1, sounded = false;

  const ease = u => 1 - (1 - u) * (1 - u);
  function paint(a, grow) {
    dimEl.style.opacity = (a * T.youDiedDim).toFixed(3);
    bandEl.style.opacity = (a * .92).toFixed(3);
    wordEl.style.opacity = a.toFixed(3);
    wordEl.style.transform = `translate(-50%,-50%) scale(${(1 + grow * T.youDiedGrow).toFixed(4)})`;
  }

  return {
    play() { t = 0; out = -1; sounded = false; root.hidden = false; paint(0, 0); },
    stop(now) { if (t < 0) return; if (now) { t = -1; root.hidden = true; } else if (out < 0) out = 0; },
    update(dt) {
      if (t < 0) return;
      t += dt;
      const s = Math.max(0, t - T.youDiedDelay);
      if (s > 0 && !sounded) { sounded = true; sfx.died && sfx.died(); }
      const a = ease(Math.min(1, s / Math.max(1, T.youDiedFade))), grow = Math.min(1, s / Math.max(1, T.youDiedFade + T.youDiedHold));
      if (out < 0 && s >= T.youDiedFade + T.youDiedHold) out = 0;
      if (out >= 0) { out += dt; const k = 1 - Math.min(1, out / 350); paint(a * k, grow); if (k <= 0) { t = -1; root.hidden = true; } return; }
      paint(a, grow);
    },
    get active() { return t >= 0; },
    get hold() { return T.youDiedOn ? T.youDiedDelay + T.youDiedFade + T.youDiedHold : 0; },
  };
}
