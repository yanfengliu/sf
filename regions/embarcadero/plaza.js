import { STY } from '../../src/world/assets/landmarks/kit.js';
import { frame } from '../../src/world/assets/landmarks/parts.js';
import { Hall, rnd } from './cruise.js';
import { G0 } from './cruise.plan.js';
import { PLAZA } from './plaza.plan.js';

// What stands on the plaza before the cruise terminal: flax with bronze leaves, low blue green cushions, lamps along the fence. Places in plaza.plan.js; lawn, paving and dry grass are ground.js.
const FLAX = [0x5b3a2b, 0x7a5232, 0x4d3a2a, 0x8a4c31, 0x6d6238, 0x5e4a2c, 0x9a6a44], BLUE = [0x6f8578, 0x7d9184, 0x5f7a6c, 0x8a9a86];
const inside = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [p, q] = P[j]; if (b > z !== q > z && x < (p - a) * (z - b) / (q - b) + a) c = !c; } return c; };

// One plant of blades that rise, arch over and hang. o: h height, n blades, w half width of a blade, far how far they reach out, hang how much, parts pieces of a blade.
function tuft(G, x, y, z, k, cols, { h, n, w: wide, far, hang, parts }) {
  for (let i = 0; i < n; i++) {
    const a = rnd(k + i * 1.7) * 6.283, r = Math.sqrt(rnd(k + i * 2.9)), l = h * (0.72 + 0.42 * rnd(k + i * 4.1)) * (1.12 - 0.42 * r), o = h * far * (0.12 + r), c = Math.cos(a), t = Math.sin(a), w = wide * (0.7 + 0.6 * rnd(k + i * 5.3));
    const at = q => [x + c * (h * 0.09 + o * q ** 1.5), y + l * (1 - (1 - q) ** 1.9) - hang * l * r * q ** 3, z + t * (h * 0.09 + o * q ** 1.5)]; G.use(cols[Math.floor(rnd(k + i * 7.7) * cols.length)], { sty: STY.crLeaf, rough: 0.6 }); let e = at(0), we = w * 0.8;
    for (let j = 1; j <= parts; j++) { const q = j / parts, f = at(q), wf = j === parts ? 0 : w * (1 - 0.55 * q), A = [e[0] - t * we, e[1], e[2] + c * we], B = [e[0] + t * we, e[1], e[2] - c * we], C = [f[0] + t * wf, f[1], f[2] - c * wf], D = [f[0] - t * wf, f[1], f[2] + c * wf]; if (wf) { G.quad(...A, ...B, ...C, ...D); G.quad(...B, ...A, ...D, ...C); } else { G.tri(...A, ...B, ...f); G.tri(...B, ...A, ...f); } e = f; we = wf; }
  }
}
const level = (x, z) => { const L = PLAZA.level, a = Math.min(Math.max((x - 1534) / 9, 0), L[0].length - 1.001), b = Math.min(Math.max((z + 376) / 9, 0), L.length - 1.001), i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j; return (L[j][i] * (1 - u) + L[j][i + 1] * u) * (1 - v) + (L[j + 1][i] * (1 - u) + L[j + 1][i + 1] * u) * v; };
// Places in a bed, one for each square of side s, moved about.
function* places(P, s, k) { const xs = P.map(p => p[0]), zs = P.map(p => p[1]); for (let z = Math.min(...zs), j = 0; z < Math.max(...zs); z += s, j++) for (let x = Math.min(...xs), i = 0; x < Math.max(...xs); x += s, i++) { const q = k + i * 13.7 + j * 57.1, a = x + s * (0.5 + 0.7 * (rnd(q) - 0.5)), b = z + s * (0.5 + 0.7 * (rnd(q + 5) - 0.5)); if (inside(P, a, b)) yield [a, b, q]; } }

