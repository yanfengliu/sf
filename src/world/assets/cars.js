// Everyday cars for the streets of Russian Hill: nine models without badges, each with four levels of detail and a paint colour per instance.
//
//   await prepareCars();                               // once; the helpers build everything (see ../models.js)
//   const models = carModels();                        // [{ name, length, width, height, wheelbase, share, lods, opts }]
//   new LodSet(engine, models[0].lods, [{ m, tint: pickPaint(Math.random()) }], models[0].opts);
//   carModels({ steer: CURBED })                       // the same cars parked on a hill with their front wheels turned
//
// Cars face -z with +x on their right, tyres on y = 0, origin at the centre of the footprint. Shapes live in cars/specs.js.
import * as THREE from 'three';
import { assetMaterial, mover, LodSet } from '../assets.js';
import { lettering } from './cars/parts.js';
import { carMaterial, floored } from './cars/live.js';
import { SPECS } from './cars/specs.js';
import { rects } from '../decals.js';
import { KIND } from '../kit.js';
import { work } from '../load.js';
import { whole } from '../flat.js';

// Paint colours by how often they turn up on Bay Area streets (weights add up to 100). `tint` is what LodSet and mover expect.
export const paints = [
  ['white', 18, 0.87, 0.875, 0.87, 0], ['charcoal', 9.5, 0.20, 0.21, 0.225, 2], ['dark blue', 4.5, 0.075, 0.13, 0.26, 4], ['red', 3.8, 0.50, 0.045, 0.05, 5], ['silver', 7, 0.67, 0.68, 0.69, 3], ['black', 19, 0.082, 0.084, 0.09, 1], ['champagne', 0.9, 0.60, 0.57, 0.50, 6], ['blue', 2.2, 0.08, 0.22, 0.47, 4],
  ['pearl white', 11.5, 0.86, 0.85, 0.82, 0], ['grey', 10, 0.36, 0.37, 0.385, 2], ['burgundy', 2.2, 0.24, 0.05, 0.07, 5], ['dark green', 1.3, 0.12, 0.20, 0.16, 6], ['blue black', 4.5, 0.085, 0.10, 0.14, 1], ['pale grey', 2.5, 0.52, 0.53, 0.53, 3], ['slate blue', 1.3, 0.34, 0.41, 0.49, 4], ['orange', 0.4, 0.72, 0.28, 0.06, 6], ['brown', 0.6, 0.24, 0.17, 0.13, 6], ['sage', 0.3, 0.42, 0.47, 0.41, 6], ['sand', 0.2, 0.56, 0.51, 0.41, 6], ['yellow', 0.3, 0.80, 0.60, 0.08, 6], ['pale teal', 0.2, 0.52, 0.66, 0.66, 6],
].map(([name, weight, r, g, b, family]) => ({ name, weight, tint: [r, g, b], family })); // family: what people would call the same colour (white, black, grey, silver, blue, red, anything else)
const total = paints.reduce((s, p) => s + p.weight, 0);
export function pickPaint(u) { let t = (u - Math.floor(u)) * total; for (const p of paints) if ((t -= p.weight) < 0) return p.tint; return paints[0].tint; }

// How common each model is, for filling a street. Vans are nearly always white.
const SHARE = { hatch: 0.14, sedan: 0.2, boxy: 0.07, liftback: 0.15, crossover: 0.2, suv: 0.1, pickup: 0.06, ev: 0.06, van: 0.02 };
export const CURBED = 1; // front wheels turned 24 degrees to the left; pass -CURBED for the right
const FAR = [22, 70, 250, 1200];
const spec = name => { const o = SPECS.find(s => s.name === name); if (!o) throw new Error(`no car called ${name}: ${SPECS.map(s => s.name).join(', ')}`); return o; };
const size = o => ({ name: o.name, length: o.L, width: o.W, height: o.H, wheelbase: o.wb, share: SHARE[o.name] });
export const carNames = SPECS.map(o => o.name), carSizes = SPECS.map(size); // known without building anything

