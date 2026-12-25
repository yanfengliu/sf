// Pier 39 behind its gate: the houses on both sides of the street, the walkways over it, the houses round the carousel and at the end of the pier. The parts share pier39-kit.js; each stands for itself in famous.js.
// Beyond the houses by plan: the few fronts that people remember, each at the heights of the laser scan.
import * as THREE from 'three';
import { STY, letters } from '../../src/world/assets/landmarks/kit.js';
import { HOUSES, STAIRS, WALKS } from './pier39-plan.js';
import { PI, ROOF, SKIN, WHITE, abs, cos, f, house, mix, sin, stair, walkway } from './pier39-kit.js';

const paint = (G, c, ex = 0, rough = 0.7) => G.use(c, { sty: STY.p39Paint, rough, ex }), lap = (G, skin) => G.use(SKIN[skin][0], { sty: STY[SKIN[skin][1]], rough: 0.8 });
// A wall that rises over the roof behind it: front, back and coping along the line `top`; it stands on the line v and faces the greater v.
const crest = (G, X, top, y0, v, deep, skin) => { f(G); for (let i = 0; i + 1 < X.length; i++) { const a = X[i], b = X[i + 1], [p, q] = [top(a + 1e-4), top(b - 1e-4)]; lap(G, skin); G.quad8(a, y0, v, b, y0, v, b, q, v, a, p, v, a, y0, b, y0, b, q, a, p); G.quad8(b, y0, v - deep, a, y0, v - deep, a, p, v - deep, b, q, v - deep, b, y0, a, y0, a, p, b, q); paint(G, WHITE); G.quad(a, p, v + 0.06, b, q, v + 0.06, b, q, v - deep - 0.06, a, p, v - deep - 0.06); G.quad(a, p - 0.16, v + 0.06, b, q - 0.16, v + 0.06, b, q, v + 0.06, a, p, v + 0.06); const r = i + 2 < X.length ? top(b + 1e-4) : y0, e = i ? 0 : y0; if (abs(r - q) > 0.05) { const [lo, hi] = r < q ? [r, q] : [q, r]; lap(G, skin); r < q ? G.quad(b, lo, v, b, lo, v - deep, b, hi, v - deep, b, hi, v) : G.quad(b, lo, v - deep, b, lo, v, b, hi, v, b, hi, v - deep); } if (e) G.quad(a, e, v - deep, a, e, v, a, p, v, a, p, v - deep); } };
const flat = (G, P, z, k = 1, x0 = 0, y0 = 0) => { const Q = P.map(([x, y]) => [x0 + x * k, y0 + y * k]), b = G.n; for (const [x, y] of Q) G.v(x, y, z, 0, 0, 1, x, y); for (const [i, j, l] of THREE.ShapeUtils.triangulateShape(Q.map(([x, y]) => new THREE.Vector2(x, y)), [])) (Q[j][0] - Q[i][0]) * (Q[l][1] - Q[i][1]) - (Q[j][1] - Q[i][1]) * (Q[l][0] - Q[i][0]) > 0 ? G.t(b + i, b + j, b + l) : G.t(b + i, b + l, b + j); };

