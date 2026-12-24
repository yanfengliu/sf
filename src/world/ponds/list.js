// The lakes, ponds, reservoirs and pools of the city: public/world/ponds.bin, written by tools/bake/ponds.mjs. The bay is water.js.
// Plain numbers in, plain numbers out: the page, its helpers and the bakes read the same shores. The ground is cut along them (ground/made.js), the water between them is built by mesh.js.
import { deckAt } from './decks.js';

export const POND = { LAKE: 0, POND: 1, BASIN: 2, RESERVOIR: 3, TANK: 4, POOL: 5, FOUNTAIN: 6 };
export const FINE = 20; // points are stored in twentieths of a metre
// How each kind meets the land. deep: how far the bed lies below the water; bed, edge: what bed and bank are made of; rim: a low, level wall around it, { thick, over: how far it rises above most of the ground beside it }; its height is found by the bake (brim).
export const SHORE = [
  { deep: 0.9, bed: { stone: 'gravel', colour: '#3b3324' }, edge: { stone: 'soil', colour: '#4a4030' } },
  { deep: 0.6, bed: { stone: 'gravel', colour: '#38301f' }, edge: { stone: 'soil', colour: '#4d4536' } },
  { deep: 0.9, bed: { stone: 'concrete', colour: '#6d6a5c' }, edge: { stone: 'concrete', colour: '#7f7b6e' }, rim: { thick: 0.32, over: 0.10, colour: '#9a968b' } },
  { deep: 1.2, bed: { stone: 'concrete', colour: '#6a6860' }, edge: { stone: 'concrete', colour: '#84817a' }, rim: { thick: 0.30, over: 0.35, colour: '#a09c92' } },
  { deep: 1.5, bed: { stone: 'concrete', colour: '#4a4a44' }, edge: { stone: 'concrete', colour: '#77756e' }, rim: { thick: 0.34, over: 0.45, colour: '#a3a098' } },
  { deep: 1.2, bed: { stone: 'tile', colour: '#9fd0d4' }, edge: { stone: 'tile', colour: '#cfe0e0' }, rim: { thick: 0.36, over: 0.05, colour: '#c9c4b8' } },
  { deep: 0.5, bed: { stone: 'concrete', colour: '#7c7a70' }, edge: { stone: 'concrete', colour: '#8d8a80' }, rim: { thick: 0.34, over: 0.34, colour: '#aaa69b' } },
];

// Which edges a level line crosses, by rows, so that asking about a place takes no longer for a lake with a thousand corners than for a pool.
export class Inside {
  constructor(rings, cell = 0) {
    let z0 = 1e9, z1 = -1e9, n = 0; for (const r of rings) for (const p of r) { if (p[1] < z0) z0 = p[1]; if (p[1] > z1) z1 = p[1]; n++; } this.z0 = z0; this.cell = cell || Math.max(1, (z1 - z0) / Math.max(1, n)); this.rows = Array.from({ length: Math.max(1, Math.ceil((z1 - z0) / this.cell)) }, () => []);
    for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[j], b = r[i]; if (a[1] === b[1]) continue; const lo = Math.max(0, Math.floor((Math.min(a[1], b[1]) - z0) / this.cell)), hi = Math.min(this.rows.length - 1, Math.floor((Math.max(a[1], b[1]) - z0) / this.cell)); for (let k = lo; k <= hi; k++) this.rows[k].push(a[0], a[1], b[0], b[1]); }
  }
  has(x, z) { const l = this.rows[Math.floor((z - this.z0) / this.cell)]; if (!l) return false; let c = false; for (let i = 0; i < l.length; i += 4) if ((l[i + 3] > z) !== (l[i + 1] > z) && x < (l[i] - l[i + 2]) * (z - l[i + 3]) / (l[i + 1] - l[i + 3]) + l[i + 2]) c = !c; return c; }
}

