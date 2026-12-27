import { STY, plain } from '../../src/world/assets/landmarks/styles.js';
import { ccw } from '../../src/world/assets/landmarks/mesh.js';
import { bench } from './garden.js';
import { stand } from './japan.js';
import { DIAMOND as D, FIELDS } from './sport.plan.js';

// The two ball fields of Big Rec: terraces of old concrete round the corner behind home plate, a tall fence of wire on their front wall, bases, plates, benches for the players. Earth, grass, chalk lines and mounds: sport.ground.js.
// Laser scan of 2023: front wall 0.8 m, seven steps up to 75.6 m, the fence up to 79.0 m.
plain('spCast', 'concrete', { joint: [3.66, 0, 0.018, 0.22], weather: [0.2, 0.36, 0.18, 0] });
plain('spSteel', 'metal', { weather: [0.09, 0.12, 0.05, 0] });
const { PI, hypot, SQRT2 } = Math, RAD = PI / 180, CAST = 0x67635b, PADS = 0xb4b2aa, GALV = 0x6f7475, ROWS = 7;
const lerp = (A, B, t) => A.map((p, i) => [p[0] + (B[i][0] - p[0]) * t, p[1] + (B[i][1] - p[1]) * t]);
// A place s metres along a line, and the way it runs there.
const along = (L, s) => { let i = 0; for (; i + 2 < L.length; i++) { const l = hypot(L[i + 1][0] - L[i][0], L[i + 1][1] - L[i][1]); if (s <= l) break; s -= l; } const l = hypot(L[i + 1][0] - L[i][0], L[i + 1][1] - L[i][1]), d = [(L[i + 1][0] - L[i][0]) / l, (L[i + 1][1] - L[i][1]) / l]; return [L[i][0] + d[0] * s, L[i][1] + d[1] * s, ...d]; };
const size = L => L.reduce((s, p, i) => i ? s + hypot(p[0] - L[i - 1][0], p[1] - L[i - 1][1]) : 0, 0);

