// What stands in the yards behind the houses: bins, bicycles, chairs and tables, tubs with plants, a sandbox, a hose at its tap. The models are the street furniture's (../furniture) and those of goods.js, built by helpers.
// Every kind has a handful of copies that go to whatever stands nearest, and are handed on as the camera moves. Seen alone: /stage.html?asset=yards&things
import * as THREE from 'three';
import { LodSet, assetMaterial } from '../../assets.js';
import { whole } from '../../flat.js';
import { furnitureFor, names as listed } from '../furniture.js';
import { GOODS } from './goods.js';
import { guard } from './guard.js';

// near: so far it is seen, metres at a field of view of 50 degrees. room: copies. tints: colours of its paint or cloth. r, h: how wide and high it is. to: which side stands against a wall or fence: 'z' its back (+z), 'x' its right (+x, a bicycle leans that way), none: it stands free
export const THINGS = [
  { name: 'back_stairs', near: 260, room: 2 }, { name: 'vent_box', near: 90, room: 20 },
  { name: 'cart_black', r: 0.36, h: 1.1, near: 120, room: 40, to: 'z' }, { name: 'cart_blue', r: 0.36, h: 1.1, near: 120, room: 40, to: 'z' }, { name: 'cart_green', r: 0.36, h: 1.1, near: 120, room: 40, to: 'z' },
  { name: 'bicycle', r: 0.9, h: 1.06, near: 90, room: 24, to: 'x', gap: 0.17, tints: ['#33455c', '#9e1f1a', '#29544d', '#dbdbd4', '#212426', '#c7611a', '#4d7a99'] },
  { name: 'lemon_tub', near: 120, room: 24 }, { name: 'tomato_pot', near: 80, room: 32 }, { name: 'planter_barrel', r: 0.35, h: 0.7, near: 90, room: 24 }, { name: 'pots_group', r: 0.5, h: 0.6, near: 80, room: 24, to: 'z' }, { name: 'planter_long', r: 0.6, h: 0.6, near: 90, room: 24, to: 'z' }, { name: 'pot_shrub', r: 0.4, h: 1.0, near: 90, room: 32 }, { name: 'pots_herbs', r: 0.4, h: 0.4, near: 60, room: 24, to: 'z' },
  { name: 'hose_tap', near: 60, room: 20, to: 'z', gap: 0.32, tints: ['#2f6b3f', '#2f6b3f', '#c9a227', '#3b5f86', '#6b6f6c'] }, { name: 'can_zinc', near: 46, room: 16 }, { name: 'can_green', near: 46, room: 16 },
  { name: 'sandbox', near: 110, room: 16 }, { name: 'basket', near: 60, room: 24, tints: ['#d9dfe2', '#8fb3cc', '#d8c9a4', '#c9d6bf'] }, { name: 'pool', near: 110, room: 12, tints: ['#2f8fc4', '#d2573f', '#e0b63a'] }, { name: 'trike', near: 60, room: 12, tints: ['#b3261e', '#2f5f9a', '#c9a227'] }, { name: 'ball', r: 0.15, h: 0.3, near: 50, room: 16 },
  { name: 'barrow', near: 90, room: 16, tints: ['#3d6b45', '#a63a2a', '#4a5560'] }, { name: 'grill', near: 80, room: 20 }, { name: 'deck_grill', r: 0.6, h: 1.1, near: 90, room: 16, to: 'z' }, { name: 'tools', near: 60, room: 20, to: 'z', gap: 0.02 }, { name: 'compost', near: 90, room: 16 }, { name: 'logs', near: 80, room: 16, to: 'z' }, { name: 'bird_bath', near: 70, room: 12 },
  { name: 'deck_adirondack_teal', r: 0.45, h: 0.95, near: 90, room: 32 }, { name: 'deck_adirondack_white', r: 0.45, h: 0.95, near: 90, room: 24 }, { name: 'folding_chair', r: 0.3, h: 0.85, near: 80, room: 32 }, { name: 'deck_table', r: 0.8, h: 0.75, near: 90, room: 20 }, { name: 'deck_set', r: 1.3, h: 2.5, near: 140, room: 16 }, { name: 'bench_wood', r: 0.9, h: 0.9, near: 90, room: 16, to: 'z' }, { name: 'buckets', r: 0.35, h: 0.35, near: 50, room: 16, to: 'z' },
];
for (const t of THINGS) if (GOODS[t.name]) t.own = true;
const NONE = new THREE.Matrix4().makeScale(0, 0, 0), WHITE = [1, 1, 1], rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255), CELL = 48, STRAY = 5, STEPS = [0.20, 0.52, 1], FINE = 30, AGAIN = 6, FAR = 140, TELE = 0.5, LONG = new Set(THINGS.filter(t => t.near > FAR).map(t => t.name)); // FAR: so far most kinds are seen at the most; the few that are seen further (LONG) are looked at one by one. TELE: a lens so much longer than one of 50 degrees gives its copies only to what lies in its view or close beside it. STRAY: how far the camera may go before the copies are handed out again. FINE: nearer than this the ground is asked anew each time, further off by one in AGAIN: a finer ground may have come since

