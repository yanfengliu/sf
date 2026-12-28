// Shortest walks from a public footway to a game in Portsmouth Square.
// Positions here are metres in the same frame as the model and return to the
// city's frame in the packed hour. Keep all work on obstacles off the page.
import path from 'node:path';
import { ROOT } from '../../life/open.mjs';
import { hands } from '../../lib/hand.mjs';
import { factsOf } from '../ground/read.mjs';
import { boxOf } from '../../../src/world/sheets.js';
import { grow } from '../../../src/world/ground/grow.js';
import { Lay } from '../../../src/world/ground/lay.js';
import { SQUARE, at, RAILS, COLUMNS, TABLES, BENCHES, LAMPS, PLANTERS, trees } from '../../../regions/north-beach/portsmouth-plan.js';

const { hypot, abs, cos, sin, PI } = Math;
const [x0, z0, turn] = SQUARE, C = cos(turn), S = sin(turn);
export const local = ([x, z]) => [(x - x0) * C - (z - z0) * S, (x - x0) * S + (z - z0) * C];
export const metres = (a, b) => hypot(a[0] - b[0], a[1] - b[1]);
const world = ([x, z]) => at(x, z);
const length = p => p.reduce((d, q, i) => d + (i ? metres(q, p[i - 1]) : 0), 0);

const things = [], bin = x => Math.floor(x / 6), blocks = new Map(), shoulder = .209;
function box(k, x, z, w, h = w, angle = 0) {
  const c = cos(angle), s = sin(angle), d = { x, z, w, h, c, s, k };
  const a = w * abs(c) + h * abs(s) + .8, b = h * abs(c) + w * abs(s) + .8;
  things.push(d);
  for (let i = bin(x - a); i <= bin(x + a); i++) for (let j = bin(z - b); j <= bin(z + b); j++) {
    const key = i * 100 + j;
    if (!blocks.has(key)) blocks.set(key, []);
    blocks.get(key).push(d);
  }
}
const wall = (k, [x, z], [u, v]) => box(k, (x + u) / 2, (z + v) / 2, .06, hypot(x - u, z - v) / 2, Math.atan2(u - x, v - z));
for (const t of TABLES) {
  const w = { board: .38, folding: .43, block: .49 }[t.on];
  box('board', t.x, t.z, w, w, t.a * PI / 180);
  for (const s of t.seats) box('chair', s.x, s.z, .19, .19, s.a * PI / 180);
}
for (const [x, z] of COLUMNS) box('pillar', x, z, .165);
for (const [a, b] of RAILS) wall('rail', a, b);
for (const [x, z, [a, b]] of BENCHES) box('bench', x, z, .88, .29, Math.atan2(a, b));
for (const [x, z] of LAMPS) box('lamp', x, z, .18);
for (const [x, z] of PLANTERS) box('planter', x, z, 1.22);
for (const t of trees) box('tree', ...local(t.at), .16);
// The two flights take walkers between levels. There is a garage under the
// eastern retaining wall and a footbridge high above the lower terrace.
wall('ledge', [-7.25, -37.7], [-7.25, -3.15]);
wall('ledge', [-7.25, -4.95], [3.2, -4.95]);
wall('step', [3.1, 1.75], [11.9, 1.75]);
wall('step', [3.1, 6.65], [11.9, 6.65]);
box('toilets', -32.1, 22.6, 2.3, 8.4);
box('bank', 23, -26.35, 2.2, 11.5);
box('bank', 23.4, 26.6, 2.1, 10.45);

// Separating axes for the footprint of the person and a turned rectangle.
export function firstHit(a, b, extra = shoulder, except = null) {
  const x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, u = x - a[0], v = z - a[1];
  for (let i = bin(x - abs(u)); i <= bin(x + abs(u)); i++) for (let j = bin(z - abs(v)); j <= bin(z + abs(v)); j++) {
    const row = blocks.get(i * 100 + j);
    if (!row) continue;
    for (const q of row) {
      if (q === except) continue;
      const w = q.w + extra, h = q.h + extra, dx = x - q.x, dz = z - q.z;
      const m = abs(u * q.c - v * q.s), n = abs(u * q.s + v * q.c);
      if (abs(dx * q.c - dz * q.s) >= w + m || abs(dx * q.s + dz * q.c) >= h + n) continue;
      if ((u || v) && abs(dx * v - dz * u) >= w * n + h * m) continue;
      return q;
    }
  }
  return null;
}
export const free = (a, b = a, r = shoulder) => !firstHit(a, b, r);

