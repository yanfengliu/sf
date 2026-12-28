import { STY, plain } from '../../../src/world/assets/landmarks/kit.js';
import { along, bar, strip } from '../hallidie/bars.js';
import { FAR, at, band, flatWord, mover, side, stairs, treads } from './kit.js';
import { SLOPE, WALL, street } from './plan.js';
import { PLAZAS, closed, rim } from './plazas.plan.js';

// The ways down at 16th and 24th Street Mission (sizes: plazas.plan.js). Thick walls of concrete slope down between the lanes; the walls round about are ribbed and dark. At 16th Street the railing is made of coloured sheets between piers with blue caps, at 24th Street of white pickets that bend inwards.
plain('seRib', 'concrete', { joint: [0.075, 0, 0.02, 0.6], weather: [0.1, 0.2, 0.1, 0.05] });
const RAD = Math.PI / 180, PALE = 0x9a958a, RIB = 0x5d574d, WHITE = 0xd9d7cf, BLUE = 0x2c78b8, INK = 0x1b1c1e, SHEETS = [0xd9871f, 0x2f9250, 0xc23f2a, 0x2f55ad, 0x923f86, 0xd0a52a];
const NAME = { sixteenth: '16TH STREET MISSION', twentyfourth: '24TH STREET MISSION' };

// A sloping wall between two lanes, from v = a to b: as high as a rail before the first step, then falling with the flight. lift: how far its top stands above the line of the steps
function bulk({ G, L, near }, e, a, b, lift, from, rails) {
  const m = (a + b) / 2, stop = e.end + FAR, s0 = street(e, 0, m), y = u => s0 - Math.max(0, u) * SLOPE, Q = [[from, y(0) + lift], ...(near ? [[-0.1, y(0) + lift]] : []), [0.25, y(0.25) + lift], [stop, y(stop) + lift]], low = u => y(u) - 0.75; G.use(PALE, { sty: STY.concrete, rough: 0.88, ao: 0.9 }); band(G, Q, a, b);
  for (const [s, v] of [[1, b], [-1, a]]) for (let j = 0; j + 1 < Q.length; j++) { G.use(PALE, { sty: STY.concrete, rough: 0.88, ao: Q[j][0] > 6 ? 0.5 : 0.85 }); side(G, s, v, Q[j][0], Q[j + 1][0], low(Q[j][0]), Q[j][1], low(Q[j + 1][0]), Q[j + 1][1]); } G.wall(from, a, from, b, s0 - 0.4, y(0) + lift);
  if (near && rails) { L.use(0x55534e); for (const [s, v] of [[1, b], [-1, a]]) if (rails.includes(s)) L.path([[from + 0.25, y(0) + lift - 0.12, v + s * 0.07], [0.3, y(0.3) + lift - 0.12, v + s * 0.07], [e.end, y(e.end) + lift - 0.12, v + s * 0.07]], 0.025); }
}

