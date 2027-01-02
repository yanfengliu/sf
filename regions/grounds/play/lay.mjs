// Which playgrounds of the city's list have nothing standing on them, and what is put there by rule: pieces chosen by size and a start number, on the free ground of each outline.
//   node regions/grounds/play/lay.mjs      (reads tools/data 'grounds', public/world/{play.json,trees.bin,bushes.bin,things.bin}, data/raw/osm)  → plan.js
import fs from 'node:fs';
import { hash } from '../hash.js';
const HERE = new URL('./', import.meta.url), ROOT = new URL('../../../', HERE), at = p => new URL(p, ROOT);
const { readPbf } = await import(at('tools/data/pbf.mjs')); const { place, SHIFT } = await import(at('tools/data/kit.mjs')); const { unpack } = await import(at('tools/bake/pack.mjs')); const { load } = await import(at('tools/data/index.mjs'));
const { inPoly, segD, wide } = await import('../../presidio/cemetery/lay.mjs');
export async function world() {
  const o = readPbf(at('data/raw/osm/SanFrancisco.osm.pbf').pathname.slice(process.platform === 'win32' ? 1 : 0)), xy = id => { const n = o.nodes.get(id); return n ? place(n[0], n[1], SHIFT.osm) : null; };
  const grid = (reach = 8) => { const m = new Map(); return { add(x0, z0, x1, z1, v) { for (let i = Math.floor(x0 / reach); i <= x1 / reach; i++) for (let j = Math.floor(z0 / reach); j <= z1 / reach; j++) (m.get(i * 100000 + j) ?? m.set(i * 100000 + j, []).get(i * 100000 + j)).push(v); }, at: (x, z) => m.get(Math.floor(x / reach) * 100000 + Math.floor(z / reach)) ?? [] }; };
  const roads = grid(), houses = grid(), green = grid(), box = P => [Math.min(...P.map(p => p[0])), Math.min(...P.map(p => p[1])), Math.max(...P.map(p => p[0])), Math.max(...P.map(p => p[1]))];
  for (const w of o.ways.values()) { const t = w.tags; if (!t.highway && !t.building) continue; const p = w.refs.map(xy).filter(Boolean); if (p.length < 2) continue; if (t.highway) for (let i = 1; i < p.length; i++) { const r = wide(t) / 2, b = box([p[i - 1], p[i]]); roads.add(b[0] - r - 2, b[1] - r - 2, b[2] + r + 2, b[3] + r + 2, [p[i - 1], p[i], r]); } else { const b = box(p); houses.add(b[0] - 1, b[1] - 1, b[2] + 1, b[3] + 1, p); } }
  for (const [f, trunk] of [['trees.bin', 1], ['bushes.bin', 0], ['things.bin', 2]]) { const [t] = await unpack(fs.readFileSync(at('public/world/' + f))), a = t.data.at.array, sz = t.data.size?.array; for (let i = 0; i < t.n; i++) { const x = a[i * 2], z = a[i * 2 + 1], r = trunk === 1 ? Math.max(0.55, Math.min(1.4, sz[i * 2 + 1] * 0.16)) : trunk === 0 ? sz[i * 2 + 1] * 0.8 + 0.1 : 0.5; green.add(x - r - 2, z - r - 2, x + r + 2, z + r + 2, [x, z, r]); } }
  // how far a place keeps from everything else: false if it is nearer than m to a road or walk, a house, a trunk, a shrub or a thing
  const clear = (x, z, m = 0) => !roads.at(x, z).some(([a, b, r]) => segD(x, z, a, b) < r + m) && !houses.at(x, z).some(p => inPoly(x, z, p) || m && p.some((q, i) => i && segD(x, z, p[i - 1], q) < m)) && !green.at(x, z).some(([a, b, r]) => Math.hypot(x - a, z - b) < r + m);
  return { clear, osm: o, xy };
}

