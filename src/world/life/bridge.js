// The timetable begins and ends at the west portal of Yerba Buena
// Island. Run those same drivers out to the other end of the bridge.
// Local island traffic still uses its ramps and the two existing decks.
import { Roads, TURN } from './roads.js';
import { eastSpan } from '../../../regions/islands/traffic.js';
import { along } from '../../../regions/islands/tunnel.js';

const ENTRY = 8966, EXIT = 13322, MERGE = 30372, FORK = 13320;
const ON = 36556, OFF = 37930, LOOP = 12152, OVER = 37932;
// Drivers already on the road keep going. New ones enter upstream of these short links.
const PORTAL = new Set([17956, EXIT, ENTRY, 8850, MERGE, FORK, 13262]);

// Where the drawn ramp and the span share asphalt, the axes of the
// structures cross. The wheels stay to the right of the fifth lane.
function shoulder(q, axis, lane = null) {
  for (let i = 0; i < q.x.length; i++) {
    const x = q.x[i], z = q.z[i];
    let best = 18 ** 2, near = null;
    for (let k = 1; k < axis.length; k++) {
      const [a, b, h] = axis[k - 1], [c, d, y] = axis[k];
      const dx = c - a, dz = d - b, u = ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz);
      if (u < 0 || u > 1) continue;
      const X = a + dx * u, Z = b + dz * u, dist = (x - X) ** 2 + (z - Z) ** 2;
      if (dist > best) continue;
      best = dist;
      const len = Math.hypot(dx, dz);
      near = [X, Z, h + u * (y - h), -dz / len, dx / len];
    }
    if (!near) continue;
    const [a, b, h, nx, nz] = near;
    const distance = (x - a) * nx + (z - b) * nz;
    // On the loop, the two ramp lanes first funnel into one
    // acceleration lane. The full five westbound lanes stay in place.
    const width = lane === null ? 9.75 : 10.22 + (1.73 + lane) * ease((along(a, b) - 304) / 42);
    if (distance >= width + 1) continue;
    const k = distance < width - 1 ? width - distance : (width + 1 - distance) ** 2 / 4;
    q.x[i] += k * nx;
    q.z[i] += k * nz;
    q.y[i] += Math.min(1, k / 2) * (h - q.y[i]);
  }
}
// Signal for the island branch before the bore. Crossing from lane one
// at the fork itself is too late, even at the speed of the ramp.
export function turnoff(L, k) {
  for (let i = k; i <= k + 5 && i < L.length; i++) {
    if (L[i] === FORK) return L[i + 1] === OFF;
    if (L[i] !== 33234 && L[i] !== 17956 && L[i] !== EXIT && L[i] !== 13262) return false;
  }
  return false;
}

