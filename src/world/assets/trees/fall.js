// Which leaves lie round the foot of a tree and where, and where its roots show. Plain arithmetic, no graphics card: tools/crowntest.mjs reads it as well.
// All follows from the tree and the ground: the same tree always has the same leaves, whoever passes by and whenever. Many lie near the foot and fewer outside, the west wind has carried them a little eastwards. Cars and sweepers clear the roadway: there they lie along the kerb, in heaps with gaps between. Some have come to rest at the foot of a wall, and round old pollards before the edging of a raised bed or the next step.
import { rng } from './util.js';

// Leaves on a square metre under the crown, where nobody has swept for a week. Kinds that are missing here let nothing fall that one could see: needles, scales, fronds.
export const SHED = { ficus: 7, magnolia: 3, plane: 2.6, pittosporum: 7, eucalyptus: 6, olive: 10, lophostemon: 5.5, metrosideros: 8, arbutus: 6, plum: 6, broadleaf: 5.5, privet: 6, bay: 6, bronze: 5.5, narrow: 7, shrub: 3 };
export const MOST = 256; // leaves one tree gets
export const LIES = 0, ROAD = 1, WALL = 2; // what a place is: leaves stay there, cars drive there, nothing can lie there
const GUTTER = 0.36, FOOT = 0.08, LEDGE = 0.3, RISE = 0.07, STEEP = 0.45, BESIDE = 0.35; // share of the leaves that ends along the kerb, at a wall, and before a ledge, which is a rise of so many metres at once; the steepest ground a leaf lies on; metres beside a kerb where the ground is asked for (the map of heights smears the step itself)
const smooth = t => t * t * (3 - 2 * t), hash = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); };
const heaps = (x, z) => { const i = Math.floor(x), k = Math.floor(z), u = smooth(x - i), v = smooth(z - k); return (hash(i, k) * (1 - u) + hash(i + 1, k) * u) * (1 - v) + (hash(i, k + 1) * (1 - u) + hash(i + 1, k + 1) * u) * v; };

