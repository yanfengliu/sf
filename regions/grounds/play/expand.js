// From the compact plan (plan.js) to floors, fence panels and pieces. Used by the ground, the page and the test.
export const KIND = ['castle', 'tower', 'swings2', 'swings1', 'web', 'rider', 'mound', 'bench', 'tap', 'toys'];
export const KITS = { castle: [4.2, 4.6], tower: [1.9, 3.4], swings2: [3.9, 2.9], swings1: [2.3, 2.9], web: [2.9, 2.9], rider: [0.8, 0.9], mound: [1.4, 1.4], bench: [1.05, 0.55], tap: [0.45, 0.45], toys: [0.45, 0.45] }; // half width and half depth of the ground each needs
export const PALETTES = [['#7d4a3a', '#3f6a72', '#b08a3c'], ['#3e5f7a', '#6f8a4a', '#c8a24a'], ['#57604a', '#8a4b36', '#4d7583'], ['#6a5a78', '#b4763c', '#3f6a54'], ['#4a4f57', '#3d7a78', '#a44a3a']];
import { hash } from '../hash.js';
// from plan.js's small form: [outline, floor, palette, pieces [kind, x, z, turn, start number], panels left out, panel of the gate]
export function unpack([X, Z, corners, look, flat, skip, gate], g) {
  const x0 = X / 10, z0 = Z / 10, ring = [[x0, z0]], items = [];
  for (let i = 0; i < corners.length; i += 2) ring.push([x0 + corners[i] / 10, z0 + corners[i + 1] / 10]);
  for (let i = 0; i < flat.length; i += 4) items.push([flat[i], x0 + flat[i + 1] / 10, z0 + flat[i + 2] / 10, flat[i + 3] / 64 * Math.PI, hash(g * 131, i / 4 + 5)]);
  return { ring, base: look % 3, pal: Math.floor(look / 3), items, skip, gate };
}
export const inPoly = (x, z, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > z) !== (r[j][1] > z) && x < (r[j][0] - r[i][0]) * (z - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
export const corners = (kind, x, z, yaw, grow = 0) => { const [a, b] = KITS[kind], c = Math.cos(yaw), s = Math.sin(yaw); return [[-a - grow, -b - grow], [a + grow, -b - grow], [a + grow, b + grow], [-a - grow, b + grow]].map(([u, v]) => [x + u * c + v * s, z - u * s + v * c]); };
// The fence follows the outline 12 cm inside it, in panels of about 2 m: [x, z, turn, half its length].
export function panels(ring) {
  const out = [], cx = ring.reduce((s, p) => s + p[0], 0) / ring.length, cz = ring.reduce((s, p) => s + p[1], 0) / ring.length;
  ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.round(l / 2)); if (l < 0.6) return; let nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l; if (!inPoly((a[0] + b[0]) / 2 + nx * 0.3, (a[1] + b[1]) / 2 + nz * 0.3, ring)) { nx = -nx; nz = -nz; }
    for (let k = 0; k < m; k++) { const t = (k + 0.5) / m; out.push([a[0] + (b[0] - a[0]) * t + nx * 0.12, a[1] + (b[1] - a[1]) * t + nz * 0.12, Math.atan2(-(b[1] - a[1]), b[0] - a[0]), l / m / 2]); } });
  return out;
}
// Poured rubber in the ground colour with rounds of a second and third colour under what one plays on; or sand, or bark, with rubber under the tall pieces.
export function floors({ ring, base, pal, items }) {
  const P = PALETTES[pal], cx = ring.reduce((s, p) => s + p[0], 0) / ring.length, cz = ring.reduce((s, p) => s + p[1], 0) / ring.length;
  const out = [[ring, ['rubber', 'sand', 'mulch'][base], base === 0 ? P[0] : base === 1 ? '#b7a179' : '#4a3524']];
  items.filter(m => m[0] < 7 && m[0] !== 5).forEach((m, i) => { if (base && i > 1) return; const r = Math.max(...KITS[KIND[m[0]]]) * 0.9, round = Array.from({ length: 18 }, (_, j) => { const t = j / 18 * Math.PI * 2, k = 1 + 0.09 * Math.sin(3 * t + m[4] * 9) + 0.05 * Math.sin(5 * t); let q = [m[1] + r * k * Math.cos(t), m[2] + r * k * Math.sin(t)]; for (let s = 0; s < 10 && !inPoly(q[0], q[1], ring); s++) q = [q[0] + (cx - q[0]) * 0.17, q[1] + (cz - q[1]) * 0.17]; return [+q[0].toFixed(2), +q[1].toFixed(2)]; }); out.push([round, 'rubber', P[1 + i % 2]]); });
  return out;
}