const { KIND, KITS, PALETTES, corners, inPoly: inRing, pairs, panels, floors } = await import('./expand.js');
const WISH = [[900, ['castle', 'swings2', 'web', 'tower', 'mound', 'rider', 'rider', 'rider', 'bench', 'bench', 'bench', 'bench', 'tap', 'toys']], [420, ['castle', 'swings2', 'web', 'rider', 'rider', 'mound', 'bench', 'bench', 'bench', 'tap', 'toys']], [180, ['tower', 'swings1', 'web', 'rider', 'rider', 'bench', 'bench', 'tap', 'toys']], [70, ['tower', 'swings1', 'rider', 'bench', 'toys']], [0, ['rider', 'rider', 'mound', 'bench']]];
const HAND = [[222, 2470], [222, 2430], [222, 2510], [1262, 758], [1258, 731]];
// the play areas with nothing on them: those of the city's list of park grounds, and those of the open map that have a name
export async function empty(W) {
  const have = JSON.parse(fs.readFileSync(at('public/world/play.json'), 'utf8')).grounds.map(g => [g.x, g.z]).concat(HAND);
  const famous = []; for (const r of fs.readdirSync(at('regions/'))) { const f = at(`regions/${r}/famous.js`); if (r !== 'grounds' && fs.existsSync(f)) famous.push(...(await import(f)).default.filter(w => (w.r ?? 0) < 90 && !w.flat && !w.along).map(w => w.at)); }
  const list = load('grounds', {}).filter(g => /play area/.test(g.kind) && !/dog/.test(g.kind) && g.area >= 40).map(g => ({ name: g.park, ring: g.shape.map(p => p[0]).sort((a, b) => b.length - a.length)[0] }));
  const o = W.osm; for (const w of o.ways.values()) { if (w.tags.leisure !== 'playground' || w.refs[0] !== w.refs.at(-1)) continue; const ring = w.refs.slice(0, -1).map(W.xy).filter(Boolean); if (ring.length > 2) { let a = 0; ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; a += p[0] * q[1] - q[0] * p[1]; }); if (w.tags.name && Math.abs(a / 2) >= 60) list.push({ name: w.tags.name, ring }); } }
  const out = []; for (const g of list) { const cx = g.ring.reduce((s, p) => s + p[0], 0) / g.ring.length, cz = g.ring.reduce((s, p) => s + p[1], 0) / g.ring.length;
    if (have.some(([x, z]) => inRing(x, z, g.ring) || Math.hypot(x - cx, z - cz) < 22) || famous.some(([x, z]) => inRing(x, z, g.ring) || Math.hypot(x - cx, z - cz) < 14) || out.some(q => Math.hypot(q.x - cx, q.z - cz) < 30 || inRing(cx, cz, q.ring))) continue; out.push({ ...g, x: cx, z: cz }); }
  return out.sort((a, b) => a.x - b.x || a.z - b.z);
}
if (process.argv[1]?.replace(/\\/g, '/').endsWith('play/lay.mjs')) {
  const W = await world(), list = await empty(W), grounds = [], none = [], kinds = {};
  list.forEach((g, n) => {
    // outline in tenths of a metre, points closer than 0.3 m apart left out
    const ring = g.ring.map(p => [Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10]).filter((p, i, l) => !i || Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) > 0.3), xs = ring.map(p => p[0]), zs = ring.map(p => p[1]), S = 0.5, cells = [];
    for (let x = Math.min(...xs) + S / 2; x < Math.max(...xs); x += S) for (let z = Math.min(...zs) + S / 2; z < Math.max(...zs); z += S) if (inRing(x, z, ring) && W.clear(x, z, 0.15)) cells.push([x, z]);
    if (ring.length < 3 || cells.length < 24) { none.push(g.name); return; }
    let long = 0, turn = 0; ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > long) { long = l; turn = Math.atan2(b[0] - a[0], b[1] - a[1]); } });
    const cx = cells.reduce((s, c) => s + c[0], 0) / cells.length, cz = cells.reduce((s, c) => s + c[1], 0) / cells.length, area = cells.length * S * S, held = [], mine = [];
    const edge = (x, z) => Math.min(...ring.map((a, i) => segD(x, z, a, ring[(i + 1) % ring.length])));
    const fits = (kind, x, z, yaw) => { const P = corners(kind, x, z, yaw), [a, b] = KITS[kind], nx = Math.ceil(a / 0.4), nz = Math.ceil(b / 0.4); for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { const u = i / nx, v = j / nz, px = P[0][0] + (P[1][0] - P[0][0]) * u + (P[3][0] - P[0][0]) * v, pz = P[0][1] + (P[1][1] - P[0][1]) * u + (P[3][1] - P[0][1]) * v; if (!inRing(px, pz, ring) || edge(px, pz) < 0.3 || !W.clear(px, pz, 0.1)) return false; }
      return held.every(q => { const Q = corners(q[0], q[1], q[2], q[3], 0.15), R = corners(kind, x, z, yaw, 0.15); return ![...Q, [q[1], q[2]]].some(p => inRing(p[0], p[1], R)) && ![...R, [x, z]].some(p => inRing(p[0], p[1], Q)); }); };
    const wish = [...WISH.find(w => area >= w[0])[1]];
    for (let i = 0; i < wish.length; i++) {
      const kind = wish[i]; let best = null, low = Infinity; const seat = kind === 'bench' || kind === 'tap';
      for (let t = 0; t < 260; t++) {
        const [x, z] = cells[Math.floor(hash(n * 97 + i, t) * cells.length)], yaw = turn + Math.floor(hash(n + i, t + 7000) * 4) * Math.PI / 2;
        // benches and taps stand at the edge and look in; what one plays on stands in the middle
        const face = seat ? Math.atan2(cx - x, cz - z) : yaw, d = seat ? edge(x, z) * 3 + hash(n, t) : Math.hypot(x - cx, z - cz) + 4 * hash(n * 3 + i, t + 99);
        if (d < low && fits(kind, x, z, face)) { low = d; best = [kind, x, z, face]; }
      }
      if (best) { held.push(best); mine.push([KIND.indexOf(kind), +best[1].toFixed(1), +best[2].toFixed(1), +best[3].toFixed(2), +hash(n * 131, i + 5).toFixed(2)]); }
      else if (kind === 'castle') wish.push('tower'); else if (kind === 'swings2') wish.push('swings1');
    }
    if (!mine.some(m => m[0] < 7)) { none.push(g.name); return; }
    for (const m of mine) kinds[KIND[m[0]]] = (kinds[KIND[m[0]]] ?? 0) + 1;
    // which panels of the fence stay away (walks, houses), and where the gate is: the middle of the longest side
    const P = panels(ring), skip = []; P.forEach(([x, z, yaw, half], i) => { const c = Math.cos(yaw) * half * 0.9, s = -Math.sin(yaw) * half * 0.9; if (![[x - c, z - s], [x, z], [x + c, z + s]].every(q => W.clear(q[0], q[1], 0.05))) skip.push(i); });
    let gate = -1, far = -1; P.forEach(([x, z], i) => { if (skip.includes(i)) return; const d = Math.hypot(x - cx, z - cz) + (i % 3) * 0.1; if (d > far) { far = d; gate = i; } });
    const roll = hash(n, 5);
    // written small: whole decimetres from the first corner, turns in 128ths
    const [x0, z0] = ring[0], dm = (v, o) => Math.round((v - o) * 10);
    grounds.push([Math.round(x0 * 10), Math.round(z0 * 10), ring.slice(1).flatMap(p => [dm(p[0], x0), dm(p[1], z0)]), (roll < 0.6 ? 0 : roll < 0.82 ? 1 : 2) + 3 * Math.floor(hash(n, 6) * PALETTES.length), mine.flatMap(m => [m[0], dm(m[1], x0), dm(m[2], z0), ((Math.round(m[3] / Math.PI * 64) % 128) + 128) % 128]), skip, gate]);
  });
  fs.writeFileSync(new URL('plan.js', HERE), `// Made by lay.mjs: do not edit. Each: first corner x, z in decimetres; the other corners from it; floor (0 rubber, 1 sand, 2 bark) + 3 x palette; pieces: kind, x, z from the corner, turn in 128ths; fence panels left out; panel of the gate.\nexport const grounds = ${JSON.stringify(grounds)};\n`);
  console.log('empty playgrounds', list.length, 'furnished', grounds.length, JSON.stringify(kinds), 'bytes', fs.statSync(new URL('plan.js', HERE)).size, 'left bare:', none.length);
}
