// The city's health centre of Chinatown, 1490 Mason Street, by hand. It stands on the east mouth of the Broadway Tunnel: two storeys of tall windows with rounded corners between blank piers of smooth concrete, a roof slab that reaches out over all of it, and over the roadway a dragon of dark scales on a wall of small mosaic.
// Built in 1968 by Clarence Mayhew. The Dragon Relief is by Patti Bowler, 56 feet of bronze and brass, up there since 1970. In November 2023 the Arts Commission voted to take it down for a rebuilding planned from 2025; nothing found says that this has happened, so it stays.
// Learned from photographs, for study only: k2551194 (the east front; its camera fits the outline and the scan to about 10 cm), c68477797 (east and south side), c68477801, c68477813. Roof, stair tower and the porch on Mason Street from the laser scan, solar panels from the aerial of 2022, the doors beside the tower from the drawings in the city's design review of 2024.
// No free picture shows the sides on Mason Street and on the north. That the same windows go round, and the planter in the porch and the letters on the tower, is made up in the manner of the other two sides.
// Plan in the record's own axes: u towards the bay (east), v to the south; heights are metres above the sea. The house begins at 46.50: the beam over the roadway, the piers and the base below belong to the tunnel (src/world/freeways/portals.js). Only on Mason Street, where the sidewalk lies at 46.2, its walls go down to the ground.
import { Kit, MAT, shade, hex } from './kit.js';
import { Site } from './carpentry.js';

const BASE = 46.5, FLOOR = 49.3, SOFFIT = 58.3, TOP = 58.98, CREST = 59.9, HIGH = 62.8; // foot of the house, ledge under the tall windows, underside and top of the roof slab, upstand on the roof, stair tower and penthouse
const E = 22.23, ER = 20.9, S = 11.95, SR = 10.65, SE = 15, N = -9.51, W = -22.4, WR = -21.1, PORCH = -18.6; // planes of the piers and, 1.3 m behind them, of the windows (…R)
const T0 = 4.6, TS = 10.84, TE = -13, TW = -22.6; // the stair tower at the corner of Mason Street
const PITCH = 1.489, HALF = 0.595, ROUND = 0.27, W0 = 49.9, W1 = 53.41, W2 = 57.6; // the windows: distance, half the width, radius of the corners, foot, floor of the upper storey, head
const C = { wall: 'B3A48E', frame: 'CDC3B3', slab: 'E4E0D8', soffit: '91897C', mosaic: 'AF9D80', scale: '535856', metal: '46484B', ledge: 'BDB19E', roof: '7D766C', tower: 'B0A28D' };
const many = (n, f) => Array.from({ length: n }, (_, i) => f(i));

export function health(r, L) {
  const k = new Kit(r, L, C.wall, C.slab), g = k.g, Y = v => k.y(v), o = { k, g, L, Y }; k.wallMat = MAT.STUCCO;
  east(o); south(o); north(o); mason(o); slab(o); roof(o);
  k.pen(MAT.STUCCO, C.soffit); g.ao = 0.5; k.ceiling([[E, N], [E, -8.17], [ER, -8.17], [ER, 8.7], [E, 8.7], [E, S], [SE, S], [SE, SR], [TE, SR], [TE, TS], [WR - 0.3, TS], [WR - 0.3, N]], BASE, C.soffit, MAT.STUCCO); g.ao = 1; return k.done();
}

