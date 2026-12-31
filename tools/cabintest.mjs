// The two vehicles a camera flies through (docs/work/vehicles.md): is there air round its ways, do open windows leave holes, does what moves move smoothly.
// node tools/cabintest.mjs     under ten seconds, without a page
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { preset } from '../src/world/decals.js';
import { SPECS } from '../src/world/assets/cars/specs.js';
import { build } from '../src/world/assets/cars/model.js';
import { cabin } from '../src/world/assets/cars/cabin.js';
import { opened, aired } from '../src/world/assets/cars.js';
import { THROUGH, LOOKS, HEADS, bow } from '../src/world/assets/cars/through.js';
import { glance, lids } from '../src/world/assets/cars/glance.js';
import { leverAt, moves, onLever, PIVOT, LENGTH } from '../src/world/assets/cablecar/lever.js';
import { cab } from '../src/world/assets/cablecar/cab.js';
import { riders, room, STANDS, HELD } from '../src/world/assets/cablecar/places.js';
import { stand, clasp, riding, post, tipped } from '../src/world/assets/cablecar/stance.js';
import * as THREE from 'three';
import { flat as pack } from '../src/world/flat.js';
import { Pass } from '../src/engine/common.js';
import * as closeup from '../src/world/assets/cars/closeup.js';
import { staged, forget } from '../src/world/assets/cars/staged.js';

const ROOT = new URL('../', import.meta.url), { hypot, min, max, abs, sin, cos, PI, floor } = Math, say = [], t0 = performance.now(), took = {};
const part = async (name, run) => { const t = performance.now(); await run(); took[name] = ((performance.now() - t) / 1000).toFixed(1); };

// ---- geometry: triangles near a way
const flat = g => { const P = g.attributes ? g.attributes.position.array : g.parts ? g.parts.find(p => p[0] === 'position')[1] : g.P, I = g.index?.array ?? g.index ?? g.I.subarray(0, g.ni ?? g.i); return { P, I }; };
const moved = ({ P, I }, M) => { const Q = new Float64Array(P.length); for (let i = 0; i < P.length; i += 3) Q.set(M([P[i], P[i + 1], P[i + 2]]), i); return { P: Q, I }; };
function toTriangle(p, a, b, c) { // the shortest way from a point to a triangle
  const s = (u, v) => [u[0] - v[0], u[1] - v[1], u[2] - v[2]], d = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2], ab = s(b, a), ac = s(c, a), ap = s(p, a), d1 = d(ab, ap), d2 = d(ac, ap), off = q => hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), on = (o, u, t) => [o[0] + u[0] * t, o[1] + u[1] * t, o[2] + u[2] * t];
  if (d1 <= 0 && d2 <= 0) return off(a); const bp = s(p, b), d3 = d(ab, bp), d4 = d(ac, bp); if (d3 >= 0 && d4 <= d3) return off(b); const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) return off(on(a, ab, d1 / (d1 - d3)));
  const cp = s(p, c), d5 = d(ab, cp), d6 = d(ac, cp); if (d6 >= 0 && d5 <= d6) return off(c); const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) return off(on(a, ac, d2 / (d2 - d6))); const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) return off(on(b, s(c, b), (d4 - d3) / (d4 - d3 + d5 - d6)));
  const n = 1 / (va + vb + vc); return off([0, 1, 2].map(k => a[k] + ab[k] * vb * n + ac[k] * vc * n));
}
// The least air round a way, up to `most`: { d, at, by }
function air(way, meshes, most = 0.5, steps = 90) {
  const W = Array.from({ length: steps + 1 }, (_, i) => bow(way, i / steps)), lo = [0, 1, 2].map(k => min(...W.map(p => p[k])) - most), hi = [0, 1, 2].map(k => max(...W.map(p => p[k])) + most); let best = { d: most };
  for (const [name, { P, I }] of Object.entries(meshes)) for (let i = 0; i < I.length; i += 3) {
    const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3; let near = true, x0 = 0, x1 = 0; for (let k = 0; k < 3 && near; k++) { const l = min(P[a + k], P[b + k], P[c + k]), h = max(P[a + k], P[b + k], P[c + k]); if (h < lo[k] || l > hi[k]) near = false; if (!k) { x0 = l; x1 = h; } } if (!near) continue; const A = [P[a], P[a + 1], P[a + 2]], B = [P[b], P[b + 1], P[b + 2]], C = [P[c], P[c + 1], P[c + 2]];
    for (const p of W) { if (p[0] < x0 - best.d || p[0] > x1 + best.d || min(A[1], B[1], C[1]) > p[1] + best.d || max(A[1], B[1], C[1]) < p[1] - best.d || min(A[2], B[2], C[2]) > p[2] + best.d || max(A[2], B[2], C[2]) < p[2] - best.d) continue; const d = toTriangle(p, A, B, C); if (d < best.d) best = { d, at: p, by: name }; } }
  return best;
}
// The faces that reach into a box
const within = ({ P, I }, lo, hi) => { const J = []; for (let i = 0; i < I.length; i += 3) if ([0, 1, 2].every(k => { const a = P[I[i] * 3 + k], b = P[I[i + 1] * 3 + k], c = P[I[i + 2] * 3 + k]; return max(a, b, c) > lo[k] && min(a, b, c) < hi[k]; })) J.push(I[i], I[i + 1], I[i + 2]); return { P, I: J }; };
// How many faces a line along x meets between two places
function meets({ P, I }, y, z, from, to) { let n = 0; for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, s = (p, q) => (P[p + 2] - z) * (P[q + 1] - y) - (P[q + 2] - z) * (P[p + 1] - y), u = s(a, b), v = s(b, c), w = s(c, a); if (!((u > 0 && v > 0 && w > 0) || (u < 0 && v < 0 && w < 0))) continue; const x = (P[a] * v + P[b] * w + P[c] * u) / (u + v + w); if (x > from && x < to) n++; } return n; }
// Faces that lie in one plane on top of each other and look the same way: both would be drawn at one depth and flicker
function doubled({ P, I }, least = 2e-5, cell = 0.03) {
  const T = [], grid = new Map(), key = (x, y, z) => x * 73856093 ^ y * 19349663 ^ z * 83492791; for (let i = 0; i < I.length; i += 3) { const q = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3].map(k => [P[k], P[k + 1], P[k + 2]]), u = [0, 1, 2].map(k => q[1][k] - q[0][k]), v = [0, 1, 2].map(k => q[2][k] - q[0][k]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = hypot(...n); if (l / 2 < least) continue; T.push({ q, n: n.map(x => x / l), c: [0, 1, 2].map(k => (q[0][k] + q[1][k] + q[2][k]) / 3) }); }
  const span = t => [0, 1, 2].map(k => [floor((min(t.q[0][k], t.q[1][k], t.q[2][k]) - 1e-4) / cell), floor((max(t.q[0][k], t.q[1][k], t.q[2][k]) + 1e-4) / cell)]); T.forEach((t, i) => { const [x, y, z] = span(t); for (let a = x[0]; a <= x[1]; a++) for (let b = y[0]; b <= y[1]; b++) for (let c = z[0]; c <= z[1]; c++) { const k = key(a, b, c), L = grid.get(k); if (L) L.push(i); else grid.set(k, [i]); } });
  const found = []; T.forEach((t, i) => { for (const j of grid.get(key(...t.c.map(v => floor(v / cell)))) ?? []) { if (i === j) continue; const s = T[j]; if (t.n[0] * s.n[0] + t.n[1] * s.n[1] + t.n[2] * s.n[2] < 0.9998) continue; const d = [0, 1, 2].map(k => t.c[k] - s.q[0][k]); if (abs(d[0] * s.n[0] + d[1] * s.n[1] + d[2] * s.n[2]) > 2e-5) continue; const side = (a, b) => { const e = [0, 1, 2].map(k => b[k] - a[k]), f = [0, 1, 2].map(k => t.c[k] - a[k]); return (e[1] * f[2] - e[2] * f[1]) * s.n[0] + (e[2] * f[0] - e[0] * f[2]) * s.n[1] + (e[0] * f[1] - e[1] * f[0]) * s.n[2]; }; if (side(s.q[0], s.q[1]) > 1e-9 && side(s.q[1], s.q[2]) > 1e-9 && side(s.q[2], s.q[0]) > 1e-9) { found.push(t.c.map(v => +v.toFixed(3))); break; } } }); return found;
}

