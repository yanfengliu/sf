// The curb inventory on Yerba Buena Island predates the opening of the
// streets. Fit the two sides of the measured routes first. Only replace
// old curb pieces inside their corridor. See regions/islands/notes.md.
import houses from '../../../regions/islands/houses.js';
import { axis, sections, grades, divider } from '../../../regions/islands/roads.js';
import * as tunnel from '../../../regions/islands/tunnel.js';
import { lower, under, branch, over, exit, eastEntry, westEntry, westEnd, treasure, end } from '../../../regions/islands/spans.js';
import { LINE, PLACE } from '../../../src/world/ground/facts.js';
import { clamp, dist, inPoly, resample, smoothstep } from '../lib.mjs';
import { roundCorners, trace } from './south.mjs';

const west = 4220, north = -1430, east = 5056, south = -775;
const w = (east - west) * 2 + 1, h = (south - north) * 2 + 1;
const index = (x, z) => Math.round((z - north) * 2) * w + Math.round((x - west) * 2);
const inside = (x, z) => x > west && x < east && z > north && z < south;
const step = (a, b, t) => a + (b - a) * t;
function widths(stations, d) {
  for (let j = 1; j < stations.length; j++) {
    const a = stations[j - 1], b = stations[j];
    if (d <= b[0]) return a.map((x, k) => step(x, b[k], (d - a[0]) / (b[0] - a[0])));
  }
  return stations.at(-1);
}

// The two radius fields give curved corners at the junctions, including
// where the two sides of the one-way loop enter the same climb.
function ribbon(field, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz;
  if (l2 < 1e-6) return;
  const r = Math.max(a[2], b[2]) + 6;
  const x0 = Math.max(0, Math.floor((Math.min(a[0], b[0]) - west - r) * 2));
  const x1 = Math.min(w, Math.ceil((Math.max(a[0], b[0]) - west + r) * 2));
  const z0 = Math.max(0, Math.floor((Math.min(a[1], b[1]) - north - r) * 2));
  const z1 = Math.min(h, Math.ceil((Math.max(a[1], b[1]) - north + r) * 2));
  for (let j = z0; j < z1; j++) for (let i = x0; i < x1; i++) {
    const x = west + i / 2 - a[0], z = north + j / 2 - a[1];
    const t = clamp((x * dx + z * dz) / l2, 0, 1), u = x - t * dx, v = z - t * dz;
    const k = i + j * w;
    field[k] = Math.min(field[k], Math.sqrt(u * u + v * v) - step(a[2], b[2], t));
  }
}

// Keep ramp axes here even when the general street pass excludes them.
const keys = new Set(sections.map(([id]) => id));
export const islandWay = w => keys.has(w.id);

function shape(ways) {
  const road = new Float32Array(w * h).fill(6), back = new Float32Array(w * h).fill(6);
  for (const [id, name, stations, start = 0, end = Infinity] of sections) {
    const route = ways.find(q => q.id === id);
    if (!route || (route.t.name ?? null) !== name) throw Error('Recheck the mapped route for ' + name + ' ' + id);
    const p = resample(axis(route), 2);
    let along = 0, before;
    for (let j = 0; j < p.length; j++) {
      if (j) along += dist(p[j - 1], p[j]);
      if (along < start || along > end) continue;
      const [x, z] = p[j], a = p[Math.max(0, j - 1)], b = p[Math.min(p.length - 1, j + 1)];
      const l = dist(a, b) || 1, nx = (a[1] - b[1]) / l, nz = (b[0] - a[0]) / l;
      const disk = (left, right) => [x + nx * (right - left) / 2, z + nz * (right - left) / 2, (right + left) / 2];
      const [, left, right, lwalk, rwalk] = widths(stations, along);
      const pair = [disk(left, right), disk(left + lwalk, right + rwalk)];
      if (before) {
        ribbon(road, before[0], pair[0]);
        ribbon(back, before[1], pair[1]);
      }
      before = pair;
    }
  }
  // Macalla meets the two branches on opposite sides of the median.
  for (const { x, z, dx, dz, width } of ties) {
    if (z > -1160) continue;
    const a = [x - dx * 3.5, z - dz * 3.5, width + 0.3], b = [x, z, width];
    ribbon(road, a, b);
    ribbon(back, a, b);
  }
  roundCorners(road, w, h);
  roundCorners(back, w, h);
  return { road, back };
}

