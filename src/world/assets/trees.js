import * as THREE from 'three';
import { TreeLib } from './trees/draw.js';
import { brokenPavement, plantingSquares } from './trees/pits.js';
import { GROUND } from '../heights.js';
import { boxOf } from '../sheets.js';
import { gMaterial } from '../../engine/materials.js';
import { work } from '../load.js';

// Every species, grown and photographed once a page.
//   treeModels(engine, ids?)              the models: `.species[id][k]`, `.pick(id, H, R, seed)`, and `.forest(list)` to stand any number of them
//   buildTrees(engine, data, options)     every tree of the city from trees.bin (what unpack() returns). options: groundAt(x, z) seats trees in the detailed area exactly
//                                         and is needed for the planting squares in the sidewalk; squares: false leaves those out
let lib = null;
export const treeModels = (engine, ids) => lib ??= new TreeLib(engine).load(ids);
export async function buildTrees(engine, data, { groundAt = null, coarse = null, paved, squares = true, ids } = {}) {
  const item = Array.isArray(data) ? data.find(d => d.name === 'trees') : data, T = await treeModels(engine, ids), t0 = performance.now(), how = { groundAt, coarse, paved }, laid = await work('forest', await T.order(item, how, true)).catch(e => { console.warn('[sf] trees: no helper, the page lays them out itself', e); return null; }), forest = T.forest(item, { ...how, laid }), pits = squares && groundAt ? plantingSquares(engine, item, groundAt) : null;
  return { lib: T, forest, item, squares: pits, count: forest.n, ms: { ...T.times, forest: +(performance.now() - t0).toFixed(0) } };
}

// What comes once the first picture stands (PARTS in later.js): every leaf by itself in the crowns next to the lens, and fallen leaves round the foot of the trees.
export async function closeUp(sf, soft) {
  const T = await treeModels(sf.engine), forest = sf.dress?.trees?.forest; await T.closeUp(soft); if (!forest) return;
  const { LIES, ROAD, WALL } = await import('./trees/fall.js'), drives = new Set([GROUND.ASPHALT, GROUND.PAINT, GROUND.PATCH, GROUND.COVER, GROUND.BRICK]);
  const kind = (x, z) => { for (const g of [sf.grid, sf.outer, sf.sheets]) { const k = g?.kind(x, z) ?? 255; if (k !== 255) return k; } return 255; }, what = (x, z) => { if (sf.solids?.inside?.(x, z)) return WALL; const k = kind(x, z); return k === GROUND.WALL ? WALL : drives.has(k) ? ROAD : LIES; };
  const grows = (x, z) => { const s = sf.sheets?.of(x, z), b = s?.turf && (s.box ?? boxOf(s.name)); if (!b) return false; const k = (Math.floor(z) - b[1]) * (b[2] - b[0]) + Math.floor(x) - b[0]; return (s.turf[k >> 3] >> (k & 7) & 1) === 1; }; // the squares that grow, as turf.js reads them
  await T.shed(forest, { height: (x, z) => sf.groundAt(x, z), what, soft: grows, known: (x, z) => kind(x, z) !== 255 && (!sf.sheets || !!sf.sheets.of(x, z)) }, soft);
  if (sf.dress.trees.squares) await brokenPavement(sf.engine, sf.dress.trees.item, (x, z) => what(x, z) === LIES ? sf.groundAt(x, z) : null, soft);
}

// The bushes of the wild hills (tools/bake/trees/bushes.mjs): a wood of its own, which comes once the first picture stands. Drawn up to `reach` metres away, where a bush is a pixel or two wide.
export async function buildBushes(engine, data, { coarse, reach = 1200 }) { const item = Array.isArray(data) ? data.find(d => d.name === 'trees') : data, T = await treeModels(engine), laid = await work('forest', await T.order(item, { coarse })).catch(() => null); return T.forest(item, { coarse, laid, reach }); }

