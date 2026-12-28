// The two sides of a street can be surveyed in separate sheets. In the
// southern extension a side is a contour, simplified from opposite ends.
// Even a few centimetres between the two crossings leaves an open curb.
import { boxOf } from '../../../src/world/sheets.js';
import { LINE, lines } from '../../../src/world/ground/facts.js';
import { COUNTY, END } from './south.mjs';

function cuts(D, box) {
  const sides = [[], [], [], []];
  if (box[3] < COUNTY) return sides;
  lines(D.lp, D.ln, (p, i) => {
    const k = D.lk[i];
    if (k !== LINE.CURB && k !== LINE.VERGE && k !== LINE.LOT) return;
    for (let j = 1; j < p.length; j++) {
      const a = p[j - 1], b = p[j];
      if (Math.max(a[1], b[1]) < COUNTY) continue;
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (let s = 0; s < 4; s++) {
        const u = s & 1, v = 1 - u, delta = b[u] - a[u];
        if (!d || Math.abs(delta) < d * 0.12) continue;
        const t = (box[s] - a[u]) / delta;
        if (!(t >= 0 && t < 1)) continue;
        const at = a[v] + (b[v] - a[v]) * t, z = u ? box[s] : at;
        if (at < box[v] + 0.5 || at > box[v + 2] - 0.5 || z <= COUNTY || z >= END) continue;
        sides[s].push({ i, j, k, at, x: (b[0] - a[0]) / d, z: (b[1] - a[1]) / d });
      }
    }
  });
  return sides;
}

function mate(a, side) {
  let best = null, dist = 0.40;
  for (const b of side) {
    if (a.k !== b.k || a.x * b.x + a.z * b.z < 0.94) continue;
    const d = Math.abs(a.at - b.at);
    if (d < dist) { best = b; dist = d; }
  }
  return best;
}

// Match in both directions, preserving the original survey and all point
// numbers. Pins are rebuilt on each hem pass, never accumulated.
export function joinContours(files, beside) {
  const sides = new Map(), pins = new Map();
  for (const [n, { D }] of files) {
    sides.set(n, cuts(D, boxOf(n)));
    pins.set(n, []);
  }
  for (const [n, side] of sides) for (const s of [2, 3]) {
    const other = beside(n, s === 2 ? 1 : 0, s === 3 ? 1 : 0), next = sides.get(other)?.[s - 2];
    if (!next) continue;
    for (const a of side[s]) {
      const b = mate(a, next);
      if (!b || mate(b, side[s]) !== a || Math.abs(a.at - b.at) < 0.002) continue;
      const edge = boxOf(n)[s], at = (a.at + b.at) / 2;
      const x = s === 2 ? edge : at, z = s === 3 ? edge : at;
      pins.get(n).push(a.i, a.j, x, z);
      pins.get(other).push(b.i, b.j, x, z);
    }
  }
  return pins;
}
