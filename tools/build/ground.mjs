// Height grids used at runtime for walking, tracing and placement, plus a first-pass hero ground mesh and massing.
import fs from 'node:fs'; import path from 'node:path'; import { pack } from '../../src/world/pack.js'; import { grid, lidar, OUT, footprints, simplify, area2, bbox, earcut, hashStr } from './geo.mjs'; import { HERO } from './city.mjs';
const G = lidar('hero', 'ground.f32'), T = lidar('hero', 'p80.f32'), city = grid('dem_city');
const down = (s, x0, z0, W, H, res) => { const a = new Float32Array(W * H); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) a[j * W + i] = s.at(x0 + (i + 0.5) * res, z0 + (j + 0.5) * res); return a; };
const q = a => { const o = new Uint16Array(a.length); for (let i = 0; i < a.length; i++) o[i] = Math.max(0, Math.min(65535, Math.round((a[i] + 120) * 100))); return o; };
const [x0, z0, x1, z1] = HERO, W = (x1 - x0) * 2, H = (z1 - z0) * 2;
const items = [{ kind: 'heights', name: 'hero', x0, z0, res: 0.5, W, H, data: { h: q(down(G, x0, z0, W, H, 0.5)), top: q(down(T, x0, z0, W, H, 0.5)) } }, { kind: 'heights', name: 'city', x0: city.x0, z0: city.z0, res: 15, W: 1024, H: 1024, data: { h: q(down(city, city.x0, city.z0, 1024, 1024, 15)) } }];
fs.writeFileSync(path.join(OUT, 'heights.bin'), pack(items)); console.log('heights', (fs.statSync(path.join(OUT, 'heights.bin')).size / 1e6).toFixed(1) + 'MB', 'origin height', G.at(0, 0).toFixed(2), 'Leavenworth', G.at(133, -21).toFixed(2));
