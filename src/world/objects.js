// Things that stand still on the streets: parked cars, lamps, signs, hydrants, utility poles with their wires, bins, benches, letterboxes and handrails.
// Where each one stands comes from public/world/dress.bin (tools/bake/dress.mjs). This file turns the list into instances, and tells the selection what they are.
import * as THREE from 'three';
import { load } from './load.js';
import { LodSet } from './assets.js';
import { prepareCars, carModels, carSizes, paints, CURBED } from './assets/cars.js';
import { furnitureFor, handrails } from './assets/furniture.js';

let list; export const placed = () => list ??= load('dress.bin').then(([d]) => d.list);
const E = new THREE.Euler(0, 0, 0, 'YXZ'), Q = new THREE.Quaternion(), P = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1);
export const pose = (x, y, z, yaw = 0, pitch = 0, roll = 0) => new THREE.Matrix4().compose(P.set(x, y, z), Q.setFromEuler(E.set(pitch, yaw, roll)), ONE);
const WHITE = [1, 1, 1], total = paints.reduce((a, p) => a + p.weight, 0); export const paintOf = u => { let t = (u - Math.floor(u)) * total; for (const p of paints) if ((t -= p.weight) < 0) return p; return paints[0]; };

// ---- what can be picked: small things in a grid of 4 m cells
export class Things {
  constructor(sf) { this.sf = sf; this.cells = new Map(); }
  add(o) { const k = Math.floor(o.x / 4) * 65536 + Math.floor(o.z / 4); if (!this.cells.has(k)) this.cells.set(k, []); this.cells.get(k).push(o); return o; }
  // The thing whose volume holds the point; the point may lie a little inside the surface that was hit.
  find = (p, ray) => {
    let best = null, bs = 1e9; const X = p.x + ray.x * 0.02, Z = p.z + ray.z * 0.02, i = Math.floor(X / 4), k = Math.floor(Z / 4);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const o of this.cells.get((i + a) * 65536 + k + b) || []) { if (p.y < o.y0 - 0.15 || p.y > o.y1 + 0.15) continue; const d = o.box ? within(o, X, Z, 0.12) : Math.hypot(X - o.x, Z - o.z) < o.r + 0.12; if (d && o.r < bs) { bs = o.r; best = o; } }
    return best && describe(best, this.sf);
  };
}
// Rise of the ground per metre along x and z.
export const tilt = (sf, x, z, r = 0.7) => [(sf.groundAt(x + r, z) - sf.groundAt(x - r, z)) / (2 * r), (sf.groundAt(x, z + r) - sf.groundAt(x, z - r)) / (2 * r)];
const within = (o, x, z, m) => { const [yaw, w, l] = o.box, c = Math.cos(yaw), s = Math.sin(yaw), dx = x - o.x, dz = z - o.z; return Math.abs(dx * c - dz * s) < w / 2 + m && Math.abs(dx * s + dz * c) < l / 2 + m; };
export const corners = (x, z, yaw, w, l, m = 0.06) => { const c = Math.cos(yaw), s = Math.sin(yaw); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { const u = a * (w / 2 + m), v = b * (l / 2 + m); return [x + u * c + v * s, z - u * s + v * c]; }); };
const describe = (o, sf) => { const [title, text] = o.name(), g = o.slope ?? (sf ? tilt(sf, o.x, o.z) : [0, 0]); return { title, text, ...(/^Parked/.test(title) ? { parked: [o.x, o.z] } : {}), top: [o.x, o.y1 + 0.3, o.z], y0: (o.base ?? o.y0) + 0.05, slope: [g[0], g[1], o.x, o.z], y1: o.y1 + 0.05, near: 0.2, ...(o.box ? { ring: { p: corners(o.x, o.z, ...o.box), grow: [0, 0, 0, 0] } } : { round: [o.x, o.z, o.r + 0.1] }) }; };

// The plane a car stands on, from the way it is turned: nose up by pitch, right side up by roll.
export const lean = (yaw, pitch, roll) => { const c = Math.cos(yaw), s = Math.sin(yaw), f = Math.tan(pitch), r = Math.tan(roll); return [-s * f + c * r, -c * f - s * r]; };

