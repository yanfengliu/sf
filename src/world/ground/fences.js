// Fences and walls between the yards, off the main thread: the runs of yard.bin are cut into panels, and each finds the ground it stands on. fences.card.js draws them.
// A panel is four whole numbers: x | z, direction | length | height, foot at both ends, and kind | tone | whether it is the last of its run | chance.
import { FENCE, FINE, TURN } from './yards.js';
const LONG = { [FENCE.BOARDS]: 2.44, [FENCE.LATTICE]: 2.44, [FENCE.GATE]: 1.25, [FENCE.WALL]: 2.6, [FENCE.CURB]: 3.2, [FENCE.MESH]: 3.05, [FENCE.BARS]: 2.2 }, CELL = 80;
export const DEEP = 20; // metres added to heights so that none is below zero
export const airy = k => k === FENCE.LATTICE || k === FENCE.MESH || k === FENCE.BARS; // light comes through
export function panels(Y, lay, box) {
  const out = [], [x0, z0, x1, z1] = box, nx = Math.ceil((x1 - x0) / CELL), foot = (x, z) => { let y = lay.at(x, z); if (y === null) for (const [a, b] of [[0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4]]) if ((y = lay.at(x + a, z + b)) !== null) break; return y; };
  for (let i = 0; i < Y.fk.length / 4; i++) {
    const ax = x0 + Y.fa[i * 4] / FINE, az = z0 + Y.fa[i * 4 + 1] / FINE, bx = x0 + Y.fa[i * 4 + 2] / FINE, bz = z0 + Y.fa[i * 4 + 3] / FINE, L = Math.hypot(bx - ax, bz - az), kind = Y.fk[i * 4], high = Y.fk[i * 4 + 1], tone = Y.fk[i * 4 + 2]; if (L < 0.3) continue;
    const n = Math.max(1, Math.round(L / LONG[kind])), l = L / n, dx = (bx - ax) / L, dz = (bz - az) / L, turn = Math.round((Math.atan2(dz, dx) + 2 * Math.PI) * TURN) & 65535, Q = []; for (let k = 0; k <= n; k++) Q.push(foot(ax + dx * Math.min(L - 0.05, Math.max(0.05, l * k)), az + dz * Math.min(L - 0.05, Math.max(0.05, l * k))));
    for (let k = 0; k < n; k++) { const a = Q[k], b = Q[k + 1], x = ax + dx * l * k, z = az + dz * l * k; if (a === null || b === null || Math.abs(b - a) > l * 1.1 + 0.3 || x < x0 || z < z0 || x >= x1 || z >= z1) continue; const h = high / 50, mx = x + dx * l / 2, mz = z + dz * l / 2; out.push({ cell: Math.floor((mz - z0) / CELL) * nx + Math.floor((mx - x0) / CELL), airy: airy(kind) ? 1 : 0, lo: Math.min(a, b), hi: Math.max(a, b) + h, mx, mz, w: [Math.round((x - x0) * FINE) | Math.round((z - z0) * FINE) << 16, turn | Math.min(255, Math.round(l * 50)) << 16 | high << 24, Math.round((a + DEEP) * 100) | Math.round((b + DEEP) * 100) << 16, kind | tone << 4 | (k === n - 1 ? 1 << 12 : 0) | (Math.imul(i * 97 + k, 0x9E3779B1) >>> 24) << 13] }); } }
  out.sort((a, b) => a.cell - b.cell || a.airy - b.airy); const list = new Uint32Array(out.length * 4), cells = []; let c = null;
  out.forEach((p, i) => { list.set(p.w.map(v => v >>> 0), i * 4); if (!c || c.id !== p.cell) cells.push(c = { id: p.cell, at: i, n: 0, airy: 0, x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9, z0: 1e9, z1: -1e9 }); c.n++; c.airy += p.airy; c.x0 = Math.min(c.x0, p.mx); c.x1 = Math.max(c.x1, p.mx); c.z0 = Math.min(c.z0, p.mz); c.z1 = Math.max(c.z1, p.mz); c.y0 = Math.min(c.y0, p.lo); c.y1 = Math.max(c.y1, p.hi); });
  return { list, cells: cells.map(q => ({ at: q.at, n: q.n, airy: q.airy, x: (q.x0 + q.x1) / 2, y: (q.y0 + q.y1) / 2, z: (q.z0 + q.z1) / 2, r: Math.hypot(q.x1 - q.x0, q.y1 - q.y0, q.z1 - q.z0) / 2 + 2 })) };
}
