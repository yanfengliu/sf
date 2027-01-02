// The fountain of the Palace of Fine Arts in the city: the jet (index.js), the lagoon's water round it (lagoon.js) and what floats there (drift.js). Fetched by src/world/jets.js when somebody comes near.
import Fountain from './index.js';
import { Lagoon } from './lagoon.js';
import { drift } from './drift.js';
import { W, KERB, ROCKS } from '../palace-plan.js';

// Leaves. On open water they lie in lines along the wind; in the palace's axes: x, z, how many, how long, how far they stray
const LINES = [[-101.2, 72.6, 44, 6.5, 0.22], [-92.6, 75.6, 40, 6.0, 0.24], [-107.6, 66.5, 26, 6.0, 0.25], [-84.5, 66.5, 34, 10.0, 0.3], [-72.0, 58.0, 26, 12.0, 0.35], [-58.0, 76.0, 26, 14.0, 0.4], [-90.0, 84.0, 30, 8.0, 0.3], [-40.0, 66.0, 20, 16.0, 0.5], [-96.0, 70.0, 22, 16.0, 7.0], [-64.0, 66.0, 24, 30.0, 14.0]];
// Most of them are pushed together along the shore: a heap every so many metres, close to the edge, with as many leaves as said. along KERB and ROCKS the water lies at (-uz, ux)
function heaps(L, apart, many) { const O = []; let next = apart * 0.4, k = 0; for (let i = 0; i + 1 < L.length; i++) { const a = W(...L[i]), b = W(...L[i + 1]), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6, u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; for (; next < l; next += apart * (0.6 + 0.8 * Math.abs(Math.sin(k * 7.1)))) { k++; const o = 0.55 + 0.25 * Math.sin(k * 3.7); O.push([a[0] + u[0] * next - u[1] * o, a[1] + u[1] * next + u[0] * o, Math.round(many * (0.5 + Math.abs(Math.sin(k * 5.3)))), 1.6 + 1.2 * Math.sin(k * 2.9), 0.16, Math.atan2(u[1], u[0])]); } next -= l; } return O; }
export async function open(engine, f) {
  const jet = new Fountain(engine, f), [x, z] = f.at, { water } = f; await jet.open();
  const air = jet.u.uJetAir.value, wind = Math.atan2(air.y, air.x), lines = [...LINES.map(([a, b, n, long, stray]) => [...W(a, b), n, long, stray, wind]), ...heaps(KERB, 9, 34), ...heaps(ROCKS, 13, 13)], leaves = await drift(engine, lines, water, (X, Z) => Math.hypot(X - x, Z - z) > 3.6); jet.parts.push(leaves);
  const lagoon = new Lagoon(engine, jet); let on = false, asked = null;
  return { jet, lagoon, show(v) { if (v && !asked && lagoon.ponds()) (engine.baking ??= []).push(asked = lagoon.open().then(() => jet.show(on)).catch(e => console.error('[sf] lagoon', e))); if (v !== on) jet.show(on = v); } };
}