// Match the cross sections on either side of each concrete divider.
// A ramp and the main carriageway share a single sloping wedge here.
function pavement(...strips) {
  const faces = [];
  function triangle([x, z, y], b, c) {
    const dx = b[0] - x, dz = b[1] - z, ex = c[0] - x, ez = c[1] - z;
    const d = dx * ez - dz * ex;
    if (Math.abs(d) < 1e-5) return;
    faces.push({ x, z, y, dx, dz, ex, ez, by: b[2] - y, cy: c[2] - y, inv: 1 / d });
  }
  for (const strip of strips) {
    let a, b;
    for (const { x, z, a: l, b: r, nx, nz, h, k } of strip) {
      const p = [x + l * nx, z + l * nz, h], q = [x + r * nx, z + r * nz, k];
      if (a) {
        triangle(p, a, b);
        triangle(p, b, q);
      }
      a = p;
      b = q;
    }
  }
  return (x, z, y) => {
    for (const t of faces) {
      if (Math.abs(t.y - y) > 1) continue;
      const u = x - t.x, v = z - t.z;
      const a = (u * t.ez - v * t.ex) * t.inv, b = (v * t.dx - u * t.dz) * t.inv;
      if (a >= -1e-6 && b >= -1e-6 && a + b <= 1.000001) return t.y + a * t.by + b * t.cy;
    }
    return y;
  };
}
function seat(q, floor) {
  for (let i = 0; i < q.x.length; i++) q.y[i] = floor(q.x[i], q.z[i], q.y[i]);
}
function ease(t) {
  return t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
}
class IslandRoads extends Roads {
  lane(l, i) {
    const p = super.lane(l, i);
    // Two on-ramp lanes take turns with the fifth lane. At 25 m/s the
    // usual 75 m look ahead does not leave enough room to brake.
    if (l === ON || l === this.inbound && i === 4) p.merge = 160;
    return p;
  }
  line(l, a, b, off) {
    const q = super.line(l, a, b, off);
    if (l === ON) shoulder(q, this.west, off);
    if (l === OFF) shoulder(q, this.east);
    if (l === ON || l === LOOP) seat(q, this.intoTown);
    if (l === OFF || l === OVER) seat(q, this.toIsland);
    return q;
  }
  curve(l, i, m, j) {
    const p = super.curve(l, i, m, j);
    if ((m === OFF || m === OVER || m === ON) && !p.seated) {
      seat(p, m === ON ? this.intoTown : this.toIsland);
      p.seated = true;
    }
    return p;
  }
  turn(l, m) {
    if (l === FORK && m === OFF) return TURN.right;
    return super.turn(l, m);
  }
  onto(l, i, m) {
    if (l === ON && m === MERGE) return 4;
    return super.onto(l, i, m);
  }
}
const cityIn = [MERGE, 8850], cityOut = [13262, FORK];
const columns = q => Object.fromEntries(Object.entries(q.data).map(([key, a]) => [key, a.array ?? a]));
function append(a, b) {
  const result = new a.constructor(a.length + b.length);
  result.set(a);
  result.set(b, a.length);
  return result;
}