function inside(T, e, id) {
  const { ctx, G, F, near } = T, a = e.left + WALL + 0.02, b = e.right - WALL - 0.02, s0 = street(e, 0, 0), lid = s0 - 0.98, stop = e.end + FAR, B = u => s0 - Math.max(0, u) * SLOPE - 0.75, top = (u, v) => street(e, u, v) + e.base - 0.02, wall = o => G.use(RIB, { sty: STY.seRib, rough: 0.9, ...o }), u0 = e.side - WALL - 0.02;
  // side walls (the round court has none: there the flights stand free between two beds)
  for (const [s, v] of [[1, a], [-1, b]]) { const n = near ? 4 : 2; if (e.shape !== 'circle') for (let i = 0; i < n; i++) { const p = u0 * i / n, q = u0 * (i + 1) / n; wall({ ao: 0.85 - 0.1 * i }); side(G, s, v, p, q, B(p), top(p, v), B(q), top(q, v)); } wall({ ao: 0.2 }); side(G, s, v, u0, stop, B(u0), lid, B(stop), lid); }
  const P = closed(e, WALL + 0.02); let t = 0; wall({ ao: 0.75 }); for (let i = 0; i + 1 < P.length; i++) { const [p, q] = P[i], [r, z] = P[i + 1], l = Math.hypot(r - p, z - q); G.quad8(p, lid, q, r, lid, z, r, top(r, z), z, p, top(p, q), q, t, lid, t + l, lid, t + l, top(r, z), t, top(p, q)); t += l; }
  G.use(PALE, { sty: STY.concrete, ao: 0.2, ex: 40 }); G.quad(u0, lid, a, stop, lid, a, stop, lid, b, u0, lid, b); G.use(0x8a4a34, { sty: STY.concrete, rough: 0.5, ao: 0.3, ex: 30 }); { const f = e.steps.at(-1), y = s0 - f[2]; G.quad(f[0], y - 0.01, b, stop, y - 0.01, b, stop, y - 0.01, a, f[0], y - 0.01, a); }
  wall({ ao: 0.14, ex: 34 }); G.quad(stop, s0 - e.floor - 0.6, a, stop, s0 - e.floor - 0.6, b, stop, lid, b, stop, lid, a);
  G.use(0xf4f1e6, { sty: STY.smooth, ex: 150, ao: 0.4 }); for (const v of [-2, 0.2, 2.4]) G.quad(e.end + 0.15, lid - 0.015, v - 0.09, stop - 0.2, lid - 0.015, v - 0.09, stop - 0.2, lid - 0.015, v + 0.09, e.end + 0.15, lid - 0.015, v + 0.09);
  if (near) { const u = P[P.length >> 1][0] - 0.03; F.use(INK, { sty: STY.smooth, rough: 0.5 }); F.box(u - 0.05, lid + 0.2, -1.25, u, lid + 0.42, 1.25, ''); flatWord(ctx, F, NAME[id], [u - 0.055, lid + 0.265], 0.1); }
  for (const v of [-2, 2]) ctx.glow(at(e, e.end + 0.7, v, lid - 0.5), { cd: 230, tone: 1, reach: 9 });
}

