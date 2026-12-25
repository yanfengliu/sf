// The ways on foot of one sheet as they are drawn there: every edge of the walking net laid along the free middle of the sidewalk, stair or path, round trees, poles and walls, with the room there is on both sides.
//   const g = await ground('J3')            g.kind(x, z) → one of G      g.room(x, z, 'walk' | 'stair' | 'any') → metres to the nearest thing in the way, or to the edge of what may be walked on (2 at most)
//                                        g.height(x, z) → metres above the sea, NaN where nobody knows
//   const f = lay(walk, g)                  f.edge(e) → { p: [[x, z, half], …], len }, from corner a to corner b      f.at(e, t) → the point of that line at a share t of the edge
import fs from 'node:fs'; import path from 'node:path'; import { ROOT } from '../../data/lib.mjs'; import { unpack } from '../pack.mjs'; import { raster, GROUND } from '../../../src/world/heights.js'; import { distances } from '../../../src/world/clear.js'; import { boxOf } from '../../../src/world/sheets.js'; import { MARGIN } from '../../../src/world/ground/facts.js'; import { KINDS } from '../../../src/world/things/kinds.js'; import { load } from '../../data/index.mjs'; import { WAY } from '../../../src/life/way.js'; import { Decks } from '../freeways/stand.mjs'; import { regional, hands } from '../../lib/hand.mjs'; import { pier } from './pier.mjs'; import { rings } from './doors.mjs'; import { cafe, PARKLET } from '../../../src/world/things/cafe.js';
export const G = { ROAD: 0, WALK: 1, LOT: 2, ISLE: 3, GREEN: 4, APRON: 5, MADE: 6, STAIR: 7, NONE: 255 }, RES = 0.25; const AROUND = 12, hyp = Math.hypot;
const WORLD = path.join(ROOT, 'public/world');
const FROM = { [GROUND.ASPHALT]: G.ROAD, [GROUND.PAINT]: G.ROAD, [GROUND.PATCH]: G.ROAD, [GROUND.COVER]: G.ROAD, [GROUND.WALK]: G.WALK, [GROUND.CURB]: G.WALK, [GROUND.KERB]: G.WALK, [GROUND.PAVE]: G.WALK, [GROUND.TILE]: G.WALK, [GROUND.BRICK]: G.ROAD, [GROUND.DRIVE]: G.APRON, [GROUND.STAIR]: G.STAIR, [GROUND.LOT]: G.LOT, [GROUND.SOIL]: G.GREEN, [GROUND.TERRACE]: G.LOT };
const MAY = { walk: new Set([G.WALK, G.APRON, G.MADE, G.STAIR]), stair: new Set([G.STAIR, G.WALK, G.APRON, G.MADE]), stand: new Set([G.WALK, G.APRON, G.MADE, G.LOT, G.ISLE]) }, HANGS = /head|hung|plate|name|flag|wire/;
// What was built by hand and what the streetcars have for themselves: closed lines round everything solid. The walls and blocks of the regions' landmarks, their garden walls, and the beds of the streetcars where they go down to a tunnel (up to eight metres below the street).
let built = null; const solids = () => built ??= (async () => {
  const out = [], put = (ring, box) => out.push({ ring, box: box ?? [Math.min(...ring.map(p => p[0])), Math.min(...ring.map(p => p[1])), Math.max(...ring.map(p => p[0])), Math.max(...ring.map(p => p[1]))] }), along = (l, thick) => { for (let i = 1; i < l.length; i++) { const [ax, az] = l[i - 1], [bx, bz] = l[i], d = hyp(bx - ax, bz - az); if (d < 0.01) continue; const u = (bx - ax) / d, v = (bz - az) / d, h = Math.max(0.15, thick / 2) /* at least a cell */; put([[ax - u * h - v * h, az - v * h + u * h], [bx + u * h - v * h, bz + v * h + u * h], [bx + u * h + v * h, bz + v * h - u * h], [ax - u * h + v * h, az - v * h - u * h]]); } };
  for (const { value } of await regional('famous')) for (const q of value) for (const r of q.walls ?? []) if (r.length > 2) put(r); for (const w of (await hands()).all.walls) along(w.line, w.thick ?? 0.3);
  const D = new Decks(); for (const r of D.R) if (r?.rail) for (let i = 1; i < r.n; i++) { if ((r.stand[i] & 2) && (r.stand[i - 1] & 2)) continue; const side = (k, f) => { const p = D.L[r.id].at(k * 4), m = r.e[f][k]; return [p.x - p.uz * m, p.z + p.ux * m]; }; put([side(i - 1, 0), side(i, 0), side(i, 1), side(i - 1, 1)]); } for (const r of (await pier()).solid) put(r); return out;
})();
const read = async f => { const p = path.join(WORLD, f); return fs.existsSync(p) ? unpack(fs.readFileSync(p)) : null; };

