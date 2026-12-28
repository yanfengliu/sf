// A completed building can replace a retired outline without changing
// the numbers used by the town, doors and the simulation. Apply this
// after seating, before packing. It also accepts an unpacked survey.
import { CELL, KIND, ROOF_AXIS, USES, foretell } from '../../../src/world/town/record.js';
import { T } from '../../../src/world/buildings/types.js';
import { gatherRoofs, sortRoofs, SORTS } from '../../../src/world/town/roof.js';
import * as port from '../../../regions/islands/portico.js';

function portico() {
  const { front, floors, homes, outline, world, garage, grade } = port;
  const first = outline[garage.e];
  return {
    id: 259, from: [4084.75, -2195.75], was: 66, wing: true, middle: port.centre,
    ring: outline.map(q => world(...q)),
    paving: outline.map(([u]) => grade(u)),
    fronts: [port.main.e, port.lobby.e, garage.e, port.garden.e],
    axis: 7, kind: T.CONDO_NEW, floors, homes, year: 2025,
    bottom: front, top: port.top,
    garage: [garage.e, Math.round(10 * Math.hypot(garage.at[0] - first[0], garage.at[1] - first[1])), Math.round(garage.width * 10)],
  };
}

// During a repeat with --keep-city-garages the input still has the old
// survey centre. Only the completed record has moved. Accept that exact
// pair in the same slot. Its garage is set by islandHouses below.
export function islandReplacement(id, oldX, oldZ, x, z) {
  const record = portico();
  return id === record.id && oldX === record.from[0] && oldZ === record.from[1] &&
    x === record.middle[0] && z === record.middle[1];
}

function change(a, from, count, replacement) {
  const out = new a.constructor(a.length - count + replacement.length);
  out.set(a.subarray(0, from));
  out.set(replacement, from);
  out.set(a.subarray(from + count), from + replacement.length);
  return out;
}

// An old wing stood on the first roof of the first file. Advancing
// first as we retire that row keeps every other tower's slot unchanged.
function retireWing(towers, i) {
  const D = towers.data;
  const get = k => D[k].array ?? D[k];
  const put = (k, a) => {
    if (D[k].array) D[k].array = a;
    else D[k] = a;
  };
  if (get('of')[0] !== i || get('of')[1] === i || get('on')[0] !== 255) throw Error('Review the old tower at the island apartments');
  const n = get('corners')[0], raised = get('k').subarray(0, n).filter(k => (k & 7) === KIND.ABOVE).length;
  const old = gatherRoofs(Array.from({ length: SORTS }, (_, j) => get('r' + j)), towers.n);
  for (const [k, skip] of Object.entries({ of: 1, on: 1, o: 2, top: 1, corners: 1, p: n * 2, k: n, above: raised })) put(k, get(k).subarray(skip));
  towers.first++;
  towers.n--;
  const rest = Array.from({ length: towers.n }, (_, j) => old.bytes.subarray(old.start[j + 1], old.start[j + 2]));
  sortRoofs(rest.map(a => a.length ? a : null)).forEach((a, j) => put('r' + j, a));
}

export function islandHouses([item, towers], coarse) {
  const { data, n, x0, z0, from } = item;
  const get = k => data[k].array ?? data[k];
  const put = (k, a) => {
    if (data[k].array) data[k].array = a;
    else data[k] = a;
  };
  const rows = [portico()];
  const o = get('o'), y = get('y'), m = get('m');
  let roofs;
  const done = [];
  for (const h of rows) {
    const [x, z] = h.middle;
    const old = h.from;
    if (Math.floor((x - x0) / CELL) !== Math.floor((old[0] - x0) / CELL) ||
        Math.floor((z - z0) / CELL) !== Math.floor((old[1] - z0) / CELL)) throw Error('House would change cells');
    const find = ([u, v]) => {
      for (let i = 0; i < n; i++) if (o[2 * i] === 4 * (u - x0) && o[2 * i + 1] === 4 * (v - z0)) return i;
      return -1;
    };
    const i = find(old);
    if (i < 0 || from + i !== h.id) throw Error('Check the former survey at town record ' + h.id);
    const id = from + i, count = m[i * 4], a = h.ring.length;
    if (!item.typed || count !== h.was || find(h.middle) >= 0 || (h.wing && !towers?.data.of) || from !== 0) throw Error('Review the changed island outline for ' + id);
    if (h.wing) retireWing(towers, i);
    if (!roofs) {
      const r = gatherRoofs(Array.from({ length: SORTS }, (_, j) => get('r' + j)), n);
      roofs = Array.from({ length: n }, (_, j) => r.start[j] === r.start[j + 1] ? null : r.bytes.subarray(r.start[j], r.start[j + 1]));
    }
    // Remove the old roof in full, including the surveyed excavation.
    roofs[i] = null;
    let start = 0;
    for (let j = 0; j < i; j++) start += m[j * 4];
    const raised = end => {
      let q = 0;
      for (let j = 0; j < end; j++) if ((get('k')[j] & 7) === KIND.ABOVE) q++;
      return q;
    };
    const offset = raised(start);
    put('above', change(get('above'), offset, raised(start + count) - offset, []));
    const p = [], encoded = [], flags = [], rise = [];
    h.ring.forEach(([u, v], j) => {
      p.push(Math.round((u - x) * 25), Math.round((v - z) * 25));
      for (let k = 0; k < 2; k++) encoded.push(p[j * 2 + k] - foretell(p, j, k));
      flags.push((h.fronts.includes(j) ? KIND.FRONT : KIND.SIDE) | (j === h.axis ? ROOF_AXIS : 0));
      rise.push(Math.round((h.paving[j] - coarse(u, v)) * 20));
    });
    if (encoded.some(v => !Number.isSafeInteger(v) || Math.abs(v) > 32767)) throw Error('Check outline for ' + id);
    if (rise.some(v => !Number.isFinite(v) || v < -128 || v > 127) || h.garage.some(v => v < 0 || v > 254)) throw Error('Check ground and garage for ' + id);
    put('p', change(get('p'), 2 * start, 2 * count, encoded));
    put('k', change(get('k'), start, count, flags));
    put('rise', change(get('rise'), start, count, rise));
    o.set([4 * (x - x0), 4 * (z - z0)], i * 2);
    y.set([Math.round(h.bottom * 25), 25, Math.round((h.top - h.bottom) * 25)], i * 3);
    m.set([a, h.kind, h.floors, 0], i * 4);
    get('year')[i] = h.year;
    get('use').set([USES.indexOf('MRES'), h.homes], i * 2);
    get('gar').set([...h.garage, 0, 0, 0], i * 6);
    get('lot')[i] = 0;
    get('wc')[i] = 0;
    get('rd')[i] = 0;
    get('rc').set([43, 1, 0, 0], i * 4);
    done.push(id);
  }
  if (roofs) sortRoofs(roofs).forEach((b, j) => put('r' + j, b));
  return done;
}