// Every model is built once, by the helpers. Whoever needs cars waits for this first.
let made = null, asked = null;
export const prepareCars = () => asked ??= Promise.all(SPECS.map(o => { lettering(); return work('car', { name: o.name, rects: rects(/^car-plates/), curbed: 0.42 }); })).then(list => {
  const lod = l => ({ geo: whole(l.geo), glass: l.glass ? whole(l.glass) : undefined, tris: l.tris }); made = new Map(SPECS.map((o, i) => { const c = list[i], L = c.whole.map(lod), turned = q => [...q.map((l, k) => ({ ...lod(l), glass: L[k].glass })), L[2], L[3]]; return [o.name, { 0: L, 1: turned(c.left), '-1': turned(c.right), parts: c.parts.map(p => ({ body: whole(p.body), glass: whole(p.glass), wheel: whole(p.wheel), axles: p.axles })), lamps: c.lamps }]; }));
}).catch(e => { asked = null; throw e; }); // what failed is tried again by the next who asks
const model = name => { if (!made) throw new Error('await prepareCars() first'); spec(name); return made.get(name); };
// Its glass at a level, with the box in which carPane() darkens the road (live.js). own: another glass than that of the whole model.
export const onRoad = (name, lod, own = model(name)[0][lod].glass) => floored(spec(name), own, lod ? 1 : own === model(name)[0][0].glass ? 0 : 2);
// All models (or just `only: [names]`), ready for LodSet. Pieces that do not change with the steering are the same objects every time, so they reach the graphics card once.
export function carModels({ only = carNames, steer = 0, far = FAR } = {}) {
  return only.map(name => { const o = spec(name), mat = carMaterial(), L = model(name)[steer]; return { ...size(o), steer, opts: { shadowBias: 2.5, finer: true }, lods: far.map((f, k) => ({ ...L[k], glass: k < 3 ? onRoad(name, k) : undefined, mat, far: f })) }; });
}