// ---- the tall windows
// Middles of n units along a wall, the first one s0 from its start.
const row = (n, s0) => many(n, i => s0 + i * PITCH);
// Two storeys of glass in each unit, a dark bar where the upper floor lies.
const tall = (k, at) => at.flatMap(c => [[W0, W1], [W1, W2]].map(([a, b], j) => k.win(c - HALF, c + HALF, a, b, { ny: 2, trim: 0, depth: 0.05, stile: 0.03, bar: 0.017, sashCol: C.metal, revealMat: MAT.STUCCO, revealCol: C.frame, cover: k.R() < 0.08 ? 4 : 0, room: j || k.R() < 0.5 ? 7 : 6 })));
// The slab of concrete each unit is cast in: a flat rim round the opening, its corners rounded inside and, at the head, outside too; a dark joint to the next one.
function rims(o, F, at) {
  const { k, g, L, Y } = o; if (L > 1) return; const m = L ? 2 : 4, out = 0.12, wide = 0.125, y0 = Y(W0), y1 = Y(W2), t = F.t;
  for (const c of at) {
    const P = []; for (const [x, y, from] of [[-1, 1, 180], [1, 1, 90], [1, 0, 0], [-1, 0, -90]]) for (let q = 0; q <= m; q++) { const a = (from - 90 * q / m) * Math.PI / 180, dx = Math.cos(a), dy = Math.sin(a); P.push([c + x * (HALF - ROUND), y ? y1 - ROUND : y0 + ROUND, dx, dy, y ? 1 : 1 / Math.max(Math.abs(dx), Math.abs(dy))]); }
    const pt = (p, w, d) => { const R = ROUND + w, q = w >= wide ? R * p[4] : R; return F.p(p[0] + p[2] * q, p[1] + p[3] * q, d); }, strip = (w0, d0, w1, d1, face) => P.forEach((p, i) => { const q = P[(i + 1) % P.length], ds = p[2] + q[2], dy = p[3] + q[3], l = Math.hypot(ds, dy) || 1, e = [ds / l * face[0], dy / l * face[0], face[1]], a = pt(p, w0, d0), b = pt(q, w0, d0); if (Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 1e-4) return; g.quad(a, b, pt(q, w1, d1), pt(p, w1, d1), [t[0] * e[0] + F.n[0] * e[2], e[1], t[1] * e[0] + F.n[1] * e[2]], [[0, p[1], 2, 2], [0.2, q[1], 2, 2], [0.2, q[1] + 0.1, 2, 2], [0, p[1] + 0.1, 2, 2]]); });
    k.pen(MAT.STUCCO, C.frame); if (L) { g.ao = 0.8; for (const x of [-1, 1]) { const s = c + x * HALF, e = -x; g.quad(F.p(s, y0 + ROUND, 0), F.p(s, y1 - ROUND, 0), F.p(s, y1 - ROUND, out), F.p(s, y0 + ROUND, out), [t[0] * e, 0, t[1] * e]); } g.ao = 1; strip(0, out, wide, out, [0, 1]); continue; }
    g.ao = 0.8; strip(0, 0, 0, out - 0.045, [-1, 0]); g.ao = 1; strip(0, out - 0.045, 0.04, out, [-0.7, 0.7]); strip(0.04, out, wide, out, [0, 1]); g.ao = 0.7; strip(wide, out, wide, 0, [1, 0]); g.ao = 1;
  }
  if (L) return; g.ao = 0.45; k.pen(MAT.STUCCO, shade(hex(C.wall), 0.55)); for (let i = 0; i + 1 < at.length; i++) { const s = (at[i] + at[i + 1]) / 2; F.front(s - 0.026, s + 0.026, y0 - 0.125, y1 - 0.2, 0.004); } g.ao = 1;
}
// A row of them in a wall that stands back behind the piers: the wall itself, the rims, a ledge below and a ledge above.
function windows(o, a, b, at, y0 = FLOOR) {
  const { k, g, L, Y } = o; g.dim = y => Math.min(1, 0.62 + (Y(SOFFIT) - y) * 0.1); /* little sky under the slab */ const F = k.wall(a, b, y0, SOFFIT, tall(k, at), { low: BASE }), box = (y, h, d) => { k.pen(MAT.STUCCO, C.ledge); F.box(0, F.L, Y(y), Y(y + h), 0, d, L > 1 ? 'FTB' : 'FLRTB'); }; rims(o, F, at); box(57.76, 0.13, 0.17); g.dim = null; box(FLOOR, 0.2, 0.22); return F;
}
// The low storey behind the base: bands of glass in dark metal, a post of concrete after every third.
const band = (k, at) => many(at.length / 3, i => k.win(at[i * 3] - 0.66, at[i * 3 + 2] + 0.66, BASE + 0.14, FLOOR - 0.1, { n: 3, trim: 0, depth: 0.09, stile: 0.045, sashCol: C.metal, revealMat: MAT.STUCCO, revealCol: C.wall, cover: [0, 4, 0, 3, 0, 4][i % 6], room: i % 2 ? 7 : 6 }));
// Blank concrete with the joints of its formwork (material.js): every 1.15 m along the wall, every 4.05 m of height.
const BLANK = { mat: MAT.CONCRETE, lap: 46, row: 162, low: BASE };

