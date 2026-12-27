import { STY } from '../../src/world/assets/landmarks/styles.js'; import { PILE } from './nations.plan.js';

// The fountain of United Nations Plaza (Lawrence Halprin, 1975): rough blocks of granite piled up at the edge of a sunken floor. This is the western pile, inside the outline the survey has for it, 3.7 m high after the laser scan of 2023. The lower blocks on the floor and the water are left out: nobody has measured them.
const FLOOR = 12.5, TOP = 17, TURN = 0.55, roll = i => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); }, GREYS = [0x98938a, 0x8e8981, 0xa29c92, 0x86817a, 0x948b7f, 0x9c968d];
const inside = (x, z) => { let c = false; for (let i = 0, j = PILE.length - 1; i < PILE.length; j = i++) { const [a, b] = PILE[i], [p, q] = PILE[j]; if ((b > z) !== (q > z) && x < (p - a) * (z - b) / (q - b) + a) c = !c; } return c; };
const edge = (x, z) => Math.min(...PILE.map(([a, b], i) => { const [p, q] = PILE[(i + 1) % PILE.length], dx = p - a, dz = q - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - a - dx * t, z - b - dz * t); }));

// A split block: its faces bulge and dip by a few centimetres, its edges and corners are chipped. The points on an edge are the same for both faces, so nothing gapes.
const rough = (G, k, w, y, d, h, o) => {
  const nx = w > 0.6 ? 4 : 3, ny = h > 0.7 ? 3 : 2, nz = d > 0.6 ? 4 : 3, P = [], id = (i, j, l) => (i * 5 + j) * 5 + l;
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) for (let l = 0; l <= nz; l++) {
    const q = k * 131 + id(i, j, l) * 3, bx = i === 0 ? -1 : i === nx ? 1 : 0, by = j === 0 ? -1 : j === ny ? 1 : 0, bz = l === 0 ? -1 : l === nz ? 1 : 0, b = Math.abs(bx) + Math.abs(by) + Math.abs(bz), off = b === 1 ? (roll(q) - 0.45) * 0.045 : b === 2 ? -0.008 - 0.045 * roll(q) ** 2 : -0.02 - 0.07 * roll(q) ** 2;
    P[id(i, j, l)] = [-w + 2 * w * i / nx + bx * off + (bx ? 0 : (roll(q + 1) - 0.5) * 0.5 * w / nx) + o, y + h * j / ny + (by > 0 ? off : 0) + (by ? 0 : (roll(q + 2) - 0.5) * 0.3 * h / ny), -d + 2 * d * l / nz + bz * off + (bz ? 0 : (roll(q + 3) - 0.5) * 0.5 * d / nz) - o];
  }
  const four = (A, B, C, D, t) => { if (t) { G.tri(...A, ...B, ...C); G.tri(...A, ...C, ...D); } else { G.tri(...A, ...B, ...D); G.tri(...B, ...C, ...D); } };
  for (let j = 0; j < ny; j++) { for (let i = 0; i < nx; i++) { const t = roll(k + i * 7 + j) > 0.5; four(P[id(i, j, nz)], P[id(i + 1, j, nz)], P[id(i + 1, j + 1, nz)], P[id(i, j + 1, nz)], t); four(P[id(i + 1, j, 0)], P[id(i, j, 0)], P[id(i, j + 1, 0)], P[id(i + 1, j + 1, 0)], !t); } for (let l = 0; l < nz; l++) { const t = roll(k + l * 5 + j + 40) > 0.5; four(P[id(nx, j, l + 1)], P[id(nx, j, l)], P[id(nx, j + 1, l)], P[id(nx, j + 1, l + 1)], t); four(P[id(0, j, l)], P[id(0, j, l + 1)], P[id(0, j + 1, l + 1)], P[id(0, j + 1, l)], !t); } }
  for (let i = 0; i < nx; i++) for (let l = 0; l < nz; l++) four(P[id(i, ny, l + 1)], P[id(i + 1, ny, l + 1)], P[id(i + 1, ny, l)], P[id(i, ny, l)], roll(k + i * 3 + l * 11 + 80) > 0.5);
};

export default (ctx, near) => {
  const G = ctx.geo(), c = Math.cos(TURN), s = Math.sin(TURN), step = 1.15; let n = 0;
  for (let u = -8; u <= 8; u += step) for (let v = -7; v <= 7; v += step * 1.25) {
    const k = ++n * 7, x = 541.2 + u * c + v * s + (roll(k) - 0.5) * 0.3, z = 2353.4 - u * s + v * c + (roll(k + 1) - 0.5) * 0.3; if (!inside(x, z)) continue; const e = edge(x, z), w = step * (0.5 + 0.09 * roll(k + 2)), d = step * 1.25 * (0.5 + 0.09 * roll(k + 3)), high = Math.min(TOP, 14.2 + e * 1.15 + 1.7 * roll(k + 4) ** 1.5);
    let y = FLOOR; for (let i = 0; y < high - 0.15 && i < 6; i++) { G.at(x, 0, z, TURN + (roll(k + 5 + i) - 0.5) * 0.2); const h = Math.min(high - y, 0.55 + 0.75 * roll(k + 6 + i * 3)), a = 1 - 0.05 * i, o = (roll(k + 7 + i * 3) - 0.5) * 0.16; G.use(GREYS[Math.floor(roll(k + 8 + i * 3) * GREYS.length)], { sty: STY.boulder, rough: 0.94, seed: k + i * 37 }); if (near) rough(G, k + i * 97, w * a, y, d * a, h, o); else G.box(-w * a + o, y, -d * a - o, w * a + o, y + h, d * a - o); y += h; }
  }
  ctx.put('fountain', G);
};
