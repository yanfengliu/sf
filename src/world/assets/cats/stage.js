// Test page: /stage.html?asset=cats&id=77&rooms=9 lays the cat of the film on its chair in the real room; without id it lies outdoors on a wall. coat, build, pose, seed, thick: what grow.js is asked for. Not part of the built site.
import * as THREE from 'three';
import { gMaterial } from '../../../engine/materials.js';
import { stage as rooms } from '../../interiors/stage.js';
import { unpack } from '../../pack.js';

const CHAIR = { house: 77, at: [-290.728, 46.713, -64.882], dir: 0.164 };
export async function stage(sf, engine, C) {
  const Q = new URLSearchParams(location.search), id = Q.has('id') ? +Q.get('id') : null, e = engine; e.camera.near = 0.01; e.camera.updateProjectionMatrix(); let at = [0, 1.2, 0], dir = 0, views = {}; sf.engine ??= engine;
  if (id !== null) {
    await rooms(sf, engine); const r = (await unpack(await (await fetch('/world/buildings.bin')).arrayBuffer()))[0].list[id], own = r.o2?.traced, d = own ? [0, 0, 0] : [-r.o[0], 0.15 - r.y, -r.o[1]], move = p => p.map((v, i) => v + d[i]); at = move(CHAIR.at); dir = CHAIR.dir; sf.shift = d;
    const pts = (await (await fetch('/films/showcase.json')).json()).camera.filter(p => p.at && p.t > 32 && p.t < 37); let ln = 24; for (const p of pts) { p.lens ??= ln; ln = p.lens; }
    sf.film = t => { const i = Math.max(0, pts.findIndex(p => p.t > t) - 1), a = pts[i], b = pts[i + 1], u = (t - a.t) / (b.t - a.t), m = (x, y) => x + (y - x) * u, q = move([0, 1, 2].map(k => m(a.at[k], b.at[k]))), l = move([0, 1, 2].map(k => m(a.look[k], b.look[k]))); return { at: [q[0], q[2]], y: q[1], look: l, fov: 2 * Math.atan(10.125 / m(a.lens, b.lens)) * 180 / Math.PI, inside: true }; };
    [34.1, 34.43, 34.6, 34.75, 34.9, 35.03, 35.17].forEach((t, i) => { views['f' + (i + 1)] = sf.film(t); });
  } else {
    const m = gMaterial({ name: 'cat-wall', uniforms: { uAt: { value: new THREE.Vector3(...at) } }, vert: 'in vec3 position, normal; uniform vec3 uAt; out vec3 vL; void main() { vL = position; emit(uAt + position, uAt + position, normal); }', frag: 'in vec3 vL; void main() { float a = fbm(vL.xz * 9.0 + vL.y * 5.0); writeG(vec3(0.33, 0.30, 0.27) * (0.8 + 0.4 * a), vN, 0.9, 0.0, 0.0, 0.0, 1.0); }' }), g = new THREE.BoxGeometry(0.24, 1.2, 2.4).translate(0, -0.6, 0); for (const [s, q] of [[e.opaque, m.main], [e.casters, m.shadow]]) { const o = new THREE.Mesh(g, q); o.frustumCulled = false; s.add(o); }
  }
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
