import * as THREE from 'three';
import { Geo, hex, shade } from '../../src/world/assets/landmarks/mesh.js';
import { STY, plain } from '../../src/world/assets/landmarks/styles.js';
import { stamp } from '../mission/dolores-kit.js';

// Japanese carpentry for the Tea Garden: hollow roofs whose eaves rise to the corners, rafters, brackets, railings, cusped windows, cut-out boards.
// Axes of a building: x to the right along its front, z towards the one who looks at it, y above the sea. Everything is written in the frame that G has at the moment (stand()).
const { abs, min, max, hypot, cos, sin, PI, round, floor, sign } = Math, soft = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

plain('jpPaint', 'concrete', { weather: [0.09, 0.1, 0.07, 0] });                                  // painted wood
plain('jpWood', 'concrete', { joint: [0.13, 0, 0.007, 0.35], weather: [0.2, 0.22, 0.2, 0] });     // bare boards, joints across u
plain('jpBeam', 'concrete', { weather: [0.2, 0.18, 0.24, 0] });                                   // bare beams
plain('jpShingle', 'brick', { joint: [0.13, 0.115, 0.012, 0.42], weather: [0.3, 0.1, 0.24, 0] }); // split cedar
plain('jpSheet', 'brick', { joint: [0.42, 0.128, 0.011, 0.34], weather: [0.17, 0.12, 0.12, 0] }); // sheets of copper gone grey, one course over the other
plain('jpTile', 'ribbed', { joint: [0.26, 0.18, 0.1, 0.42], weather: [0.2, 0.08, 0.16, 0] });     // round and hollow tiles from further away
plain('jpClay', 'concrete', { weather: [0.2, 0.06, 0.16, 0] });                                   // single tiles
plain('jpPlaster', 'concrete', { weather: [0.07, 0.12, 0.05, 0] });
plain('jpGilt', 'metal', { weather: [0.1, 0.06, 0.08, 0] });
export const LOOK = { paint: { sty: STY.jpPaint, rough: 0.62 }, wood: { sty: STY.jpWood, rough: 0.9 }, beam: { sty: STY.jpBeam, rough: 0.9 }, shingle: { sty: STY.jpShingle, rough: 0.94 }, sheet: { sty: STY.jpSheet, rough: 0.66 }, tile: { sty: STY.jpTile, rough: 0.7 }, clay: { sty: STY.jpClay, rough: 0.68 }, plaster: { sty: STY.jpPlaster, rough: 0.9 }, gilt: { sty: STY.jpGilt, rough: 0.42 } };

// The frame of a building at X, Z turned by A; F(G, x, y, z, t) puts G at a place in it.
export const stand = (X, Z, A) => { const c = cos(A), s = sin(A), F = (G, x = 0, y = 0, z = 0, t = 0) => G.at(X + x * c + z * s, y, Z - x * s + z * c, A + t); F.w = (x, z) => [X + x * c + z * s, Z - x * s + z * c]; F.turn = A; return F; };
const unit = (x, y, z) => { const l = hypot(x, y, z) || 1; return [x / l, y / l, z / l]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

// A smooth sheet through f(0…1, 0…1) → [x, y, z]; the first runs to the right, the second upwards as seen from its outside. face: 1 or -1 turns it so that it looks up or down. uv: (point, i, j) → [u, v] in metres.
export function sheet(G, nx, ny, f, { uv = null, face = 0 } = {}) {
  const P = [], W = nx + 1; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) P.push(f(i / nx, j / ny)); const N = []; let up = 0;
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const a = P[j * W + max(0, i - 1)], b = P[j * W + min(nx, i + 1)], c = P[max(0, j - 1) * W + i], d = P[min(ny, j + 1) * W + i]; let u = minus(b, a), v = minus(d, c); if (hypot(...u) < 1e-6) { const k = j ? j - 1 : j + 1; u = minus(P[k * W + min(nx, i + 1)], P[k * W + max(0, i - 1)]); } let n = unit(...cross(u, v)); if (hypot(...n) < 0.5) n = [0, 1, 0]; up += n[1]; N.push(n); }
  const turn = face && up * face < 0, b = G.n; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const k = j * W + i, p = P[k], n = N[k], q = uv ? uv(p, i, j) : [p[0], p[1]], s = turn ? -1 : 1; G.v(p[0], p[1], p[2], n[0] * s, n[1] * s, n[2] * s, q[0], q[1]); }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = b + j * W + i, c = a + W; if (turn) { G.t(a, c + 1, a + 1); G.t(a, c, c + 1); } else { G.t(a, a + 1, c + 1); G.t(a, c + 1, c); } } return G;
}

