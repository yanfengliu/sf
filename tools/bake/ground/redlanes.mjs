// Which lanes of a street are painted red for buses and taxis. The map tags the busway of Van Ness Avenue itself; for the other streets the city's list of transit lanes says which stretch and which direction.
//   redOf(w) -> null, or { right, left, centre }: outermost lane in the way's own direction, outermost lane against it, the lanes in the middle (where the streetcars or cable cars run)
import { load } from '../../data/index.mjs'; import { bbox, dist, project, resample } from '../lib.mjs';
const plain = s => (s ?? '').toLowerCase().replace(/\s+(street|st\.?|avenue|ave\.?|way|boulevard|blvd\.?)$/, '').trim(), MIDDLE = new Set(['market', 'powell', 'california', 'church', 'judah']);
let list = null;
const all = () => list ??= load('buslanes').filter(r => r.red && r.state !== 'planned' && r.line?.length > 1).map(r => ({ name: plain(r.street), p: r.line, way: r.way ?? 'Both' }));
const TO = { Northbound: [0, -1], Southbound: [0, 1], Eastbound: [1, 0], Westbound: [-1, 0] };
export const redBusway = w => w.t.highway === 'busway' && /red/.test((w.t.colour ?? '') + (w.t['surface:colour'] ?? '') + (w.t['lane:colour'] ?? ''));
export function redOf(w) {
  const n = plain(w.t.name); if (!n) return null; for (const r of all()) {
    if (r.name !== n) continue; let on = 0, of = 0; for (let i = 0; i < w.p.length; i++) { const a = w.p[Math.max(0, i - 1)], b = w.p[i], q = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], d = project(r.p, q[0], q[1]); of++; if (d.d < 14 && !(d.i === 0 && d.t <= 0) && !(d.i >= r.p.length - 2 && d.t >= 1)) on++; } if (on < of * 0.6) continue;
    const dir = [w.p.at(-1)[0] - w.p[0][0], w.p.at(-1)[1] - w.p[0][1]], to = TO[r.way], along = to ? Math.sign(dir[0] * to[0] + dir[1] * to[1]) : 0; if (w.one && to && along !== w.one) continue;
    if (MIDDLE.has(n)) return { centre: true, right: !to || along > 0, left: !to || along < 0 }; return { right: w.one ? w.one > 0 : !to || along > 0, left: w.one ? w.one < 0 : !to || along < 0 }; }
  return null;
}

// The planted strip between the two red lanes of a street, drawn from the lanes themselves: 1.75 metres from the middle of each, with round ends.
//   isle(x, z): was there an island at this spot?   -> { rings: the strips, with the island on the right of the way, hulls: the ground from the outer edge of one lane to that of the other }
export function medians(streets, isle) {
  const red = streets.filter(w => redBusway(w) && w.t.oneway === 'yes'), rings = [], hulls = [], add = (p, e, k) => [p[0] + e[0] * k, p[1] + e[1] * k];
  for (const w of red) { const q = resample(w.p, 1); let run = [];
    const flush = () => { const all = run; run = []; if (all.length < 5) return; const hull = [...all.map(s => add(s.a, s.e, -1.9)), ...all.map(s => add(s.b, s.e, 1.9)).reverse()]; hulls.push({ ring: hull, box: bbox(hull) });
      const on = all.map(s => { for (let k = 1.9; k <= s.gap - 1.9; k += 0.4) if (isle(...add(s.a, s.e, k))) return true; return false; }); for (let i = 0; i < on.length;) { let j = i; while (j < on.length && on[j] === on[i]) j++; if (!on[i] && i && j < on.length && j - i <= 4) on.fill(true, i, j); i = j; }
      for (let i = 0; i < on.length;) { let j = i; while (j < on.length && on[j] === on[i]) j++; if (on[i] && j - i >= 6) { const s = all.slice(i, j), L = s.map(o => add(o.a, o.e, 1.75)), M = s.map(o => add(o.b, o.e, -1.75)), nose = (p, r, d, f) => { const m = [(p[0] + r[0]) / 2, (p[1] + r[1]) / 2], h = dist(p, r) / 2, u = [(p[0] - m[0]) / h, (p[1] - m[1]) / h]; return [1, 2, 3, 4, 5].map(k => { const t = k / 6 * Math.PI; return [m[0] + u[0] * h * Math.cos(t) + d[0] * f * h * Math.sin(t), m[1] + u[1] * h * Math.cos(t) + d[1] * f * h * Math.sin(t)]; }); };
          let ring = [...L, ...nose(L.at(-1), M.at(-1), s.at(-1).d, 1), ...M.slice().reverse(), ...nose(M[0], L[0], s[0].d, -1)]; const { d, e } = s[0]; if (-d[1] * e[0] + d[0] * e[1] < 0) ring.reverse(); rings.push([...ring, ring[0]]); } i = j; } };
    q.forEach((p, i) => { const a = q[Math.max(0, i - 1)], b = q[Math.min(q.length - 1, i + 1)], l = dist(a, b) || 1, d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; if (d[1] > 0) { flush(); return; } // the lane that runs north speaks for both
      let best = null; for (const u of red) { if (u === w) continue; const o = project(u.p, ...p); if (o.d < (best?.gap ?? 11)) { const c = u.p[o.i], f = u.p[o.i + 1], x = [c[0] + (f[0] - c[0]) * o.t, c[1] + (f[1] - c[1]) * o.t], e = [(x[0] - p[0]) / o.d, (x[1] - p[1]) / o.d]; if (Math.abs(e[0] * d[0] + e[1] * d[1]) < 0.35 && (f[0] - c[0]) * d[0] + (f[1] - c[1]) * d[1] < 0) best = { a: p, b: x, e, d, gap: o.d }; } }
      if (best && best.gap > 5.2) run.push(best); else flush(); }); flush(); }
  return { rings, hulls };
}
