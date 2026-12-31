// Test page: /stage.html?asset=cats&set=street puts cats of the city on a pavement: resting, washing, walking up and down, and behind them how they are drawn from afar. /stage.html?asset=cats&id=77&rooms=9 lays the cat of the film on its chair in the real room; without id it lies outdoors on a wall. coat, build, pose, seed, thick: what grow.js is asked for. Not part of the built site.
import * as THREE from 'three';
import { gMaterial } from '../../../engine/materials.js';
import { stage as rooms } from '../../interiors/stage.js';
import { unpack } from '../../pack.js';
import { ROWS, go, washing, way } from './moves.js';
import { FAR_OFF, NEAR_BY, Near } from './near.js';
import { ALL } from './skel.js';
import { DOZE, hold } from './still.js';

const CHAIR = { house: 77, at: [-290.728, 46.713, -64.882], dir: 0.164 };
const slab = (e, name, box, colour) => { const [x0, y0, z0, x1, y1, z1] = box, m = gMaterial({ name, vert: 'in vec3 position, normal; out vec3 vL; void main() { vL = position; emit(position, position, normal); }', frag: `in vec3 vL; void main() { float a = fbm(vL.xz * 7.0 + vL.y * 5.0), b = vnoise(vL.xz * 60.0); writeG(vec3(${colour}) * (0.72 + 0.4 * a + 0.16 * b), vN, 0.9, 0.0, 0.0, 0.0, 1.0); }` }), g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); for (const [s, q] of [[e.opaque, m.main], [e.casters, m.shadow]]) { const o = new THREE.Mesh(g, q); o.frustumCulled = false; s.add(o); } };
// The cats of the city side by side
async function street(sf, e, C, Q) {
  slab(e, 'cat-street', [-8, -0.3, -8, 8, 0, 8], '0.34, 0.33, 0.31'); e.opaque.children.forEach(o => { if (/floor|ground|stage/i.test(o.name || o.material?.name || '')) o.visible = false; }); slab(e, 'cat-wall', [-3, 0, -1.25, 3, 0.6, -1.0], '0.42, 0.38, 0.33'); const only = Q.get('only')?.split(','), awake = { ...DOZE, open: [0.86, 0.86], third: [0.06, 0.06], ear: [[0, 0, 0], [0, 0, 0]], pupil: 1.3 }, list = [['loaf', 'tabby', 'slim', 11, [-2.1, 0.6, -1.125], 1.45], ['sit', 'tuxedo', 'slim', 12, [-1.1, 0, 0], 0.3], ['curl', 'tortie', 'slim', 13, [-0.4, 0, 0.1], 0.4], ['side', 'grey', 'slim', 14, [0.4, 0, 0], -0.5], ['wash', 'orange', 'slim', 15, [1.0, 0, 0], 0.2], ['loaf', 'seal', 'long', 16, [1.6, 0, 0.1], 0.5], ['sit', 'black', 'long', 17, [2.2, 0, 0], -0.2]].filter(q => !only || only.includes(q[0]));
  const views = sf.views = {}, cats = sf.cats = {}, rows = new Float64Array(ALL), log = []; const see = (n, p, a, h, far, fov, up = 0.12) => { const A = a * Math.PI / 180, H = h * Math.PI / 180; views[n] = { at: [p[0] + Math.sin(A) * Math.cos(H) * far, p[2] + Math.cos(A) * Math.cos(H) * far], y: p[1] + up + Math.sin(H) * far, look: [p[0], p[1] + up, p[2]], fov, inside: true }; };
  const add = async (name, o, at, dir, state, far = false) => { const t = performance.now(), d = await C.grown({ ...o, ...(far ? FAR_OFF : NEAR_BY).grown, ...(Q.has('thick') && !far ? { thick: +Q.get('thick') } : {}) }), n = new Near(e, d, { at, dir, state, reach: 120, ...(far ? FAR_OFF : NEAR_BY).drawn }); await n.open(); cats[name] = n; log.push(`${name}: ${Math.round(performance.now() - t)} ms, in the helper ${d.log.at(-1)[1]} ms, ${d.n} corners, ${d.hair.n} hairs`); return n; };
  for (const [pose, coat, build, seed, at, dir] of list) { const wide = hold({ seed, base: pose === 'curl' || pose === 'side' ? { ...DOZE, open: [0, 0] } : awake }), state = t => { const s = wide(t); if (pose === 'wash') { rows.set(ROWS.wash); s.row = washing(t, rows, seed); s.floor = 0; } return s; }; await add(pose + '-' + coat, { build, coat, seed, pose }, at, dir, state); if (!Q.has('near')) await add(pose + '-' + coat + '-far', { build, coat, seed, pose }, [at[0], at[1] ? at[1] : 0, at[2] - (at[1] ? 0 : -1.4)].map((v, i) => at[1] && i === 0 ? v + 0.75 : v), dir, state, true); see(pose + '-' + coat, at, dir * 57.3 + 35, 16, 1.5, 24); }
  // one that walks up and down
  if (!only || only.includes('walk')) { const long = 3400, go1 = go({ way: way([[0, 0, -long / 2], [0, 0, long / 2]]), tail: 0.6 }), round = go1.long, wide = hold({ seed: 21, base: awake }), state = t => { const s = wide(t); go1.at((t % round + round) % round, rows); s.row = rows; s.floor = 0; return s; }; for (const far of [false, true]) await add(far ? 'walk-far' : 'walk', { build: 'slim', coat: 'tabbywhite', seed: 21, pose: 'stand', moves: true }, [0, 0, far ? 2.6 : 2.1], Math.PI / 2, state, far); see('walk', [0, 0, 2.1], 0, 12, 3.2, 40); }
  // What a cat costs: milliseconds of the card with and without it, and microseconds of the page for its bones
  sf.cost = (name, n = 24, rounds = 7) => { const c = cats[name], on = [], off = [], mid = a => a.sort((x, y) => x - y)[a.length >> 1]; for (let k = 0; k < rounds; k++) { c.show = 1; on.push(sf.bench(n)); c.show = 0; off.push(sf.bench(n)); } c.show = 1; const t = performance.now(); for (let k = 0; k < 400; k++) { c.seen = -1; c.flush(); } return [name, 'card ms with', mid(on), 'without', mid(off), 'less', +(mid(on) - mid(off)).toFixed(3), 'page us', +((performance.now() - t) * 2.5).toFixed(0)].join(' '); };
  see('all', [0, 0, 0], 0, 14, 5.2, 46); see('row', [0, 0, 0], 0, 20, 3.6, 40); console.log('[sf] cats: ' + log.join(' | ')); sf.log = log;
}

