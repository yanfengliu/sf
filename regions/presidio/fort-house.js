import { frame } from '../../src/world/assets/landmarks/parts.js';
import { STY, plain } from '../../src/world/assets/landmarks/styles.js';

// The white wooden house with the red roof on the lawn before Fort Point, rest rooms of the park. Roof, lantern and place: laser scan of 2023 (ridge 10.64 m, eaves 9.13 m, lantern 11.54 m above the sea); walls, windows, doors and colours: three photographs from Marine Drive, the bay and the hill (notes.md). Its terrace and the walls round it are ground (ground.js).
// Axes: x along the front, to the right for somebody who comes from the road; z out to the road.
plain('fpShingle', 'brick', { joint: [0.33, 0.145, 0.008, 0.35], weather: [0.14, 0.05, 0.16, 0] });
const H = frame(-5013.653, -888.219, 111 * Math.PI / 180), F = 6.55, X = 4.65, Z = 2.85, RIDGE = 10.64, K = 0.456, THICK = 0.13, PI = Math.PI, C = { board: 0xd3cebf, dark: 0xa8a395, green: 0x47665a, roof: 0x78322b, door: 0xc6c0b0, glass: 0x2c353a, plinth: 0x86827a, soffit: 0xb9b4a6 };
const under = z => RIDGE - THICK - K * Math.abs(z), LAP = 0.15; // underside of the roof above a place

// Clapboards on a wall in its own axes (x to the right, z out), round its openings [x0, x1, y0, y1]; side(y): half the width at a height, for gables.
function boards(G, near, x0, x1, y0, y1, holes = [], side = null) {
  const put = (a, b, c, d, p, q, u, v) => G.quad(a, p, u, b, p, u, c, q, v, d, q, v, a, p, c, q);
  if (!near) { G.use(C.board, { sty: STY.concrete, rough: 0.8 }); const Y = [...new Set([y0, ...holes.flatMap(h => [h[2], h[3]]).filter(y => y > y0 && y < y1), ...(side ? [Math.min(y1, side.knee)] : []), y1])].sort((a, b) => a - b); for (let i = 0; i + 1 < Y.length; i++) cut(Y[i], Y[i + 1], 0.012, 0.012); return; }
  for (let a = y0; a < y1 - 1e-3; a += LAP) {
    const b = Math.min(y1, a + LAP), S = [a, ...holes.flatMap(h => [h[2], h[3]]).filter(y => y > a + 1e-3 && y < b - 0.021), b - 0.018, b].sort((p, q) => p - q), out = y => 0.021 - 0.016 * (y - a) / LAP;
    for (let i = 0; i + 1 < S.length; i++) { G.use(S[i] >= b - 0.019 ? C.dark : C.board, { sty: STY.concrete, rough: 0.78 }); cut(S[i], S[i + 1], out(S[i]), out(S[i + 1])); }
  }
  function cut(p, q, u, v) {
    if (side) { const s = Math.min(X, side(p)), t = Math.max(0, side(q)); if (s > 0.01) put(-s, s, t, -t, p, q, u, v); return; }
    let I = [[x0, x1]]; for (const h of holes) if (h[2] < q - 1e-3 && h[3] > p + 1e-3) I = I.flatMap(([a, b]) => h[1] <= a || h[0] >= b ? [[a, b]] : [[a, Math.max(a, h[0])], [Math.min(b, h[1]), b]]).filter(([a, b]) => b - a > 1e-3); for (const [a, b] of I) put(a, b, b, a, p, q, u, v);
  }
}
const gable = (knee, half) => Object.assign(y => y <= knee ? half : half * Math.max(0, (RIDGE - THICK - y) / (RIDGE - THICK - knee)), { knee });

function roof(G, R, half, long, k) { // two planes with their thickness: green edges, pale soffit
  G.use(C.roof, { sty: STY.fpShingle, rough: 0.9 }); const e = R - k * half, l = Math.hypot(half, k * half); G.quad(-long, e, half, long, e, half, long, R, 0, -long, R, 0, 0, 0, 2 * long, l); G.quad(long, e, -half, -long, e, -half, -long, R, 0, long, R, 0, 0, 0, 2 * long, l);
  G.use(C.green, { sty: STY.concrete, rough: 0.7 }); for (const s of [1, -1]) { G.quad(-long * s, e - THICK - 0.02, half * s, long * s, e - THICK - 0.02, half * s, long * s, e, half * s, -long * s, e, half * s); for (const q of [1, -1]) { const x = long * s, a = half * q; if (s * q > 0) G.quad(x, e - THICK - 0.02, a, x, R - THICK - 0.02, 0, x, R, 0, x, e, a); else G.quad(x, R - THICK - 0.02, 0, x, e - THICK - 0.02, a, x, e, a, x, R, 0); } }
  G.use(C.soffit, { sty: STY.concrete, rough: 0.9, ao: 0.7 }); G.quad(-long, R - THICK, 0, long, R - THICK, 0, long, e - THICK, half, -long, e - THICK, half); G.quad(long, R - THICK, 0, -long, R - THICK, 0, -long, e - THICK, -half, long, e - THICK, -half);
}

