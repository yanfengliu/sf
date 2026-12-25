// Spoked wheel, axle along x, used in front and at the back: tyre, rim, crossed spokes with their nipples, hub, brake disc on the left, valve and the reflector between the spokes.
import { Buf, box, face, mixd, rod, spin, tube } from './tools.js';
import { C } from './look.js';
const { PI, cos, sin } = Math;

// R tyre radius, w half its width, rb where the tyre meets the rim, ri inner edge of the rim, xr half the rim's width, n spokes, hub [half length, radius of the flanges, radius between them]
export const CITY = { R: 0.343, w: 0.0178, rb: 0.3140, ri: 0.2925, xr: 0.0122, n: 32, wire: 0.0012, hub: [0.029, 0.0245, 0.0125], disc: 0.080, rim: C.rim, edge: C.rim, spoke: C.wire, shell: C.aluD };
export const RENT = { R: 0.335, w: 0.0262, rb: 0.2880, ri: 0.2560, xr: 0.0170, n: 36, wire: 0.0013, hub: [0.030, 0.0300, 0.0180], disc: 0, rim: C.pink, edge: C.pinkD, spoke: C.wireB, shell: C.black, band: true };

// Closed outline of tyre and rim, [along x, radius], from the left bead over the tread to the right one and back along the rim.
function outline(W, k) {
  const c = W.R - W.w * 1.02, P = [], m = []; const put = (x, r, q) => { P.push([x, r]); m.push(q); };
  const at = (a, q) => put(W.w * sin(a), c + W.w * 1.02 * cos(a), q ?? (Math.abs(a) > 1.05 ? C.wall : C.tyre)); if (W.band && k > 6) { for (const a of [-2.25, -1.95, -1.80]) at(a); at(-1.80, C.band); at(-1.64, C.band); at(-1.64, C.wall); for (const a of [-1.25, -0.85, -0.42, 0, 0.42, 0.85, 1.25, 1.64]) at(a); at(1.64, C.band); at(1.80, C.band); at(1.80, C.wall); at(1.95); at(2.25); } else for (let i = 0; i <= k; i++) at(mixd(-2.25, 2.25, i / k));
  const d = W.rb - W.ri, R = k > 6 ? [[W.xr, W.rb], [W.xr, W.rb], [W.xr * 0.98, W.rb - d * 0.34], [W.xr * 0.86, W.rb - d * 0.62], [W.xr * 0.42, W.ri + d * 0.05], [0, W.ri]] : k > 3 ? [[W.xr, W.rb], [W.xr, W.rb], [W.xr * 0.55, W.ri], [0, W.ri]] : [[0, W.ri]];
  for (const [i, p] of R.entries()) put(p[0], p[1], i === 0 ? C.wall : i < 3 && k > 6 ? W.edge : W.rim); for (let i = R.length - 2; i > 0; i--) put(-R[i][0], R[i][1], i < 3 && k > 6 ? W.edge : W.rim); if (R.length > 1) { put(-R[0][0], R[0][1], C.wall); } P.push(P[0].slice()); m.push(C.wall); return [P, m];
}

// Hole k of the flange on side s and where its spoke meets the rim: three crossings.
const ends = (W, k) => { const s = k % 2 ? 1 : -1, a = k / W.n * 2 * PI, lead = (k >> 1) % 2 ? 1 : -1, h = a + lead * 2 * PI * 3 / (W.n / 2) * 0.985, r = W.hub[1] * 0.90; return { s, a, h, p: [s * (W.hub[0] + lead * 0.0016), sin(h) * r, cos(h) * r], q: [s * 0.0026, sin(a) * (W.ri + 0.002), cos(a) * (W.ri + 0.002)] }; };