function railing(T, e) {
  const { G, F, L, near } = T, h = e.base, n = 10, K = rim(e, 0, n).map(([u, v]) => [u, v, street(e, u, v)]); G.use(e.rail === 'panels' ? PALE : 0x7c766b, { sty: e.rail === 'panels' ? STY.concrete : STY.seRib, rough: 0.88 }); strip(G, K, near ? [[0, -0.4], [0, h - 0.03], [0.03, h], [WALL - 0.03, h], [WALL, h - 0.03], [WALL, -0.4]] : [[0, -0.4], [0, h], [WALL, h], [WALL, -0.4]]);
  for (const v of [e.left, e.right - WALL]) { const y = street(e, 0, v); if (e.shape !== 'circle') G.wall(0, v, 0, v + WALL, y - 0.2, y + h); }
  const M = rim(e, WALL / 2, n).map(([u, v]) => [u, v, street(e, u, v)]);
  if (e.rail === 'pickets') {
    const up = h + 0.72; G.use(WHITE, { sty: STY.metal, rough: 0.5 }); for (const y of [h + 0.1, up - 0.16]) strip(G, M, bar(0.04, y, y + 0.045), { shut: near }); L.use(WHITE);
    if (near) for (const [u, v] of along(M, 0.145)) { const y = street(e, u, v), c = e.middle ?? [e.end / 2, 0], d = Math.hypot(c[0] - u, c[1] - v) || 1, k = 0.13 / d; L.path([[u, y + h, v], [u, y + up - 0.12, v], [u + (c[0] - u) * k * 0.35, y + up - 0.02, v + (c[1] - v) * k * 0.35], [u + (c[0] - u) * k, y + up, v + (c[1] - v) * k]], 0.022); } else for (let i = 0; i + 1 < M.length; i++) for (const k of [0.3, 0.52]) L.seg(M[i][0], M[i][2] + h + k, M[i][1], M[i + 1][0], M[i + 1][2] + h + k, M[i + 1][1], 0.045); return;
  }
  // piers with blue caps about every two metres, a coloured sheet in a dark frame between two of them, a blue rail on top
  const S = []; let len = 0; const W = M.map((q, i) => (len += i ? Math.hypot(q[0] - M[i - 1][0], q[1] - M[i - 1][1]) : 0)), on = s => { let i = 1; while (i < W.length - 1 && W[i] < s) i++; const t = (s - W[i - 1]) / (W[i] - W[i - 1] || 1); return [M[i - 1][0] + (M[i][0] - M[i - 1][0]) * t, M[i - 1][1] + (M[i][1] - M[i - 1][1]) * t]; }; const count = Math.round((len - 0.4) / 2.15); for (let i = 0; i <= count; i++) S.push(on(0.2 + (len - 0.4) * i / count));
  S.forEach(([u, v], i) => {
    const y = street(e, u, v), r = 0.21; G.use(PALE, { sty: STY.concrete, rough: 0.85 }); G.box(u - r, y - 0.2, v - r, u + r, y + 1.24, v + r, 'b'); G.use(BLUE, { sty: STY.metal, rough: 0.5 }); G.box(u - 0.17, y + 1.24, v - 0.17, u + 0.17, y + 1.31, v + 0.17, 'b'); if (!i) return;
    const [p, q] = S[i - 1], l = Math.hypot(u - p, v - q), dx = (u - p) / l, dz = (v - q) / l, f = s => [p + dx * s, q + dz * s], [ax, az] = f(r + 0.06), [bx, bz] = f(l - r - 0.06), y0 = street(e, p, q); const lo = h + 0.06, hi = 1.13; L.use(BLUE); L.seg(p + dx * r, y0 + 1.2, q + dz * r, u - dx * r, y + 1.2, v - dz * r, 0.032); L.use(INK); for (const k of [lo, hi]) L.seg(ax, y0 + k, az, bx, y + k, bz, 0.024); L.seg(ax, y0 + lo, az, ax, y0 + hi, az, 0.024); L.seg(bx, y + lo, bz, bx, y + hi, bz, 0.024);
    G.use(SHEETS[(i * 5 + (e.name === 'NE' ? 2 : 0)) % SHEETS.length], { sty: STY.smooth, rough: 0.55 }); G.quad(ax, y0 + lo, az, bx, y + lo, bz, bx, y + hi, bz, ax, y0 + hi, az); G.quad(bx, y + lo, bz, ax, y0 + lo, az, ax, y0 + hi, az, bx, y + hi, bz);
    if (near) { F.use(0x2a2622, { sty: STY.smooth, rough: 0.8 }); const nx = -dz * 0.006, nz = dx * 0.006; for (let c = 0; c < 9; c++) for (let d = 0; d < 3; d++) { const s = r + 0.2 + (l - 2 * r - 0.4) * (c + (d % 2 ? 0.5 : 0)) / 8.5, Y = (y0 + y) / 2 + lo + (hi - lo) * (d + 0.5) / 3, z = 0.05 + 0.02 * ((c + d) % 2); if (s > l - r - 0.14) continue; const [x0, z0] = f(s - z), [x1, z1] = f(s + z), [m0, m1] = f(s); for (const k of [1, -1]) k > 0 ? F.quad(m0 + nx, Y - z, m1 + nz, x1 + nx, Y, z1 + nz, m0 + nx, Y + z, m1 + nz, x0 + nx, Y, z0 + nz) : F.quad(m0 - nx, Y - z, m1 - nz, x0 - nx, Y, z0 - nz, m0 - nx, Y + z, m1 - nz, x1 - nx, Y, z1 - nz); } }
  });
  // two broad steps to sit on round the curved end
  if (e.shape === 'arc') for (const [d, y] of [[-1.55, 0.2], [-0.75, 0.42]]) { const O = closed(e, d, n), I = closed(e, 0.05, n); G.use(0x827f78, { sty: STY.concrete, rough: 0.88 }); for (let i = 0; i < n; i++) { const [p, q] = [O[i], O[i + 1]], [r, s] = [I[i], I[i + 1]], Y = w => street(e, ...w) + y; G.quad(r[0], Y(r), r[1], s[0], Y(s), s[1], q[0], Y(q), q[1], p[0], Y(p), p[1]); G.quad(p[0], Y(p) - y - 0.2, p[1], p[0], Y(p), p[1], q[0], Y(q), q[1], q[0], Y(q) - y - 0.2, q[1]); } for (const [p, r, f] of [[O[0], I[0], 1], [O[n], I[n], 0]]) { const Y = w => street(e, ...w) + y, k = f ? [p, r] : [r, p]; G.quad(k[1][0], Y(k[1]) - y - 0.2, k[1][1], k[1][0], Y(k[1]), k[1][1], k[0][0], Y(k[0]), k[0][1], k[0][0], Y(k[0]) - y - 0.2, k[0][1]); } }
}

