import * as THREE from 'three';
import { T } from '../tuning.js';
import { tileX, tileZ, VIEW } from '../combat/grid.js';
import { paint, bayer, texture } from '../stage/pixeltex.js';
import { Sprite } from './sprite.js';

const TOP = .125;
const loadImg = src => new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
function strip(img, w, h, n, ax, ay) {
  const frames = Array.from({ length: n }, (_, k) => ({ x: k * w, y: 0, w, h, ax, ay }));
  return { img, meta: { atlas: { w: img.width, h: img.height }, frames, palette: {}, anims: { idle: { cells: [0] } } } };
}
const tex = (c, rep) => { const t = texture(c, { wrap: false, mip: false }); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; if (rep) t.repeat.set(...rep); return t; };
const T_RING = tex(paint(40, 40, (x, y) => { const d = Math.hypot(x - 19.5, y - 19.5); return d > 15 && d < 19 && bayer(x, y) > .2 ? [255, 255, 255, 255] : [0, 0, 0, 0]; }));
const T_DOT = tex(paint(8, 8, (x, y) => { const d = Math.hypot(x - 3.5, y - 3.5) / 4; return d < 1 && 1 - d > bayer(x, y) * .6 ? [255, 255, 255, 255] : [0, 0, 0, 0]; }));

export async function loadPtArt() {
  const [cube, bomb, phantom, grass, mate, yoyo, puck, arrow] = await Promise.all(['rock_cube', 'black_bomb', 'phantom', 'grass', 'checkmate_mark', 'yoyo', 'puck', 'arrow'].map(n => loadImg(`assets/pt/${n}.png`)));
  return {
    cube: cube && strip(cube, 32, 32, 3, 16, 30), bomb: bomb && strip(bomb, 32, 32, 3, 16, 30), phantom: phantom && strip(phantom, 80, 64, 8, 40, 60),
    grass: grass && tex(grass), mate: mate && tex(mate), yoyo: yoyo && tex(yoyo), puck: puck && tex(puck), arrow: arrow && tex(arrow),
  };
}