// A profile S ([right, up], counter-clockwise as seen when one looks along the line) drawn along the points P in space. caps: 1 at the start, 2 at the end. flat: how the uv run: along the line and round the profile, in metres.
export function run(G, P, S, { caps = 3, up = [0, 1, 0], k = null, skip = -1 } = {}) {
  const n = P.length, m = S.length, dir = i => unit(...minus(P[i + 1], P[i])), F = P.map((p, i) => { const a = dir(max(0, i - 1)), b = dir(min(n - 2, i)), t = unit(a[0] + b[0], a[1] + b[1], a[2] + b[2]), r = unit(...cross(t, up)), h = cross(r, t), q = 1 / max(0.35, t[0] * b[0] + t[1] * b[1] + t[2] * b[2]); return { p, t, r, h, q }; });
  const at = (i, [s, h]) => { const { p, r, h: H, q } = F[i], e = k ? k(i / (n - 1)) : 1; return [p[0] + r[0] * s * e + H[0] * h * q * e, p[1] + r[1] * s * e + H[1] * h * q * e, p[2] + r[2] * s * e + H[2] * h * q * e]; }; let v = 0; const len = [0]; for (let i = 1; i < n; i++) len.push(len[i - 1] + hypot(...minus(P[i], P[i - 1])));
  for (let j = 0; j < m; j++) { const a = S[j], b = S[(j + 1) % m], l = hypot(b[0] - a[0], b[1] - a[1]); if (l < 1e-6 || j === skip) continue; const ns = (b[1] - a[1]) / l, nh = -(b[0] - a[0]) / l, o = G.n; for (let i = 0; i < n; i++) { const { r, h } = F[i], x = r[0] * ns + h[0] * nh, y = r[1] * ns + h[1] * nh, z = r[2] * ns + h[2] * nh, p = at(i, a), q = at(i, b); G.v(...p, x, y, z, len[i], v); G.v(...q, x, y, z, len[i], v + l); } for (let i = 0; i + 1 < n; i++) { const c = o + 2 * i; G.t(c, c + 2, c + 3); G.t(c, c + 3, c + 1); } v += l; }
  for (const e of [0, 1]) if (caps & (e + 1)) { const i = e ? n - 1 : 0, t = F[i].t, g = e ? 1 : -1, o = G.n; for (const s of S) G.v(...at(i, s), t[0] * g, t[1] * g, t[2] * g, s[0], s[1]); for (let j = 1; j + 1 < m; j++) e ? G.t(o, o + j + 1, o + j) : G.t(o, o + j, o + j + 1); } return G;
}
export const bar = (w, h, y = 0) => [[-w / 2, y - h / 2], [w / 2, y - h / 2], [w / 2, y + h / 2], [-w / 2, y + h / 2]], pole = (r, n = 8, y = 0) => Array.from({ length: n }, (_, i) => [r * cos(2 * PI * (i + 0.5) / n), y + r * sin(2 * PI * (i + 0.5) / n)]);

