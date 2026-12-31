// The leaves of the parrots' poplar on the graphics card, ../roost.js: three meshes of one leaf, each drawn once for every leaf there is. Which of the three a leaf shows is decided where it is drawn (poplarleaf.js), so nothing has to be sorted here.
import * as THREE from 'three';
import { gMaterial } from '../../../../engine/materials.js';
import { compiled } from '../../../../engine/common.js';
import { PER } from './crown.js';
import { CROWN_F, CROWN_S, CROWN_V, MIDDLE, NEAR } from './poplarleaf.js';

export class Crown {
  // tree: the wood it hangs on (levels.js), whose uniforms the leaves share, so that they go with their twigs. got: { rows, meshes } from build.worker.js. wide: how many metres a leaf can be further away than the nearest wood
  constructor(engine, tree, got, wide = 7) {
    this.tree = tree; this.n = got.rows.length / PER; this.wide = wide; const u = this.u = { ...tree.u, uEye: { value: new THREE.Vector3() }, uSee: { value: 1 }, uLevel: { value: 0 } }, mat = this.mat = gMaterial({ name: 'roost-leaf', vert: CROWN_V, frag: CROWN_F, shadowFrag: CROWN_S, uniforms: u, side: THREE.DoubleSide }), rows = new THREE.InstancedInterleavedBuffer(got.rows, PER, 1), ball = new THREE.Sphere(new THREE.Vector3(...tree.ball[0]), tree.ball[1]);
    const geo = got.meshes.map(({ G, I }) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('aG', new THREE.BufferAttribute(G, 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); for (let i = 0; i < 5; i++) g.setAttribute('aL' + i, new THREE.InterleavedBufferAttribute(rows, 4, i * 4)); g.instanceCount = this.n; g.boundingSphere = ball; return g; });
    const mesh = (g, m, level, scene, shade) => { const o = new THREE.Mesh(g, m); o.name = m.name + level; o.matrixAutoUpdate = false; o.matrix.copy(tree.O); o.matrixWorld.copy(tree.O); o.visible = false; o.moves = true; o.level = 0; o.fade = 1; o.onBeforeRender = (_, __, cam) => { tree.set(o, cam); const O = tree.origin; u.uEye.value.set(cam.position.x - O[0], cam.position.y - O[1], cam.position.z - O[2]); u.uSee.value = this.see; u.uLevel.value = shade ? -1 : level; }; scene.add(o); return o; };
    this.see = 1; this.views = geo.map((g, l) => mesh(g, mat.main, l, engine.opaque, false)); this.casts = [1, 2].map(l => mesh(geo[l], mat.shadow, l, engine.casters, true)); this.ready = compiled(engine.r, mat.main, mat.shadow);
  }
  // d: metres from the lens to the nearest wood as a normal lens would have them, see: how much nearer or further this lens brings things, fade: 0 where the whole tree is too far away
  main(d, see, fade) { this.see = see; const on = [d < NEAR + 0.2, d < MIDDLE + 0.2, d + this.wide * see > MIDDLE * 0.8]; this.views.forEach((o, l) => { o.visible = fade > 0 && on[l]; o.fade = fade; }); }
  // near: the fine maps round the point in focus, and the first cascade
  shadow(near, far) { this.casts[0].visible = near; this.casts[1].visible = far; }
}
