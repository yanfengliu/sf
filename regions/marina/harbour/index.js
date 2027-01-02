// The harbours of the city: both Marina basins, South Beach and the houseboats of Mission Creek. Opened by world/later.js.
// A harbour is built when somebody comes within REACH of it; what only shows close by is switched with the distance.
import * as THREE from 'three';
import { Lines, rand } from '../../../src/world/assets/waterfront/geo.js';
import { LineSet } from '../../../src/world/assets/waterfront/lines.js';
import { fixed, ZoomLod } from '../../../src/world/assets/waterfront/material.js';
import { Ropes } from '../../../src/engine/ropes.js';
import { layout, HULLS, SEA } from './layout.js';
import { HARBOURS, REACH } from './near.js';
import { buildDocks, lighthouse } from './docks.js';
import { build, STERN, colour } from './hulls.js';
import { home } from './homes.js';
import { moorLines } from './moor.js';
import { names, NAMES } from './names.js';

export const LIGHT_AT = [-1809, -797.5];
const NEAR = 300, RIG = 480, NAMED = 130;
const models = new Map(), copy = (L, i, to) => { const k = i * 8, d = L.d; to.add(d[k], d[k + 1], d[k + 2], d[k + 3], d[k + 4], d[k + 5], d[k + 6], d[k + 7], L.c.subarray(i * 4, i * 4 + 3), L.c[i * 4 + 3] / 255); };
// A hull at its three levels, its masts and spars apart from the thin rigging. Shared by every harbour.
function model(type) {
  let m = models.get(type); if (m) return m; const g = [0, 1, 2].map(l => build(type, l)), masts = new Lines(), thin = new Lines(), L = g[0].L;
  for (let i = 0; i < L.n; i++) copy(L, i, Math.abs(L.d[i * 8 + 3]) >= 0.028 ? masts : thin);
  models.set(type, m = { geo: g.map(q => q.build()), masts, thin }); return m;
}
const quiet = () => new Promise(ok => globalThis.requestIdleCallback ? requestIdleCallback(ok, { timeout: 1000 }) : setTimeout(ok, 16));
const ropes = ['#d9d3c1', '#d9d3c1', '#cfc8b4', '#27395c', '#8a8f94'];

