import { T } from '../tuning.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const CUP = ['#.#####.#', '#########', '#.#ooo#.#', '#.#ooo#.#', '.##ooo##.', '..#ooo#..', '...###...', '....#....', '...###...', '..#####..'];
const cup = () => {
  let r = '';
  CUP.forEach((row, y) => { for (let x = 0; x < row.length;) { const ch = row[x]; if (ch === '.') { x++; continue; } let x2 = x; while (x2 < row.length && row[x2] === ch) x2++;
    r += `<rect x="${x}" y="${y}" width="${x2 - x}" height="1"${ch === 'o' ? ' class="p2"' : ''}/>`; x = x2; } });
  return `<svg class="pix" viewBox="0 0 ${CUP[0].length} ${CUP.length}" shape-rendering="crispEdges" aria-hidden="true" fill="currentColor">${r}</svg>`;
};

export function createAchToast({ stageEl, sound = () => {} }) {
  const box = document.createElement('div'); box.className = 'achtoasts'; box.setAttribute('aria-live', 'polite'); stageEl.append(box);
  let lastSnd = 0;
  function show(a) {
    const el = document.createElement('div'); el.className = 'achtoast';
    el.innerHTML = `<span class="ati">${cup()}</span><span class="atx"><small>Achievement unlocked</small><b>${esc(a.name)}</b></span>`;
    box.append(el);
    const now = performance.now(); if (T.achToastSnd && now - lastSnd > 400) { lastSnd = now; sound('ascension_unlocked'); }
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('in')));
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 450); }, Math.max(500, T.achToastMs));
    return el;
  }
  return { show, get count() { return box.children.length; } };
}
