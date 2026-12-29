// The decks and sea walls of tools/bake/piers.mjs in the terrain and among the lines of a sheet.
import { W, H, SOFT } from '../../../src/world/ground/yards.js';
import fs from 'node:fs'; import path from 'node:path';
import { WORK } from '../../data/lib.mjs'; import { LINE, PLACE } from '../../../src/world/ground/facts.js'; import { inPoly, resample } from '../lib.mjs';

// The N7 survey arrived after the first cut of piers.json. These seven
// points come from the same extraction in tools/bake/piers.mjs. Register
// to the two existing ends at the sheet lines (differences of 8 and 1 cm).
function joined(data) {
  const { quays } = data, close = ([x, z], u, v) => Math.hypot(x - u, z - v) < 0.11;
  const west = quays.find(q => close(q.p.at(-1), 3740, 5447.91)), south = quays.find(q => close(q.p[0], 3881.98, 5700));
  if (!west || !south) return data;
  let q = quays.find(q => close(q.p[0], 3740, 5447.99) && close(q.p.at(-1), 3881.97, 5700));
  if (!q) {
    if (quays.some(q => q.box[0] < 3883 && q.box[1] < 5700 && q.box[2] > 3740 && q.box[3] > 5437)) return data;
    q = { p: [[3740, 5447.99], [3856.08, 5438.39], [3858.89, 5439.22], [3860.14, 5440.74], [3862.82, 5462.5], [3874.17, 5610.97], [3881.97, 5700]], y: [3.84, 3.87, 3.87, 3.88, 3.86, 3.8, 3.6], wharf: false };
    quays.push(q);
  }
  q.p[0] = west.p.at(-1); q.p[q.p.length - 1] = south.p[0];
  q.y[0] = west.y.at(-1); q.y[q.y.length - 1] = south.y[0];
  q.box = q.p.reduce(([x, z, u, v], [a, b]) => [Math.min(x, a), Math.min(z, b), Math.max(u, a), Math.max(v, b)], [Infinity, Infinity, -Infinity, -Infinity]);
  return data;
}

const FILE = path.join(WORK, 'piers.json'), FOOT = -2.2, RIM = 0.14; let read = null; const both = () => read ??= fs.existsSync(FILE) ? joined(JSON.parse(fs.readFileSync(FILE))) : { piers: [], quays: [] }, all = () => both().piers, quays = b => both().quays.filter(q => near(b, q.box, 8));
const near = (b, c, r = 0) => c[0] < b[2] + r && c[2] > b[0] - r && c[1] < b[3] + r && c[3] > b[1] - r;

// The piers near a box; wide: how wide such a deck is, taken as a strip.
export const piers = (box, r = 2) => all().filter(p => near(box, p.box, r)).map(p => ({ ...p, wide: 2 * p.area / p.ring.reduce((s, q, i) => s + Math.hypot(q[0] - p.ring.at(i - 1)[0], q[1] - p.ring.at(i - 1)[1]), 0) }));

// Changes the heights v of a grid (terrainOf in read.mjs) in place: a deck is level, the ground behind a sea wall as high as the wall.
export function decks({ v, W, H, x0, z0, res = 1 }) {
  const box = [x0, z0, x0 + W * res, z0 + H * res], P = all().filter(p => near(box, p.box, 8)), Q = quays(box); if (!P.length && !Q.length) return 0; const flat = new Map();
  // Behind a sea wall the ground is as high as the wall, before it lies the bay: d = distance to the nearest wall, s = which side.
  { const D = new Map(); for (const q of Q) for (let j = 1; j < q.p.length; j++) { const a = q.p[j - 1], b = q.p[j], dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz || 1; for (let k = Math.max(0, Math.floor((Math.min(a[1], b[1]) - 6 - z0) / res)); k < Math.min(H, (Math.max(a[1], b[1]) + 6 - z0) / res); k++) for (let i = Math.max(0, Math.floor((Math.min(a[0], b[0]) - 6 - x0) / res)); i < Math.min(W, (Math.max(a[0], b[0]) + 6 - x0) / res); i++) { const x = x0 + (i + 0.5) * res, z = z0 + (k + 0.5) * res, f = ((x - a[0]) * dx + (z - a[1]) * dz) / L, t = Math.max(0, Math.min(1, f)), d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t), o = k * W + i, e = D.get(o); if (d > 6 || e && e.d < d - 1e-6 || (j === 1 && f < -0.02 || j === q.p.length - 1 && f > 1.02) && d > 1) continue; const c = (dx * (z - a[1]) - dz * (x - a[0])) / Math.sqrt(L); if (e && Math.abs(e.d - d) < 1e-6 && Math.abs(e.c) > Math.abs(c)) continue; D.set(o, { d, c, y: q.y[j - 1] + (q.y[j] - q.y[j - 1]) * t }); } }
    for (const [o, e] of D) if (e.c > 0) { if (e.d < 4) flat.set(o, Math.max(v[o], e.y + (v[o] - e.y) * Math.max(0, (e.d - 2.5) / 1.5))); } else if (v[o] < 2.6 || e.d < 2.5) flat.set(o, null); }
  for (const p of P) for (let k = Math.max(0, Math.floor((p.box[1] - 8 - z0) / res)); k < Math.min(H, (p.box[3] + 8 - z0) / res); k++) for (let i = Math.max(0, Math.floor((p.box[0] - 8 - x0) / res)); i < Math.min(W, (p.box[2] + 8 - x0) / res); i++) {
    const x = x0 + (i + 0.5) * res, z = z0 + (k + 0.5) * res, o = k * W + i; if (inPoly(p.ring, x, z)) flat.set(o, p.y);
  }
  for (const [o, y] of flat) v[o] = y ?? Math.min(v[o], FOOT + 0.4); return flat.size;
}