const MORE = {
  // the arcade beside the carousel: a gable in the manner of the missions, a turret at the corner
  bend(ctx, G, W, near) {
    const n = near ? 24 : 8, top = u => { const d = abs(u - 29.5); return d <= 1.05 ? 15.4 : d < 5.4 ? mix(14.62, 13.1, (d - 1.05) / 4.35) - 0.24 * sin((d - 1.05) / 4.35 * PI) : 12.95; }; crest(G, [21.4, 24.1, ...Array.from({ length: n / 2 - 1 }, (_, i) => 24.1 + 4.35 * (i + 1) / (n / 2)), 28.45, 30.55, ...Array.from({ length: n / 2 - 1 }, (_, i) => 30.55 + 4.35 * (i + 1) / (n / 2)), 34.9, 38.5], top, 11.2, -90.95, 0.9, 5);
    f(G, 29.5, -90.95); paint(G, 0x24446f, 10); const m = near ? 20 : 8; for (let i = 0; i < m; i++) { const a = i * 2 * PI / m, b = (i + 1) * 2 * PI / m; G.tri(0, 13.9, 0.03, 0.62 * cos(a), 13.9 + 0.62 * sin(a), 0.03, 0.62 * cos(b), 13.9 + 0.62 * sin(b), 0.03); } if (near) { paint(G, WHITE, 6); for (let i = 0; i < m; i++) { const a = i * 2 * PI / m, b = (i + 1) * 2 * PI / m, p = r => [r * cos(a), 13.9 + r * sin(a), 0.045], q = r => [r * cos(b), 13.9 + r * sin(b), 0.045]; G.quad(...p(0.6), ...p(0.72), ...q(0.72), ...q(0.6)); } for (let k = 0; k < 8; k++) { const a = k * PI / 4, c = cos(a), s = sin(a); G.tri(-0.09 * s, 13.9 + 0.09 * c, 0.05, 0.09 * s, 13.9 - 0.09 * c, 0.05, 0.5 * c, 13.9 + 0.5 * s, 0.05); } }
    f(G); lap(G, 5); G.lathe(21.7, -91.4, [[0.2, 7.9], [1.5, 8.9], [1.5, 12.5]], near ? 18 : 8, { smooth: true }); paint(G, WHITE); G.lathe(21.7, -91.4, [[1.5, 12.42], [1.84, 12.42], [1.84, 12.6]], near ? 18 : 8); G.use(ROOF[0], { sty: STY.shingle, rough: 0.9 }); G.lathe(21.7, -91.4, [[1.84, 12.6], [0.9, 13.4], [0, 14.4]], near ? 18 : 8);
    for (let k = 0; k < 5; k++) { const a = PI * (0.42 + k * 0.29); f(G, 21.7 + 1.5 * cos(a), -91.4 + 1.5 * sin(a), PI / 2 - a); paint(G, WHITE); G.quad(-0.36, 9.5, 0.05, 0.36, 9.5, 0.05, 0.36, 11.5, 0.05, -0.36, 11.5, 0.05); paint(G, 0x20282d, 14, 0.12); G.quad(-0.27, 9.6, 0.06, 0.27, 9.6, 0.06, 0.27, 11.4, 0.06, -0.27, 11.4, 0.06); if (near) { paint(G, WHITE); G.quad(-0.27, 10.47, 0.065, 0.27, 10.47, 0.065, 0.27, 10.53, 0.065, -0.27, 10.53, 0.065); } }
  },
  // the white box with the board of the fish house over its porch; a row of skylights
  bay(ctx, G, W, near) {
    const x0 = -7.2, x1 = 2.6, z = -107; f(G); paint(G, 0xb3b5af); G.box(x0, 11.5, -110.4, x1, 14.2, z, 'bk'); paint(G, 0x1f3a63, 8); G.box(x0, 11.16, z - 0.1, x1 + 0.3, 11.62, z + 0.08, 'k');
    paint(G, WHITE); G.box(x0 - 0.06, 14.1, -110.4, x1 + 0.06, 14.26, z + 0.06, 'k'); paint(G, 0x9fa29c); for (const [a, b] of [[-6.9, -4.9], [-0.1, 2.3]]) G.quad(a, 11.95, z + 0.01, b, 11.95, z + 0.01, b, 13.8, z + 0.01, a, 13.8, z + 0.01); paint(G, 0x24446f, 16); G.quad(-4.6, 11.85, z + 0.03, -0.4, 11.85, z + 0.03, -0.4, 13.95, z + 0.03, -4.6, 13.95, z + 0.03);
    if (near) { f(G, 0, z); paint(G, 0xc9ccc6, 30); letters(G, 'SEAFOOD', -2.5, 12.95, 0.045, 0.62, { t: 0.15, d: 0 }); letters(G, 'GRILL AND BAR', -2.5, 12.35, 0.045, 0.3, { t: 0.15, d: 0 }); letters(G, 'CRAB  -  CHOWDER  -  OYSTERS  -  SALMON', -2.3, 11.28, 0.095, 0.2, { t: 0.16, d: 0 }); flat(G, [[-0.5, 0], [-0.28, 0.12], [0.1, 0.13], [0.34, 0.02], [0.52, 0.14], [0.5, -0.14], [0.34, -0.03], [0.1, -0.12], [-0.28, -0.11]], 0.045, 0.8, -2.5, 12.1); f(G); }
    G.use(ROOF[1], { sty: STY.shingle, rough: 0.9 }); G.quad8(-6.6, 11.42, -104.5, 3.3, 11.42, -104.5, 3.3, 11.6, z, -6.6, 11.6, z, 0, 0, 9.9, 0, 9.9, 2.5, 0, 2.5); paint(G, WHITE); G.box(-6.6, 11.18, -104.56, 3.3, 11.42, -104.44, ''); paint(G, 0x8c8a82); G.quad(3.3, 11.3, -104.5, -6.6, 11.3, -104.5, -6.6, 11.3, z, 3.3, 11.3, z); paint(G, WHITE); for (let k = 0; k < 6; k++) { const u = -6.45 + 9.6 * k / 5; G.box(u - 0.07, 8.45, -104.57, u + 0.07, 11.2, -104.43, 'bt'); }
    for (let i = 0; i < 8; i++) { const u = -18.5 + 1.02 * i, h = v => 12.2 + 0.37 * (v + 129.6), [a, b] = [-127.8, -125.4], q = (m, d) => G.quad(u + m, h(b - m) + d, b - m, u + 0.78 - m, h(b - m) + d, b - m, u + 0.78 - m, h(a + m) + d, a + m, u + m, h(a + m) + d, a + m); paint(G, WHITE); q(0, 0.16); if (near) { G.quad(u, h(b), b, u + 0.78, h(b), b, u + 0.78, h(b) + 0.16, b, u, h(b) + 0.16, b); G.quad(u, h(a), a, u, h(b), b, u, h(b) + 0.16, b, u, h(a) + 0.16, a); G.quad(u + 0.78, h(b), b, u + 0.78, h(a), a, u + 0.78, h(a) + 0.16, a, u + 0.78, h(b) + 0.16, b); } paint(G, 0x232c32, 0, 0.1); q(0.09, 0.175); }
  },
  // the stepped false gable at the head of the street's east side
  east(ctx, G) { const top = u => u < 5 ? 13.2 : u < 6.1 ? 14.25 : u < 8.5 ? 15.1 : u < 9.7 ? 13.8 : 12.3; crest(G, [4.3, 5, 6.1, 8.5, 9.7, 15], top, 11.3, 67.45, 0.55, 6); },
  // the fish kitchen's wall, painted white above and navy below, with a fish of my own drawing
  west(ctx, G, W, near) {
    f(G, -10.8, 86.7); const w = 5.25, n = near ? 26 : 8, wave = x => 11.55 + 0.14 * abs(sin(x * 2.4)); paint(G, 0xaeb0a8, 6); G.quad(0.05, 8.6, 0.02, w, 8.6, 0.02, w, 13.85, 0.02, 0.05, 13.85, 0.02); paint(G, 0x232f3a, 6); for (let i = 0; i < n; i++) { const a = 0.05 + (w - 0.05) * i / n, b = 0.05 + (w - 0.05) * (i + 1) / n; G.quad8(a, 8.7, 0.03, b, 8.7, 0.03, b, wave(b), 0.03, a, wave(a), 0.03, 0, 0, 1, 0, 1, 1, 0, 1); }
    paint(G, 0x2f6c94, 24); if (near) letters(G, 'THE HOOK', w / 2, 12.15, 0.035, 0.72, { t: 0.2, d: 0.05 }); else G.quad(0.8, 12.2, 0.035, w - 0.8, 12.2, 0.035, w - 0.8, 12.75, 0.035, 0.8, 12.75, 0.035); paint(G, 0x86b3c4, 20); flat(G, [[-1.35, 0], [-0.85, 0.3], [-0.1, 0.42], [0.65, 0.28], [1.1, 0.08], [1.45, 0.38], [1.36, 0], [1.45, -0.38], [1.1, -0.1], [0.6, -0.27], [-0.1, -0.36], [-0.85, -0.24]], 0.045, 1, w / 2, 10.75);
    if (near) { paint(G, 0x232f3a, 10); letters(G, 'FISH', w / 2 - 0.05, 10.55, 0.055, 0.42, { t: 0.18, d: 0 }); paint(G, 0xb9bcb4, 16); letters(G, 'AND CHIPS', w / 2, 9.7, 0.045, 0.42, { t: 0.18, d: 0 }); letters(G, 'CRAB - SHRIMP - CHOWDER', w / 2, 9.2, 0.045, 0.24, { t: 0.18, d: 0 }); [0x9c2b26, 0x24569a, 0xc99a32, 0xd0d0c8, 0x2b5c47, 0x9c2b26, 0x24569a, 0xc99a32, 0x9c2b26].forEach((c, i) => { paint(G, c, 14); const x = 0.5 + i * 0.5; G.quad(x, 13.05, 0.035, x + 0.34, 13.05, 0.035, x + 0.34, 13.27, 0.035, x, 13.27, 0.035); }); }
  },
};

const part = key => (ctx, near) => {
  const G = ctx.geo(3, near ? 60000 : 9000), W = ctx.thin();
  HOUSES[key].forEach((h, i) => house(G, h, near, ctx, i)); WALKS[key].forEach((w, i) => walkway(G, W, w, near, i)); STAIRS[key].forEach(s => stair(G, W, s, near)); MORE[key](ctx, G, W, near);
  ctx.put('Pier 39, ' + key, G); ctx.wires('Pier 39, rails, ' + key, W, { round: false });
};
export const west = part('west'), east = part('east'), bend = part('bend'), bay = part('bay');
