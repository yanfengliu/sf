// The ground of one sheet as the page draws it, for scripts that check or draw it: heights, what every spot is, its lines, its stairs. The home sheet comes from streets.bin, the others are grown.
import fs from 'node:fs'; import path from 'node:path';
import { WORK } from '../../data/lib.mjs'; import { OUT } from '../../build/geo.mjs'; import { unpack } from '../pack.mjs'; import { shore } from './shore.mjs';
import { grow } from '../../../src/world/ground/grow.js'; import { Lay } from '../../../src/world/ground/lay.js'; import { PATH, PLACE, lines } from '../../../src/world/ground/facts.js'; import { boxOf } from '../../../src/world/sheets.js';

export const factsOf = async (s, dir = process.env.SF_SHEETS || path.join(OUT, 'sheets')) => Object.fromEntries(Object.entries((await unpack(fs.readFileSync(path.join(dir, s, 'ground.bin'))))[0].data).map(([k, v]) => [k, v.array]));

// flights: false leaves the stairs out, so that one sees what lies below them. at() gives null and kind() 255 where nothing is known.
export async function groundOf(sheet, hand = null, { flights = true } = {}) {
  const box = boxOf(sheet), steps = [], edges = []; if (sheet !== 'J3' || process.env.SF_SHEETS) {
    const D = await factsOf(sheet), pa = flights ? D.pa : D.pa.slice(); lines(D.pp, D.pn, (p, i) => { if (D.pa[i * 4] === PATH.STEPS) { steps.push(p.map(q => [...q])); if (!flights) pa[i * 4] = 99; } }); lines(D.lp, D.ln, (p, i) => edges.push([p, D.lk[i]]));
    const g = grow({ ...D, pa }, box, hand), lay = new Lay(g.lay.P, g.lay.I, g.lay.K, box); return { box, steps, edges, at: (x, z) => lay.at(x, z), kind: (x, z) => lay.kind(x, z), step: null };
  }
  // Every triangle of the streets, the highest wins. step(x, z): does a flight lie there?
  const items = await unpack(fs.readFileSync(path.join(OUT, 'streets.bin'))), s = 4, W = Math.round((box[2] - box[0]) * s), H = Math.round((box[3] - box[1]) * s), Z = new Float32Array(W * H).fill(-1e9), K = new Uint8Array(W * H).fill(255), F = new Uint8Array(W * H);
  for (const it of items) { if (!it.data?.position) continue; const P = it.data.position.array, T = it.data.aT.array, I = it.data.index.array; for (let q = 0; q < I.length; q += 3) { const a = I[q], b = I[q + 1], c = I[q + 2], k = T[a * 4]; if (k >= 7 && k <= 11) continue; const ax = (P[a * 3] - box[0]) * s, az = (P[a * 3 + 2] - box[1]) * s, bx = (P[b * 3] - box[0]) * s, bz = (P[b * 3 + 2] - box[1]) * s, cx = (P[c * 3] - box[0]) * s, cz = (P[c * 3 + 2] - box[1]) * s, d = (bx - ax) * (cz - az) - (bz - az) * (cx - ax); if (Math.abs(d) < 1e-6) continue;
    for (let v = Math.max(0, Math.floor(Math.min(az, bz, cz))), v1 = Math.min(H - 1, Math.ceil(Math.max(az, bz, cz))); v <= v1; v++) for (let u = Math.max(0, Math.floor(Math.min(ax, bx, cx))), u1 = Math.min(W - 1, Math.ceil(Math.max(ax, bx, cx))); u <= u1; u++) { const px = u + 0.5, pz = v + 0.5, w1 = ((px - ax) * (cz - az) - (pz - az) * (cx - ax)) / d, w2 = ((bx - ax) * (pz - az) - (bz - az) * (px - ax)) / d; if (w1 < 0 || w2 < 0 || w1 + w2 > 1) continue; const i = v * W + u; if (k === 6) { F[i] = 1; if (!flights) continue; } const y = P[a * 3 + 1] + (P[b * 3 + 1] - P[a * 3 + 1]) * w1 + (P[c * 3 + 1] - P[a * 3 + 1]) * w2; if (y > Z[i]) { Z[i] = y; K[i] = k; } } } }
  const cell = (x, z) => { const u = Math.floor((x - box[0]) * s), v = Math.floor((z - box[1]) * s); return u < 0 || v < 0 || u >= W || v >= H ? -1 : v * W + u; }, as = { 0: PLACE.ROAD, 1: PLACE.WALK, 5: PLACE.APRON, 6: PLACE.WALK, 12: PLACE.WALK };
  return { box, steps, edges, at: (x, z) => { const i = cell(x, z); return i < 0 || Z[i] < -1e8 ? null : Z[i]; }, kind: (x, z) => { const i = cell(x, z); return i < 0 || K[i] === 255 ? 255 : as[K[i]] ?? PLACE.LOT; }, step: (x, z) => { const i = cell(x, z); return i >= 0 && F[i] > 0; } };
}

// The laser scan's terrain of a sheet, one value a metre, smoothly in between; with the street surfaces the survey had left out (repair.mjs) and the ocean's beach under the surf (shore.mjs), unless raw.
let lost = null;
export function terrainOf(sheet, { raw = false } = {}) {
  const f = path.join(WORK, 'raster', `dem_${sheet}`); if (!fs.existsSync(f + '.json')) return null; const j = JSON.parse(fs.readFileSync(f + '.json')), b = fs.readFileSync(f + '.f32'), v = new Float32Array(b.buffer, b.byteOffset, b.length / 4), { W, H, x0, z0, res = 1 } = j; if (!raw) { const f = path.join(WORK, 'raster/repair.json'); lost ??= fs.existsSync(f) ? JSON.parse(fs.readFileSync(f)) : {}; for (const [o, y] of lost[sheet] ?? []) v[o] = y; shore({ v, W, H, x0, z0, res }); }
  const at = (x, z) => { const u = Math.max(0, Math.min(W - 1.001, (x - x0) / res - 0.5)), w = Math.max(0, Math.min(H - 1.001, (z - z0) / res - 0.5)), i = u | 0, k = w | 0, f = u - i, g = w - k, o = k * W + i; return (v[o] * (1 - f) + v[o + 1] * f) * (1 - g) + (v[o + W] * (1 - f) + v[o + W + 1] * f) * g; }; return { v, W, H, x0, z0, res, at };
}
