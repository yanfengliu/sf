// The toll plaza of the Golden Gate Bridge, set by hand from the raw scan. The rules of the other stages know roads with lanes, not forty metres of pavement between a movable barrier and eight toll lanes.
// Everything is told in metres along the plaza (u, southwards) and across it (v, to the right of who comes from the bridge); here it becomes edges, painted lines, heights and marks of the two roads and four ramps that meet there.
import { course, ground, lineOf, trim } from './joints.mjs'; import { Points } from './points.mjs'; import { BLOCK, X0, Z0, LOW } from './scan.mjs';
const EVERY = 4, KNOTS = 5, A = [-5030, -705], C = 0.6541, D = 0.7564, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const spot = (u, v) => [A[0] + C * u - D * v, A[1] + D * u + C * v], uv = (x, z) => [(x - A[0]) * C + (z - A[1]) * D, -(x - A[0]) * D + (z - A[1]) * C];
const NORTH = 5, SOUTH = 6, FROM = -3, TO = 304; // the two roads; the stretch where all their lines are told here

// ---- where the two roadways meet: below the movable barrier, then along the edge of the hatched median, then at the fixed barrier
const SEAM = [[0.5, -7.06], [13, -7.5], [25.5, -8.3], [38, -9.4], [50.5, -10.8], [58, -11.75], [67.5, -13.3], [80, -15.1], [92.5, -16.9], [98.75, -17.7], [105, -18.25], [114.4, -18.9], [125, -19.1], [140, -19.1], [165, -19.06], [180, -18.9], [190, -18.4], [200, -17.6], [205, -17], [217, -16.35], [243, -14.05], [253.5, -12.95], [280, -12.45], [300, -12]];
// Left side and right side of each: [u, v]; kind from where on (going south): 0 the neighbour's pavement, 1 a barrier, 4 a kerb. and: between two ramps; last: beyond them.
const EDGES = {
  [NORTH]: [
    { at: [...SEAM, [302, -11.95], [345, -12.05], [370, -12.1], [390, -11.85], [400, -11.7], [415, -11.05], [430, -10.5], [445, -10.55], [455, -11.1], [466, -12.3], [474, -13.2]], kind: [[-99, 0], [301, 1]], to: 474 },
    { at: [[11, -17.6], [22, -17.7], [27, -18.2], [37.9, -20], [54.3, -23.9], [60.7, -25.9], [64.6, -27.6], [72, -28.4], [79.3, -30.1], [87.9, -31.8], [97, -33.7], [102, -34.6], [108, -35.7], [117, -38], [120, -39], [130, -39.6], [160, -39.6], [172.9, -39.4], [177.9, -38.7], [181.4, -37.9], [185.7, -36.9], [190, -36.2], [195.7, -35.9], [202.9, -36], [209.4, -36.7]], and: [[209.6, -30.75], [211.8, -30.5], [238.7, -27.7]], last: [[239.3, -37], [241, -34.7], [243, -32.6], [245.7, -30.8], [252, -28.1], [257.9, -27.1], [262, -26.7], [280.7, -26.7], [304, -25.95]], kind: [[-99, 1], [23, 4], [264, 1]], to: TO }],
  [SOUTH]: [
    { at: [...SEAM, [302, -11.25], [345, -11.35], [370, -11.4], [390, -11.15], [400, -11], [415, -10.35], [430, -9.8], [445, -9.85], [455, -10.1], [465, -10.2], [474, -10.9]], kind: [[-99, 0], [301, 1]], to: 474 },
    { at: [[12, 7.1], [28, 9.9], [38, 11.6], [48, 13.1], [58, 14.75], [67.5, 16.1], [80, 18.2], [88, 19.6], [95, 20.5], [105, 21.4], [112, 21.8], [125, 21.8], [140, 22], [160, 22.1], [173, 22.1], [201.4, 22.1], [205, 22.5], [207, 22.9], [210, 24.75], [212.6, 28.5], [213.6, 32.25], [214.4, 34], [216.4, 37]], and: [[216.6, 20.2], [235.6, 14.6], [238.4, 13.9]], last: [[238.6, 18.5], [242, 16], [248.25, 12.9], [254.5, 11.3], [262, 10.6], [275, 9.9], [289, 9.5], [304, 9.9]], kind: [[-99, 1], [58, 4], [264, 1]], to: TO }],
};
// ---- painted lines: [kind, points, beats [[u, how many], …]]; kinds: 1 solid, 2 dashes, 3 short dashes, 4 dots, 5 close dots, 6 solid yellow
const MEDIAN_N = [[205, -16.6], [217, -16.1], [243, -13.8], [253.5, -12.7], [280, -12.2], [304, -12.3]], MEDIAN_S = [[146, -13.7], [163.75, -13.6], [180, -13.2], [194, -12.2], [210, -10.25], [226.5, -8.25], [242.6, -6.4], [262, -5.3], [280, -5], [304, -4.35]];
const LINES = {
  [NORTH]: [
    [1, MEDIAN_N],
    [2, [[40, -13.1], [42.5, -13.3], [56, -15.1], [70.6, -17.1], [84.6, -19.2], [99, -20.9], [114, -22.1], [130, -22.6], [157, -22.6]], [[42.5, 0], [99.3, 4], [156, 8]]],
    [3, [[157, -22.6], [171.6, -22.6], [186, -22.2], [208, -20.4], [215.4, -19.6], [222.5, -18.9], [229.6, -18.1], [236.8, -17.4], [244, -16.7], [252.5, -16.1], [256, -15.9]], [[164.3, 0], [208, 6], [244, 11]]],
    [2, [[256, -15.9], [264, -15.5], [291, -15.4], [304, -15.45]], [[264, 0], [321.6, 4]]],
    [2, [[5, -13.4], [26, -14.4], [40.5, -16], [55, -17.9], [69.5, -20.1], [84, -22.1], [98, -23.9], [114, -25.2], [135, -25.8], [157, -25.8], [173.7, -25.6], [188, -25.2], [203.6, -24.1], [218, -22.6], [231, -21.3], [245.5, -19.9], [264, -19], [289, -18.5], [304, -18.6]], [[26, 0], [98, 5], [173.7, 10], [231, 14], [289, 18], [333, 21]]],
    [2, [[85, -25.2], [88, -25.6], [102.5, -27.8], [114, -29], [135, -29.4], [157, -29.3], [175, -29.1], [189.5, -28.5], [204, -27.5], [219, -26], [233, -24.5], [247.6, -23.1], [262, -22.2], [277, -22], [304, -21.9]], [[88, 0], [102.5, 1], [175, 6], [319, 16]]],
    [1, [[5, -16.4], [20, -16.9], [27, -17.5], [35.7, -18.9], [44.3, -20.6], [53.6, -22.7], [63.6, -25.3], [70, -26.6], [79.3, -29], [84.3, -30.1], [95, -32.3], [108, -34.6]]],
    [1, [[123, -32.8], [127, -33.7], [130, -34.4], [162.5, -34.4], [170, -32.4]]],
    [1, [[155.7, -32.5], [170, -32.4], [181.4, -33.4], [199.3, -35.1], [205, -35.9], [209, -36.4]]],
    [1, [[210, -30.3], [238.6, -27.3]]],
    [1, [[239.6, -34], [241.4, -32.2], [245, -29.4], [250, -27.2], [255, -26.1], [262, -25.4], [280, -25.2], [304, -25.3]]]],
  [SOUTH]: [
    [1, [[-3, 4.6], [12, 6.6], [28, 9.4], [38, 11.1], [48, 12.6], [58, 14.25], [67.5, 15.6], [80, 17.7], [88, 19.1], [95, 20], [105, 20.9], [113, 21.4]]],
    [2, [[-3, -1.45], [6.1, -0.3], [20.5, 1.55], [35.2, 3.6], [49.6, 5.8], [64, 7.95], [78.4, 10.1], [92.7, 11.45], [97, 11.85]], [[20.5, 0], [92.7, 5]]],
    [1, [[97, 11.85], [105, 12.3], [114.4, 12.75]]],
    [2, [[-3, 1.3], [7.5, 2.7], [19.9, 4.6], [33.9, 6.9], [48.7, 9.25], [63.3, 11.4], [77.7, 13.3], [92, 15.1], [97, 15.8]], [[19.9, 0], [92, 5]]],
    [1, [[97, 15.8], [105, 16.7], [114.4, 17.5]]],
    [2, [[-3, -4.8], [24, -1.3], [49, 2.1], [65.8, 3.7], [78.4, 4], [89, 4.1]], [[6.4, 0], [78.4, 5]]],
    [1, [[89, 4.1], [114.4, 4.2]]],
    [2, [[80, -4.25], [109, -4.25]], [[85.2, 0], [98.2, 1]]],
    [2, [[85, -8.7], [109, -8.6]], [[90, 0], [103, 1]]],
    [4, [[81, -12.6], [114, -13.7]], [[81.4, 0], [109, 6]]],
    [6, [[141, -16.7], [205, -16.6]]],
    [6, MEDIAN_S],
    [1, [[146, -8.4], [173, -8.1]]],
    [1, [[146, -4.06], [161.6, -3.75], [163, -3.7]]],
    [2, [[163, -3.7], [173.3, -3.4], [187.9, -3.1], [202.5, -2.9], [216.8, -2.5], [230.8, -2.2], [245, -1.9], [259.4, -1.6], [304, -1.05]], [[173.3, 0], [259.4, 6], [304, 9]]],
    [1, [[146, 4.4], [161.4, 4.2], [163, 4.15]]],
    [2, [[163, 4.15], [170.9, 4], [185.5, 3.75], [199.5, 3.5], [213.7, 3.1], [228, 2.9], [242.5, 2.6], [256.7, 2.4], [304, 2.25]], [[170.9, 0], [256.7, 6], [304, 9]]],
    [1, [[146, 12.9], [161, 12.1], [163, 11.95]]],
    [2, [[163, 11.95], [172.7, 11.3], [187.3, 10.4], [201.4, 9.6], [214.2, 8.75], [228, 7.9], [244.5, 7.1], [258.2, 6.25], [304, 5.6]], [[172.7, 0], [258.2, 6], [304, 9]]],
    [1, [[147.7, 17.75], [158, 17]]],
    [5, [[159, 16.9], [176, 15.75]], [[160.8, 0], [175.4, 4]]],
    [1, [[216.6, 19.8], [235.6, 14.2], [238, 13.6]]],
    [1, [[239, 17.6], [242, 15.5], [248.25, 12.4], [254.5, 10.8], [262, 10.1], [275, 9.3], [289, 8.95], [304, 9]]]],
};
// ---- what else is painted. b: a bar from one line to another [u, v, u, v, metres wide, 1 yellow], its ends run along the road; s: the same with square ends; a: an arrow [which, u, v of its foot, metres long]; w: a word [text, u, v of its middle]; d: the diamond of a carpool lane [u, v]
const upper = course([[141, -16.7], ...MEDIAN_N]), lower = course([...MEDIAN_S, [370, -4], [385, -4.3], [409, -4.8], [433, -5.7]]);
const HATCH = [[144.4, 147.5], [160.6, 163.75], [176, 179], [190.3, 194.4], [205, 210], [221.5, 226.5], [236, 242.6], [252, 258.5], [267.5, 273.75], [282, 290], [297, 304.6], [312.5, 319], [327.5, 335], [342.5, 349.6], [358, 364.6], [372, 378], [387, 393.5]].map(([a, b]) => ['b', a, (a < 302 ? upper(a) : -10.9) + 0.05, b, lower(b), 0.55, 1]);
const MARKS = {
  [SOUTH]: [...HATCH, ['b', 402.5, -10.2, 408, -4.9, 0.5, 1], ['b', 418, -9, 421, -6.2, 0.5, 1], ['b', 100.2, -15, 101.6, -13.4, 0.3, 1], ['b', 108.2, -15.3, 109.6, -13.6, 0.3, 1], ['b', 116.2, -15.6, 117.6, -13.9, 0.3, 1],
    ['s', 97.5, -0.25, 114.2, -0.25, 0.18], ['s', 92, 7.9, 114.2, 8.4, 0.18], ['s', 110, -4.2, 114.2, -4.2, 0.18], ['s', 110, -8.5, 114.2, -8.5, 0.18], ['b', 149.4, -18.8, 149.4, 2.8, 0.2], ['b', 156.5, -13, 156.5, 20, 0.2],
    ['w', 'WIDE', 48, 10.9], ['w', 'LANE', 55.5, 12], ['w', 'WIDE', 101.3, 18.4], ['w', 'LANE', 108.5, 19.1], ['w', '25', 71.5, 14.5], ['w', '25', 72, 10.6], ['w', '25', 116, 15], ['w', '25', 116, 20], ['d', 54.5, 8.4], ['d', 90, 13], ['d', 122, 15.3], ['a', 'ar', 176, 17, 7.3], ['a', 'ar', 202, 15.4, 6.6]],
  [NORTH]: [['a', 'ar', 253, -24.9, 7.3], ['a', 'ml', 170.4, -31.5, 5.4], ['a', 'ml', 151.6, -31.4, 5.2], ['a', 'ml', 129.7, -31.3, 5.2], ['a', 'mr', 465, -13.6, 5.2], ['a', 'mr', 493.5, -16.8, 5.4], ['a', 'mr', 521.7, -21, 5.6], ['b', 160.8, -34.2, 160.8, -32.6, 0.2]],
};
// ---- open pavement between a pair of ramps, as rows from its tip to its base: [u, v at its one side, u, v at the other]
const FIELDS = [
  { road: SOUTH, rows: [[220.9, 36.7, 221, 36.6], [220, 33.3, 221.6, 34.4], [219.1, 30, 223, 30.5], [218.3, 27, 225, 26.8], [217.5, 24, 227.1, 23.2], [216.9, 21.7, 229.5, 19.6], [216.6, 20.4, 232, 16.2], [216.6, 20.2, 238.4, 13.9]] },
  { road: NORTH, rows: [[225.4, -44, 226.5, -44.2], [223.5, -39.9, 227.9, -39.9], [220.8, -36.2, 229.8, -35.8], [217.3, -33.3, 232.5, -32.2], [209.7, -30.75, 238.7, -27.7]] },
];