// The automatic wall builder tapers a wall at each end to the middle
// of its two heights. Here the roadway continues past the wall. Keep
// that side at the road level or the last triangle rises into the lane.
const shoulders = [
  // x, z, radius, road height, true where the pavement is on top
  [4695.52, -932.96, 0.65, 99.12, true],   // Signal
  [4577.32, -937.04, 0.62, 85.80, true],  // tank access
  [4742.5, -935.48, 0.67, 103.61, true],
  [4865.04, -1015.02, 3.26, 46.91, false], // bottom of the loop
  [4868.8, -1005.6, 1.14, 46.97, false],
  [4915.03, -1062, 0.75, 50.92, true],    // shoulder above the underpass
  [4898.69, -820.57, 0.72, 64.28, false],  // Hillcrest
  [4846.6, -1364.98, 0.7, 21.38, false],   // Northgate
  [5008.14, -1409.40, 0.74, 10.37, true],  // above the seawall
  [4918.78, -1117.08, 0.72, 44.10, false], // loop below I-80
  [4884.34, -1063.92, 0.74, 45.72, false],
  [4780.42, -1255.62, 1.24, 31.04, true],
  [4896.16, -1270.56, 0.75, 22.64, false],
];

function wallEnds(wall) {
  for (let j = 0; j < wall.p.length; j++) {
    const p = wall.p[j], y = wall.y[j];
    // Keep the top edge below the underside of the short overpass.
    const reach = Math.hypot(p[0] - 4900.45, p[1] + 1001.55);
    if (reach < 4.9) {
      const drop = 0.72 * (1 - smoothstep(2.5, 4.9, reach));
      y[1] = Math.max(y[0], y[1] - drop);
      y[2] = Math.max(y[1], y[2] - drop);
    }
    // The road turns behind each wall end. Taper the bank down too so
    // that the fan of ground triangles beyond the end has one height.
    for (const [x, z, level] of [[4919.46, -1116.36, 44.09], [4896.16, -1270.56, 22.64]]) {
      if (Math.hypot(x - p[0], z - p[1]) < 0.4) {
        const lip = y[2] - y[1];
        y[0] = level;
        y[1] = level + 0.04;
        y[2] = y[1] + lip;
      }
    }
    for (const [x, z, radius, level, high] of shoulders) {
      if (Math.hypot(x - p[0], z - p[1]) > radius) continue;
      if (high) {
        y[1] = Math.max(y[1], level);
        y[2] = Math.max(y[2], y[1]);
      } else y[0] = Math.min(y[0], level);
    }
  }
}

// A street cut through the bank leading to Forest Road. Keep the survey
// on either side, including the height and side tags on every surviving run.
function cutBank(wall, gone, keep) {
  let first = 0;
  for (let i = 1; i <= wall.p.length; i++) {
    if (i < wall.p.length && !resample([wall.p[i - 1], wall.p[i]], 0.35).some(p => gone(...p))) continue;
    if (i - first >= 2) keep.push({
      ...wall, p: wall.p.slice(first, i), y: wall.y.slice(first, i), sides: wall.sides.slice(first, i - 1),
      ...(wall.made ? { made: wall.made.slice(first, i) } : {}),
    });
    first = i;
  }
}

// Keep the striped intersection at the lower end of Macalla. The old
// two-lane approach to the causeway has an island between the lanes.
const within = (x, z) => inside(x, z) && (x > 4276 || z > -1307);
const fringe = (x, z) => x > 4863 && z > -1135 && z < -930 ? 3.1 : x > 4340 && x < 4800 && z > -1100 && z < -916 ? 5.7 : 1.5;

export function clearedOnIsland(x, z, ring) {
  return inside(x, z) && houses.some(q => q.gone && inPoly(ring, ...q.at));
}