// Tables outside cafés (data/work/life/tables.json, terraces.mjs): chairs and tables are in the way; the deck of a parklet is a place to stand, as high as the sidewalk behind it.
const TABLES = path.join(ROOT, 'data/work/life/tables.json'), OUT = /^(chair_(bistro|steel|wicker)|cafe_|menu_board|parklet)/; let set = null; export const tables = () => set ??= fs.existsSync(TABLES) ? JSON.parse(fs.readFileSync(TABLES, 'utf8')).places : [];

export async function ground(sheet, { cafes = true } = {}) {
  const B = boxOf(sheet), box = [B[0] - AROUND, B[1] - AROUND, B[2] + AROUND, B[3] + AROUND], W = Math.round((box[2] - box[0]) / RES), H = Math.round((box[3] - box[1]) / RES), kind = new Uint8Array(W * H).fill(G.NONE), solid = new Uint8Array(W * H), high = new Float32Array(W * H).fill(NaN), inside = (x, z) => x > box[0] && x < box[2] && z > box[1] && z < box[3];
  // What every quarter of a metre is: on the finished sheet from its meshes, elsewhere from the facts the page grows the streets from.
  const facts = await read(`sheets/${sheet}/ground.bin`);
  if (facts) { const w = facts[0].data.what.array, nx = Math.round(B[2] - B[0]) + 2 * MARGIN, tall = facts[0].data.h.array, nw = nx / 2, nz = tall.length / nw; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = Math.floor(box[0] + (i + 0.5) * RES - B[0] + MARGIN), z = Math.floor(box[1] + (j + 0.5) * RES - B[1] + MARGIN); if (x >= 0 && z >= 0 && x < nx && z * nx + x < w.length) { kind[j * W + i] = w[z * nx + x] ?? G.NONE; high[j * W + i] = tall[Math.min(nz - 1, z >> 1) * nw + Math.min(nw - 1, x >> 1)]; } } }
  else { const all = (await read('streets.bin')).filter(i => i.kind === 'ground'), g = raster(all, box, RES); for (let o = 0; o < kind.length; o++) { kind[o] = g.c[o] === 255 ? G.NONE : FROM[g.c[o]] ?? G.LOT; if (g.c[o] !== 255) high[o] = g.h[o]; } }
  for (const a of (await hands()).all.areas) if (a.edge && a.box[2] > box[0] && a.box[0] < box[2] && a.box[3] > box[1] && a.box[1] < box[3]) fill(a.ring, (i, j) => { if (i >= 0 && j >= 0 && i < W && j < H && kind[j * W + i] === G.ROAD) kind[j * W + i] = G.ISLE; }, box); // raised by hand, with a stone border
  // Pier 39 stands in the bay: its boards, and a wall wherever they are stepped higher than one climbs.
  const P = await pier(), wall = []; if (P.box[2] > box[0] && P.box[0] < box[2] && P.box[3] > box[1] && P.box[1] < box[3]) { const deck = new Float32Array(W * H).fill(NaN); for (let j = 0, o = 0; j < H; j++) for (let i = 0; i < W; i++, o++) { const y = P.high(box[0] + (i + 0.5) * RES, box[1] + (j + 0.5) * RES); if (y === y) { deck[o] = high[o] = y; kind[o] = G.MADE; } } for (let j = 1, o; j < H - 1; j++) for (let i = 1; i < W - 1; i++) { o = j * W + i; if (deck[o] - Math.min(deck[o - 1], deck[o + 1], deck[o - W], deck[o + W]) > 0.6) wall.push(o); } } for (const o of wall) solid[o] = 1;
  const disc = (x, z, r) => { if (!inside(x, z)) return; const i0 = Math.floor((x - r - box[0]) / RES), i1 = Math.floor((x + r - box[0]) / RES), j0 = Math.floor((z - r - box[1]) / RES), j1 = Math.floor((z + r - box[1]) / RES); for (let j = Math.max(0, j0); j <= Math.min(H - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(W - 1, i1); i++) if (hyp(box[0] + (i + 0.5) * RES - x, box[1] + (j + 0.5) * RES - z) < r + RES * 0.36) solid[j * W + i] = 1; };
  const things = await read('things.bin'); if (things) { const t = things[0], R = t.kinds.map(n => { const k = KINDS.find(q => q.name === n); return !k || HANGS.test(n) || OUT.test(n) ? 0 : Math.min(0.45, Math.max(0.12, k.r)); }), a = t.data.at.array, k = t.data.kind.array; for (let i = 0; i < k.length; i++) if (R[k[i]] && inside(a[i * 2], a[i * 2 + 1])) disc(a[i * 2], a[i * 2 + 1], R[k[i]]); }
  const trees = await read('trees.bin'); if (trees) { const a = trees[0].data.at.array; for (let i = 0; i < a.length; i += 2) if (inside(a[i], a[i + 1])) disc(a[i], a[i + 1], 0.3); }
  if (sheet === 'J3') {
    const [d] = await read('dress.bin'), D = d.list; for (const [n, l] of Object.entries(D.things)) if (!/cart/.test(n)) for (const p of l) disc(p[0], p[2], n === 'bench_wood' ? 0.55 : 0.3);
    for (const s of D.signs) disc(s.p[0], s.p[2], 0.12); for (const l of D.poles) for (const p of l.poles) disc(p[0], p[2], 0.2); const c = (await read('clear.bin'))?.[0]; if (c) occupied(c, (x, z) => disc(x, z, 0.05));
  }
  // The houses as they are drawn; from the map only those that nobody draws as a house (landmarks, kiosks): its outlines are up to two metres off.
  const houses = await load('outlines', { sheet, reach: 20 }), walls = await rings(sheet), put = (ring, f) => fill(ring, (i, j) => { if (i >= 0 && j >= 0 && i < W && j < H) f(j * W + i); }, box); for (const w of walls) put(w.ring, o => { solid[o] = 2; }); const own = solid.slice();
  for (const b of houses) if (b.more?.location !== 'underground') /* stations under the street are no walls */ for (const poly of b.shape ?? []) { const ring = poly[0]; if (!ring || ring.length < 3) continue; let n = 0, m = 0; put(ring, o => { n++; if (own[o] === 2) m++; }); if (!n || m > n * 0.35) continue; walls.push({ ring, x: b.x, z: b.z }); put(ring, o => { solid[o] = 2; }); }
  if (cafes) for (const p of tables()) for (const e of p.entries) {
    if (!inside(e.x, e.z)) continue; if (e.as === 'parklet') { const s = Math.sin(e.turn), c = Math.cos(e.turn), at = (u, v) => [e.x + u * c + v * s, e.z - u * s + v * c], w = PARKLET.long / 2, d = PARKLET.back, [bx, bz] = at(0, d + 0.35), y = high[Math.floor((bz - box[1]) / RES) * W + Math.floor((bx - box[0]) / RES)]; put([at(-w, -PARKLET.deep / 2), at(w, -PARKLET.deep / 2), at(w, d + 0.1), at(-w, d + 0.1)], o => { if (kind[o] === G.ROAD) { kind[o] = G.LOT; high[o] = y; } }); }
    for (const q of cafe(e).parts) if (q.what !== 'parklet' && q.what !== 'parklet_roof') disc(q.x, q.z, q.what === 'cafe_parasol' ? 0.1 : Math.min(0.45, KINDS.find(k => k.name === q.what)?.r ?? 0.3));
  }
  for (const { ring, box: b } of await solids()) if (b[2] > box[0] && b[0] < box[2] && b[3] > box[1] && b[1] < box[3]) fill(ring, (i, j) => { if (i >= 0 && j >= 0 && i < W && j < H && !solid[j * W + i]) solid[j * W + i] = 1; }, box);
  const maps = {}, map = m => maps[m] ??= distances(m === 'any' ? solid : Uint8Array.from(kind, (k, o) => solid[o] || !MAY[m].has(k) ? 1 : 0), W, H, RES);
  const cell = (x, z) => { const i = Math.floor((x - box[0]) / RES), j = Math.floor((z - box[1]) / RES); return i < 0 || j < 0 || i >= W || j >= H ? -1 : j * W + i; };
  return { sheet, box, inner: B, W, H, cells: kind, solid, walls, inside, kind(x, z) { const o = cell(x, z); return o < 0 ? G.NONE : kind[o]; }, height(x, z) { const o = cell(x, z); return o < 0 ? NaN : high[o]; }, room(x, z, m = 'any') { const o = cell(x, z); return o < 0 ? 0 : map(m)[o] / 10; } };
}
// The cells of the clearance map round the crooked block (drawn from the finished scene) that something stands in.
function occupied(it, f) { const b = it.data.bits.array, { box, res, W, H } = it; for (let j = 0, o = 0; j < H; j++) for (let i = 0; i < W; i++, o++) if (b[o >> 3] >> (o & 7) & 1) f(box[0] + (i + 0.5) * res, box[1] + (j + 0.5) * res); }
function fill(r, set, box) {
  let z0 = Infinity, z1 = -Infinity; for (const p of r) { z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
  for (let j = Math.floor((z0 - box[1]) / RES); j <= Math.ceil((z1 - box[1]) / RES); j++) { const z = box[1] + (j + 0.5) * RES, X = []; for (let i = 0; i < r.length; i++) { const [ax, az] = r[i], [bx, bz] = r[(i + 1) % r.length]; if (az > z !== bz > z) X.push(ax + (z - az) / (bz - az) * (bx - ax)); } X.sort((a, b) => a - b); for (let k = 0; k + 1 < X.length; k += 2) for (let i = Math.ceil((X[k] - box[0]) / RES - 0.5); i <= Math.floor((X[k + 1] - box[0]) / RES - 0.5); i++) set(i, j); }
}

const OFF = 4.5, STEP = 0.25, N = Math.round(2 * OFF / STEP) + 1, MID = (N - 1) / 2, mapOf = k => k === WAY.WALK ? 'walk' : k === WAY.STEPS ? 'stair' : 'any', LAID = k => k === WAY.WALK || k === WAY.STEPS || k === WAY.PATH || k === WAY.PLAZA || k === WAY.INDOOR;
// A line of points a metre apart.
function even(p) { if (p.length < 2) p = p.length ? [p[0], p[0]] : [[0, 0], [0, 0]];
  let L = 0; for (let i = 1; i < p.length; i++) L += hyp(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); const n = Math.max(1, Math.round(L)), ds = L / n, out = [[...p[0]]]; let d = 0, i = 1;
  for (let k = 1; k < n; k++) { const at = k * ds; for (;;) { const l = hyp(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if (d + l >= at || i === p.length - 1) { const t = l ? (at - d) / l : 0; out.push([p[i - 1][0] + (p[i][0] - p[i - 1][0]) * t, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * t]); break; } d += l; i++; } } out.push([...p[p.length - 1]]); return out;
}
// The best line beside a given one: room on both sides counts most, then a steady course. fixed: both ends stay.
function thread(p, room, fixed) {
  const n = p.length, own = new Float64Array(n * N), from = new Int16Array(n * N), nor = p.map((_, i) => { const a = p[Math.max(0, i - 2)], b = p[Math.min(n - 1, i + 2)], l = hyp(b[0] - a[0], b[1] - a[1]) || 1; return [(a[1] - b[1]) / l, (b[0] - a[0]) / l]; });
  for (let i = 0; i < n; i++) for (let k = 0; k < N; k++) { const o = (k - MID) * STEP; if (fixed && (i === 0 || i === n - 1)) { own[i * N + k] = k === MID ? 0 : 1e9; continue; } const c = Math.min(1.6, room(p[i][0] + nor[i][0] * o, p[i][1] + nor[i][1] * o)); own[i * N + k] = (c < 0.3 ? 40 - c * 40 : 0) + (1.6 - c) ** 2 + 0.03 * o * o; }
  for (let i = 1; i < n; i++) for (let k = 0; k < N; k++) { let best = Infinity, b = k; for (let j = Math.max(0, k - 2); j <= Math.min(N - 1, k + 2); j++) { const c = own[(i - 1) * N + j] + (k - j) ** 2 * 0.5; if (c < best) { best = c; b = j; } } own[i * N + k] += best; from[i * N + k] = b; }
  let k = 0; for (let j = 1; j < N; j++) if (own[(n - 1) * N + j] < own[(n - 1) * N + k]) k = j; let q = new Array(n); for (let i = n - 1; i >= 0; i--) { const o = (k - MID) * STEP; q[i] = [p[i][0] + nor[i][0] * o, p[i][1] + nor[i][1] * o]; k = from[i * N + k]; }
  for (let r = 0; r < 3; r++) q = q.map((v, i) => i === 0 || i === n - 1 ? v : [(q[i - 1][0] + 2 * v[0] + q[i + 1][0]) / 4, (q[i - 1][1] + 2 * v[1] + q[i + 1][1]) / 4]); return q;
}
export function lay(walk, g) {
  const [x0, z0, x1, z1] = g.box, mine = []; for (let e = 0; e < walk.m; e++) { const a = walk.a[e], b = walk.b[e], X = walk.xz, hit = v => X[v * 2] > x0 + 6 && X[v * 2] < x1 - 6 && X[v * 2 + 1] > z0 + 6 && X[v * 2 + 1] < z1 - 6; if (hit(a) || hit(b)) mine.push(e); }
  const raw = new Map(mine.map(e => [e, even(walk.points(e))])), at = new Map(), ends = new Map(), end = (v, p, w) => { const l = ends.get(v); if (l) l.push([p, w]); else ends.set(v, [[p, w]]); };
  for (const e of mine) { const k = walk.kind[e]; if (!LAID(k)) continue; const m = mapOf(k), q = thread(raw.get(e), (x, z) => g.room(x, z, m), false), w = k === WAY.WALK ? 4 : k === WAY.STEPS ? 2 : 1; end(walk.a[e], q[0], w); end(walk.b[e], q[q.length - 1], w); }
  // Corners go to where their sidewalks meet, onto free ground.
  const moved = v => {
    let r = at.get(v); if (r) return r; const o = [walk.xz[v * 2], walk.xz[v * 2 + 1]], l = ends.get(v); r = o;
    if (l) {
      const top = Math.max(...l.map(q => q[1])), s = l.filter(q => q[1] === top), c = [s.reduce((t, q) => t + q[0][0], 0) / s.length, s.reduce((t, q) => t + q[0][1], 0) / s.length], m = top === 4 ? 'walk' : top === 2 ? 'stair' : 'any'; let best = -Infinity;
      for (let i = -12; i <= 12; i++) for (let j = -12; j <= 12; j++) { const x = c[0] + i * 0.25, z = c[1] + j * 0.25, v2 = Math.min(1.2, g.room(x, z, m)) * 1.5 - hyp(i, j) * 0.12 - hyp(x - o[0], z - o[1]) * 0.05; if (v2 > best) { best = v2; r = [x, z]; } } if (g.room(...r, m) < 0.2) r = o;
    } at.set(v, r); return r;
  };
  const done = new Map(); for (const e of mine) {
    const k = walk.kind[e], p = raw.get(e), n = p.length, A = moved(walk.a[e]), B = moved(walk.b[e]), da = [A[0] - p[0][0], A[1] - p[0][1]], db = [B[0] - p[n - 1][0], B[1] - p[n - 1][1]], reach = LAID(k) ? Math.min(7, n / 2) : n - 1;
    let q = p.map(([x, z], i) => { const u = LAID(k) ? Math.max(0, 1 - i / reach) : 1 - i / (n - 1), v = LAID(k) ? Math.max(0, 1 - (n - 1 - i) / reach) : i / (n - 1); return [x + da[0] * u + db[0] * v, z + da[1] * u + db[1] * v]; }); q[0] = A; q[n - 1] = B; const m = mapOf(k); if (LAID(k) && n > 3) q = thread(q, (x, z) => g.room(x, z, m), true);
    let half = q.map(([x, z]) => Math.max(0.12, Math.min(2.2, LAID(k) ? g.room(x, z, m) - 0.28 : k === WAY.LINK ? 0.3 : 1.1))); half = half.map((v, i) => Math.min(v, half[i - 1] ?? v, half[i + 1] ?? v));
    const keep = slim(q.map((v, i) => [v[0], v[1], half[i]])); let len = 0; for (let i = 1; i < keep.length; i++) len += hyp(keep[i][0] - keep[i - 1][0], keep[i][1] - keep[i - 1][1]); done.set(e, { p: keep, len, kind: k });
  }
  return { edges: mine, edge: e => done.get(e), at(e, t) { const { p, len } = done.get(e); let d = t * len; for (let i = 1; i < p.length; i++) { const l = hyp(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if (d <= l || i === p.length - 1) { const u = l ? Math.min(1, d / l) : 0; return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * u, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * u, p[i - 1][2] + (p[i][2] - p[i - 1][2]) * u, p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]]; } d -= l; } return [...p[0], 1, 0]; } };
}
// Leaves out points that lie on the way between their neighbours, to a hand's breadth in place and room.
function slim(p) { const keep = new Uint8Array(p.length); keep[0] = keep[p.length - 1] = 1; const go = (a, b) => { if (b - a < 2) return; const [ax, az, ah] = p[a], [bx, bz, bh] = p[b], l = hyp(bx - ax, bz - az) || 1; let far = 0.07, at = -1; for (let i = a + 1; i < b; i++) { const t = (i - a) / (b - a), d = Math.max(Math.abs((p[i][0] - ax) * (bz - az) - (p[i][1] - az) * (bx - ax)) / l, Math.abs(p[i][2] - ah - (bh - ah) * t) * 0.4); if (d > far) { far = d; at = i; } } if (at < 0) return; keep[at] = 1; go(a, at); go(at, b); }; go(0, p.length - 1); return p.filter((_, i) => keep[i]); }
