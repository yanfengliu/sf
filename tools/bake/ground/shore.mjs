// The beaches as the surf (tools/bake/surf.mjs, src/world/surf.js) needs it: from the waterline up to thirty metres the sand lies exactly where the wash runs over it, below the line it falls away under the waves. Without this the scan's single waves stand out of the water as teeth.
import fs from 'node:fs'; import path from 'node:path'; import { WORK } from '../../data/lib.mjs';
export const FILE = path.join(WORK, 'shore.json');
let S;
// Changes the heights v of a grid (terrainOf in read.mjs) in place.
export function shore({ v, W, H, x0, z0, res }) {
  S ??= fs.existsSync(FILE) ? [JSON.parse(fs.readFileSync(FILE))].flat() : []; let done = 0;
  for (const { at, up, back, sea } of S) { const n = at.length; let k = 0; if (!n || z0 > at[n - 1][1] || z0 + H * res < at[0][1] || !at.some(p => p[0] > x0 - 450 && p[0] < x0 + W * res + 90)) continue;
  for (let j = 0; j < H; j++) { const z = z0 + (j + 0.5) * res; if (z < at[0][1] || z > at[n - 1][1]) continue; while (k + 1 < n && at[k + 1][1] < z) k++;
    for (let i = 0; i < W; i++) { const x = x0 + (i + 0.5) * res, far = at[k][0] - x; if (far < -60 || far > 420) continue; // the row that this place lies on: the line bends, so the ones nearby are tried
      let q = k, best = 1e9; for (let o = Math.max(0, k - 24); o <= Math.min(n - 1, k + 24); o++) { const a = Math.abs((x - at[o][0]) * -at[o][3] + (z - at[o][1]) * at[o][2]); if (a < best) { best = a; q = o; } } const [ax, az, ox, oz] = at[q], d = (x - ax) * ox + (z - az) * oz, c = j * W + i;
      if (d >= 0) { const y = sea - 0.08 - 0.03 * Math.min(d, 60) - 0.012 * Math.max(0, Math.min(d, 400) - 60); if (v[c] > y) { v[c] = y; done++; } continue; } const b = -d; if (b > 34) continue;
      let y = sea, p = 0; for (let e = 0; e < back.length; e++) { if (b <= back[e] || e === back.length - 1) { const t = Math.min(1, (b - p) / (back[e] - p)), low = e ? up[q][e - 1] : 0; y = sea + low + (up[q][e] - low) * t; break; } p = back[e]; } const w = Math.min(1, Math.max(0, (34 - b) / 12)); v[c] += (y - v[c]) * w; done++; } } }
  return done;
}