// Sample the page's triangles every ten centimetres. The steps are passable.
// A change of more than 23 cm in one cell is a ledge. Keep a cell clear on
// both sides, including the open ends of the two fences on Kearny Street.
async function grades(how) {
  const name = 'K4', b = boxOf(name), f = await factsOf(name, path.join(ROOT, 'public/world/sheets'));
  const { lay } = grow(f, b, (await hands(how)).of(name)), surface = new Lay(lay.P, lay.I, lay.K, b);
  const left = -45, top = -48, W = 820, H = 960;
  const heights = new Int16Array(W * H), blocked = new Uint8Array(W * H), kind = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) {
    const [u, v] = at(left + (i % W) * .1, top + Math.floor(i / W) * .1);
    const k = surface.find(u, v);
    heights[i] = k >= 0 ? Math.round(surface.y * 100) : -9999;
    kind[i] = k >= 0 ? surface.k : 255;
  }
  for (let i = 1 + W; i < W * H - W - 1; i++) {
    const h = heights[i];
    const rise = Math.max(abs(h - heights[i + 1]), abs(h - heights[i - 1]), abs(h - heights[i + W]), abs(h - heights[i - W]));
    if (rise <= 23 && h > 0) continue;
    for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) blocked[i + j * W + k] = 1;
  }
  const index = (x, z) => Math.round((x - left) * 10) + W * Math.round((z - top) * 10);
  function clear(a, b = a) {
    if (!free(a, b)) return false;
    const dx = b[0] - a[0], dz = b[1] - a[1], n = Math.ceil(hypot(dx, dz) / .1) || 1;
    for (let k = 0; k <= n; k++) {
      const x = a[0] + dx * k / n, z = a[1] + dz * k / n;
      if (x < -36.3 || x > 29.2 || z < -41.5 || z > 38.5) continue;
      if (blocked[index(x, z)]) return false;
    }
    return true;
  }
  return { clear, kind: (x, z) => kind[index(x, z)] };
}

// Visibility graph for the corners of the furniture, the landings and the
// entrances. A short grid across the two terraces fills the spaces between.
function ways({ clear, kind }) {
  const nodes = [], edges = [], prepared = new Map();
  function add(p) {
    const [x, z] = p;
    if (x <= -40.7 || x >= 30.2 || z <= -42.5 || z >= 39 || !clear(p)) return;
    if (nodes.some(q => metres(p, q) < .045)) return;
    nodes.push(p);
    edges.push([]);
  }
  for (const d of things) for (const side of [-1, 1]) for (const end of [-1, 1]) {
    const a = side * (d.w + shoulder + .076), b = end * (d.h + shoulder + .076);
    add([d.x + a * d.c + b * d.s, d.z - a * d.s + b * d.c]);
  }
  for (const p of [
    [-18.1, -19.7], [-21.7, -19.7], [-25, -20.2], [-11.7, -18.5], [18, -13.3], [19.65, -13.4],
    [19.88, -15.4], [22, -13.58], [26, -12.7], [15.3, -8], [14.25, 1], [12.1, 4.17],
    [8.3, 4.17], [5.7, 4.17], [3.07, 4.17], [0, 4.17]
  ]) add(p);
  for (let x = -36; x <= 29; x += 2) for (let z = -40; z <= 38; z += 2) if (kind(x, z) !== 4) add([x, z]);
  for (let x = -34; x <= 26; x += .8) for (const z of [-39.2, -38.75, -37, 36.2, 37.4]) add([x, z]);
  for (const x of [-33.4, -30, -21.3, -15.8, -6.7, 2.8, 11.8, 18.2, 20.2, 25.9]) {
    for (let z = -38; z <= 37; z++) add([x, z]);
  }
  for (let i = 0; i < nodes.length; i++) for (let j = 0; j < i; j++) {
    const d = metres(nodes[i], nodes[j]);
    if (d > 7 || !clear(nodes[i], nodes[j])) continue;
    edges[i].push([j, d]);
    edges[j].push([i, d]);
  }

  // Each chair is used many times. Search once backwards from the chair.
  function solve(end) {
    const key = end[0] + '/' + end[1];
    if (prepared.has(key)) return prepared.get(key);
    const best = new Float64Array(nodes.length).fill(Infinity), to = new Int32Array(nodes.length).fill(-1), open = [];
    for (const [i, p] of nodes.entries()) {
      const d = metres(end, p);
      if (d <= 13 && clear(p, end)) {
        best[i] = d;
        open.push(i);
      }
    }
    while (open.length) {
      let pos = open.length - 1;
      for (let i = 0; i < open.length; i++) if (best[open[i]] < best[open[pos]]) pos = i;
      const k = open[pos];
      open[pos] = open[open.length - 1];
      open.pop();
      for (const [j, c] of edges[k]) {
        const price = best[k] + c + .09;
        if (price + .001 >= best[j]) continue;
        best[j] = price;
        to[j] = k;
        open.push(j);
      }
    }
    const q = { best, to };
    prepared.set(key, q);
    return q;
  }
  return function course(start, end) {
    if (!clear(start) || !clear(end)) return null;
    if (clear(start, end)) return [start, end];
    const { best, to } = solve(end);
    let score = Infinity, k = -1;
    for (const [i, p] of nodes.entries()) {
      const d = metres(start, p);
      if (best[i] + d >= score || d > 20 || !clear(start, p)) continue;
      score = best[i] + d;
      k = i;
    }
    if (k < 0) return null;
    const path = [start], keep = [start];
    for (; k >= 0; k = to[k]) path.push(nodes[k]);
    path.push(end);
    for (let i = 0; i < path.length - 1;) {
      let j = path.length - 1;
      while (j > i + 1 && !clear(path[i], path[j])) j--;
      keep.push(path[j]);
      i = j;
    }
    return keep;
  };
}

