// The branch the wild parrots of Telegraph Hill sleep on: it grows out of the northern limb of the blue gum beside Coit Tower, eleven metres above its foot, and can be looked at from a hand's breadth.
//   const p = await openPerch(engine)     builds it beside the page, nothing is drawn before its shaders are ready
//   p.seat(s, clock)                      a place where a bird sits: { at, along, up, radius }, in the city's coordinates and in full precision; at is the top of the bark, s the distance along the branch (SEATS: from, to, best)
//   p.birds([{ s, kg, come, leave }])     who sits there from when to when: the branch gives way under the weight and swings after the leap
// Where the branch is depends on nothing but the city's clock and the birds. The limb sways as trees/shaders.js moves it, the branch follows and adds its own.
import * as THREE from 'three';
import { gMaterial, frame } from '../../../engine/materials.js';
import { treeModels } from '../trees.js';
import { BARKS } from './bark.js';
import { limbAt, leanAt } from '../garden/small/air.js';
import { LIMB_WEIGHT, ORIGIN, SEATS, TREE, bend, main, seat } from './perch/grow.js';
import { Levels } from './perch/levels.js';
import { LEAF_F, LEAF_S, LEAF_V, WOOD_F, WOOD_S, WOOD_V } from './perch/skin.js';
import { bird, weigh } from './perch/swing.js';
import { stand } from '../garden/small/part.js';

export { SEATS, ORIGIN };
const STIR = 0.8 /* SPECIES.eucalyptus.wind[0] */, FOOT = ORIGIN[1] - TREE.foot[1], XZ = [TREE.foot[0], TREE.foot[2]], WL = LIMB_WEIGHT();
const GIVE = 0.42, WEIGHT = bird(2.7, 0.085); // how many metres the tip would sink for each kilogram that hangs at the tip, and how it swings
export class Perch extends Levels {
  constructor(engine) { super(engine, { origin: ORIGIN, ball: [[-0.1, 0.15, -0.35], 2.1] }); this.guests = []; }
  birds(list) { this.guests = list.map(b => ({ s: b.s ?? SEATS.best, kg: b.kg ?? 0.18, come: b.come ?? -Infinity, leave: b.leave ?? Infinity })); }
  // How far the tip is out of place at this second by the branch's own swing and its guests.
  own(t, g) {
    const w = frame.uWind.value, a = Math.sin(t * 5.2 + 1.1) * 0.6 + Math.sin(t * 8.3 + 0.4) * 0.3, b = Math.sin(t * 6.1 + 2.0) * 0.55 + Math.sin(t * 3.1) * 0.3, c = Math.sin(t * 4.5 + 0.3) * 0.6 + Math.sin(t * 9.4 + 1.9) * 0.3, k = g * 0.011; let y = c * k;
    for (const q of this.guests) y -= q.kg * bend(q.s) * GIVE * weigh(WEIGHT, q, t); return [(w.x * (0.5 + a) - w.y * b) * k, y, (w.y * (0.5 + a) + w.x * b) * k];
  }
  state(t) { const L = limbAt(XZ, STIR, TREE.seed, TREE.phase, t, frame.uWind.value); return { ...L, own: this.own(t, L.g) }; }
  // Where a spot of the main stem is that rests at p (measured from ORIGIN), s along the branch.
  moved(p, s, S) { const l = leanAt(Math.max(0, p[1] + FOOT)), b = bend(s); return p.map((x, i) => x + S.lean[i] * l + S.mid[i] * WL + S.own[i] * b); }
  // Where a spot of a twig is that rests at p; W: how it sways, as the corners of the wood carry it. The same lines stand in ./perch/skin.js, twigs()
  carried({ p, W }, t, S = this.state(t)) {
    const w = frame.uWind.value, l = leanAt(Math.max(0, p[1] + FOOT)), a = W[2] * 2 * Math.PI, k = S.g * 0.022 * W[1], d = 0.35 + 0.45 * Math.sin(t * 2.9 + a) + 0.2 * Math.sin(t * 6.1 + a * 2.3), e = 0.4 * Math.sin(t * 3.7 + a * 1.7) + 0.2 * Math.sin(t * 7.3 + a), own = [(w.x * d - w.y * e) * k, 0.35 * Math.sin(t * 4.3 + a * 1.3) * k, (w.y * d + w.x * e) * k];
    return p.map((x, i) => x + S.lean[i] * l + S.mid[i] * W[3] + S.own[i] * W[0] + own[i]);
  }
  seat(s = SEATS.best, clock = frame.uTime.value) {
    const S = this.state(clock), r = seat(s), at = this.moved(r.at, s, S), h = 0.012, a = this.moved(seat(s - h).axis, s - h, S), b = this.moved(seat(s + h).axis, s + h, S), d = a.map((x, i) => b[i] - x), l = Math.hypot(...d), T = d.map(x => x / l), k = T[1], u = [-T[0] * k, 1 - k * k, -T[2] * k], m = Math.hypot(...u);
    return { at: at.map((x, i) => x + ORIGIN[i]), along: T, up: u.map(x => x / m), radius: r.radius };
  }
  // The sitting line at a second: two end points on top of the bark with the radius there.
  line(clock) { const a = this.seat(SEATS.from, clock), b = this.seat(SEATS.to, clock); return { a: a.at, b: b.at, ra: a.radius, rb: b.radius }; }
  tell(i, t) { const S = this.state(t), u = this.u; u.uLean.value[i].set(...S.lean); u.uMid.value[i].set(...S.mid); u.uOwn.value[i].set(...S.own); u.uGusts.value.setComponent(i, S.g); }
  // How far away the camera is from the nearest piece of the branch.
  far(p) { const q = [p.x - ORIGIN[0], p.y - ORIGIN[1], p.z - ORIGIN[2]]; let d = 1e9; for (const s of [0.1, 0.6, 1.1, 1.6, 2.1, 2.6, 2.95]) { const c = main.at(s).p; d = Math.min(d, Math.hypot(q[0] - c[0], q[1] - c[1], q[2] - c[2])); } return Math.max(0, d - 0.35); }
  async open(got) {
    this.leaves = got.leaves; this.tied = got.thread; const lib = await treeModels(this.engine), v3 = () => ({ value: [new THREE.Vector3(), new THREE.Vector3()] }), both = THREE.DoubleSide;
    return this.stand(got, [['wood', u => gMaterial({ name: 'perch-wood', vert: WOOD_V, frag: WOOD_F, shadowFrag: WOOD_S, uniforms: u, side: both })], ['green', u => gMaterial({ name: 'perch-leaf', vert: LEAF_V, frag: LEAF_F, shadowFrag: LEAF_S, uniforms: u, side: both })]],
      { uLean: v3(), uMid: v3(), uOwn: v3(), uGusts: { value: new THREE.Vector2(1, 1) }, uFoot: { value: FOOT }, uLimb: { value: new THREE.Vector2(BARKS.indexOf('eucalyptus'), TREE.thick) }, tBarkA: { value: lib.bark.textures[0] }, tBarkB: { value: lib.bark.textures[1] } });
  }
}
export const openPerch = engine => stand(new Perch(engine), new Worker(new URL('./perch/build.worker.js', import.meta.url), { type: 'module' }), 'perch', 'perch');