// The models of the names given: { name: { lods, radius, height } }
export async function models(names) {
  const known = new Set(listed()), own = names.filter(n => GOODS[n]), street = names.filter(n => !GOODS[n] && (known.has(n) || n === 'bicycle')), mat = assetMaterial({ instanced: true }), w = own.length ? new Worker(new URL('./goods.worker.js', import.meta.url), { type: 'module' }) : null, made = w && new Promise((ok, no) => { w.onmessage = ({ data }) => { w.terminate(); data.error ? no(new Error(data.error)) : ok(data.out); }; w.onerror = e => no(new Error(e.message)); w.postMessage(own); });
  const [a, b] = await Promise.all([made ?? {}, street.length ? furnitureFor({ things: street }).then(f => f.things) : {}]), out = { ...b }; for (const n in a) out[n] = { ...a[n], lods: a[n].lods.map(l => ({ ...l, geo: whole(l.geo), glass: whole(l.glass), mat })) }; return out;
}
export class Things {
  // ground: (x, z) -> how high the ground is there, for things that say no height of their own
  constructor(engine, ground = () => 0) { this.e = engine; this.ground = ground; this.cells = new Map(); this.tall = []; this.n = 0; this.at = new THREE.Vector3(1e9, 0, 0); this.way = new THREE.Vector3(); this.wide = 0; this.zoom = 0; this.on = false; guard(this, 'things in the yards', ['update']); } // at, way, wide, zoom: for which place, direction, angle to all sides and lens the copies were handed out last
  // Nothing stands anywhere until the next update
  clear() { this.at.x = 1e9; for (const k of this.kinds ?? []) { for (let i = 0; i < k.used; i++) k.pool.set(i, NONE); k.used = k.n = 0; } }
  // from: who builds the models
  async open(from = models) {
    const made = await from(THINGS.map(k => k.name)), kinds = this.kinds = THINGS.filter(k => made[k.name]).map(k => ({ ...k })); for (const k of kinds) { const it = made[k.name]; k.r ??= it.r; k.h ??= it.h; k.colours = k.tints?.map(rgb); const n = it.lods.length; it.lods.forEach((l, i) => { l.far = k.near * STEPS[i + 3 - n]; if (!l.geo.boundingSphere) l.geo.computeBoundingSphere(); }); const b = it.lods[0].geo.boundingSphere; k.pool = new LodSet(this.e, it.lods, Array.from({ length: k.room }, () => ({ m: NONE, tint: WHITE })), { radius: b.radius * 1.02, center: [b.center.x, b.center.y, b.center.z], fade: 0.12, loose: true, far: k.near, shadowFar: k.near }); k.steps = k.pool.F.slice(); k.used = 0; k.ball = [...k.pool.c0.toArray(), k.pool.r0]; }
    this.of = new Map(kinds.map((k, i) => [k.name, i])); this.on = true;
  }
  // list: [{ name, at: [x, y, z] of its foot (y null: on the ground), yaw (its front looks to -z, turned by that much about the upright), tone: a number that picks its colour }]
  add(list) { for (const t of list) { t.lies = t.at[1] === null; this.n++; if (LONG.has(t.name)) { this.tall.push(t); continue; } const i = Math.floor(t.at[0] / CELL), j = Math.floor(t.at[2] / CELL), k = i + ',' + j; let c = this.cells.get(k); if (!c) this.cells.set(k, c = Object.assign([], { x: (i + 0.5) * CELL, z: (j + 0.5) * CELL })); c.push(t); } this.at.x = 1e9; return list; }
  // Does a ball reach into the cone for which the copies are handed out?
  ahead(x, y, z, r) { const w = this.way, along = x * w.x + y * w.y + z * w.z, off = Math.sqrt(Math.max(0, x * x + y * y + z * z - along * along)); return along > -r && off < along * Math.tan(this.wide) + r / Math.cos(this.wide); }
  // Before every picture: the copies of each kind to whatever stands nearest. eye: where the camera is or will be; again: though it has hardly moved, because a finer ground may have come
  update(eye, again = false) {
    if (!this.on || !this.n) return; const c = this.e.camera, zoom = Math.tan(Math.min(50, c.fov) * Math.PI / 360) / Math.tan(25 * Math.PI / 180), tele = zoom < TELE, way = c.getWorldDirection(_w), half = Math.atan(Math.tan(c.fov * Math.PI / 360) * Math.hypot(1, c.aspect)); // half: from the middle of the picture to its corner
    // The copies stay where they are as long as all that can be seen now lies in the cone for which they were handed out, whatever the lens was then
    if (!again && this.at.distanceToSquared(eye) < STRAY * STRAY && Math.abs(zoom / this.zoom - 1) < 0.05 && half + Math.acos(Math.min(1, way.dot(this.way))) < this.wide) return;
    this.at.copy(eye); this.zoom = zoom; this.way.copy(way); this.wide = tele ? half * 1.5 : 7; // a long lens: half as much again to all sides, so far it may turn. Any other: all round
    const near = [], R = (FAR + STRAY) / zoom, K = this.kinds, turn = this.turn = ((this.turn ?? 0) + 1) % AGAIN; let i = 0;
    // Asked of its ball, as the pool asks before it draws: how far off its middle is, and whether it reaches into the cone; larger by the way the camera may go until the copies go round again
    const ask = t => { const n = this.of.get(t.name), k = K[n]; if (!k) return; const [bx, by, bz, r] = k.ball, s = Math.sin(t.yaw), o = Math.cos(t.yaw), x = t.at[0] + o * bx + s * bz - eye.x, z = t.at[2] - s * bx + o * bz - eye.z, flat = Math.hypot(x, z), most = k.near * 1.06 + STRAY; if (flat * zoom > most) return; if (t.lies && (t.at[1] === null || flat < FINE || i++ % AGAIN === turn)) t.at[1] = this.ground(t.at[0], t.at[2]); const y = t.at[1] + by - eye.y, d = Math.hypot(flat, y) * zoom; if (d < most && (!tele || this.ahead(x, y, z, r + STRAY))) near.push([d, n, t]); };
    if (tele) { for (const q of this.cells.values()) if (Math.hypot(q.x - eye.x, q.z - eye.z) < R + CELL && this.ahead(q.x - eye.x, (q.y ??= this.ground(q.x, q.z)) - eye.y, q.z - eye.z, CELL * 1.25)) for (const t of q) ask(t); } else for (let a = Math.floor((eye.x - R) / CELL); a <= Math.floor((eye.x + R) / CELL); a++) for (let b = Math.floor((eye.z - R) / CELL); b <= Math.floor((eye.z + R) / CELL); b++) for (const t of this.cells.get(a + ',' + b) ?? []) ask(t); for (const t of this.tall) ask(t); near.sort((p, q) => p[0] - q[0]);
    for (const k of K) { k.n = 0; k.full = k.near; } for (const [d, i, t] of near) { const k = K[i]; if (k.n >= k.room) { k.full = Math.min(k.full, Math.max(6, d - STRAY)); continue; } const s = Math.sin(t.yaw), o = Math.cos(t.yaw); k.pool.set(k.n++, _m.set(o, 0, s, t.at[0], 0, 1, 0, t.at[1], -s, 0, o, t.at[2], 0, 0, 0, 1), k.colours?.[(t.tone ?? 0) % k.colours.length] ?? WHITE); }
    for (const k of K) { for (let i = k.n; i < k.used; i++) k.pool.set(i, NONE); k.used = k.n; const f = k.full / k.near; for (let j = 0; j < k.steps.length; j++) k.pool.F[j] = k.steps[j] * f; k.pool.far = k.pool.shadowFar = k.full; }
  }
}
const _m = new THREE.Matrix4(), _w = new THREE.Vector3();

