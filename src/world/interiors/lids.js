// Ceilings under the roof. Where the roof of the house or the head of a bay lies lower than the storey, the ceiling of the room follows it: level under a flat part, sloping under a slope.
// Lengths in millimetres of the plan, heights above the floor of the room. A plane [a, b, c] is as high as a·x + b·z + c.
import { area, box, clip, cut, holds, rest, within } from './shape.js';

const FLAT = 140, STEEP = 200, NEAR = 15; // from the skin of the roof down to the ceiling, straight down: under a flat part, under a slope; less than NEAR makes no difference
export const STEP = 130; // nobody builds a lower step into a ceiling: parts that differ by less become one

// The side of a line where a·x + b·z + c <= 0. Along an axis the cut is exact to the millimetre and leaves no thread between two parts; a slanting one goes loop by loop.
function side(loops, [a, b, c]) {
  if (!loops.length) return loops; const A = Math.abs(a), B = Math.abs(b); if (A < 1e-9 && B < 1e-9) return c <= 0 ? loops : []; if (B < A * 3e-4) return cut(loops, 0, Math.round(-c / a), a > 0 ? -1 : 1).filter(p => p.length > 2); if (A < B * 3e-4) return cut(loops, 1, Math.round(-c / b), b > 0 ? -1 : 1).filter(p => p.length > 2);
  const l = Math.hypot(a, b), o = [-a * c / l / l, -b * c / l / l], t = [-b / l, a / l], n = [-a / l, -b / l], E = 1e6, Q = [[o[0] + t[0] * E, o[1] + t[1] * E], [o[0] - t[0] * E, o[1] - t[1] * E], [o[0] - t[0] * E + n[0] * E, o[1] - t[1] * E + n[1] * E], [o[0] + t[0] * E + n[0] * E, o[1] + t[1] * E + n[1] * E]]; if (area([Q]) < 0) Q.reverse(); return loops.map(p => clip(p, Q)).filter(p => p.length > 2);
}

// What of a shape lies within such lines.
export const inLines = (loops, lines) => lines.reduce(side, loops);
// tops: the parts of the roof [{ R: [x0, z0, x1, z1], or with `lines` what lies within them, h: how high a flat one lies, or p: its planes, of which the lowest counts }], above the zero of the house. bays: [{ loop, h: height of its ceiling above the floor of the storey, or Infinity; or p: a plane it slopes in, under steps }], where the roof of the house does not count. y: floor of the room, H: its height.
// -> null when the ceiling is level everywhere, else { parts: [{ loops, p }] that together cover the room, at(x, z) }
export function ceiling(tops, bays, loops, y, H) {
  const q = box(loops), parts = []; let low = false, body = loops; const put = (l, p, under = false) => { if (l.length && Math.abs(area(l)) > 2e-4) { parts.push({ loops: l, p }); low ||= under; } }, mine = [];
  for (const b of bays) { const l = body.filter(p => area([p]) > 0).map(p => clip(p, b.loop)).filter(p => p.length > 2 && area([p]) > 0.01); if (!l.length) continue; const left = rest(body, l.map(p => [p])).flat(); if (Math.abs(area(left) + area(l) - area(body)) > 0.02) continue; body = left; const n = parts.length, k = b.p; if (k && (k[0] || k[1])) { put(side(l, [-k[0], -k[1], H - k[2]]), [0, 0, H]); put(side(l, [k[0], k[1], k[2] - H]), k, true); } else { const c = k ? k[2] : b.h, h = c < H - NEAR ? c : H; put(l, [0, 0, h], h < H); } mine.push(...parts.slice(n)); }
  for (const t of tops) {
    if (t.R[0] >= q[2] || t.R[2] <= q[0] || t.R[1] >= q[3] || t.R[3] <= q[1]) continue; const c = (t.lines ? inLines(body, t.lines) : within(body, t.R)).filter(p => p.length > 2); if (!c.length) continue; if (t.h !== undefined) { const h = t.h - y - FLAT; if (h < H - NEAR) put(c, [0, 0, h], true); else put(c, [0, 0, H]); continue; }
    const P = t.p.map(([a, b, c0]) => [a, b, c0 - y - STEEP]); P.forEach((k, i) => { let part = c; P.forEach((j, e) => { if (e === i || !part.length) return; const d = [k[0] - j[0], k[1] - j[1], k[2] - j[2]]; if (Math.abs(d[0]) + Math.abs(d[1]) < 1e-9 && Math.abs(d[2]) < 1e-6) { if (e < i) part = []; } else part = side(part, d); }); if (!part.length) return; const [a, b, c0] = k;
      if (Math.hypot(a, b) < 0.1) { const h = Math.min(...part.flat().map(v => a * v[0] + b * v[1] + c0)) + STEEP - FLAT; if (h < H - NEAR) put(part, [0, 0, h], true); else put(part, [0, 0, H]); return; } // the fall of a flat roof does not show inside
      put(side(part, [-a, -b, H - c0]), [0, 0, H]); put(side(part, [a, b, c0 - H]), k, true); });
  }
  if (!low) return null; { let m = null; for (const p of parts.filter(p => !p.p[0] && !p.p[1] && p.p[2] < H - NEAR).sort((a, b) => a.p[2] - b.p[2])) if (m === null || p.p[2] > m + STEP) m = p.p[2]; else p.p = [0, 0, m]; }
  const at = (x, z) => { for (const b of mine) if (holds(b.loops, x, z)) return b.p[0] * x + b.p[1] * z + b.p[2]; let best = null, d = 1e9; for (const p of parts) { if (holds(p.loops, x, z)) return p.p[0] * x + p.p[1] * z + p.p[2]; const b = p.b ??= box(p.loops), e = Math.max(b[0] - x, x - b[2], 0) + Math.max(b[1] - z, z - b[3], 0); if (e < d) { d = e; best = p; } } return best ? best.p[0] * x + best.p[1] * z + best.p[2] : H; };
  return { parts, at, H, inside: (x, z) => holds(loops, x, z) };
}
// How high a wall stands under such a ceiling: [[s0, s1, height at s0, height at s1], ...] from one end to the other, or null where it is as high as the room.
export function heads(lid, s) {
  const out = []; for (const { loops, p } of lid.parts) for (const l of loops) for (let i = 0; i < l.length; i++) { const a = l[i], b = l[(i + 1) % l.length]; if (Math.abs((a[0] - s.a[0]) * s.n[0] + (a[1] - s.a[1]) * s.n[1]) > 4 || Math.abs((b[0] - s.a[0]) * s.n[0] + (b[1] - s.a[1]) * s.n[1]) > 4) continue; const u0 = (a[0] - s.a[0]) * s.t[0] + (a[1] - s.a[1]) * s.t[1], u1 = (b[0] - s.a[0]) * s.t[0] + (b[1] - s.a[1]) * s.t[1]; if (u1 - u0 < 1 || u1 < 1 || u0 > s.L - 1) continue; const h = v => p[0] * v[0] + p[1] * v[1] + p[2]; out.push([u0, u1, h(a), h(b)]); }
  if (!out.some(q => Math.min(q[2], q[3]) < lid.H - 1)) return null; out.sort((a, b) => a[0] - b[0]); out[0][0] = 0; out.at(-1)[1] = s.L; for (let i = 0; i + 1 < out.length; i++) out[i][1] = out[i + 1][0]; return out.filter(q => q[1] - q[0] > 0.5);
}
