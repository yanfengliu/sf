// How far the city's curb outlines (data/work/curbs-city.json) lie from the real curbs, as a smooth field: the old map fits well in shape but is shifted by up to half a metre, differently in every quarter.
// The new digital curb of the city lies on the real curbs (tools/data/offsets.mjs), so each sheet's shift is fitted against it. Around the detailed sheet the field goes to zero: its curbs were built from the unshifted map.
//   node --max-old-space-size=8000 tools/bake/curb-offset.mjs -> data/work/curb-offset.json
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url'; import { WORK } from '../data/lib.mjs'; import { Segments, clamp, dist, project } from './lib.mjs'; import { GRID, HOME, boxOf } from '../../src/world/sheets.js';
const FILE = path.join(WORK, 'curb-offset.json'), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// -> f(x, z): what to add to a place of the old map.
export function offsets() {
  const { cols, rows, v } = JSON.parse(fs.readFileSync(FILE)), b = boxOf(HOME), at = (c, r) => v[clamp(r, 0, rows - 1) * cols + clamp(c, 0, cols - 1)];
  return (x, z) => { const u = (x - GRID.x0) / GRID.w - 0.5, w = (z - GRID.z0) / GRID.h - 0.5, c = Math.floor(u), r = Math.floor(w), fu = u - c, fw = w - r, p = at(c, r), q = at(c + 1, r), s = at(c, r + 1), t = at(c + 1, r + 1), d = Math.hypot(Math.max(b[0] - x, 0, x - b[2]), Math.max(b[1] - z, 0, z - b[3])), k = smooth(0, 90, d); return [0, 1].map(i => k * ((p[i] * (1 - fu) + q[i] * fu) * (1 - fw) + (s[i] * (1 - fu) + t[i] * fu) * fw)); };
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { load, SHEETS } = await import('../data/index.mjs'), C = JSON.parse(fs.readFileSync(path.join(WORK, 'curbs-city.json'))), segs = new Segments(8); for (const c of C) segs.line(c.p, !!c.c, c); const raw = [];
  for (const s of SHEETS) {
    const S = []; for (const l of load('curblines', { sheet: s })) for (const line of Array.isArray(l.line[0][0]) ? l.line : [l.line]) for (let i = 1; i < line.length; i++) { const A = line[i - 1], B = line[i], len = dist(A, B); if (len < 2) continue; for (let d = 1; d < len; d += 3) { const x = A[0] + (B[0] - A[0]) * d / len, z = A[1] + (B[1] - A[1]) * d / len, n = segs.near(x, z, 2.5); if (!n.tag) continue; const U = n.tag.c ? [...n.tag.p, n.tag.p[0]] : n.tag.p, q = project(U, x, z), u = U[q.i], v = U[q.i + 1], nx = -(B[1] - A[1]) / len, nz = (B[0] - A[0]) / len; S.push([nx, nz, (x - u[0] - (v[0] - u[0]) * q.t) * nx + (z - u[1] - (v[1] - u[1]) * q.t) * nz]); } }
    let w = S.map(() => 1), X = 0, Z = 0; for (let it = 0; it < 8 && S.length; it++) { let a = 0, b = 0, c = 0, p = 0, q = 0; S.forEach(([nx, nz, e], i) => { a += w[i] * nx * nx; b += w[i] * nx * nz; c += w[i] * nz * nz; p += w[i] * nx * e; q += w[i] * nz * e; }); const D = a * c - b * b; if (D < 1e-3) break; X = (p * c - q * b) / D; Z = (a * q - b * p) / D; w = S.map(([nx, nz, e]) => 1 / (0.05 + Math.abs(e - nx * X - nz * Z))); } raw.push([X, Z, S.length]);
  }
  // Sheets with little to go by take over from their neighbours; all are evened out a little.
  const { cols, rows } = GRID, v = raw.map((_, k) => { const c = k % cols, r = Math.floor(k / cols); let x = 0, z = 0, n = 1e-9; for (let R = 1; R < 9 && n < 4000; R++) { x = z = 0; n = 1e-9; for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const a = c + i, b = r + j; if (a < 0 || b < 0 || a >= cols || b >= rows) continue; const [X, Z, N] = raw[b * cols + a], w = Math.min(N, 9000) * Math.exp(-(i * i + j * j) * 1.6); x += X * w; z += Z * w; n += w; } } return [+(x / n).toFixed(3), +(z / n).toFixed(3)]; });
  fs.writeFileSync(FILE, JSON.stringify({ cols, rows, v })); console.log('fitted on', raw.reduce((a, q) => a + q[2], 0), 'places; K3', v[SHEETS.indexOf('K3')], 'E5', v[SHEETS.indexOf('E5')], 'H10', v[SHEETS.indexOf('H10')]);
}