// A board cut out along P ([x, y], counter-clockwise as seen from the front) from z0 to z1. rim: () => sets the colour of its edge. holes: list of outlines. back: draws the back as well; face false: only the edge.
export function board(G, P, z0, z1, { rim = null, back = false, holes = [], edge = true, face = true } = {}) {
  const V = L => L.map(p => new THREE.Vector2(p[0], p[1])), all = [P, ...holes].flat(), T = THREE.ShapeUtils.triangulateShape(V(P), holes.map(V));
  if (face) for (const s of back ? [1, -1] : [1]) { const b = G.n; for (const [x, y] of all) G.v(x, y, s > 0 ? z1 : z0, 0, 0, s, x, y); for (const [a, c, d] of T) { const A = all[a], C = all[c], D = all[d], w = (C[0] - A[0]) * (D[1] - A[1]) - (C[1] - A[1]) * (D[0] - A[0]); w * s > 0 ? G.t(b + a, b + c, b + d) : G.t(b + a, b + d, b + c); } }
  if (edge) { rim?.(); for (const [k, L] of [P, ...holes].entries()) for (let i = 0; i < L.length; i++) { let a = L[i], b = L[(i + 1) % L.length]; if (k) [a, b] = [b, a]; G.quad(a[0], a[1], z0, b[0], b[1], z0, b[0], b[1], z1, a[0], a[1], z1); } } return G;
}
export const ccw2 = P => { let s = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; s += p[0] * q[1] - q[0] * p[1]; }); return s < 0 ? P.slice().reverse() : P; };
export const mirrored = P => ccw2([...P, ...P.slice().reverse().filter(p => abs(p[0]) > 1e-6).map(([x, y]) => [-x, y])]); // the right half of a figure, from the bottom to the top