export async function raise(sf, key, soft = false) {
  const e = sf.engine, t0 = performance.now(), L = layout(key), ground = (x, z) => sf.groundAt?.(x, z), pause = () => soft ? quiet() : null, r = rand(HARBOURS[key].seed + 31);
  const D = buildDocks(L, ground), near = [], H = { key, near, thin: [], named: [], boats: L.boats.length };
  L.boats.filter(b => b.type === 'house').forEach((b, i) => { const c = D.at(b.x, b.z); home(c.far, c.near, b, i); });
  let light = null; if (key === 'west') light = lighthouse(D.at(...LIGHT_AT).far, ...LIGHT_AT, Math.max(SEA + 0.6, ground(...LIGHT_AT) ?? SEA + 2));
  await pause();
  for (const c of D.chunks.values()) {
    const show = []; if (c.far.ni) fixed(e, c.far.build()); if (c.far.L.n) new LineSet(e, c.far.L);
    if (c.near.ni) show.push(...fixed(e, c.near.build())); if (c.near.L.n) show.push(...new LineSet(e, c.near.L, { shadow: false }).meshes); near.push({ x: c.x, z: c.z, show }); await pause();
  }
  // The boats, every type of hull in one instanced set.
  const by = new Map(); for (const b of L.boats) if (b.type !== 'house') (by.get(b.type) ?? by.set(b.type, []).get(b.type)).push(b);
  const masts = new Lines(), thin = new Lines(), up = new THREE.Vector3(0, 1, 0), lettered = [];
  for (const [type, list] of by) {
    const m = model(type), inst = list.map(b => {
      const s = [b.B / nominal(type)[1], b.sy, b.L / nominal(type)[0]], hex = colour(type, r), c = parseInt(hex.slice(1), 16);
      masts.stamp(m.masts, b.x, SEA, b.z, b.yaw, s, 1); thin.stamp(m.thin, b.x, SEA, b.z, b.yaw, s, 1);
      const q = STERN[type]; if (q && r() < 0.7) lettered.push({ x: b.x, z: b.z, yaw: b.yaw, q: [q[0] * s[2] + 0.004, q[1] * s[1], q[2] * s[0], q[3] * s[2] / s[1]], name: Math.floor(r() * NAMES.length) });
      return { m: new THREE.Matrix4().compose(new THREE.Vector3(b.x, SEA, b.z), new THREE.Quaternion().setFromAxisAngle(up, b.yaw), new THREE.Vector3(...s)), tint: [c >> 16, (c >> 8) & 255, c & 255].map(v => v / 255) };
    });
    new ZoomLod(e, [{ geo: m.geo[0], far: 75 }, { geo: m.geo[1], far: 430 }, { geo: m.geo[2], far: 3400 }], inst, {}); await pause();
  }
  if (masts.n) new LineSet(e, masts); if (thin.n) H.thin.push(...new LineSet(e, thin, { shadow: false }).meshes);
  // Lines to the cleats and the leads to the power posts.
  const moor = [...L.lines.map(l => [l, 0.012, ropes[Math.floor(r() * ropes.length)]]), ...L.cords.map(l => [l, 0.017, '#d29a17'])].map(([l, rad, color]) => {
    const b = L.boats[l.b], c = Math.cos(b.yaw), s = Math.sin(b.yaw), [qx, qy, qz] = l.q; return { a: [b.x + c * qx + s * qz, SEA + qy, b.z - s * qx + c * qz], b: l.p, sag: l.sag, r: rad, color, o: [b.x, b.z, b.yaw] };
  });
  if (moor.length) H.thin.push(moorLines(e, moor)); if (lettered.length) H.named.push(names(e, lettered));
  // After dark every lamp on the docks is a bright point, and the light on the jetty a larger one.
  const glow = D.lamps.map(p => ({ a: p, b: [p[0], p[1] + 0.12, p[2]], at: 0, cd: 260, every: 0.12, size: 0.1, still: true }));
  if (light) glow.push({ a: [light[0], light[1] - 0.2, light[2]], b: [light[0], light[1] + 0.2, light[2]], at: 0, cd: 900, every: 0.4, size: 0.34, still: true });
  if (glow.length) e.glows.push(await new Ropes(e, glow, [1.25, 0.94, 0.62]).build());
  console.log('[sf] harbour', key, JSON.stringify({ boats: H.boats, homes: L.boats.length - [...by.values()].reduce((a, l) => a + l.length, 0), lines: masts.n + thin.n, moor: moor.length, ms: Math.round(performance.now() - t0) }));
  return H;
}
const nominal = t => HULLS[t];
// What stands in a harbour is switched by its distance from the eye, reckoned like the boats' levels for a lens of 40 degrees.
export function attend(H, eye, wide) {
  const k = wide / 0.364, h = Math.max(0, eye.y - SEA - 2), d = (x, z, rad) => Math.max(0, Math.hypot(eye.x - x, h, eye.z - z) - rad) * k, o = HARBOURS[H.key];
  for (const c of H.near) { const on = d(c.x, c.z, 78) < NEAR; for (const m of c.show) m.visible = on; }
  const all = d(o.at[0], o.at[1], o.r); for (const m of H.thin) m.visible = all < RIG; for (const m of H.named) m.visible = all < NAMED;
}
export async function open(sf, soft = true) {
  const done = new Map(), asked = new Set(), eye = () => sf.eye ?? sf.engine.camera.position, wide = () => Math.tan(sf.engine.camera.fov * Math.PI / 360);
  const want = () => Object.entries(HARBOURS).filter(([k, o]) => !asked.has(k) && Math.hypot(eye().x - o.at[0], eye().z - o.at[1]) - o.r < REACH);
  const start = async ([key]) => { asked.add(key); try { const H = await raise(sf, key, soft); done.set(key, H); attend(H, eye(), wide()); } catch (err) { console.error('[sf] harbour', key, err); } };
  // A film and a still wait for what they will see; somebody walking about gets one harbour after the other.
  let busy = null; const next = () => { const q = want()[0]; if (q && !busy) busy = start(q).then(() => { busy = null; }); };
  if (!soft) for (const q of want()) await start(q); sf.harbours = done;
  return () => { if (soft) next(); else for (const q of want()) start(q); for (const H of done.values()) attend(H, eye(), wide()); };
}