export default (ctx, near) => {
  const h = new Hall(ctx, near); h.fence(); ctx.put('fence', h.G); if (near) ctx.put('posts', h.F, { feature: 0.08 });
  const G = ctx.geo(), W = near && ctx.thin();
  PLAZA.blue.forEach((P, b) => { for (const [x, z, k] of places(P, near ? 0.6 : 1.1, 700 + 100 * b)) tuft(G, x, level(x, z), z, k, BLUE, near ? { h: 0.3 + 0.14 * rnd(k + 3), n: 26, w: 0.007, far: 1.05, hang: 0.45, parts: 2 } : { h: 0.36, n: 4, w: 0.24, far: 1.1, hang: 0.3, parts: 1 }); });
  PLAZA.flax.forEach(([x, z, l, w, turn], b) => { const a = turn * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), n = Math.round(l / 0.95), m = Math.round(w / 0.95); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const k = 1500 + b * 211 + i * 17.3 + j * 5.9, u = (i + 0.5 + 0.5 * (rnd(k) - 0.5)) / n * l - l / 2, v = (j + 0.5 + 0.5 * (rnd(k + 2) - 0.5)) / m * w - w / 2, X = x + c * u - s * v, Z = z + s * u + c * v; if (!near && (i + j) % 2) continue; const y = level(X, Z); tuft(G, X, y, Z, k, FLAX, near ? { h: 1.7 + 0.5 * rnd(k + 4), n: 34, w: 0.045, far: 0.78, hang: 0.75, parts: 3 } : { h: 1.85, n: 8, w: 0.17, far: 0.8, hang: 0.6, parts: 2 });
    if (near && rnd(k + 6) > 0.66) { const H = y + 2.4 + rnd(k + 8) * 0.9, dx = 0.3 * (rnd(k + 9) - 0.5); G.use(0x3f2c22, { sty: STY.crLeaf, rough: 0.7 }); G.tube(X, y, Z, X + dx, H, Z + 0.15, 0.018, 0.012, 4); for (let q = 0; q < 7; q++) { const e = H - 0.1 - q * 0.11, f = q * 2.4; G.tube(X + dx * 0.9, e, Z + 0.14, X + dx * 0.9 + 0.12 * Math.cos(f), e + 0.09, Z + 0.14 + 0.12 * Math.sin(f), 0.014, 0.006, 3); } } } }); // stalks with seeds
  ctx.put('beds', G);
  // Lamps: a square post with two flat heads, one over the plaza, one over the quay.
  const L = ctx.geo(), F = frame(0, 0, 0); void F; PLAZA.lamps.forEach(([x, z], i) => { const a = -0.11066, c = Math.cos(a), s = Math.sin(a); L.at(x, level(x, z), z, a); L.use(0x7d8386, { sty: STY.crFlat, rough: 0.5 }); L.box(-0.09, -0.6, -0.09, 0.09, 5.0, 0.09, 'b'); L.box(-0.05, 5, -0.05, 0.05, 5.12, 0.05, 'b'); if (near) L.box(-0.2, -0.05, -0.2, 0.2, 0.06, 0.2, 'b'); for (const d of [-1, 1]) { const p = [0.16 * d, 0.95 * d].sort((u, v) => u - v); L.box(p[0], 5.0, -0.17, p[1], 5.09, 0.17, ''); L.box(Math.min(0.05 * d, 0.2 * d), 4.96, -0.04, Math.max(0.05 * d, 0.2 * d), 5.04, 0.04, ''); ctx.glow([x + c * 0.6 * d, G0 + 4.9, z - s * 0.6 * d], { cd: 520, reach: 20 }); } L.at(0, 0, 0, 0); if (W && i < 7) { W.use(0x7d8386, 1).seg(x + c * 0.09, G0 + 4.2, z - s * 0.09, x + c * 0.75, G0 + 4.2, z - s * 0.75, 0.014); W.seg(x + c * 0.09, G0 + 2.5, z - s * 0.09, x + c * 0.75, G0 + 2.5, z - s * 0.75, 0.014); } });
  ctx.put('lamps', L); if (W) ctx.wires('arms', W, { round: true });
  if (near) { const B = ctx.geo(); PLAZA.lamps.slice(0, 7).forEach(([x, z], i) => { if (i % 2) return; B.at(x, G0, z, -0.11066); B.use(0x2a4f93, { sty: STY.crLeaf, rough: 0.75 }); for (const w of [0.004, -0.004]) w > 0 ? B.quad(0.12, 2.52, w, 0.72, 2.52, w, 0.72, 4.18, w, 0.12, 4.18, w) : B.quad(0.72, 2.52, w, 0.12, 2.52, w, 0.12, 4.18, w, 0.72, 4.18, w); B.use(0xdfe3e2, { sty: STY.crLeaf, rough: 0.75 }); for (const w of [0.007, -0.007]) for (const [y0, y1, q] of [[2.95, 3.12, 0.2], [3.12, 3.26, 0.13], [3.26, 3.34, 0.07]]) w > 0 ? B.quad(0.42 - q, y0, w, 0.42 + q, y0, w, 0.42 + q * 0.8, y1, w, 0.42 - q * 0.8, y1, w) : B.quad(0.42 + q, y0, w, 0.42 - q, y0, w, 0.42 - q * 0.8, y1, w, 0.42 + q * 0.8, y1, w); }); B.at(0, 0, 0, 0); ctx.put('banners', B, { feature: 0.1 }); } // blue banners with a ship
};