// ---- Roofs ----
// Half size at the eaves a (x) by b (z), y the top of the eaves in the middle of a side, rise the ridge above it, k how hollow the slope is (0 straight, 1 flat at the eaves).
// up, reach: how far the corners rise and stand out. g: how far in from the end eaves the gable stands (left out: hipped to the ridge, for a square to a point); ov: overhang of the gable's roof over its wall.
// drape: { w, h } a plain gable whose roof bends down over its last w metres, by h at the ridge.
// wave: { w, h } the curved gable (karahafu) in the middle of front and back: half its width and its height above the eaves.
export function roof({ a, b, y, rise, k = 0.5, up = 0.2, reach = 0.05, pow = 3, g = null, ov = 0.3, wave = null, drape = null, soar = 0.12 }) {
  const D = b, hip = g ?? b, fade = d => { const t = 1 - d / (0.9 * b); return t > 0 ? t * t : 0; }, prof = d => { const t = max(0, min(1, d / D)); return rise * ((1 - k) * t + k * t * t); }, xr = a - hip;
  const hump = x => wave && abs(x) < wave.w ? wave.h * (0.5 + 0.5 * cos(PI * x / wave.w)) : 0, W = (s, d) => s & 1 ? b - d : a - min(d, hip), out = s => s & 1 ? a : b;
  const across = (s, c, d) => { if (s & 1 || !wave) return c * W(s, d); const x = c * a, m = wave.w; return abs(x) <= m ? x : sign(x) * (m + (abs(x) - m) * (W(s, d) - m) / (a - m)); };
  const sag = (s, t, d) => { if (!drape || s & 1) return 0; const q = max(0, (abs(t) - xr + drape.w) / drape.w); return drape.h * q * q * prof(d) / rise; };
  const place = (s, t, o) => s === 0 ? [t, o] : s === 1 ? [o, -t] : s === 2 ? [-t, -o] : [-o, t], bend = (s, t, d) => min(1, abs(t) / max(1e-3, W(s, d))) ** pow;
  // A point of side s (0 front, 1 right, 2 back, 3 left) at c (-1…1) along the course that lies d metres in from the eaves; low: metres below it
  const pt = (s, c, d, low = 0) => { const t = across(s, c, d), e = bend(s, t, d) * fade(d), q = reach * e, [x, z] = place(s, t + sign(t) * q, out(s) - d + q); return [x, y + max(prof(d) + up * e, s & 1 ? 0 : hump(t)) - sag(s, t, d) - low, z]; };
  const eave = (s, c, inn, low) => { const t = across(s, c, inn), e = bend(s, t, inn), q = reach * e, [x, z] = place(s, t + sign(t) * q, out(s) - inn + q); return [x, y + up * e + (s & 1 ? 0 : hump(across(s, c, 0))) - low, z]; };
  // The underside, `low` below the eaves at `inn`, rising by `soar` a metre towards the wall
  const under = (s, t, d, low) => { const e = bend(s, t, d); return y - low + up * e * (0.35 + 0.65 * fade(d)) + soar * d; }, sides = s => s & 1 ? b : a, plainEnd = g === 0;
  const R = { a, b, y, rise, xr, hip, ov, prof, pt, eave, under, place, hump, W, out, wave,
    // rows: how many rows of faces up the slope; until: where the slope ends under the wall of the next storey (metres in from the eaves)
    skin(G, nx, ny, until = D) { for (let s = 0; s < 4; s += plainEnd ? 2 : 1) { const end = s & 1 ? min(until, hip + (g == null ? 0 : ov + 0.06)) : until, rows = []; if (!(s & 1) && g && until > hip) { const n0 = max(1, round(ny * hip / until)); for (let j = 0; j <= n0; j++) rows.push(hip * j / n0); for (let j = 1; j <= ny - n0; j++) rows.push(hip + (end - hip) * j / (ny - n0)); } else for (let j = 0; j <= ny; j++) rows.push(end * j / ny);
      const n = nx, m = rows.length - 1, start = c => { if (s & 1 || !wave) return 0; const h = hump(c * a); if (h < 1e-4) return 0; let lo = 0, hi = D; for (let i = 0; i < 24; i++) { const q = (lo + hi) / 2; prof(q) < h ? lo = q : hi = q; } return lo; };
      sheet(G, n, m, (i, j) => { const c = 2 * i - 1, d0 = start(c), r = rows[round(j * m)]; return pt(s, c, d0 + (end - d0) * r / end); }, { face: 1, uv: (p, i, j) => [s & 1 ? p[2] : p[0], rows[j] * 1.12] });
      if (wave && !(s & 1)) sheet(G, round(n * wave.w / a / 2) * 2, 3, (i, j) => { const x = (2 * i - 1) * wave.w, c = x / a, d = start(c) * j; const [px, pz] = place(s, x, b - d); return [px, y + hump(x), pz]; }, { face: 1, uv: (p, i) => [p[2], p[0]] }); } return R; },
    // Bands round the eaves: B = [[inn, low], …] from the top down.
    edge(G, nx, B, only = null) { for (let s = 0; s < 4; s += plainEnd ? 2 : 1) if (!only || only.includes(s)) for (let k = 0; k + 1 < B.length; k++) sheet(G, nx, 1, (i, j) => eave(s, 2 * i - 1, B[j ? k : k + 1][0], B[j ? k : k + 1][1]), { uv: (p, i, j) => [s & 1 ? p[2] : p[0], j * 0.1] }); return R; },
    // The boards under the eaves from inn to the wall (half sizes wx, wz)
    soffit(G, nx, inn, low, wx, wz) { for (let s = 0; s < 4; s += plainEnd ? 2 : 1) { const d1 = s & 1 ? a - wx : b - wz; sheet(G, nx, 2, (i, j) => { const d = inn + (d1 - inn) * j, t = across(s, 2 * i - 1, d), e = bend(s, t, d) * reach * fade(d), [x, z] = place(s, t + sign(t) * e, out(s) - d + e); return [x, under(s, t, d, low) + (s & 1 ? 0 : hump(t)), z]; }, { face: -1, uv: p => [p[0], p[2]] }); } return R; },
    // Rafters: from `from` to `to` metres in from the eaves (or to the hip), `step` apart, w wide, h high, `low` below the eaves; tip: () => sets the colour of their ends, then () => back. leave: half a width in the middle of front and back without them.
    rafters(G, { step, w, h, from, to, low, body, tip, leave = 0 }) { for (let s = 0; s < 4; s += plainEnd ? 2 : 1) { const L = sides(s), n = floor((L - 0.08) / step), wall = typeof to === 'function' ? to(s) : to; for (let i = -n; i <= n; i++) { const t = i * step; if (!(s & 1) && abs(t) < leave) continue; const e = bend(s, t, from) * reach, d1 = plainEnd ? wall : min(wall, L - abs(t) - w); if (d1 - from < 0.08) continue; const y0 = under(s, t, from, low), y1 = under(s, t, d1, low), o0 = out(s) - from + e, o1 = out(s) - d1, q = (tt, o, yy) => { const [x, z] = place(s, tt, o); return [x, yy, z]; }, l = t - w / 2, r = t + w / 2;
      body(); G.quad(...q(l, o1, y1 - h), ...q(r, o1, y1 - h), ...q(r, o0, y0 - h), ...q(l, o0, y0 - h)); G.quad(...q(r, o0, y0 - h), ...q(r, o1, y1 - h), ...q(r, o1, y1), ...q(r, o0, y0)); G.quad(...q(l, o1, y1 - h), ...q(l, o0, y0 - h), ...q(l, o0, y0), ...q(l, o1, y1)); tip(); G.quad(...q(l, o0, y0 - h), ...q(r, o0, y0 - h), ...q(r, o0, y0), ...q(l, o0, y0)); } } return R; },
    // Lines along the four hips from d0 to d1, lifted by h: for ridges above and beams below
    hips(n, d0, d1, h = 0) { return [0, 1, 2, 3].map(s => Array.from({ length: n + 1 }, (_, i) => { const p = pt(s, 1, d0 + (d1 - d0) * i / n); return [p[0], p[1] + h, p[2]]; })); },
    corners(from, low, wx, wz) { return [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([i, j]) => { const e = reach, p = [i * (a - from + e), y + up - low + soar * from, j * (b - from + e)], d = min(a - wx, b - wz); return [p, [i * (a - d), y - low + up * 0.35 + soar * d, j * (b - d)]]; }); },
    // The line of the gable's edge at x = ±(xr - inn), from the front eaves' side over the ridge to the back (for the right end) or the other way round (for the left one), so that the outside is on its right; `low` below the slope
    verge(end, n, inn = 0, low = 0, d0 = hip) { const P = []; for (let i = 0; i <= n; i++) P.push(d0 + (D - d0) * i / n); const L = P.map(d => pt(0, 1, d, low)).map(p => [p[0] - inn, p[1], p[2]]), M = [...L, ...L.slice(0, -1).reverse().map(([x, h, z]) => [x, h, -z])]; return (end > 0 ? M : M.slice().reverse()).map(([x, h, z]) => [end * x, h, z]); },
    // A roof of tiles: rows of round ones up the slopes, `step` apart, r their radius, with discs at the eaves; between them courses of hollow ones, `lay` metres of each to be seen, their lips dark.
    // paint: { round, flat, lip, disc }: () => sets the colour
    tiles(G, { step = 0.26, r = 0.064, lay = 0.18, n = 7 }, paint) { const S = [[r, 0], [r * 0.74, r * 0.75], [0, r * 1.05], [-r * 0.74, r * 0.75], [-r, 0]], slope = hypot(D, rise) / D;
      for (let s = 0; s < 4; s += plainEnd ? 2 : 1) { const L = sides(s), m = floor((L - r * 1.6) / step), limit = t => s & 1 ? min(hip + ov - 0.02, L - abs(t) - 0.04) : abs(t) > xr - r ? min(hip, a - abs(t) - 0.04) : D - 0.06, at = (t, d, h) => { const w = W(s, max(0, d)), p = pt(s, max(-1, min(1, t / w)), max(0, d)); if (d < 0) { const [x, z] = place(s, 0, -d); p[0] += x; p[2] += z; } p[1] += h; return p; };
        for (let i = -m; i <= m; i++) { const t = i * step, top = limit(t); if (top < 0.12) continue; const k = max(1, round(n * top / D)), P = []; for (let j = 0; j <= k; j++) P.push(at(t, -0.03 + (top + 0.03) * j / k, 0.012)); paint.round(); run(G, P, S, { caps: 0, skip: 4 }); const p = P[0], [x, z] = place(s, 0, 1); paint.disc(); run(G, [[p[0] - x * 0.02, p[1] + r * 0.05, p[2] - z * 0.02], [p[0] + x * 0.022, p[1] + r * 0.05, p[2] + z * 0.022]], pole(r * 1.16, 10), { caps: 2 }); }
        for (let i = -m; i < m; i++) { const t0 = i * step + r * 0.8, t1 = (i + 1) * step - r * 0.8, top = min(limit(t0), limit(t1)), q = round(top * slope / lay), dl = lay / slope; for (let j = 0; j < q; j++) { const d0 = j * dl - 0.02, d1 = min(top, d0 + dl + 0.01), A = at(t0, d0, 0.03), B = at(t1, d0, 0.03), C = at(t1, d1, 0.006), E = at(t0, d1, 0.006); paint.flat(); G.quad(...A, ...B, ...C, ...E); paint.lip(); G.quad(...at(t0, d0, 0.004), ...at(t1, d0, 0.004), ...B, ...A); } } } return R; },
    // Short round tiles that lie across the edge of the gable
    kake(G, end, r = 0.064, step = 0.26, d0 = hip + 0.1) { const slope = hypot(D, rise) / D; for (const z of [1, -1]) for (let d = d0; d < D - 0.2; d += step / slope) { const y1 = y + prof(d) + 0.05, P = [[end * (xr - 0.3), y1, z * (b - d)], [end * (xr + 0.02), y1, z * (b - d)]]; run(G, P, pole(r, 8), { caps: 2 }); } return R; },
  }; return R;
}
// Section of a ridge of tiles: a box with a rounded back, w wide, h high, its foot `sink` below the line
export const back = (w, h, sink = 0.04) => [[-w / 2, -sink], [w / 2, -sink], [w / 2, h * 0.62], [w * 0.3, h * 0.92], [0, h], [-w * 0.3, h * 0.92], [-w / 2, h * 0.62]];

