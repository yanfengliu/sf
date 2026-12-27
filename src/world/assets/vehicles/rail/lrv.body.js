// Sides of the LRV4 behind the cab: a flat wall in three colours, black window bands that are flush with it, plug doors, wheel arches, the hood over the wall, and everything that is screwed onto it.
import { K, END, Y, side, HOOD, cab, ringAt, outer } from './lrv.shape.js';
import { table, lerp, span, abs, min, max, floor, sheet, surf, weave, pierced, onSkin, rounded, round3, brick, pad, add, rivets, PI } from './shape.js';
import { F, lamp } from './lrv.look.js';
import { seam, fill } from './lrv.front.js';

// Doors: opening, height of the lower edge, leaves as [middle, half width, kind]; kinds: 0 single, 1 and 2 the halves of a double door
export const DOOR = [{ z: [-2.476, -1.364], leaves: [[-1.896, 0.528, 0]] }, { z: [3.418, 4.879], leaves: [[3.783, 0.3635, 1], [4.513, 0.3635, 2]] }];
// Black bands with their panes: [from, to, clear part]
export const PANES = [[-1.142, 0.3135, -1.017, 0.205], [0.3135, 1.759, 0.43, 1.65], [1.759, 3.199, 1.87, 3.08], [5.095, 6.575, 5.21, 6.465]], CLEARY = [1.753, 2.686];
const ARCH = [[-1.147, 0.2], [-1.146, 0.34], [-1.138, 0.469], [-1.102, 0.61], [-1.06, 0.68], [-1.009, 0.731], [-0.95, 0.772], [-0.884, 0.802], [-0.8, 0.818], [-0.688, 0.822], [0.795, 0.822], [0.86, 0.812], [0.913, 0.788], [0.965, 0.75], [1.013, 0.695], [1.05, 0.62], [1.077, 0.538], [1.088, 0.38], [1.093, 0.2]], TAIL = [[5.768, 0.2], [5.785, 0.42], [5.842, 0.622], [5.92, 0.735], [5.99, 0.782], [6.07, 0.803], [6.77, 0.805]];
const PAINT = [[0, Y.red, 'skirt'], [Y.red, Y.band, 'red'], [Y.band, 9, 'white']], steps = (a, b, d) => span(a, b, max(1, Math.ceil((b - a) / d - 1e-6)));
// A rectangle of wall in the colours of its heights
function wall(m, z0, z1, y0, y1, q, { d = 0.42, h = 0.45 } = {}) { const Z = steps(z0, z1, q ? 9 : d); for (const [a, b, k] of PAINT) { const lo = max(a, y0), hi = min(b, y1); if (hi - lo < 1e-3) continue; m.use(F[k]); sheet(m, side, Z, y1 > 2.9 && hi > 2.9 ? [lo, ...(q ? [2.95] : [2.9, 2.98, 3.06]).filter(v => v > lo + 0.01), hi] : steps(lo, hi, q ? 9 : h), { rough: q ? 0 : 0.011 }); } }
// Skirt whose lower edge follows a wheel arch, with the edge turned inwards
function skirt(m, P, top, q) {
  const L = q ? P.filter((_, i) => i % 3 === 0 || i === P.length - 1) : P; m.use(F.skirt); const a = L.map(([z, y]) => onSkin(m, side, z, min(y, top))), b = L.map(([z]) => onSkin(m, side, z, top)); for (let i = 0; i < L.length - 1; i++) { if (L[i + 1][1] < top) m.face(a[i], b[i + 1], a[i + 1]); if (L[i][1] < top) m.face(a[i], b[i], b[i + 1]); }
  if (!q) { m.use(F.slate); const E = L.filter(p => p[1] > 0.21); weave(m, [E.map(([z, y]) => [1.325, y, z]), E.map(([z, y]) => [1.272, y, z])], { out: p => [0, -1, 0] }); }
}
export function sides(m, q, D = {}) {
  m.mirrorX((m, sd) => {
    const [d1, d2] = DOOR.map(d => d.z);
    wall(m, K, d1[0], Y.hem, Y.seam, q); for (const [a, b] of [d1, d2]) { wall(m, a, b, Y.drip, Y.seam, q); wall(m, a, b, Y.hem, 0.3, q); }
    wall(m, d1[1], d2[0], Y.head, Y.seam, q); wall(m, d1[1], d2[0], Y.red, Y.sill, q); wall(m, d2[1], END, Y.head, Y.seam, q); wall(m, d2[1], END, Y.red, Y.sill, q);
    for (const [a, b] of [[d1[1], -1.142], [3.199, d2[0]], [d2[1], 5.095], [6.575, END]]) wall(m, a, b, Y.sill, Y.head, q);
    skirt(m, [[d1[1], Y.hem], [-1.26, Y.hem], ...ARCH, ...steps(1.12, d2[0], q ? 3 : 0.46).map(z => [z, Y.hem])], Y.red, q); skirt(m, [...steps(d2[1], 5.74, 0.45).map(z => [z, Y.hem]), ...TAIL], Y.red, q);
    // window bands
    for (const [a, b, c, d] of PANES) { const L = rounded(d - c, CLEARY[1] - CLEARY[0], 0.055, q ? 1 : 3, [(c + d) / 2, (CLEARY[0] + CLEARY[1]) / 2]); m.use(F.band); pierced(m, side, [a, b], [Y.sill, Y.head], L); m.use(F.pane); fill(m, side, L); }
    // hood over the wall: outside, rolled edge, inside
    const H = q ? HOOD.filter((_, i) => i === 0 || i === 2 || i === 4) : HOOD, Z = q ? [K, END] : [K, -1.3, 0.3, 1.75, 3.19, 4.95, END]; m.use(F.white); weave(m, Z.map(z => H.map(([x, y]) => [x, y, z])), { out: [1, 0.3, 0] }); m.use(F.sheetgrey); weave(m, [Z, Z].map((A, i) => A.map(z => (i ? [1.19, Y.deck, z] : [1.166, 3.38, z]))), { out: [-1, 0.2, 0] });
    m.use(F.line); weave(m, [[1.286, Y.seam], [1.268, 3.16], [1.277, 3.169]].map(([x, y]) => [K, END].map(z => [x, y, z])), { out: [1, 0, 0] });
    // seams of the shell and of the glass
    const line = (z, y0, y1, w, look = F.line) => { m.use(look); seam(m, side, y1 > 3 ? [[z, y0], [z, 2.8], [z, 2.95], [z, y1]] : [[z, y0], [z, y1]], w, { lift: q ? 0.004 : 0.0012 }); };
    line(0.3165, 0.822, Y.sill, 0.011); line(0.3165, Y.sill, Y.head, 0.014, F.rubber); line(0.3165, Y.head, Y.seam, 0.011); line(1.759, Y.sill, Y.head, 0.013, F.rubber); line(3.199, Y.sill, Y.seam, 0.011); line(4.889, Y.hem, Y.head, 0.01); if (!q) { line(-1.36, Y.hem, Y.head, 0.009); line(3.414, Y.hem, Y.head, 0.009);
      m.use(F.line); for (const [a, b] of [[d1[1], d2[0]], [4.889, END]]) for (const y of [Y.sill, Y.head]) seam(m, side, [[a, y], [b, y]], 0.008); seam(m, side, [[1.03, Y.hinge], [3.14, Y.hinge]], 0.009); seam(m, side, [[3.14, 0.697], [3.41, 0.697]], 0.014); seam(m, side, [[4.895, 0.708], [5.9, 0.708]], 0.009);
      for (const z of [0.3165, 3.199]) { m.use(F.line); weave(m, HOOD.slice(0, 5).map(([x, y]) => [-0.0055, 0.0055].map(d => [x + 0.0014, y + 0.0004, z + d])), { out: [1, 0.3, 0] }); } }
    // rubber lips of the frames, bars that keep the rain off the doors
    const [a] = d1, strip = P => weave(m, P.map(([z, x]) => [[x, 0.21, a + z], [x, 2.8, a + z], [x - 0.014, 2.944, a + z]]), { out: [1, 0, 0] }); m.use(F.seal); strip([[0.004, 1.3275], [0.013, 1.33], [0.027, 1.328]]); m.use(F.rubber); strip([[0, 1.325], [0.004, 1.3275]]); strip([[0.027, 1.328], [0.031, 1.318], [0.046, 1.27]]);
    for (const [z0, z1] of [[-2.462, -1.33], [3.345, 4.916]]) { m.use(F.seal); weave(m, [[1.309, 2.931], [1.338, 2.932], [1.34, 2.948], [1.334, 2.96], [1.3, 2.966]].map(([x, y]) => [z0, z1].map(z => [x, y, z])), { out: [1, 0.3, 0] }); m.use(F.line); for (const [z, s] of [[z0, -1], [z1, 1]]) m.polygon([[1.309, 2.931, z], [1.338, 2.932, z], [1.34, 2.948, z], [1.334, 2.96, z], [1.3, 2.966, z]].sort((p, r) => s * (Math.atan2(p[1] - 2.948, p[0] - 1.32) - Math.atan2(r[1] - 2.948, r[0] - 1.32))), [0, 0, s]); }
    if (!q) screwed(m, sd, D);
  });
}
// What is screwed onto the wall. Lamps of the doors glow red while a door is open or about to close; here they are dark
function screwed(m, sd, D) {
  const X = [1, 0, 0], on = (z, y, d = 0) => { const [x] = side(z, y); return [x + d, y, z]; };
  const oval = (z, y, w, h) => { m.at({ p: on(z, y, -0.002), r: [0, 0, -0.1] }, () => { m.use(F.sheetgrey); m.at({ r: [0, PI / 2, 0] }, () => m.extrude(rounded(w, h, h / 2 - 1e-3, 2), 0.012, { bevel: 0.004 })); m.use(F.black); m.quad([0.0125, -0.016, w * 0.28], [0.0125, -0.016, -w * 0.28], [0.0125, 0.016, -w * 0.28], [0.0125, 0.016, w * 0.28], X); m.use(F.steel); rivets(m, [[-0.36, 0.3], [0.36, 0.3], [-0.36, -0.3], [0.36, -0.3], [-0.44, 0], [0.44, 0]].map(([a, b]) => [[0.012, b * h, a * w], X]), 0.0045, 0.002, 4); }); };
  oval(-2.215, 3.033, 0.245, 0.102); oval(3.835, 3.012, 0.235, 0.075);
  for (const [z0, n] of [[-1.94, 2], [4.11, 1]]) for (let i = 0; i < n; i++) { const y = n > 1 ? 3.062 - i * 0.058 : 3.012; m.use(F.sheetgrey); pad(m, 0.035, 0.036, 0.2, { at: on(z0, y, 0.012), bevel: 0.006 }); m.use(i || n < 2 ? F.red : F.lens); m.box(0.006, 0.024, 0.055, { at: on(z0 - 0.055, y, 0.0305) }); }
  // camera under a white hood, loudspeaker behind holes in the hood over the wall
  m.use(F.sheetgrey); pad(m, 0.03, 0.15, 0.24, { at: on(-0.56, 3.0, 0.006), bevel: 0.008 }); m.use(F.pale); weave(m, [[0.055, 0.02], [0.05, 0.085], [0.012, 0.125]].map(([y, x]) => span(0, 1, 6).map(t => { const a = (t - 0.5) * PI; return on(-0.56 + Math.sin(a) * (0.115 - x * 0.12), 3.0 + y, 0.02 + Math.cos(a) * x); })).concat([span(0, 1, 6).map(t => { const a = (t - 0.5) * PI; return on(-0.56 + Math.sin(a) * 0.05, 2.955, 0.03 + Math.cos(a) * 0.06); })]), { out: [1, 0.2, 0] }); m.use(F.dark); round3(m, on(-0.56, 2.957, 0.055), [0.55, -0.83, 0], [[0.042, 0], [0.03, 0.022], [0, 0.03]], 9);
  if (D.holes) { m.use({ ...F.white, decal: D.holes }); const hx = table(HOOD.slice(0, 3).map(([x, y]) => [y, x])); surf(m, (z, y) => [hx(y) + 0.0016, y + 0.0006, z], [-0.262, -0.428], [3.172, 3.233, 3.33]); }
  // buttons for the doors, amber side lamps, reflectors, small hatches, sockets
  for (const z of [-0.33, 2.62, 5.7]) { m.use(F.black); round3(m, on(z, 1.13), X, [[0.04, 0], [0.038, 0.012], [0.029, 0.014]], 10); m.use(F.yellow); round3(m, on(z, 1.13, 0.012), X, [[0.027, 0], [0.022, 0.006], [0, 0.007]], 8); }
  m.use(F.rim); pad(m, 0.014, 0.05, 0.2, { at: on(1.98, 1.128, 0.005), bevel: 0.004 }); m.use(F.amber); pad(m, 0.016, 0.034, 0.165, { at: on(1.982, 1.128, 0.012), bevel: 0.006 });
  m.use(F.line); const frame = (z0, z1, y0, y1, w = 0.004) => { for (const P of [[[z0, y0], [z1, y0]], [[z0, y1], [z1, y1]], [[z0, y0], [z0, y1]], [[z1, y0], [z1, y1]]]) seam(m, side, P, w); }; frame(-0.092, 0.254, 0.978, 1.127); m.box(0.004, 0.01, 0.05, { at: on(0.18, 0.985, 0.001) }); frame(-1.355, -1.249, 1.451, 1.604); m.use(F.steel); round3(m, on(0.225, 1.0), X, [[0.009, 0.001], [0, 0.003]], 8); round3(m, on(-1.3, 1.476), X, [[0.009, 0.001], [0, 0.003]], 8);
  m.use(F.pale); pad(m, 0.01, 0.088, 0.082, { at: on(-1.182, 0.784, 0.002), bevel: 0.003 }); m.use(F.black); m.box(0.004, 0.066, 0.056, { at: on(-1.182, 0.784, 0.0065) });
  m.use(F.steel); rivets(m, [[1.707, 0.248], [3.083, 0.245], [2.25, 0.247], [1.35, 0.247], [5.1, 0.247], [5.6, 0.247], [5.05, 0.7], [5.35, 0.7], [5.65, 0.7]].map(([z, y]) => [on(z, y), X]), 0.012, 0.005, 6); void sd;
}
// Lettering: number over the first window, MUNI below it, an address on the left side of the cab, a round notice on the red ring
export function letters(m, q, D) {
  const put = (s, z0, z1, y0, y1, look, d, S = side, lift = q ? 0.006 : 0.0016) => { if (!d) return; m.use({ ...look, decal: d }); surf(m, (z, y) => { const p = S(z, y); return [s * (p[0] + lift), p[1], p[2]]; }, S === cab ? span(z0, z1, 6) : s > 0 ? [z1, z0] : [z0, z1], [y0, y1]); };
  for (const s of [1, -1]) { for (const c of D.lrvside ?? []) { const z = t => s > 0 ? lerp(-0.975, -1.41, t) : lerp(-1.41, -0.975, t); put(s, s > 0 ? z(c.b) : z(c.a), s > 0 ? z(c.a) : z(c.b), 2.99, 3.108, F.white, c.decal); } put(s, -1.198, -0.678, 1.155, 1.397, F.white, D.muni); } put(-1, -2.955, -2.59, 1.268, 1.342, F.white, D.site, cab, 0.0045); if (!q) put(-1, -2.757, -2.594, 1.084, 1.262, F.white, D.tax, cab, 0.0045);
  if (q || !D.walk) return m; const i0 = 2.5, r = 0.0725, c = -0.026, T = span(c + r, c - r, 6); m.use({ ...F.red, decal: D.walk }); for (const s of [1, -1]) surf(m, (t, i) => { const p = skin(i, t); return [s * (p[0] + 0.0026), p[1], p[2] - 0.0018]; }, s > 0 ? T : [...T].reverse(), [i0 - r / 0.22, i0, i0 + r / 0.22]);
  return m;
}
// t metres from the outer edge of the red ring, rearwards over the flat side of the cab or forwards over the ring
const skin = (i, t) => { const o = outer(i); if (t >= 0) return cab(o[2] + t / 1.16, o[1]); let a = o, s = 0; for (let k = 1; k < 30; k++) { const b = ringAt(i, k * 0.025), d = dist(a, b); if (s + d >= -t) return a.map((v, j) => v + (b[j] - v) * (-t - s) / d); s += d; a = b; } return a; };
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const PARTS = { sides, letters };
void table; void floor; void abs; void surf; void lamp; void lerp;
