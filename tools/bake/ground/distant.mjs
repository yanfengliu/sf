// The last part of the distant road texture. Use the lines after sealing
// and the same two metres per pixel and decimetres as roads.bin. A camera
// moving into a southern sheet should meet the street it saw from above.
import fs from 'node:fs';
import path from 'node:path';
import { OUT } from '../../build/geo.mjs';
import { STREETS } from '../../../src/world/places.js';
import { boxOf } from '../../../src/world/sheets.js';
import { LINE, MARGIN, PLACE, lines } from '../../../src/world/ground/facts.js';
import { clamp } from '../lib.mjs';
import { factsOf } from './read.mjs';
import { COUNTY } from './south.mjs';

const W = STREETS.w / 2, END = STREETS.z0 + STREETS.farH;
const outside = 198, inside = 88;

export async function distant(names, trial) {
  const data = new Uint8Array(W * (END - COUNTY));
  for (let i = 0; i < data.length; i += 2) data[i] = outside;
  const dir = path.join(OUT, 'sheets');
  for (const n of names) {
    const [x0, z0, x1, z1] = boxOf(n);
    if (z1 <= COUNTY || z0 >= END) continue;
    const D = await factsOf(n, trial && fs.existsSync(path.join(trial, n, 'ground.bin')) ? trial : dir);
    const i0 = Math.max(0, (x0 - STREETS.x0) / 2), i1 = Math.min(W, (x1 - STREETS.x0) / 2);
    const j0 = Math.max(0, (z0 - COUNTY) / 2), j1 = Math.min((END - COUNTY) / 2, (z1 - COUNTY) / 2);
    if (i1 <= i0 || j1 <= j0) continue;
    const stride = x1 - x0 + 2 * MARGIN;
    const kind = (x, z) => D.what[(Math.floor(z) - z0 + MARGIN) * stride + Math.floor(x) - x0 + MARGIN];
    const closest = new Float32Array((i1 - i0) * (j1 - j0)).fill(49);
    for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) {
      if (kind(STREETS.x0 + i * 2 + 1, COUNTY + j * 2 + 1) === PLACE.ROAD) data[2 * (j * W + i)] = inside;
    }
    lines(D.lp, D.ln, (p, id) => {
      const k = D.lk[id];
      if (k === LINE.LOT || k === LINE.WALL) return;
      for (let v = 1; v < p.length; v++) {
        let a = p[v - 1], b = p[v];
        if (k === LINE.MOUTH) [a, b] = [b, a];
        const u = b[0] - a[0], w = b[1] - a[1], l2 = u * u + w * w;
        if (l2 < 1e-6) continue;
        const l = Math.sqrt(l2), nx = -w / l, nz = u / l;
        const xMin = Math.max(i0, Math.floor((Math.min(a[0], b[0]) - STREETS.x0 - 7) / 2));
        const xMax = Math.min(i1, Math.ceil((Math.max(a[0], b[0]) - STREETS.x0 + 7) / 2));
        const zMin = Math.max(j0, Math.floor((Math.min(a[1], b[1]) - COUNTY - 7) / 2));
        const zMax = Math.min(j1, Math.ceil((Math.max(a[1], b[1]) - COUNTY + 7) / 2));
        for (let j = zMin; j < zMax; j++) for (let i = xMin; i < xMax; i++) {
          const x = STREETS.x0 + i * 2 + 1, z = COUNTY + j * 2 + 1;
          const t = clamp(((x - a[0]) * u + (z - a[1]) * w) / l2, 0, 1);
          const qx = a[0] + t * u, qz = a[1] + t * w, dx = x - qx, dz = z - qz;
          const e = dx * dx + dz * dz, h = (j - j0) * (i1 - i0) + i - i0;
          if (e >= closest[h]) continue;
          closest[h] = e;
          const o = 2 * (j * W + i);
          // Trust the precise normal across a kerb. At a corner use the
          // classified cell to choose which side contains the pavement.
          const on = t > 0 && t < 1 && e < 1 ? dx * nx + dz * nz < 0 : kind(x, z) === PLACE.ROAD;
          data[o] = clamp(128 + Math.round((on ? -10 : 10) * Math.sqrt(e)), inside, outside);
          let width = 0;
          if (k === LINE.CURB || k === LINE.ISLAND || k === LINE.MOUTH) {
            const walk = k === LINE.ISLAND ? PLACE.ISLE : PLACE.WALK;
            for (let r = 0.5; r <= 6; r += 0.25) {
              if (kind(qx + nx * r, qz + nz * r) !== walk) break;
              width = r + 0.125;
            }
          }
          data[o + 1] = Math.round(width / 0.16);
        }
      }
    });
  }
  return { array: data, size: 2, row: W };
}
