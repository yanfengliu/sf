// South of the county survey there are streets, but almost no curb lines.
// Work in the same metres as mapLines(). A cross section follows the street
// through turns. The outside of the union of these sections describes a
// block, so side streets, bends and cul-de-sacs need no special end caps.
import { LINE, PLACE } from '../../../src/world/ground/facts.js';
import { Segments, clamp, dist } from '../lib.mjs';

export const COUNTY = 10408, END = 11745;
const RESIDENTIAL = /^(residential|living_street)$/;
const RURAL = /^(Skyline Boulevard|Guadalupe Canyon Parkway|Radio Road|Tunnel Avenue|Olympic Way|Thornton Beach Road)$/;
const testStreet = t => /^(residential|living_street|tertiary|secondary|primary|unclassified)$/.test(t.highway)
  && !/^(private|no)$/.test(t.access) && !(Number(t.layer) > 0 || Number(t.layer) < 0);

// A separately mapped sidewalk gives both the side it runs along and a
// measurement from the street axis. Ignore paths that cross the street.
function walkAt(walks, x, z, nx, nz, reach) {
  let best = Infinity, depth = 0;
  for (const { a, b } of walks.around(x + nx * reach, z + nz * reach, 4)) {
    const dx = b[0] - a[0], dz = b[1] - a[1], d = dx * nz - dz * nx;
    if (Math.abs(d) < 0.9 * Math.hypot(dx, dz) || !d) continue;
    const t = ((x - a[0]) * nz - (z - a[1]) * nx) / d;
    if (t < 0 || t > 1) continue;
    const offset = (a[0] + t * dx - x) * nx + (a[1] + t * dz - z) * nz;
    const error = Math.abs(offset - reach);
    if (offset > 3 && error < 3.4 && error < best) { depth = offset; best = error; }
  }
  return depth;
}

function section(t, side, x, z, dx, dz, walks, built) {
  const nx = -side * dz, nz = side * dx, right = side > 0, local = RESIDENTIAL.test(t.highway);
  const single = /^(yes|1|-1|true)$/.test(t.oneway), outside = !single || (t.oneway === '-1' ? !right : right);
  const lanes = parseInt(t.lanes, 10) || (single ? local ? 1 : 2 : /^(primary|secondary)$/.test(t.highway) ? 4 : 2);
  const curb = local ? single ? 3.7 : 4.95 : t.highway === 'tertiary' ? 1.58 * lanes + 2.05 : 1.64 * lanes + 0.65;
  const sideTag = t[right ? 'sidewalk:right' : 'sidewalk:left'] ?? t['sidewalk:both'];
  const stated = sideTag ?? (t.sidewalk === 'left' || t.sidewalk === 'right' ? (t.sidewalk === 'right') === right ? 'yes' : 'no' : t.sidewalk);
  const mapped = walkAt(walks, x, z, nx, nz, curb + 1);
  const paved = !/^(no|none)$/.test(stated) && (mapped || /^(yes|both|separate)$/.test(stated)
    || !RURAL.test(t.name) && (outside || local) && t.foot !== 'no');
  let walk = paved ? local ? 1.75 : 2.05 : 0;
  let road = clamp(mapped ? mapped - walk / 2 : curb, 2.85, 12.2);
  // Keep the street out of the actual walls. In a tight spot the strip
  // for parking gives way first. The seat check tests both sides again.
  for (let r = 2; r < road + walk + 0.5; r += 0.5) {
    if (!built(x + nx * r, z + nz * r)) continue;
    road = Math.max(1.8, Math.min(road, r - 0.5 - (walk ? 1.35 : 0)));
    walk = clamp(r - road - 0.5, 0, walk);
    break;
  }
  return { road, walk, measured: !!mapped };
}

export function sections(map, box, built, each) {
  const [x0, z0, x1, z1] = box;
  const touches = w => w.p.some(([x, z], i) => {
    const a = w.p[i - 1] ?? w.p[i];
    return Math.max(x, a[0]) > x0 - 30 && Math.min(x, a[0]) < x1 + 30
      && Math.max(z, a[1]) > z0 - 30 && Math.min(z, a[1]) < z1 + 30;
  });
  const walks = new Segments(8);
  for (const w of map.walks) if (touches(w)) walks.line(w.p, false, 1);
  for (const w of map.streets) {
    if (!testStreet(w.t) || !touches(w)) continue;
    for (let i = 1; i < w.p.length; i++) {
      const a = w.p[i - 1], b = w.p[i], len = dist(a, b);
      if (len < 0.05) continue;
      const n = Math.ceil(len / 4), dx = (b[0] - a[0]) / len, dz = (b[1] - a[1]) / len;
      let prev = null;
      for (let k = 0; k <= n; k++) {
        const x = a[0] + (b[0] - a[0]) * k / n, z = a[1] + (b[1] - a[1]) * k / n;
        if (x < x0 - 26 || x > x1 + 26 || z < z0 - 26 || z > z1 + 26) { prev = null; continue; }
        const profile = side => section(w.t, side, x, z, dx, dz, walks, built);
        const now = { x, z, left: profile(-1), right: profile(1) };
        if (prev) each(prev, now, dx, dz, w);
        prev = now;
      }
    }
  }
}

