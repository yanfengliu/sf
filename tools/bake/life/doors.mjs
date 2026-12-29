// Where people come out of the houses of a sheet and go in: the doors as the page draws them.
//   const d = await doors('J3')            → [{ house: { x, z, rec: number of the record or -1 }, kind: 'home' | 'shop' | 'lobby' | 'garage', name (of the shop), x, z (middle of the leaf), out: [dx, dz] (away from the house), y (height of the sill), foot (of the house), clear (straight approach in 2 cm units) }]
//   const near = finder(d)                 near(x, z, { kind, name, rec, reach }) → the door that suits best, or null
import fs from 'node:fs'; import path from 'node:path'; import { ROOT } from '../../data/lib.mjs'; import { unpack } from '../pack.mjs'; import { boxOf } from '../../../src/world/sheets.js'; import { openings } from '../../../src/world/buildings/openings.js'; import { openShops } from '../../../src/world/buildings/shops.js';
import { RISER, TREAD } from '../../../src/world/buildings/fronts.js';
import { doorReach } from '../houses/reach.mjs';
const WORLD = path.join(ROOT, 'public/world'), read = async f => unpack(fs.readFileSync(path.join(WORLD, f)));
export const STOP = 0.35;
// An outward leaf behind an outward grille forms a narrow passage. Even
// fully open, a leaf can reach one radius beyond the plane of its hinges.
// Keep a shoulder's width and a little more for the turn onto the sidewalk.
export function clearance(d) {
  if (!d.swing || !d.out || !d.gate) return 0;
  const { a, b, leaves } = d.gate;
  const x = (d.a[0] + d.b[0]) / 2, z = (d.a[1] + d.b[1]) / 2;
  const depth = p => (p[0] - x) * d.n[0] + (p[1] - z) * d.n[1];
  const reach = Math.max(depth(a), depth(b)) + Math.hypot(a[0] - b[0], a[1] - b[1]) / leaves;
  const units = Math.round((Math.max(reach, d.w / (d.leaves ?? 1)) + 0.55 - STOP) * 50);
  // Keep the ordinary approach if the passage will not fit in the column.
  return units > 0 && units <= 255 ? units : 0;
}

// A surveyed entrance can move along a frontage while keeping its
// original footway. Four points describe the short flight, street first,
// with the slope centred between the two drawn edges of each tread.
export function frontSteps(r, o, door) {
  const a = r.o2?.approach;
  if (!a?.slide || a.landing !== 0 || !(a.flight > 0 && a.flight < 1) || a.turn || a.side
      || o.door !== 'home' || !o.swing || o.out || o.gate) return;
  const depth = doorReach(r, o), tread = a.tread ?? TREAD;
  if (!(depth > STOP && depth < 6 && tread > 0)) return;
  const count = Math.ceil(a.flight / RISER - 0.01), top = depth + tread / 2 + 0.015 / 2;
  const clear = Math.round((top + count * tread - STOP) * 50);
  if (count < 1 || clear > 255) return;
  door.clear = clear;
  door.slide = a.slide;
  door.steps = Array.from({ length: 4 }, (_, i) => {
    const f = (3 - i) / 3, d = top + f * count * tread;
    return [door.x + door.out[0] * d, door.z + door.out[1] * d, door.y - f * a.flight];
  });
}

// The stage stores world points. The page uses the same flight columns
// relative to the centre of the sheet that owns the footway.
export function frontColumns(rows, mid) {
  const fd = [], fxz = [], fy = [];
  for (const [i, line] of rows) {
    fd.push(i);
    for (const [x, z, y] of line) {
      fxz.push(Math.fround(x) - (mid?.[0] ?? 0), Math.fround(z) - (mid?.[1] ?? 0));
      fy.push(Math.round(y * 50));
    }
  }
  return { fd: { array: Uint16Array.from(fd) }, fy: { array: Int16Array.from(fy) },
    fxz: { array: Float32Array.from(fxz), size: 2, ...(mid && { step: 0.02 }) } };
}