// ---- the front over the roadway
function east(o) {
  const { k } = o; for (const [a, b] of [[[E, 8.7], [E, S]], [[E, S], [SE, S]], [[SE, S], [SE, SR]], [[ER, 8.7], [E, 8.7]], [[E, N], [E, -8.17]], [[E, -8.17], [ER, -8.17]]]) k.wall(a, b, BASE, SOFFIT, [], BLANK);
  const F = k.wall([ER, -8.17], [ER, 8.7], BASE, FLOOR, [], { mat: MAT.TILE, col: C.mosaic, board: 3, low: BASE }); dragon(o, F); windows(o, [ER, -8.17], [ER, 8.7], row(11, -7.32 + 8.17));
}

// The dragon, traced from k2551194 and turned into metres: x from the southern pier (its head looks that way), heights above the sea. Of every piece the upper and the lower edge, and how it swells: [at its ends, more in its middle].
const DRAGON = [
  [[[0.659, 48.624], [0.908, 48.564], [1.264, 48.809]], [[0.659, 48.61], [0.877, 48.444], [0.941, 48.262], [0.852, 48.078], [0.653, 47.97]], 0.14, 0], [[[0.661, 47.78], [1.233, 47.833]], [[0.657, 47.17], [1.211, 47.158]], 0.14, 0], // the crest behind the head
  [[[1.09, 48.591], [1.264, 48.809], [1.549, 49.032]], [[1.048, 47.237], [1.211, 47.158], [1.482, 46.964]], 0.2, 0.12], [[[1.549, 49.032], [2.037, 49.103], [2.518, 49.039], [2.926, 48.898], [3.256, 48.562]], [[1.527, 48.354], [1.741, 48.541], [2.089, 48.61], [2.32, 48.498], [3.249, 48.36]], 0.2, 0.32], // neck and skull
  [[[2.052, 48.342], [2.32, 48.511], [2.785, 48.801], [3.256, 48.562], [3.38, 48.215], [3.581, 48.133], [3.921, 48.121], [4.146, 47.956]], [[2.049, 48.247], [2.134, 47.903], [2.293, 47.716], [2.879, 47.606], [3.561, 47.597], [4.131, 47.595]], 0.26, 0.4], // the upper jaw
  [[[1.503, 47.611], [2.465, 47.541], [3.421, 47.513], [4.616, 47.547]], [[1.482, 46.964], [1.687, 46.91], [2.17, 46.957], [2.451, 47.139], [2.859, 47.07], [3.538, 46.995], [4.217, 47.041], [4.598, 47.121]], 0.16, 0.26], [[[3.203, 48.972], [3.436, 48.967]], [[3.191, 48.661], [3.42, 48.549]], 0.16, 0], // the lower jaw, a horn
  [[[3.459, 49.222], [3.506, 49.016], [3.747, 48.889], [3.996, 48.977], [4.143, 49.236], [4.235, 49.161]], [[3.433, 48.548], [3.546, 48.27], [3.855, 48.152], [4.062, 48.231], [4.211, 48.556]]], [[[4.235, 49.161], [4.461, 49.049], [4.514, 48.667]], [[4.211, 48.556], [4.312, 48.71], [4.5, 48.332]], 0.14, 0], // cups of scales and the links between them
  [[[4.513, 48.641], [4.751, 48.515], [5.022, 48.521], [5.298, 48.674], [5.444, 48.931], [5.475, 48.727]], [[4.5, 48.332], [4.524, 47.928], [4.716, 47.686], [4.984, 47.627], [5.257, 47.74], [5.446, 48.06]]], [[[5.475, 48.727], [5.703, 48.709], [5.736, 48.239]], [[5.452, 48.193], [5.575, 48.251], [5.724, 47.972]], 0.14, 0],
  [[[5.736, 48.239], [5.872, 47.988], [6.136, 47.902], [6.473, 47.983], [6.662, 48.328], [6.724, 48.23]], [[5.721, 47.906], [5.769, 47.171], [5.957, 46.919], [6.222, 46.874], [6.496, 47.053], [6.693, 47.568]]], [[[6.725, 48.257], [6.966, 48.278]], [[6.702, 47.753], [6.863, 47.794], [6.937, 47.683]], 0.14, 0],
  [[[6.98, 48.57], [7.088, 48.335], [7.347, 48.209], [7.615, 48.269], [7.78, 48.415], [7.869, 48.607], [7.892, 48.274]], [[6.934, 47.617], [7.103, 47.274], [7.427, 47.158], [7.698, 47.297], [7.855, 47.549]]], [[[7.889, 48.208], [8.151, 48.188]], [[7.857, 47.588], [8.013, 47.801], [8.132, 47.819]], 0.14, 0],
  [[[8.178, 48.716], [8.256, 48.445], [8.473, 48.309], [8.737, 48.341], [8.943, 48.524], [9.018, 48.703], [9.099, 48.511], [9.294, 48.496], [9.362, 49.02], [9.543, 48.741], [9.793, 48.563], [10.057, 48.634], [10.24, 48.883], [10.312, 49.01], [10.38, 48.534], [10.528, 48.492], [10.566, 48.699], [10.695, 48.479], [10.947, 48.367], [11.272, 48.434], [11.436, 48.591], [11.544, 48.687], [11.569, 48.253]], [[8.128, 47.727], [8.149, 46.869], [8.185, 47.064], [8.287, 47.254], [8.465, 47.399], [8.685, 47.356], [8.808, 47.216], [8.892, 47.079], [9.043, 46.976], [9.376, 46.9], [9.897, 46.941], [10.414, 46.969], [10.61, 47.02], [10.711, 47.208], [10.887, 47.365], [11.143, 47.346], [11.388, 47.159], [11.49, 46.957]], 0.16, 0.5], // the body on its two feet
  [[[11.565, 48.188], [11.835, 48.207]], [[11.528, 47.578], [11.643, 47.791], [11.806, 47.739]], 0.14, 0], [[[11.856, 48.545], [11.942, 48.29], [12.217, 48.203], [12.472, 48.209], [12.669, 48.298], [12.768, 48.46], [12.79, 48.16]], [[11.806, 47.739], [11.923, 47.574], [12.034, 47.306], [12.216, 47.163], [12.54, 47.269], [12.733, 47.514]]],
  [[[12.776, 48.185], [13.078, 48.162]], [[12.739, 47.617], [12.886, 47.735], [13.045, 47.658]], 0.14, 0], [[[13.082, 48.227], [13.219, 47.995], [13.464, 47.886], [13.719, 47.931], [13.946, 48.133], [14.063, 48.383]], [[13.047, 47.684], [13.114, 47.356], [13.281, 47.02], [13.524, 46.9], [13.847, 47.043], [13.995, 47.38]]],
  [[[14.013, 48.387], [14.138, 48.559], [14.311, 48.519]], [[13.99, 48.039], [14.146, 48.118], [14.278, 48.043]], 0.14, 0], [[[14.333, 48.842], [14.455, 48.611], [14.698, 48.501], [14.948, 48.507], [15.143, 48.621], [15.31, 48.866]], [[14.278, 48.043], [14.52, 47.74], [14.759, 47.58], [15.018, 47.728], [15.257, 48.121]]],
  [[[15.28, 48.972], [15.429, 49.141], [15.579, 49.141]], [[15.253, 48.586], [15.455, 48.634], [15.534, 48.525]], 0.14, 0], [[[15.583, 49.206], [15.668, 49.005], [15.912, 48.946], [16.162, 48.977], [16.32, 49.106], [16.364, 49.205], [16.384, 48.804]], [[15.534, 48.525], [15.738, 48.251], [15.938, 48.106], [16.234, 48.276], [16.365, 48.548]]],
];
const along = (l, x) => { let i = 0; while (i < l.length - 2 && x > l[i + 1][0]) i++; const [a, b] = [l[i], l[i + 1]], q = Math.max(0, Math.min(1, (x - a[0]) / (b[0] - a[0] || 1))); return a[1] + (b[1] - a[1]) * q; };
function dragon(o, F) {
  const { k, g, L, Y } = o, W = F.L, t = F.t, n = F.n, P = (x, y, d) => F.p(W - x, Y(y), d);
  for (const [top, low, d0 = 0.12, d1 = 0.33] of DRAGON) {
    const a = Math.min(top[0][0], low[0][0]), b = Math.max(top.at(-1)[0], low.at(-1)[0]), m = L ? (L > 1 ? 1 : 4) : Math.max(1, Math.round((b - a) / 0.1)), xs = [...top, ...low].map(p => p[0]).concat(many(m + 1, i => a + (b - a) * i / m)).sort((p, q) => p - q).filter((x, i, l) => !i || x - l[i - 1] > (L ? 0.05 : 0.004)); xs[0] = a; if (b - xs.at(-1) > 0.002) xs.push(b);
    const at = x => { const q = 2 * (x - a) / (b - a) - 1, h = Math.sqrt(Math.max(0, 1 - q * q)); return L > 1 ? d0 : d0 + d1 * h; }, turn = x => { if (!d1 || L > 1) return [n[0], 0, n[1]]; const e = 0.01, k0 = (at(Math.min(b - 0.02, x) + e) - at(Math.max(a + 0.02, x) - e)) / (2 * e), l = Math.hypot(1, k0); return [(n[0] + t[0] * k0) / l, 0, (n[1] + t[1] * k0) / l]; };
    const skin = (x, y, d, N, u) => { const p = P(x, y, d); return g.v(p[0], p[1], p[2], N[0], N[1], N[2], u, p[1], 0, 0); }; k.pen(MAT.SHINGLE, C.scale, k.sd, 5, 7, 6); let run = 0;
    for (let i = 0; i + 1 < xs.length; i++) {
      const [x, z] = [xs[i], xs[i + 1]], [d, e] = [at(x), at(z)], [y0, y1, z0, z1] = [along(low, x), along(top, x), along(low, z), along(top, z)], [A, B] = [turn(x), turn(z)], w = Math.hypot(z - x, e - d), side = (p, q, up) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, c = up * (q[0] - p[0]) / l, s = -up * (q[1] - p[1]) / l; g.quad(P(p[0], p[1], 0), P(q[0], q[1], 0), P(q[0], q[1], e), P(p[0], p[1], d), [-t[0] * s, c, -t[1] * s]); };
      const v = [skin(x, y0, d, A, run), skin(z, z0, e, B, run + w), skin(z, z1, e, B, run + w), skin(x, y1, d, A, run)]; g.tri(v[0], v[1], v[2]); g.tri(v[0], v[2], v[3]); run += w;
      if (L > 1) continue; k.pen(MAT.STUCCO, shade(hex(C.scale), 0.8)); side([x, y1], [z, z1], 1); g.ao = 0.45; side([x, y0], [z, z0], -1); g.ao = 1; k.pen(MAT.SHINGLE, C.scale, k.sd, 5, 7, 6);
    }
    if (L > 1) continue; k.pen(MAT.STUCCO, shade(hex(C.scale), 0.8)); for (const [x, s] of [[a, 1], [b, -1]]) g.quad(P(x, along(low, x), 0), P(x, along(low, x), at(x)), P(x, along(top, x), at(x)), P(x, along(top, x), 0), [t[0] * s, 0, t[1] * s]); // the ends
  }
  if (L > 1) return; const m = L ? 8 : 20, x = 2.524, y = 48.414, R = 0.235, d = 0.68, ring = many(m, i => [x + Math.cos(i / m * 6.2832) * R, y + Math.sin(i / m * 6.2832) * R]); // the eye, a flat disc
  k.pen(MAT.STUCCO, shade(hex(C.scale), 1.18)); g.poly(ring.map(p => P(...p, d)), F.out, () => [0, 0, 1, 1]); k.pen(MAT.STUCCO, shade(hex(C.scale), 0.7)); ring.forEach((p, i) => { const q = ring[(i + 1) % m], a = (i + 0.5) / m * 6.2832; g.quad(P(...p, 0.3), P(...q, 0.3), P(...q, d), P(...p, d), [-t[0] * Math.cos(a), Math.sin(a), -t[1] * Math.cos(a)]); });
}

