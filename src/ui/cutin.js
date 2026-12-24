import { BAND } from './clash.js';

const IN = 150, OUT = 170;
const clamp = v => Math.max(0, Math.min(1, v));
const easeOut = u => 1 - (1 - u) * (1 - u) * (1 - u);

export function createCutin({ stageEl, src }) {
  const root = document.createElement('div'); root.className = 'cutin'; root.hidden = true;
  root.innerHTML = '<div class="cutin-band"><i></i></div><img class="cutin-kit" alt=""><div class="cutin-name"><span></span></div><div class="cutin-flash"></div>';
  stageEl.append(root);
  const band = root.querySelector('.cutin-band'), kit = root.querySelector('.cutin-kit'), name = root.querySelector('.cutin-name'), nameText = name.querySelector('span'), flash = root.querySelector('.cutin-flash');
  kit.src = src;
  let on = null;

  function play({ title = '', ms = 700, stage = 'ashroad', onEnd = null } = {}) {
    const [b0, b1, b2] = BAND[stage] || BAND.ashroad;
    root.style.setProperty('--b0', b0); root.style.setProperty('--b1', b1); root.style.setProperty('--b2', b2);
    nameText.textContent = title;
    on = { t: 0, ms: Math.max(IN + OUT + 60, ms), onEnd };
    flash.classList.remove('go'); void flash.offsetWidth; flash.classList.add('go');
    root.hidden = false; pose();
  }
  function pose() {
    const o = on, t = o.t, a = easeOut(clamp(t / IN)), z = clamp((t - (o.ms - OUT)) / OUT), drift = clamp(t / o.ms);
    band.style.clipPath = z > 0 ? `inset(0 0 0 ${(z * 100).toFixed(1)}%)` : `inset(0 ${((1 - a) * 100).toFixed(1)}% 0 0)`;
    root.style.setProperty('--bp', (t / 450 % 1).toFixed(4));
    kit.style.translate = `${(-60 + 60 * a + 3 * drift + 40 * z * z).toFixed(2)}cqw 0`;
    kit.style.opacity = String(1 - z);
    name.style.translate = `${(40 * (1 - a) - 2 * drift - 30 * z * z).toFixed(2)}cqw 0`;
    name.style.opacity = String(a * (1 - z));
  }
  function update(dt) {
    if (!on) return;
    on.t += dt;
    if (on.t >= on.ms) { finish(); return; }
    pose();
  }
  function finish() {
    const cb = on && on.onEnd; on = null; root.hidden = true;
    if (cb) cb();
  }
  return {
    play, update,
    art(next) { kit.src = next; },
    skip() { if (on) finish(); },
    get active() { return !!on; },
    state: () => on && { t: on.t, ms: on.ms },
  };
}
