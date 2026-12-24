// The survey's terrain model leaves out what it took for structures: here and there a street that ends on a retaining wall, a ramp, the upper level of a street. In the raw scan such a surface is one smooth
// connected sheet lying above the terrain. This finds them on roadways and sidewalks and gives the terrain back what it lost.
//   node --max-old-space-size=10000 tools/bake/ground/repair.mjs [K3 …]    prints what it finds; sheet-ground.mjs and read.mjs use repaired()
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
import { WORK } from '../../data/lib.mjs'; import { openScan } from '../houses/roofs.mjs'; import { PLACE } from '../../../src/world/ground/facts.js';

export const FILE = path.join(WORK, 'raster/repair.json'); // sheet -> [[number of the cell, its height], ...]
const FLAT = 0.075, /* metres the surface may leave a plane 1.5 m across */ TILT = 0.45, LEAST = 0.4, MOST = 4.3, /* metres above the terrain; higher ones are bridges */ AREA = 30;

// T: { v, W, H, x0, z0 } one height a metre. street(x, z): is that roadway or sidewalk? -> list of { cells: [[index in T, height]], x, z, area, up }
export function risen(T, scan, street) {
  const { W, H, x0, z0, v } = T, s = 2, w = W * s, h = H * s, Y = new Float32Array(w * h).fill(NaN), ok = new Uint8Array(w * h), found = [];
  const i0 = Math.round((x0 - scan.x0) / scan.res), k0 = Math.round((z0 - scan.z0) / scan.res); for (let k = 0; k < h; k++) for (let i = 0; i < w; i++) { const a = i + i0, b = k + k0; if (a < 0 || b < 0 || a >= scan.W || b >= scan.H) continue; Y[k * w + i] = scan.filled(a, b); }
  for (let k = 1; k < h - 1; k++) for (let i = 1; i < w - 1; i++) { // planar over 3 x 3 cells?
    const o = k * w + i; if (!street(x0 + (i + 0.5) / s, z0 + (k + 0.5) / s)) continue; let m = 0, gx = 0, gz = 0, bad = false; for (let b = -1; b <= 1 && !bad; b++) for (let a = -1; a <= 1; a++) { const y = Y[o + b * w + a]; if (Number.isNaN(y)) { bad = true; break; } m += y; gx += a * y; gz += b * y; } if (bad) continue; m /= 9; gx /= 6; gz /= 6; if (Math.hypot(gx, gz) * s > TILT) continue; let e = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) e = Math.max(e, Math.abs(Y[o + b * w + a] - m - gx * a - gz * b)); if (e < FLAT) ok[o] = 1; }
  const seen = new Uint8Array(w * h), base = o => { const i = o % w, k = (o - i) / w; return v[(k >> 1) * W + (i >> 1)]; };
  for (let q = 0; q < w * h; q++) { if (!ok[q] || seen[q]) continue; const all = [q]; seen[q] = 1; for (let j = 0; j < all.length; j++) { const o = all[j], i = o % w; for (const n of [i ? o - 1 : -1, i < w - 1 ? o + 1 : -1, o - w, o + w]) if (n >= 0 && n < w * h && ok[n] && !seen[n] && Math.abs(Y[n] - Y[o]) < 0.2) { seen[n] = 1; all.push(n); } }
    // within a sheet that is mostly right, patches that lie above the terrain
    const mark = new Set(all.filter(o => { const d = Y[o] - base(o); return d > LEAST && d < MOST; })); if (mark.size < AREA * s * s) continue; const done = new Set(); for (const o0 of mark) { if (done.has(o0)) continue; const l = [o0]; done.add(o0); for (let j = 0; j < l.length; j++) { const o = l[j]; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const n = o + b * w + a; if (mark.has(n) && !done.has(n)) { done.add(n); l.push(n); } } } if (l.length < AREA * s * s) continue; const up = l.map(o => Y[o] - base(o)).sort((a, b) => a - b); let x = 0, z = 0; for (const o of l) { x += o % w; z += Math.floor(o / w); } found.push({ cells: l, sheet: all, x: x0 + x / l.length / s, z: z0 + z / l.length / s, area: l.length / s / s, whole: all.length / s / s, up: up[up.length >> 1], most: up.at(-1) }); } }
  return { found, Y, w, h };
}