// ---- the grip lever
await part('lever', () => {
  for (const seed of [0, 1, 3, 7, 23]) { const h = 1 / 960; let last = null, jump = 0, squeeze = 0, pawl = 0, lo = 9, hi = -9; for (let i = 0; i < 960 * 16; i++) { const t = 90 + i * h, o = leverAt(t, seed); if (i % 97 === 0) { leverAt(t * 3.7, seed + 1); assert.deepEqual(leverAt(t, seed), o, 'the lever is where it was at that second'); } if (last) { jump = max(jump, abs(o.angle - last.angle) * LENGTH); squeeze = max(squeeze, abs(o.squeeze - last.squeeze)); pawl = max(pawl, abs(o.pawl - last.pawl)); } lo = min(lo, o.angle); hi = max(hi, o.angle); last = o; assert(hypot(...onLever(o.angle, LENGTH).map((v, k) => v - o.knob[k])) < 1e-6, 'the knob is on the lever'); assert(abs(hypot(o.knob[0] - PIVOT[0], o.knob[1] - PIVOT[1], o.knob[2] - PIVOT[2]) - LENGTH) < 1e-6, 'the lever keeps its length'); }
    assert(jump < 0.001 && squeeze < 0.02 && pawl < 0.25 /* it falls into its tooth within five milliseconds */, `the lever jumps: ${jump} ${squeeze} ${pawl}`); assert(hi - lo > 0.12, 'the lever is let go and pulled again'); const m = moves(100, seed); assert(m.ease[0] < m.ease[1] && m.ease[1] <= m.pull[0] && m.pull[0] < m.pull[1]); }
  say.push('lever smooth and the same at the same second');
});

// ---- the driver's glance
await part('glance', () => {
  const eye = HEADS.ev.driver.eyes, bee = u => [-0.9 + 2.2 * u, 1.24 + 0.02 * sin(u * 9), -0.42 + 0.5 * u * u], turn = p => Math.atan2(p[0] - eye[0], -(p[2] - eye[2])) * 180 / PI, rise = p => Math.atan2(p[1] - eye[1], hypot(p[0] - eye[0], p[2] - eye[2])) * 180 / PI, all = []; for (let i = 0; i <= 1000; i++) { const q = [0, 0, 0]; glance(bee(i / 1000), eye, 0.1, q); all.push([...q]); }
  let step = 0; for (let i = 1; i <= 1000; i++) step = max(step, abs(turn(all[i]) - turn(all[i - 1])), abs(rise(all[i]) - rise(all[i - 1]))); assert(step < 1.5, `the driver's eyes jump by ${step} degrees`); assert(all.every(p => abs(turn(p)) < 45 && abs(rise(p)) < 25), 'they stay in the head');
  for (const i of [900, 3, 500, 77]) { const q = [0, 0, 0]; glance(bee(i / 1000), eye, 0.1, q); assert.deepEqual(q, all[i], 'a glance has no memory'); } assert.equal(lids(0, [5]), 0); assert(lids(5, [5]) > 0.99, 'the lids are shut at the second they are asked to'); let shut = 0; for (let t = 4; t < 6; t += 1 / 480) { const v = lids(t, [5]); assert(v >= 0 && v <= 1 && abs(v - shut) < 0.08); shut = v; } say.push('glance and lids smooth');
});

