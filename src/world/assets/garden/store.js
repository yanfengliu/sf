// One store per engine: builds each model the first time it is asked for, collects instances from every bed, hedge and climber, and hands them to the renderer in as few sets as possible.
import * as THREE from 'three';
import { assetMaterial } from '../../assets.js';
import { gather } from '../../../engine/batch.js';
import { develop, gardenSheet } from './sheet.js';
import { before, gardenMaterial } from './veg.js';
import { GardenSet, Planting, aim, share, within } from './sets.js';
import { hydrangeaLods } from './hydrangea.js';
import { ivyParts, hedgeParts } from './hedge.js';
import { litter, lawnPatch } from './ground.js';
import { POTS } from './pots.js';
import * as P from './plants.js';

export const HYD = [{ shoots: 62, heads: 27, R: 0.52, H: 0.84, cap: 1.16 }, { shoots: 58, heads: 17, R: 0.50, H: 0.74, cap: 1.00, spring: 3, old: 0.16 }, { shoots: 44, heads: 3, R: 0.46, H: 0.72, cap: 0.9, upright: 0.85, spring: 7 }, { shoots: 60, heads: 23, R: 0.50, H: 1.02, cap: 1.10, upright: 0.7, spring: 2, old: 0.2 }]; // full, half, leafy, tall. old: how far the flowers of a bush have faded
const wood = [[0.105, 0.090, 0.070], [0.075, 0.058, 0.042]], BLOOM = { stem: [[0.105, 0.160, 0.055], [0.150, 0.112, 0.070]], mass: 0.4, turn: 0.04 }, MATS = { bloom: BLOOM, bush: { ...BLOOM, near: true, soil: 1 }, rose: { stem: [[0.075, 0.090, 0.030], [0.095, 0.070, 0.045]], hue: 0.14, mass: 0.5 }, leaf: { stem: wood, tinted: true, hue: 0.15, soft: 0.42, mass: 0.7 }, shiny: { stem: wood, tinted: true, hue: 0.13, soft: 0.38, rough: 0.80, mass: 0.6 }, strap: { stem: [[0.080, 0.100, 0.034], [0.13, 0.10, 0.05]], tinted: true, hue: 0.17, rough: 0.82 }, hedge: { stem: wood, tinted: true, hue: 0.15, soft: 0.24, wind: 0.22, rough: 0.97, patchy: 0.30, trans: 0.5 }, ivy: { stem: wood, tinted: true, hue: 0.13, soft: 0.30, rough: 0.85, wind: 0.35, patchy: 0.25, trans: 0.6 }, turf: { tinted: true, hue: 0.17, rough: 0.9, patchy: 0.22 }, climb: { stem: [[0.15, 0.125, 0.095], [0.085, 0.075, 0.040]], hue: 0.12, soft: 0.45, fade: 0.12 }, fat: { stem: wood, tinted: true, hue: 0.10, rough: 0.42, trans: 0.4, wind: 0.2 }, dead: { stem: wood, tinted: true, hue: 0.12, rough: 0.8, trans: 0.3, wind: 0 }, twigs: { stem: [[0.34, 0.27, 0.19], [0.23, 0.17, 0.115]] }, shoot: { stem: [[0.30, 0.17, 0.14], [0.24, 0.27, 0.11]], tinted: true, hue: 0.15, soft: 0.42, mass: 0.7 } };
// name: [material, switch distances, builder returning meshes near to far (or a list of variants), radius, height]
const M3 = [15, 50, 200], MODELS = {
  hydrangea: ['bush', [4.5, 15, 50, 190, 340], A => HYD.map((o, i) => { const h = hydrangeaLods(A, o, 4 + i * 9); return [h.g0, h.g1, h.g2, h.g3, h.g4]; }), 0.58, 0.95],
  rose: ['rose', M3, A => [P.rose(A)], 0.45, 0.95], lavender: ['strap', M3, A => [P.lavender(A)], 0.36, 0.55], agapanthus: ['strap', M3, A => [P.agapanthus(A), P.agapanthus(A, 34, 0.35)], 0.42, 0.85], fern: ['leaf', M3, A => [P.fern(A)], 0.46, 0.45], flax: ['strap', M3, A => [P.flax(A)], 0.62, 0.95], strappy: ['strap', M3, A => [P.flax(A, 38, { cell: 'st0', L: 0.52, W: 0.017, n: 60, stiff: 0.2 })], 0.36, 0.42], grass: ['leaf', M3, A => [P.grass(A)], 0.30, 0.55],
  weeds: ['leaf', [15, 45, 90], A => [P.carpets.weeds(A)], 0.26, 0.09], ivy: ['leaf', M3, A => [P.carpets.ivy(A)], 0.5, 0.2], vinca: ['leaf', M3, A => [P.carpets.vinca(A)], 0.5, 0.24], fig: ['leaf', M3, A => [P.carpets.fig(A)], 0.5, 0.06], ivyWall: ['leaf', M3, A => [P.carpets.ivyWall(A)], 0.5, 0.15], ivyRun: ['shoot', [12, 40, 120], A => [P.ivyRun(A), P.ivyRun(A, 59, { reach: 0.42, rise: 0.50, fall: 0.48, n: 9 }), P.ivyRun(A, 60, { reach: 0.16, rise: 0.46, fall: 0.10, n: 9 })], 0.6, 0.35], jasmineWall: ['leaf', M3, A => [P.carpets.jasmineWall(A)], 0.5, 0.2], stars: ['bloom', [12, 40, 120], A => [P.stars(A), P.stars(A, 58)], 0.5, 0.25],
  bougainvillea: ['climb', [12, 48, 260], A => [P.bougainvillea(A), P.bougainvillea(A, 64), P.bougainvillea(A, 67, true)], 0.5, 0.5], bracts: ['climb', [10, 90], A => [P.fallen(A)], 0.6, 0.03], litter: ['dead', [45], A => [[litter(A)], [litter(A, 84, 9)]], 0.6, 0.05], lawn0: ['turf', [5, 13], A => [lawnPatch(A, 0.5)], 0.3, 0.05], lawn1: ['turf', [5, 13], A => [lawnPatch(A, 0.25)], 0.16, 0.05], lawn2: ['turf', [5, 13], A => [lawnPatch(A, 0.125)], 0.09, 0.05],
  ...Object.fromEntries(Object.entries(P.shrubs).map(([k, f], i) => [k, [k === 'laurel' || k === 'pittosporum' || k === 'photinia' ? 'shiny' : 'leaf', M3, A => [f(A)], [0.66, 0.74, 0.54, 0.55, 0.62, 0.6][i], [1.35, 1.1, 1.15, 0.72, 1.55, 0.62][i]]])),
  agave: ['fat', M3, A => [P.agave(A)], 0.32, 0.36], echeveria: ['fat', [8, 25, 90], A => [P.echeveria(A)], 0.16, 0.08], aeonium: ['fat', [10, 35, 120], A => [P.echeveria(A, 75, { heads: 9, R: 0.085, spread: 0.17, h: 0.17 })], 0.24, 0.26],
  ball: ['hedge', [4.2, 12, 40, 160], A => [P.topiary(A, 91)], 0.24, 0.46], cone: ['hedge', [4.2, 12, 40, 160], A => [P.topiary(A, 92, { shape: 'cone', R: 0.21, H: 0.78 })], 0.24, 0.80], standard: ['hedge', [4.2, 12, 40, 160], A => [P.topiary(A, 93, { stem: 0.50 })], 0.24, 0.96],
  hedgeSide: ['hedge', [4.2, 13, 34], A => parts(A).side], hedgeWorn: ['hedge', [4.2, 13, 34], A => parts(A).worn], hedgeTop: ['hedge', [4.2, 13, 34], A => parts(A).top], hedgeLegs: ['hedge', [9, 26], A => parts(A).legs], ivySide: ['ivy', [6, 20, 70], A => ivyParts(A).side], ivyTop: ['ivy', [6, 20, 70], A => ivyParts(A).top],
  ...Object.fromEntries(Object.entries(POTS).map(([k, p]) => ['pot:' + k, ['pot', [10, 32, 110], () => [p.make()], 0.2, p.soil]])),
};
const partsOf = new WeakMap(), parts = A => { let p = partsOf.get(A); if (!p) partsOf.set(A, p = hedgeParts(A)); return p; };