export function createPtView({ scene, air, rig, art, foeSprite, faceOf = () => false }) {
  const sprites = new Map(), grassM = new Map(), fx = [], markM = new Map();
  let cursor = null, lastFight = null, lastPitch = 0;
  const flatMat = (map, color, add = false) => new THREE.MeshBasicMaterial({ map, color, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, alphaTest: add ? 0 : .3, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending });
  const flat = (w, h, map, color, add) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), flatMat(map, color, add)); m.rotation.x = -Math.PI / 2; return m; };
  const bill = (map, w, h, color = 0xffffff, add = false) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), flatMat(map, color, add));
  const pos = (c, r, y = .45) => new THREE.Vector3(tileX(c), y, tileZ(r));
  function effect(obj, dur, step) { scene.add(obj); fx.push({ obj, t: 0, dur, step }); }

  function propSprite(p) {
    if (p.kind === 'dummy') return foeSprite ? foeSprite(p.look || 'conscript') : null;
    const sh = p.kind === 'cube' ? art.cube : art.bomb; if (!sh) return null;
    const s = new Sprite(sh, { scale: 1 }); s.shadow.scale.set(.7, .7, .7); return s;
  }
  function sync(f) {
    const pt = f.pt, seen = new Set();
    for (const p of pt.props) {
      if (!p.live) continue; seen.add(p.id);
      let s = sprites.get(p.id);
      if (!s) { s = propSprite(p); if (!s) continue; s.flash = 0; sprites.set(p.id, s); scene.add(s.root); }
      s.root.position.set(tileX(p.c), 0, tileZ(p.r));
      if (p.kind === 'dummy') s.face(faceOf(p.look || 'conscript'));
      if (p.kind === 'cube') s.setFrame(p.hp > p.max * 2 / 3 ? 0 : p.hp > p.max / 3 ? 1 : 2);
      else if (p.kind === 'bomb') s.setFrame(p.t < 1500 ? (Math.floor(f.gt / 120) % 2 ? 2 : 1) : 0);
      s.mat.emissiveIntensity = T.spriteGlow + (s.flash > 0 ? 1.5 * s.flash : 0);
    }
    for (const [id, s] of sprites) if (!seen.has(id)) { scene.remove(s.root); sprites.delete(id); }
    const gk = new Set();
    for (const g of pt.grass) {
      const k = g.c + ',' + g.r; gk.add(k);
      let m = grassM.get(k);
      if (!m && art.grass) { const t = art.grass.clone(); t.needsUpdate = true; t.repeat.set(.5, 1); t.offset.set((g.c + g.r) % 2 ? .5 : 0, 0);
        m = flat(.9, .9, t, 0xffffff); m.position.set(tileX(g.c), TOP + .006, tileZ(g.r)); scene.add(m); grassM.set(k, m); }
      if (m) m.material.opacity = Math.min(1, g.t / 600);
    }
    for (const [k, m] of grassM) if (!gk.has(k)) { scene.remove(m); grassM.delete(k); }
    const mk = new Set();
    pt.marks.forEach((m, i) => {
      const k = m.kind + i; mk.add(k); let o = markM.get(k);
      if (!o) {
        if (m.kind === 'echo') o = flat(.9, .9, T_RING, 0x9fb0d8, true);
        else { const t = art.mate ? art.mate.clone() : T_RING; if (art.mate) { t.needsUpdate = true; t.repeat.set(.5, 1); } o = flat(.9, .9, t, m.kind === 'summon' ? 0xb08aff : 0xffffff); }
        o.position.set(tileX(m.c), TOP + .02, tileZ(m.r)); scene.add(o); markM.set(k, o);
      }
      const u = 1 - m.t / m.max;
      if (m.kind === 'echo') { o.scale.setScalar(1.1 - u * .5); o.material.opacity = .5 + .5 * Math.sin(u * 20); }
      else { if (o.material.map && o.material.map.repeat.x === .5) o.material.map.offset.x = Math.floor(f.gt / 160) % 2 ? .5 : 0; o.scale.setScalar(1 + .08 * Math.sin(f.gt / 90)); }
    });
    for (const [k, o] of markM) if (!mk.has(k)) { scene.remove(o); markM.delete(k); }
    const tg = pt.targeting;
    if (tg && tg.kind === 'mate') {
      if (!cursor) { const t = art.mate ? art.mate.clone() : T_RING; if (art.mate) { t.needsUpdate = true; t.repeat.set(.5, 1); } cursor = flat(.92, .92, t, 0xffe08a); scene.add(cursor); }
      cursor.position.set(tileX(tg.c), TOP + .025, tileZ(tg.r)); cursor.material.opacity = .8 + .2 * Math.sin(performance.now() / 120); cursor.scale.setScalar(1.04 + .06 * Math.sin(performance.now() / 120));
    } else if (cursor) { scene.remove(cursor); cursor = null; }
  }

  function flyer(map, w, h, from, to, ms, opts = {}) {
    const m = bill(map, w, h, opts.color || 0xffffff); const a = from.clone(), b = to.clone(); if (VIEW.flip) m.scale.x = -1;
    effect(m, ms, (u, o) => { o.position.lerpVectors(a, b, opts.back ? (u < .5 ? u * 2 : 2 - u * 2) : u); o.position.y += (opts.arc || 0) * Math.sin(u * Math.PI); o.quaternion.copy(rig.camera.quaternion);
      if (opts.spin && map && map.repeat.x === .5) map.offset.x = Math.floor(u * 12) % 2 ? .5 : 0;
      if (opts.trail && Math.random() < .5) air.spark(o.position.x, o.position.y, o.position.z, opts.trail, 1, { spread: .15, life: 180, grav: 0 }); });
  }
  function onEvent(e, f) {
    switch (e.k) {
      case 'ptPropHit': { const p = f.pt.props.find(q => q.id === e.id), s = p && sprites.get(p.id); if (s) s.flash = 1; air.spark(tileX(e.c), .35, tileZ(e.r), 0xd8d0c0, 5, { spread: .8, life: 260 }); break; }
      case 'ptPropGone': {
        const s = sprites.get(e.id); if (s) { scene.remove(s.root); sprites.delete(e.id); }
        if (e.how === 'broken') { air.spark(tileX(e.c), .3, tileZ(e.r), 0xb8b0a8, 18, { spread: 2, life: 500, up: 1 }); air.puff(tileX(e.c), tileZ(e.r), 10); }
        if (e.how === 'fizzle') air.puff(tileX(e.c), tileZ(e.r), 8);
        break; }
      case 'ptLaunch': {
        if (!art.cube) break; const t = new THREE.CanvasTexture(art.cube.img); t.magFilter = t.minFilter = THREE.NearestFilter; t.repeat.set(1 / 3, 1);
        flyer(t, .55, .55, pos(e.from[0], e.from[1], .35), pos(Math.min(e.to[0], 6.5), e.to[1], .35), e.ms, { arc: .15, trail: 0xb8b0a8 }); rig.shake(.08); break; }
      case 'ptShatter': air.spark(tileX(e.c), .4, tileZ(e.r), 0xb8b0a8, 22, { spread: 2.4, life: 550, up: 1.2 }); air.puff(tileX(e.c), tileZ(e.r), 10); rig.shake(.2); break;
      case 'ptBlast': rig.shake(.5); air.spark(tileX(e.c), .5, tileZ(e.r), 0xff8a2a, 30, { spread: 3, life: 600, up: 1.5 }); break;
      case 'ptPuck': if (art.puck) e.path.forEach(([c, r], i) => { const a = i ? pos(e.path[i - 1][0], e.path[i - 1][1], .3) : pos(e.from[0], e.from[1], .35), b = pos(c, r, .3);
        setTimeout(() => flyer(art.puck, .32, .22, a, b, e.tick, { trail: 0x8fd8d0 }), i * e.tick); }); break;
      case 'ptYoyo': if (art.yoyo) { const t = art.yoyo.clone(); t.needsUpdate = true; t.repeat.set(.5, 1); flyer(t, .3, .3, pos(e.c0, e.r, .45), pos(e.c1, e.r, .45), e.ms * 1.6, { back: true, spin: true }); } break;
      case 'ptArrow': if (art.arrow) flyer(art.arrow, .45, .14, pos(e.c0, e.r, .45), pos(Math.min(e.c1, 6.5), e.r, .45), Math.max(70, (Math.min(e.c1, 6.5) - e.c0) * 45), { trail: 0xe6bb55 }); break;
      case 'ptPhantom': {
        if (!art.phantom) break; const s = new Sprite(art.phantom, { scale: 1 }); s.root.position.set(tileX(e.c - .6), 0, tileZ(e.r)); scene.add(s.root);
        effect(s.root, 480, (u) => { s.setFrame(Math.min(7, Math.floor(u * 8))); s.update(rig.camera, lastPitch); });
        air.spark(tileX(e.c), .45, tileZ(e.r), 0x8a6ad8, 14, { spread: 1.6, life: 380 }); break; }
      case 'ptGust': for (let c = e.c0 + 1; c <= Math.min(5, e.c1); c++) air.spark(tileX(c), .4, tileZ(e.r), 0x8fd8d0, e.column ? 10 : 5, { spread: e.column ? 2 : 1, life: 320, grav: 0 }); break;
      case 'ptZap': { const p = pos(e.c, e.r, .55), col = e.src === 'pt_funeral_rites' ? 0xc8c0d8 : 0xff7a3a;
        air.spark(p.x, p.y, p.z, col, 12, { spread: 1.4, life: 360 }); const m = bill(T_DOT, .5, .5, col, true); m.position.copy(p);
        effect(m, 180, (u, o) => { o.quaternion.copy(rig.camera.quaternion); o.scale.setScalar(1 + u * 2); o.material.opacity = 1 - u; }); break; }
      case 'ptSmash': rig.shake(.25); air.puff(tileX(e.c), tileZ(e.r), 8); break;
      case 'ptReplay': { const m = flat(.9, .9, T_RING, 0x9fb0d8, true); m.position.set(tileX(e.c), TOP + .02, tileZ(e.r)); effect(m, 300, (u, o) => { o.scale.setScalar(.6 + u * .8); o.material.opacity = 1 - u; }); break; }
      case 'ptGrass': if (e.burn) air.spark(tileX(e.c), .25, tileZ(e.r), 0xff8a2a, 8, { up: 1.2, spread: 1, life: 420 }); else if (!e.gone) air.spark(tileX(e.c), .2, tileZ(e.r), 0x7ac85a, 14, { spread: 2.2, life: 420, up: .6 }); break;
    }
  }
  function update(f, dt, time, pitch) {
    if (f !== lastFight) { reset(); lastFight = f; }
    if (!f || !f.pt) return;
    lastPitch = pitch; sync(f);
    for (const s of sprites.values()) { s.flash = Math.max(0, (s.flash || 0) - dt / 160); s.update(rig.camera, pitch); }
    for (let i = fx.length - 1; i >= 0; i--) { const q = fx[i]; q.t += dt; const u = Math.min(1, q.t / q.dur); q.step(u, q.obj); if (u >= 1) { scene.remove(q.obj); fx.splice(i, 1); } }
  }
  function reset() {
    for (const s of sprites.values()) scene.remove(s.root); sprites.clear();
    for (const m of grassM.values()) scene.remove(m); grassM.clear();
    for (const m of markM.values()) scene.remove(m); markM.clear();
    for (const q of fx) scene.remove(q.obj); fx.length = 0;
    if (cursor) { scene.remove(cursor); cursor = null; }
    lastFight = null;
  }
  return { update, onEvent, reset };
}