export async function stage(sf, engine, C) {
  const Q = new URLSearchParams(location.search), id = Q.has('id') ? +Q.get('id') : null, e = engine; e.camera.near = 0.01; e.camera.updateProjectionMatrix(); let at = [0, 1.2, 0], dir = 0, views = {}; sf.engine ??= engine;
  if (id !== null) {
    await rooms(sf, engine); const r = (await unpack(await (await fetch('/world/buildings.bin')).arrayBuffer()))[0].list[id], own = r.o2?.traced, d = own ? [0, 0, 0] : [-r.o[0], 0.15 - r.y, -r.o[1]], move = p => p.map((v, i) => v + d[i]); at = move(CHAIR.at); dir = CHAIR.dir; sf.shift = d;
    const pts = (await (await fetch('/films/showcase.json')).json()).camera.filter(p => p.at && p.t > 32 && p.t < 37); let ln = 24; for (const p of pts) { p.lens ??= ln; ln = p.lens; }
    sf.film = t => { const i = Math.max(0, pts.findIndex(p => p.t > t) - 1), a = pts[i], b = pts[i + 1], u = (t - a.t) / (b.t - a.t), m = (x, y) => x + (y - x) * u, q = move([0, 1, 2].map(k => m(a.at[k], b.at[k]))), l = move([0, 1, 2].map(k => m(a.look[k], b.look[k]))); return { at: [q[0], q[2]], y: q[1], look: l, fov: 2 * Math.atan(10.125 / m(a.lens, b.lens)) * 180 / Math.PI, inside: true }; };
    [34.1, 34.35, 34.5, 34.75, 35, 35.2, 35.35].forEach((t, i) => { views['f' + (i + 1)] = sf.film(t); });
  } else {
    const m = gMaterial({ name: 'cat-wall', uniforms: { uAt: { value: new THREE.Vector3(...at) } }, vert: 'in vec3 position, normal; uniform vec3 uAt; out vec3 vL; void main() { vL = position; emit(uAt + position, uAt + position, normal); }', frag: 'in vec3 vL; void main() { float a = fbm(vL.xz * 9.0 + vL.y * 5.0); writeG(vec3(0.33, 0.30, 0.27) * (0.8 + 0.4 * a), vN, 0.9, 0.0, 0.0, 0.0, 1.0); }' }), g = new THREE.BoxGeometry(0.24, 1.2, 2.4).translate(0, -0.6, 0); for (const [s, q] of [[e.opaque, m.main], [e.casters, m.shadow]]) { const o = new THREE.Mesh(g, q); o.frustumCulled = false; s.add(o); }
  }
  if (Q.has('set')) return street(sf, engine, C, Q);
  const s = Math.sin(dir), c = Math.cos(dir), city = p => [at[0] + (c * p[0] + s * p[2]) / 1000, at[1] + p[1] / 1000, at[2] + (-s * p[0] + c * p[2]) / 1000]; sf.city = city;
  // Seen from round a spot of the cat (its frame, mm): angle from ahead of it to its left, height angle, distance (m), field of view
  sf.round = (spot, a, h, far, fov) => { const A = a * Math.PI / 180, H = h * Math.PI / 180, q = city([spot[0] + Math.sin(A) * Math.cos(H) * far * 1000, spot[1] + Math.sin(H) * far * 1000, spot[2] + Math.cos(A) * Math.cos(H) * far * 1000]); return { at: [q[0], q[2]], y: q[1], look: city(spot), fov, inside: true }; };
  Object.assign(views, { ear: sf.round([70, 85, 235], 60, 20, 0.34, 16), body: sf.round([40, 30, 30], 84, 22, 1.0, 38), top: sf.round([20, 30, 10], 90, 75, 1.0, 40), back: sf.round([0, 40, -60], 60, 30, 0.6, 30), paw: sf.round([125, -30, 180], 88, 5, 0.42, 26) }); sf.views = { ...views, ...sf.views };
  const cat = sf.cat = await C.cat({ kind: Q.get('build') ?? 'short', coat: Q.get('coat') ?? 'orange', seed: +(Q.get('seed') ?? 3), pose: Q.get('pose') ?? 'drape', thick: +(Q.get('thick') ?? 1), at, dir, indoors: id !== null, base: { open: [+(Q.get('open') ?? 0.75), 0.06], ear: [[-6, 0, 0], [26, 6, 4]], tail: [4, 14] } });
  // Seen from beside a part of the cat: angle from the way it looks ahead to its left, height angle, distance (m), field of view
  sf.at = (part, a, h, far, fov) => { const p = cat.place(part), A = dir + a * Math.PI / 180, H = h * Math.PI / 180; return { at: [p[0] + Math.sin(A) * Math.cos(H) * far, p[2] + Math.cos(A) * Math.cos(H) * far], y: p[1] + Math.sin(H) * far, look: p, fov, inside: true }; };
  Object.assign(sf.views, { face: sf.at('face', 82, 14, 0.42, 26), eye: sf.at('eye-left', 86, 10, 0.3, 7), nose: sf.at('nose', 84, 14, 0.3, 7), left: sf.at('face', 40, 10, 0.45, 26), right: sf.at('face', 130, 10, 0.45, 26) });
  sf.fine = (k = 0.3) => { const p = city([90, 50, 180]); e.macro = k ? { x: p[0], y: p[1], z: p[2], r: k } : null; return e.readyMacro(); };
  const was = sf.tick; sf.tick = dt => { was?.(dt); void cat; };
}