// ---- the long sides
function south(o) {
  const { k } = o, at = row(18, (SE - TE - 17 * PITCH) / 2); k.wall([SE, SR], [TE, SR], BASE, FLOOR, band(k, at), { low: BASE }); windows(o, [SE, SR], [TE, SR], at);
}
function north(o) {
  const { k } = o, a = [WR, N], b = [E, N], at = row(24, 2.4 + PITCH / 2); k.wall(a, b, BASE, FLOOR, band(k, at), { low: BASE }); windows(o, a, b, at);
}

// ---- Mason Street: a porch below the windows, the stair tower beside it
function mason(o) {
  const { k, g, L, Y } = o, foot = 45.6, d = { low: 46.2 }, blank = { ...BLANK }, FL = BASE + 0.02;
  // the tower, up through the slab; its blank walls carry the name
  k.wall([TE, SR], [TE, TS], BASE, SOFFIT, [], blank); k.wall([TE, TS], [-14, TS], BASE, SOFFIT, [], blank); k.wall([-14, TS], [WR, TS], BASE, HIGH, [], blank); k.wall([WR, TS], [TW, TS], 44.6, HIGH, [], blank); const w = k.wall([TW, TS], [TW, T0], foot, HIGH, [], blank);
  k.wall([TW, T0], [WR, T0], foot, HIGH, [], blank); k.wall([WR, T0], [-14, T0], SOFFIT, HIGH, [], blank); k.wall([-14, T0], [-14, TS], SOFFIT, HIGH, [], blank); k.wall([WR, T0], [PORCH, T0], BASE, FLOOR, [], blank);
  const name = { col: C.metal, on: C.wall, how: 'cut', d: 0.05, track: 0.06 }; k.letters(w, 'CHINATOWN', w.L / 2, 48.92, 0.3, name); k.letters(w, 'PUBLIC HEALTH CENTER', w.L / 2, 48.42, 0.3, name); k.letters(w, '1490 MASON STREET', w.L / 2, 47.98, 0.17, name);
  // the pier at the other end
  k.wall([W, -8.2], [W, N], foot, SOFFIT, [], blank); k.wall([W, N], [WR, N], 45.2, SOFFIT, [], blank); k.wall([WR, -8.2], [W, -8.2], foot, SOFFIT, [], blank); k.wall([PORCH, -8.2], [WR, -8.2], BASE, FLOOR, [], blank);
  windows(o, [WR, T0], [WR, -8.2], row(8, (T0 + 8.2 - 7 * PITCH) / 2));
  // behind the porch: glass from the floor to the ceiling, two pairs of doors
  g.dim = () => 0.7; const unit = (T0 + 8.2) / 8, glass = { trim: 0, depth: 0.08, stile: 0.05, sashCol: C.metal, revealMat: MAT.METAL, revealCol: C.metal, cover: 0, room: 7 }, holes = many(8, i => { const a = i * unit + 0.05, b = (i + 1) * unit - 0.05; return i < 2 ? [k.door(a, b, FL, 48.75, { glass: 1, n: 2, nx: 1, ny: 1, col: C.metal, stile: 0.07, depth: 0.08, revealCol: C.metal }), k.win(a, b, 48.8, FLOOR - 0.12, glass)] : [k.win(a, b, BASE + 0.12, FLOOR - 0.12, { ...glass, ny: 1 })]; }).flat();
  k.wall([PORCH, T0], [PORCH, -8.2], BASE, FLOOR, holes, { ...d, mat: MAT.METAL, col: C.metal }); g.dim = null;
  // floor, one step above the sidewalk, and ceiling with lamps
  const floor = [[TW, T0], [TW, -8.2], [PORCH, -8.2], [PORCH, T0]]; k.pen(MAT.CONCRETE, 'A59D90'); g.quad(...floor.map(([u, v]) => [u, Y(FL), v]), [0, 1, 0], floor.map(([u, v]) => [u, v, 0, 0])); k.face([TW, T0], [TW, -8.2]).front(0, T0 + 8.2, Y(foot), Y(FL), 0);
  g.ao = 0.7; k.ceiling([[WR, T0], [WR, -8.2], [PORCH, -8.2], [PORCH, T0]], FLOOR, C.soffit, MAT.STUCCO); g.ao = 1; if (L > 1) return;
  for (const v of [0.35, -3.95]) k.box(WR + 0.02, v - 0.22, WR + 0.46, v + 0.22, FL, FLOOR, MAT.STUCCO, C.wall, { open: true }); k.pen(MAT.LAMP, 'F2E4C4', 5); for (const v of [2.4, -0.8, -3.0, -6.2]) for (const u of [-20.0]) g.quad([u - 0.13, Y(FLOOR) - 0.012, v - 0.13], [u + 0.13, Y(FLOOR) - 0.012, v - 0.13], [u + 0.13, Y(FLOOR) - 0.012, v + 0.13], [u - 0.13, Y(FLOOR) - 0.012, v + 0.13], [0, -1, 0]);
  // a planter of concrete before the glass at the north end
  k.box(-21.0, -8.1, -19.9, -4.6, FL, 47.2, MAT.STUCCO, C.ledge, { open: true }); const top = Y(47.12); k.pen(MAT.DARK, '3A2F26'); g.quad([-21, top, -8.1], [-19.9, top, -8.1], [-19.9, top, -4.6], [-21, top, -4.6], [0, 1, 0]);
  const G = new Site(k, [-21, -8.1], [0, 1], [1, 0], 3.5, false); for (const [i, x] of [0.45, 1.3, 2.2, 3.05].entries()) G.bush(x, 0.55, 47.08, 0.5, 0.62 + 0.12 * (i % 2), ['4F6337', '5D6E3E', '465B35', '63703F'][i], { n: L ? 60 : 260, size: L ? 0.13 : 0.062, seed: 5 + i });
}