export class Store {
  constructor(engine) {
    this.engine = engine; this.built = {}; this.mats = {}; this.queue = new Map(); this.sets = []; this.ms = 0; this.fresh = []; this.done = []; this.flowers = []; this.blooms = []; (engine.sets ??= []).push(this);
  }
  get sheet() { return gardenSheet(this.engine); }
  mat(k) { return this.mats[k] ??= k === 'pot' ? assetMaterial({ instanced: true }) : gardenMaterial(this.sheet, MATS[k]); }
  // Meshes of one model, for use with any LodSet: a list of variants, each { lods, radius, height, tris }.
  model(name) {
    return this.built[name] ??= (() => { const d = MODELS[name]; if (!d) throw new Error('no garden model called ' + name + '. There is: ' + Object.keys(MODELS).join(', ')); const t = performance.now(), mat = this.mat(d[0]), out = d[2](d[0] === 'pot' ? null : this.sheet).map(v => { const geo = v.map(g => share(g.build ? g.build() : g)); return { lods: geo.map((g, i) => ({ geo: g, mat, far: d[1][i], ...(name === 'hydrangea' && i === 0 ? { shadow: false } : {}) })), radius: d[3], height: d[4], tris: geo.map(g => g.index.count / 3), flowers: v[0].flowers }; }); this.ms += performance.now() - t; return out; })();
  }
  // Everything placed in one go is built together as soon as the caller is done, early enough for engine.compile() to prepare the shaders before the first frame.
  put(name, m, tint = [1, 1, 1], variant = 0) { if (!MODELS[name]) throw new Error('no garden model called ' + name); if (!this.queue.size) queueMicrotask(() => this.flush()); let q = this.queue.get(name); if (!q) this.queue.set(name, q = []); (q[variant] ??= []).push({ m, tint }); }
  // A mesh of its own (hedge bodies, soil, limbs), drawn as a set of one so that it is culled and lit like the rest.
  solo(geo, mat, far = 400, shadow = true) { if (!mat.main.uniforms.tCopy) return gather(this.engine, mat, share(geo), { shadow, name: 'beds' }); this.fresh.push(new GardenSet([{ geo: share(geo), mat, far }], [{ m: new THREE.Matrix4(), tint: [1, 1, 1] }], { casts: shadow ? 3 : 0, stay: 4000 })); }
  headsOf(v) { return hydrangeaLods.last[v].S.filter(s => s.head).map(s => ({ p: s.p, d: s.d, age: s.head.age, r: s.head.r })); }
  flush() {
    if (!this.queue.size && !this.fresh.length) return; const t = performance.now(), Q = this.queue; this.queue = new Map(); for (const [name, list] of Q) this.model(name).forEach((v, i) => { if (list[i]?.length) { const h = v.height ?? 0, s = new GardenSet(v.lods, list[i], { shadowBias: 1.25, shadowFar: 320, casts: h > 0.4 ? 3 : h > 0.28 ? 2 : 1, stay: /^hedge|^lawn|^litter|^bracts/.test(name) ? 0 : 4000, fade: /^lawn|^litter|^bracts/.test(name) ? 0.45 : 0.12 }); s.name = name; this.fresh.push(s); if (name === 'hydrangea') for (const { m, tint } of list[i]) this.flowers.push({ m: m.elements, tint, variant: i }); else if (v.flowers) for (const { m } of list[i]) this.blooms.push({ name, m: m.elements, variant: i, flowers: v.flowers }); /* for the bees and the dew, see small.js and small/town.js */ } });
    this.sets.push(...this.fresh); this.done.push(new Planting(this.engine, this.fresh)); this.fresh = []; this.ms += performance.now() - t;
  }
  main(cam) { this.flush(); develop(this.engine); before(cam); aim(cam); within(null); for (const p of this.done) p.main(cam); }
  // One cascade of the sun's shadow map. What the finer cascade before it already covers is left out, and the last one is too coarse to see a garden.
  shadow(cam, eye) { this.flush(); develop(this.engine); const { cams, radii } = this.engine.shadows, c = cams.indexOf(cam); aim(cam); within(c && c < 3 ? cams[c - 1] : null, 0.8 * radii[c - 1]); for (const p of this.done) p.shadow(c, eye, [0, 17, 55][c]); }
}
export const NAMES = Object.keys(MODELS).filter(n => !/^hedge|^lawn|^bracts|Wall$/.test(n)), sizeOf = n => ({ radius: MODELS[n][3], height: MODELS[n][4], variants: n === 'hydrangea' ? HYD.length : ({ agapanthus: 2, bougainvillea: 2, litter: 2 })[n] ?? 1 });
const stores = new WeakMap(); export const store = engine => { let s = stores.get(engine); if (!s) stores.set(engine, s = new Store(engine)); return s; };
