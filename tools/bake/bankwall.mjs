// Retaining walls behind the sidewalks: setback.mjs found where the paving ends and how much higher the ground behind it lies. A cast concrete wall with a flat top holds it back.
import { Segments, dist } from './lib.mjs';

export function bankWalls(tileOf, setbacks, { ground, CLS, MAT, log = () => {} }) {
  let metres = 0; const W = 0.21, OUT = 0.03;
  for (const s of setbacks) {
    if (!s.wall) continue; const n = s.line.length, raw = s.line.map((p, i) => { const b = s.ring[2 * n - 1 - i], l = dist(p, b) || 1; return [(b[0] - p[0]) / l, (b[1] - p[1]) / l]; });
    const m = raw.map((_, i) => { let x = 0, z = 0; for (let j = Math.max(0, i - 2); j <= Math.min(n - 1, i + 2); j++) { x += raw[j][0]; z += raw[j][1]; } const l = Math.hypot(x, z) || 1; return [x / l, z / l]; });
    const rows = s.line.map((p, i) => { const lo = ground(CLS.WALK, p[0] - m[i][0] * 0.12, p[1] - m[i][1] * 0.12)[0]; return { p, m: m[i], lo, T: Math.max(lo + 0.16, p[3] + 0.09), back: p[3] - 0.12 }; });
    // Where the height changes quickly a real wall has a step, not a ramp.
    for (let i = 0; i < n - 1;) { const rise = r => r.T - r.lo; let j = i + 1; const s0 = rise(rows[j]) - rise(rows[i]); if (Math.abs(s0) < 0.09) { i++; continue; } while (j < n - 1 && (rise(rows[j + 1]) - rise(rows[j])) * s0 > 0 && Math.abs(rise(rows[j + 1]) - rise(rows[j])) > 0.09) j++; const from = rise(rows[i]), to = rise(rows[j]), m2 = (i + j) >> 1; if (Math.abs(to - from) > 0.35) for (let q = i + 1; q < j; q++) rows[q].T = rows[q].lo + (q <= m2 ? from : to); i = j; }
    // Walls start and stop where they are still knee high; the ends run out into the ground.
    let a = 0, b = n - 1; while (a < b && rows[a].T - rows[a].lo < 0.34) a++; while (b > a && rows[b].T - rows[b].lo < 0.34) b--; if (b - a < 3) continue;
    const mesh = tileOf(rows[a].p[0], rows[a].p[1]), sub = s.look ?? (Math.abs(Math.sin(rows[a].p[0] * 7.13 + rows[a].p[1] * 3.71) * 43758.5) % 1 < 0.6 ? 1 : 3), tone = Math.abs(Math.sin(rows[a].p[0] * 3.17 + rows[a].p[1] * 9.41) * 24634.63) % 1; let al = 0, prev = null;
    const shape = r => [[-OUT, r.lo - 0.18, -1, 0], [-OUT, r.T - 0.03, -1, 0.05], [-OUT + 0.009, r.T - 0.009, -0.7, 0.7], [-OUT + 0.03, r.T, -0.15, 1], [W - 0.03, r.T, 0.15, 1], [W - 0.009, r.T - 0.009, 0.7, 0.7], [W, r.T - 0.03, 1, 0.05], [W, r.back, 1, 0]];
    const cap = (r, t) => { const c = shape(r).map(([d, y]) => mesh.v(r.p[0] + r.m[0] * d, y, r.p[1] + r.m[1] * d, t[0], 0, t[1], [al + d, y - r.lo, r.T - r.lo, 0], [MAT.KERB, sub, 0, tone])); for (let j = 1; j < c.length - 1; j++) mesh.tri(c[0], c[j], c[j + 1]); };
    for (let i = a; i <= b; i++) { const r = rows[i]; if (i > a) { al += dist(rows[i - 1].p, r.p); const o = rows[i - 1], jump = (r.T - r.lo) - (o.T - o.lo); if (Math.abs(jump) > 0.3) { const q = { ...r, T: r.lo + o.T - o.lo }, col = shape(q).map(([d, y, h, v]) => mesh.v(q.p[0] + q.m[0] * d, y, q.p[1] + q.m[1] * d, q.m[0] * h, v, q.m[1] * h, [al, y - q.lo, q.T - q.lo, 0], [MAT.KERB, sub, 0, tone])); for (let j = 1; j < col.length; j++) mesh.quad(prev[j - 1], col[j - 1], col[j], prev[j]); const up = jump > 0 ? r : q, dn = jump > 0 ? q : r, s2 = jump > 0 ? -1 : 1, t = [r.m[1] * -s2, -r.m[0] * -s2]; mesh.quad(...[[-OUT + 0.004, dn.T - 0.03], [W - 0.004, dn.T - 0.03], [W - 0.004, up.T - 0.004], [-OUT + 0.004, up.T - 0.004]].map(([d, y]) => mesh.v(r.p[0] + r.m[0] * d, y, r.p[1] + r.m[1] * d, t[0], 0, t[1], [al + d, y - r.lo, up.T - r.lo, 0], [MAT.KERB, sub, 0, tone]))); prev = null; } } const id = shape(r).map(([d, y, h, v]) => mesh.v(r.p[0] + r.m[0] * d, y, r.p[1] + r.m[1] * d, r.m[0] * h, v, r.m[1] * h, [al, y - r.lo, r.T - r.lo, 0], [MAT.KERB, sub, 0, tone])); if (prev) for (let j = 1; j < id.length; j++) mesh.quad(prev[j - 1], id[j - 1], id[j], prev[j]); if (i === a) cap(r, [r.m[1], -r.m[0]]); if (i === b) cap(r, [-r.m[1], r.m[0]]); prev = id; }
    metres += al;
  }
  log('walls behind sidewalks', Math.round(metres), 'm');
}
// Which side of the edge of the paving a spot lies on: true = behind it, false = on the paving, null = not near one.
export function edgeSide(setbacks) {
  const seg = new Segments(4); for (const s of setbacks) { const n = s.line.length; for (let i = 0; i + 1 < n; i++) { const b = s.ring[2 * n - 1 - i]; seg.add(s.line[i], s.line[i + 1], [b[0] - s.line[i][0], b[1] - s.line[i][1]]); } }
  return (x, z, max = 0.45) => { const q = seg.near(x, z, max); if (!q.tag) return null; const dx = q.b[0] - q.a[0], dz = q.b[1] - q.a[1], l2 = dx * dx + dz * dz || 1, t = ((x - q.a[0]) * dx + (z - q.a[1]) * dz) / l2; if (t < -0.02 || t > 1.02) return null; return (x - q.a[0] - dx * t) * q.tag[0] + (z - q.a[1] - dz * t) * q.tag[1] > 0; };
}