// ---- the roof
function slab(o) {
  const { k, g, L, Y } = o, P = [[22.75, -10.96], [22.75, S], [-16.45, S], [-16.45, TS], [-14, TS], [-14, T0], [-22.9, T0], [-22.65, -10.96]]; k.flat(P, TOP, 0, C.roof); g.ao = 0.75; k.ceiling(P, SOFFIT, C.soffit, MAT.STUCCO); g.ao = 1;
  for (const [i, j] of [[0, 1], [1, 2], [2, 3], [5, 6], [6, 7], [7, 0]]) { const F = k.face(P[i], P[j]); k.pen(MAT.CONCRETE, C.slab, k.sd, 1, 149, 255); F.front(0, F.L, Y(SOFFIT), Y(TOP), 0, (s, y) => [s, y, 3, Y(TOP) - y + 0.4]); k.pen(MAT.METAL, 'C9C8C4'); F.box(-0.01, F.L + 0.01, Y(TOP) - 0.03, Y(TOP) + 0.05, -0.16, 0.015, L > 1 ? 'FT' : 'FLRTB'); }
}
function roof(o) {
  const { k, g, L, Y } = o, wall = (u0, v0, u1, v1, y1, c = C.wall, opt = {}) => k.box(u0, v0, u1, v1, TOP, y1, MAT.STUCCO, c, opt), cap = (u0, v0, u1, v1, y) => { k.pen(MAT.METAL, 'B9B6AF'); const q = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]; for (let i = 0; i < 4; i++) k.face(q[i], q[(i + 1) % 4]).box(-0.03, (i % 2 ? v1 - v0 : u1 - u0) + 0.03, Y(y) - 0.02, Y(y) + 0.06, -0.2, 0.03, L > 1 ? 'FT' : 'FLRTB'); };
  // the upstand over the walls, set back from the edge
  for (const q of [[20.25, -9, 20.5, 10.5], [-14, 10.25, 20.25, 10.5], [-21.5, -9, -21.25, T0], [-21.25, -9, 20.25, -8.75]]) wall(...q, CREST);
  // penthouse and stair tower
  wall(-15.7, -5, -0.5, 8.8, HIGH, C.tower, { open: true }); k.flat([[-15.7, -5], [-0.5, -5], [-0.5, 8.8], [-15.7, 8.8]], HIGH - 0.02, 0, '8A847A'); cap(-15.7, -5, -0.5, 8.8, HIGH);
  k.flat([[TW, T0], [-14, T0], [-14, TS], [TW, TS]], HIGH - 0.02, 0, '8A847A'); cap(TW, T0, -14, TS, HIGH); k.box(-21, 5.3, -19, 9, HIGH, 63.5, MAT.METAL, 'A9A8A2');
  // machines: louvres in the penthouse, a door, fans and pipes
  if (L < 2) { const F = k.face([-0.5, -5], [-0.5, 8.8]), U = k.face([-15.7, -5], [-0.5, -5]); k.pen(MAT.METAL, '6E6F6C'); for (const [f, a] of [[F, 2], [F, 8.4], [U, 3], [U, 9.2]]) { f.box(a, a + 2.8, Y(60.2), Y(62.1), 0, 0.04, 'FLRTB'); if (!L) { k.pen(MAT.DARK, '2C2D2C'); for (let y = 60.32; y < 62; y += 0.16) f.front(a + 0.08, a + 2.72, Y(y), Y(y) + 0.07, 0.043); k.pen(MAT.METAL, '6E6F6C'); } } k.pen(MAT.DOOR, '7A7469'); F.front(6, 6.95, Y(TOP) + 0.05, Y(61.1), 0.02, (s, y) => [s - 6.475, y - Y(60.05), 0.475, 1.05]); }
  for (const [u, v, w, h, c] of [[-4.2, -2.6, 1.3, 0.9, 'C6C6C1'], [-3.6, 2.2, 1.7, 1.1, 'CFCFCB'], [-4.4, 6.4, 1.2, 0.7, '8E5A48'], [-11.4, 3.4, 0.9, 0.6, 'B4B3AE'], [-9.2, -1.2, 0.8, 0.5, 'A9A8A3']]) k.box(u - w / 2, v - w / 2, u + w / 2, v + w / 2, HIGH, HIGH + h, MAT.METAL, c); for (const [u, v] of [[-7, 5.2], [-12.8, 0.4], [2.2, 3.4], [2.6, -5.6], [-18.4, -6]]) k.vent(u, v, u < -0.5 && u > -15.7 ? HIGH : TOP, 0.6, 0.07);
  // two fields of solar panels on a low frame
  for (const u0 of [4.5, 11.7]) { const y = Y(60.1), nu = 4, nv = 13, a = 6.8 / nu, b = 13.3 / nv; k.pen(MAT.METAL, 'A8AAAC'); g.quad([u0, y - 0.05, -6.3], [u0 + 6.8, y - 0.05, -6.3], [u0 + 6.8, y - 0.05, 7], [u0, y - 0.05, 7], [0, -1, 0]); g.quad([u0, y, -6.3], [u0 + 6.8, y, -6.3], [u0 + 6.8, y, 7], [u0, y, 7], [0, 1, 0]); const q = [[u0, -6.3], [u0 + 6.8, -6.3], [u0 + 6.8, 7], [u0, 7]]; if (L < 2) for (let i = 0; i < 4; i++) k.face(q[i], q[(i + 1) % 4]).box(0, i % 2 ? 13.3 : 6.8, y - 0.05, y, 0, 0, 'F');
    k.pen(MAT.PANE, [38, 46, 74]); const cells = (n, m, e) => { for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const s = 6.8 / n, t = 13.3 / m, p = u0 + i * s + e, v = -6.3 + j * t + e; g.quad([p, y + 0.02, v], [p + s - 2 * e, y + 0.02, v], [p + s - 2 * e, y + 0.02, v + t - 2 * e], [p, y + 0.02, v + t - 2 * e], [0, 1, 0]); } }; if (L > 1) cells(1, 1, 0.05); else cells(nu, nv, 0.018); void a; void b;
    if (!L) for (const u of [u0 + 0.4, u0 + 3.4, u0 + 6.4]) for (const v of [-6, -1.7, 2.6, 6.7]) k.pipe([u, TOP, v], [u, 60.04, v], 0.035, 'A8AAAC', 4); }
}

// The table block.js hangs into its own: `traced: 'health'` in known.js.
export const civic = { health };