// ---- the pavement itself: heights from the points on it, one every metre, smoothed; gaps (cars, booths, the roof) are closed from around
const G = { u0: -30, u1: 486, v0: -48, v1: 48 }; let field = null;
function level() {
  if (field) return field; const W = G.u1 - G.u0, H = G.v1 - G.v0, bins = Array.from({ length: W * H }, () => []), P = new Points(40), cs = [[G.u0, G.v0], [G.u0, G.v1], [G.u1, G.v0], [G.u1, G.v1]].map(([u, v]) => spot(u, v)), span = (k, o) => { const a = cs.map(c => Math.floor((c[k] - o) / BLOCK)); return [Math.min(...a), Math.max(...a)]; }, [bx0, bx1] = span(0, X0), [bz0, bz1] = span(1, Z0);
  for (let bx = bx0; bx <= bx1; bx++) for (let bz = bz0; bz <= bz1; bz++) { const b = P.get(bx, bz); if (!b) continue; for (let i = 0; i < b.n; i++) { const w = b.what[i] & 7; if (w !== 1 && w !== 2) continue; const [u, v] = uv(X0 + bx * BLOCK + b.x[i] / 100, Z0 + bz * BLOCK + b.z[i] / 100); if (u < G.u0 || u >= G.u1 || v < G.v0 || v >= G.v1) continue; bins[Math.floor(v - G.v0) * W + Math.floor(u - G.u0)].push(b.y[i] / 100 + LOW); } }
  let F = Float64Array.from(bins, l => { if (l.length < 4) return NaN; l.sort((a, b) => a - b); return l[l.length >> 1]; }); const have = F.reduce((s, v) => s + !Number.isNaN(v), 0);
  const near = (r, fn) => { const o = new Float64Array(F.length); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const l = []; for (let b = Math.max(0, j - r); b <= Math.min(H - 1, j + r); b++) for (let a = Math.max(0, i - r); a <= Math.min(W - 1, i + r); a++) { const v = F[b * W + a]; if (!Number.isNaN(v)) l.push([v, (a - i) ** 2 + (b - j) ** 2]); } o[j * W + i] = l.length ? fn(l) : NaN; } F = o; }, bell = w => l => { let s = 0, t = 0; for (const [v, d] of l) { const g = Math.exp(-d / w); s += v * g; t += g; } return s / t; };
  near(2, l => l.length < 4 ? NaN : l.sort((a, b) => a[0] - b[0])[l.length >> 1][0]); for (let k = 0; k < 40 && F.some(Number.isNaN); k++) { const old = F; near(1, bell(9)); F = F.map((v, i) => Number.isNaN(old[i]) ? v : old[i]); } near(3, bell(5));
  console.log('plaza: pavement seen in', have, 'of', W * H, 'square metres'); return field = (u, v) => { const a = clamp(u - G.u0 - 0.5, 0, W - 1.001), b = clamp(v - G.v0 - 0.5, 0, H - 1.001), i = a | 0, j = b | 0, s = a - i, t = b - j, k = j * W + i; return (F[k] * (1 - s) + F[k + 1] * s) * (1 - t) + (F[k + W] * (1 - s) + F[k + W + 1] * s) * t; };
}
// How far to the right of a road, at one of its stations, a curve v = f(u) runs.
function beside(p, f, l = 0) { const nv = p.uz * D + p.ux * C; for (let k = 0; k < 14; k++) { const [u, v] = uv(p.x - p.uz * l, p.z + p.ux * l), d = (f(u) - v) / nv; l += clamp(d, -20, 20); if (Math.abs(d) < 0.002) break; } return l; }
const stepped = (K, u) => { let v = K[0][1]; for (const [a, b] of K) if (u >= a) v = b; return v; }, piece = (E, u) => !E.and || u < E.and[0][0] - 0.1 ? E.at : u < E.last[0][0] - 0.3 ? E.and : E.last;

