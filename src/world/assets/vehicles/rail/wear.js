// Age of painted, varnished and cast parts, laid into the colours of the vertices: dust from the road that thickens towards the skirt, boards that differ, tops of the trucks that nobody washes.
// Works on every vertex that still has the colour of one of the given finishes, so it runs before the light field.
import { clamp, lerp, round } from './shape.js';
const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
// rules: [[[finish, …], (x, y, z, ny) => [brightness, share of dust]], …]
export function wear(m, rules, { dust = '#8b7a62', from = 0 } = {}) {
  const D = rgb(dust), T = new Map(), C = m.col, P = m.pos, N = m.nor; for (const [L, f] of rules) for (const F of L) { const [r, g, b] = rgb(F.color ?? F); T.set(r << 16 | g << 8 | b, f); }
  for (let i = from; i < m.count; i++) { const q = i * 4; if (C[q + 3]) continue; const f = T.get(C[q] << 16 | C[q + 1] << 8 | C[q + 2]); if (!f) continue; const j = i * 3, [k, d] = f(P[j], P[j + 1], P[j + 2], N[j + 1]); for (let c = 0; c < 3; c++) C[q + c] = clamp(round(lerp(C[q + c] * k, D[c], clamp(d, 0, 1))), 0, 255); }
  return m;
}
