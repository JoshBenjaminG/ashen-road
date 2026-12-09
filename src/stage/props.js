/* Props more than one stage uses. */
import * as THREE from 'three';
import { rng } from './pixeltex.js';

/* a dead tree h tall: a trunk and five bare branches, some forked. Returns the group at the origin */
export function makeDeadTree(barkM, h, seed, lean = 0) {
  const g = new THREE.Group(), r = rng(seed);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.07 * h / 3, .17 * h / 3, h, 6), barkM);
  trunk.position.y = h / 2; g.add(trunk);
  const branch = (y, len, ang, rot, rad) => {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(rad * .4, rad, len, 5), barkM);
    const piv = new THREE.Group(); piv.position.y = y; piv.rotation.set(0, rot, ang); b.position.y = len / 2; piv.add(b); g.add(piv);
    return piv;
  };
  for (let k = 0; k < 5; k++) {
    const p = branch(h * (.45 + r() * .45), h * (.25 + r() * .25), (r() < .5 ? 1 : -1) * (.5 + r() * .7), r() * Math.PI * 2, .05 * h / 3);
    if (r() < .6) { const sub = new THREE.Mesh(new THREE.CylinderGeometry(.01, .025, h * .15, 4), barkM); sub.position.set(0, h * .2, 0); sub.rotation.z = (r() - .5) * 1.6; p.children[0].add(sub); }
  }
  g.rotation.z = lean;
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}