// Two lamps at the far corners of the railing: blue posts with a hanging bell at 16th Street, grey ones with a flat box at 24th Street.
function lamps({ ctx, G, near }, e) {
  const blue = e.rail === 'panels'; for (const s of [-1, 1]) {
    const v = s < 0 ? e.left - 0.45 : e.right + 0.45, u = e.shape === 'circle' ? 8.6 : e.side - 1.2, w = e.shape === 'circle' ? s * (e.r - 0.6) : v, y = street(e, u, w), h = blue ? 4.5 : 4.1; G.use(blue ? BLUE : 0x5d5c58, { sty: STY.metal, rough: 0.5 }); G.cyl(u, w, 0.055, y - 0.2, y + h, near ? 8 : 5, false); G.cyl(u, w, 0.11, y - 0.2, y + 0.35, near ? 8 : 5, true);
    if (blue) { G.beam(u, y + h - 0.12, w, u, y + h - 0.12, w - s * 0.62, 0.05, 0.05); G.lathe(u, w - s * 0.62, [[0.05, y + h - 0.14], [0.09, y + h - 0.24], [0.25, y + h - 0.46]], near ? 10 : 6); } else G.box(u - 0.2, y + h - 0.02, w - 0.3, u + 0.2, y + h + 0.16, w + 0.3, 'b');
    const z = blue ? w - s * 0.62 : w, b = blue ? y + h - 0.44 : y + h - 0.03, q = blue ? 0.16 : 0.18; G.use(0xfff0d2, { sty: STY.smooth, ex: 190 }); G.quad(u - q, b, z - q, u + q, b, z - q, u + q, b, z + q, u - q, b, z + q); ctx.glow(at(e, u, z, b - 0.15), { cd: 520, tone: 3, reach: 15 });
  }
}

export const plaza = id => (ctx, near) => {
  const all = near ? null : ctx.geo(), L = ctx.thin(), moving = [];
  for (const o of PLAZAS[id]) {
    const e = { ...o, station: id, moving: true, half: 4 }, G = all ?? ctx.geo(), F = near ? ctx.geo() : null, n = L.n; e.steps = treads(e); const T = { ctx, near, G, F, L }; for (const g of [G, F]) g?.at(e.x, 0, e.z, -e.turn * RAD); const [m, p, q] = e.lanes, ring = e.shape === 'circle';
    moving.push(mover(T, e, m[0], m[1])); for (const l of [p, q]) stairs(T, { ...e, tint: [0x8a5545, 0x77483a] }, l[0], l[1]);
    bulk(T, e, m[1], p[0], 1.0, -1.35, [1]); bulk(T, e, p[1], q[0], 1.0, -1.35, [-1, 1]); if (ring) { bulk(T, e, e.left, m[0], 1.0, -1.35, null); bulk(T, e, q[1], e.right, 1.0, -1.35, [-1]); } else { bulk(T, e, e.left + WALL, m[0], 0.62, 0, null); bulk(T, e, q[1], e.right - WALL, 0.95, 0, [-1]); }
    inside(T, e, id); railing(T, e); lamps(T, e);
    const c = Math.cos(e.turn * RAD), s = Math.sin(e.turn * RAD); for (let i = n; i < L.n; i++) for (const Q of [L.A, L.B]) { const j = i * 4, u = Q[j], v = Q[j + 2]; Q[j] = e.x + u * c - v * s; Q[j + 2] = e.z + u * s + v * c; }
    G.at(); F?.at(); if (near) { ctx.put(`way down ${e.name}`, G); ctx.put(`way down ${e.name}, small`, F, { feature: 0.03 }); }
  }
  ctx.special('movingSteps', 'moving stairs ' + id, moving);
  if (all) ctx.put('ways down', all); ctx.wires('rails', L, { round: true });
};