// ---- the car
const plates = { u0: 0, u1: 0.1, v0: 0, v1: 0.1, layer: 0 }; preset([['car-plates', plates]]);
let ev = null;
await part('windows', () => {
  ev = cabin(SPECS.find(o => o.name === 'ev'), build, { fl: 1, fr: 1 }); const near = g => within(flat(g), [-1.2, 1.0, -0.4], [1.2, 1.5, 0.7]), solid = [near(ev.body), near(ev.inside)], glass = near(ev.glass), across = { left: [-1.2, -0.56], right: [0.56, 1.2] }; let holes = 0;
  for (let z = -0.27; z <= 0.06; z += 0.033) for (let y = 1.07; y <= 1.36; y += 0.029) for (const [side, [a, b]] of Object.entries(across)) { for (const m of solid) assert.equal(meets(m, y, z, a, b), 0, `something stands in the open window, ${side}, at ${y.toFixed(2)} ${z.toFixed(2)}`); assert.equal(meets(glass, y, z, a, b), 0, `glass in an open window, ${side}`); holes++; }
  for (const [side, [a, b]] of Object.entries(across)) assert(meets(glass, 1.25, 0.6, a, b) > 0, `the rear window is shut, ${side}`); say.push(`${holes} lines through the open front windows`);
  // Traffic: the pane of the driver is left out of the glass, the door has a hole behind it, the other panes stay
  const o = SPECS.find(o => o.name === 'sedan'), b = build(o, 0, { wheels: false }), body = within(flat(b.solid.geometry()), [-1.2, 0.95, -0.7], [1.2, 1.4, 0.2]), pane = flat(opened('sedan', b.glass.geometry(), ['fl'])); for (let z = -0.28; z <= 0.05; z += 0.055) for (let y = 1.02; y <= 1.24; y += 0.04) { assert.equal(meets(body, y, z, -1.2, -0.56) + meets(pane, y, z, -1.2, -0.56), 0, `traffic: something stands in the open window at ${y.toFixed(2)} ${z.toFixed(2)}`); assert(meets(pane, y, z, 0.56, 1.2) > 0, 'traffic: the window on the other side is shut'); }
  const share = (hour, day) => { let n = 0; for (let i = 0; i < 4000; i++) if (aired((i * 0.61803) % 1, { hour, day })) n++; return n / 4000; }; assert(share(14, 255) > 0.10 && share(14, 255) < 0.18 && share(8.2, 179) === 0 && share(12, 15) < 0.05, 'who drives with a window down');
});
const wheelTurn = -0.115 * 13, onRim = (a, w) => ([x, y, z]) => { const u = x * cos(w) - y * sin(w), v = x * sin(w) + y * cos(w), [cx, cy, cz] = ev.rim.at; return [cx + u, cy + v * cos(a) - z * sin(a), cz + v * sin(a) + z * cos(a)]; };
await part('wheel', () => {
  const { P } = flat(ev.wheel); let R = 0, r = 9; const ring = new Map(); for (let i = 0; i < P.length; i += 3) { const d = hypot(P[i], P[i + 1]); R = max(R, d); } for (let i = 0; i < P.length; i += 3) { const d = hypot(P[i], P[i + 1]); if (d > R - 0.012) { const k = floor((Math.atan2(P[i + 1], P[i]) + PI) / (2 * PI) * 24) % 24; ring.set(k, max(ring.get(k) ?? 0, d)); } } for (const d of ring.values()) r = min(r, d); assert.equal(ring.size, 24, 'the rim goes all the way round'); assert(R - r < 0.002 /* seams and stitches */, `the wheel wobbles by ${R - r} when it turns`); assert(abs(R - 0.182 - 0.0165) < 0.003, `hands expect a rim 0.364 across from middle to middle, its outside is at ${R}`); say.push(`rim round to ${((R - r) * 1000).toFixed(1)} mm about its axis`);
});
await part('ways, car', () => {
  const meshes = { body: flat(ev.body), inside: flat(ev.inside), seat: flat(ev.seat), glass: flat(ev.glass), wheel: moved(flat(ev.wheel), onRim(ev.rim.tilt, wheelTurn)) }; for (const [k, least] of [['race', 0.12], ['ev', 0.12]]) { const a = air(THROUGH[k], meshes); assert(a.d >= least, `${k}: ${a.d.toFixed(3)} m of air at ${a.at?.map(v => v.toFixed(2))} beside ${a.by}`); say.push(`${k} ${(a.d * 100).toFixed(1)} cm from the ${a.by}`); }
  for (const [k, L] of Object.entries(LOOKS)) for (let i = 1; i < L.length; i++) assert(L[i][0] > L[i - 1][0], `looks of ${k} in order`);
});

