// Outlines of blocks put together with, or cut by, another outline, exactly: where the two do not meet, every point stays where it was.
//   add(blocks, p)   -> blocks     what lies in a block or in p
//   cut(blocks, p)   -> blocks     what lies in a block and not in p
// blocks: [{ p: [[x, z], …] closed, without the first point again at the end, …tags }], all with area2 > 0. Blocks that p does not touch stay the same objects.
// Where two outlines meet a little curve is laid over the corner, and where p closed the mouth of a side street the curb runs on straight past it.
import { area2, dist, inPoly, resample } from '../lib.mjs';
import { corner, curve } from './relines.mjs';

const ROUND = 1.1; // metres from a corner to either side that become a curve
const open = p => { const q = p.slice(); while (q.length > 1 && dist(q[0], q.at(-1)) < 1e-6) q.pop(); return q; };
const meet = (a, b, c, d) => { const rx = b[0] - a[0], rz = b[1] - a[1], sx = d[0] - c[0], sz = d[1] - c[1], k = rx * sz - rz * sx; if (Math.abs(k) < 1e-12) return null; const t = ((c[0] - a[0]) * sz - (c[1] - a[1]) * sx) / k, u = ((c[0] - a[0]) * rz - (c[1] - a[1]) * rx) / k; return t > 0 && t < 1 && u > 0 && u < 1 ? [t, u, [a[0] + rx * t, a[1] + rz * t]] : null; };

function combine(blocks, ring, keepInside, { straight = true, log = null } = {}) {
  let R = open(ring); if (area2(R) < 0) R.reverse(); R = R.map((q, i) => [q[0] + 1.7e-5 * Math.sin(i * 12.9), q[1] + 1.3e-5 * Math.cos(i * 7.1)]); // no point of one lies exactly on the other
  const box = [Math.min(...R.map(q => q[0])), Math.min(...R.map(q => q[1])), Math.max(...R.map(q => q[0])), Math.max(...R.map(q => q[1]))], out = [], X = [], cutsR = []; let within = false;
  for (const b of blocks) {
    const P = open(b.p); if (P.every(q => q[0] < box[0]) || P.every(q => q[0] > box[2]) || P.every(q => q[1] < box[1]) || P.every(q => q[1] > box[3])) { out.push(b); continue; }
    const cuts = []; for (let i = 0; i < P.length; i++) { const a = P[i], c = P[(i + 1) % P.length]; if (Math.max(a[0], c[0]) < box[0] || Math.min(a[0], c[0]) > box[2] || Math.max(a[1], c[1]) < box[1] || Math.min(a[1], c[1]) > box[3]) continue; for (let j = 0; j < R.length; j++) { const m = meet(a, c, R[j], R[(j + 1) % R.length]); if (m) { const id = X.length + ':' + cuts.length; cuts.push({ s: i + m[0], q: m[2], id }); cutsR.push({ s: j + m[1], q: m[2], id }); } } }
    if (!cuts.length) { if (inPoly(R, ...P[0])) continue; /* swallowed, or cut away */ if (inPoly(P, ...R[0])) { within = true; if (!keepInside) log?.('a hole in a block is not possible', R[0]); } out.push(b); continue; }
    X.push({ b, P, cuts });
  }
  if (!X.length) { if (!keepInside || within) return keepInside ? blocks : out; return [...out, { p: R, box: [...box], laid: true }]; }
  // every outline in pieces from one meeting place to the next
  const pieces = (P, cuts) => { const c = cuts.slice().sort((a, b) => a.s - b.s), n = P.length; return c.map((a, k) => { const b = c[(k + 1) % c.length], p = [a.q]; let i = Math.floor(a.s) + 1, to = Math.floor(b.s); if (b.s <= a.s) to += n; for (; i <= to; i++) p.push(P[i % n]); p.push(b.q); return { from: a.id, to: b.id, p }; }); }, middle = p => { let l = 0, m = 0; for (let i = 1; i < p.length; i++) { const d = dist(p[i - 1], p[i]); if (d > l) { l = d; m = i; } } return [(p[m][0] + p[m - 1][0]) / 2, (p[m][1] + p[m - 1][1]) / 2]; };
  const all = []; X.forEach((x, k) => { for (const q of pieces(x.P, x.cuts)) if (!inPoly(R, ...middle(q.p))) all.push({ ...q, own: k }); });
  for (const q of pieces(R, cutsR)) { const m = middle(q.p), inside = X.some(x => inPoly(x.P, ...m)); if (keepInside ? inside : !inside) continue; all.push(keepInside ? { ...q, laid: true } : { from: q.to, to: q.from, p: q.p.slice().reverse(), laid: true }); }
  const at = new Map(); for (const q of all) (at.get(q.from) ?? at.set(q.from, []).get(q.from)).push(q);
  for (const first of all) { if (first.done) continue; const l = [first]; first.done = true; let q = first; for (;;) { const n = at.get(q.to)?.find(e => !e.done); if (!n) break; n.done = true; l.push(n); q = n; if (q.to === first.from) break; } if (q.to !== first.from) { log?.('an outline that does not close', first.p[0]); continue; }
    // one after the other, remembering where they join and which parts are new
    const p = [], joins = []; for (const e of l) { joins.push([p.length, !!e.laid]); p.push(...e.p.slice(0, -1)); } if (p.length < 4 || Math.abs(area2(p)) < 3) continue;
    const owners = [...new Set(l.filter(e => e.own !== undefined).map(e => e.own))].map(k => X[k].b), tags = Object.assign({}, ...owners); delete tags.p; delete tags.box;
    out.push({ ...tags, p: finish(p, joins, straight), laid: true }); }
  for (const b of out) if (b.laid) { b.box = [Math.min(...b.p.map(q => q[0])), Math.min(...b.p.map(q => q[1])), Math.max(...b.p.map(q => q[0])), Math.max(...b.p.map(q => q[1]))]; }
  return out;
}
export const add = (blocks, p, o) => combine(blocks, p, true, o), cut = (blocks, p, o) => combine(blocks, p, false, o);

