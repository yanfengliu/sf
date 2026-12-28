// node tools/stairground.mjs [trial folder containing streets.bin]
// Check the triangles the browser receives. Sampling just the survey misses
// a coping stone at the Hyde gate and long triangles across the old bank.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { unpack } from './bake/pack.mjs';
import { parkAt, parkDeck, parkHeight, parkPath } from '../regions/russian-hill/francisco.plan.js';
import { courtAt, courtBands, courtLevel, courtPath } from '../regions/russian-hill/court.plan.js';

const root = process.argv[2] ?? 'public/world';
const meshes = await unpack(fs.readFileSync(path.join(root, 'streets.bin')));
const cells = new Map();
const key = (x, z) => Math.floor(x) * 2048 + Math.floor(z);
for (const { data } of meshes) {
  if (!data?.position) continue;
  const P = data.position.array, T = data.aT.array, I = data.index.array;
  for (let i = 0; i < I.length; i += 3) {
    const k = T[I[i] * 4];
    if (k >= 7 && k <= 11) continue; // vertical faces, paint and covers
    const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3;
    const x = P[a], z = P[a + 2], y = P[a + 1];
    const l = Math.min(x, P[b], P[c]), r = Math.max(x, P[b], P[c]);
    const t = Math.min(z, P[b + 2], P[c + 2]), d = Math.max(z, P[b + 2], P[c + 2]);
    if ((l > -40 || r < -85 || t > -228 || d < -248) &&
        (l > -232 || r < -276 || t > -497 || d < -545)) continue;
    const u = P[b] - x, v = P[b + 2] - z, s = P[c] - x, w = P[c + 2] - z;
    const det = u * w - s * v, h = P[b + 1] - y, g = P[c + 1] - y;
    if (Math.abs(det) < 1e-9) continue;
    function height(X, Z) {
      const m = ((X - x) * w - (Z - z) * s) / det;
      const n = ((Z - z) * u - (X - x) * v) / det;
      return m < -1e-7 || n < -1e-7 || m + n > 1.0000001 ? -Infinity : y + m * h + n * g;
    }
    for (let a = Math.floor(l); a <= r; a++) for (let b = Math.floor(t); b <= d; b++) {
      const id = key(a, b);
      if (!cells.has(id)) cells.set(id, []);
      cells.get(id).push(height);
    }
  }
}

let n = 0;
function check(x, z, y, join = false) {
  let h = -Infinity;
  for (const height of cells.get(key(x, z)) ?? []) h = Math.max(h, height(x, z));
  assert(Number.isFinite(h) && h - y <= 0.02 && (!join || y - h < 0.035),
    `ground at ${x}, ${z} is ${h}, expected ${join ? 'a join to' : 'at or below'} ${y}`);
  n++;
}

for (let i = 1; i < parkDeck.length; i++) {
  const a = parkDeck[i - 1][0], b = parkDeck[i][0], steps = Math.ceil((b - a) / 0.025);
  for (let j = 0; j <= steps; j++) for (let k = -18; k <= 18; k++) {
    const u = a + (b - a) * j / steps, v = k * 0.05;
    check(...parkAt(u, v), parkHeight(u, v));
  }
}
for (const band of courtBands) {
  const [a, b, c, d] = band;
  for (let u = a + 0.04; u < b - 0.03; u += 0.05) for (let v = c + 0.04; v < d - 0.03; v += 0.05) {
    check(...courtAt(u, v), courtLevel(band, u, v));
  }
}
for (const route of [parkPath, courtPath]) for (const p of [route[0], route.at(-1)]) check(...p, true);
console.log(n, 'samples clear below both stairways, all four ends meet their approaches');
