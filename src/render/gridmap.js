import * as THREE from 'three';
import { T } from '../tuning.js';
import { TILE, boardX as tileX, tileZ } from '../combat/grid.js';
import { H } from './pipeline.js';
import { texture, blob } from '../stage/pixeltex.js';
import { chibiCanvas, drawChibi, CHIBI_W, CHIBI_H } from './chibi.js';

export const tileOfNode = n => (n ? { c: n.row - 1, r: n.type === 'oath' || n.type === 'boss' ? 1 : Math.max(0, Math.min(2, Math.round(n.lane))) } : { c: -1, r: 1 });

export function createGridMap({ scene, air, sheet }) {
  const tex = texture(chibiCanvas(sheet.meta), { wrap: false, mip: false });
  const head = new THREE.Mesh(new THREE.PlaneGeometry(1, CHIBI_H / CHIBI_W), new THREE.MeshBasicMaterial({ map: tex, alphaTest: .5, side: THREE.DoubleSide, fog: false }));
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: texture(blob(), { wrap: false, mip: false }), transparent: true, depthWrite: false, opacity: .7, color: 0x000000 }));
  shadow.rotation.x = -Math.PI / 2;
  const root = new THREE.Group(); root.add(head, shadow); root.visible = false; scene.add(root);
  const at = new THREE.Vector3(), from = new THREE.Vector3(), to = new THREE.Vector3(), _v = new THREE.Vector3(), _d = new THREE.Vector3();
  const spot = (t, v) => v.set(tileX(t.c), 0, tileZ(t.r));
  let active = false, t0 = 0, kitScale = 1, pop = 0, hopT = -1, hopDone = null, kitAt = null, holdT = -1;
  let here = { c: -1, r: 1 }, lookKey = '', exitT = -1, exitMs = 1, kitGet = null, kitPuffed = false;
  function look(tile) {
    let lx = 0, ly = 0;
    if (tile) {
      const dx = tile.c - here.c, dy = tile.r - here.r, ax = Math.abs(dx), ay = Math.abs(dy);
      if (ax || ay) { lx = ax >= ay / 2 ? Math.sign(dx) : 0; ly = ay >= ax / 2 ? Math.sign(dy) : 0; }
    }
    const key = lx + ',' + ly; if (key === lookKey) return; lookKey = key;
    drawChibi(tex.image, sheet.meta, { x: lx, y: ly }); tex.needsUpdate = true;
  }

  function puff(v, n = 14) { air.spark(v.x, .35, v.z, 0xe8dccb, n, { spread: 1.4, life: 420, up: .6 }); }
  return {
    reskin() { lookKey = ''; look(null); },
    get active() { return active; },
    get busy() { return hopT >= 0 || holdT >= 0; },
    get kitScale() { return kitScale; },
        enter(tile, instant = false, kitPos = null) {
      spot(tile, at); root.position.copy(at); hopT = -1; holdT = -1; hopDone = null; here = { c: tile.c, r: tile.r }; exitT = -1;
      if (active && !instant) return;
      active = true; root.visible = true; t0 = instant ? 1e9 : 0; kitAt = kitPos ? kitPos.clone() : null;
      kitScale = instant ? 0 : 1; pop = instant ? 1 : 0;
    },
    leave() { active = false; root.visible = false; kitScale = 1; hopT = -1; holdT = -1; hopDone = null; exitT = -1; look(null); },
    exit(ms, kitPos) {
      if (!active) return; exitT = 0; exitMs = Math.max(1, ms); kitGet = kitPos; kitPuffed = false; hopT = -1; holdT = -1; hopDone = null; puff(root.position, 10);
    },
    get exiting() { return exitT >= 0; },
    look,
        hop(tile, done) {
      if (!active || this.busy) return false;
      from.copy(root.position); spot(tile, to); hopT = 0; hopDone = done; here = { c: tile.c, r: tile.r }; return true;
    },
    update(dt, time, camera) {
      if (!active) return;
      t0 += dt;

      let gone = 1;
      if (exitT >= 0) {
        exitT += dt; const u = Math.min(1, exitT / exitMs); gone = Math.max(0, 1 - exitT / 180);
        kitScale = u < .45 ? 0 : Math.min(1, (u - .45) / .4);
        if (kitScale > 0 && !kitPuffed && kitGet) { kitPuffed = true; puff(kitGet(), 10); }
        if (u >= 1) { this.leave(); return; }
      } else if (kitScale > 0) { kitScale = Math.max(0, 1 - t0 / 200); if (kitScale === 0 && kitAt) puff(kitAt, 10); }
      if (pop < 1 && t0 > 180) { if (pop === 0) puff(root.position); pop = Math.min(1, pop + dt / 260); }
      let y = 0, squash = 1;
      if (hopT >= 0) {
        hopT += dt; const u = Math.min(1, hopT / Math.max(1, T.mapHopMs));
        root.position.lerpVectors(from, to, u); y = Math.sin(u * Math.PI) * .55; squash = 1 + Math.sin(u * Math.PI) * .12;
        if (u >= 1) { hopT = -1; puff(root.position, 8); holdT = 0; }
      } else if (holdT >= 0) {
        holdT += dt; squash = 1 - Math.max(0, .12 - holdT / 900);
        if (holdT > 140) { holdT = -1; const d = hopDone; hopDone = null; if (d) d(); }
      } else y = Math.abs(Math.sin(time / 380)) * .04;

      root.getWorldPosition(_v);
      const dist = _d.copy(_v).sub(camera.position).dot(camera.getWorldDirection(new THREE.Vector3()));
      const px = 2 * dist * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) / H;
      const n = Math.max(1, Math.round(T.chibiSize * TILE / (CHIBI_W * px)));
      const ov = pop < 1 ? 1 + Math.sin(pop * Math.PI) * .25 : 1, k = CHIBI_W * px * n * Math.min(1, pop * 1.6) * ov * gone;
      head.scale.set(k * squash, k / squash, 1); head.position.set(0, .14 + k * .42 + y, 0); head.quaternion.copy(camera.quaternion);
      shadow.scale.set(k * .9, k * .5, 1); shadow.position.y = .125; shadow.material.opacity = .7 * Math.min(1, pop * 1.6) * (1 - y);
    },
        layout(layerEl, canvas, camera, te) {
      const grid = layerEl && layerEl.querySelector('.gridmap'); if (!grid) return;
      const lr = layerEl.getBoundingClientRect(), cr = canvas.getBoundingClientRect();
      const sx = v => cr.left - lr.left + (v.x * .5 + .5) * cr.width, sy = v => cr.top - lr.top + (-v.y * .5 + .5) * cr.height;
      _v.set(tileX(0), .12, 0).project(camera); const x0 = sx(_v); _v.set(tileX(1), .12, 0).project(camera);
      grid.style.setProperty('--gs', Math.max(8, sx(_v) - x0).toFixed(1) + 'px');
      grid.style.opacity = Math.max(0, Math.min(1, (te - .7) / .3)).toFixed(3);
      for (const el of grid.querySelectorAll('[data-gc]')) {
        _v.set(tileX(+el.dataset.gc), .12, tileZ(+el.dataset.gr)).project(camera);
        el.style.left = sx(_v).toFixed(1) + 'px'; el.style.top = sy(_v).toFixed(1) + 'px';
      }
      const gs = Math.max(8, sx(_v.set(tileX(1), .12, 0).project(camera)) - x0), cut = gs * T.mapLinkGap;
      const pt = s => { const [c, r] = s.split(',').map(Number); _v.set(tileX(c), .12, tileZ(r)).project(camera); return [sx(_v), sy(_v)]; };
      for (const ln of grid.querySelectorAll('line[data-a]')) {
        const [ax, ay] = pt(ln.dataset.a), [bx, by] = pt(ln.dataset.b), d = Math.hypot(bx - ax, by - ay) || 1, u = Math.min(.45, cut / d);
        ln.setAttribute('x1', (ax + (bx - ax) * u).toFixed(1)); ln.setAttribute('y1', (ay + (by - ay) * u).toFixed(1));
        ln.setAttribute('x2', (bx - (bx - ax) * u).toFixed(1)); ln.setAttribute('y2', (by - (by - ay) * u).toFixed(1));
      }
    },
  };
}