// ---- Small things ----
// A figure of several colours that is set many times: draw(layer) writes into layer('red'), layer('pale') …
export const figure = draw => { let M = null; return () => { if (M) return M; const L = {}; draw(n => L[n] ??= new Geo(1 << 9).at()); for (const g of Object.values(L)) g.ao = 127; return M = L; }; };
export function set(G, M, paint, x, y, z, o) { const L = M(); for (const n in L) { paint[n](G); stamp(G, L[n], x, y, z, o); } return G; }
// An arm (hijiki): l long, h high, t thick, its lower corners rounded off; faces in one layer, rounded undersides and ends in the other
export function arm(face, rim, l, h, t, y = 0, z = 0) {
  const r = min(h * 0.75, l / 4), Q = [[l / 2 - r * 1.25, 0], [l / 2 - r * 0.72, h * 0.07], [l / 2 - r * 0.3, h * 0.24], [l / 2, h * 0.52], [l / 2, h]], P = [...Q.map(p => [p[0], p[1] + y]), ...Q.slice().reverse().map(p => [-p[0], p[1] + y])]; board(face, P, z - t / 2, z + t / 2, { back: true, edge: false });
  for (const s of [1, -1]) for (let i = 0; i + 1 < Q.length; i++) { const [a, b] = s > 0 ? [Q[i], Q[i + 1]] : [Q[i + 1], Q[i]]; rim.quad(s * a[0], a[1] + y, z - t / 2, s * b[0], b[1] + y, z - t / 2, s * b[0], b[1] + y, z + t / 2, s * a[0], a[1] + y, z + t / 2); }
  face.quad(-Q[0][0], y, z - t / 2, Q[0][0], y, z - t / 2, Q[0][0], y, z + t / 2, -Q[0][0], y, z + t / 2); face.quad(-l / 2, y + h, z + t / 2, l / 2, y + h, z + t / 2, l / 2, y + h, z - t / 2, -l / 2, y + h, z - t / 2);
}
// A bearing block (masu): w wide at the top, h high, its foot drawn in; at x, y (foot), z
export function block(G, foot, x, y, z, w, h, d = w) { const p = (q, e) => [[x - q, z + e], [x + q, z + e], [x + q, z - e], [x - q, z - e]], a = w / 2, b = d / 2, r = 0.7; foot.loft(p(a * r, b * r), y, p(a, b), y + h * 0.45); foot.quad(x - a * r, y, z - b * r, x + a * r, y, z - b * r, x + a * r, y, z + b * r, x - a * r, y, z + b * r); G.loft(p(a, b), y + h * 0.45, p(a, b), y + h); G.quad(x - a, y + h, z + b, x + a, y + h, z + b, x + a, y + h, z - b, x - a, y + h, z - b); }