// Only where a street that is driven runs over the patch, and no bridge near it: containers, trucks, ramps of freeways and platforms look much the same from above.
async function main() {
  const { factsOf, terrainOf } = await import('./read.mjs'), { boxOf } = await import('../../../src/world/sheets.js'), only = process.argv.slice(2), dir = 'public/world/sheets', HAND = [1.1, 0.2], long = p => { let l = 0; for (let i = 1; i < p.length; i++) l += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return l; };
  const osm = JSON.parse(fs.readFileSync(path.join(WORK, 'osm/city.json'))).ways.filter(w => w.p.length > 1 && w.t.highway), at = w => w.p.map(q => [q[0] + HAND[0], q[1] + HAND[1]]), driven = osm.filter(w => /^(trunk|primary|secondary|tertiary|residential|unclassified|living_street|service)(_link)?$/.test(w.t.highway) && !w.t.bridge && !w.t.tunnel && (w.t.name || w.t.highway !== 'service') && long(w.p) > 6).map(at), decks = osm.filter(w => w.t.bridge && w.t.bridge !== 'no').map(at);
  const each = (p, step, f) => { let left = 0; for (let i = 1; i < p.length; i++) { const l = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); let s = left; for (; s < l; s += step) f(p[i - 1][0] + (p[i][0] - p[i - 1][0]) * s / l, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * s / l); left = s - l; } };
  const names = fs.readdirSync(dir).filter(n => /^[A-O]\d+$/.test(n) && (!only.length || only.includes(n)) && fs.existsSync(path.join(WORK, 'raster', `dem_${n}.json`))), out = fs.existsSync(FILE) && only.length ? JSON.parse(fs.readFileSync(FILE)) : {}, scan = openScan([-8048, -3408, 5520, 10736]);
  for (const n of names) {
    const T = terrainOf(n, { raw: true }), box = boxOf(n), over = new Uint8Array(T.W * T.H), inside = (x, z) => x > T.x0 + 1 && z > T.z0 + 1 && x < T.x0 + T.W - 1 && z < T.z0 + T.H - 1, cand = []; void box; for (const p of decks) each(p, 2, (x, z) => { for (let b = -7; b <= 7; b++) for (let a = -7; a <= 7; a++) if (inside(x + a, z + b)) over[Math.floor(z + b - T.z0) * T.W + Math.floor(x + a - T.x0)] = 1; });
    for (const p of driven) { let run = []; const flush = () => { if (run.length >= 6) { const d = run.map(q => q[2]).sort((a, b) => a - b)[run.length >> 1]; if (d > LEAST && d < MOST) cand.push(run.slice()); } run = []; }; each(p, 1, (x, z) => { if (!inside(x, z) || over[Math.floor(z - T.z0) * T.W + Math.floor(x - T.x0)]) return flush(); const d = scan.at(x, z) - T.at(x, z); if (d > LEAST && d < MOST) run.push([x, z, d]); else flush(); }); flush(); }
    delete out[n]; if (!cand.length) continue; const D = n === 'J3' ? null : await factsOf(n), cellAt = (x, z) => Math.floor(z - T.z0) * T.W + Math.floor(x - T.x0), zone = new Uint8Array(T.W * T.H); for (const r of cand) for (const [x, z] of r) for (let b = -16; b <= 16; b++) for (let a = -16; a <= 16; a++) if (inside(x + a, z + b)) zone[cellAt(x + a, z + b)] = 1;
    const { found, Y, w } = risen(T, scan, (x, z) => { const o = cellAt(x, z); return zone[o] && !over[o] && !(D && D.what[o] === PLACE.LOT); }), high = new Map();
    for (const f of found) {
      const on = new Set(f.cells); let run = 0; for (const r of cand) for (const [x, z] of r) if (on.has(Math.floor((z - T.z0) * 2) * w + Math.floor((x - T.x0) * 2))) run++; if (run < 4 || f.up > 3.7) continue; console.log(n, f.x.toFixed(0), f.z.toFixed(0), f.area.toFixed(0), 'm2 of', f.whole.toFixed(0), 'up', f.up.toFixed(2), 'to', f.most.toFixed(2), run, 'm of street');
      const per = new Map(); for (const o of f.sheet) { const a = o % w, b = (o - a) / w, c = (b >> 1) * T.W + (a >> 1), l = per.get(c); if (l) l.push(Y[o]); else per.set(c, [Y[o]]); } for (const [c, l] of per) { l.sort((a, b) => a - b); const y = l[l.length >> 1]; if (Math.abs(y - T.v[c]) > 0.06) high.set(c, y); }
    }
    // Under parked cars, trees and rails the surface goes on: cells between those that are known, as long as the terrain lies lower there too.
    for (let pass = 0; pass < 5; pass++) { const more = new Map(); for (const c of high.keys()) for (const q of [c - 1, c + 1, c - T.W, c + T.W]) { if (high.has(q) || more.has(q) || !zone[q]) continue; let n4 = 0, sum = 0, ws = 0; for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) for (let r = 1; r <= 4; r++) { const y = high.get(q + b * r * T.W + a * r); if (y !== undefined) { n4++; sum += y / r; ws += 1 / r; break; } } if (n4 >= 3) more.set(q, sum / ws); } for (const [q, y] of more) if (y > T.v[q] + 0.06) high.set(q, y); }
    if (high.size) out[n] = [...high].map(([c, y]) => [c, +y.toFixed(2)]);
  }
  fs.writeFileSync(FILE, JSON.stringify(out)); console.log(Object.entries(out).map(([n, l]) => `${n} ${l.length} m2`).join(', '));
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) await main();
