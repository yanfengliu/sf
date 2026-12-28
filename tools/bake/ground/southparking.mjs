// Where the digital curb ends, reserve the gaps first. Then the usual
// seating pass picks the models and checks their corners, wheels and lane.
import { LINE, PLACE, WAY, lines, turnOf } from '../../../src/world/ground/facts.js';
import { Segments, clamp, dist, inBox, resample } from '../lib.mjs';
import { COUNTY } from './south.mjs';

// Feed workers just the local survey and stops, including those across
// a sheet boundary. A zero-space record is a reason to leave a gap too.
export function parkingLimits(box, curbs, stops) {
  const limits = [];
  for (const c of curbs) {
    if (c.z + c.length < COUNTY || !inBox(box, c.x, c.z, -c.length - 5)) continue;
    limits.push({ line: c.line, gap: 3.2 });
  }
  for (const { x, z } of stops) if (inBox(box, x, z, -20)) limits.push({ x, z, gap: 12 });
  return limits;
}

export function southernParking(D, box, lay, pieces, limits, houses) {
  const blocked = new Segments(8), ways = new Segments(10), homes = new Segments(25);
  const keep = (x, z, r) => blocked.add([x, z], [x, z], r);
  for (const p of limits) {
    if (p.line) blocked.line(p.line, false, p.gap);
    else keep(p.x, p.z, p.gap);
  }
  for (const p of pieces) blocked.line(p.line, false, 2.8);
  for (let i = 0; i < houses.length; i += 4) {
    const a = [houses[i], houses[i + 1]];
    if (a[1] > COUNTY - 42) homes.add(a, a, true);
  }
  for (let i = 0; i < D.dw.length; i++) keep(D.dp[2 * i], D.dp[2 * i + 1], D.dw[i] / 20 + 0.65);
  for (let i = 0; i < D.jr.length; i++) keep(D.jp[2 * i], D.jp[2 * i + 1], D.jr[i] / 10 + 4.5);
  for (let i = 0; i < D.ck.length; i++) {
    const t = turnOf(D.ca[2 * i]), at = d => [D.cq[2 * i] + Math.cos(t) * d, D.cq[2 * i + 1] + Math.sin(t) * d];
    blocked.add(at(-D.cr[2 * i]), at(D.cr[2 * i + 1]), D.ch[i] / 50 + 1.8);
  }
  lines(D.wp, D.wn, (p, i) => {
    const k = WAY * i;
    ways.line(p, false, { lanes: D.wa[k], one: D.wa[k + 1], busy: D.wa[k + 2], width: (D.wa[k + 3] + D.wa[k + 4]) / 10 });
  });
  const open = ([x, z], a, b) => {
    if (z < COUNTY + 3 || !inBox(box, x, z, 1.2)) return false;
    const n = ways.near(x, z, 8), t = n.tag;
    if (!t || t.busy > 1 || t.lanes > 2 || t.width < (t.one ? 6.8 : 8.9) || n.d < 3.4) return false;
    const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
    if (!len || Math.abs(dx * (n.b[0] - n.a[0]) + dz * (n.b[1] - n.a[1])) < 0.94 * len * dist(n.a, n.b)) return false;
    // No parking in open country, on the inside of a median, against
    // a ramp or in front of an unmarked side street.
    if (homes.near(x, z, 38).tag == null) return false;
    const kind = r => lay.kind(x - dz / len * r, z + dx / len * r);
    if (kind(0.7) !== PLACE.WALK || kind(-0.6) !== PLACE.ROAD || kind(-2.4) !== PLACE.ROAD) return false;
    for (const { a, b, tag } of blocked.around(x, z, 16)) {
      const u = b[0] - a[0], v = b[1] - a[1];
      const q = clamp(((x - a[0]) * u + (z - a[1]) * v) / (u * u + v * v || 1), 0, 1);
      if ((x - a[0] - q * u) ** 2 + (z - a[1] - q * v) ** 2 < tag * tag) return false;
    }
    return true;
  };
  const out = [];
  lines(D.lp, D.ln, (p, i) => {
    if (D.lk[i] !== LINE.CURB || !p.some(q => q[1] > COUNTY)) return;
    const sample = resample(p, 0.45);
    let run = [], len = 0;
    const flush = () => {
      if (len >= 4.45) {
        const [x, z] = run[run.length >> 1], n = Math.floor((len + 0.65) / 5.1);
        const count = homes.around(x, z, 34).filter(q => (q.a[0] - x) ** 2 + (q.a[1] - z) ** 2 < 34 ** 2).length;
        out.push({ line: run, n, full: clamp(0.48 + count / 210, 0.48, 0.81), taken: 1, work: 0.04 });
      }
      run = []; len = 0;
    };
    for (let j = 1; j < sample.length - 1; j++) {
      const a = sample[j - 1], q = sample[j], b = sample[j + 1];
      if (!open(q, a, b)) { flush(); continue; }
      if (run.length) len += dist(run.at(-1), q);
      run.push(q);
    }
    flush();
  });
  return out;
}