// ---- parked cars
export const CAR = { hatch: 'hatchback', sedan: 'sedan', boxy: 'older sedan', liftback: 'hybrid', crossover: 'crossover', suv: 'SUV', pickup: 'pickup', ev: 'electric car', van: 'van' }; const cap = s => s[0].toUpperCase() + s.slice(1);
export async function cars(sf, engine) {
  const [D] = await Promise.all([placed(), prepareCars()]), groups = new Map(), white = paints[0], near = (x, z) => x > -250 && x < 380 && z > -380 && z < 220;
  for (const [m, x, y, z, yaw, pitch, roll, u, steer] of D.cars) {
    const name = D.models[m], size = carSizes[m], paint = name === 'van' ? white : paintOf(u), k = name + ':' + (near(x, z) ? steer : 0); if (!groups.has(k)) groups.set(k, []); groups.get(k).push({ m: pose(x, y, z, yaw, pitch, roll), tint: paint.tint });
    sf.things.add({ x, z, r: size.length / 2, box: [yaw, size.width, size.length], y0: y - 0.25 * size.wheelbase * Math.abs(Math.tan(pitch)), base: y, slope: lean(yaw, pitch, roll), y1: y + size.height + 0.2, name: () => [`Parked ${CAR[name]}`, cap(paint.name)] });
  }
  const sets = []; for (const [k, inst] of groups) { const [name, steer] = k.split(':'), M = carModels({ only: [name], steer: +steer * CURBED })[0]; sets.push(new LodSet(engine, M.lods, inst, M.opts)); } return { n: D.cars.length, sets };
}