// What stands behind the house at (-281, -70), where the film flies through: what, x, z, turn (its front to -z, turned by that much), which of its colours, how high if not on the ground. WEST: its back to the walls in the west, SOUTH: to the low wall or the fence in the south, NORTH: to the house in the north
const WEST = -1.4064, SOUTH = 0.165, NORTH = 3.305; export const HOME = [
  // wooden stairs up the tall house in the west, beside its fire escape. The top landing, 49.74 high, has room for somebody at (-278.67, -79.83) who looks out over the yard, turned by WEST
  ['back_stairs', -280.19, -79.53, WEST, 0, 40.90],
  // the narrow court under the fire escape
  ['cart_black', -277.60, -73.54, SOUTH + 0.05], ['cart_blue', -278.24, -73.43, SOUTH - 0.07], ['cart_green', -278.95, -73.30, SOUTH + 0.02], ['bicycle', -279.35, -75.43, Math.PI + 0.164, 1], ['hose_tap', -279.24, -76.35, WEST, 2], ['can_zinc', -278.65, -76.95, 0.6], ['folding_chair', -278.30, -77.95, WEST + 0.5], ['pots_group', -279.62, -78.35, WEST],
  // the lawn of the flat with the kitchen
  ['sandbox', -277.90, -70.20, 0.25], ['trike', -278.95, -68.95, 2.2, 0], ['ball', -276.85, -68.55, 0], ['pool', -278.05, -66.75, 0.4, 0], ['deck_adirondack_white', -276.50, -67.38, 1.25], ['deck_adirondack_teal', -276.80, -66.42, 1.85], ['lemon_tub', -280.30, -68.05, 0.4], ['can_green', -279.58, -67.50, 2.4], ['tomato_pot', -280.62, -70.55, 1], ['tomato_pot', -280.72, -71.25, 3], ['hose_tap', -280.76, -69.30, WEST, 0], ['basket', -275.75, -69.95, 0.9, 0], ['barrow', -279.75, -65.55, 0.7, 0], ['tools', -279.00, -64.53, SOUTH], ['logs', -277.62, -64.95, SOUTH], ['compost', -276.25, -65.62, SOUTH],
  // the yard of the house in the north
  ['deck_set', -272.55, -80.25, 0.2], ['grill', -270.55, -80.75, 0.5], ['pots_group', -274.15, -81.66, NORTH], ['buckets', -271.45, -82.15, NORTH], ['basket', -276.05, -80.55, 1.4, 1], ['tomato_pot', -273.20, -76.20, 0], ['tomato_pot', -272.40, -76.40, 2], ['tomato_pot', -271.60, -76.60, 4], ['tomato_pot', -272.90, -75.20, 1], ['tomato_pot', -272.05, -75.40, 5], ['bird_bath', -270.45, -77.85, 0], ['barrow', -270.70, -74.95, 2.1, 1], ['can_green', -273.75, -77.25, 1.1],
];
// What stands in the other yards, by rule (stuff.mjs): names, and five whole numbers for each thing: its name, x and z in 1/20 m, its turn in 1/64, its colour
export const stuff = q => { const out = []; for (let i = 0; q && i < q.at.length; i += 5) out.push({ name: q.names[q.at[i]], at: [q.at[i + 1] / 20, null, q.at[i + 2] / 20], yaw: q.at[i + 3] * Math.PI / 32, tone: q.at[i + 4] }); return out; };
// The louvred boxes on the walls out of which steam comes: one for every source of steam that says box (fans.mjs finds them). Its mouth lies 17 cm before the wall and 11 cm above the foot of the box
export const boxes = list => list.filter(s => s.box).map(s => { const [x, , z] = s.dir, l = Math.hypot(x, z); return { name: 'vent_box', at: [s.at[0] - x / l * 0.17, s.at[1] - 0.11, s.at[2] - z / l * 0.17], yaw: Math.atan2(-x, -z), tone: 0 }; });
export const home = () => HOME.map(([name, x, z, yaw, tone = 0, y = null]) => ({ name, at: [x, y, z], yaw, tone }));

