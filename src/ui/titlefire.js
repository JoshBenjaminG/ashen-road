import { T } from '../tuning.js';

const W = 480, H = 270, STEP = 60;
const FL = ['#fff4d0', '#ffd88a', '#ff9a3c', '#d4561c', '#6a2614'];

export function createTitleFire() {
  const cv = document.createElement('canvas'); cv.className = 'tfire'; cv.width = W; cv.height = H; cv.setAttribute('aria-hidden', 'true');
  const g = cv.getContext('2d'), P = [];
  let layer = null, h1 = null, tops = [], measured = -1e9, acc = 0, lvl = 0, heat = 0, clock = 0;

  function measure() {
    measured = clock; tops = [];
    if (!layer || !h1 || !h1.isConnected) return;
    const lr = layer.getBoundingClientRect(), tr = h1.getBoundingClientRect(); if (!lr.width || !tr.width) return;
    const k = W / lr.width, c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d'), walk = document.createTreeWalker(h1, NodeFilter.SHOW_TEXT), range = document.createRange(); x.fillStyle = '#fff';
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const text = n.data.trim(); if (!text) continue;
      const cs = getComputedStyle(n.parentElement), at = n.data.indexOf(text); range.setStart(n, at); range.setEnd(n, at + text.length);
      const r = range.getBoundingClientRect(); x.font = `${cs.fontWeight} ${parseFloat(cs.fontSize) * k}px ${cs.fontFamily}`;
      x.fillText(text, (r.left - lr.left) * k, (r.top - lr.top) * k + x.measureText(text).fontBoundingBoxAscent);
    }
    const d = x.getImageData(0, 0, W, H).data, on = (xx, yy) => d[(yy * W + xx) * 4 + 3] > 110;
    for (let xx = 0; xx < W; xx++) for (let yy = 1; yy < H - 1; yy++) if (on(xx, yy)) { tops.push([xx, yy]); break; }
  }
  const pick = () => tops[(Math.random() * tops.length) | 0];
  function tongue(big) {
    const [x, y] = pick();
    const tall = .5 + .5 * T.titleFire;
    P.push({ k: 't', x, y, h: Math.max(1, Math.round((2 + Math.random() * (big ? 10 : 6)) * tall)), w: (r => (r < .3 ? 3 : r < .75 ? 2 : 1))(Math.random()), t: 0, life: 3 + (Math.random() * (big ? 7 : 5) | 0) });
  }
  function ember(big) {
    const [x, y] = pick();
    P.push({ k: 'e', x, y: y - 2, vx: (Math.random() - .5) * (big ? 1.6 : .5), vy: -.4 - Math.random() * (big ? 1.4 : .6), t: 0, life: 10 + (Math.random() * (big ? 26 : 16) | 0) });
  }
  function stepOnce() {
    const r = lvl * T.titleFire * (1 + heat * 2.2);
    if (tops.length && r > 0) {
      for (let i = 0; i < 11 * r; i++) tongue(false);
      if (Math.random() < .6 * r) ember(false);
    }
    heat = Math.max(0, heat - .045);
    g.clearRect(0, 0, W, H);
    for (let i = P.length - 1; i >= 0; i--) {
      const q = P[i]; q.t++;
      if (q.t > q.life) { P.splice(i, 1); continue; }
      const a = q.t / q.life;
      if (q.k === 't') {
        const h = Math.max(1, Math.round(q.h * (a < .5 ? 1 : 2 * (1 - a)))), lift = Math.round(a * 2), sway = (q.t + q.x) % 3 === 0 ? (q.x & 1 ? 1 : -1) : 0;
        for (let j = 0; j < h; j++) {
          const w = Math.max(1, Math.round(q.w * (1 - j / h) + .4));
          g.fillStyle = FL[Math.min(4, Math.floor(j / h * 3 + a * 2))]; g.fillRect(q.x - (w >> 1) + (j >= h - 2 ? sway : 0), q.y - 1 - lift - j, w, 1);
        }
      } else {
        q.x += q.vx + Math.sin((q.t + q.y) * .5) * .25; q.y += q.vy;
        g.fillStyle = FL[Math.min(4, 1 + Math.floor(a * 4))]; g.fillRect(Math.round(q.x), Math.round(q.y), 1, 1);
      }
    }
  }
  return {
    canvas: cv,
    attach(l, h) {
      if (h === h1 && l === layer && cv.parentNode === l) return;
      layer = l; h1 = h; P.length = 0; l.append(cv); measured = -1e9;
    },
    detach() { cv.remove(); layer = h1 = null; P.length = 0; },
    level(v) { lvl = v; },
    get lvl() { return lvl; },
    ignite(n = 40) { lvl = 1; heat = 1; if (clock - measured > 0) measure(); for (let i = 0; i < n; i++) tongue(true); for (let i = 0; i < n / 3; i++) ember(true); },
    update(dt) {
      if (!layer) return;
      if (!h1 || !h1.isConnected) return this.detach();
      clock += dt;
      if (clock - measured > 600) measure();
      acc += dt;
      for (let n = 0; acc >= STEP && n < 4; n++) { acc -= STEP; stepOnce(); }
      acc = Math.min(acc, STEP);
    },
  };
}