// Distances on a half-metre grid. Two short passes soften just the join
// between arms of a junction. A straight line keeps its exact position.
export function roundCorners(a, w, h) {
  const mid = new Float32Array(a.length);
  for (let pass = 0; pass < 2; pass++) {
    for (let z = 0; z < h; z++) {
      let sum = 0, i = w * z;
      for (let x = 0; x < 7; x++) sum += a[i + x];
      for (let x = 3; x < w - 3; x++) {
        mid[i + x] = sum / 7;
        if (x < w - 4) sum += a[i + x + 4] - a[i + x - 3];
      }
    }
    for (let x = 3; x < w - 3; x++) {
      let sum = 0;
      for (let z = 0; z < 7; z++) sum += mid[x + z * w];
      for (let i = x + 3 * w; i < (h - 3) * w; i += w) {
        a[i] = sum / 7;
        if (i < (h - 4) * w) sum += mid[i + 4 * w] - mid[i - 3 * w];
      }
    }
  }
}

// Follow the zero contour with the block on the right. An edge of the
// grid names a crossing uniquely, even where two curves nearly touch.
export function trace(values, { w, h, x0, z0 }, kind, add) {
  const edges = new Map(), incoming = new Set();
  const connect = (a, b, k) => {
    if (k == null) return;
    const key = 16 * a[0] + k, next = 16 * b[0] + k;
    edges.set(key, { a: a[1], b: b[1], next, k });
    incoming.add(next);
  };
  for (let j = 0; j < h - 1; j++) for (let i = 0; i < w - 1; i++) {
    const id = j * w + i, a = values[id], b = values[id + 1], c = values[id + w + 1], d = values[id + w];
    if ((a < 0) === (b < 0) && (a < 0) === (c < 0) && (a < 0) === (d < 0)) continue;
    const x = x0 + i / 2, z = z0 + j / 2, k = kind(id, x + 0.25, z + 0.25);
    if (k == null) continue;
    const into = [], out = [];
    const meet = (p, q, edge, u, v, dx, dz) => {
      if ((p < 0) === (q < 0)) return;
      const t = 0.5 * p / (p - q);
      (p < 0 ? out : into).push([edge, [u + t * dx, v + t * dz]]);
    };
    meet(a, b, 2 * id, x, z, 1, 0);
    meet(b, c, 2 * (id + 1) + 1, x + 0.5, z, 0, 1);
    meet(c, d, 2 * (id + w), x + 0.5, z + 0.5, -1, 0);
    meet(d, a, 2 * id + 1, x, z + 0.5, 0, -1);
    if (into.length === 2 && (a < 0) !== (a + b + c + d < 0)) out.reverse();
    for (let n = 0; n < into.length; n++) connect(into[n], out[n], k);
  }
  const run = key => {
    let e = edges.get(key);
    const p = [e.a], k = e.k;
    while (e) {
      edges.delete(key);
      if (dist(p.at(-1), e.b) > 0.005) p.push(e.b);
      key = e.next;
      e = edges.get(key);
    }
    if (p.length > 2 || p.length === 2 && dist(...p) > 0.25) add(p, k);
  };
  for (const key of edges.keys()) if (!incoming.has(key)) run(key);
  for (const key of edges.keys()) run(key);
}

