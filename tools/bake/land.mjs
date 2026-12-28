// The ground of the whole city -> public/world/land.bin: surveyed heights every 7.5 m, every 0.5 m around Lombard and Hyde, and the patch by the water where the wharf models bring their own ground.
import fs from 'node:fs'; import path from 'node:path'; import { ROOT } from '../data/lib.mjs'; import { pack } from './pack.mjs'; import { lidar } from '../build/geo.mjs'; import { HERO } from './lib.mjs'; import { covers } from '../../src/world/assets/waterfront.js';
import { cityGrid } from './ground/terraces.mjs';
const m = cityGrid(), a = m.v, { W, H } = m, base = -20, K = 0.04, k = 0.02; // metres = value * k + base
const fine = lidar('hero', 'ground.f32'), hw = (HERO[2] - HERO[0]) * 2, hh = (HERO[3] - HERO[1]) * 2;
const box = [-690, -1180, 1040, -525], w = box[2] - box[0], h = box[3] - box[1], hole = new Uint8Array(w * h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) hole[j * w + i] = covers(box[0] + i + 0.5, box[1] + j + 0.5) ? 1 : 0;
const whole = (n, at, k) => Uint16Array.from({ length: n }, (_, i) => Math.round((at(i) - base) / k));
const out = pack([{ name: 'land', x0: m.x0, z0: m.z0, res: m.res, W, H, k: K, b: base, hole: { box, w, h }, data: { city: { array: whole(W * H, i => Math.max(a[i], -12), K), row: W }, hole: { array: hole, row: w } } },
  { name: 'near', x0: HERO[0], z0: HERO[1], res: 0.5, W: hw, H: hh, k, b: base, data: { near: { array: whole(hw * hh, i => fine.at(HERO[0] + (i % hw + 0.5) * 0.5, HERO[1] + (Math.floor(i / hw) + 0.5) * 0.5), k), row: hw } } }], { report: true }); fs.writeFileSync(process.env.SF_LAND || path.join(ROOT, 'public/world/land.bin'), out); console.log('land.bin', (out.length / 1e6).toFixed(2), 'MB');
