// The fountain of the Palace of Fine Arts in the city: the jet (index.js), the lagoon's water round it (lagoon.js) and what floats there (drift.js). Fetched by src/world/jets.js when somebody comes near.
import Fountain from './index.js';
import { Lagoon } from './lagoon.js';
import { drift } from './drift.js';
import { W } from '../palace-plan.js';

// Leaves, in the palace's axes: x, z, how many, how far strewn. They lie where the breeze lets go of them, off the south shore and along the path, and keep away from the jet
const LEAVES = [[-105.8, 74.4, 26, 1.7], [-102.6, 75.4, 38, 2.1], [-100.6, 72.9, 16, 2.6], [-97.4, 76.5, 44, 2.0], [-94.0, 75.9, 30, 2.4], [-91.6, 74.0, 18, 2.2], [-107.5, 70.9, 26, 3.0], [-87.5, 71.0, 30, 4.5], [-100.5, 64.0, 16, 4.0], [-84.0, 75.5, 34, 5.0], [-79.0, 64.0, 24, 6.0], [-103.5, 79.3, 48, 1.5], [-111.5, 80.5, 60, 2.4], [-93.0, 84.0, 44, 4.0], [-70.0, 80.0, 40, 8.0], [-88.0, 48.0, 40, 6.0], [-66.0, 50.0, 30, 8.0], [-40.0, 70.0, 26, 12.0], [-24.0, 48.5, 40, 6.0]];
export async function open(engine, f) {
  const jet = new Fountain(engine, f), [x, z] = f.at, { water } = f; await jet.open();
  const spots = LEAVES.map(([a, b, n, wide]) => [...W(a, b), n, wide]), leaves = await drift(engine, spots, water, (X, Z) => Math.hypot(X - x, Z - z) > 3.6); jet.parts.push(leaves);
  const lagoon = new Lagoon(engine, jet); let on = false, asked = null;
  return { jet, lagoon, show(v) { if (v && !asked && lagoon.ponds()) (engine.baking ??= []).push(asked = lagoon.open().then(() => jet.show(on)).catch(e => console.error('[sf] lagoon', e))); if (v !== on) jet.show(on = v); } };
}
