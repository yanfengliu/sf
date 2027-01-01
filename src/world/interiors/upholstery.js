// What a chair or a sofa covered with cloth shows at arm's length: cords sewn into its seams, padding that is not quite even, the round ends of its arms. Only where a lens comes close (pen.fine); from further off the soft boxes of pen.js are enough. Drawn in the frame of the piece; metres.
import { tube } from './forms.js';
import { M } from './looks.js';

const { PI, sin, cos, tan, min, max, hypot, abs, floor, sqrt } = Math, clamp = (v, a, b) => max(a, min(b, v));

// The skin of a soft box. h: half its size, r: how round its edges are; puff, sag, dent: see soft() in pen.js; swell(x, y, z): how far the padding stands out at a place of the skin
// -> f(side, s, t): place and direction, from the middle of the box; side 0 to 5: left, right, below, above, behind, before; s, t from -1 to 1
export function skinOf(h, r, { puff = 0, sag = 0, dent = null, swell = null } = {}) {
  r = min(r, h[0], h[1], h[2]) * 0.999; return (k, s, t) => {
    const a = k >> 1, sgn = k & 1 ? 1 : -1, b = a === 0 ? 2 : 0, d = a === 1 ? 2 : 1, p = [0, 0, 0]; p[a] = sgn * h[a]; p[b] = s * h[b]; p[d] = t * h[d]; const q = p.map((v, i) => clamp(v, r - h[i], h[i] - r)), e = p.map((v, i) => v - q[i]), l = hypot(...e) || 1, m = e.map(v => v / l), w = puff * (1 - s * s) * (1 - t * t);
    let y = q[1] + m[1] * (r + w); if (sag) y -= sag * (1 - (p[0] / h[0]) ** 2) * (1 - (p[2] / h[2]) ** 2) * (y > 0 ? 1 : 0); let X = q[0] + m[0] * (r + w), Z = q[2] + m[2] * (r + w); const n = m.slice();
    if (dent && abs(X) < dent[0]) { const k = 1 - (X / dent[0]) ** 2, f = clamp((y - h[1]) / 0.07 + 1.4, 0, 1); y -= dent[1] * k * k * f; n[0] -= 4 * dent[1] * X / dent[0] ** 2 * k * f * max(m[1], 0); } if (puff) { n[b] += puff * 2 * s * (1 - t * t) / h[b] * 0.8; n[d] += puff * 2 * t * (1 - s * s) / h[d] * 0.8; }
    if (swell) { const P = [X, y, Z], v = swell(X, y, Z), g = [0, 1, 2].map(i => { const Q = P.slice(); Q[i] += 0.004; return (swell(...Q) - v) / 0.004; }), o = g[0] * m[0] + g[1] * m[1] + g[2] * m[2]; for (let i = 0; i < 3; i++) n[i] -= g[i] - o * m[i]; X += m[0] * v; y += m[1] * v; Z += m[2] * v; }
    return [X, y, Z, n[0], n[1], n[2]];
  };
}
// A cord along a seam. pts: places with their directions, as skinOf() gives them; r: its radius; out: how much of it stands out of the cloth, in radii. It is wrapped in the finer of two cloths: the coarse weave of a cover would show more holes than threads on something so thin
export function cord(pen, pts, r = 0.0034, out = 0.35) { const s = pen.s, w = s[3]; if (pen.id === M.CLOTH && s[1] < 4.5) s[3] = 42; tube(pen, pts.map(p => { const l = hypot(p[3], p[4], p[5]) || 1; return [0, 1, 2].map(i => p[i] + p[3 + i] / l * r * out); }), r, 10); s[3] = w; }
// The seam round one side of a soft box with its middle at c. from, to: which part of the way round (0 below left, 0.25 below right, 0.5 above right, 0.75 above left, 1 closed)
export function seam(pen, skin, c, side, { r, out, from = 0, to = 1, n = 96 } = {}) {
  const pts = []; for (let i = 0; i <= n; i++) { const q = (from + (to - from) * i / n) * 4, e = floor(q) % 4, u = (q - floor(q)) * 2 - 1, [s, t] = [[u, -1], [1, u], [-u, 1], [-1, -u]][e], p = skin(side, s, t); pts.push([p[0] + c[0], p[1] + c[1], p[2] + c[2], p[3], p[4], p[5]]); }
  cord(pen, pts, r, out);
}
// The end of a rolled arm: a round panel, a little padded, with a cord round it, and one down each edge of the panel under it. c: middle of the roll at its end, R: its radius, way: 1 at the front, -1 behind; half: half as wide as the panel below, which stands a centimetre further back and has edges with a radius of 3 cm; foot: down to where
export function armEnd(pen, c, R, way, half, foot) {
  pen.at({ p: c, tilt: way * PI / 2 }, () => pen.lathe(0, 0, [[R, -0.004], [R * 0.985, 0.0015], [R * 0.93, 0.0045], [R * 0.75, 0.0085], [R * 0.5, 0.0108], [R * 0.25, 0.0118], [0, 0.0121]], { n: 40 }));
  cord(pen, Array.from({ length: 65 }, (_, i) => { const q = i / 32 * PI; return [c[0] - R * sin(q), c[1] - R * cos(q), c[2] + 0.0005 * way, -sin(q), -cos(q), way * 0.9]; }), 0.0034, 0.2);
  const x = half - 0.0088, y = c[1] - sqrt(max(0, R * R - x * x)) + 0.006; for (const e of [-1, 1]) cord(pen, Array.from({ length: 11 }, (_, i) => [c[0] + e * x, foot + 0.03 + (y - foot - 0.03) * i / 10, c[2] - 0.0188 * way, e * 0.7, 0, way * 0.7]), 0.0034, 0.2);
}
// Padding under cloth is never quite even: soft hollows as wide as a hand. seed: which; much: how deep, metres
export const uneven = (seed, much) => (x, y, z) => much * (0.55 * sin(x * 23 + seed + 1.7 * sin(y * 11 + seed)) * sin(y * 19 + z * 15 + seed * 1.7) + 0.45 * sin(x * 41 + z * 37 - y * 29 + seed * 2.3 + 1.2 * sin(x * 17)));
// A soft box like soft() of pen.js, but with as many corners as a look from an arm's length asks for, and with padding that swells. worn(x, y, z): how light the cloth has got at a place, 1 as new
export function stuffed(pen, [x0, y0, z0, x1, y1, z1], { r = 0.05, m = 7, n = 20, worn = null, ...more } = {}) {
  const h = [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2], c = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], f = skinOf(h, r, more), R = min(r, ...h) * 0.999, line = k => { const L = [], a = (h[k] - R) / h[k]; for (let i = m; i > 0; i--) L.push(-(a + R / h[k] * tan(i / m * PI / 4))); const q = max(1, Math.round(n * min(1, a * h[k] * 2 / 0.7))); for (let i = 0; i <= q; i++) L.push(-a + 2 * a * i / q); for (let i = 1; i <= m; i++) L.push(a + R / h[k] * tan(i / m * PI / 4)); return L; }, X = [0, 1, 2].map(line), C = pen.c;
  for (let k = 0; k < 6; k++) { const a = k >> 1, S = X[a === 0 ? 2 : 0], Q = X[a === 1 ? 2 : 1], B = pen.n; for (const t of Q) for (const s of S) { const p = f(k, s, t), l = hypot(p[3], p[4], p[5]) || 1; if (worn) { const w = worn(p[0], p[1], p[2]); pen.c = C.map(v => min(255, v * w)); } pen.v(p[0] + c[0], p[1] + c[1], p[2] + c[2], p[3] / l, p[4] / l, p[5] / l, a === 0 ? p[2] : p[0] + 0.37, a === 1 ? p[2] : p[1]); } for (let j = 0; j + 1 < Q.length; j++) for (let i = 0; i + 1 < S.length; i++) { const v = B + j * S.length + i; pen.four(v, v + 1, v + S.length + 1, v + S.length); } }
  pen.c = C; return { skin: f, c };
}
// What a cat leaves on its chair. side, from skinOf: which side of the padding; at: [s, t, how wide, how high] in shares of that side
// Threads it has pulled out with its claws: loops that stand off the cloth
export function clawed(pen, { skin, c }, side, [s0, t0, ds, dt], n, R) { for (let i = 0; i < n; i++) { const s = s0 + ds * (R() + R() - 1), t = t0 + dt * (R() + R() - 1), l = 0.004 + 0.007 * R() * R(), out = 0.0012 + 0.0040 * R(), P = [0, 1, 2, 3, 4].map(k => { const p = skin(side, s + (k - 2) * 0.0016 * (R() - 0.3), t + (k - 2) * l), e = hypot(p[3], p[4], p[5]) || 1, q = out * [0, 0.75, 1, 0.8, 0][k] - 0.0002; return [0, 1, 2].map(j => p[j] + c[j] + p[3 + j] / e * q); }); tube(pen, P, 0.00033, 4); } }
// Its hairs, a hand's length of them, lying as they fell. lie: how many of the n are really there; the others only take their turn at the dice, so that everything after them in the room stays where it is
export function hairs(pen, { skin, c }, side, [s0, t0, ds, dt], n, R, lie = n) { for (let i = 0; i < n; i++) { let s = s0 + ds * (R() + R() - 1), t = t0 + dt * (R() + R() - 1), a = R() * 2 * PI; const bend = (R() - 0.5) * 0.9, l = (0.010 + 0.014 * R()) / 6, P = []; for (let k = 0; k <= 6; k++) { const p = skin(side, clamp(s, -0.98, 0.98), clamp(t, -0.98, 0.98)), e = hypot(p[3], p[4], p[5]) || 1; P.push([0, 1, 2].map(j => p[j] + c[j] + p[3 + j] / e * (0.0004 + 0.0010 * sin(k / 6 * PI) * (i % 3 === 0 ? 1 : 0.2)))); s += cos(a) * l / 0.37; t += sin(a) * l / 0.33; a += bend / 6 + (R() - 0.5) * 0.12; } if (i < lie) tube(pen, P, [0.00004, 0.00007, 0.00008, 0.00008, 0.00007, 0.00005, 0.00003], 3); } }