// Use the same set of fractions along each person's own walk. A companion
// can turn independently while their clocks still share the street corners.
function stations(paths) {
  const marks = new Set([0, 1]);
  const rows = paths.map(P => {
    let d = 0;
    const L = length(P);
    return P.map((p, i) => {
      if (i) d += metres(P[i - 1], p);
      const t = i === 0 ? 0 : i === P.length - 1 ? 1 : d / (L || 1);
      marks.add(t);
      return { p, t };
    });
  });
  const points = [];
  for (const t of [...marks].sort((a, b) => a - b)) {
    const step = [];
    for (const row of rows) {
      let i = 1;
      while (i < row.length - 1 && row[i].t < t) i++;
      const { p: a, t: u } = row[i - 1], { p: b, t: v } = row[i], r = (t - u) / (v - u || 1);
      step.push(world([a[0] + r * (b[0] - a[0]), a[1] + r * (b[1] - a[1])]));
    }
    if (points.length && step.every((p, i) => metres(p, points.at(-1)[i]) < .02)) {
      if (t === 1) points[points.length - 1] = step;
    } else points.push(step);
  }
  return points;
}

// One player may already be standing beside a chair as their partner
// passes. A short bend keeps the other route out of that standing place.
function between(P, stop, clear) {
  function dist(a, b) {
    const x = b[0] - a[0], z = b[1] - a[1];
    const u = Math.max(0, Math.min(1, ((stop[0] - a[0]) * x + (stop[1] - a[1]) * z) / (x * x + z * z || 1)));
    return hypot(a[0] + x * u - stop[0], a[1] + z * u - stop[1]);
  }
  let a = -1, b = -1;
  const room = Math.min(.55, metres(P.at(-1), stop) - .055);
  if (room < .35) return P;
  for (let i = 1; i < P.length; i++) if (dist(P[i - 1], P[i]) < room) {
    if (a < 0) a = i - 1;
    b = i;
  }
  if (a < 0) return P;
  const left = P[a], right = P[b];
  const score = (p, q) => dist(p, q) >= room && clear(p, q) ? metres(p, q) : Infinity;
  let best = Infinity, mid = null;
  const A = [], B = [];
  for (const d of [.63, .79, 1.05, 1.32]) for (let j = 0; j < 24; j++) {
    const t = j * PI / 12, m = [stop[0] + d * cos(t), stop[1] + d * sin(t)];
    const u = score(left, m), v = score(m, right);
    if (u + v < best) {
      best = u + v;
      mid = [m];
    }
    if (u < Infinity) A.push([m, u]);
    if (v < Infinity) B.push([m, v]);
  }
  if (!mid) for (const [u, c] of A) for (const [v, d] of B) {
    const cost = c + d + score(u, v);
    if (cost < best) {
      best = cost;
      mid = [u, v];
    }
  }
  return mid ? [...P.slice(0, a + 1), ...mid, ...P.slice(b)] : P;
}