// Only the fitted table with these gates. Never modify the bytes in use
// by bicycles, line patterns and readers of the compact street codes.
export function bridge(items) {
  const nodes = items.find(q => q.name === 'nodes');
  if (nodes?.stamp !== 3596988934) return null;
  const E = columns(items.find(q => q.name === 'edges')), { nx } = columns(nodes);
  const m = E.ea.length;
  const old = E.eb[FORK >> 1], gate = E.ea[MERGE >> 1];
  const { east, west, sections } = eastSpan();
  // The network stamp checks turn numbering. An older road table can
  // share that stamp and still follow the old unfitted ramp geometry.
  const matches = (i, p) => Math.abs(E.ep[2 * i] - p[0]) < .03 &&
    Math.abs(E.ep[2 * i + 1] - p[1]) < .03 && Math.abs(E.ey?.[i] - p[2]) < .015;
  if (!matches(E.ef[(FORK >> 1) + 1] - 1, east[0]) || !matches(E.ef[MERGE >> 1], west.at(-1))) return null;
  const N = [];
  const extra = {
    ea: [], eb: [], ef: [], ep: [], ey: [], el: [], eh: [], eo: [],
    ek: [], ev: [], et: [], eg: [], es: [], xf: [],
  };
  // Two pieces in each direction. The simulation slows down to seek
  // parking about halfway along the last link, so keep that link short.
  function node([x, z]) {
    N.push(x, z);
    return (nx.length + N.length - 2) / 2;
  }
  function add(points, from, to, template) {
    const l = 2 * (m + extra.ea.length), e = template >> 1;
    extra.ea.push(from);
    extra.eb.push(to);
    for (const [x, z, y] of points) { extra.ep.push(x, z); extra.ey.push(y); }
    extra.ef.push(E.ef[m] + extra.ey.length);
    extra.el.push(5, 0);
    extra.eo.push(...E.eo.subarray(e * 3, e * 3 + 3));
    extra.eh.push(E.eh[template], E.eh[template + 1]);
    extra.ek.push(E.ek[e]);
    extra.ev.push(E.ev[e]);
    extra.et.push(0, 50, 50, 0);
    extra.eg.push(E.eg[e]);
    extra.es.push(0);
    extra.xf.push(E.xf[m]);
    return l;
  }
  const e = east.length - 17, w = 16, e1 = node(east[e]), w1 = node(west[w]);
  const after = [...cityOut, add(east.slice(0, e + 1), old, e1, FORK), add(east.slice(e), e1, node(east.at(-1)), FORK)];
  const before = [add(west.slice(0, w + 1), node(west[0]), w1, 8850), add(west.slice(w), w1, gate, 8850), ...cityIn];
  const data = { ...E };
  for (const [k, q] of Object.entries(extra)) data[k] = append(E[k], q);
  data.el[MERGE] = 5;
  const laneRow = 3 * (8850 >> 1);
  data.eo.set(E.eo.subarray(laneRow, laneRow + 3), 3 * (MERGE >> 1));
  data.eh.set(E.eh.subarray(8850, 8852), MERGE);
  // Extra room at either end of the loop and in the two merging arcs.
  // Junction setbacks are in decimetres, with through speeds unchanged.
  data.et[LOOP * 2 + 2] = 27;
  data.et[ON * 2 + 1] = 27;
  data.et[OFF * 2 + 2] = 20;
  data.et[OVER * 2 + 1] = 20;
  data.et[ON * 2 + 2] = 290;
  data.et[OFF * 2 + 1] = 230;
  data.et[MERGE * 2 + 1] = 80;
  data.et[FORK * 2 + 2] = 55;
  const R = new IslandRoads([{ ...nodes, data: { nx: append(nx, N) } }, { name: 'edges', data }]);
  const [inRows, outRows, entry, , south] = sections;
  R.intoTown = pavement(inRows, entry);
  R.toIsland = pavement(outRows, south);
  R.inbound = before[1];
  R.west = west.slice(-38);
  R.east = east.slice(0, 20);
  // The fork is the only altered choice of exits. A change even to the
  // number of choices would shift all later bits in the compact trips.
  const fork = R.exits(FORK).filter(l => l < m * 2);
  const coded = { m, exits: l => l === FORK ? fork : R.exits(l), read: Roads.prototype.read };
  const seconds = a => a.reduce((sum, l) => sum + R.cost(l), 0);
  const [x0, z0] = R.point(ENTRY, 0);
  const near = (x, z, reach) => x >= x0 - reach - 800 && z <= z0 + reach + 800;
  return { R, coded, before, after, near, portal: PORTAL, early: seconds(before), late: seconds(after) };
}

// Keep the original trip and seat numbers. A driver coming in is ready
// earlier, but passes the old city boundary at the same second as before.
export function extendPart(P, B) {
  const { n, first, links } = P;
  const kind = new Uint8Array(n);
  let extra = 0, count = 0;
  for (let i = 0; i < n; i++) {
    if (links[first[i]] === ENTRY) { kind[i] = 1; extra += B.before.length; count++; }
    if (links[first[i + 1] - 1] === EXIT) { kind[i] |= 2; extra += B.after.length; }
  }
  if (!extra) return;
  const full = new Uint16Array(links.length + extra), early = new Uint32Array(count);
  let at = 0, j = 0;
  for (let i = 0; i < n; i++) {
    const a = first[i], b = first[i + 1];
    first[i] = at;
    if (kind[i] & 1) { full.set(B.before, at); at += B.before.length; early[j++] = i; }
    for (let k = a; k < b; k++) full[at++] = links[k];
    if (kind[i] & 2) { full.set(B.after, at); at += B.after.length; }
  }
  first[n] = at;
  P.links = full;
  P.gate = kind;
  P.early = early;
  P.start = 0;
}
