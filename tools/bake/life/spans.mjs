// The roadways of the two big bridges where the landmarks draw them (src/world/assets/landmarks/bridges.js: axes, height of the roads, edges of the lanes, approaches; where the model changes, change it here). The laser scan the freeways take their heights from has water there, not a road.
//   SPANS           [{ name, line: [[x, z, y], …] the middle of the roadway every few metres, decks: { 1, -1 } for whoever drives along the line or against it: how far under the line's height, middle of the lanes to the right of the line (seen along it), lanes, width of a lane }]
//   onto(E, D)      puts the streets of lanes.mjs that run over a bridge onto it: middle, height, lanes. What changes at the end of a bridge fades out over the next sixty metres. Returns how many streets lie on each
import { bayRoad } from '../../../src/world/assets/landmarks/bridges.js'; import { SOUTH, NORTH, beside, deck, LG } from './gate.mjs';
const hyp = Math.hypot, FADE = 60, fine = l => { const out = [l[0]]; for (let i = 1; i < l.length; i++) { const a = l[i - 1], b = l[i], n = Math.max(1, Math.round(hyp(b[0] - a[0], b[1] - a[1]) / 8)); for (let k = 1; k <= n; k++) out.push(a.map((v, j) => v + (b[j] - v) * k / n)); } return out; };
const bay = (s, L = hyp(695.3, 829.3)) => [3671.8 + 695.3 / L * s, 343.6 - 829.3 / L * s, bayRoad(s)], along = (l, y) => { let d = 0; return l.map((p, i) => { if (i) d += hyp(p[0] - l[i - 1][0], p[1] - l[i - 1][1]); return [...p, y(d)]; }); }, steps = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
export const SPANS = [
  { name: 'Bay Bridge', line: steps(-1723, 1572, 412).map(s => bay(s)), decks: { 1: { drop: 10.3, off: 0, lanes: 5, wide: 3.82 }, [-1]: { drop: 0, off: 0, lanes: 5, wide: 3.68 } } }, // to the city on the upper deck, away from it on the lower one
  { name: 'Golden Gate Bridge', line: fine([...along(SOUTH, d => deck(-455) - 0.0292 * d).reverse(), ...steps(-450, LG + 440, 220).map(s => [...beside(s, 0), deck(s)]), ...along([...NORTH, [-5401.5, -3382], [-5411, -3395]], d => deck(LG + 446) + 0.0012 * d + 0.2)]), decks: { 1: { drop: 0, off: 4.98, lanes: 3, wide: 3.083 }, [-1]: { drop: 0, off: -4.98, lanes: 3, wide: 3.083 } } },
];
// The place on a line next to a point, and whether the way there goes along it (1) or against it (-1). null: more than 30 m off, past an end, or across.
function place(line, x, z, dx, dz) {
  let best = null;
  for (let i = 1; i < line.length; i++) {
    const [ax, az, ay] = line[i - 1], [bx, bz, by] = line[i], ex = bx - ax, ez = bz - az, w = ex * ex + ez * ez; if (!w) continue; const t = ((x - ax) * ex + (z - az) * ez) / w; if (t < (i > 1 ? -0.3 : 0) || t > (i < line.length - 1 ? 1.3 : 1)) continue;
    const u = Math.max(0, Math.min(1, t)), px = ax + ex * u, pz = az + ez * u, d = hyp(px - x, pz - z); if (d > 30 || best && d >= best.d) continue; const l = Math.sqrt(w), c = (ex * dx + ez * dz) / l; if (Math.abs(c) < 0.86) continue; best = { d, x: px, z: pz, y: ay + (by - ay) * u, ux: ex / l, uz: ez / l, way: c > 0 ? 1 : -1 };
  } return best;
}
export function onto(E, D) {
  const count = {}, carry = [], done = new Set(), ends = Array.from({ length: D.n }, () => []); for (const q of E) { ends[D.a[q.e]].push([q, 0]); ends[D.b[q.e]].push([q, 1]); }
  const dirs = q => q.p.map((_, i) => { const a = q.p[Math.max(0, i - 1)], b = q.p[Math.min(q.p.length - 1, i + 1)], w = hyp(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / w, (b[1] - a[1]) / w]; });
  const far = (q, i) => { const d = new Float64Array(q.p.length); for (let k = i + 1; k < d.length; k++) d[k] = d[k - 1] + hyp(q.p[k][0] - q.p[k - 1][0], q.p[k][1] - q.p[k - 1][1]); for (let k = i - 1; k >= 0; k--) d[k] = d[k + 1] + hyp(q.p[k][0] - q.p[k + 1][0], q.p[k][1] - q.p[k + 1][1]); return d; };
  for (const { name, line, decks } of SPANS) for (const q of E) {
    if (!q.one || !q.deck && !q.y || done.has(q.e)) continue; const m = q.p[q.p.length >> 1]; if (!line.some((p, i) => i % 20 === 0 && hyp(p[0] - m[0], p[1] - m[1]) < 200 + q.len)) continue;
    const dir = dirs(q), hit = q.p.map(([x, z], i) => place(line, x, z, ...dir[i])); if (hit.filter(Boolean).length < 2) continue;
    const way = hit.reduce((s, h) => s + (h?.way ?? 0), 0) > 0 ? 1 : -1, K = decks[way], P0 = q.p, Y0 = Array.from(q.y ?? P0.map(() => NaN)), to = hit.map(h => h && [h.x - h.uz * K.off, h.z + h.ux * K.off, h.y - K.drop]), first = hit.findIndex(Boolean); let last = hit.length - 1; while (!hit[last]) last--;
    for (let i = first; i <= last; i++) if (!to[i]) { let a = i, b = i; while (!to[a]) a--; while (!to[b]) b++; to[i] = to[a].map((v, j) => v + (to[b][j] - v) * (i - a) / (b - a)); }
    const jump = i => [to[i][0] - P0[i][0], to[i][1] - P0[i][1], Y0[i] === Y0[i] ? to[i][2] - Y0[i] : 0], A = first ? jump(first) : null, B = last < P0.length - 1 ? jump(last) : null, dA = far(q, first), dB = far(q, last), move = P0.map((_, i) => i >= first && i <= last ? jump(i) : i < first ? A.map(v => v * Math.max(0, 1 - dA[i] / FADE)) : B.map(v => v * Math.max(0, 1 - dB[i] / FADE)));
    q.p = P0.map((p, i) => [p[0] + move[i][0], p[1] + move[i][1]]); q.y = Y0.map((y, i) => i >= first && i <= last ? to[i][2] : y + move[i][2]); if (last - first > P0.length * 0.4) { q.ahead = K.lanes; q.step = K.wide; q.o1 = -(K.lanes - 1) / 2 * K.wide; q.r = q.l = K.lanes * K.wide / 2; } done.add(q.e); count[name] = (count[name] ?? 0) + 1;
    carry.push([D.a[q.e], move[0], first ? dA[0] : 0], [D.b[q.e], move[move.length - 1], last < P0.length - 1 ? dB[P0.length - 1] : 0]);
  }
  // The streets that go on from there follow, less and less.
  for (let k = 0; k < carry.length && k < 400; k++) {
    const [v, m, d0] = carry[k]; if (d0 >= FADE || Math.max(...m.map(Math.abs)) < 0.02) continue;
    for (const [q, end] of ends[v]) { if (done.has(q.e) || !q.one) continue; done.add(q.e); const w0 = 1 - d0 / FADE, d = far(q, end ? q.p.length - 1 : 0), f = d.map(s => Math.max(0, 1 - (d0 + s) / FADE) / w0); q.p = q.p.map((p, i) => [p[0] + m[0] * f[i], p[1] + m[1] * f[i]]); if (q.y) q.y = Array.from(q.y, (y, i) => y + m[2] * f[i]); const o = end ? 0 : q.p.length - 1; carry.push([end ? D.a[q.e] : D.b[q.e], m.map(c => c * f[o]), d0 + d[o]]); }
  }
  return count;
}
