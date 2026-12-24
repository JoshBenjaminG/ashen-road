import * as THREE from 'three';
import { T } from '../tuning.js';
import { tileX, tileZ, fwd } from '../combat/grid.js';
import { cardAnim } from './hero.js';
import { STRIKE } from '../combat/fight.js';
import { paint, bayer, texture } from '../stage/pixeltex.js';
import { retro, cardSfx } from '../audio.js';

const TOP = .125;

const tex = (c, mip = false) => { const t = texture(c, { wrap: false, mip }); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t; };
const T_FRAME = tex(paint(52, 52, (x, y) => { const e = Math.min(x, y, 51 - x, 51 - y), corner = (x < 9 || x > 42) && (y < 9 || y > 42);
  return e < 2 || (corner && e < 4) ? [255, 255, 255, 255] : e < 4 && bayer(x, y) > .5 ? [255, 255, 255, 160] : [0, 0, 0, 0]; }));
const T_FILL = tex(paint(52, 52, (x, y) => [255, 255, 255, bayer(x, y) > .45 ? 200 : 90]));
const T_ARC = tex(paint(48, 48, (x, y) => { const d = Math.hypot(x - 14, y - 24) / 26, a = Math.atan2(y - 24, x - 14);
  if (d > 1 || d < .74 || Math.abs(a) > 1.35) return [0, 0, 0, 0]; const k = (d - .74) / .26 * (1 - Math.abs(a) / 1.35);
  return k > bayer(x, y) * .7 ? [255, 255, 255, 255] : [0, 0, 0, 0]; }));
const T_STREAK = tex(paint(48, 8, (x, y) => { const k = x / 47 * (1 - Math.abs(y - 3.5) / 4); return k > bayer(x, y) * .9 ? [255, 255, 255, 255] : [0, 0, 0, 0]; }));
const T_RING = tex(paint(40, 40, (x, y) => { const d = Math.hypot(x - 19.5, y - 19.5); return d > 15 && d < 19 && bayer(x, y) > .2 ? [255, 255, 255, 255] : [0, 0, 0, 0]; }));
const T_ORB = tex(paint(10, 10, (x, y) => { const d = Math.hypot(x - 4.5, y - 4.5) / 5; return d < 1 && 1 - d > bayer(x, y) * .6 ? [255, 255, 255, 255] : [0, 0, 0, 0]; }));
const T_CRACK = (() => { let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; const lines = new Set();
  for (let k = 0; k < 5; k++) { let x = 26, y = 26; for (let i = 0; i < 26; i++) { lines.add(x + y * 52); const a = k * 1.25 + (r() - .5); x = Math.max(1, Math.min(50, Math.round(x + Math.cos(a) * 1.4))); y = Math.max(1, Math.min(50, Math.round(y + Math.sin(a) * 1.4))); } }
  return tex(paint(52, 52, (x, y) => lines.has(x + y * 52) ? [12, 9, 14, 255] : lines.has(x - 1 + y * 52) ? [120, 110, 120, 200] : [0, 0, 0, 0])); })();

const addMat = (map, color) => new THREE.MeshBasicMaterial({ map, color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide });

export function createFightView({ scene, stage, air, rig, sheet, kitSprite, input, sfx }) {
  let foeSprite = null, foeLook = {}, auraT = 0, trailT = 0, foe2 = null;
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false,
    uniforms: { a: { value: 0 } }, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: 'uniform float a; void main(){ gl_FragColor = vec4(0.02, 0.01, 0.03, a); }' }));
  shade.frustumCulled = false; shade.renderOrder = 900; shade.visible = false; scene.add(shade);
  let dimA = 0, lit = false;
  function lift(on) {
    if (on === lit) return; lit = on;
    for (const s of [kitSprite, foeSprite]) if (s) { s.card.renderOrder = on ? 950 : 0; s.mat.transparent = on; s.mat.needsUpdate = true; }
  }
  const fx = [];
  const heat = (m, on) => { if (!m || !m.emissive) return; if (m.userData.em0 == null) m.userData.em0 = m.emissive.getHex(); m.emissive.setHex(on ? 0x3a1206 : m.userData.em0); };
  const flat = (w, h, map, color) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), addMat(map, color)); m.rotation.x = -Math.PI / 2; return m; };

  const cells = [];
  for (let c = 0; c < 6; c++) for (let r = 0; r < 3; r++) {
    const slab = stage.tiles.find(t => t.userData.c === c && t.userData.r === r);
    const frame = flat(.92, .92, T_FRAME, 0xff5a3a), fill = flat(.88, .88, T_FILL, 0xff5a3a);
    const crack = new THREE.Mesh(new THREE.PlaneGeometry(.9, .9), new THREE.MeshBasicMaterial({ map: T_CRACK, transparent: true, depthWrite: false }));
    crack.rotation.x = -Math.PI / 2;
    const fire = [0, 1].map(k => { const ft = stage.flameTex.clone(); ft.repeat.set(.25, 1); ft.needsUpdate = true;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(.42, .62), new THREE.MeshBasicMaterial({ map: ft, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
      m.userData = { ft, off: k * 2 + c + r }; return m; });
    for (const o of [frame, fill, crack, ...fire]) { o.visible = false; scene.add(o); }
    cells.push({ c, r, slab, frame, fill, crack, fire });
  }
  function reflow() {
    const s = fwd();
    for (const { c, r, frame, fill, crack, fire } of cells) { const x = tileX(c), z = tileZ(r);
      frame.position.set(x, TOP + .012, z); fill.position.set(x, TOP + .008, z); crack.position.set(x, TOP + .004, z);
      fire[0].position.set(x - .16 * s, TOP + .28, z + .08); fire[1].position.set(x + .14 * s, TOP + .24, z - .1); }
  }
  reflow();
  const fireLight = new THREE.PointLight(0xff7a2a, 0, 4, 2); fireLight.position.y = .6; scene.add(fireLight);
  const flash = new THREE.PointLight(0xffffff, 0, 5, 2); scene.add(flash);
  const auraLight = new THREE.PointLight(0xff7a2a, 0, 3.5, 2); scene.add(auraLight);
  let flashI = 0;
  const lightUp = (x, y, z, color, i) => { flash.position.set(x, y, z); flash.color.set(color); flashI = Math.max(flashI, i); };

  const ghosts = [];
  function ghost(sprite, color = 0x4f7c82, alpha = .7) {
    if (!T.ghosts) return;
    const t = sprite.tex.clone(); t.needsUpdate = true; t.repeat.copy(sprite.tex.repeat); t.offset.copy(sprite.tex.offset);
    const m = new THREE.Mesh(sprite.card.geometry, new THREE.MeshBasicMaterial({ map: t, color, transparent: true, opacity: alpha, alphaTest: .3, depthWrite: false, fog: false }));
    sprite.card.updateMatrixWorld(true); m.matrixAutoUpdate = false; m.matrix.copy(sprite.card.matrixWorld); scene.add(m);
    ghosts.push({ m, a: alpha });
  }

  const billboard = (map, color, w, h) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), addMat(map, color));
  function effect(obj, dur, step) { scene.add(obj); fx.push({ obj, t: 0, dur, step }); }
  const tilePos = (c, r, y = .45) => new THREE.Vector3(tileX(c), y, tileZ(r));
  function slashFx(tiles, color, kind) {
    const s = fwd();
    for (const [c, r] of tiles) {
      const m = billboard(kind === 'long' ? T_STREAK : T_ARC, color, kind === 'long' ? 1.1 : .9, kind === 'long' ? .2 : .9);
      const p = tilePos(c, r, kind === 'long' ? .42 : .48); m.position.copy(p); if (kind === 'long') m.position.x -= .25 * s;
      effect(m, 190, (u, o) => { o.quaternion.copy(rig.camera.quaternion); o.scale.setScalar(.8 + u * .5); o.scale.x *= s; o.material.opacity = 1 - u; if (kind !== 'long') o.rotateZ(-u * .6 * s); });
    }
  }
  function beam(r, c0, c1, color) {
    const s = fwd(), x0 = tileX(c0) + .3 * s, x1 = c1 >= 6 ? tileX(5) + 1.5 * s : tileX(c1), w = Math.abs(x1 - x0);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, .14), addMat(null, color)); m.position.set((x0 + x1) / 2, .45, tileZ(r)); m.scale.x = w;
    effect(m, 160, (u, o) => { o.quaternion.copy(rig.camera.quaternion); o.scale.y = 1 - u * .8; o.material.opacity = 1 - u * u; });
    lightUp((x0 + x1) / 2, .6, tileZ(r), color, 3);
  }
  function lob(from, to, color, ms = 380) {
    const m = billboard(T_ORB, color, .2, .2), a = tilePos(from[0], from[1], .55), b = tilePos(to[0], to[1], .2);
    effect(m, ms, (u, o) => { o.position.lerpVectors(a, b, u); o.position.y += Math.sin(u * Math.PI) * 1.1; o.quaternion.copy(rig.camera.quaternion);
      if (Math.random() < .5) air.spark(o.position.x, o.position.y, o.position.z, color, 1, { spread: .2, life: 220, grav: 0 }); });
  }
  function burst(tiles, color = 0xff8a2a) {
    for (const [c, r] of tiles) {
      const p = tilePos(c, r, .35);
      for (let k = 0; k < 3; k++) {
        const ft = stage.flameTex.clone(); ft.repeat.set(.25, 1); ft.needsUpdate = true;
        const m = new THREE.Mesh(new THREE.PlaneGeometry(.5, .8), new THREE.MeshBasicMaterial({ map: ft, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
        m.position.set(p.x + (k - 1) * .22, p.y + (k === 1 ? .1 : 0), p.z + (k - 1) * .06);
        effect(m, 320, (u, o) => { o.quaternion.copy(rig.camera.quaternion); ft.offset.x = (Math.floor(u * 8) % 4) * .25; o.scale.set(1 - u * .3, .6 + Math.sin(u * Math.PI) * .7, 1); o.material.opacity = 1 - u; });
      }
      air.spark(p.x, .3, p.z, 0xff8a2a, 8, { up: 1.5, spread: 1, life: 450 });
      lightUp(p.x, .7, p.z, 0xff7a2a, 6);
    }
  }
  function shot(r, c0, c1, color, kind) {
    const s = fwd(), x0 = tileX(c0) + (kind === 'slab' ? 0 : .3 * s), x1 = c1 >= 6 ? tileX(5) + 1.5 * s : c1 < 0 ? tileX(0) - 1.5 * s : tileX(c1), z = tileZ(r), dur = Math.max(70, Math.abs(x1 - x0) * 26);
    let m;
    if (kind === 'slab') { if (color === 0xffffff) color = 0xb89a7a;
      m = new THREE.Mesh(new THREE.BoxGeometry(.5, .08, .5), new THREE.MeshLambertMaterial({ color, emissive: color, emissiveIntensity: .25 })); }
    else m = billboard(T_ORB, color, kind === 'pellet' ? .12 : .22, kind === 'pellet' ? .12 : .22);
    const a = new THREE.Vector3(x0, kind === 'slab' ? .2 : .45, z), b = new THREE.Vector3(x1, .45, z);
    effect(m, dur, (u, o) => { o.position.lerpVectors(a, b, u);
      if (kind === 'slab') { o.position.y += Math.sin(u * Math.PI) * .25; o.rotation.z = -u * 4 * s; } else o.quaternion.copy(rig.camera.quaternion);
      if (Math.random() < .6) air.spark(o.position.x, o.position.y, o.position.z, kind === 'slab' ? 0xb8a48c : color, 1, { spread: .15, life: 160, grav: kind === 'slab' ? 1 : 0 }); });
    if (kind !== 'slab') { popFlash(new THREE.Vector3(x0, .45, z), 0xfff0c0, .3, 80); lightUp(x0, .6, z, color, 2); }
  }
  function volley(e, f) {
    const F = foeOf(f, e.fi), can = e.atk.fx === 'cannon', rows = new Map();
    for (const [c, r] of e.tiles) rows.set(r, Math.min(rows.has(r) ? rows.get(r) : 9, c));
    for (const [r, c] of rows) {
      const whole = e.tiles.filter(t => t[1] === r).length >= 3;
      shot(r, can ? 5 : F.c, whole ? -1 : c, can ? 0xffb070 : 0xe8dcc0, can ? 'ball' : 'pellet');
      if (can) { const x = tileX(5) - .35 * fwd(), z = tileZ(r); popFlash(new THREE.Vector3(x, .4, z), 0xffd080, .5, 120); air.puff(x, z, 3); }
    }
    for (const [c, r] of e.tiles) { const kept = e.defl && e.defl[0] === c && e.defl[1] === r, p = tilePos(c, r, .3);
      if (can) { if (!kept) burst([[c, r]]); } else { const m = billboard(T_STREAK, 0xe8dcc0, 1, .16); m.position.set(p.x, .4, p.z); effect(m, 140, (u, o) => { o.quaternion.copy(rig.camera.quaternion); o.scale.setScalar(1 + u * .4); o.scale.x *= -fwd(); o.material.opacity = 1 - u; }); } }
    if (can) rig.shake(.12);
  }
  function wavePanel(c, r, color) {
    const p = tilePos(c, r, .3); ring(new THREE.Vector3(p.x, TOP + .02, p.z), color, 260, .9); air.puff(p.x, p.z, 6);
    const m = billboard(T_STREAK, color, .9, .26); m.position.set(p.x, .25, p.z);
    effect(m, 200, (u, o) => { o.quaternion.copy(rig.camera.quaternion); o.rotateZ(Math.PI / 2); o.position.y = .2 + u * .3; o.scale.set(.6 + u * .4, 1, 1); o.material.opacity = 1 - u; });
  }
  function spikes(tiles, color) {
    for (const [c, r] of tiles) {
      const p = tilePos(c, r, 0);
      for (let k = 0; k < 3; k++) {
        const m = billboard(T_STREAK, color, .9, .3), x = p.x + (k - 1) * .24, z = p.z + (k - 1) * .05;
        effect(m, 360, (u, o) => { o.quaternion.copy(rig.camera.quaternion); o.rotateZ(Math.PI / 2); const up = Math.min(1, u * 4);
          o.position.set(x, TOP + up * (.35 + (k === 1 ? .12 : 0)), z); o.material.opacity = u < .6 ? 1 : (1 - u) / .4; });
      }
      air.spark(p.x, .2, p.z, 0x9ad46a, 8, { up: 1.4, spread: .8, life: 450 }); air.puff(p.x, p.z, 6);
      lightUp(p.x, .6, p.z, color, 4);
    }
  }
  function ring(pos, color, dur = 320, size = .9) {
    const m = flat(size, size, T_RING, color); m.position.copy(pos);
    effect(m, dur, (u, o) => { o.scale.setScalar(.6 + u * .8); o.material.opacity = 1 - u; });
  }
  function popFlash(pos, color, size = .5, dur = 120) {
    const m = billboard(T_ORB, color, size, size); m.position.copy(pos);
    effect(m, dur, (u, o) => { o.quaternion.copy(rig.camera.quaternion); o.scale.setScalar(1 + u * 1.5); o.material.opacity = 1 - u; });
  }

  const foeOf = (f, i) => (i && f.foes && f.foes[i]) || f.E;
  const kitPos = f => tilePos(f.P.c, f.P.r, .45), foePos = (f, i) => { const F = foeOf(f, i); return new THREE.Vector3(tileX(F.x), .5, tileZ(F.y)); };
  let foeFlash = 0, kitSquash = 0;
  function onEvent(e, f) {
    const kp = kitPos(f), ep = foePos(f, e.fi), col = e.card ? new THREE.Color(e.card.c || '#e0bf62').getHex() : 0xffffff;
    switch (e.k) {
      case 'pstep': sfx.step(); break;
      case 'pland': ghost(kitSprite, 0x4f7c82, .55); air.puff(tileX(e.c), tileZ(e.r), 6); kitSquash = 1; break;
      case 'pbump': sfx.bump(); rig.shake(.15); input.rumble(0, .35, 60); break;
      case 'cardStep': ghost(kitSprite); sfx.step(); break;
      case 'card': sfx.use(); cardSfx('card_play', T.cardPlayVol); input.rumble(.25, 0, 40); break;
      case 'kick': cardSfx('card_kick', T.cardPlayVol); input.rumble(.2, 0, 40); break;
      case 'slashFx': slashFx(e.tiles, col, e.kind); break;
      case 'beam': beam(e.r, e.c0, e.c1, col); break;
      case 'lob': lob(e.from, e.to, col, e.ms); sfx.lob(); break;
      case 'burst': burst(e.tiles); sfx.boom(); rig.shake(.15); break;
      case 'shot': shot(e.r, e.c0, e.c1, col, e.kind); sfx.shot(); break;
      case 'wave': wavePanel(e.c, e.r, col); sfx.wave(); rig.shake(.08); break;
      case 'spike': spikes(e.tiles, col); sfx.boom(); rig.shake(.2); break;
      case 'steal': stage.setBorder(e.border ?? (e.on ? 4 : 3));
        if (e.border === 2) { for (let r = 0; r < 3; r++) ring(new THREE.Vector3(tileX(2), TOP + .02, tileZ(r)), 0xff5a3a, 360, 1); sfx.steal(); }
        if (e.on) { for (let r = 0; r < 3; r++) ring(new THREE.Vector3(tileX(3), TOP + .02, tileZ(r)), 0x5ad0ff, 360, 1); sfx.steal(); } break;
      case 'panel': if (e.k && !e.quiet) retro(e.k === 'hole' ? 'panel_break_hole' : e.k === 'fire' ? 'panel_ignite' : 'panel_crack', .8);
        if (e.c >= 3 && e.k) { const p = tilePos(e.c, e.r, .2); air.puff(p.x, p.z, 10); air.spark(p.x, .2, p.z, 0xb8a48c, 10, { up: 1.2, spread: 1, life: 400 }); } break;
      case 'hit': if (!e.fi) foeFlash = 1; air.spark(ep.x, ep.y, ep.z, e.crit ? 0xe0bf62 : 0xffe6a0, e.crit ? 18 : 10, { spread: 2 });
        lightUp(ep.x, .7, ep.z, 0xffe0a0, 4); rig.shake(e.crit ? .5 : .32); (e.crit ? sfx.crit : sfx.hit)(); input.rumble(.5, .7, 90 + T.hitstop); break;
      case 'whiff': sfx.whiff(); break;
      case 'deflect': { const p = kp.clone(); p.x += .25 * fwd(); popFlash(p, 0xfff0c0, .7, 160); air.spark(p.x, p.y, p.z, 0xfff0b4, 16, { spread: 2.4 });
        ring(new THREE.Vector3(p.x, TOP + .02, p.z), 0xcfeeff, 260, .8); lightUp(p.x, .7, p.z, 0xfff4d6, 7); rig.shake(.3); sfx.deflect(); input.rumble(.3, .9, 120); break; }
      case 'guard': { const p = kp.clone(); p.x += .2 * fwd(); air.spark(p.x, p.y, p.z, 0xc8d6e0, 8, { spread: 1.2 }); rig.shake(.2); sfx.guard(); input.rumble(.5, .4, 90); break; }
      case 'hurt': rig.shake(.55); sfx.hurt(); input.rumble(.9, .6, 200); air.spark(kp.x, kp.y, kp.z, 0xff6a5a, 10, { spread: 1.5 }); break;
      case 'burn': sfx.burn(); break;
      case 'evade': ghost(kitSprite, 0xc8f2e6, .6); retro('player_evade'); break;
      case 'dodge': sfx.dodge(); ghost(kitSprite, 0xc8f2e6, .8); break;
      case 'ward': ring(new THREE.Vector3(kp.x, TOP + .02, kp.z), 0x9fc6d6, 400, 1); sfx.raise(); break;
      case 'blockGain': ring(new THREE.Vector3(kp.x, TOP + .02, kp.z), 0x9fc6d6, 360, .8); sfx.raise(); break;
      case 'blockSpend': ring(new THREE.Vector3(kp.x, TOP + .02, kp.z), 0xe9eff0, 240, .6); break;
      case 'heal': air.spark(kp.x, .3, kp.z, 0xb9e07a, 14, { up: 1.2, spread: .5, life: 600, grav: -.5 }); sfx.heal(); break;
      case 'break': if (T.breakFlash > 0) { popFlash(ep, 0xe0bf62, 1.2 * T.breakFlash, 260); lightUp(ep.x, .8, ep.z, 0xe0bf62, 9 * T.breakFlash); } rig.shake(.8);
      case 'pbreak': rig.shake(.6); sfx.pbreak(); input.rumble(1, .8, 240); break;
      case 'foeKo': air.spark(ep.x, ep.y, ep.z, 0xff5a64, 22, { spread: 2.2, life: 520 }); rig.shake(.6); break;
      case 'ko': air.spark(ep.x, ep.y, ep.z, 0xff5a64, 30, { spread: 2.5, life: 600 }); rig.shake(1);
      case 'fallen': rig.shake(.8); break;
      case 'warn': sfx.warn(); break;
      case 'land': if (e.atk && (e.atk.fx === 'arrow' || e.atk.fx === 'cannon')) { volley(e, f); sfx.land(); break; }
        for (const [c, r] of e.tiles) { const p = tilePos(c, r, .3), a = e.atk || {}, kept = e.defl && e.defl[0] === c && e.defl[1] === r;
          if (a.fx === 'flame') { if (!kept) burst([[c, r]]); } else if (a.fx === 'shock') { ring(new THREE.Vector3(p.x, TOP + .02, p.z), 0xd8c8b8, 300, 1); air.puff(p.x, p.z, 8); }
          else { const m = billboard(T_STREAK, 0xff5a3a, 1, .22); m.position.set(p.x, .4, p.z); effect(m, 160, (u, o) => { o.quaternion.copy(rig.camera.quaternion); o.rotateZ(-.7 * fwd()); o.scale.setScalar(1 + u * .4); o.scale.x *= fwd(); o.material.opacity = 1 - u; }); } }
        sfx.land(); break;
      case 'blink': { const sp = e.who === 'p' ? kitSprite : foeSprite; ghost(sp, e.who === 'p' ? 0x4f7c82 : 0x8a3a3a, .8);
        popFlash(tilePos(e.to[0], e.to[1], .5), e.who === 'p' ? 0xc8f2e6 : 0xff7a6a, .6, 180); sfx.blink(); if (e.who === 'p') rig.push(tilePos(e.to[0], e.to[1], .5)); break; }
      case 'enemyStep': retro('enemy_step', .7); break;
      case 'open': sfx.open2(); break;
      case 'focusStart': sfx.focus(); break;
      case 'focusLost': sfx.fizzle(); break;
      case 'drink': sfx.drink(); break;
      case 'draftOpen': sfx.open(); break;
      case 'bout': sfx.go(); cardSfx('cards_to_hand', .7); if (e.n === 1 && f.E.def.tier === 'boss') { rig.push(ep); rig.shake(.5); sfx.phase(); } break;
      case 'fuse': if (!cardSfx('card_fuse', .9)) sfx.fuse(); break;
      case 'spell': sfx.spell(); cardSfx('spell_cast_paper', .7); break;
      case 'dim': sfx.phase(); input.rumble(.4, .2, 160); break;
      case 'dimEnd': retro('dim_lifts'); break;
      case 'doorHit': { const p = tilePos(e.c, e.r, .5); air.spark(p.x, .55, p.z, 0x7a5236, 10, { up: 1.2, spread: .9, life: 420 }); air.puff(p.x, p.z, 4); sfx.guard(); break; }
      case 'doorBreak': { const p = tilePos(e.c, e.r, .5); air.spark(p.x, .6, p.z, 0x5e3d2a, 26, { up: 2, spread: 1.6, life: 700 }); air.spark(p.x, .5, p.z, 0xe0bf62, 8, { up: 1.6, spread: 1.2, life: 600 });
        air.puff(p.x, p.z, 10); ring(new THREE.Vector3(p.x, TOP + .02, p.z), 0xe0bf62, 360, 1); sfx.break(); break; }
      case 'silence': ring(new THREE.Vector3(kp.x, TOP + .02, kp.z), 0x8a93a8, 420, 1); sfx.raise(); break;
      case 'silenced': ghost(kitSprite, 0x8a93a8, .7); sfx.fizzle(); break;
      case 'discard': if (!cardSfx('card_discard', .7)) sfx.whiff(); break;
      case 'reshuffle': cardSfx('deck_shuffle', .8); break;
      case 'select': if (!cardSfx(e.on === false ? 'card_unpick' : 'card_pick', e.on === false ? .55 : .65)) sfx.select(); break;
      case 'raise': if (!(f.draft.open && cardSfx('card_pick', .65))) sfx.raise(); break;
      case 'fail': case 'nope': if (!(f.draft.open && cardSfx('card_refuse', .7))) sfx.fail(); break;
      case 'phase2': rig.push(ep); rig.shake(.4); sfx.phase(); break;
    }
  }

  function seqFrame(act, since) {
    const { cells: cs, seq: s, cannon } = cardAnim(sheet.meta.anims, act.k, act.card); let t = 0;
    const hit = since - (T.hitOnStrike ? STRIKE[act.k] || 0 : 0), kick = cannon && hit >= 0 && hit < T.cannonRecoilMs ? (1 - hit / T.cannonRecoilMs) ** 2 * T.cannonRecoil : 0;
    for (let i = 0; i < s.length; i++) { t += s[i]; if (since < t) return { cell: cs[i], rec: i >= s.length - 3, kick }; }
    return null;
  }
  const idleCell = (A, time, off = 0) => A.idle.cells[Math.floor((time + off) / A.idle.ms) % A.idle.cells.length];

  function kitFrame(f, time) {
    const A = sheet.meta.anims, P = f.P, m = f.mover, gt = f.gt, since = gt - (P.act ? P.act.t0 : -9e9), dfl = gt - P.deflT;
    let cell = idleCell(A, time), lift = 0, dx = 0, dz = 0;
    if (P.dead) cell = A.kneel.cells[0];
    else if (P.inv > 680) cell = A.hurt.cells[0];
    else if (P.inv > 570) cell = A.hurt.cells[1];
    else if (dfl < 140) cell = A.deflect.cells[0];
    else if (dfl < 230) cell = A.deflect.cells[1];
    else if (P.gbrk > 0) cell = A.hurt.cells[(gt / 90 | 0) % 2];
    else {
      const q = P.act && seqFrame(P.act, since), busy = m.mv || P.block || P.bstun > 0 || f.dodging || f.FL.drinkT >= 0 || f.focus >= 0;
      if (q && !(q.rec && busy)) { cell = q.cell; dx = -q.kick; }
      else if (P.bstun > 0 || P.block) cell = A.guard.cells[0];
      else if (f.focus >= 0) cell = A.kneel.cells[(time / 220 | 0) % 2];
      else if (f.dodging) { cell = (A.dash || A.step).cells[A.dash ? 2 : 0]; dx = -.12; lift = 2; }
      else if (m.phase === 'out') { const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[m.mv.dir]; dx = d[0] * .14; dz = d[1] * .1; lift = 3; cell = stepOf(m).cells[0]; }
      else if (m.phase === 'in') cell = stepOf(m).cells[1];
      else if (m.phase === 'end') cell = stepOf(m).cells[2];
      else if (f.FL.drinkT >= 0) { cell = A.idle.cells[0]; lift = Math.sin(f.FL.drinkT / 90) > 0 ? 1 : 0; }
    }
    return { cell, lift, dx, dz };
  }
  const stepOf = m => { const A = sheet.meta.anims; return (T.stepDirs && m.mv && { left: A.stepBack, up: A.stepUp, down: A.stepDown }[m.mv.dir]) || A.step; };
  const deadAt = [-1, -1];
  function foeFrame(f, time, E = f.E, spr = foeSprite, k = 0) {
    const gt = f.gt, A = spr.sheet.meta.anims, ATTACK_LOOK = a => (a && a.fx === 'slash' ? { cs: A.kick.cells, wind: 0, from: 1 } : a && a.fx === 'thrust' ? { cs: A.palm.cells, wind: 1, from: 2 } : { cs: A.rising.cells, wind: 1, from: 3 });
    let cell = A.idle.cells[Math.floor((time + 400) / A.idle.ms) % A.idle.cells.length], shake = 0;
    if (E.dead && A.death) { if (deadAt[k] < 0) deadAt[k] = time; const D = A.death; cell = D.cells[Math.min(D.cells.length - 1, Math.floor((time - deadAt[k]) / D.ms))]; spr.shadow.visible = false; }
    else if (E.dead) cell = A.kneel.cells[0];
    else if (E.broken > 0) cell = A.kneel.cells[(time / 220 | 0) % 2];
    else if (f.dim && f.dim.atk && (f.dim.foe || f.E) === E) { const L = ATTACK_LOOK(f.dim.atk), u = Math.min(.999, 1 - f.dim.t / f.dim.ms);
      cell = L.cs[Math.min(L.cs.length - 1, Math.floor(u * L.cs.length))]; }
    else if (E.swing > 0 && E.atk) { const L = ATTACK_LOOK(E.atk), u = Math.min(.999, (gt - E.swT0) / 390);
      cell = L.cs[Math.min(L.cs.length - 1, L.from + Math.floor(u * (L.cs.length - L.from)))]; }
    else if (E.charge > 0 && E.atk) { const L = ATTACK_LOOK(E.atk); cell = L.cs[L.wind];
      shake = E.charge < 160 ? ((gt / 40 | 0) % 2 ? .02 : -.02) : 0; }
    else if (E.kb > .5) cell = A.hurt.cells[0];
    else if (E.mt < 1) cell = A.step.cells[E.mt < .5 ? 0 : 1];
    return { cell, shake };
  }

  function update(f, dt, time) {
    const kf = kitFrame(f, time);
    kitSprite.setFrame(kf.cell); kitSprite.lift = kf.lift;
    kitSprite.root.position.set(tileX(f.P.c) + kf.dx * fwd(), 0, tileZ(f.P.r) + kf.dz);
    if (f.mover.bump > 0) { const k = Math.sin(f.mover.bump / 120 * Math.PI) * .07; kitSprite.root.position.x += f.mover.bumpDir[0] * k * fwd(); kitSprite.root.position.z += f.mover.bumpDir[1] * k; }
    kitSquash = Math.max(0, kitSquash - dt / 120);
    const want = f.dim && (T.dimOn || f.dim.player) ? T.dimDark : 0, fade = Math.max(1, T.dimFadeMs);
    dimA = want > dimA ? Math.min(want, dimA + dt / fade * Math.max(want, .01)) : Math.max(want, dimA - dt / fade * Math.max(T.dimDark, .01));
    shade.material.uniforms.a.value = dimA; shade.visible = dimA > .001; lift(shade.visible);
    const sq = T.squash ? kitSquash : 0; kitSprite.pivot.scale.set(1 + sq * .12, 1 - sq * .1, 1);
    kitSprite.root.visible = !(f.P.inv > 0 && f.P.inv < 560 && (time / 60 | 0) % 2) && !(f.dodging && (time / 40 | 0) % 2);
    kitSprite.mat.emissiveIntensity = T.spriteGlow + (f.P.gbrk > 0 ? .4 : 0);
    const ff = foeFrame(f, time);
    foeSprite.setFrame(ff.cell);
    foeSprite.root.position.set(tileX(f.E.x) + ff.shake, 0, tileZ(f.E.y));
    foeFlash = Math.max(0, foeFlash - dt / 110);
    foeSprite.mat.emissive.setRGB(1, 1 - foeFlash * .1, 1 - foeFlash * .3);
    foeSprite.mat.emissiveIntensity = T.spriteGlow + foeFlash * 1.6 + (f.E.charge > 0 && f.E.charge < 160 ? .5 : 0);
    const F2 = f.foes && f.foes[1];
    if (foe2 && F2) {
      const f2 = foeFrame(f, time, F2, foe2.sprite, 1); foe2.sprite.setFrame(f2.cell);
      foe2.sprite.root.position.set(tileX(F2.x) + f2.shake, 0, tileZ(F2.y));
      foe2.sprite.mat.emissive.setRGB(1, 1 - F2.flash * .1, 1 - F2.flash * .3);
      foe2.sprite.mat.emissiveIntensity = T.spriteGlow + F2.flash * 1.6 + (F2.charge > 0 && F2.charge < 160 ? .5 : 0);
    }
    const aura = foeLook.aura;
    if (aura && !f.E.dead) {
      const ex = tileX(f.E.x), ez = tileZ(f.E.y), sc = foeLook.scale || 1;
      auraT += dt * aura.rate; while (auraT > 16) { auraT -= 16; air.spark(ex + (Math.random() - .5) * .4 * sc, .2 + Math.random() * .7 * sc, ez, aura.color, 1, { up: .9, spread: .25, life: 700, grav: -.4 }); }
      auraLight.color.set(aura.color); auraLight.position.set(ex, .7 * sc, ez + .2); auraLight.intensity = aura.light * (1 + Math.sin(time * .02) * .15) * (f.E.broken > 0 ? .4 : 1);
      if (aura.trail && f.E.mt < 1) { trailT += dt; if (trailT > 40) { trailT = 0; ghost(foeSprite, 0xff5a2a, .6); } }
    } else auraLight.intensity = 0;
    const W = new Map();
    for (const w of f.warns) for (const [c, r] of w.tiles) { const k = c * 3 + r, u = w.t / w.dur, cur = W.get(k); if (!cur || u > cur.u) W.set(k, { u, w }); }
    for (const cl of cells) {
      const hit = W.get(cl.c * 3 + cl.r);
      cl.frame.visible = cl.fill.visible = !!hit;
      if (hit) {
        const danger = !hit.w.parryable && !hit.w.guardable, white = danger && (time / 90 | 0) % 2, col = white ? 0xffffff : danger ? 0xff2a1a : hit.w.parryable ? 0xff5a3a : 0xff9a2a;
        const late = hit.u > .82;
        cl.frame.material.color.setHex(col).multiplyScalar(late ? 1.6 : .7 + hit.u * .6);
        cl.fill.material.color.setHex(col).multiplyScalar(.3 + hit.u * .7);
        cl.fill.scale.setScalar(Math.max(.05, hit.u));
      }
      const p = f.panAt(cl.c, cl.r), k = p && p.k;
      cl.crack.visible = k === 'crack';
      const hole = k === 'hole'; cl.slab.visible = !hole;
      for (const m of cl.fire) { m.visible = k === 'fire'; if (m.visible) { m.quaternion.copy(rig.camera.quaternion); m.userData.ft.offset.x = (((time / 90) + m.userData.off) | 0) % 4 * .25; } }
      heat(cl.slab.material[2], k === 'fire');
    }
    const fires = cells.filter(cl => { const p = f.panAt(cl.c, cl.r); return p && p.k === 'fire'; });
    if (fires.length) { const x = fires.reduce((s, cl) => s + tileX(cl.c), 0) / fires.length, z = fires.reduce((s, cl) => s + tileZ(cl.r), 0) / fires.length;
      fireLight.position.set(x, .6, z); fireLight.intensity = (2 + fires.length * 1.2) * (1 + Math.sin(time * .03) * .2); } else fireLight.intensity = 0;
    flashI = Math.max(0, flashI - dt * .035); flash.intensity = flashI;
    for (let i = fx.length - 1; i >= 0; i--) { const e = fx[i]; e.t += dt; const u = Math.min(1, e.t / e.dur); e.step(u, e.obj);
      if (e.t >= e.dur) { scene.remove(e.obj); e.obj.material.dispose(); fx.splice(i, 1); } }
    for (let i = ghosts.length - 1; i >= 0; i--) { const g = ghosts[i]; g.a -= dt / 150; g.m.material.opacity = Math.max(0, g.a);
      if (g.a <= 0) { scene.remove(g.m); g.m.material.map.dispose(); g.m.material.dispose(); ghosts.splice(i, 1); } }
  }
  function reset() {
    dimA = 0; shade.visible = false; lift(false);
    for (const e of fx) scene.remove(e.obj); fx.length = 0; for (const g of ghosts) scene.remove(g.m); ghosts.length = 0;
    for (const cl of cells) { cl.frame.visible = cl.fill.visible = cl.crack.visible = false; cl.slab.visible = true; for (const m of cl.fire) m.visible = false; heat(cl.slab.material[2], false); }
    stage.setBorder(3);
    fireLight.intensity = auraLight.intensity = flash.intensity = flashI = 0;
  }
  function setFoe(sprite, look, sprite2 = null, look2 = null) { foeSprite = sprite; foeLook = look || {}; auraT = 0; deadAt[0] = deadAt[1] = -1; sprite.shadow.visible = true; foe2 = sprite2 ? { sprite: sprite2, look: look2 || {} } : null; if (sprite2) sprite2.shadow.visible = true; }
  function place(f) {
    kitSprite.root.position.set(tileX(f.P.c), 0, tileZ(f.P.r)); kitSprite.setFrame(sheet.meta.anims.idle.cells[0]); kitSprite.lift = 0;
    if (foeSprite) { foeSprite.root.position.set(tileX(f.E.x), 0, tileZ(f.E.y)); foeSprite.setFrame(foeSprite.sheet.meta.anims.idle.cells[0]); deadAt[0] = -1; foeSprite.shadow.visible = true; }
    const F2 = f.foes && f.foes[1]; if (foe2 && F2) { foe2.sprite.root.position.set(tileX(F2.x), 0, tileZ(F2.y)); foe2.sprite.setFrame(foe2.sprite.sheet.meta.anims.idle.cells[0]); deadAt[1] = -1; foe2.sprite.shadow.visible = true; }
  }
  function showBoard() { for (const cl of cells) { cl.crack.visible = false; cl.slab.visible = true; } }
  return { update, reset, onEvent, setFoe, place, showBoard, reflow };
}