// Where two very short bends meet, the closest point may change from
// one leg to the other in a single metre. Fit a local plane through
// the returns on both legs, fading it out on the approaches.
// x, z, elevation, slopes east and south, full and outer radii.
const bends = [
  [4443.25, -990.25, 89.85, 0.117, -0.109, 5.5, 11.4],
  [4333.59, -998.14, 78.71, 0.115, 0.102, 4.6, 9.2],
  [4318.09, -1021.55, 74.44, 0.041, 0.152, 4.9, 8.5],
  [4743.45, -938.32, 103.46, -0.163, -0.02, 4.2, 6.3],
  [4897.4, -1169.8, 47.77, -0.095, 0.051, 4.8, 9.9],
  [4846.12, -1369.25, 21.27, -0.04, 0.053, 4.3, 6.7],
  [4901, -1384.48, 17.13, 0.018, 0.13, 3.7, 6.2],
  [4899.93, -1393.91, 16.01, -0.069, 0.081, 5.2, 7.3],
  [4928.5, -898.65, 61.79, 0, 0.062, 5.5, 10.9],
  [4860.25, -1345.4, 26.38, -0.056, 0.028, 4.4, 8.9],
  [4681.1, -942.7, 97.46, 0.078, 0.069, 3.5, 6.0],
];

// The lidar ground class follows the upper deck near the tunnel. Below
// that deck the eastbound road runs in a cut, then onto columns. Lower
// high returns only, keeping the actual road in the hollow underneath.
const cuts = [
  [[4786.44, -982.40, 47.66], ...lower, ...under.slice(1), [4920, -1142.7, 52.0]],
  [...branch, ...over.slice(1), ...exit.slice(1)],
];
function ceiling(x, z) {
  let low = Infinity;
  if (x < 4760 || z > -954 || x > 4948 || z < -1165) return low;
  for (const path of cuts) {
    const wide = path === cuts[0], radius = wide ? 14.3 : 5.85;
    for (let i = 1; i < path.length; i++) {
      const [a, b, h] = path[i - 1], [c, d, f] = path[i], dx = c - a, dz = d - b;
      const t = ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz);
      if (i === 1 && t < 0 || i === path.length - 1 && t > 1) continue;
      const u = clamp(t, 0, 1);
      const e = Math.hypot(x - a - u * dx, z - b - u * dz);
      if (e > radius + 6) continue;
      const tie = !wide && i >= path.length - 4 ? smoothstep(0, 6.5, z + 1075) : 0;
      const height = step(h, f, u) - (wide ? 2.15 : 1.5 * (1 - tie));
      low = Math.min(low, height + 3.5 * Math.max(0, e - radius));
    }
  }
  return low;
}

// The lidar ground surface climbs onto the top lanes of the old west
// viaduct. Clear the lower slab as far as the first buried section. The
// wall and the vault carry the hill beyond the face of the portal.
function westViaduct(hh, { W, H, x0, z0 }) {
  for (let v = Math.max(0, Math.floor((-877 - z0) / 2)); v < H && z0 + v * 2 < -721; v++) {
    for (let u = Math.max(0, Math.floor((4550 - x0) / 2)); u < W && x0 + u * 2 < 4702; u++) {
      const x = x0 + 2 * u + 1, z = z0 + 2 * v + 1;
      const along = tunnel.along(x, z), side = Math.abs(tunnel.across(x, z));
      if (along < -146 || along > 8 || side > 17) continue;
      const k = v * W + u, landing = 41.02 + Math.max(0, -along - 30) * 0.013;
      const wall = 2.5 * Math.max(0, side - 10.9, along - 3);
      hh[k] = Math.min(hh[k], landing + wall);
    }
  }
}

function cutTunnel(hh, { W, H, x0, z0 }) {
  for (let v = Math.max(0, Math.floor((-1165 - z0) / 2)); v < H && z0 + v * 2 < -954; v++) {
    for (let u = Math.max(0, Math.floor((4760 - x0) / 2)); u < W && x0 + u * 2 < 4948; u++) {
      const k = v * W + u;
      hh[k] = Math.min(hh[k], ceiling(x0 + 2 * u + 1, z0 + 2 * v + 1));
    }
  }
}


