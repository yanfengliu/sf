// The leaves of the parrots' poplar on the graphics card, ../roost.js: three meshes of one leaf, each drawn once for every leaf there is. Which of the three a leaf shows is decided where it is drawn (poplarleaf.js), so nothing has to be sorted here.
import * as THREE from 'three';
import { gMaterial } from '../../../../engine/materials.js';
import { compiled } from '../../../../engine/common.js';
import { drop } from '../../garden/small/part.js';
import { PER } from './crown.js';
import { CROWN_F, CROWN_S, CROWN_V, MIDDLE, NEAR } from './poplarleaf.js';

// Round which places the leaves stand: [x, y, z, radius] for every half metre that has some, so that one can say how near the nearest is without asking them all
export function groups(rows) {
  const B = new Map(); for (let i = 0; i < rows.length; i += PER) { const p = [rows[i], rows[i + 1], rows[i + 2]], k = p.map(x => Math.floor(x * 2)).join(), b = B.get(k); if (!b) B.set(k, [...p, ...p]); else p.forEach((x, j) => { b[j] = Math.min(b[j], x); b[j + 3] = Math.max(b[j + 3], x); }); }
  return [...B.values()].map(b => [(b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2, Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]) / 2]);
}
export class Crown {
  // tree: the wood it hangs on (levels.js), whose uniforms the leaves share, so that they go with their twigs. got: { rows, meshes } from build.worker.js
  constructor(engine, tree, got) {
    this.tree = tree; this.n = got.rows.length / PER; this.groups = groups(got.rows); const u = this.u = { ...tree.u, uEye: { value: new THREE.Vector3() }, uSee: { value: 1 }, uLevel: { value: 0 } }, mat = this.mat = gMaterial({ name: 'roost-leaf', vert: CROWN_V, frag: CROWN_F, shadowFrag: CROWN_S, uniforms: u, side: THREE.DoubleSide }), rows = new THREE.InstancedInterleavedBuffer(got.rows, PER, 1), ball = new THREE.Sphere(new THREE.Vector3(...tree.ball[0]), tree.ball[1]);
    const geo = got.meshes.map(({ G, I }) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('aG', new THREE.BufferAttribute(G, 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); for (let i = 0; i < 5; i++) g.setAttribute('aL' + i, new THREE.InterleavedBufferAttribute(rows, 4, i * 4)); g.instanceCount = this.n; g.boundingSphere = ball; return g; });
    const mesh = (g, m, level, scene, shade) => { const o = new THREE.Mesh(g, m); o.name = m.name + level; o.matrixAutoUpdate = false; o.matrix.copy(tree.O); o.matrixWorld.copy(tree.O); o.visible = false; o.moves = true; o.level = 0; o.fade = 1; o.onBeforeRender = (_, __, cam) => { tree.set(o, cam); const O = tree.origin; u.uEye.value.set(cam.position.x - O[0], cam.position.y - O[1], cam.position.z - O[2]); u.uSee.value = this.see; u.uLevel.value = shade ? -1 : level; }; scene.add(o); return o; };
    this.see = 1; this.views = geo.map((g, l) => mesh(g, mat.main, l, engine.opaque, false)); this.casts = [1, 2].map(l => mesh(geo[l], mat.shadow, l, engine.casters, true)); this.ready = compiled(engine.r, mat.main, mat.shadow);
  }
  // eye: the lens measured from ORIGIN, see: how much nearer or further it brings things, fade: 0 where the whole tree is too far away. A mesh is drawn as soon as one leaf may ask for it: the leaves decide by themselves, with the same borders (poplarleaf.js), and what no mesh draws would be missing
  main(eye, see, fade) {
    this.see = see; let near = 1e9, far = 0; for (const [x, y, z, r] of this.groups) { const d = Math.hypot(eye[0] - x, eye[1] - y, eye[2] - z); if (d - r < near) near = d - r; if (d + r > far) far = d + r; } near = near * see - 0.01; far = far * see + 0.01;
    const on = [near < NEAR, near < MIDDLE && far > NEAR * 0.85, far > MIDDLE * 0.8]; this.views.forEach((o, l) => { o.visible = fade > 0 && on[l]; o.fade = fade; });
  }
  // near: the fine maps round the point in focus, and the first cascade
  shadow(near, far) { this.casts[0].visible = near; this.casts[1].visible = far; }
  leave() { drop(this.tree.engine, this, { meshes: [...this.views, ...this.casts] }); }
}