// items: ponds.bin unpacked -> [{ id, name, what, kind, level, body, cover, rings: [outer, ...islands], shore, box, area }], largest first. Seen from the water every shore runs to the right. shore: four bytes to a corner about what grows there (reeds.js).
export function ponds([it]) {
  const p = it.data.p.array, n = it.data.n.array, m = it.data.m.array, S = it.data.shore?.array, out = []; let at = 0, r = 0;
  it.list.forEach((o, i) => { const rings = [], shore = []; for (let k = 0; k < m[i]; k++) { const l = n[r++], a = new Array(l); if (S) shore.push(S.subarray(at * 2, at * 2 + l * 4)); for (let q = 0; q < l; q++, at += 2) a[q] = [p[at] / FINE, p[at + 1] / FINE]; rings.push(a); } const b = [1e9, 1e9, -1e9, -1e9]; for (const [x, z] of rings[0]) { if (x < b[0]) b[0] = x; if (z < b[1]) b[1] = z; if (x > b[2]) b[2] = x; if (z > b[3]) b[3] = z; } out.push({ ...o, rings, shore, box: b }); });
  return out;
}
// How the ground is laid out for them, in the words of a region's ground.js.
export function laid(list) {
  const areas = [], walls = []; for (const o of list) { const s = SHORE[o.kind]; areas.push({ name: o.name || o.what || 'water', ring: o.rings[0], holes: o.rings.slice(1), clip: true, y: o.level - s.deep, pave: s.bed, edge: s.edge }); if (o.brim) for (const r of o.rings) walls.push({ line: [...r, r[0]], thick: s.rim.thick, top: o.brim, pave: { stone: 'concrete', colour: s.rim.colour, size: 0 } }); }
  return { region: 'ponds', value: { areas, walls } };
}
// Which water lies at a place, and what keeps a walker out of it.
export class Waters {
  constructor(list) { this.list = list; this.in = list.map(o => null); const c = this.cell = 200; this.cells = new Map(); list.forEach((o, i) => { for (let k = Math.floor(o.box[1] / c); k <= Math.floor(o.box[3] / c); k++) for (let j = Math.floor(o.box[0] / c); j <= Math.floor(o.box[2] / c); j++) { const key = k * 4096 + j, l = this.cells.get(key); if (l) l.push(i); else this.cells.set(key, [i]); } }); }
  at(x, z) { const l = this.cells.get(Math.floor(z / this.cell) * 4096 + Math.floor(x / this.cell)); if (l) for (const i of l) { const o = this.list[i], b = o.box; if (x > b[0] && x < b[2] && z > b[1] && z < b[3] && (this.in[i] ??= new Inside(o.rings)).has(x, z)) return o; } return null; }
  // Height of a bridge or pier over a place, or null.
  deck(x, z) { return deckAt(x, z); }
  // p: { x, z } moved in place, r: clearance. Whoever stands in the water is led to the nearest shore.
  push(p, r, dt = 1 / 60) {
    const l = this.cells.get(Math.floor(p.z / this.cell) * 4096 + Math.floor(p.x / this.cell)); if (!l) return null; let hit = null;
    for (const i of l) { const o = this.list[i], b = o.box; if (p.x < b[0] - r || p.x > b[2] + r || p.z < b[1] - r || p.z > b[3] + r) continue; if (this.deck(p.x, p.z) != null) return null; const wet = (this.in[i] ??= new Inside(o.rings)).has(p.x, p.z); let bd = 1e9, bx = 0, bz = 0;
      for (const g of o.rings) for (let k = 0, j = g.length - 1; k < g.length; j = k++) { const a = g[j], c = g[k], dx = c[0] - a[0], dz = c[1] - a[1], q = dx * dx + dz * dz || 1e-9, t = Math.max(0, Math.min(1, ((p.x - a[0]) * dx + (p.z - a[1]) * dz) / q)), x = a[0] + dx * t, z = a[1] + dz * t, d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < bd) { bd = d; bx = x; bz = z; } }
      bd = Math.sqrt(bd); if (!wet && bd >= r) continue; const L = bd || 1e-6, s = wet ? -1 : 1, nx = (p.x - bx) / L * s, nz = (p.z - bz) / L * s, need = wet ? bd + r : r - bd, go = wet && bd > 0.8 ? Math.min(need, 14 * dt) : need; p.x += nx * go; p.z += nz * go; hit = [nx, nz]; }
    return hit;
  }
}