// Seat each abutment in the bank. The grade passes through the middle
// of the bearing, with pavement just below the girder on the bridge side.
const ties = [
  [westEntry, 5.85, true], [westEnd, 4.05, false],
  [eastEntry, 3.78, true, 0.065], [exit, 4.04, false],
  [treasure, 3.98, true], [end, 3.98, false],
].map(([p, width, first, inset = 0.025]) => {
  const [x, z, y] = first ? p[0] : p.at(-1), [u, v, h] = first ? p[1] : p.at(-2);
  const d = Math.hypot(u - x, v - z);
  return { x, z, y: y - inset, width, dx: (u - x) / d, dz: (v - z) / d, slope: (h - y) / d };
});

function abutment(hh, { W, H, x0, z0 }) {
  for (const { x, z, y, width, dx, dz, slope } of ties) {
    for (let v = Math.max(0, Math.floor((z - 12 - z0) / 2)); v < H && z0 + v * 2 < z + 12; v++) {
      for (let u = Math.max(0, Math.floor((x - 12 - x0) / 2)); u < W && x0 + u * 2 < x + 12; u++) {
        const k = v * W + u, a = x0 + 2 * u + 1 - x, b = z0 + 2 * v + 1 - z;
        const s = dx * a + dz * b, t = Math.abs(dz * a - dx * b);
        if (t >= width + 2 || Math.abs(s) >= 8) continue;
        const edge = 1 - smoothstep(width - 0.25, width + 2, t);
        const weight = edge * (1 - smoothstep(3, 7.5, Math.abs(s)));
        const target = y + slope * s - Math.max(0, s) * 0.038;
        hh[k] = step(hh[k], s > 3 ? Math.min(target, hh[k]) : target, weight);
      }
    }
  }
}

// The west edge of Healy has parking straight off the road. The automatic
// walk crosses these bays, and the coarse height grid extends the steep
// bank several metres into them. Measure along and across the retaining
// edge, then follow the low laser returns up to the foot of the bank.
function healy(x, z) {
  const a = x - 4987.33, b = z + 1110.27;
  return [a * .41861 + b * .90817, a * .90817 - b * .41861];
}
function turnout(x, z) {
  if (x < 4980 || x > 5022 || z < -1125 || z > -1061) return false;
  const [d, u] = healy(x, z);
  return d > -5.5 && d < 42 && u > 1.2 && u < (d > 15 ? 10.7 + .14 * (d - 15) : 10.7);
}
function shelf(hh, { W, H, x0, z0 }) {
  for (let j = Math.max(0, Math.floor((-1128 - z0) / 2)); j < H && z0 + 2 * j < -1058; j++) {
    for (let i = Math.max(0, Math.floor((4976 - x0) / 2)); i < W && x0 + 2 * i < 5025; i++) {
      const [d, u] = healy(x0 + 2 * i + 1, z0 + 2 * j + 1);
      const weight = smoothstep(-8, -4, d) * (1 - smoothstep(41, 45, d)) *
        smoothstep(-.55, 1.35, u) * (1 - smoothstep(8, 12, u));
      const k = j * W + i;
      if (weight > 0) hh[k] = step(hh[k], 7.26 - .013 * d - .023 * u, weight);
    }
  }
}

