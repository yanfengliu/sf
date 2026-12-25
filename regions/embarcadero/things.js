// Shelters on the high platforms of the streetcars, their backs to the wind from the bay. Form: regions/README.md
import { HIGH } from './plan.js';
export default { add: HIGH.flatMap(h => h.roofs.map(([x, z, along]) => ({ what: 'shelter', at: [x, z], turn: ((along + 180) % 360 + 360) % 360 }))) };