// Its glass without the panes of some doors. A corner of such a pane says in aUv.x which door it belongs to (model.js); left is the side of whoever drives, -x.
const airy = new Map();
export function opened(name, g, open) {
  const key = name + open.join(); if (airy.has(key)) return airy.get(key); const P = g.attributes.position.array, U = g.attributes.aUv.array, I = g.index.array, keep = []; for (let i = 0; i < I.length; i += 3) { const v = I[i], door = Math.round(U[v * 4] / 4096); if (!door || !open.includes('fr'[door - 1] + (P[v * 3] < 0 ? 'l' : 'r'))) keep.push(I[i], I[i + 1], I[i + 2]); }
  const o = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(g.attributes)) o.setAttribute(k, a); o.setIndex(new THREE.BufferAttribute(I.constructor.from(keep), 1)); o.boundingSphere = g.boundingSphere; o.boundingBox = g.boundingBox; airy.set(key, o); return o;
}
// From level 1 on the panes are painted on the body. Where one is down there is a dull dark opening instead, in which no sky is mirrored: every piece of window that lies where level 0 has the pane of that door, and the seats that show through it.
const boxes = new WeakMap(), hollow = new WeakMap(), DULL = [240, 0, KIND.INTERIOR];
const doorsOf = g => { if (!boxes.has(g)) { const P = g.attributes.position.array, U = g.attributes.aUv.array, D = {}; for (const v of g.index.array) { const door = Math.round(U[v * 4] / 4096); if (!door) continue; const b = D['fr'[door - 1] + (P[v * 3] < 0 ? 'l' : 'r')] ??= [9, -9, 9, -9]; for (const k of [0, 1]) { const x = P[v * 3 + 2 - k]; b[k * 2] = Math.min(b[k * 2], x); b[k * 2 + 1] = Math.max(b[k * 2 + 1], x); } } boxes.set(g, D); } return boxes.get(g); };
export function gaping(name, g, open, glass = model(name).parts[0].glass) {
  const K = hollow.get(g) ?? hollow.set(g, new Map()).get(g), key = open.join(); if (K.has(key)) return K.get(key); const P = g.attributes.position.array, I = g.index.array, M = g.attributes.aMat.array.slice(), C = g.attributes.aCol.array.slice(), up = new Map(), root = v => { while (up.get(v) !== v) v = up.get(v); return v; }, parts = new Map();
  for (let i = 0; i < I.length; i += 3) { const t = [I[i], I[i + 1], I[i + 2]]; if (t.some(v => M[v * 4 + 2] !== KIND.GLASS)) continue; for (const v of t) if (!up.has(v)) up.set(v, v); up.set(root(t[1]), root(t[0])); up.set(root(t[2]), root(t[0])); } for (const v of up.keys()) { const r = root(v); (parts.get(r) ?? parts.set(r, []).get(r)).push(v); }
  const D = doorsOf(glass), over = (a0, a1, b0, b1) => Math.max(0, Math.min(a1, b1) - Math.max(a0, b0)); for (const L of parts.values()) { const y = L.map(v => P[v * 3 + 1]), z = L.map(v => P[v * 3 + 2]), a = [Math.min(...z), Math.max(...z), Math.min(...y), Math.max(...y)], side = P[L[0] * 3] < 0 ? 'l' : 'r'; if (open.some(k => { const b = D[k]; return b && k[1] === side && over(a[0], a[1], b[0], b[1]) * over(a[2], a[3], b[2], b[3]) > 0.7 * (a[1] - a[0]) * (a[3] - a[2]); })) for (const v of L) { M.set(DULL, v * 4); for (let k = 0; k < 3; k++) C[v * 4 + k] *= 0.7; } }
  const o = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(g.attributes)) o.setAttribute(k, a); for (const [k, a] of [['aMat', M], ['aCol', C]]) { const w = g.attributes[k]; o.setAttribute(k, new THREE.BufferAttribute(a, w.itemSize, w.normalized)); } o.setIndex(g.index); o.boundingSphere = g.boundingSphere; o.boundingBox = g.boundingBox; K.set(key, o); return o;
}
// One car in pieces for traffic: the body with its glass, one wheel, and where the four wheels sit. The wheel's axle runs along x with its face towards +x.
// open: the panes that are down, of 'fl', 'fr', 'rl', 'rr': the glass of level 0 has none there, and the door has a real opening; the body of the other levels has a dark one. aired() says who drives like that.
export function carParts(name, { lod = 0, open = null } = {}) {
  const o = spec(name), b = { ...model(name).parts[Math.min(2, lod)] }; if (open?.length) { if (lod) b.body = gaping(name, b.body, open); else b.glass = opened(name, b.glass, open); } return { ...size(o), ...b, radius: o.tyre.R, wheels: b.axles.flatMap(([x, R, z]) => [1, -1].map(side => ({ x: side * x, y: R, z, side, front: z < 0 }))) };
}
// Which windows are down in a car with this seed (0 to 1), at this hour of this day: null, or a list for carParts. One driver in seven on a warm afternoon in September, hardly anybody on a winter morning; the same car always answers the same.
const mild = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export const AIRED = [['fl'], ['fl', 'fr']];
export function aired(seed, { hour = 14, day = 250 } = {}) { const warm = mild(9, 13, hour) * (1 - mild(17.5, 21, hour)) * (0.25 + 0.75 * mild(-0.4, 0.8, Math.cos((day - 255) / 365 * 2 * Math.PI))), u = (seed * 61.803 + 0.137) % 1; return u < 0.105 * warm ? AIRED[0] : u < 0.145 * warm ? AIRED[1] : null; }
// Its tyres: radius, radius of the rim, half the width.
export const tyreOf = name => { const t = spec(name).tyre; return [t.R, t.rim, t.w / 2]; };
// Where its lamps are, once prepareCars() is through: { front, rear }, each [[x, y, z, radius]] for the right side; the left side mirrors them.
export const carLamps = name => made?.get(name)?.lamps ?? null;
const _a = new THREE.Matrix4(), _r = new THREE.Matrix4();
// Matrix of one wheel on a car standing at M: `roll` is the distance driven in metres, `steer` the front wheel angle (positive = left).
export function wheelMatrix(M, w, radius, roll = 0, steer = 0, out = new THREE.Matrix4()) {
  _a.makeRotationY((w.side < 0 ? Math.PI : 0) + (w.front ? steer : 0)).setPosition(w.x, w.y, w.z); _r.makeRotationX((-roll / radius * w.side) % (Math.PI * 2)); return out.multiplyMatrices(M, _a).multiply(_r);
}
// ---------------------------------------------------------------- review stage
export async function stage(sf, engine) {
  const t0 = performance.now(); await prepareCars(); const M = carModels(), H = carModels({ steer: -CURBED }); console.log(`[sf] cars: nine models in ${Math.round(performance.now() - t0)} ms`);
  console.log('[sf] triangles', M.map(m => `${m.name} ${m.lods.map(l => l.tris).join('/')}`).join('  '));
  const V = sf.views = {}, inst = M.map(() => [[], []]), place = (i, x, z, turn, tint, curbed = 0) => inst[i][curbed].push({ m: new THREE.Matrix4().makeRotationY(turn).setPosition(x, 0, z), tint }), P = n => paints.find(p => p.name === n).tint;
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, order = [0, 1, 2, 3, 4, 5, 6, 7, 8], first = ['silver', 'white', 'dark blue', 'slate blue', 'blue', 'red', 'white', 'pale teal', 'white'], second = ['red', 'black', 'champagne', 'pearl white', 'charcoal', 'black', 'grey', 'white', 'white'], X = [];
  const row = (seq, z, turn, tints, x) => { for (const i of seq) { x += M[i].length / 2; place(i, x, z, turn, tints(i), z < 0 && X.length % 3 === 1 ? 1 : 0); if (z < 0 && X.length < 9) X.push(x); x += M[i].length / 2 + 0.75 + rnd() * 0.9; } return x; }, any = () => { let u = rnd(); for (let i = 0; i < 9; i++) if ((u -= M[i].share) < 0) return i; return 1; };
  let x = row(order, -1.32, Math.PI / 2, i => P(first[i]), -28); while (x < 320) x = row([any()], -1.32, Math.PI / 2, i => i === 8 ? P('white') : pickPaint(rnd()), x); // near kerb, facing -x
  x = row([4, 1, 7, 0, 5, 3, 2, 6, 8], 8.6, -Math.PI / 2, i => P(second[i]), -28); while (x < 320) x = row([any()], 8.6, -Math.PI / 2, i => i === 8 ? P('white') : pickPaint(rnd()), x);
  M.forEach((m, i) => { if (inst[i][0].length) new LodSet(engine, m.lods, inst[i][0], m.opts); if (inst[i][1].length) new LodSet(engine, H[i].lods, inst[i][1], m.opts); });
  const x0 = X[0], xm = X[4]; V.stand3 = { at: [X[1] - 2.2, 2.9], h: 1.62, look: [X[1] + 0.4, 0.72, -1.3], fov: 58 }; V.front34 = { at: [X[0] - 5.6, 3.4], h: 1.6, look: [X[0] + 1.2, 0.66, -1.2], fov: 46 }; V.rear34 = { at: [X[4] + 6.2, 3.6], h: 1.6, look: [X[4] - 0.6, 0.7, -1.2], fov: 46 }; V.low = { at: [X[3] - 5.2, 1.2], h: 0.42, look: [X[3], 0.62, -1.3], fov: 42 };
  V.above = { at: [xm - 6, 9], h: 15, look: [xm, 0, -0.5], fov: 48 }; V.row40 = { at: [x0 - 34, 2.4], h: 1.65, look: [x0 + 30, 0.8, 0.4], fov: 26 }; V.row10 = { at: [x0 - 9, 2.6], h: 1.65, look: [x0 + 14, 0.7, 0.6], fov: 50 }; V.side = { at: [(X[1] + X[2]) / 2, 34], h: 1.1, look: [(X[1] + X[2]) / 2, 0.75, -1.3], fov: 17 }; V.across = { at: [X[3], -3.6], h: 1.65, look: [X[3] + 5, 0.8, 8.6], fov: 55 };
  M.forEach((m, i) => { const e = m.length / 4.6, h = m.height; V[m.name] = { at: [X[i] - 4.1 * e, -1.32 + 4.2 * e], h: 1.62, look: [X[i], h * 0.45, -1.32], fov: 42 }; V[m.name + 'Rear'] = { at: [X[i] + 4.1 * e, -1.32 + 4.2 * e], h: 1.62, look: [X[i], h * 0.47, -1.32], fov: 42 }; V[m.name + 'Side'] = { at: [X[i], 34], h: 1.0, look: [X[i], h / 2, -1.32], fov: 9.4 }; });
  // For checking: sf.bench(level) puts one car of each model in a line away from the street, all drawn at that level (x = 40 i, z = 1000, front towards -x).
  let shown = []; sf.bench = (lod = 0, names = first) => { shown.forEach(o => { o.visible = false; }); shown = M.map((m, i) => { const l = m.lods[lod], o = mover(engine, l.geo, { glass: l.glass, tint: P(names[i]) }); o.setMatrix(new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(i * 40, 0, 1000), 0); return o; }); return M.map(m => m.lods[lod].tris); };
}
