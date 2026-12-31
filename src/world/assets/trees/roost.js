// Where the wild parrots sleep: a Lombardy poplar by the Embarcadero whose top storms have bent and thinned. The tree below is one of the forest like any other; the three metres above it can be looked at from a hand's breadth: old grey branches that carry the birds, and round them twigs in full leaf.
//   const r = await openRoost(engine, sf) builds it beside the page and plants the living tree if nobody has; nothing is drawn before the shaders are ready
//   r.seats                               [{ s, faces }]: the places and the compass heading in which a bird looks there. The first is the one the film flies to, the second its mate's
//   r.more                                the same for the rest of the flock: pairs that sit pressed together, wherever a branch has room between its twigs
//   r.seat(s, clock)                      { at, along, up, radius } in the city's coordinates and in full precision; at is the top of the bark. s: ten times the number of the branch and the metres along it
//   r.birds([{ s, kg, come, leave }])     who sits there from when to when: every branch gives way under its own birds and swings after a landing or a leap
// Where everything is depends on nothing but the city's clock and the birds.
import * as THREE from 'three';
import { gMaterial, frame } from '../../../engine/materials.js';
import { treeModels } from '../trees.js';
import { limbAt, leanAt } from '../garden/small/air.js';
import { BOUGHS, MORE, ORIGIN, SEATS, TREE, at } from './perch/poplar.js';
import { Crown } from './perch/leaves.js';
import { BOUGHS_AT_MOST, TOP_F, TOP_S, TOP_V } from './perch/bare.js';
import { Levels } from './perch/levels.js';
import { bird, weigh } from './perch/swing.js';
import { stand } from '../garden/small/part.js';