// ---- the people, if they are on this computer: posed as on the page, without one
let folk = null;
await part('people', async () => {
  const at = n => new URL(`public/world/folk/${n}.bin`, ROOT); if (!['cast', 'moves', 'moves2'].every(n => fs.existsSync(at(n)))) { say.push('people not measured: public/world/folk is missing'); return; }
  const { unpack } = await import('./bake/pack.mjs'), { Crowd } = await import('../src/world/assets/folk/crowd.js'), { Clips } = await import('../src/world/assets/folk/motion.js'), { Acts, sizes } = await import('../src/world/assets/folk/act/index.js'), { BONES } = await import('../src/world/assets/folk/rig.js'), { ROW } = await import('../src/world/assets/folk/pose.js'), file = async n => unpack(fs.readFileSync(at(n)));
  const items = await file('cast'), clips = new Clips((await file('moves'))[0]), [later] = await file('moves2'); clips.join(new Clips(later)); for (const it of items) it.shape ??= Object.fromEntries(it.shapes.map((s, i) => [s.name, i])); const people = items.map((it, k) => ({ it, k, id: it.id })), out = new Float32Array(ROW * 64), no = () => {}, C = Reflect.construct(Object.getPrototypeOf(Crowd), [], Crowd);
  Object.assign(C, { A: { people, by: Object.fromEntries(people.map(p => [p.id, p])), things: {} }, M: clips, ground: null, stands: [], walkers: [], riders: [], n: 0, free: [], simT: null, cost: 0, painted: Promise.resolve(), engine: { camera: { position: { x: 0, y: 1.6, z: 3 } } }, draw: { list: [], out, room: no, begin: no, cull: no, seen: () => true, hold: no, fresh: no } }); C.acts = new Acts(C, sizes(later), true);
  const KIND = BONES.map(([n]) => /^(head|hair|eye|neck)/.test(n) ? 'head' : /^(hand|thumb|index|mid|ring|pinky)/.test(n) ? 'hand' : /^(fore|elbow|arm|shoulder)/.test(n) ? 'arm' : /^(spine|pelvis|clav)/.test(n) ? 'trunk' : 'legs');
  // The points of the skin as they are: [kind, x, y, z]. every: only one in so many.
  const skin = (it, every = 1) => { const { P, bone, wgt } = it.data, L = []; for (let v = 0; v < it.n; v += every) { const x = [0, 1, 2].map(c => it.lo[c] + P.array[v * 3 + c] / 65535 * it.span[c]), q = [0, 0, 0]; let w = -1, k = 0; for (let j = 0; j < 4; j++) { const g = wgt.array[v * 4 + j] / 255, m = bone.array[v * 4 + j]; if (g > w) { w = g; k = m; } if (g) for (let r = 0; r < 3; r++) q[r] += g * (out[m * 12 + r * 4] * x[0] + out[m * 12 + r * 4 + 1] * x[1] + out[m * 12 + r * 4 + 2] * x[2] + out[m * 12 + r * 4 + 3]); } L.push([KIND[k], ...q]); } return L; };
  const joint = (it, b) => { const x = [0, 1, 2].map(k => it.bind[b * 3 + k]), m = b * 12; return [0, 1, 2].map(r => out[m + r * 4] * x[0] + out[m + r * 4 + 1] * x[1] + out[m + r * 4 + 2] * x[2] + out[m + r * 4 + 3]); }; folk = { C, people, out, skin, joint, B: Object.fromEntries(BONES.map(([n], i) => [n, i])) };
});
await part('driver', async () => {
  if (!folk) return; const { C, out, skin } = folk, { cabin: cabs } = await import('../src/world/life/cabs.js'), { skinOf, crownOf, leanOn, behind } = await import('../src/world/assets/cars/belts.js');
  const D = cabs('ev').front[0], y = D.y + 0.45, wheel = ev.rim.at, who = { variant: 'Female_Adult_11', clip: 'drive', x: D.x, heading: 0, seed: 129 }, bare = C.addStanding({ ...who, y, z: 0, drop: 0.30 }), far = behind(bare.b), sit = low => C.addStanding({ ...who, y: y - low, z: wheel[2] + far, drop: 0.30 - low, on: { wheel: [wheel[1] - y + low, far, 0.364], tilt: 0.42, lean: 0, turn: wheelTurn } }), first = sit(0), S = skinOf(first.v.it); C.still(first, 1000, out, 0); const low = min(0.09, max(0, crownOf(S, out) + 0.08 - ev.lining)), p = sit(low), h = ev.belts.driver; C.still(p, 1000, out, 0); assert(leanOn({ ...h, rest: { ...h.rest, low: h.rest.low - low, high: h.rest.high - low } }, S, out) < 0.2, 'the seat reaches the back of whoever drives');
  const W = Array.from({ length: 91 }, (_, i) => bow(THROUGH.race, i / 90)), least = {}; for (const [k, ...q] of skin(p.v.it)) for (const a of W) least[k] = min(least[k] ?? 9, hypot(a[0] - q[0], a[1] - q[1], a[2] - q[2])); C.remove(first); C.remove(p); C.remove(bare);
  for (const [k, d] of [['head', 0.20], ['hand', 0.10], ['arm', 0.07], ['trunk', 0.12]]) assert(least[k] > d, `the lens is ${least[k].toFixed(3)} m from the driver's ${k}`); say.push(`driver: head ${(least.head * 100).toFixed(0)}, hands ${(least.hand * 100).toFixed(0)}, sleeve ${(least.arm * 100).toFixed(0)} cm from the lens`);
});

// Somebody at a place where one holds on, as a film puts them there: on the running board they hang out from the pole, in the cabin they stand
const hang = (C, out, p, q, n) => { if (p.clip !== 'pole') return stand(C, p, q); p.on = riding(q, k => (n * 0.377 + k * 0.29) % 1, n * 0.13 % 1); clasp(p, q, p.on); C.still(p, 1000, out, 0); return clasp(p, q, p.on, out); };