// Work outward from the board until the walk is clear. Compare rejoining
// points along the same sidewalk, so a detour around the garage does not
// double back along the street. Never replace a crossing or a light wait.
export async function approaches(how) {
  const ground = await grades(how), { clear } = ground, course = ways(ground), cm = x => Math.round(x * 100);
  return function build(stream, seg, places, enter) {
    const N = seg.n, index = j => enter ? N - 1 - j : j, rows = [];
    let cut = 1;
    for (const [k, q] of places.entries()) {
      const P = [local([q.x, q.z])];
      rows.push(P);
      if (!clear(P[0])) return null;
      for (let j = 1; j < N && j < 32; j++) {
        const i = index(j), p = local(stream.place(seg, k, i, []));
        if (j > 1 && (abs(p[0]) > 45 || abs(p[1]) > 47)) break;
        if (!clear(P[j - 1], p)) cut = Math.max(cut, j);
        P.push(p);
        if (seg.wait[i] || seg.wait[index(j - 1)]) break;
      }
    }
    const end = Math.min(...rows.map(P => P.length - 1));
    let best = Infinity, pick = null;
    for (let j = cut; j <= end; j++) {
      if (seg.wait[index(j - 1)]) break;
      if (j > cut && rows.some(P => P[j][0] < -37.7 || P[j][0] > 30 || P[j][1] < -41.6 || P[j][1] > 41.6)) break;
      const paths = rows.map(P => course(P[j], P[0]));
      if (paths.some(p => p === null)) continue;
      if (paths.length === 2) for (const [k, path] of paths.entries()) paths[k] = between(path, rows[1 - k][0], clear);
      const extra = Math.max(...paths.map((p, k) => length(p) - length(rows[k].slice(0, j + 1))));
      const score = extra + .11 * (j - cut) + .08 * Math.max(...paths.map(p => p.length));
      if (pick && score >= best - .15) continue;
      if (!enter) for (const p of paths) p.reverse();
      const points = stations(paths);
      if (points.length < 2) continue;
      const g = index(j), data = [+enter, places.length, cm(seg.X[g]), cm(seg.Z[g]), points.length];
      for (const step of points) for (const p of step) data.push(cm(p[0]), cm(p[1]));
      best = score;
      pick = data;
      if (j === cut && extra < 3) break;
    }
    return pick;
  };
}

// Add a quarter-metre standing mask for the physical tables and chairs.
// Fixed reservations and walks into them use their own paths. markEdges
// on a later stair fit starts over with the stair masks alone.
export function gameFloor(deck, [mx, mz]) {
  const blocks = deck.blocks.array ?? deck.blocks, bits = deck.noStand.array ?? deck.noStand;
  const x = x0 - 42, z = z0 - 42, size = 84 * 4;
  const ox = (x - mx) * 4, oz = (z - mz) * 4, last = blocks.length - 5;
  const fitted = blocks[last] === ox && blocks[last + 1] === oz;
  const base = fitted ? blocks[last + 4] : 8 * bits.length;
  if (fitted && (blocks[last + 2] !== size || blocks[last + 3] !== size || base + size * size !== bits.length * 8)) {
    throw Error('Unexpected size of the Portsmouth Square standing mask');
  }
  const mask = new Uint8Array((base + size * size) / 8);
  mask.set(bits.subarray(0, base / 8));
  for (const q of things) {
    if (q.k !== 'chair' && q.k !== 'board') continue;
    const [a, b] = at(q.x, q.z);
    const u = Math.floor(4 * (a - x)), v = Math.floor(4 * (b - z));
    if (u < 6 || v < 6 || u >= size - 6 || v >= size - 6) throw Error('Furniture outside the game area');
    // Keep half a metre from a seated player and a shoulder beyond the
    // edge of the board. A quarter-cell diagonal adds just under 18 cm.
    const gap = q.k === 'chair' ? .49 : .40;
    for (let j = v - 6; j <= v + 6; j++) for (let i = u - 6; i <= u + 6; i++) {
      const [px, pz] = local([x + (i + .5) / 4, z + (j + .5) / 4]);
      const dx = px - q.x, dz = pz - q.z;
      if (abs(dx * q.c - dz * q.s) >= q.w + gap || abs(dx * q.s + dz * q.c) >= q.h + gap) continue;
      const k = base + j * size + i;
      mask[k >> 3] |= 1 << (k & 7);
    }
  }
  deck.blocks = fitted ? blocks : Int32Array.from([...blocks, ox, oz, size, size, base]);
  deck.noStand = mask;
}
