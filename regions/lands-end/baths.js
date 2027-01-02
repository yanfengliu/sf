import { dice } from '../../src/world/assets/landmarks/rocks.js'; import { noise, STY } from '../../src/world/assets/landmarks/kit.js'; import { BOULDERS } from './plan.js'; import { ruins } from './ruins.js';

// The loose rocks between the ruins of the Sutro Baths, each at its place and size in the raw points of the laser survey. Blocks of sandstone as they fall out of the cliff: three pairs of faces along joints and beds, never quite square, corners broken off, half sunk in; rounded only where the surf rolls them. The two old tunnels are holes in the rock itself (src/world/ground/cliff/lands.look.js).
const DRY = [0x75644d, 0x84735a, 0x8f7e63, 0x6a5d4b, 0x7c6547], WET = [0x403b31, 0x37342b, 0x4b4437, 0x3c3d2e], { max, min, sin, cos, sqrt, floor } = Math;
const norm = v => { const l = Math.hypot(...v) || 1; return v.map(c => c / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// A ball of triangles of equal size, `level` times divided
const BALLS = []; function sphere(level) {
  if (BALLS[level]) return BALLS[level]; const g = (1 + sqrt(5)) / 2, V = [[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]].map(norm); let F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  for (let i = 0; i < level; i++) { const M = new Map(), mid = (a, b) => { const k = min(a, b) * 8192 + max(a, b); if (!M.has(k)) M.set(k, V.push(norm(V[a].map((v, j) => v + V[b][j]))) - 1); return M.get(k); }; F = F.flatMap(([a, b, c]) => { const d = mid(a, b), e = mid(b, c), f = mid(c, a); return [[a, d, f], [b, e, d], [c, f, e], [d, e, f]]; }); }
  return BALLS[level] = { V, F };
}
// One stone in the box round (x, y, z) with half sizes a, b, c. sharp: about 6 for what the sea has rolled, 24 for a fresh block
function block(G, x, y, z, a, b, c, { seed, level, col, sharp }) {
  const r = dice(seed * 13 + 5), lean = 0.55 * (r() - 0.5), roll = 0.55 * (r() - 0.5), turn = r() * 6.28, up = norm([sin(lean), 1, sin(roll)]), side = norm(cross(up, [cos(turn), 0, sin(turn)])), third = cross(up, side), K = [];
  for (const [n, near_, far_] of [[up, 0.80, 0.98], [side, 0.66, 0.98], [third, 0.66, 0.98]]) for (const s of [1, -1]) K.push([...norm(n.map(v => v * s + 0.22 * (r() - 0.5))), near_ + (far_ - near_) * r()]);
  for (let i = 0, n = 2 + floor(r() * 4); i < n; i++) { const u = r() * 1.5 - 0.5, f = r() * 6.28, s = sqrt(max(0, 1 - u * u)); K.push([s * cos(f), u, s * sin(f), 0.78 + 0.20 * r()]); }
  const { V, F } = sphere(level), rough = sharp > 12 ? 0.07 : 0.10, W = V.map(p => { let s = 0; for (const k of K) { const d = (p[0] * k[0] + p[1] * k[1] + p[2] * k[2]) / k[3]; if (d > 0) s += d ** sharp; } const bed = p[0] * up[0] + p[1] * up[1] + p[2] * up[2]; let q = s ** (-1 / sharp); q *= 1 + rough * (noise(p[0] * 2.1 + seed, p[1] * 2.1 + 5, p[2] * 2.1 - seed) - 0.5) + 0.05 * (noise(p[0] * 5.3 - seed, p[1] * 5.3, p[2] * 5.3 + 9) - 0.5) - (level > 2 ? 0.035 * (noise(bed * q * 5.5 + seed * 3.1, 2.5, seed) > 0.52) : 0); return [x + p[0] * q * a, y + p[1] * q * b, z + p[2] * q * c]; });
  G.use(col, { sty: STY.boulder, rough: 0.95, seed: seed & 255 }); for (const [i, j, k] of F) if (max(V[i][1], V[j][1], V[k][1]) > -0.45) G.tri(...W[i], ...W[j], ...W[k]);
}

export default (ctx, near) => {
  const G = ctx.geo(), size = b => max(b[4], b[5]) * (b[2] - b[3]), big = new Set(BOULDERS.map((b, i) => [i, size(b)]).sort((p, q) => q[1] - p[1]).slice(0, 48).map(q => q[0]));
  BOULDERS.forEach(([x, z, top, g, w, d], i) => { if (x < -8316 && z > 2462) return; /* those on the beach belong to the ground (LONE in lands.look.js) */ const surf = x < -8315 && g < 2.4, h = min(top - g, 0.75 * max(w, d)), b = h * 0.62 + 0.25, level = near ? (big.has(i) ? 3 : 2) : big.has(i) ? 1 : 0, k = [1.13, 1.05, 1, 1][level]; block(G, x, g + h - b, z, w * 0.60 * k, b * k, d * 0.60 * k, { seed: i + 3, level, sharp: surf ? 7 : 24, col: (top < 3.4 ? WET : DRY)[(i * 7) % (top < 3.4 ? 4 : 5)] }); });
  ctx.put('rocks', G); const R = ctx.geo(); ruins(R, near); ctx.put('ruins', R);
};