export { MORE, ORIGIN, SEATS };
const STIR = 1.2 /* SPECIES.poplar.wind[0] */, FOOT = ORIGIN[1] - TREE.ground, XZ = [TREE.x, TREE.z];
// How often each branch swings in a second, and how many metres its tip would sink for each kilogram that hangs at the tip: a parrot of 180 g lets the hero's seat sink by 15 mm and, while it lands, for a moment by 45
const HZ = [0, 2.4, 2.75, 2.6, 2.3, 3.0, 2.5, 2.45], GIVE = [0, 0.76, 0.62, 0.66, 0.72, 0.56, 0.62, 0.66], TABLES = new Map(), swings = k => { let b = TABLES.get(HZ[k]); if (!b) TABLES.set(HZ[k], b = bird(HZ[k], 0.075)); return b; };
export class Roost extends Levels {
  constructor(engine, sf) { super(engine, { origin: ORIGIN, ball: [[0.35, 0.0, 0.3], 4.2], near: 3.2, mid: 45, gone: 420 }); this.sf = sf; this.guests = []; this.seats = SEATS; this.more = MORE; this.crown = null; }
  birds(list) { this.guests = list.map(b => ({ s: b.s ?? SEATS[0].s, kg: b.kg ?? 0.18, come: b.come ?? -Infinity, leave: b.leave ?? Infinity })); }
  // How far the tip of branch k is out of place by its own swing and its guests. g: strength of the wind there
  own(k, t, g) {
    if (!k) return [0, 0, 0]; const w = frame.uWind.value, h = HZ[k] * 1.9, p = k * 2.1, a = Math.sin(t * h + p) * 0.6 + Math.sin(t * h * 1.61 + p * 1.7) * 0.3, b = Math.sin(t * h * 1.18 + p * 2.3) * 0.5 + Math.sin(t * h * 0.6 + p) * 0.3, c = Math.sin(t * h * 0.87 + p * 0.7) * 0.6 + Math.sin(t * h * 1.8 + p * 1.9) * 0.3, q = g * 0.010; let y = c * q;
    for (const x of this.guests) if (Math.floor(x.s / 10) === k) y -= x.kg * at(x.s).bend * GIVE[k] * weigh(swings(k), x, t);
    return [(w.x * (0.5 + a) - w.y * b) * q, y, (w.y * (0.5 + a) + w.x * b) * q];
  }
  state(t) { const L = limbAt(XZ, STIR, TREE.seed, 0, t, frame.uWind.value); return { g: L.g, lean: L.lean, own: BOUGHS.map((_, k) => this.own(k, t, L.g)) }; }
  // Where a spot is that rests at p (measured from ORIGIN), on branch k with the share b of its bend
  moved(p, k, b, S) { const l = leanAt(Math.max(0, p[1] + FOOT)), o = S.own[k]; return p.map((x, i) => x + S.lean[i] * l + o[i] * b); }
  seat(s = SEATS[0].s, clock = frame.uTime.value) {
    const S = this.state(clock), k = Math.floor(s / 10), r = at(s), h = 0.012, a = at(s - h), b = at(s + h), p = this.moved(r.at, k, r.bend, S), A = this.moved(a.axis, k, a.bend, S), B = this.moved(b.axis, k, b.bend, S), d = A.map((x, i) => B[i] - x), l = Math.hypot(...d), T = d.map(x => x / l), y = T[1], u = [-T[0] * y, 1 - y * y, -T[2] * y], m = Math.hypot(...u);
    return { at: p.map((x, i) => x + ORIGIN[i]), along: T, up: u.map(x => x / m), radius: r.radius };
  }
  tell(i, t) { const S = this.state(t), u = this.u; u.uLean.value[i].set(...S.lean); S.own.forEach((o, k) => u.uOwn.value[k + i * BOUGHS_AT_MOST].set(...o)); u.uGusts.value.setComponent(i, S.g); }
  // How far away the camera is from the nearest wood
  far(p) { const q = [p.x - ORIGIN[0], p.y - ORIGIN[1], p.z - ORIGIN[2]]; let d = 1e9; for (const c of this.marks ??= BOUGHS.flatMap(b => Array.from({ length: 7 }, (_, i) => b.c.at(b.c.L * i / 6).p))) d = Math.min(d, Math.hypot(q[0] - c[0], q[1] - c[1], q[2] - c[2])); return Math.max(0, d - 0.25); }
  async open(got) {
    const { sf, engine: e } = this, lib = await treeModels(e), v3 = n => ({ value: Array.from({ length: n }, () => new THREE.Vector3()) }), F = sf?.dress?.trees?.item, A = F?.data?.at?.array; let stands = false;
    if (A) for (let i = F.own ?? F.n; i < F.n; i++) if (Math.hypot(A[i * 2] - TREE.x, A[i * 2 + 1] - TREE.z) < 0.5) stands = true; // planted with the rest of the city (regions/embarcadero/trees.js)
    if (!stands) this.tree = lib.forest([{ id: TREE.id, x: TREE.x, y: sf?.groundAt?.(TREE.x, TREE.z) ?? TREE.ground, z: TREE.z, H: TREE.H, R: TREE.R, seed: (TREE.number + 0.5) / 65536 }], {});
    await this.stand(got, [['wood', u => gMaterial({ name: 'roost-wood', vert: TOP_V, frag: TOP_F, shadowFrag: TOP_S, uniforms: u, side: THREE.DoubleSide })]], { uLean: v3(2), uOwn: v3(BOUGHS_AT_MOST * 2), uGusts: { value: new THREE.Vector2(1, 1) }, uFoot: { value: FOOT } });
    const c = new Crown(e, this, got.crown); try { await c.ready; } catch (err) { c.leave(); throw err; } this.crown = c; return this;
  }
  leave() { super.leave(); this.crown?.leave(); this.tree?.dispose(); this.tree = null; } // the living tree below goes only if it was planted here
  main(cam) { super.main(cam); if (!this.crown) return; const see = Math.min(1.5, Math.tan(cam.fov * Math.PI / 360) / Math.tan(25 * Math.PI / 180)), p = cam.position, F = this.shown; this.crown.main([p.x - ORIGIN[0], p.y - ORIGIN[1], p.z - ORIGIN[2]], see, F[2] || F[1] ? 1 : F[0]); }
  shadow(cam, eye) { super.shadow(cam, eye); const on = l => this.casts[l].some(o => o.visible); this.crown?.shadow(on(2) || on(1), on(0)); }
}
export const openRoost = (engine, sf) => stand(new Roost(engine, sf), new Worker(new URL('./perch/build.worker.js', import.meta.url), { type: 'module' }), 'roost', 'roost');