// ---- riders on the running boards: no arm in the trunk or in the upper arm of a neighbour, for all places that can be taken at once, with the ten widest bodies, in the pose of a film (hand on the pole) and in those of the city's traffic
await part('riders', () => {
  const { seats, standing } = riders(), board = standing.filter(q => q.place === 'board'), AIR = 0.02; assert.equal(board.length, 14); for (const q of standing) for (const o of seats) if (!room(q, o)) assert(q.place === 'board' && o.place === 'bench'); assert(STANDS.length === 10 && STANDS.every(s => s.slice(0, 5).every(Number.isFinite)), 'places for the city'); if (!folk) return;
  const { C, people, out, skin, joint, B } = folk, SLICE = 0.05, hull = P => { P.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = L => { const h = []; for (const p of L) { while (h.length > 1 && turn(h.at(-2), h.at(-1), p) <= 0) h.pop(); h.push(p); } h.pop(); return h; }; return P.length < 3 ? P : [...half(P), ...half(P.reverse())]; };
  const beside = (L, x, z) => { let d = 9, inside = L.length > 2; for (let i = 0; i < L.length; i++) { const a = L[i], b = L[(i + 1) % L.length], u = b[0] - a[0], v = b[1] - a[1], t = max(0, min(1, ((x - a[0]) * u + (z - a[1]) * v) / (u * u + v * v || 1))); d = min(d, hypot(a[0] + u * t - x, a[1] + v * t - z)); if (u * (z - a[1]) - v * (x - a[0]) < 0) inside = false; } return inside ? -d : d; };
  const mixAt = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t), far = (p, a, b) => { const u = b.map((v, k) => v - a[k]), t = max(0, min(1, u.reduce((s, v, k) => s + v * (p[k] - a[k]), 0) / (u.reduce((s, v) => s + v * v, 0) || 1))); return hypot(...p.map((v, k) => v - a[k] - u[k] * t)); };
  // Somebody as solid pieces: upper arms, forearms and hands round their bones, as thick as the skin and the sleeve are; the trunk in slices with an outline.
  const solid = p => { const it = p.v.it, Y = skin(it, 3), arms = [], trunk = new Map(); for (const s of ['L', 'R']) { const j = ['arm', 'fore', 'hand', 'mid2'].map(n => joint(it, B[n + s] ?? B['hand' + s])), own = [[], []]; for (const [k, ...q] of Y) if (k === 'arm') { const d = [far(q, j[0], j[1]), far(q, j[1], j[2])], i = +(d[1] < d[0]); if (d[i] < 0.14) own[i].push(d[i]); } const thick = L => { L.sort((a, b) => a - b); return L[floor(L.length * 0.85)] ?? 0.05; }; arms.push({ a: j[0], b: j[1], r: thick(own[0]), upper: true }, { a: j[1], b: j[2], r: thick(own[1]) }, { a: j[2], b: j[3], r: 0.035 }); } for (const [k, x, y, z] of Y) if (k === 'trunk') { const i = floor(y / SLICE), l = trunk.get(i); if (l) l.push([x, z]); else trunk.set(i, [[x, z]]); } for (const [i, l] of trunk) trunk.set(i, hull(l)); return { arms, trunk }; };
  const placed = ({ arms, trunk }, x, y, z, yaw) => { const c = cos(yaw), s = sin(yaw), at = p => [x + p[0] * c + p[2] * s, y + p[1], z - p[0] * s + p[2] * c], T = new Map(); for (const [i, L] of trunk) T.set(i + Math.round(y / SLICE), L.map(([u, v]) => [x + u * c + v * s, z - u * s + v * c])); return { arms: arms.map(q => ({ ...q, a: at(q.a), b: at(q.b) })), trunk: T }; };
  const into = (A, O) => { let d = 9; for (const q of A.arms) for (let i = 0; i <= 5; i++) { const p = mixAt(q.a, q.b, i / 5), L = O.trunk.get(floor(p[1] / SLICE)); if (L) d = min(d, beside(L, p[0], p[2]) - q.r); for (const u of O.arms) if (u.upper) d = min(d, far(p, u.a, u.b) - q.r - u.r); } return d; }, apart = (A, O) => min(into(A, O), into(O, A));
  const make = ({ by, ...o }) => { const p = C.addStanding({ x: 0, y: 0, z: 0, heading: 0, ...o }); if (by) hang(C, out, p, by, o.at); C.still(p, o.at, out, 0); const s = solid(p); s.p = p; C.remove(p); return by?.tip ? hung(s, tipped(by).to) : s; }, hung = ({ arms, trunk, p }, to) => { const T = new Map(); for (const [i, L] of trunk) { const y = (i + 0.5) * SLICE, Q = L.map(([x, z]) => to([x, y, z])); T.set(floor(Q.reduce((s, q) => s + q[1], 0) / Q.length / SLICE), Q.map(q => [q[0], q[2]])); } return { p, arms: arms.map(q => ({ ...q, a: to(q.a), b: to(q.b) })), trunk: T }; }, wide = people.filter(p => !p.it.child).map(p => { const { arms, trunk } = make({ variant: p.id, clip: 'hold', seed: 7, at: 1000 }), X = arms.flatMap(q => [q.a[0] - q.r, q.a[0] + q.r, q.b[0] - q.r, q.b[0] + q.r]), Z = [...trunk.values()].map(l => max(...l.map(q => q[1])) - min(...l.map(q => q[1]))); return [max(...X) - min(...X) + max(...Z), p.id]; }).sort((a, b) => b[0] - a[0]).slice(0, 10).map(q => q[1]);
  const bad = [], check = (what, P) => { let least = 9; for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { const a = P[i], b = P[j]; if (hypot(a.p[0] - b.p[0], a.p[2] - b.p[2]) > 1.2 || !room(a, b)) continue; for (const A of a.who) for (const O of b.who) { const d = apart(A, O); least = min(least, d); if (d < AIR) bad.push(`${what}: ${a.name} and ${b.name} ${(d * 100).toFixed(1)} cm (${A.id}, ${O.id})`); } } return least; }, name = (q, i) => (q.p[0] > 0 ? 'right ' : 'left ') + (i % 7 + 1);
  const film = check('film', board.map((q, i) => ({ ...q, name: name(q, i), who: wide.map((id, k) => ({ id, ...make({ variant: id, clip: 'pole', y: q.p[1], seed: 7 + k, at: 1000 + k * 4.7, by: q }) })) })));
  // In the city everybody holds on at one spot ahead of them, looks at a phone or just stands (../src/world/life/poses.js).
  const poses = wide.flatMap((id, k) => [['hold', { pole: HELD }], ['phone', {}], ['idle', {}]].map(([clip, more], j) => { const p = C.addStanding({ variant: id, clip, x: 0, y: 0, z: 0, heading: PI, seed: k * 7 + 3, ...more }); C.still(p, 3 + j * 2.4 + k, out, 0); const s = solid(p); C.remove(p); return { id: id + ' ' + clip, ...s }; })), on = STANDS.filter(s => abs(s[1]) > 1), city = check('city', on.map(([, x, y, z, yaw]) => { const q = board.filter(o => o.p[0] * x > 0).sort((a, b) => abs(a.p[2] - z) - abs(b.p[2] - z))[0]; assert(abs(q.p[2] - z) < 0.06, 'in the middle of a gap of the board'); return { gap: q.gap, pole: z, place: 'board', p: [x, y, z], name: `${x > 0 ? 'right' : 'left'} z ${z.toFixed(2)}`, who: poses.map(s => ({ id: s.id, ...placed(s, x, y, z, yaw + PI) })) }; }));
  assert.equal(bad.length, 0, `riders closer than ${AIR * 100} cm: ${bad.slice(0, 12).join('; ')}`); say.push(`riders on the board: arms at least ${(min(film, city) * 100).toFixed(1)} cm from the next one, ${on.length} in the city at once`);
});