// ---- lamps, signs, hydrants, bins, benches
const LABEL = { hydrant: 'Fire hydrant', light: 'Street light', litter: 'Trash can', letterbox: 'Mailbox', bench: 'Bench', bollard: 'Bollard', pole: 'Utility pole', cart_black: 'Trash cart', cart_blue: 'Recycling cart', cart_green: 'Compost cart' };
const SIGN = { STOP: 'Stop', ALL_WAY: 'all way', CROSS_TRAFFIC: 'cross traffic does not stop', DO_NOT_ENTER: 'Do not enter', ONE_WAY_L: 'One way', ONE_WAY_R: 'One way', NO_LEFT: 'No left turn', NO_RIGHT: 'No right turn', RESIDENTS_ONLY_TURN: 'except residents of the 1000 block', PERMIT_A: '2-hour parking except A permits', PERMIT_A_WEEK: '2-hour weekday parking except A permits', PARK_90: 'Park at 90 degrees', PARK_SMART: 'Park smart', NO_PARKING: 'No parking', NO_STOPPING: 'No stopping', CABLE_CAR_STOP: 'Cable car stop', TOUR_BUS: 'No tour buses', NO_TRUCKS: 'No trucks over 3 tons', TWO_WAY: 'Two-way traffic', PED: 'Pedestrian crossing', ARROW_DOWN: '', MIRROR: 'Traffic mirror', SCHOOL_BUS: 'School buses only', NO_SKATE: 'No skateboards', NO_BLOCK: 'Do not block intersection', WINDING_5: 'Winding road, 5 mph', WELCOME: 'Welcome', KEEP_CLEAR: 'Keep clear', NO_PED: 'No pedestrian crossing', NEIGHBOR_WATCH: 'Neighborhood watch', DEAD_END: 'Dead end', CREST: 'Crest', CROOKED: 'Crooked street' };
const wording = keys => keys.map(k => k.startsWith('SWEEP') ? 'No parking, street cleaning' : SIGN[k] ?? k.replace(/_/g, ' ').toLowerCase()).filter(Boolean).map((s, i) => i ? s : cap(s)).join('\n');
const HANG = 2.75; export const poleKind = (i, li, n) => i === 0 || i === n - 1 ? 'pole_guy' : (i * 7 + li * 3) % 5 === 1 ? 'pole_transformer' : (i * 7 + li * 3) % 5 === 3 ? 'pole_light' : 'pole_plain';
// What a sign is made of: street names stand on a post of their own, with further blades across them; the others hang on a lamp post or have a post.
const signSets = o => o.n ? o.n.map(([key, , block], i) => o.l ? ['blade:' + key + o.l + o.up, { code: key, mount: 'pole', on: [o.l, o.up], block }] : i ? ['blade:' + key, { code: key, mount: 'pole' }] : ['name:' + key, { code: key, clear: 2.7 }]) : [o.l ? ['on:' + o.l + (o.up ?? '') + o.k.join('+'), { code: o.k, mount: 'pole', on: [o.l, o.up ?? HANG] }] : ['post:' + o.k.join('+'), { code: o.k, clear: o.k.length > 2 ? 1.9 : 2.1 }]];
// The helpers can start on the models as soon as the list is there.
const polesOf = (l, li) => l.poles.map((p, i) => ({ p: p.slice(0, 3), r: p[3], item: poleKind(i, li, l.poles.length) }));
let rails; export const prepareRails = list => rails ??= handrails(list.filter(r => r.p.length > 3).map(r => r.p));
let made; export const prepareObjects = () => made ??= placed().then(D => { const kinds = new Set(Object.keys(D.things)); D.poles.forEach((l, li) => l.poles.forEach((_, i) => kinds.add(poleKind(i, li, l.poles.length)))); return furnitureFor({ things: [...kinds], signs: Object.fromEntries(D.signs.flatMap(signSets)), lines: D.poles.map((l, li) => ({ poles: polesOf(l, li), drops: D.drops.filter(d => d[0] === li).map(d => ({ pole: d[1], to: [d[2], d[3], d[4]] })), seed: li * 9 + 5 })) }); });
export async function objects(sf, engine) {
  const [D, { things: F, signs: G, wires }, rail] = await Promise.all([placed(), prepareObjects(), prepareRails(sf.info.rails)]), out = {}; const street = (x, z) => { let b = '', bd = 14; for (const s of sf.info.streets) if (s.name) for (let i = 1; i < s.p.length; i++) { const [ax, az] = s.p[i - 1], dx = s.p[i][0] - ax, dz = s.p[i][1] - az, t = THREE.MathUtils.clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1), d = Math.hypot(x - ax - dx * t, z - az - dz * t); if (d < bd) { bd = d; b = s.name; } } return b; };
  // Each of them can be taken away for a film and put back: posts = [{ x, z, gone(whether) }]
  out.posts = []; const row = (lods, inst) => { const set = new LodSet(engine, lods, inst, {}); inst.forEach(({ m }, i) => { const [x, y, z] = m.elements.slice(12, 15); out.posts.push({ x, z, gone: v => set.set(i, v ? new THREE.Matrix4().makeScale(0, 0, 0).setPosition(x, y, z) : m) }); }); };
  const stand = (name, inst, label) => { const it = F[name]; if (!it) throw new Error('no such item: ' + name); row(it.lods, inst.map(p => ({ m: pose(...p), tint: WHITE }))); if (label) for (const p of inst) sf.things.add({ x: p[0], z: p[2], r: Math.min(it.radius || 0.4, /light|pole/.test(name) ? 0.35 : 1), y0: p[1] + 0.03, y1: p[1] + (it.height || 1), name: () => label(p) }); return it; };
  for (const [name, inst] of Object.entries(D.things)) { const k = Object.keys(LABEL).find(k => name.startsWith(k)); stand(name, inst, k ? p => [LABEL[k], street(p[0], p[2])] : p => ['Street sign', street(p[0], p[2])]); }
  // signs: one set per different stack of plates
  const stacks = new Map(), add = (k, p) => { if (!stacks.has(k)) stacks.set(k, []); stacks.get(k).push({ m: pose(...p), tint: WHITE }); };
  for (const o of D.signs) {
    const [x, y, z, yaw] = o.p, S = signSets(o);
    if (o.n) { o.n.forEach(([, turn], i) => add(S[i][0], [x, o.up ? y + o.up : i ? y + 2.59 : y, z, turn])); sf.things.add({ x, z, r: 0.5, y0: y + (o.up ? o.up - 0.3 : 0.03), y1: y + (o.up ? o.up + 0.3 : 3.1), name: () => ['Street name sign', o.n.map(a => cap(a[0].slice(5))).join(' and ')] }); continue; }
    add(S[0][0], [x, o.l ? y + (o.up ?? HANG) : y, z, yaw]);
    sf.things.add({ x, z, r: 0.34, y0: y + (o.up ? o.up - 0.4 : o.l ? 1.9 : 0.03), y1: y + (o.up ? o.up + 0.4 : 3.2), name: () => ['Street sign', wording(o.k)] });
  }
  for (const [k, inst] of stacks) row(G[k].lods, inst); out.stacks = stacks.size;
  // wooden poles, with the wires between them and down to the houses
  const poles = {}; D.poles.forEach((l, li) => { for (const q of polesOf(l, li)) (poles[q.item] ??= []).push([...q.p, q.r]); for (const w of wires[li]) w.add(engine); });
  for (const [name, inst] of Object.entries(poles)) stand(name, inst, p => ['Utility pole', street(p[0], p[2])]);
  for (const r of rail) r.add(engine);
  return out;
}
