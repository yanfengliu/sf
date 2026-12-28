// Bellevue Avenue at the school, Whittier Street to Lowell Street, sheet H11.
// The city's curb survey ends where Lowell meets Bellevue. The NAIP
// image and the 2023 terrain put the gutters about 10.4 m apart. Distances
// here run east along Bellevue and south along Lowell, in metres.
import { CROSS, LINE, PLACE } from '../../../src/world/ground/facts.js';
import { inPoly } from '../lib.mjs';

const c = Math.cos(0.411), s = Math.sin(0.411), X = -2104.89, Z = 10461.77;
const axis = (a, b) => [c * a + s * b, c * b - s * a];
export const onBellevue = (a, b) => [X + c * a + s * b, Z + c * b - s * a];
const local = ([x, z]) => [c * (x - X) - s * (z - Z), s * (x - X) + c * (z - Z)];
const west = -208.5, east = -0.4, north = -6.2, south = 4.15;
const ends = [west, east], signs = [-1, 1];
const width = b => b < 0 ? 1.5 : 2;

// Join the local alignment of the next blocks beyond the stop letters.
// There the street axes are about half a metre north and west of ours.
function approach(start, end, offset, at) {
  return [[21, 0], [26, 0.1], [39, 0.9], [44, 1]].map(([d, f]) =>
    at(d, start + (end - start) * f + (offset ? offset + (1.75 - offset) * f : 0)));
}

// Draw both sides of each sidewalk from the same tangent points. The inside
// bend has the smaller radius. The two corners beside the school share the
// whole straight stretch, so there is no seam in the middle of a block.
function corner(u, a, b, back) {
  const r = 3.4, side = u === west ? 5.05 : b < 0 ? 4.5 : 4.6;
  const x = u + a * (side + r), y = (b < 0 ? north : south) + b * r;
  const along = back ? width(b) : 0, across = back ? 2.15 : 0;
  const p = [];
  for (let i = 0; i <= 6; i++) {
    const t = i * Math.PI / 12;
    p.push(onBellevue(x - a * (r - across) * Math.cos(t), y - b * (r - along) * Math.sin(t)));
  }
  if (u === east && b < 0) p.unshift(onBellevue(u + a * (side + across), -13));
  else p.unshift(...approach(side, 4.95 - a * 0.45, across, (d, w) => onBellevue(u + a * w, b * d)).reverse());
  return p;
}

export function schoolBlock(lines, { v, W, x0, z0 }) {
  const paint = (ring, kind) => {
    const xs = ring.map(p => p[0]), zs = ring.map(p => p[1]);
    const right = Math.ceil(Math.max(...xs)), end = Math.ceil(Math.max(...zs));
    for (let z = Math.floor(Math.min(...zs)); z < end; z++) for (let x = Math.floor(Math.min(...xs)); x < right; x++) {
      if (inPoly(ring, x + 0.5, z + 0.5)) v[(z - z0) * W + x - x0] = kind;
    }
  };
  // At the north end of Lowell splice into the measured sidewalk. Its old
  // square ends run through the crosswalk. Keep the rest of each line.
  const join = (p, back, a) => {
    for (const l of lines) {
      if (l.k !== (back ? LINE.LOT : LINE.CURB)) continue;
      for (const i of [0, l.p.length - 1]) {
        const [u, z] = local(l.p[i]);
        if (z < -7 || z > 0 || a * u < (back ? 7 : 3) || a * u > (back ? 11 : 6)) continue;
        const [x, y] = local(l.p[i ? i - 1 : 1]);
        if (y > -13) continue;
        const q = onBellevue(u + (x - u) * (-13 - z) / (y - z), -13);
        l.p[i] = p[0] = q;
        return;
      }
    }
    throw new Error('Check the north end of Lowell Street against the new survey');
  };
  const road = [], walks = [];
  for (const b of signs) for (const [u, a, mid] of [[west, -1, false], [west, 1, true], [east, 1, false]]) {
    const edge = back => {
      const p = corner(u, a, b, back);
      if (u === east && b < 0) join(p, back, a);
      if (mid) {
        const other = corner(east, -1, b, back);
        if (b < 0) join(other, back, -1);
        p.push(...other.reverse());
      } else p.push(...approach(b < 0 ? -north : south, 4.95 - b * 0.6, back ? width(b) : 0,
        (d, w) => onBellevue(u + a * d, b * w)));
      return a === b ? p : p.reverse();
    };
    const kerb = edge(false), back = edge(true);
    // Follow the north curbs westward, the south ones eastward. The ends
    // across each side street close the road polygon but have no curb.
    if (b < 0) road.unshift(...kerb); else road.push(...kerb);
    walks.push([...kerb, ...back.slice().reverse()]);
    lines.push({ k: LINE.CURB, p: kerb, school: true }, { k: LINE.LOT, p: back, school: true });
  }
  paint(road, PLACE.ROAD);
  for (const ring of walks) paint(ring, PLACE.WALK);
}

// NAIP shows paired yellow lines on all four arms of both intersections.
// Use the normal crossing records for the paint and curb ramps.
export function schoolCrossings(cross, stops, reach) {
  for (const u of ends) for (const side of signs) for (const along of [false, true]) {
    const q = along ? onBellevue(u + side * (u === west ? 6.65 : 7.65), -1) : onBellevue(u, side < 0 ? -8.3 : 7);
    const t = along ? axis(0, 1) : axis(1, 0), d = along ? axis(-side, 0) : axis(0, -side);
    const r1 = reach(q, t), r0 = reach(q, [-t[0], -t[1]]);
    if (!r0 || !r1) throw new Error('Missing curb at a Bellevue crossing');
    cross.push({ q, t, d, r0, r1, half: 1.58, kind: CROSS.LINES, yellow: 1 });
    const p = [q[0] - 2.1 * d[0], q[1] - 2.1 * d[1]];
    stops.push({ p, d, lo: 0.25, hi: 3, k: 1 });
  }
}

// Only the school side has long stretches of free curb. The cars in the
// aerial give an estimate of density. Leave room at both intersections
// and breaks for access along the school frontage.
export function schoolParking() {
  return [[-14, -34, 3], [-41, -99, 9], [-106, -194, 14]].map(([a, b, n]) => ({
    line: [onBellevue(a, north), onBellevue(b, north)], n, full: 0.68, taken: 1, work: 0
  }));
}