// ---- a hand for everybody. A folded arm whose hand hides behind a post looks like a stump: so the hand has to reach beyond the cuff in the mesh and to be the far end of the arm in the pose, on its hold or hanging free
await part('hands', () => {
  if (!folk) return; const { C, people, out, joint, B } = folk, grown = people.filter(p => !p.it.child), cm = v => (v * 100).toFixed(1), KIND = Object.keys(B).map(n => /^(hand|thumb|index|mid|ring|pinky)/.test(n) ? 'hand' + n.at(-1) : /^(fore|elbow)/.test(n) ? 'fore' + n.at(-1) : '');
  let least = 9; for (const { it, id } of people) { const { P, bone, wgt, wp, idx } = it.data, kind = Array.from({ length: it.n }, (_, v) => { let w = -1, k = 0; for (let j = 0; j < 4; j++) if (wgt.array[v * 4 + j] > w) { w = wgt.array[v * 4 + j]; k = bone.array[v * 4 + j]; } return KIND[k]; }), at = n => [0, 1, 2].map(k => it.bind[B[n] * 3 + k]);
    for (const [n, l] of it.levels.slice(0, 3).entries()) { const used = new Set(); for (let j = 0; j < l.n; j++) used.add(wp.array[idx.array[l.i + j]]); for (const s of ['L', 'R']) { const w = at('hand' + s), m = at('mid1' + s), d = m.map((v, k) => v - w[k]), len = hypot(...d); let hand = -9, cuff = -9; for (const v of used) { if (kind[v] !== 'hand' + s && kind[v] !== 'fore' + s) continue; let t = 0; for (let c = 0; c < 3; c++) t += (it.lo[c] + P.array[v * 3 + c] / 65535 * it.span[c] - w[c]) * d[c] / len; if (kind[v][0] === 'h') hand = max(hand, t); else cuff = max(cuff, t); } least = min(least, hand - cuff); assert(hand - cuff > 0.10, `${id}, level ${n}: the ${s === 'L' ? 'left' : 'right'} hand reaches ${cm(hand - cuff)} cm beyond its sleeve`); } } }
  const arm = (it, s, to = v => v) => { const [a, e, w, m] = ['arm', 'fore', 'hand', 'mid1'].map(n => to(joint(it, B[n + s]))), palm = w.map((v, k) => v + (m[k] - v) * 0.75), far = (p, q) => hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), u = a.map((v, k) => v - e[k]), v = w.map((x, k) => x - e[k]); return { a, e, w, m, palm, bent: Math.acos(max(-1, min(1, u.reduce((q, x, k) => q + x * v[k], 0) / hypot(...u) / hypot(...v)))) * 180 / PI, beyond: far(a, palm) - far(a, e) }; };
  const bad = [], sum = { bent: 999, off: 0, beyond: 9, post: 9 }, look = (what, it, q, i, hold, free) => { const to = q ? tipped(q).to : undefined, h = arm(it, 'LR'[i], to), o = arm(it, 'RL'[i], to), off = hypot(h.palm[0] - hold[0], h.palm[2] - hold[2]), clear = q?.place === 'board' ? min(...[0.3, 0.6, 1].flatMap(t => [post(h.a.map((v, k) => v + (h.e[k] - v) * t)) - 0.045, post(h.e.map((v, k) => v + (h.w[k] - v) * t)) - (t < 1 ? 0.03 : 0.025) /* a wrist with the thumb up */]), post(h.m) - 0.015) : 9; sum.bent = min(sum.bent, h.bent); sum.off = max(sum.off, off); sum.beyond = min(sum.beyond, h.beyond);  sum.post = min(sum.post, clear);
    if (h.bent < 85) bad.push(`${what}: the elbow is folded to ${h.bent.toFixed(0)} degrees`); if (h.beyond < 0.10) bad.push(`${what}: the hand is only ${cm(h.beyond)} cm beyond the elbow`); if (off > 0.10) bad.push(`${what}: the palm is ${cm(off)} cm from what it holds`); if (q && (free ?? 'hang') === 'hang' && (o.bent < 95 || o.palm[1] > o.e[1] + 0.02)) bad.push(`${what}: the free arm does not hang`); if (clear < -0.004) bad.push(`${what}: the arm is ${cm(-clear)} cm inside a post`); };
  // Everybody at every place where one holds on, as a film puts them there
  for (const [n, r] of riders().standing.entries()) if (r.holds) for (const [i, v] of grown.entries()) { const p = C.addStanding({ variant: v.id, clip: r.pose, y: r.p[1], seed: 7 + i * 3, phase: i * 1.7 }), q = r; hang(C, out, p, q, i); for (const t of [101.3 + i * 2.3]) { C.still(p, t, out, 0); look(`${v.id} at ${q.place} ${n}`, p.v.it, q, p.hand, q.hold[0], p.on?.free); if (q.lane) for (const f of ['footL', 'toeL', 'footR', 'toeR']) { const x = joint(p.v.it, B[f])[0], e = q.lane[0] > 0 ? abs(x) : x; if (e < q.lane[0] - 0.045 || e > q.lane[1] + 0.045) bad.push(`${v.id} at ${q.place} ${n}: a foot beside the wood, at ${x.toFixed(2)}`); } } C.remove(p); }
  // The one picture of the pose that all of the city's traffic uses
  for (const [i, v] of grown.entries()) { const p = C.addStanding({ variant: v.id, clip: 'hold', x: 0, y: 0, z: 0, heading: PI, seed: 7 + i * 3, pole: HELD }); C.still(p, 1, out, 0); look(`${v.id} in the city`, p.v.it, null, p.hand, HELD); C.remove(p); }
  // The gripman's hands are on the lever, whoever has the job
  let grip = 0; for (const v of grown) { const p = C.addStanding({ variant: v.id, clip: 'grip', x: 0, y: 0.735, z: -1.725, heading: 0, seed: 98, on: { lever: 3 } }); for (const t of [102.4]) { C.still(p, t, out, 0); const l = leverAt(t, 3); for (const [s, at] of [['R', l.knob], ['L', l.low]]) { const { palm } = arm(p.v.it, s), d = hypot(...palm.map((x, k) => x - at[k])); grip = max(grip, d); if (d > 0.16) bad.push(`${v.id} as gripman: the ${s === 'L' ? 'left' : 'right'} hand is ${cm(d)} cm from the lever`); } } C.remove(p); }
  assert.equal(bad.length, 0, `${bad.length} hands are wrong: ${bad.slice(0, 12).join('; ')}`); say.push(`a hand for everybody: at least ${cm(least)} cm beyond the cuff, palms at most ${cm(sum.off)} cm from the middle of what they hold, elbows open to at least ${sum.bent.toFixed(0)} degrees, the other arm hangs`);
});