export default (ctx, near) => {
  const G = ctx.geo(), D = ctx.geo(), PORCH = [-2.05, 2.05, F, F + 2.42], WIN = [-3.3, 3.3].map(x => [x - 0.43, x + 0.43, F + 1.34, F + 2.12]), knee = under(Z), back = Z - 1.2;
  H(G); G.use(C.plinth, { sty: STY.concrete, rough: 0.95 }); for (const [a, b] of [[-X, -2.05], [2.05, X]]) G.box(a - 0.015, 5.2, back, b + 0.015, F + 0.08, Z + 0.015, 'bk'); G.box(-X - 0.015, 5.2, -Z - 0.015, X + 0.015, F + 0.08, back, 'b'); G.cap2([[-2.05, Z + 0.3], [2.05, Z + 0.3], [2.05, back], [-2.05, back]], F + 0.025);
  // walls: front with porch and two windows, back, two gables; the porch inside with its two doors
  H(G, 0, Z); boards(G, near, -X, X, F + 0.08, knee, [PORCH, ...WIN]); H(G, 0, -Z, PI); boards(G, near, -X, X, F + 0.08, knee, [[-3.6, -2.9, F + 1.5, F + 2.1], [2.9, 3.6, F + 1.5, F + 2.1]]);
  for (const s of [1, -1]) { H(G, s * X, 0, s * PI / 2); boards(G, near, 0, 0, F + 0.08, RIDGE - THICK - 0.01, [], gable(knee, Z)); }
  const DOORS = [-1.37, 1.4].map(x => [x - 0.48, x + 0.48, F, F + 2.1]); H(G, 0, back); boards(G, near, -2.05, 2.05, F + 0.08, F + 2.42, DOORS); H(G, -2.05, (back + Z) / 2, PI / 2); boards(G, near, -0.6, 0.6, F + 0.08, F + 2.42); H(G, 2.05, (back + Z) / 2, -PI / 2); boards(G, near, -0.6, 0.6, F + 0.08, F + 2.42);
  H(G); G.use(C.soffit, { sty: STY.concrete, ao: 0.6 }); G.quad(-2.05, F + 2.42, back, 2.05, F + 2.42, back, 2.05, F + 2.42, Z, -2.05, F + 2.42, Z);
  G.use(C.green, { sty: STY.concrete, rough: 0.7 }); for (const x of [-X, X]) for (const z of [-Z, Z]) G.box(x - 0.06, F + 0.08, z - 0.06, x + 0.06, under(Z + 0.06), z + 0.06, 'bt'); // corner boards
  // lantern on the ridge, three panes on each side
  const LX = 3.5, LZ = 1.1, foot = RIDGE - K * LZ - 0.05, head = 11.54 - 0.12 - 0.44 * LZ; for (const s of [1, -1]) {
    H(G, 0, s * LZ, s > 0 ? 0 : PI); const P = [-2.32, 0, 2.32].map(x => [x - 0.84, x + 0.84, foot + 0.2, foot + 0.64]); boards(G, near, -LX, LX, foot, head, P); G.use(0x59666a, { sty: STY.glass, rough: 0.2 }); for (const [a, b, y0, y1] of P) G.quad(a, y0, -0.03, b, y0, -0.03, b, y1, -0.03, a, y1, -0.03);
    H(G, s * LX, 0, s * PI / 2); G.use(C.board, { sty: STY.concrete, rough: 0.8 }); G.quad(-LZ, foot, 0.012, LZ, foot, 0.012, LZ, head, 0.012, -LZ, head, 0.012); G.tri(-LZ, head, 0.012, LZ, head, 0.012, 0, 11.54 - 0.12, 0.012);
  }
  H(G); roof(G, RIDGE, 3.31, 5.08, K); roof(G, 11.54, 1.5, 3.97, 0.44);
  // panes and doors
  H(G, 0, Z); G.use(C.glass, { sty: STY.glass, rough: 0.15 }); for (const [a, b, y0, y1] of WIN) G.quad(a, y0, -0.05, b, y0, -0.05, b, y1, -0.05, a, y1, -0.05); H(G, 0, -Z, PI); for (const x of [-3.25, 3.25]) G.quad(x - 0.35, F + 1.5, -0.05, x + 0.35, F + 1.5, -0.05, x + 0.35, F + 2.1, -0.05, x - 0.35, F + 2.1, -0.05);
  H(G, 0, back); for (const [i, [a, b, y0, y1]] of DOORS.entries()) { G.use(C.door, { sty: STY.metal, rough: 0.6 }); G.quad(a, y0, -0.04, b, y0, -0.04, b, y1, -0.04, a, y1, -0.04); G.use(C.green, { sty: STY.concrete, rough: 0.7 }); G.box(a - 0.1, y0 + 0.03, 0, a, y1 + 0.1, 0.035, 'bk'); G.box(b, y0 + 0.03, 0, b + 0.1, y1 + 0.1, 0.035, 'bk'); G.box(a, y1, 0, b, y1 + 0.1, 0.035, 'k'); if (near) { D.use(0x23405e, { sty: STY.metal, rough: 0.5 }); H(D, (a + b) / 2, back); const m = 18, o = D.n; D.v(0, F + 1.48, -0.034, 0, 0, 1, 0, 0); for (let k = 0; k < m; k++) D.v(Math.cos(k / m * 2 * PI) * 0.15, F + 1.48 + Math.sin(k / m * 2 * PI) * 0.15, -0.034, 0, 0, 1, 0, 0); for (let k = 0; k < m; k++) D.t(o, o + 1 + k, o + 1 + (k + 1) % m); D.use(0x9a958a, { sty: STY.metal, rough: 0.35 }); const x = i ? -0.38 : 0.38; D.box(x - 0.02, F + 0.95, -0.04, x + 0.02, F + 1.2, 0.02, ''); D.quad(-0.46, F + 0.05, -0.036, 0.46, F + 0.05, -0.036, 0.46, F + 0.3, -0.036, -0.46, F + 0.3, -0.036); } }
  // green frames round the windows, white bars across them, round lamps
  const LAMPS = [[-2.42, F + 2.02, Z + 0.1], [2.42, F + 2.02, Z + 0.1], [-X - 0.1, F + 2.3, 0], [X + 0.1, F + 2.3, 0]];
  const trim = (g, a, b, y0, y1, w, out) => { g.box(a - w, y0 - w, 0.005, a, y1 + w, out, 'k'); g.box(b, y0 - w, 0.005, b + w, y1 + w, out, 'k'); g.box(a, y1, 0.005, b, y1 + w, out, 'k'); g.box(a, y0 - w, 0.005, b, y0, out + 0.02, 'k'); };
  H(G, 0, Z); G.use(C.green, { sty: STY.concrete, rough: 0.7 }); for (const [a, b, y0, y1] of WIN) trim(G, a, b, y0, y1, 0.09, 0.045); if (near) {
    H(D, 0, Z); D.use(C.board, { sty: STY.concrete, rough: 0.7 }); for (const [a, b, y0, y1] of WIN) { for (const t of [1 / 3, 2 / 3]) D.box(a + (b - a) * t - 0.012, y0, -0.05, a + (b - a) * t + 0.012, y1, -0.02, 'tbk'); D.box(a, (y0 + y1) / 2 - 0.012, -0.05, b, (y0 + y1) / 2 + 0.012, -0.02, 'lrk'); trim(D, a + 0.035, b - 0.035, y0 + 0.035, y1 - 0.035, 0.035, -0.012); }
    H(D, 0, -Z, PI); D.use(C.green, { sty: STY.concrete, rough: 0.7 }); for (const x of [-3.25, 3.25]) trim(D, x - 0.35, x + 0.35, F + 1.5, F + 2.1, 0.08, 0.04);
    H(D); for (const [x, y, z] of LAMPS) { const along = Math.abs(x) > 3; D.use(0x55534d, { sty: STY.metal, rough: 0.5 }); D.tube(x - (along ? Math.sign(x) * 0.1 : 0), y, z - (along ? 0 : 0.1), x, y, z, 0.085, 0.1, 12, true); D.use(0xd8d2bf, { sty: STY.smooth, rough: 0.4, ex: 30 }); D.tube(x, y, z, x + (along ? Math.sign(x) * 0.05 : 0), y, z + (along ? 0 : 0.05), 0.09, 0.05, 12, true); }
  }
  for (const [x, y, z] of LAMPS) { const along = Math.abs(x) > 3; ctx.glow(H.w(x + (along ? Math.sign(x) * 0.12 : 0), y, z + (along ? 0 : 0.12)), { cd: 70, tone: 3, reach: 7, seen: 0.09 }); }
  ctx.put('house on the lawn', G); if (near) ctx.put('its fittings', D, { feature: 0.03 });
};
