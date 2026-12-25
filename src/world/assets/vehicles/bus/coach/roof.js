// Roof of the high coach: the painted cove over the windows, the white crown, a moulded cap at either end, hatches.
import { rect, lift, flatFill, dress, drawn, label, face, mixd } from '../mesh.js';
import { L } from '../look.js';
import { marker, hatch, turned } from '../roof.js';
import { SEC, TOP, FRONT, REAR, PAINT, pillar, roofY, wallC } from './plan.js';
import { wall, GAPS } from './body.js';
import { columns } from './front.js';

const z0 = -4.900, z1 = 7.300, WHITE = 8; // the crown begins at this point of the section
export const rearColumns = lod => { const o = [0, 0, 0], e = REAR.ofZ(z1, TOP), R = [[0, 0.25, 0.5, 0.7, 0.82, 0.89, 0.94, 0.99, 1.04, 1.09, 1.14, 1.19, 1.24, 1.29, 1.34], [0, 0.6, 0.90, 1.0, 1.1, 1.2, 1.3], [0, 0.9, 1.1, 1.3]][lod].filter(s => s < e - 0.02); return [...R, e].map(s => { REAR.bare(s, TOP, o); return [s, o[0], o[2]]; }); };
// A cap over an end: from every point of its upper edge one line goes over to the roof. P(s, v): place on it.
function cap(b, S, V, P, zEnd, g) {
  const e = 1e-3, sub = (p, q) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]], id = S.map(s => { const R = V.map(v => { const p = P(s, v), a = sub(P(s + e, v), P(s - e, v)), c = sub(P(s, Math.min(1, v + e)), P(s, Math.max(0, v - e))); let n = [a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]]; const l = Math.hypot(...n) * (n[1] * 0.5 + n[2] * g < 0 ? -1 : 1) || 1; n = n.map(k => k / l); return b.v(...p, ...n); }), q = P(s, 1); R.push(b.v(q[0], roofY(q[0]), zEnd, Math.sign(q[0]) * Math.min(1, Math.max(0, Math.abs(q[0]) - 0.8) * 1.6), 1, 0)); return R; });
  for (let i = 0; i < S.length - 1; i++) for (let j = 0; j < V.length; j++) { face(b, id[i][j], id[i + 1][j], id[i + 1][j + 1]); face(b, id[i][j], id[i + 1][j + 1], id[i][j + 1]); }
}
const mirrored = S => [...S.slice(1).map(s => -s).reverse(), ...S], bez = (v, a, b, c, d) => { const u = 1 - v; return u * u * u * a + 3 * u * u * v * b + 3 * u * v * v * c + v * v * v * d; };
export function roof(b, P, lod) {
  const K = PAINT[P.paint], lo = lod > 0, o = [0, 0, 0], q = [0, 0, 0], sec = lod === 2 ? [0, 3, 6, 8, 10, 12] : lo ? [0, 2, 4, 6, 8, 10, 12] : SEC.map((_, i) => i), S = sec.map(i => SEC[i]), w = sec.indexOf(WHITE), Z = lo ? [z0, z1] : [z0, -1.6, 1.35, 4.26, z1];
  for (const sg of [1, -1]) { b.use(L[K.roof]); drawn(b, S.slice(0, w + 1).map(p => [p[0], p[1]]), Z, { sg, crease: 0.7 }); b.use(L[K.crown]); drawn(b, S.slice(w).map(p => [p[0], p[1]]), lo ? Z : [z0, 1.35, z1], { sg, crease: 0.7 });
    const W = wall(sg, true), F = [pillar(2.936) + 0.004, pillar(3.09) + 0.004, pillar(TOP) + 0.004]; b.use(L[K.roof]); const R = flatFill(b, W, [[[F[0], 2.936, 0], [z0, 2.936, 0], [z0, TOP, 0], [F[2], TOP, 2], [F[1], 3.09, 2]].map(p => p[2] === 2 && !lo ? [p[0], p[1], 1] : [p[0], p[1], 0])], 0.6, lo ? 9 : 0.052); if (!lo) dress(b, R, GAPS); }
  // front cap
  const col = columns(lod).map(c => c[0]); col.push(col.at(-1) + 0.012); const zf = s => { FRONT.bare(s, TOP, o); return o; };
  b.use(L[K.roof]); cap(b, mirrored(col), [[0, 0.1, 0.2, 0.32, 0.46, 0.62, 0.80, 1], [0, 0.25, 0.55, 1], [0, 0.4, 1]][lod], (s, v) => { const p = zf(s); return [p[0], TOP + (roofY(p[0]) - TOP) * bez(v, 0, 0.72, 1, 1), p[2] + bez(v, 0, 0.022, 0.085, 0.270)]; }, z0, -1);
  // rear cap: upright nearly to the top, then over with a small radius
  const rc = rearColumns(lod).map(c => c[0]); cap(b, mirrored(rc), [[0, 0.5, 0.62, 0.75, 0.87, 1], [0, 0.5, 0.75, 1], [0, 0.5, 1]][lod], (s, v) => { REAR.bare(s, TOP, o); const r = roofY(o[0]), t = Math.max(TOP, r - 0.040); if (v <= 0.5) { REAR.bare(s, mixd(TOP, t, v * 2), q); return [o[0], q[1], q[2]]; } const a = (v - 0.5) * Math.PI; REAR.bare(s, t, q); return [o[0], mixd(t, r, Math.sin(a)), q[2] - 0.060 * (1 - Math.cos(a))]; }, z1, 1);
  if (lod === 2) return;
  // joints across, side markers, hatches, a few small things
  const line = (z, x0, x1, m, t) => { b.use(m); for (const g of [1, -1]) { let k = null; for (const p of SEC) { if (p[0] > x1 + 1e-6 || p[0] < x0 - 1e-6) { k = null; continue; } if (k) { const nx = p[1] - k[1], ny = k[0] - p[0], l = Math.hypot(nx, ny), h = lo ? 0.004 : 0.0012, id = [[k, z - t], [k, z + t], [p, z + t], [p, z - t]].map(([c, zz]) => b.v(g * (c[0] + nx / l * h), c[1] + ny / l * h, zz, g * nx / l, ny / l, 0)); face(b, id[0], id[1], id[2]); face(b, id[0], id[2], id[3]); } k = p; } } };
  for (const z of [-4.900, -3.160, -1.632, -0.133, 1.346, 2.818, 4.259, 5.724, 7.178]) line(z, z < -4.8 ? 0 : 1.02, 1.2951, L.groove, lo ? 0.004 : 0.0022);
  for (const [sg, z, y] of [[1, 2.044, 3.154], [-1, 1.840, 3.155], [-1, -5.110, 3.155], [1, -4.98, 3.155]]) { const W = wall(sg, true), C = { at: (z, y) => W.at(z, y) }; marker(b, C, z - 0.062, z + 0.062, y - 0.024, y + 0.024, L.amberL, lo); }
  for (const z of [-3.45, 4.35]) hatch(b, 0, z, 0.66, 0.66, 3.366, lo); if (lo) return; turned(b, 0.42, 3.360, -1.90, [[0.045, 0], [0.045, 0.020], [0.030, 0.050], [0, 0.058]], 10, L.white); turned(b, -0.38, 3.362, -0.35, [[0.085, 0], [0.085, 0.012], [0.055, 0.045], [0, 0.052]], 12, L.white); void rect; void lift; void label; void wallC;
}