export async function doors(sheet) {
  const out = [];
  const add = (r, rec) => {
    const c = Math.cos(r.a), s = Math.sin(r.a), [ox, oz] = r.o; let L; try { L = openings(r); } catch { return; } const house = { x: ox, z: oz, rec };
    for (const d of L) { if (d.kind !== 'door' && d.kind !== 'garage' || d.over) continue; const u = (d.a[0] + d.b[0]) / 2, v = (d.a[1] + d.b[1]) / 2; out.push({ house, kind: d.kind === 'garage' ? 'garage' : d.lobby ? 'lobby' : d.door === 'shop' ? 'shop' : 'home', name: d.name ?? '', x: ox + u * c + v * s, z: oz - u * s + v * c, out: [d.n[0] * c + d.n[1] * s, -d.n[0] * s + d.n[1] * c], y: r.y + (d.floor ?? d.y0), foot: r.y, clear: clearance(d) });
      frontSteps(r, d, out.at(-1));
    }
  };
  for (const [r, rec] of await drawn(sheet)) add(r, rec); return out;
}
// The records of the houses drawn on a sheet and 20 m round it: [[record with its shops, number of the record in J3 or -1], …]
let last = null; const drawn = sheet => last?.[0] === sheet ? last[1] : (last = [sheet, records(sheet)])[1]; async function records(sheet) {
  const B = boxOf(sheet), shops = openShops(await read('shops.bin')), out = [], M = 20, inside = (x, z) => x > B[0] - M && x < B[2] + M && z > B[1] - M && z < B[3] + M, add = (r, rec) => { if (inside(...r.o)) out.push([r, rec]); };
  if (sheet === 'J3') { const list = (await read('buildings.bin'))[0].list; let k = 0; for (const r of list) { if (r.gone) continue; const own = shops.hero.get(k++); add(own ? { ...r, shops: own } : r, r.id); } }
  else {
    const { SECTIONS, centre, recordOf, sampler, unfold } = await import('../../../src/world/town/record.js'), l = (await read('land.bin')).find(q => q.data.city), at = sampler({ x0: l.x0, z0: l.z0, res: l.res, W: l.W, H: l.H, k: l.k, b: l.b, a: l.data.city.array });
    for (let s = 0; s < SECTIONS; s++) { const T = unfold((await read(`homes/${s}.bin`))[0]); for (let i = 0; i < T.n; i++) { if (!inside(...centre(T, i))) continue; const r = recordOf(T, T.from + i, at), own = shops.city.get(T.from + i); add(own ? { ...r, shops: own } : r, -1); } }
  }
  return out;
}
// The walls of these houses as they are drawn: [{ ring: [[x, z], …], x, z }]
export const rings = async sheet => (await drawn(sheet)).filter(([r]) => r.ring?.length > 2).map(([r]) => { const c = Math.cos(r.a), s = Math.sin(r.a), [x, z] = r.o; return { x, z, ring: r.ring.map(([u, v]) => [x + u * c + v * s, z - u * s + v * c]) }; });
const plain = s => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
export function finder(list) {
  const C = 20, grid = new Map(), key = (x, z) => Math.floor(x / C) * 65536 + Math.floor(z / C); for (const d of list) { const k = key(d.x, d.z), l = grid.get(k); if (l) l.push(d); else grid.set(k, [d]); }
  return (x, z, { kind = null, name = '', rec = -1, reach = 40 } = {}) => {
    let best = null, low = reach; const R = Math.ceil(reach / C), i = Math.floor(x / C), j = Math.floor(z / C), want = plain(name); for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) for (const d of grid.get((i + a) * 65536 + j + b) ?? []) {
      if (d.kind === 'garage' ? kind !== 'garage' : kind === 'garage') continue; if (rec >= 0 && d.house.rec >= 0 && d.house.rec !== rec) continue; let v = Math.hypot(d.x - x, d.z - z); if (want && d.name && plain(d.name) === want) v -= 60; else if (kind && d.kind !== kind) v += kind === 'home' ? 25 : 12; if (v < low) { low = v; best = d; }
    } return best;
  };
}
