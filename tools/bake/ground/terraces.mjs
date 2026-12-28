// On J12 the 7.5 m city overview has a ridge and two hollows under the
// streets of a housing development. The one-metre elevation sheets that
// support the streets show terraces there. At four more groups of houses
// a corner needs more than the 6.35 m the house file allows. Sample the
// local surface at city pixel centres, feathering the outer 42 metres.
import { palmGrade } from './palms.mjs';
import { grid } from '../../build/geo.mjs';
import { sheetAt } from '../../../src/world/sheets.js';

export const TERRACES = [
  [-125, 11360, 360, 11760], // J12
  [-4910, 9610, -4735, 9780], // E10/E11
  [-3560, 10800, -3415, 11015], // G11/G12
  [-610, 10120, -300, 10280], // I11/J11
  [-600, 10470, -410, 10690], // I11
];
export function cityGrid() {
  const city = grid('dem_city'), sheets = new Map();
  for (const box of TERRACES) apply(city, sheets, box);
  palmGrade(city);
  return city;
}

function apply(city, sheets, [west, north, east, south]) {
  const { x0, z0, res, W, H, v } = city;
  for (let j = 0; j < H; j++) {
    const z = z0 + (j + 0.5) * res;
    if (z < north || z > south) continue;
    for (let i = 0; i < W; i++) {
      const x = x0 + (i + 0.5) * res;
      if (x < west || x > east) continue;
      const name = sheetAt(x, z);
      if (!sheets.has(name)) sheets.set(name, grid('dem_' + name));
      const tile = sheets.get(name);
      const y = tile.at(x, z);
      if (!tile.has(x, z) || !Number.isFinite(y) || y < 1) throw new Error('Missing hillside elevation at ' + [x, z]);
      const end = south === city.z1 ? Infinity : south - z;
      const t = Math.min(1, Math.min(x - west, east - x, z - north, end) / 42);
      const k = j * W + i;
      v[k] += (y - v[k]) * t * t * (3 - 2 * t);
    }
  }
}