// Lines that go on where another one ends become one; what they look like is told station by station.
function joined(list) {
  list.sort((a, b) => a.i0 - b.i0); for (let n = 0; n < list.length; n++) { const a = list[n]; for (;;) { const z = a.i0 + a.l.length - 1, b = list.find(o => o !== a && o.i0 > a.i0 && Math.abs(o.i0 - z) <= 1 && (o.fresh || a.fresh) && Math.abs(o.l[0] - a.l.at(-1)) < 0.6); if (!b) break; const keep = b.i0 - a.i0; for (const k of ['l', 'q']) a[k] = Float64Array.from([...a[k].slice(0, keep), ...b[k]]); a.k = Uint8Array.from([...a.k.slice(0, keep), ...b.k]); a.fresh = a.fresh || b.fresh; list.splice(list.indexOf(b), 1); } } return list;
}

export function plaza(R, soil) {
  const H = level(), gone = [118, 119, 120, 121, 122, 123, 124]; for (const r of R) if (r) r.cuts = r.cuts.filter(c => !gone.includes(c.road)); for (const id of gone) R[id] = null;
  for (const id of [NORTH, SOUTH]) {
    const r = R[id], L = lineOf(r), P = Array.from({ length: r.n }, (_, i) => L.at(i * EVERY)), Q = P.map(p => uv(p.x, p.z)), on = (i, a, b) => Q[i][0] >= a && Q[i][0] <= b && Math.abs(Q[i][1]) < 40; r.fixed = new Uint8Array(r.n);
    for (const f of [0, 1]) { const E = EDGES[id][f], bent = new Map(); for (let i = 0; i < r.n; i++) { if (!on(i, 11, E.to)) continue; const u = Q[i][0], K = piece(E, u); if (!bent.has(K)) bent.set(K, course(K)); const l = beside(P[i], bent.get(K), r.e[f][i]), kind = stepped(E.kind, u); r.e[f][i] = l; r.kind[f][i] = kind; r.who[f][i] = kind ? -1 : NORTH + SOUTH - id; r.tall[f][i] = 0.8; r.open[f][i] = 0; r.fixed[i] = 1; r.ends[f][i] = f ? clamp(r.ends[f][i], l - 0.5, l - 0.3) : clamp(r.ends[f][i], l + 0.3, l + 0.5); } }
    // the lines: what the survey found between the first and the last station gives way
    const inside = Array.from({ length: r.n }, (_, i) => on(i, FROM, TO)), a = inside.indexOf(true), b = inside.lastIndexOf(true), rest = []; for (const l of r.lines) { const z = l.i0 + l.l.length - 1, part = (p, q) => { if (q - p >= 1) rest.push({ ...l, i0: p, l: l.l.slice(p - l.i0, q - l.i0 + 1), k: l.k.slice(p - l.i0, q - l.i0 + 1), q: l.q.slice(p - l.i0, q - l.i0 + 1) }); }; part(l.i0, Math.min(z, a)); part(Math.max(l.i0, b), z); }
    const all = rest; for (const [kind, pts, beats] of LINES[id]) {
      const f = course(pts), u0 = pts[0][0], u1 = pts.at(-1)[0], I = []; for (let i = a; i <= b; i++) if (Q[i][0] > u0 - 1.6 && Q[i][0] < u1 + 1.6) I.push(i); if (I.length < 2) { console.log('plaza: line too short', id, u0, u1); continue; }
      const at = u => { let k = 0; while (k < beats.length - 2 && u > beats[k + 1][0]) k++; const [p, q] = [beats[k], beats[k + 1]]; return p[1] + (u - p[0]) * (q[1] - p[1]) / (q[0] - p[0]); }, back = Q[I.at(-1)][0] < Q[I[0]][0] ? -1 : 1; all.push({ i0: I[0], l: Float64Array.from(I, i => beside(P[i], f)), k: new Uint8Array(I.length).fill(kind), q: Float64Array.from(I, i => beats ? at(Q[i][0]) * back : 0), fresh: true });
    }
    r.lines = joined(all); const by = [...r.lines].sort((p, q) => q.l.length - p.l.length), end = l => l.i0 + l.l.length - 1; for (const l of by) l.slot = -1; for (const l of by) { const taken = new Set(by.filter(o => o.slot >= 0 && o.i0 <= end(l) && end(o) >= l.i0).map(o => o.slot)); let q = 0; while (taken.has(q)) q++; l.slot = q; if (q > 7) console.log('plaza: no place for a line on road', id, 'u', Q[l.i0][0].toFixed(0), 'to', Q[end(l)][0].toFixed(0), 'v', Q[l.i0][1].toFixed(1), l.l[0].toFixed(1)); } r.lines = r.lines.filter(l => l.slot < 8);
    // the outer lines, for what lies beyond them
    for (let i = a; i <= b; i++) { const l = r.lines.filter(q => q.i0 <= i && q.i0 + q.l.length > i).map(q => q.l[i - q.i0]).sort((p, q) => p - q), lo = r.e[0][i] + 0.3, hi = r.e[1][i] - 0.3; r.ends[0][i] = clamp(l.length && l[0] - r.e[0][i] < 3.4 ? l[0] : lo, lo, hi - 1); r.ends[1][i] = clamp(l.length && r.e[1][i] - l.at(-1) < 6 ? l.at(-1) : hi, r.ends[0][i] + 1, hi); }
    heights(r, P, H, i => r.fixed[i] && on(i, 12, TO)); ground(r, a, b, soil);
  }
  // the ramps: what the survey drew of them inside the plaza goes, their tips lie where their kerbs meet
  const cut = (main, ramp, end, u, v, k0, k1) => { const o = R[main], r = R[ramp], c = o.cuts.find(g => g.road === ramp && g.end === end); if (!r || !c) { console.log('plaza: no ramp', ramp); return; } trim(r, k0, k1 ?? r.n - 1); const [x, z] = spot(u, v), [s, l] = lineOf(o).near(x, z); Object.assign(c, { s, l, sure: 2 }); o.cuts.sort((p, q) => p.s - q.s); const L = lineOf(r); heights(r, Array.from({ length: r.n }, (_, i) => L.at(i * EVERY)), H, () => true); };
  cut(NORTH, 128, 0, 239, -27.7, 1); cut(NORTH, 130, 1, 209.5, -30.8, 0); cut(SOUTH, 136, 0, 216.5, 20.2, 8); cut(SOUTH, 135, 1, 238.5, 13.9, 0, 9);
}
function heights(r, P, H, want) { for (let i = 0; i < r.n; i++) { if (!want(i)) continue; const l = [r.e[0][i], r.ends[0][i], (r.ends[0][i] + r.ends[1][i]) / 2, r.ends[1][i], r.e[1][i]], p = P[i], [u, v] = uv(p.x, p.z); if (u < G.u0 + 2 || u > G.u1 - 2 || Math.abs(v) > 47) continue; r.y[i] = H(u, v); for (let j = 0; j < KNOTS; j++) { const q = uv(p.x - p.uz * l[j], p.z + p.ux * l[j]); if (Math.abs(q[1]) < 47) r.h[j][i] = H(...q) - r.y[i]; } } }
// After the streets have said where the ramps end: the sides towards the open pavement are no kerbs. Gives the fields and the marks for the recipe, and where the pavement is a slab of concrete: [road, first and last station].
export function paved(R) {
  const H = level(); for (const [id, f, to] of [[128, 0, 14], [130, 0, -16], [135, 0, 1e9], [136, 0, 9]]) { const r = R[id]; if (!r) continue; const L = lineOf(r); for (let i = 0; i < r.n; i++) { const s = i * EVERY; if (to < 0 ? s < (r.n - 1) * EVERY + to : s > to) continue; const p = L.at(s), [u, v] = uv(p.x, p.z); if (Math.abs(v) > 45 || u < 0) continue; r.kind[f][i] = 0; } }
  const r2 = v => Math.round(v * 100) / 100, fields = FIELDS.map(F => ({ road: F.road, rows: F.rows.map(([a, b, c, d]) => { const m = Math.hypot(c - a, d - b) || 1, e = 0.3 / m, p = [a - (c - a) * e, b - (d - b) * e], q = [c + (c - a) * e, d + (d - b) * e]; return [p, q].flatMap(([u, v]) => { const [x, z] = spot(u, v); return [r2(x), r2(H(u, v) - 0.015), r2(z)]; }); }) }));
  const marks = []; for (const id of [NORTH, SOUTH]) { const L = lineOf(R[id]), at = (u, v) => L.near(...spot(u, v)).slice(0, 2).map(r2); for (const [k, ...m] of MARKS[id]) { if (k === 'b' || k === 's') marks.push([id, k, ...at(m[0], m[1]), ...at(m[2], m[3]), m[4], m[5] ?? 0]); else if (k === 'a') marks.push([id, k, m[0], ...at(m[1], m[2]), m[3]]); else if (k === 'w') marks.push([id, k, m[0], ...at(m[1], m[2])]); else marks.push([id, k, ...at(m[0], m[1])]); } }
  const slabs = [[SOUTH, 114.3, 156.5]].map(([id, u0, u1]) => { const L = lineOf(R[id]), at = u => L.near(...spot(u, 0))[0]; return [id, Math.ceil(at(u0) / EVERY), Math.floor(at(u1) / EVERY)]; });
  return { fields, marks, slabs };
}