// All kinds side by side
export async function stage(sf, engine) {
  const { gMaterial } = await import('../../../engine/materials.js'), t = sf.things = new Things(engine); await t.open(); const Q = new URLSearchParams(location.search), only = Q.get('things'), kinds = t.kinds.filter(k => !only || k.name.includes(only)), W = 7, S = 2.4, put = kinds.map((k, i) => ({ name: k.name, at: [(i % W - (W - 1) / 2) * S, 0, -Math.floor(i / W) * S], yaw: Math.PI + 0.35, tone: 0 })); t.add(put);
  const m = gMaterial({ name: 'things-stage', vert: 'in vec3 position, normal; void main() { emit(position, position, normal); }', frag: 'void main() { float k = fbm(vWorld.xz * 1.3); writeG(vec3(0.20, 0.19, 0.175) * (0.8 + 0.4 * k), normalize(vN), 0.9, 0.0, 0.0, 0.0, 1.0); }' }), g = new THREE.BoxGeometry(60, 0.4, 60).translate(0, -0.2, 0); for (const [scene, mat] of [[engine.opaque, m.main], [engine.casters, m.shadow]]) { const o = new THREE.Mesh(g, mat); o.frustumCulled = false; scene.add(o); }
  sf.tick = () => t.update(engine.camera.position); t.update(engine.camera.position); const v = (at, look, fov = 40) => ({ at: [at[0], at[2]], y: at[1], look, fov }); sf.views = { all: v([0, 9, 11], [0, 0, -4], 50) }; put.forEach(({ name, at: [x, , z] }, i) => { const r = Math.max(kinds[i].r ?? 0.5, (kinds[i].h ?? 1) * 0.6); sf.views[name] = v([x - r * 0.6, r * 1.9, z + r * 3.4], [x, (kinds[i].h ?? 1) * 0.42, z], 40); });
}
