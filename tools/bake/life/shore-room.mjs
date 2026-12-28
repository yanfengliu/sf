// At the south end of the bridge the sloping gardens and the narrow
// walk at the toll plaza are metres above the forecourt. The low ground
// raster samples every two metres. Rebuild the actual paving for these
// three sheets to check each short walk from a footway to a standing spot.
import path from 'node:path';
import { ROOT } from '../../life/open.mjs';
import { hands } from '../../lib/hand.mjs';
import { factsOf } from '../ground/read.mjs';
import { grow } from '../../../src/world/ground/grow.js';
import { Lay } from '../../../src/world/ground/lay.js';
import { WAY } from '../../../src/life/way.js';
import { shorePlaces } from '../../../src/life/shore.js';

const cross = new Set([WAY.SIGNAL, WAY.MARKED, WAY.PLAIN]);

export async function shoreRoom(sheet, g, W, f, edges, clear) {
  if (!['E3', 'F3', 'G3'].includes(sheet)) return null;
  const { plaza, views, field } = shorePlaces(W), places = new Set([plaza, ...views, ...field]);
  const box = g.inner;
  const source = await factsOf(sheet, path.join(ROOT, 'public/world/sheets'));
  const { lay } = grow(source, box, (await hands()).of(sheet));
  const ground = new Lay(lay.P, lay.I, lay.K, box);
  const height = (x, z) => ground.at(x, z);
  // Match the centimetre steps used by nets(). The last few centimetres
  // matter at the edge of the planter and at the end of each street wall.
  const cx = (box[0] + box[2]) / 2, cz = (box[1] + box[3]) / 2;
  const snap = (x, base, step) => base + Math.fround(Math.round(Math.fround(Math.fround(x) - base) / step) * step);
  const { a, b, kind } = W.walk;
  const parent = new Map(), root = u => {
    while (parent.has(u)) u = parent.get(u);
    return u;
  };
  for (const e of edges) {
    const i = root(a[e]), j = root(b[e]);
    if (i !== j) parent.set(i, j);
  }
  // The player can leave the route early for a closer path on the same
  // connected network. Keep the short final walk on the same terrace.
  function fit(l, area) {
    if (l < 0 || !places.has(l) || !area.n) return;
    const e = W.spot(l) >> 8, group = root(a[e]), near = [];
    for (const i of edges) {
      if (cross.has(kind[i]) || root(a[i]) !== group) continue;
      const p = f.edge(i).p.map(([x, z]) => [snap(x, cx, .02), snap(z, cz, .02)]);
      for (let j = 1; j < p.length; j++) {
        const [x, z] = p[j - 1], [u, v] = p[j];
        if (Math.min(x, u) > area.x + 145 || Math.max(x, u) < area.x - 145 ||
            Math.min(z, v) > area.z + 145 || Math.max(z, v) < area.z - 145) continue;
        const dx = u - x, dz = v - z;
        near.push([x, z, dx, dz, dx * dx + dz * dz || 1]);
      }
    }
    function safe(x, z) {
      if (!(height(x, z) > .45)) return false;
      for (const d of [.32, .35, .39]) {
        const grade = Math.hypot(height(x + d, z) - height(x - d, z), height(x, z + d) - height(x, z - d)) / (2 * d);
        if (!(grade < .17)) return false;
      }
      let low = 60 * 60, u, v;
      for (const [ax, az, dx, dz, len] of near) {
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / len));
        const d = (ax + dx * t - x) ** 2 + (az + dz * t - z) ** 2;
        if (d < low) { low = d; u = ax + dx * t; v = az + dz * t; }
      }
      if (u === undefined || !clear(u, v, x, z)) return false;
      const count = Math.max(1, Math.ceil(Math.sqrt(low) / .2));
      let y = height(u, v);
      for (let j = 1; j <= count; j++) {
        const px = u + (x - u) * j / count, pz = v + (z - v) * j / count;
        if (g.room(px, pz) < .30) return false;
        const h = height(px, pz);
        if (!(h >= .43 && Math.abs(h - y) <= .15)) return false;
        y = h;
      }
      return true;
    }
    let keep = 0, usual = 0;
    const c = area.cells;
    for (let j = 0; j < area.n; j++) {
      const i = j * 3;
      if (!safe(snap(c[i], cx, .05), snap(c[i + 1], cz, .05))) continue;
      if (j < area.usual) usual++;
      c.copyWithin(3 * keep++, i, i + 3);
    }
    if (keep < 40) throw Error(sheet + ' insufficient reachable ground along the shore');
    area.cells = c.slice(0, 3 * keep);
    area.n = keep;
    area.usual = usual;
  }
  const terrace = i => {
    const k = views.indexOf(i);
    if (i >= 0 && k >= 0) return { at: k ? [-4925, -761] : [-4958, -729], r: 10, view: [-5140, -1350], full: true };
  };
  return { fit, terrace };
}