// Replace only the narrow strip in the height map beneath the measured
// road. Use the same coordinates on both sides of a sheet boundary.
export function islandLevels(hh, grid, ways) {
  const { W, H, x0, z0 } = grid;
  const best = new Map();
  for (const [id, profile] of grades) {
    const path = axis(ways.find(q => q.id === id));
    const [, , , start = 0, end = Infinity] = sections.find(r => r[0] === id);
    let along = 0;
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1], b = path[i], l = dist(a, b);
      if (l < 0.01) continue;
      const dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l;
      const read = (a, b, origin) => Math.floor((Math.min(a, b) - 9 - origin) / 2);
      const right = (a, b, origin) => Math.ceil((Math.max(a, b) + 9 - origin) / 2);
      const x1 = Math.min(W, right(a[0], b[0], x0)), z1 = Math.min(H, right(a[1], b[1], z0));
      for (let v = Math.max(0, read(a[1], b[1], z0)); v < z1; v++) {
        for (let u = Math.max(0, read(a[0], b[0], x0)); u < x1; u++) {
          const x = x0 + 2 * u + 1 - a[0], z = z0 + 2 * v + 1 - a[1], k = v * W + u;
          const s = clamp(x * dx + z * dz, 0, l), d = Math.hypot(x - dx * s, z - dz * s);
          if (along + s < start || along + s > end || id === 1055870071 && along + s > 697) continue;
          const bank = id === 8920387 && along + s > 331 && along + s < 360 ||
            id === 8916394 && along + s > 99 || id === 1169436017 && along + s < 35;
          const half = bank ? 5.15 : id === 131826261 || id === 236584123 ? 3.1 : id === 8920387 ? 4.15 :
            a[0] > 4850 ? 4 :
            id === 198399586 || id === 1370667345 ? 4.25 : 2.85;
          if (d >= half + 3 || d >= (best.get(k)?.d ?? Infinity)) continue;
          const y = widths(profile, along + s)[1] - Math.min(half, d) * 0.016;
          best.set(k, { d, y, weight: 1 - smoothstep(half, half + 3, d) });
        }
      }
      along += l;
    }
  }
  // Short landings on otherwise unaltered streets. Fit both wheel tracks
  // at the bend, including the paved shoulder beyond the street centre.
  for (const [x, z, core, radius, y, dx, dz] of [
    [4927.36, -887.85, 5.85, 9.0, 62.40, -0.009, 0.053],
    [4922.2, -1113.8, 4.2, 6.2, 43.98, 0.013, -0.044],
    [4894.65, -1273.7, 3.9, 6.8, 22.78, -0.09, 0.004],
    [4580.0, -1058.6, 3.9, 8.0, 79.4, 0.014, 0.033],
    [4843.24, -1187.9, 3.75, 7.5, 53.38, -0.069, -0.033],
    [4779.2, -864, 4.6, 9.9, 83.64, -0.051, -0.014],
  ]) {
    const a = Math.max(0, Math.floor((x - radius - x0) / 2));
    for (let v = Math.max(0, Math.floor((z - radius - z0) / 2)); v < H && z0 + v * 2 < z + radius; v++) {
      for (let u = a; u < W && x0 + u * 2 < x + radius; u++) {
        const i = x0 + 2 * u + 1 - x, j = z0 + 2 * v + 1 - z, d = Math.hypot(i, j);
        if (d >= radius) continue;
        const k = v * W + u, old = best.get(k);
        const base = old ? step(hh[k], old.y, old.weight) : hh[k];
        best.set(k, { y: step(y + i * dx + j * dz, base, smoothstep(core, radius, d)), weight: 1 });
      }
    }
  }
  for (const [k, { y, weight }] of best) {
    const x = x0 + 2 * (k % W) + 1, z = z0 + 2 * Math.floor(k / W) + 1;
    let level = y;
    for (const [u, v, h, dx, dz, core, radius] of bends) {
      const r = Math.hypot(x - u, z - v);
      if (r < radius) level = step(h + dx * (x - u) + dz * (z - v), level, smoothstep(core, radius, r));
    }
    hh[k] = step(hh[k], level, weight);
  }
  shelf(hh, grid);
  westViaduct(hh, grid);
  cutTunnel(hh, grid);
  abutment(hh, grid);
  return best.size;
}