// Outlines (right halves from the bottom up, in shares of width and height): a window with a cusped head (katomado), the frog's-leg strut (kaerumata), the pendant under a gable (gegyo), a gourd-shaped plate
export const CUSP = [[0.5, 0], [0.44, 0.3], [0.43, 0.58], [0.41, 0.72], [0.34, 0.81], [0.25, 0.85], [0.17, 0.86], [0.12, 0.92], [0, 1]];
export const FROG = [[0.5, 0], [0.5, 0.12], [0.4, 0.2], [0.33, 0.36], [0.26, 0.5], [0.27, 0.68], [0.2, 0.8], [0.15, 0.92], [0.08, 1], [0, 0.97]];
export const cusped = (w, h, x = 0, y = 0) => mirrored(CUSP.map(([a, b]) => [a * w, b * h])).map(([a, b]) => [a + x, b + y]);
export const frog = (w, h, x = 0, y = 0) => mirrored(FROG.map(([a, b]) => [a * w, b * h])).map(([a, b]) => [a + x, b + y]);
export const cloud = (w, h, x = 0, y = 0) => mirrored([[0.12, 0], [0.3, 0.06], [0.42, 0.24], [0.5, 0.42], [0.42, 0.62], [0.28, 0.72], [0.2, 0.92], [0.06, 1]].map(([a, b]) => [a * w, b * h])).map(([a, b]) => [a + x, b + y]);
// The carved end of a beam that comes out beside a post (kibana): starts at x = 0, l long, h high; outline to the right
export const nose = (l, h) => [[0, 0], [l * 0.22, h * 0.02], [l * 0.36, h * 0.12], [l * 0.42, h * 0.27], [l * 0.55, h * 0.24], [l * 0.7, h * 0.33], [l * 0.78, h * 0.5], [l * 0.93, h * 0.55], [l, h * 0.72], [l * 0.92, h * 0.88], [l * 0.7, h * 0.95], [l * 0.5, h], [0, h]];
// A plate with a rim of another colour that is e wide: rim outline, then the smaller face in front of it
export const shrink = (P, e) => { const n = P.length; return P.map((p, i) => { const a = P[(i + n - 1) % n], b = P[(i + 1) % n], u = unit(p[0] - a[0], p[1] - a[1], 0), v = unit(b[0] - p[0], b[1] - p[1], 0), q = [-(u[1] + v[1]), u[0] + v[0]], l = hypot(...q) || 1, k = e / max(0.45, (q[0] * -u[1] + q[1] * u[0]) / l); return [p[0] + q[0] / l * k, p[1] + q[1] / l * k]; }); };