// A line inside a box, in pieces.
export function cutTo(p, [x0, z0, x1, z1]) { const out = []; let run = []; for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], dx = b[0] - a[0], dz = b[1] - a[1]; let t0 = 0, t1 = 1, ok = true; for (const [q, r] of [[-dx, a[0] - x0], [dx, x1 - a[0]], [-dz, a[1] - z0], [dz, z1 - a[1]]]) { if (Math.abs(q) < 1e-9) { if (r < 0) ok = false; continue; } const t = r / q; if (q < 0) t0 = Math.max(t0, t); else t1 = Math.min(t1, t); } if (!ok || t0 >= t1) { if (run.length > 1) out.push(run); run = []; continue; } const at = t => [a[0] + dx * t, a[1] + dz * t]; if (!run.length || t0 > 1e-9) { if (run.length > 1) out.push(run); run = [at(t0)]; } run.push(at(t1)); if (t1 < 1 - 1e-9) { out.push(run); run = []; } } if (run.length > 1) out.push(run); return out; }

// Their sides as walls for grow.js: the deck on the right, water on the left; at every point the heights of foot, deck and rim.
export function sides(box) { const out = []; for (const p of all()) if (near(box, p.box, 2)) for (const l of p.sides) for (const c of cutTo(l, box)) out.push({ k: LINE.WALL, p: c, y: c.map(() => [FOOT, p.y, p.y + RIM]), sides: c.slice(1).map(() => [PLACE.LOT, PLACE.LOT]), pier: true });
  for (const q of quays(box)) for (const c of cutTo(q.p, box)) { const h = ([x, z]) => { let best = 1e9, y = q.y[0]; for (let j = 1; j < q.p.length; j++) { const a = q.p[j - 1], b = q.p[j], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); if (d < best) { best = d; y = q.y[j - 1] + (q.y[j] - q.y[j - 1]) * t; } } return y; }; out.push({ k: LINE.WALL, p: c, y: c.map(p => { const y = h(p); return [q.wharf ? FOOT : FOOT + 0.3 /* grow.js draws piles under what stands deeper than two metres */, y, y + RIM]; }), sides: c.slice(1).map(() => [PLACE.LOT, PLACE.LOT]), pier: true }); } return out; }

// What is left of a footpath where it leads over a deck: there the whole deck is the path.
export function ashore(p) { const P = all().filter(q => p.some(a => a[0] > q.box[0] - 60 && a[0] < q.box[2] + 60 && a[1] > q.box[1] - 60 && a[1] < q.box[3] + 60)); if (!P.length) return [p]; const s = resample(p, 1), on = s.map(a => P.some(q => a[0] > q.box[0] && a[0] < q.box[2] && a[1] > q.box[1] && a[1] < q.box[3] && inPoly(q.ring, ...a))); if (!on.includes(true)) return [p]; const out = []; let run = []; s.forEach((a, i) => { if (!on[i]) { run.push(a); return; } if (run.length > 2) out.push(run); run = []; }); if (run.length > 2) out.push(run); return out; }

// A deck is open ground wherever the survey drew neither roadway nor sidewalk on it. v: PLACE of every square metre.
export function land(v, { W, H, x0, z0 }) { let n = 0; for (const p of all()) if (near([x0, z0, x0 + W, z0 + H], p.box)) for (let k = Math.max(0, Math.floor(p.box[1] - z0)); k < Math.min(H, p.box[3] - z0); k++) for (let i = Math.max(0, Math.floor(p.box[0] - x0)); i < Math.min(W, p.box[2] - x0); i++) { const o = k * W + i; if (v[o] !== PLACE.ROAD && v[o] !== PLACE.WALK && v[o] !== PLACE.LOT && inPoly(p.ring, x0 + i + 0.5, z0 + k + 0.5)) { v[o] = PLACE.LOT; n++; } } return n; }

// The parking apron on the north and east faces of the N7 quay runs
// right up to the coping. The survey blends the last two metres into
// the water. Continue each strip of pavement into that soft fringe.
export function paveQuay(id, [x0, z0, rx, rz]) {
  const wall = quays([x0, z0, x0 + W * rx, z0 + H * rz]).find(q => q.p[0][0] === x0 && q.p.at(-1)[1] === z0 + H * rz);
  if (!wall) return 0;
  let n = 0;
  for (let j = 1; j < wall.p.length; j++) {
    const [x, z] = wall.p[j - 1], [u, v] = wall.p[j], len = Math.hypot(u - x, v - z), dx = (u - x) / len, dz = (v - z) / len;
    const left = Math.max(0, Math.floor((Math.min(x, u) - 4 - x0) / rx)), right = Math.min(W, Math.ceil((Math.max(x, u) + 4 - x0) / rx));
    const top = Math.max(0, Math.floor((Math.min(z, v) - 4 - z0) / rz)), end = Math.min(H, Math.ceil((Math.max(z, v) + 4 - z0) / rz));
    for (let k = top; k < end; k++) for (let i = left; i < right; i++) {
      const o = k * W + i;
      if (id[o] < SOFT) continue;
      const a = x0 + (i + .5) * rx - x, b = z0 + (k + .5) * rz - z, s = Math.max(0, Math.min(len, a * dx + b * dz));
      if (Math.hypot(a - dx * s, b - dz * s) > 3.5) continue;
      const col = Math.floor((x + s * dx - 4 * dz - x0) / rx), row = Math.floor((z + s * dz + 4 * dx - z0) / rz);
      if (col < 0 || col >= W || row < 0 || row >= H) continue;
      const look = id[row * W + col];
      if (look && look < SOFT) { id[o] = look; n++; }
    }
  }
  return n;
}