// ---- Stage: every species against the sky and against a plain wall, a street of planes, and a mixed wood 100 to 600 m away ------------------------------------
export async function stage(sf, engine) {
  const Q = new URLSearchParams(location.search), T = window.__trees = await treeModels(engine, Q.get('only')?.split(',')); console.log('[sf] trees', JSON.stringify(T.times));
  const ids = Object.keys(T.species), list = [], views = {}, at = window.__at = {}, boxes = []; const v = (n, x, z, h, look, fov = 50) => { views[n] = { at: [x, z], h, look, fov }; };
  ids.forEach((id, i) => { const ms = T.species[id], z = -i * 44 - 20, gap = Math.max(13, 2.7 * Math.max(...ms.map(m => m.R))), main = ms[Math.min(1, ms.length - 1)];
    ms.forEach((m, k) => { const x = k * gap, H = m.H, R = m.R; list.push({ id, k, x, z, y: 0, H, R, seed: 0.1 + k * 0.13 }); at[id + k] = [x, z, H, R]; v(id + k, x - 1, z + R + 4 + H * 0.55, 1.7, [x, H * 0.5, z]); v(id + k + 'c', x - 0.6, z + R + 1.5, 1.7, [x, H * 0.55, z], 60); v(id + k + 't', x + 1, z + 1.6 + m.g.trunk * 1.6, 1.6, [x, 1.2, z]); });
    v(id, gap * (ms.length - 1) / 2, z + 20 + main.H, 1.7, [gap * (ms.length - 1) / 2, main.H * 0.5, z]); for (const d of [40, 150]) v(`${id}-${d}`, gap - 2, z + d, 1.7, [gap - 2, main.H * 0.45, z], d > 100 ? 14 : 30);
    const wx = -24 - main.R, W = main.R * 2 + 7, H = main.H + 1.5; boxes.push([wx, H / 2, z - main.R - 1.4, W, H, 0.4]); list.push({ id, k: main.k, x: wx, z, y: 0, H: main.H, R: main.R, seed: 0.77 }); v(id + '-wall', wx, z + main.R + 5 + main.H * 0.6, 1.7, [wx, main.H * 0.5, z]); v(id + '-sky', wx + 2.5, z + main.R + 1, 1.5, [wx, main.H * 0.78, z], 70); });
  // A street of planes, 9 m apart, houses along one side.
  if (T.species.plane) { for (let i = 0; i < 26; i++) for (const s of [0, 1]) list.push({ id: 'plane', x: 60 + i * 9 + (s ? 3 : 0) + Math.sin(i * 7.7 + s) * 0.7, z: s ? 34 : 50, y: 0.15, H: 8 + 3.6 * Math.abs(Math.sin(i * 3.1 + s * 2)), R: 2.7 + 1.0 * Math.abs(Math.sin(i * 1.7 + s)), seed: (i * 0.618 + s * 0.37) % 1 }); boxes.push([175, 0.075, 32, 260, 0.15, 4.5], [175, 0.075, 52, 260, 0.15, 4.5]); for (let i = 0; i < 28; i++) boxes.push([62 + i * 8.6, 4.6 + (i * 37 % 5) * 0.4, 25, 8.4, 9.2 + (i * 37 % 5) * 0.8, 10]);
    v('street', 58, 43, 1.7, [110, 4, 40]); v('street3', 76, 46.5, 1.7, [80, 3.2, 50], 60); v('street10', 70, 42, 1.7, [84, 4.4, 34]); v('street40', 40, 42.5, 1.7, [100, 4, 41], 36); v('street150', -90, 42, 1.7, [100, 5, 42], 12); v('streetwall', 92, 48, 1.7, [98, 4.5, 34]); }
  if (T.species.pollard) { for (let i = 0; i < 9; i++) { const a = i * 0.33; list.push({ id: 'pollard', x: -60 + i * 4.7, z: 36 + Math.sin(a * 2) * 3, y: 0, H: 3.9 + (i * 5 % 4) * 0.3, R: 2.2 + (i * 7 % 5) * 0.12, seed: (i * 0.618) % 1 }); } v('lombard', -66, 43, 1.7, [-44, 2.6, 36]); v('lombard3', -53, 39.6, 1.7, [-50, 2.4, 36.5], 60); }
  const mix = ['cypress', 'pine', 'eucalyptus', 'broadleaf', 'pittosporum', 'olive', 'ficus', 'plane', 'redwood', 'lophostemon', 'metrosideros', 'phoenix', 'narrow', 'magnolia'].filter(k => T.species[k]); let n = 0; for (let i = 0; n < 300 && mix.length && i < 9000; i++) { const u = (i * 0.754877) % 1, w = (i * 0.569840) % 1, x = -760 + u * 560, z = 30 + w * 560, d = Math.hypot(x + 150, z - 20); if (d < 100 || d > 600) continue; const ms = T.species[mix[(i * 5 + (i >> 4)) % mix.length]], m = ms[i % ms.length]; list.push({ id: m.id, k: m.k, x, z, y: 0, H: m.H, R: m.R, seed: (i * 0.618) % 1 }); n++; }
  v('wood', -150, 20, 6, [-420, 6, 290], 50); v('woodlow', -150, 20, 1.7, [-420, 8, 290], 24); v('woodhigh', -150, 20, 70, [-420, 0, 290], 40); v('all', 20, 60, 30, [18, 0, -260]);
  if (boxes.length) { const g = new THREE.InstancedBufferGeometry().copy(new THREE.BoxGeometry(1, 1, 1)); const a = new Float32Array(boxes.length * 6); boxes.forEach((b, i) => a.set(b, i * 6)); const ib = new THREE.InstancedInterleavedBuffer(a, 6); g.setAttribute('iP', new THREE.InterleavedBufferAttribute(ib, 3, 0)); g.setAttribute('iS', new THREE.InterleavedBufferAttribute(ib, 3, 3)); g.instanceCount = boxes.length; const m = gMaterial({ name: 'tree-stage', vert: 'in vec3 position, normal; in vec3 iP, iS; void main() { vec3 p = iP + position * iS; emit(p, p, normal); }', frag: 'void main() { float n = fbm(vWorld.xy * 0.8 + vWorld.z); writeG(vec3(0.50, 0.47, 0.41) * (0.88 + 0.2 * n), normalize(vN), 0.9, 0.0, 0.0, 0.0, 1.0); }' }); for (const [scene, mat] of [[engine.opaque, m.main], [engine.casters, m.shadow]]) { const o = new THREE.Mesh(g, mat); o.frustumCulled = false; scene.add(o); } }
  window.__forest = T.forest(list); sf.views = { ...(views.lombard && { lombard: views.lombard }), ...views };
}