// Straight past closed mouths, and small curves at the other corners. joins: [index of the first point of a piece, is the piece new?]
function finish(p, joins, straight) {
  const n = p.length, L = [0]; for (let i = 0; i < n; i++) L.push(L[i] + dist(p[i], p[(i + 1) % n])); const all = L[n], at = s => { s = ((s % all) + all) % all; let a = 0, b = n; while (b - a > 1) { const m = (a + b) >> 1; if (L[m] <= s) a = m; else b = m; } const t = (s - L[a]) / (L[a + 1] - L[a] || 1), q = p[a], r = p[(a + 1) % n]; return [q[0] + (r[0] - q[0]) * t, q[1] + (r[1] - q[1]) * t]; }, run = (s, to) => { const o = []; for (let k = 0; k <= Math.floor(Math.abs(to - s) / 0.5); k++) o.push(at(s + Math.sign(to - s) * k * 0.5)); return o; };
  const jobs = []; joins.forEach(([i, laid], k) => { const s = L[i], e = L[joins[(k + 1) % joins.length][0]] + (k + 1 === joins.length ? all : 0);
    if (laid && straight && e - s < 45 && joins.length > 1) { const a = corner(run(s, s - 16)), b = corner(run(e, e + 16)), c = a && b && curve(a, b); if (c && run(s, e).every(q => c.some(r => dist(q, r) < 5))) { jobs.push({ from: s - a[0], to: e + b[0], p: c }); return; } }
    for (const m of laid ? [s, e] : []) jobs.push({ from: m - ROUND, to: m + ROUND, m }); });
  jobs.sort((a, b) => a.from - b.from); const out = [], keep = jobs.filter((j, i) => !jobs.some((o, k) => o.p && k !== i && !(j.p && j.to - j.from >= o.to - o.from) && j.from < o.to && j.to > o.from)); if (!keep.length) return p;
  // from the end of one job to the beginning of the next the old points stay
  keep.forEach((j, k) => { const next = keep[(k + 1) % keep.length], till = next.from + (k + 1 === keep.length ? all : 0); if (j.p) out.push(...j.p); else { const a = at(j.from), c = at(j.m), b = at(j.to); for (let t = 0; t <= 4; t++) { const f = t / 4; out.push([a[0] * (1 - f) ** 2 + 2 * c[0] * f * (1 - f) + b[0] * f * f, a[1] * (1 - f) ** 2 + 2 * c[1] * f * (1 - f) + b[1] * f * f]); } } for (let r = 0; r < 2; r++) for (let i = 0; i < n; i++) { const s = L[i] + r * all; if (s > j.to + 0.05 && s < till - 0.05) out.push(p[i]); } });
  return out.filter((q, i) => dist(q, out[(i + out.length - 1) % out.length]) > 0.03);
}
// A band of a certain width along a line, as an outline.
export function band(line, wide, step = 1) { const q = resample(line, step), n = q.length, N = q.map((_, i) => { const a = q[Math.max(0, i - 1)], b = q[Math.min(n - 1, i + 1)], l = dist(a, b) || 1; return [-(b[1] - a[1]) / l * wide / 2, (b[0] - a[0]) / l * wide / 2]; }); return [...q.map((c, i) => [c[0] + N[i][0], c[1] + N[i][1]]), ...q.map((c, i) => [c[0] - N[i][0], c[1] - N[i][1]]).reverse()]; }