export function southernGround(lines, grid, { map, built, simplify }) {
  const x0 = grid.x0, z0 = Math.max(COUNTY, grid.z0);
  const x1 = x0 + grid.W, z1 = Math.min(END, grid.z0 + grid.H);
  const w = (x1 - x0) * 2 + 1, h = (z1 - z0) * 2 + 1;
  if (h < 16) return null;
  const road = new Float32Array(w * h).fill(7), back = new Float32Array(w * h).fill(7);
  const say = { samples: 0, mapped: 0, roadway: 0, sidewalk: 0, curb: 0 };
  sections(map, [x0, z0, x1, z1], built, (a, b, dx, dz, way) => {
    // On Mission the short links from Beta and Parkview cross between
    // two one-way carriageways. They have pavement but no sidewalk.
    const link = RESIDENTIAL.test(way.t.highway) && way.t.sidewalk === 'no'
      && dist(way.p[0], way.p.at(-1)) < 22;
    if (!(link || a.left.walk || a.right.walk || b.left.walk || b.right.walk)) return;
    say.samples++;
    if (a.left.measured || a.right.measured) say.mapped++;
    const reach = Math.max(a.left.road, a.right.road, b.left.road, b.right.road) + 9;
    const distance = Math.hypot(b.x - a.x, b.z - a.z);
    const i0 = Math.max(0, Math.floor((Math.min(a.x, b.x) - reach - x0) * 2));
    const i1 = Math.min(w, Math.ceil((Math.max(a.x, b.x) + reach - x0) * 2));
    const j0 = Math.max(0, Math.floor((Math.min(a.z, b.z) - reach - z0) * 2));
    const j1 = Math.min(h, Math.ceil((Math.max(a.z, b.z) + reach - z0) * 2));
    for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) {
      const u = x0 + i / 2 - a.x, v = z0 + j / 2 - a.z;
      const d = clamp(u * dx + v * dz, 0, distance), t = d / distance, left = v * dx < u * dz;
      const A = left ? a.left : a.right, B = left ? b.left : b.right;
      const x = u - d * dx, z = v - d * dz;
      const r = Math.sqrt(x * x + z * z) - A.road - t * (B.road - A.road), q = j * w + i;
      road[q] = Math.min(road[q], r);
      back[q] = Math.min(back[q], r - A.walk - t * (B.walk - A.walk));
    }
  });
  if (!say.samples) return null;
  roundCorners(road, w, h);
  roundCorners(back, w, h);
  // Retain the survey where it crosses the county line, the hand-drawn
  // school block and the two sides of every existing retaining wall.
  const known = new Segments(8), school = lines.filter(l => l.school);
  for (const l of lines) if (l.k !== LINE.VERGE && l.k !== LINE.MOUTH) known.line(l.p, false, l.k);
  const held = (x, z) => known.near(x, z, 2.4).tag != null;
  const index = (x, z) => Math.round((z - z0) * 2) * w + Math.round((x - x0) * 2);
  for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) {
    const X = x + 0.5, Z = z + 0.5, q = index(X, Z), o = (z - grid.z0) * grid.W + x - x0;
    if (back[q] >= 0 || held(X, Z) || built(X, Z) || map.skip(X, Z)) continue;
    if (road[q] < 0) { grid.v[o] = PLACE.ROAD; say.roadway++; }
    else { grid.v[o] = PLACE.WALK; say.sidewalk++; }
  }
  const add = (p, k) => {
    // Close the short gaps deliberately left around the hand survey.
    for (const l of school) if (l.k === k) {
      if (dist(p[0], l.p.at(-1)) < 3.25) p.unshift(l.p.at(-1));
      if (dist(p.at(-1), l.p[0]) < 3.25) p.push(l.p[0]);
    }
    const path = simplify(p, 0.08);
    if (path.length < 2 || path.length === 2 && dist(...path) < 0.25) return;
    lines.push({ k, p: path, fresh: true });
    if (k === LINE.CURB) for (let i = 1; i < path.length; i++) say.curb += dist(path[i - 1], path[i]);
  };
  const free = (x, z) => !held(x, z) && !built(x, z) && !map.skip(x, z);
  const field = { w, h, x0, z0 };
  trace(road, field, (i, x, z) => !free(x, z) ? null : road[i] - back[i] > 0.65 ? LINE.CURB : LINE.VERGE, add);
  trace(back, field, (i, x, z) => road[i] - back[i] > 0.65 && free(x, z) ? LINE.LOT : null, add);
  say.curb = Math.round(say.curb);
  return say;
}

// Where no curb survey records a cut, start at the rendered garage. Only
// use the first curb on its outward normal. The far side of a street, a
// return at a corner or a door facing across a different house won't do.
export function southernDrives(drives, doors, { hits, segs, fronts, wallSegs, cross, demAt, steep }) {
  const start = drives.length;
  for (const { x, z, y, out: [u, v], kind, width, owner } of doors) {
    if (z < COUNTY || kind !== 'garage') continue;
    const a = [x + u * 0.18, z + v * 0.18], b = [x + u * 18, z + v * 18];
    const hit = hits(segs, a, b).sort((l, r) => dist(l.p, a) - dist(r.p, a))[0];
    if (!hit || hit.tag.k !== LINE.CURB || hit.e[1] * u - hit.e[0] * v < 0.84) continue;
    const p = hit.p, d = dist(p, [x, z]), half = clamp(width / 2 + 0.15, 1.35, 2.65);
    if (d < 0.9 || p[1] < COUNTY || Math.abs(y - demAt(...p)) > 0.32 * d + 0.35) continue;
    // A recessed door lies inside its footprint. Let it pass out through
    // its own facade once, never through the next house or another wing.
    const face = hits(fronts, a, p);
    if (face.length && (face.length > 1 || face[0].tag.o.key !== owner || dist(face[0].p, a) > 3)) continue;
    if (hits(wallSegs, a, p).length || steep.some(g => Math.hypot(g.x - x, g.z - z) < 1.2)) continue;
    if (drives.some(q => dist(q, p) < q[2] + half * 0.6)) continue;
    if (cross.some(c => [-c.r0, c.r1].some(r => Math.hypot(p[0] - c.q[0] - r * c.t[0], p[1] - c.q[1] - r * c.t[1]) < c.half + half))) continue;
    drives.push([...p, half, x, z]);
  }
  return drives.length - start;
}