// ---- the cable car
let car = null;
await part('ways, cable car', () => {
  const src = fs.readFileSync(new URL('src/world/assets/cablecar/decals.js', ROOT), 'utf8'), names = new Set(); for (const m of src.matchAll(/decal\(([^,]+),/g)) try { names.add(Function('n', 'return ' + m[1].trim())(23)); } catch { /* not a name */ } preset([...names].map(k => [k, plates]));
  car = cab(23); const inside = flat(car.inside), body = flat(car.body), lever = a => ([x, y, z]) => [x + PIVOT[0], y * cos(a) - z * sin(a) + PIVOT[1], y * sin(a) + z * cos(a) + PIVOT[2]];
  for (const k of ['west', 'east']) { let a = air(THROUGH[k], { inside, body }); for (let t = 0; t < 14; t += 0.7) { const q = lever(leverAt(100 + t, 3).angle), b = air(THROUGH[k], { shaft: moved(flat(car.shaft), q), latch: moved(flat(car.latch), q) }, 0.5, 40); if (b.d < a.d) a = b; } assert(a.d >= 0.12, `${k}: ${a.d.toFixed(3)} m of air at ${a.at?.map(v => v.toFixed(2))} beside ${a.by}`); say.push(`${k} ${(a.d * 100).toFixed(1)} cm from the ${a.by}`); }
});

// ---- a vehicle of a film that cannot be built leaves nothing behind, and what has failed once is tried again. Helpers, engine and crowd only pretend here: what they are asked for goes wrong on purpose
await part('failures', async () => {
  const { skinOf } = await import('../src/world/assets/cars/belts.js'), box = () => pack(new THREE.BoxGeometry(0.1, 0.1, 0.1)), lod = () => ({ geo: box(), glass: box(), tris: 12 }), ways = riders(), helpers = []; let broken = null;
  const JOBS = { // what load.worker.js and close.worker.js answer
    car: a => a.down ? { ...ev, body: pack(ev.body.geometry()), glass: pack(ev.glass.geometry()), tyre: pack(ev.tyre) } : { whole: [0, 1, 2, 3].map(lod), left: [lod(), lod()], right: [lod(), lod()], parts: [0, 1, 2].map(() => ({ body: box(), glass: box(), wheel: box(), axles: [[0.78, 0.326, -1.26], [0.78, 0.326, 1.34]] })), lamps: null },
    cable: () => ({ near: { solid: box(), glass: box(), wheels: { geo: box(), radius: 0.28, at: [[0, 0.28, -3], [0, 0.28, 2]] }, seats: ways.seats, standing: ways.standing, length: 8.4, width: 2.44, height: 3.2 }, far: { solid: box(), glass: box() } }),
    cab: () => ({ ...Object.fromEntries(['body', 'inside', 'shaft', 'latch', 'pawl', 'gripman', 'conductor'].map(k => [k, box()])) }), sheet: () => ({ width: 1, height: 1 }), skins: ({ ids }) => Object.fromEntries(ids.map(id => [id, folk ? skinOf(folk.C.A.by[id].it) : { id }])),
  };
  class Helper {
    constructor(url) { this.own = /close\.worker/.test(url); helpers.push(this); } terminate() { this.dead = true; }
    postMessage({ id, job, args }) { queueMicrotask(() => { if (this.dead) return; if (broken === 'script' && this.own) { this.dumb = true; this.onerror?.({ message: 'it did not load' }); } if (this.dumb) return; const r = broken === job + (args.down ? 's' : '') ? null : JOBS[job](args); this.onmessage({ data: this.own ? r ? { id, r } : { id, error: `no ${job}` } : r ? { id, out: r } : { id, error: `no ${job}` } }); }); }
  }
  const was = globalThis.Worker; globalThis.Worker = Helper; const within10 = p => { let t; return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(new Error('it never answers')), 10000); })]).finally(() => clearTimeout(t)); };
  try {
    // One failure, then the next try: a script that did not load, a job that threw, a sheet that could not be drawn
    for (const [what, ask] of [['script', () => closeup.closeCab(23)], ['cab', () => closeup.closeCab(19)], ['sheet', () => closeup.closeSheet(9)], ['skins', () => closeup.skins(['Male_Adult_03', 'Female_Child_01'])]]) { broken = what; await assert.rejects(within10(ask()), /it did not load|no /, `${what} should have failed`); broken = null; try { assert(await within10(ask())); } catch (e) { assert.fail(`${what}: what has failed once can never be asked for again: ${e.message}`); } }
    // Building goes wrong half way
    const scene = () => new THREE.Scene(), gl = { SIGNALED: 1, fenceSync: () => 1, deleteSync() {}, flush() {}, getSyncParameter: () => 1, isContextLost: () => false }, engine = { opaque: scene(), casters: scene(), forward: scene(), sets: [], camera: new THREE.PerspectiveCamera(), view: {}, skyU: {}, sky: { haze: {}, env: { texture: null } }, shadows: { uniforms: {} }, nearby: {}, ambient: { uSH: { value: null } }, r: { compile: () => new Set(), properties: { get: () => ({}) }, getContext: () => gl } };
    const crowd = folk?.C ?? { riders: [], acts: null, more: () => new Promise(() => {}), remove(p) { this.riders.splice(this.riders.indexOf(p), 1); }, addPassenger(o) { if (o.variant === 'Nobody') throw new Error('no such person: Nobody'); const p = { ...o, v: { id: o.variant, it: {} }, b: { H: 1.7 }, lx: o.x, ly: o.y, lz: o.z }; this.riders.push(p); return p; } };
    const sf = { engine, clock: 100, groundAt: () => 0, dress: { people: crowd } }, there = () => ({ solid: engine.opaque.children.length, shade: engine.casters.children.length, glass: engine.forward.children.length, sets: engine.sets.length, people: crowd.riders.length, passes: Pass.all.size }), empty = there();
    for (const [what, o] of [['', { kind: 'ev', crew: { riders: 1, who: { driver: 'Nobody' } } }], ['', { kind: 'ev', crew: { riders: 1, empty: ['front'], who: { backR: 'Nobody' } } }], ['skins', { kind: 'ev', windows: 'front', seed: 9 }], ['', { kind: 'powell', number: 23, crew: { riders: 1, who: { boardL7: 'Nobody' } } }]]) {
      forget(); broken = what || null; await assert.rejects(within10(staged(sf, o)), /no such person: Nobody|no skins/); broken = null; assert.deepEqual(there(), empty, `a ${o.kind} that could not be built stays in the city`);
    }
    // And all of it goes with the vehicle
    let n = 0; for (const o of [{ kind: 'ev', windows: 'front', seed: 4 }, ...folk ? [{ kind: 'powell', number: 23, seed: 3, crew: { riders: 2 } }] : []]) { const v = await within10(staged(sf, o)); n += there().solid; assert(there().people >= 2 && there().solid > 9); v.remove(); assert.deepEqual(there(), empty, `a ${o.kind} that was removed stays in the city`); }
    // Models and sheets can be given back; whoever asks again gets new ones
    const a = await closeup.closeCab(23), t = await closeup.closeSheet(23); let gone = 0; for (const g of [a.body, a.inside, a.shaft, a.latch, a.pawl, a.gripman, a.conductor, t]) g.addEventListener('dispose', () => gone++); forget(); await Promise.resolve(); await new Promise(r => setTimeout(r)); assert.equal(gone, 8, 'models and sheets of the close level are given back'); const b = await within10(closeup.closeCab(23)); assert(b !== a && b.body !== a.body); forget();
    say.push(`${n} pieces of two vehicles come and go, and nothing stays when building fails`);
  } finally { globalThis.Worker = was; }
});

// ---- nothing twice in one plane
await part('planes', () => { const twice = []; for (const [k, g] of [['cabin', ev.inside], ['seat', ev.seat], ['wheel', ev.wheel], ['cable car', car.inside], ['lever', car.shaft], ['cap', car.gripman]]) { const L = doubled(flat(g)); if (L.length) twice.push(`${k} ${L.length}: ${L.slice(0, 6).map(p => p.join(' ')).join(' | ')}`); } assert.equal(twice.length, 0, `faces on top of another one in the same plane: ${twice.join('; ')}`); say.push('no two faces in one plane'); });

console.log(`Vehicles one can fly through: ${say.join('; ')}. ${((performance.now() - t0) / 1000).toFixed(1)} s (${Object.entries(took).map(([k, v]) => `${k} ${v}`).join(', ')})`);