// tree: x, z, R (radius of the crown), seed (0 to 1), kind (a key of SHED). ask: height(x, z) of the ground or null, what(x, z).
// put(x, y, z, gx, gz, turn, chance, strip) takes one leaf: gx and gz say how the ground rises, turn (0 to 1) where the tip points, strip: a piece of bark instead of a leaf.
// Written as a generator, so that a page can do it a little at a time: it pauses after every few questions about the ground.
export function* fall({ x, z, R, seed, kind, old = false }, { height, what }, put) {
  const much = SHED[kind]; if (!much) return; const r = rng(1 + Math.floor(seed * 65536) * 7 + Math.floor(Math.abs(x) * 13) + Math.floor(Math.abs(z) * 17)), far = R * 1.35, n = 10, cell = far / n, W = 2 * n + 1, map = new Uint8Array(W * W), at = i => (i - n) * cell; let asked = 0;
  for (let k = 0; k < W; k++) { for (let i = 0; i < W; i++) map[k * W + i] = what(x + at(i), z + at(k)); yield; }
  // Where the kerb and the walls run: between two places of the map of which only one is roadway, or wall.
  const lines = [[], [], []], tall = old ? new Float32Array(W * W) : null; if (old) { for (let k = 0; k < W; k++) { for (let i = 0; i < W; i++) tall[k * W + i] = height(x + at(i), z + at(k)) ?? NaN; yield; } for (let k = 0; k < W; k++) for (let i = 0; i < W; i++) for (const [di, dk] of [[1, 0], [0, 1]]) { if (i + di >= W || k + dk >= W) continue; const d = tall[(k + dk) * W + i + di] - tall[k * W + i], p = [x + at(i), z + at(k)], q = [x + at(i + di), z + at(k + dk)]; if (Math.abs(d) > RISE) lines[2].push(d > 0 ? [p, q] : [q, p]); } } // before a ledge: the lower place first
  for (let k = 0; k < W; k++) for (let i = 0; i < W; i++) for (const [di, dk] of [[1, 0], [0, 1]]) { if (i + di >= W || k + dk >= W) continue; const a = map[k * W + i], b = map[(k + dk) * W + i + di]; if (a === b) continue; for (const [t, s] of [[ROAD, 0], [WALL, 1]]) { if ((a === t) === (b === t) || (t === ROAD && (a === WALL || b === WALL))) continue; const first = s === 0 ? a === t : b === t, p = [x + at(i), z + at(k)], q = [x + at(i + di), z + at(k + dk)]; lines[s].push(first ? [p, q] : [q, p]); } } // the leaf lies on the first side: on the road before the kerb, on the ground before the wall
  const heavy = lines.map(L => { let sum = 0; return L.map(([p]) => { const d = Math.hypot(p[0] - x, p[1] - z) / R; return sum += Math.exp(-d * d) * (0.12 + heaps(p[0] * 0.9, p[1] * 0.9) ** 3); }); });
  const all = Math.min(MOST, Math.round(much * Math.PI * R * R * (0.35 + 1.1 * r()))), side = [lines[0].length ? GUTTER : 0, lines[1].length ? FOOT : 0, lines[2].length ? LEDGE : 0];
  for (let j = 0; j < all; j++) {
    if (j % 12 === 0) yield; const u = r(), t = r(), v = r(), turn = r(), chance = r(), s = u < side[0] ? 0 : u < side[0] + side[1] ? 1 : u < side[0] + side[1] + side[2] ? 2 : 3, strip = kind === 'eucalyptus' && chance < 0.12; let px, pz, ax = 0, az = 0, sx = v < 0.5 ? -1 : 1, sz = r() < 0.5 ? -1 : 1;
    if (s === 2) { // the same with heights: halve the way until only the jump is left
      const L = lines[2], H = heavy[2], w = t * H[H.length - 1]; let a = 0, b = H.length - 1; while (a < b) { const m = (a + b) >> 1; if (H[m] < w) a = m + 1; else b = m; } const [p, q] = L[a], dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz), e = (r() - 0.5) * 0.98, ox = p[0] - dz * e, oz = p[1] + dx * e, h = m => height(ox + dx * m, oz + dz * m) ?? NaN; let lo = 0, hi = 1, hl = h(0), hh = h(1); for (let i = 0; i < 5; i++) { const m = (lo + hi) / 2, y = h(m); if (y - hl > hh - y) { hi = m; hh = y; } else { lo = m; hl = y; } } if (!(hh - hl > RISE * 0.7)) continue;
      const off = lo - (0.11 + 0.32 * v * v) / l; px = ox + dx * off; pz = oz + dz * off; if (what(px, pz) === WALL) continue; ax = -dx / l * BESIDE * 0.5; az = -dz / l * BESIDE * 0.5; if (dx) sx = Math.sign(-dx); if (dz) sz = Math.sign(-dz);
    } else if (s < 2) { // look for the edge between the two places, then lie down beside it
      const L = lines[s], H = heavy[s], w = t * H[H.length - 1]; let a = 0, b = H.length - 1; while (a < b) { const m = (a + b) >> 1; if (H[m] < w) a = m + 1; else b = m; } const [p, q] = L[a], dx = q[0] - p[0], dz = q[1] - p[1], e = (r() - 0.5) * 0.98, ox = -dz * e, oz = dx * e, own = what(p[0] + ox, p[1] + oz); if ((s === 0) !== (own === ROAD) || (s === 1 && own === WALL)) continue;
      let lo = 0, hi = 1; for (let i = 0; i < 6; i++) { const m = (lo + hi) / 2; if ((s === 0) === (what(p[0] + ox + dx * m, p[1] + oz + dz * m) === ROAD) && !(s === 1 && what(p[0] + ox + dx * m, p[1] + oz + dz * m) === WALL)) lo = m; else hi = m; } const l = Math.hypot(dx, dz), off = Math.max(0, lo - (0.03 + 0.30 * v * v) / l); px = p[0] + ox + dx * off; pz = p[1] + oz + dz * off; ax = -dx / l * BESIDE; az = -dz / l * BESIDE; if (dx) sx = Math.sign(-dx); if (dz) sz = Math.sign(-dz);
    } else { const d = far * (strip ? 0.55 : 1) * t ** 0.62, a = v * 2 * Math.PI; px = x + Math.cos(a) * d + R * 0.14 * turn; pz = z + Math.sin(a) * d + R * 0.06 * turn; const w = what(px, pz); if (w === WALL || (w === ROAD && chance > 0.18)) continue; }
    const bx = px + ax, bz = pz + az, y = height(bx, bz); if (y == null) continue; const D = 0.09, rise = (i, k) => { const h = height(bx + i * D, bz + k * D); return h == null ? 9 : (h - y) / D * (i + k); }; let gx = rise(sx, 0), gz = rise(0, sz); if (Math.abs(gx) > STEEP) gx = rise(-sx, 0); if (Math.abs(gz) > STEEP) gz = rise(0, -sz); if (Math.abs(gx) > STEEP || Math.abs(gz) > STEEP) continue;
    put(px, y - gx * ax - gz * az, pz, gx, gz, turn, chance, strip);
  }
}