export function wheel(W, lod) {
  const b = new Buf(lod ? 1024 : 8192, lod ? 4096 : 24576), seg = lod ? 28 : 64, [P, mats] = outline(W, lod ? 4 : 10); spin(b, P, seg, { mats });
  if (lod) { // the spokes as blades that together cover as much as the wires do
    const n = W.n / 2; b.use(W.spoke, W.spoke === C.wire ? 84 : 128); for (let k = 0; k < n; k++) { const a = k / n * 2 * PI, s = k % 2 ? 1 : -1, h = a + (k % 4 < 2 ? 1.1 : -1.1), r = W.hub[1] * 0.8, c = cos(a), d = sin(a), e = 0.0024, x = s * W.hub[0], id = [[x, sin(h) * r - c * e, cos(h) * r + d * e], [x, sin(h) * r + c * e, cos(h) * r - d * e], [0, d * W.ri + c * e, c * W.ri - d * e], [0, d * W.ri - c * e, c * W.ri + d * e]].map(p => b.v(p[0], p[1], p[2], s, 0, 0)); face(b, id[0], id[1], id[2]); face(b, id[0], id[2], id[3]); }
    b.use(W.shell); spin(b, [[-0.045, 0.0001], [-W.hub[0], W.hub[1]], [0, W.hub[2]], [W.hub[0], W.hub[1]], [0.045, 0.0001]], 7); if (W.disc) { b.use(C.disc); spin(b, [[-0.0385, W.disc * 0.76], [-0.0385, W.disc]], 14); } reflector(b, W, lod); return b;
  }
  const nip = W.n > 32 ? 3 : 4; for (let k = 0; k < W.n; k++) { const { p, q } = ends(W, k), d = [0, 1, 2].map(i => (q[i] - p[i])), l = Math.hypot(...d), at = t => [0, 1, 2].map(i => q[i] - d[i] / l * t); b.use(W.spoke); tube(b, [p, q], W.wire, 3, null, { caps: false }); b.use(C.aluD); tube(b, [at(0.001), at(0.0090)], 0.0019, nip, null, { scale: [1, 0.72] }); }
  const [H, F, w] = W.hub; b.use(W.shell); spin(b, [[-0.0480, 0.0001], [-0.0480, 0.0085], [-0.0480, 0.0085], [-H - 0.006, 0.0115], [-H - 0.0024, F * 0.80], [-H - 0.0020, F], [-H + 0.0016, F], [-H + 0.0030, F * 0.78], [-H * 0.55, w * 1.04], [0, w], [H * 0.55, w * 1.04], [H - 0.0030, F * 0.78], [H - 0.0016, F], [H + 0.0020, F], [H + 0.0024, F * 0.80], [H + 0.006, 0.0115], [0.0480, 0.0085], [0.0480, 0.0085], [0.0480, 0.0001]], 18);
  if (W.disc) disc(b, W.disc); reflector(b, W, lod); const v = 0.055, c = cos(v), s = sin(v), at = r => [0, s * r, c * r]; rod(b, C.black, [at(W.ri + 0.003), at(W.ri - 0.026)], 0.0030, 6); rod(b, C.brass, [at(W.ri - 0.026), at(W.ri - 0.034)], 0.0021, 5); return b;
}
// Steel disc: the ring the pads grip with its rows of holes, slanting arms, carrier.
function disc(b, R) {
  const x = -0.0385, n = 48, r0 = R * 0.775, at = (r, a, u = 0) => [x + u, sin(a) * r, cos(a) * r]; b.use(C.disc); for (const u of [0.0009, -0.0009]) { const id = []; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, q = i % 4 === 0 ? 0.0012 : 0, p = at(R - q, a, u), o = at(r0 + (i % 4 === 2 ? 0.0022 : 0), a, u), g = Math.sign(u); id.push([b.v(...p, g, 0, 0), b.v(...o, g, 0, 0)]); } for (let i = 0; i < n; i++) { const p = id[i], q = id[(i + 1) % n]; face(b, p[0], q[0], q[1]); face(b, p[0], q[1], p[1]); } } spin(b, [[x - 0.0009, R - 0.0002], [x + 0.0009, R - 0.0002]], n);
  for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI, e = a + 0.62; for (const g of [-1, 1]) { const id = [at(0.022, a - 0.20, g * 0.0007), at(0.022, a + 0.20, g * 0.0007), at(r0 + 0.002, e + 0.055, g * 0.0007), at(r0 + 0.002, e - 0.055, g * 0.0007)].map(p => b.v(...p, g, 0, 0)); face(b, id[0], id[1], id[2]); face(b, id[0], id[2], id[3]); } }
  spin(b, [[x - 0.0010, 0.0255], [x + 0.0010, 0.0255], [x + 0.0010, 0.0255], [x + 0.0010, 0.012]], 24); spin(b, [[x - 0.0010, 0.012], [x - 0.0010, 0.0255]], 24); b.use(C.black); spin(b, [[x - 0.0060, 0.0095], [x - 0.0058, 0.0165], [x - 0.0014, 0.0180]], 14);
  b.use(C.hideD); for (let i = 0; i < 24; i++) { const a = i / 24 * 2 * PI + 0.05, r = R * (i % 2 ? 0.945 : 0.850), c = at(r, a); for (const g of [-1, 1]) { const id = []; for (let k = 0; k < 5; k++) { const w = k / 5 * 2 * PI; id.push(b.v(x + g * 0.0013, c[1] + sin(w) * 0.0022, c[2] + cos(w) * 0.0022, g, 0, 0)); } for (let k = 1; k < 4; k++) face(b, id[0], id[k], id[k + 1]); } }
}
// The white one between two spokes that every new bicycle here has to carry.
function reflector(b, W, lod) {
  const a = 2.05, r = W.ri * 0.74, c = [0, sin(a) * r, cos(a) * r], t = new Buf(64, 256); t.use(C.clear); if (lod) box(t, 0, 0, 0, 0.010, 0.022, 0.086); else { box(t, 0, 0, 0, 0.0090, 0.0240, 0.0880, 0.0040, 1); t.use(C.clearD); box(t, 0, 0, 0, 0.0100, 0.0150, 0.0740); t.use(C.clear); box(t, 0, 0, 0, 0.0106, 0.0120, 0.0100); }
  const u = a + PI / 2 - 0.10, y = [sin(u), cos(u)]; b.add(t, [1, 0, 0, c[0], 0, y[1], y[0], c[1], 0, -y[0], y[1], c[2]]);
}