export function islandRoads(lines, grid, { ways, built, simplify, clip }) {
  const { x0, z0, W, H } = grid, box = [x0, z0, x0 + W, z0 + H];
  if (x0 >= east || z0 >= south || box[2] <= west || box[3] <= north) return;
  const { road, back } = shape(ways);
  const used = (x, z) => within(x, z) && back[index(x, z)] < fringe(x, z) && !built(x, z);
  const keep = [], n = { road: 0, walk: 0, changes: 0, lines: 0, blocked: 0 };
  for (const l of lines) {
    if (l.k === LINE.WALL) {
      if (l.sides && l.y && l.p.some(([x, z]) => inside(x, z))) {
        wallEnds(l);
        cutBank(l, (x, z) => within(x, z) && (road[index(x, z)] < 0.65 ||
          Math.hypot(x - 4743.2, z + 938.5) < 5.45 || ceiling(x, z) < 51.4), keep);
      } else keep.push(l);
      continue;
    }
    if (l.p.every(q => q[0] < west || q[0] > east || q[1] < north || q[1] > south)) {
      keep.push(l);
      continue;
    }
    const points = resample(l.p, 0.35);
    if ((l.k === LINE.CURB || l.k === LINE.LOT) && points.some(q => turnout(...q))) {
      let run = [points[0]], k = l.k;
      const save = () => {
        if (k !== null && run.length > 1) keep.push({ ...l, k, p: simplify(run, .045), fresh: true });
      };
      for (let i = 1; i < points.length; i++) {
        const next = turnout(...points[i]) ? l.k === LINE.CURB ? LINE.VERGE : null : l.k;
        if (next !== k) { save(); run = [points[i - 1]]; k = next; }
        run.push(points[i]);
      }
      save();
      continue;
    }
    if (!points.some(q => used(...q))) { keep.push(l); continue; }
    let p = [];
    const end = () => {
      if (p.length > 2) keep.push({ ...l, p: simplify(p, 0.05), fresh: true });
      p = [];
    };
    for (const q of points) if (used(...q)) end(); else p.push(q);
    end();
  }
  for (let z = Math.max(z0, north); z < Math.min(box[3], south); z++) {
    for (let x = Math.max(x0, west); x < Math.min(box[2], east); x++) {
      const X = x + 0.5, Z = z + 0.5, i = index(X, Z), k = (z - z0) * W + x - x0;
      if (grid.v[k] === PLACE.WALK && turnout(X, Z)) grid.v[k] = PLACE.LOT;
      if (back[i] > fringe(X, Z) || !within(X, Z)) continue;
      if (built(X, Z)) { if (road[i] < 0) n.blocked++; continue; }
      const kind = road[i] < 0 ? PLACE.ROAD : back[i] < 0 ? PLACE.WALK : PLACE.LOT;
      if (kind === PLACE.ROAD) n.road++;
      if (kind === PLACE.WALK) n.walk++;
      if (kind !== grid.v[k]) { grid.v[k] = kind; n.changes++; }
    }
  }
  const add = (path, k) => {
    for (const part of clip(path, box)) {
      const p = simplify(part, 0.065);
      if (p.length < 2 || p.length === 2 && dist(...p) < 0.22) continue;
      keep.push({ k, p, fresh: true });
      n.lines++;
    }
  };
  const grid2 = { w, h, x0: west, z0: north };
  trace(road, grid2, (i, x, z) => !within(x, z) || built(x, z) ? null : road[i] - back[i] > 0.65 ? LINE.CURB : LINE.VERGE, add);
  trace(back, grid2, (i, x, z) => within(x, z) && road[i] - back[i] > 0.65 && !built(x, z) ? LINE.LOT : null, add);
  // Keep the higher side to the right in the direction of each wall.
  if (divider[0][0] >= x0 && divider[0][0] < box[2] && divider[0][1] >= z0 && divider[0][1] < box[3]) {
    const saddle = divider.findIndex(([x, z, a, b]) => a === b);
    for (const path of [divider.slice(0, saddle + 1), divider.slice(saddle).reverse()]) {
      keep.push({
        k: LINE.WALL, p: path.map(([x, z]) => [x, z]),
        y: path.map(([, , a, b]) => [Math.min(a, b), Math.max(a, b), Math.max(a, b) + 0.72]),
        sides: path.slice(1).map(() => [PLACE.ROAD, PLACE.ROAD]),
      });
    }
  }
  lines.length = 0;
  for (const l of keep) lines.push(l);
  return n;
}