// Roots that show. In a lawn or a bed the thick ones of an old tree run out from its foot just under the skin of the ground, come up here and there and dive for good before a path or a kerb.
export const ROOTS = 6, STOPS = 10; // roots one tree has at most; places that say how a root runs
const PALMS = new Set(['fan', 'phoenix', 'cordyline']), STRONG = { ficus: 1.35, magnolia: 1.2 };
// tree: x, z, r (radius of the trunk at the ground), seed, kind. ask: height(x, z), soft(x, z): does something grow there?
// put(points) takes one root: STOPS times x, y, z of its middle and its radius there.
// old: the wood made for an old pollard has its broad foot already; its roots leave that foot and dive at once.
export function* creep({ x, z, r, seed, kind, old = false }, { height, soft }, put) {
  if (r < 0.11 || PALMS.has(kind) || !soft(x, z)) return; const g = rng(5 + Math.floor(seed * 65536) * 11 + Math.floor(Math.abs(x) * 19) + Math.floor(Math.abs(z) * 23)), n = 3 + Math.floor(g() * (ROOTS - 2.01)), a0 = g() * 2 * Math.PI, strong = STRONG[kind] ?? 1, foot = height(x, z); if (foot == null) return;
  for (let i = 0; i < n; i++) {
    yield; const big = 0.55 + 0.75 * g(), a = a0 + (i + 0.55 * (g() - 0.5)) / n * 2 * Math.PI, thick = Math.min(0.085, r * 0.26 * big * strong), bend = 1.1 * (g() - 0.5), p1 = g(), p2 = g() * 6.28; const all = old ? r * (2.6 + 1.6 * big) : Math.min(3.4, r * 9 * big * strong), D = 0.1; let long = all;
    // It winds slowly, one way and then the other, never more sharply than thick wood can.
    const way = [[x + Math.cos(a) * 0.75 * r, z + Math.sin(a) * 0.75 * r]], turn = (bend > 0 ? -0.34 : 0.34) * (0.6 + 0.8 * p1), often = 2.7 + 1.5 * p1; for (let d = D / 2; d < all + 0.3; d += D) { const b = a + bend * d / all + turn * Math.sin(d * often), q = way[way.length - 1]; way.push([q[0] + Math.cos(b) * D, q[1] + Math.sin(b) * D]); }
    const at = d => { const k = Math.min(way.length - 2, Math.floor(d / D)), f = d / D - k, q = way[k], w = way[k + 1]; return [q[0] + (w[0] - q[0]) * f, q[1] + (w[1] - q[1]) * f]; };
    for (let d = r; d < long + 0.2; d += 0.25) if (!soft(...at(d))) { long = d - 0.35; break; } if (long < r * 2) continue; // it goes under where the ground is paved
    const P = []; let lost = false; for (let k = 0; k < STOPS; k++) {
      const t = k / (STOPS - 1), [px, pz] = at(t * long), y = height(px, pz); if (y == null || Math.abs(y - foot) > 0.6 * (r + t * long)) { lost = true; break; } const w = thick * (1.12 - 0.80 * t), s = Math.min(1, Math.max(0, (t - 0.05) / 0.5));
      P.push(px, y + thick * (0.12 - 0.50 * s * s * (3 - 2 * s) - 0.75 * Math.max(0, (t - 0.6) / 0.4) ** 1.5 + (old ? 0.1 : 0.54) * Math.sin(t * 10 + p2) * Math.min(1, t * 4) * Math.sqrt(1 - t)) + (k ? 0 : 0.5 * r), pz, k ? w : w * 1.5); // its middle, against the ground: up the trunk at first, then more than half in the ground, now and then all but its back, in the end below it
    } if (!lost) put(P);
  }
}
