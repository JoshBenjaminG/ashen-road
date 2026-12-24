import { SEQ } from '../combat/fight.js';

const HERO_KEY = 'ashenHD.hero';

export function cardAnim(A, kind, card) {
  if (A.cannon && card && card.fx === 'shot') return { cells: A.cannon.cells, seq: A.cannon.seq, cannon: true };
  const cells = { slash: A.kick, thrust: A.palm, cast: A.rising, throw: A.throw || A.rising, shoot: A.shoot || A.palm, backflip: A.backflip || A.dash, kick: A.sideKick || A.palm };
  return { cells: (cells[kind] || A.kick).cells, seq: SEQ[kind] || SEQ.slash };
}

export function heroPortrait(sheet, k = 4) {
  const f = sheet.meta.frames[sheet.meta.anims.idle.cells[0]], c = document.createElement('canvas');
  c.width = f.w * k; c.height = f.h * k; const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  g.drawImage(sheet.img, f.x, f.y, f.w, f.h, 0, 0, f.w * k, f.h * k); return c.toDataURL();
}

export function createHero({ heroes, sheets }) {
  let id = 'kit'; try { const k = localStorage.getItem(HERO_KEY); if (heroes[k]) id = k; } catch (e) {}
  const sheet = { ...sheets[heroes[id].sheet] }, hooks = [], list = Object.values(heroes);
  return {
    sheet, list,
    get id() { return id; },
    get def() { return heroes[id]; },
    pick(next) {
      if (!heroes[next] || next === id) return;
      id = next; Object.assign(sheet, sheets[heroes[id].sheet]);
      try { localStorage.setItem(HERO_KEY, id); } catch (e) {}
      for (const f of hooks) f(id);
    },
    turn(d) { const i = list.findIndex(h => h.id === id); this.pick(list[(i + d + list.length) % list.length].id); },
    onChange(f) { hooks.push(f); },
  };
}
