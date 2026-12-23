// Ground height anywhere around the bay, taken from the finest survey that covers a place. Seabed is cut off just under the surface: nobody can see it.
import fs from 'node:fs'; import path from 'node:path'; import { grid } from '../build/geo.mjs'; import { WORK } from '../data/lib.mjs'; import { SEA, clamp } from './lib.mjs';
export const CITY = [-9600, -3600, 5760, 11760], BED = SEA - 2.5;
const have = n => fs.existsSync(path.join(WORK, 'raster', n + '.json')), bay = grid('dem_bay');
export const FINE = ['dem_ybi', 'dem_angel'].filter(have).map(n => ({ n, g: grid(n) }));
const inside = (g, x, z) => Math.min(x - g.x0, g.x1 - x, z - g.z0, g.z1 - z);
export function height(x, z) {
  let y = x > bay.x0 && x < bay.x1 && z > bay.z0 && z < bay.z1 ? bay.at(x, z) : BED;
  for (const { g } of FINE) { const m = inside(g, x, z); if (m > 12) { const k = clamp((m - 12) / 160, 0, 1); y = Math.max(y, -4) * (1 - k) + Math.max(g.at(x, z), -4) * k; } } // the two surveys agree to a metre or two, so a short blend hides the join
  return Math.max(y, BED);
}
export const fineAt = (x, z) => FINE.some(({ g }) => inside(g, x, z) > 0);
