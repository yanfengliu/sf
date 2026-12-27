// Louise M. Davies Symphony Hall, opened in 1980 (Skidmore, Owings & Merrill with Pietro Belluschi). A round front of precast concrete towards City Hall, two storeys of foyer behind glass.
// Read out of the laser points of 2023 and eleven photographs, ../notes.md.
import { STY } from '../../../src/world/assets/landmarks/styles.js';
import { flag, pole } from '../../../src/world/assets/landmarks/kit.js';
import { hedge, layers, pieces } from '../hedge.js';
import { BAY, EAR0, EDGE, FINS, POTS, at, both, stand, steps, whole, world } from './plan.js';
import { front } from './front.js';
import { sides } from './sides.js';

export default function davies(ctx, near) {
  const G = ctx.geo(), use = (c, s, o = {}) => G.use(c, { sty: STY[s], rough: 0.85, ...o }); front(G, near, use); sides(G, near, use);
  whole(G); pole(G, -116.4, 143.4, 49.2, 59.7, 0.09); flag(G, -116.4, 59.4, 143.4, 2.9, 1.7, 'us', { seed: 2 }); flag(G, -116.4, 57.2, 143.4, 2.5, 1.55, 'ca', { seed: 5 }); ctx.put('davies', G);
  // ---- thin things: joints of the glass, handrails, the railings of the two disc balconies
  const L = ctx.thin(), p = (t, r, y) => { const [u, v] = at(t, r), [x, z] = world(u, v); return [x, y, z]; }, T = steps(-EDGE, EDGE, near ? 1 : 2), run = (J, r, y, q) => { for (let i = 0; i + 1 < J.length; i++) L.seg(...p(J[i], r, y), ...p(J[i + 1], r, y), q); };
  L.use(0x6d6c67, 0.5); run(T, -1.15, 24.1, 0.03); run(T, -0.7, 32.35, 0.03); run(T, -0.5, 31.3, 0.03); if (near) { L.use(0x4c4b47, 0.5); for (const t of both(FINS)) { L.seg(...p(t, -0.5, 31.3), ...p(t, -0.5, 36.6), 0.016); L.seg(...p(t, -0.95, 23), ...p(t, -0.95, 28.6), 0.025); } for (let k = -22; k <= 22; k++) if (Math.abs(k * BAY) < EDGE) L.seg(...p(k * BAY, -0.95, 23), ...p(k * BAY, -0.95, 28.6), 0.018); }
  L.use(0xb9b8b3); for (const s of [-1, 1]) { stand(G, s * EAR0, 0.55); const n = near ? 14 : 7, q = (i, y) => { const a = -Math.PI / 2 - 0.1 + (Math.PI + 0.2) * i / n; return G.place(3.5 * Math.sin(a), y, 3.5 * Math.cos(a)); }; for (let i = 0; i <= n; i++) { if (near) L.seg(...q(i, 38.3), ...q(i, 39.4), 0.022); if (i < n) for (const y of near ? [38.55, 38.98, 39.4] : [39.4]) L.seg(...q(i, y), ...q(i + 1, y), y > 39 ? 0.03 : 0.014); } }
  ctx.wires('davies, bars and rails', L, { round: true });
  // ---- hedges in the pots and in the bed above them
  const H = layers(ctx, near), look = { side: [0x33481f, 0x55702f], size: 0.09, many: 120, wave: 0.07, step: near ? 0.45 : 3 }; hedge(H, steps(-38.6, 38.6, near ? 1 : 3).map(t => { const [u, v] = at(t, 1.65), [x, z] = world(u, v); return [x, z, 22, 1]; }), { ...look, wide: 1.15, high: 0.42, seed: 3 }); let seed = 11;
  for (const t of both(POTS)) { const [u, v, nx, nz] = at(t, 3.1), Q = Array.from({ length: near ? 9 : 5 }, (_, i, m = near ? 8 : 4) => { const a = -1.45 + 2.9 * i / m, s = 1.45 * Math.sin(a), c = 1.45 * Math.cos(a), [x, z] = world(u + nz * s + nx * c, v - nx * s + nz * c); return [x, z, 21.15, 1]; }); hedge(H, Q, { ...look, wide: 1.25, high: 0.45, seed: seed++ }); }
  for (const [name, g, o] of pieces(H, look.size, 'davies hedges')) ctx.put(name, g, o);
  // ---- after dark: light from the ledge up under the round moulding, light that falls out of the foyer onto the pavement, the way in over the terraces
  const P = (t, r, y) => p(t, r, y); for (const t of both([4, 12, 20.1, 28.4, 37])) ctx.flood(P(t, 0.95, 31), P(t, 0.25, 37.2), { cd: 330, tone: 3, wide: 1.05, reach: 12 }); for (const t of both([8, 24.2, 40])) ctx.glow(P(t, 0.2, 26.2), { cd: 420, tone: 3, reach: 14 }); for (const s of [-1, 1]) { ctx.flood(P(s * EAR0, 1, 31.2), P(s * EAR0, 0.5, 37), { cd: 420, tone: 3, wide: 1.1, reach: 12 }); ctx.glow(P(s * 50, 4.5, 25.5), { cd: 200, tone: 3, reach: 9 }); }
}