export default (ctx, near) => {
  const G = ctx.geo(), W = ctx.thin();
  for (const q of FIELDS) {
    // ---- terraces, in metres from home plate along the compass; the field lies to the right of the line
    const [hx, hz] = q.home, near0 = q.stand.inner.map(p => [p[0] - hx, p[1] - hz]), far0 = q.stand.outer.map(p => [p[0] - hx, p[1] - hz]), foot = q.y - 0.7, first = q.y + 0.75, rise = (q.high - first) / (ROWS - 1); G.at(hx, 0, hz, 0); G.use(CAST, { sty: STY.spCast, rough: 0.92 });
    for (let k = 0; k < ROWS; k++) {
      const L0 = lerp(near0, far0, k / ROWS), L1 = lerp(near0, far0, (k + 1) / ROWS), y = first + rise * k, y0 = k ? y - rise : foot; let s = 0;
      for (let i = 0; i + 1 < L0.length; i++) { const a = L0[i], b = L0[i + 1], c = L1[i + 1], d = L1[i], l = hypot(b[0] - a[0], b[1] - a[1]); G.wall(a[0], a[1], b[0], b[1], y0, y, s, y0, s + l, y); G.quad(a[0], y, a[1], b[0], y, b[1], c[0], y, c[1], d[0], y, d[1], s, 0, s + l, 1); s += l; }
      const a = L0[0], d = L1[0], b = L0.at(-1), c = L1.at(-1); G.wall(d[0], d[1], a[0], a[1], foot, y); G.wall(b[0], b[1], c[0], c[1], foot, y);
    }
    // steps between the rows
    const len = size(near0); if (near) for (const f of [0.14, 0.38, 0.62, 0.86]) for (let k = 1; k < ROWS; k++) { const [x, z, dx, dz] = along(lerp(near0, far0, k / ROWS), size(lerp(near0, far0, k / ROWS)) * f), y = first + rise * (k - 1), w = 0.6, e = 0.42, p = [[x - dx * w - dz * e, z - dz * w + dx * e], [x + dx * w - dz * e, z + dz * w + dx * e], [x + dx * w, z + dz * w], [x - dx * w, z - dz * w]]; G.wall(...p[0], ...p[1], y, y + rise / 2); G.wall(...p[1], ...p[2], y, y + rise / 2); G.wall(...p[3], ...p[0], y, y + rise / 2); G.quad(p[0][0], y + rise / 2, p[0][1], p[1][0], y + rise / 2, p[1][1], p[2][0], y + rise / 2, p[2][1], p[3][0], y + rise / 2, p[3][1]); }
    // ---- the fence on the front wall: steel posts and rails (the wire itself is baked with the fences of the yards)
    W.use(GALV, 0.95); for (let i = 0; i + 1 < near0.length; i++) { const a = near0[i], b = near0[i + 1], l = hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 3.05)), o = 0.12, dx = (b[0] - a[0]) / l * o, dz = (b[1] - a[1]) / l * o, at = t => [hx + a[0] + (b[0] - a[0]) * t + dz, hz + a[1] + (b[1] - a[1]) * t - dx]; for (let j = i ? 1 : 0; j <= n; j++) { const p = at(j / n); W.seg(p[0], first - 0.1, p[1], p[0], q.fence, p[1], 0.044); } for (const y of near ? [q.fence - 0.03, 77.6, 76.1, 74.6, first + 0.1] : [q.fence - 0.03, 76.1]) W.seg(at(0)[0], y, at(0)[1], at(1)[0], y, at(1)[1], 0.024); }
    // ---- benches of the two teams before the wall, looking at the field
    for (const s of [len * 0.17, len * 0.83]) { const [x, z, dx, dz] = along(near0, s); G.at(hx + x - dz * 1.5, 0, hz + z + dx * 1.5, Math.atan2(-dz, dx)); bench(G, 0, 0, q.y + 0.02, 6.2, { wood: 0x2a4a38, iron: 0x3c4442, supports: 5 }); }
    // ---- bases and plates in the axes of the field
    const F = stand(hx, hz, -q.turn * RAD), y = q.y, B = D.base, put = (a, b) => [(b - a) / SQRT2, (b + a) / SQRT2]; F(G); G.use(PADS, { sty: STY.smooth, rough: 0.7 });
    for (const [u, v] of [[B - 0.19, 0.19], [B, B], [0.19, B - 0.19]]) G.box(u - 0.19, y - 0.05, v - 0.19, u + 0.19, y + 0.075, v + 0.19, 'b');
    G.prism(ccw([put(0, 0), put(0.216, 0.216), put(0.216, 0.432), put(-0.216, 0.432), put(-0.216, 0.216)]), y - 0.05, y + 0.014); G.prism(ccw([put(-0.305, 18.44), put(0.305, 18.44), put(0.305, 18.59), put(-0.305, 18.59)]), q.top - 0.1, q.top + 0.018);
  }
  // the small house of the gardeners between the field and the handball courts, in place of a tower the rules had put there
  const S = [[-3999.3, 3695.9], [-3991.2, 3693.1], [-3988.9, 3699.7], [-3997, 3702.5]], y = 75.7; G.at(0, 0, 0, 0); G.use(0x9d917f, { sty: STY.concrete, rough: 0.9 }); G.prism(ccw(S), y - 1, y + 3, { cap: false }); G.at(-3994.1, 0, 3697.8, 0.333); G.use(0x6d3a2c, { sty: STY.tile, rough: 0.85 }); G.gable([[-4.29, 3.48], [4.29, 3.48], [4.29, -3.48], [-4.29, -3.48]], y + 3, 1.25, { over: 0.35, thick: 0.14, wall: 0x9d917f });
  G.use(0x2f3a34, { sty: STY.smooth, rough: 0.6 }); G.box(-2.6, y, 3.4, -0.2, y + 2.3, 3.53, 'k'); G.box(1.4, y + 1, 3.4, 2.8, y + 2.1, 3.53, 'k');
  ctx.put('ball fields', G); ctx.wires('fence posts', W, {});
};