// A railing (koran) along P ([x, z], open line), its foot at y, h high: three rails, the top one round and carried on beyond the corners, posts and small struts between. K: { rail(G), end(G) } colours; o.cross: how far the rails stand out at the ends
export function railing(G, P, y, h, K, { gap = 0.42, w = 0.045, cross: o = 0.12, near = true, posts = true, open = [0, 0], tops = null } = {}) {
  for (let i = 0; i + 1 < P.length; i++) { const [ax, az] = P[i], [bx, bz] = P[i + 1], l = hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l, e0 = i || !open[0] ? o : 0, e1 = i + 2 < P.length || !open[1] ? o : 0, L = (d0, d1, yy) => [[ax + ux * d0, yy, az + uz * d0], [ax + ux * d1, yy, az + uz * d1]];
    K.rail(G); run(G, L(-e0 * 0.6, l + e1 * 0.6, y + w * 0.6), bar(w, w * 1.1)); run(G, L(-e0 * 0.8, l + e1 * 0.8, y + h * 0.5), bar(w * 0.9, w)); run(G, L(-e0, l + e1, y + h - w * 0.5), near ? pole(w * 0.5, 6) : bar(w, w));
    if (!near) continue; const n = max(1, round(l / gap)); for (let k = 0; k <= n; k++) { const d = l * k / n, main = k === 0 || k === n; if (main && !posts) continue; const x = ax + ux * d, z = az + uz * d, q = main ? w * 0.62 : w * 0.45; G.box(x - q, y, z - q, x + q, y + h - w * 0.8, z + q, 'bt'); }
    K.end(G); for (const [d, s, yy, r] of [[-e0, -1, y + h - w * 0.5, w * 0.62], [l + e1, 1, y + h - w * 0.5, w * 0.62], [-e0 * 0.8, -1, y + h * 0.5, w * 0.56], [l + e1 * 0.8, 1, y + h * 0.5, w * 0.56], [-e0 * 0.6, -1, y + w * 0.6, w * 0.6], [l + e1 * 0.6, 1, y + w * 0.6, w * 0.6]]) { if ((s < 0 ? e0 : e1) === 0) continue; const x = ax + ux * d, z = az + uz * d; run(G, [[x - ux * s * w * 1.1, yy, z - uz * s * w * 1.1], [x + ux * s * 0.006, yy, z + uz * s * 0.006]], bar(r * 2, r * 2)); } }
}
// The onion on a railing's post (giboshi), its foot at y
export const onion = (G, x, y, z, r, seg = 10) => G.lathe(x, z, [[r, y], [r * 1.1, y + r * 0.25], [r * 0.82, y + r * 0.45], [r * 0.82, y + r * 1.0], [r * 1.05, y + r * 1.15], [r * 0.62, y + r * 1.5], [r * 0.98, y + r * 2.2], [r * 0.9, y + r * 2.75], [r * 0.42, y + r * 3.25], [r * 0.1, y + r * 3.75], [0, y + r * 3.8]], seg, { smooth: true });
// A lattice of bars in a frame: x0…x1, y0…y1, its face at z; nx and ny bars, w wide, t thick
export function lattice(G, x0, y0, x1, y1, z, nx, ny, w, t = 0.02) { for (let i = 1; i <= nx; i++) { const x = x0 + (x1 - x0) * i / (nx + 1); G.box(x - w / 2, y0, z - t, x + w / 2, y1, z, 'kbt'); } for (let i = 1; i <= ny; i++) { const y = y0 + (y1 - y0) * i / (ny + 1); G.box(x0, y - w / 2, z - t, x1, y + w / 2, z - 0.003, 'klr'); } return G; }
export { STY, hex, shade };
