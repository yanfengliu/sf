// The room inside an Xcelsior: linings, light strips, two floors with the steps between them, seats, yellow rails, the driver's place.
// Measured with the solved camera of one photograph taken from the rear seats of a Muni bus, checked against a second one of the same model; rows of seats after what both show.
import { Buf, tube, sheet, box, face, drawn, ring, flatFill, label, outline, rect, poly, sub, ccw, mixd, clamp, smooth, hue } from './mesh.js';
import { L, ROOMS, DIM } from './look.js';
import { Y, places } from './plan.js';
import { corners, around } from './shell.js';
import { bend } from './gear.js';
import { spinAt } from './roof.js';

export const IN = 1.235; // inner face of the side walls
const FL = Y.floor, DK = Y.deck, quad = (b, p, n) => { const id = p.map(q => b.v(...q, ...n)); face(b, id[0], id[1], id[2]); face(b, id[0], id[2], id[3]); };
const flatOn = (b, p, n) => { const id = p.map(q => b.v(...q, ...n)); for (let i = 1; i < id.length - 1; i++) face(b, id[0], id[i], id[i + 1]); };

// ---------------------------------------------------------------- light, baked into the brightness: how much of the window bands a surface sees, and how much it gets from the two strips of lamps under the ceiling
function bake(b, v0) {
  const { P, N, S, M } = b, LO = 1.28, HI = 2.32, LX = 1.03, LY = 2.42; for (let i = v0; i < b.nv; i++) {
    if (!ROOMS.has(M[i])) continue; const k = i * 3, x = P[k], y = P[k + 1], l = Math.hypot(N[k], N[k + 1], N[k + 2]) || 1, nx = N[k] / l, ny = N[k + 1] / l, nz = Math.abs(N[k + 2] / l); let e = 0, h = 0;
    for (const s of [1, -1]) {
      const d = Math.max(0.05, IN - s * x), a = Math.atan2(LO - y, d), c = Math.atan2(HI - y, d); e += Math.max(0, 0.5 * (s * (Math.sin(c) - Math.sin(a)) * nx + (Math.cos(a) - Math.cos(c)) * ny)) + nz * (c - a) / (2 * Math.PI);
      const ux = s * LX - x, uy = LY - y, r = Math.max(0.22, Math.hypot(ux, uy)), from = clamp((s * ux * 0.5 + uy * 0.87) / r, 0, 1); h += (Math.max(0, (ux * nx + uy * ny) / r) + 0.35 * nz) / r * (0.15 + 0.85 * from);
    }
    const under = Math.abs(x) > 0.5 ? mixd(0.62, 1, smooth(0.05, 0.42, y - (P[k + 2] > 2.4 ? DK : FL))) : 1; // below the seats
    S[i] = clamp(S[i] * under * (0.28 + 1.70 * e + 1.15 * Math.min(h, 1.5) + 0.75 * Math.max(0, -ny)), 3, 255); b.W[i] = hue(ny > -0.4 ? 0.55 + 0.45 * ny : mixd(0.37, -0.6, (-0.4 - ny) / 0.6));
  }
}

// ---------------------------------------------------------------- linings. Sections run from the middle outwards and down: ceiling, vent slot, cove, light strip, ledge over the windows
const CEIL = [[0, 2.862], [0.300, 2.858], [0.545, 2.838]], SLOT = [[0.545, 2.838, 'trim'], [0.562, 2.813, 'trim'], [0.590, 2.805, 'gap'], [0.614, 2.800, 'trim']], COVE = [[0.614, 2.800], [0.720, 2.757], [0.805, 2.712], [0.885, 2.657], [0.960, 2.580], [1.012, 2.512], [1.036, 2.468]], STRIP = [[0.985, 2.440], [1.000, 2.412], [1.045, 2.396], [1.112, 2.394]], LEDGE = [[1.112, 2.404], [IN, 2.408]];
// a swollen cover joins the two rows of lamps: from the edge line it bulges into the room and back again
const HUMP = [[0.614, 2.800], [0.735, 2.738], [0.850, 2.648], [0.930, 2.530], [0.985, 2.415], [1.055, 2.340], [1.140, 2.312], [IN, 2.314]], EDGE = [[0.614, 2.800], [0.720, 2.757], [0.845, 2.685], [0.960, 2.580], [1.012, 2.512], [1.040, 2.462], [1.112, 2.404], [IN, 2.408]];
const down = (P, h) => P.map((p, i) => { const a = P[Math.max(0, i - 1)], c = P[Math.min(P.length - 1, i + 1)], x = c[0] - a[0], y = c[1] - a[1], l = Math.hypot(x, y) || 1; return [p[0] + y / l * h, p[1] - x / l * h]; }); // towards the room
function linings(b, P, lod) {
  const lo = lod > 0, [z0, z1] = P.room, thin = p => lo ? p.filter((_, i) => i === 0 || i === p.length - 1 || i === p.length >> 1) : p; let spans = [[z0, z1]]; for (const [a, c] of P.humps) spans = spans.flatMap(([p, q]) => c <= p || a >= q ? [[p, q]] : [[p, a], [c, q]]);
  for (const sg of [1, -1]) {
    b.use(L.ceil); drawn(b, thin(CEIL), [z0, z1], { sg, m: L.ceil }); if (!lo) drawn(b, SLOT.map(([x, y, m], i) => [x, y, { trim: L.rim, gap: L.pit }[SLOT[i][2]] ?? m]), [z0, z1], { sg }); else drawn(b, [SLOT[0], SLOT[3]], [z0, z1], { sg, m: L.rim });
    for (const [a, c] of spans) {
      drawn(b, thin(COVE), [a === z0 ? a : a - 0.05, c === z1 ? c : c + 0.05], { sg, m: L.cove, crease: 0.6 }); drawn(b, lo ? [STRIP[0], STRIP[2], STRIP[3]] : STRIP, [a + 0.03, c - 0.03], { sg, m: L.glow, crease: 0.4 }); drawn(b, LEDGE, [a, c], { sg, m: L.cove }); if (lo) continue;
      drawn(b, [[0.968, 2.466], [0.984, 2.439]], [a + 0.03, c - 0.03], { sg, m: L.rim }); for (const [z, n] of [[a + 0.03, -1], [c - 0.03, 1]]) { b.use(L.rim); flatOn(b, [[0.984, 2.452], ...STRIP].map(p => [sg * p[0], p[1], z]), [0, 0, n]); }
      for (const [p, q] of [[[0.846, 2.688], [0.862, 2.677]], [[1.013, 2.514], [1.022, 2.498]]]) { drawn(b, down([p, q], 0.007), [a, c], { sg, m: L.rim }); drawn(b, down([q, [q[0] + (q[0] - p[0]) * 0.6, q[1] + (q[1] - p[1]) * 0.6]], 0.003), [a, c], { sg, m: L.pit }); } // rails that hold the cards
    }
    for (const [a, c] of P.humps) { const K = lo ? [0, 1, 0] : [0, 0.62, 1, 0.62, 0], T = lo ? [0, 0.5, 1] : [0, 0.2, 0.5, 0.8, 1]; b.use(L.hump); sheet(b, K.length, HUMP.length, (i, j) => [sg * mixd(EDGE[j][0], HUMP[j][0], K[i]), mixd(EDGE[j][1], HUMP[j][1], K[i]), mixd(a, c, T[i])], { flip: sg > 0 }); }
    if (!lo) for (const z of P.ribs) if (z > z0 && z < z1) { drawn(b, down(CEIL, 0.002), [z - 0.006, z + 0.006], { sg, m: L.rim }); if (!P.humps.some(([a, c]) => z > a - 0.05 && z < c + 0.05)) drawn(b, down(COVE, 0.002), [z - 0.004, z + 0.004], { sg, m: L.line }); }
  }
  // walls with their windows, framed in aluminium; the pane lies five centimetres further out
  for (const sg of [1, -1]) {
    const S = inner(sg), side = sg > 0 ? P.right : P.left, seg = lo ? 1 : 3, wz0 = sg > 0 && P.front ? -4.24 : P.front ? -5.28 : z0, cut = side.windows.map(w => outline(corners(w), -0.004, seg).map(p => [p[0], p[1], 0])); for (const d of side.doors) if (d.kind !== 'front') cut.push(poly(rect(d.a - 0.012, d.b + 0.012, 0.2, Y.head + 0.012))); for (const a of P.arches) cut.push(ccw(around(-0.046, lo ? 4 : 9, 0.2).map(p => [a + p[0], p[1], 0]))); if (P.steps) cut.push(poly(rect(P.steps.back + 0.03, 9, 0.2, DK - 0.01)));
    b.use(L.side); for (const [a, c] of P.front ? [[wz0, DARK], [DARK, z1]] : [[wz0, z1]]) flatFill(b, S, sub([ccw(poly(rect(a, c, FL, 2.408)))], ...cut), lo ? 9 : 1.4, 9);
    if (!lo) for (const w of side.windows) { const m = w[2] === 'drive' ? L.pit : L.rim; ring(b, S, corners(w), [[-0.020, 0.007, -0.5, 0.86, m], [0.028, 0.006, 0.35, 0.95, m], [0.064, -0.045, 0.9, 0.45, L.pit]], 3); if (w[2] === 'drive') continue; const x = sg * 1.224, a = w[0] + 0.052, c = w[1] - 0.052; b.use(L.rim); quad(b, [[x, 1.934, a], [x, 1.934, c], [x, 2.012, c], [x, 2.012, a]], [-sg, 0, 0]); quad(b, [[x, 2.012, a], [x, 2.012, c], [x + sg * 0.055, 2.012, c], [x + sg * 0.055, 2.012, a]], [0, 1, 0]); quad(b, [[x, 1.934, a], [x, 1.934, c], [x + sg * 0.055, 1.934, c], [x + sg * 0.055, 1.934, a]], [0, -1, 0]); b.use(L.pit); quad(b, [[x - sg * 0.001, 1.966, a], [x - sg * 0.001, 1.966, c], [x - sg * 0.001, 1.971, c], [x - sg * 0.001, 1.971, a]], [-sg, 0, 0]); }
  }
}
// Inner face of a side wall as a chart (z, y).
const DARK = -3.53, inner = sg => ({ frame: () => [0, 0, 1, 0, 1, 0], at: (z, y) => [sg * IN, y, z, -sg, 0, 0] });

// ---------------------------------------------------------------- floors, steps, boxes over the wheels
const slab = (b, x0, x1, y0, y1, z0, z1, m, r = 0) => { b.use(m); box(b, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0), r, 1); };
function floors(b, P, lod, at) {
  const lo = lod > 0, [z0, z1] = P.room, D = P.steps, zf = P.front ? -5.30 : z0, plate = (x0, x1, za, zb, y, nx, nz, m = L.floor) => { b.use(m); sheet(b, nx + 1, nz + 1, (i, j) => [mixd(x0, x1, i / nx), y, mixd(za, zb, j / nz)], { flip: true }); };
  if (!D) { plate(-IN, IN, zf, z1, P.flat ?? FL, lo ? 2 : 4, lo ? 2 : 5); return; }
  const [l0, r0] = D.x, [zl, zr] = D.front, zb = D.back, mid = D.mid, [nl, nr] = D.nose; { const A = P.arches, w = 0.725, r = 0.64, n = lo ? 1 : 2; if (P.front) { const a = A[0]; plate(-IN, IN, zf, a - r, FL, n * 2, 1); plate(-w, w, a - r, DARK, FL, n, 1); plate(-w, w, DARK, a + r, FL, n, 1); plate(-IN, IN, a + r, zl + 0.6, FL, n * 2, n * 2); } else plate(-IN, IN, zf, zl + 0.6, FL, n * 2, n * 2);
  { const a = A.at(-1), q = 0.54; plate(-IN, IN, zb, a - q, DK, n * 2, 1); plate(-w, w, a - q, a + q, DK, n, n); plate(-IN, IN, a + q, z1, DK, n * 2, 1); } } plate(-IN, l0, zl, zb, DK, 2, 1); plate(r0, IN, zr, zb, DK, 2, 1);
  b.use(L.panel); quad(b, [[-IN, FL, zl], [l0, FL, zl], [l0, DK, zl], [-IN, DK, zl]], [0, 0, -1]); quad(b, [[r0, FL, zr], [IN, FL, zr], [IN, DK, zr], [r0, DK, zr]], [0, 0, -1]);
  // two steps: the nose of the lower one runs askew from the left cheek to the right one and sweeps up into it; cheeks, noses and risers are yellow
  const cheek = (x, z, n, s) => { const f = lo ? [[z, DK], [n, mid], [n, FL]] : [[z, DK], [z - (z - n) * 0.08, mid + 0.13], [z - (z - n) * 0.35, mid + 0.055], [n, mid], [n, FL]]; b.use(L.step2); flatOn(b, [[x, DK, zb], ...f.map(([q, y]) => [x, y, q]), [x, FL, zb]], [s, 0, 0]); b.use(L.panel); for (let i = 0; i < f.length - 2; i++) quad(b, [[x, f[i][1], f[i][0]], [x - s * 0.03, f[i][1], f[i][0]], [x - s * 0.03, f[i + 1][1], f[i + 1][0]], [x, f[i + 1][1], f[i + 1][0]]], [0, 0.5, -1]); }; cheek(l0, zl, nl, 1); cheek(r0, zr, nr, -1);
  b.use(L.step2); quad(b, [[l0, mid, zb], [r0, mid, zb], [r0, DK, zb], [l0, DK, zb]], [0, 0, -1]); { const x = r0 - l0, z = nr - nl, l = Math.hypot(x, z); quad(b, [[l0, FL, nl], [r0, FL, nr], [r0, mid, nr], [l0, mid, nl]], [z / l, 0, -x / l]); }
  b.use(L.floor); flatOn(b, [[l0, mid, nl], [r0, mid, nr], [r0, mid, zb], [l0, mid, zb]], [0, 1, 0]); const e = 0.0015, w = 0.052; b.use(L.step2); flatOn(b, [[l0, mid + e, nl], [r0, mid + e, nr], [r0, mid + e, nr + w], [l0, mid + e, nl + w]], [0, 1, 0]); if (!lo) flatOn(b, [[l0, mid + e, nl + w], [l0 + 0.045, mid + e, nl + w], [l0 + 0.045, mid + e, zb], [l0, mid + e, zb]], [0, 1, 0]);
  flatOn(b, [[l0 - w, DK + e, zl], [l0, DK + e, zl], [l0, DK + e, zb], [l0 - w, DK + e, zb + w]], [0, 1, 0]); flatOn(b, [[r0, DK + e, zr], [r0 + w, DK + e, zr], [r0 + w, DK + e, zb + w], [r0, DK + e, zb]], [0, 1, 0]); flatOn(b, [[l0 - w, DK + e, zb + w], [l0, DK + e, zb], [r0, DK + e, zb], [r0 + w, DK + e, zb + w]], [0, 1, 0]);
  if (!lo) for (const [x, sg, z] of [[l0, 1, 2.36], [r0, -1, 2.56]]) { spinAt(b, [x, 0.822, z], [sg, 0, 0], 0.040, 0.010, 8, L.pit); spinAt(b, [x + sg * 0.009, 0.822, z], [sg, 0, 0], 0.024, 0.003, 7, L.glow); }
  if (!lo && at) { b.use(L.card); label(b, { at: (x, y) => [x, y, zb - 0.0012, 0, 0, -1] }, r0 - 0.06, l0 + 0.06, mid + 0.110, mid + 0.165, at('steps')); }
}
function wells(b, P, lod) { // covers over the rear wheels, seen under the side seats: an arch on the aisle side with a metal edge, running back to the wall
  const lo = lod > 0, D = lo ? [-1, -0.6, -0.2, 0.2, 0.6, 1] : [-1, -0.84, -0.62, -0.36, -0.12, 0.12, 0.36, 0.62, 0.84, 1], n = D.length - 1, R = 0.565, H = 0.392; for (const z of P.wells) for (const sg of [1, -1]) { const x = sg * 0.520, A = D.map(d => { const k = Math.abs(d) ** 2.2; return [z + d * R, DK + H * (1 - k), Math.sign(d) * 2.2 * Math.abs(d) ** 1.2 * H, R]; }); b.use(L.floor, 100); flatOn(b, A.map(p => [x, p[1], p[0]]), [-sg, 0, 0]);
    for (const [x0, x1, m] of lo ? [[0.520, IN, L.dusk]] : [[0.516, 0.528, L.steelI], [0.528, IN, L.dusk]]) { b.use(m); const id = A.map(([q, y, a, c]) => [x0, x1].map(v => b.v(sg * v, y, q, 0, c, a))); for (let i = 0; i < n; i++) { face(b, id[i][0], id[i + 1][0], id[i + 1][1]); face(b, id[i][0], id[i + 1][1], id[i][1]); } } }
}

// ---------------------------------------------------------------- seats: a hard blue cushion in a steel edge along the walls; in a dark shell with a grab hoop where they look ahead
// Profile solved from the two mirrored edges of one seat in the photograph: [backwards from the middle of the pan, height over it, half width]
const BACK = [[0.402, 0.470, 0.098], [0.390, 0.448, 0.138], [0.367, 0.370, 0.163], [0.303, 0.247, 0.200], [0.250, 0.110, 0.220], [0.212, -0.012, 0.203]], SHORT = [[0.374, 0.360, 0.152], [0.340, 0.310, 0.172], [0.303, 0.247, 0.196], [0.250, 0.110, 0.215], [0.212, -0.012, 0.203]], PAN = [[0.212, -0.013, 0.203], [0.150, -0.028, 0.222], [-0.067, 0.004, 0.214], [-0.128, -0.002, 0.197], [-0.180, -0.012, 0.150], [-0.210, -0.022, 0.066]];
const HOOP = [[0.206, -0.060, 0.236], [0.216, 0.040, 0.268], [0.213, 0.130, 0.305], [0.192, 0.250, 0.350], [0.169, 0.350, 0.388], [0.163, 0.428, 0.400], [0.136, 0.478, 0.406], [0.080, 0.492, 0.408]], SHELL = [[0.398, 0.360, 0.158], [0.366, 0.250, 0.186], [0.318, 0.110, 0.204], [0.288, -0.040, 0.202], [0.255, -0.130, 0.150], [0.215, -0.172, 0.090]];
const normals = C => C.map((p, i) => { const a = C[Math.max(0, i - 1)], c = C[Math.min(C.length - 1, i + 1)], z = c[0] - a[0], y = c[1] - a[1], l = Math.hypot(z, y); return [y / l, -z / l]; });
function seat(kind, lod, shell = L.shell2) {
  const b = new Buf(256, 1024), row = kind === 'row', B = kind === 'side' ? BACK : SHORT, flat = (p, q) => quad(b, [[-p[2], p[1], p[0]], [p[2], p[1], p[0]], [q[2], q[1], q[0]], [-q[2], q[1], q[0]]], [0, Math.abs(q[0] - p[0]), -Math.abs(p[1] - q[1])]);
  if (lod) { b.use(L.seatT); flat(B[0], B.at(-1)); b.use(L.seatB); flat(PAN[1], PAN[4]); b.use(row ? shell : L.steelI); quad(b, [[-0.155, 0.40, 0.395], [0.155, 0.40, 0.395], [0.20, -0.06, 0.29], [-0.20, -0.06, 0.29]], [0, 0.2, 1]); if (row) { b.use(L.bar); quad(b, [[-0.15, 0.468, 0.40], [0.15, 0.468, 0.40], [0.15, 0.492, 0.41], [-0.15, 0.492, 0.41]], [0, 0, 1]); quad(b, [[-0.15, 0.468, 0.40], [0.15, 0.468, 0.40], [0.15, 0.492, 0.39], [-0.15, 0.492, 0.39]], [0, 0, -1]); } b.use(L.dusk); quad(b, [[-0.2, -0.05, 0.2], [0.2, -0.05, 0.2], [0.17, -0.05, -0.19], [-0.17, -0.05, -0.19]], [0, -1, 0]); return b; }
  const W = [-1, -0.87, 0.87, 1], H = [-0.013, 0, 0, -0.013], lay = (C, m = L.seatB) => { const T = normals(C); b.use(m); sheet(b, 4, C.length, (j, i) => { const [z, y, w] = C[i], [nz, ny] = T[i]; return [W[j] * w, y + ny * H[j], z + nz * H[j]]; }, { flip: true }); return T; };
  // steel edge under the cushion: it follows the outline and shows as a bright line
  const edge = (C, T, i0) => { b.use(L.steelI); for (const g of [1, -1]) { const id = C.slice(i0).map(([z, y, w], i) => { const [nz, ny] = T[i + i0]; return [[w, -0.011], [w + 0.009, -0.017], [w + 0.005, -0.034]].map(([x, h], k) => b.v(g * x, y + ny * h, z + nz * h, g * [0.5, 1, 0.8][k], ny * [0.6, 0, -0.6][k], nz * [0.6, 0, -0.6][k])); }); for (let i = 0; i < id.length - 1; i++) for (const k of [0, 1]) { face(b, id[i][k], id[i + 1][k], id[i + 1][k + 1]); face(b, id[i][k], id[i + 1][k + 1], id[i][k + 1]); } } };
  const tb = lay(B, L.seatT), tp = lay(PAN); edge(PAN, tp, 1); if (!row) edge(B, tb, 1); { b.use(L.steelI); const [z, y, w] = PAN.at(-1); quad(b, [[-w, y - 0.012, z], [w, y - 0.012, z], [w, y - 0.040, z + 0.012], [-w, y - 0.040, z + 0.012]], [0, -0.4, -1]); }
  b.use(L.dusk); flatOn(b, [[-0.205, -0.056, 0.15], [0.205, -0.056, 0.15], [0.19, -0.040, -0.12], [0.066, -0.052, -0.198], [-0.066, -0.052, -0.198], [-0.19, -0.040, -0.12]], [0, -1, 0]);
  if (row) { b.use(shell); sheet(b, 3, SHELL.length, (j, i) => { const [z, y, w] = SHELL[i]; return [(j - 1) * w, y, z + (j === 1 ? 0.016 : 0)]; }, { flip: false }); quad(b, [[-0.155, 0.360, 0.398], [0.155, 0.360, 0.398], [0.152, 0.360, 0.374], [-0.152, 0.360, 0.374]], [0, 1, 0]); b.use(L.bar); tube(b, [...HOOP, ...HOOP.slice().reverse().map(p => [-p[0], p[1], p[2]])], 0.0155, 4, [0, 0, 1], { caps: false }); }
  else { b.use(L.steelI, 90); sheet(b, 3, 4, (j, i) => { const [z, y, w] = [kind === 'side' ? [0.415, 0.462, 0.110] : [0.402, 0.360, 0.160], [0.395, 0.370, 0.168], [0.325, 0.200, 0.215], [0.262, -0.030, 0.212]][i]; return [(j - 1) * w, y, z + (j === 1 ? 0.012 : 0)]; }, { flip: false }); }
  return b;
}
function seats(b, P, lod) {
  const lo = lod > 0, dark = seat('row', lod), kinds = { side: seat('side', lod), bench: seat('side', lod), single: seat('single', lod) }, pale = seat('row', lod, L.shellG), S = places(P); for (const [, x, y, z, yaw, k] of S) { const c = Math.cos(yaw), s = Math.sin(yaw), o = k === 'row' ? y < 1 ? pale : dark : kinds[k]; b.add(o, [c, 0, s, x, 0, 1, 0, y, -s, 0, c, z]); }
  // what carries them: a beam under each pair with a leg by the aisle, a box beam along the wall
  if (lo) return; for (const [, x, y, z, , k] of S) if (k === 'row' && Math.abs(x) < 0.8) { const g = Math.sign(x), f = y - 0.43; b.use(L.dusk); box(b, g * 0.795, y - 0.095, z + 0.10, 0.86, 0.06, 0.12, 0); tube(b, [[g * 0.58, f, z + 0.14], [g * 0.58, y - 0.10, z + 0.10]], 0.026, 5, [0, 0, 1], { caps: false }); }
  for (const [sg, zs, y] of P.seats.side) { const a = zs[0], c = zs.at(-1); b.use(L.dusk); box(b, sg * 1.02, y + 0.33, (a + c) / 2, 0.16, 0.08, Math.abs(c - a) + 0.30, 0); if (y < 0.5) for (const z of [a, c]) box(b, sg * 0.90, y + 0.20, z, 0.05, 0.40, 0.06, 0); }
}

// ---------------------------------------------------------------- yellow tubes, straps, cords, panels
const RAIL_Y = 2.722, RAIL_X = 0.535, STRAP_Y = 2.350, STRAP_X = 0.500, TR = 0.0175;
function rails(b, P, lod) {
  const lo = lod > 0, n = lo ? 3 : 6, rod = (p, r = TR, m = L.pole, seg = lo ? 3 : 5) => { b.use(m); tube(b, p, r, seg, [0.2, 0.1, 1], { caps: false }); }, [z0, z1] = P.room;
  for (const sg of [1, -1]) { rod([[sg * RAIL_X, RAIL_Y, z0 + 0.03], [sg * RAIL_X, RAIL_Y, z1 - 0.08]]); if (!lo) for (const z of P.ribs) if (z > z0 && z < z1) rod([[sg * RAIL_X, RAIL_Y, z], [sg * (RAIL_X + 0.02), 2.835, z]], 0.012, L.pole, 4); }
  for (const [sg, a, c] of P.low ?? []) { rod([[sg * STRAP_X, STRAP_Y, a], [sg * STRAP_X, STRAP_Y, c]]); if (!lo) rod(bend([[sg * IN, 2.366, c + 0.74, 0], [sg * 0.90, 2.362, c + 0.52, 0.16], [sg * STRAP_X, STRAP_Y, c + 0.14, 0.2], [sg * STRAP_X, STRAP_Y, c - 0.1, 0]], 0.2, 3)); }
  for (const p of P.poles) { const [sg, ...pts] = p, W = pts.map(([x, y, z, r]) => [sg * x, y, z, r]); rod(lo ? W.filter((_, i) => i === 0 || i === W.length - 1 || W.length > 3 && i === 2).map(q => q.slice(0, 3)) : bend(W, 0.09, 2)); if (!lo) { const [x, y, z] = W[0]; b.use(y > DK + 0.1 || (y > FL + 0.05 && y < DK - 0.05) ? L.clampG : L.steelI); if (y > DK + 0.02) tube(b, [[x, y - 0.065, z], [x, y + 0.045, z]], 0.027, 5, [0, 0, 1], { caps: false }); else spin2(b, x, y, z, 0.030, 0.085); } }
  if (lo) return;
  // loops to hold on to: grey plastic
  const LOOP = [[0.006, -0.040], [0.021, -0.110], [0.040, -0.190], [0.049, -0.252], [0.037, -0.306], [0, -0.328]]; for (const [sg, x, y, zs] of P.straps) for (const z of zs) { b.use(L.pole); box(b, sg * x, y - 0.012, z, 0.044, 0.060, 0.050, 0); b.use(L.strap); const w = 0.45 * Math.sin(z * 9 + sg), c = Math.cos(w), s = Math.sin(w), t = 0.05 * Math.sin(z * 17); tube(b, [...LOOP, ...LOOP.slice(0, -1).reverse().map(p => [-p[0], p[1]])].map(([u, v]) => [sg * x + u * c + v * t, y + v, z + u * s]), 0.0068, 3, [s, 0, -c], { caps: false }); }
  // cords along the windows: they sag from pillar to pillar
  for (const sg of [1, -1]) { const side = sg > 0 ? P.right : P.left; for (const w of side.windows) { if (w[2] === 'drive') continue; const X = sg * 1.206, m = (w[0] + w[1]) / 2; b.use(L.cord); tube(b, [[X, 1.925, w[0] - 0.045], [X, 1.902, mixd(w[0], m, 0.5)], [X, 1.896, m], [X, 1.902, mixd(m, w[1], 0.5)], [X, 1.925, w[1] + 0.045]], 0.0035, 3, [1, 0, 0], { caps: false }); } }
}
const spin2 = (b, x, y, z, r, h) => { tube(b, [[x, y, z], [x, y + h, z]], r, 7, [0, 0, 1], { caps: false }); };
// Panels in front of seats and beside the doors: grey board in a yellow tube, some with a clear pane above. [z, side, inner x, outer x, foot, top of the board, top of the pane or 0]
function panels(b, P, lod) {
  const lo = lod > 0, n = lo ? 3 : 6; for (const [z, sg, x0, x1, y0, y1, y2] of P.panels) {
    b.use(L.panel); for (const s of [1, -1]) quad(b, [[sg * (x0 + 0.02), y0 + 0.02, z + s * 0.007], [sg * x1, y0 + 0.02, z + s * 0.007], [sg * x1, y1 - 0.03, z + s * 0.007], [sg * (x0 + 0.02), y1 - 0.03, z + s * 0.007]], [0, 0, s]);
    b.use(L.pole); tube(b, lo ? [[sg * x1, y1, z], [sg * x0, y1, z]] : [[sg * x1, y1, z], [sg * x0, y1, z]], TR * 0.9, n, [0, 1, 0], { caps: false }); if (!lo) tube(b, bend([[sg * x0, y1, z], [sg * x0, y0, z, 0.10], [sg * x1, y0, z]], 0.10, 3), TR * 0.9, n, [0, 0, 1], { caps: false });
    if (y2) { b.use(L.pole); tube(b, [[sg * x1, y2, z], [sg * x0, y2, z]], TR * 0.9, n, [0, 1, 0], { caps: false }); b.use(L.clear); quad(b, [[sg * (x0 + 0.03), y1 + 0.02, z], [sg * x1, y1 + 0.02, z], [sg * x1, y2 - 0.02, z], [sg * (x0 + 0.03), y2 - 0.02, z]], [0, 0, 1]); }
    if (lo) continue; b.use(L.pole); for (const t of [0.12, 0.86]) for (const [y, d] of [[y1, -1], [y0, 1], ...(y2 ? [[y2, -1]] : [])]) box(b, sg * mixd(x0, x1, t), y + d * 0.030, z + 0.009, 0.034, 0.052, 0.008, 0);
  }
}

// ---------------------------------------------------------------- the driver's place, cabinet, ramp, sign over the aisle
function driver(b, P, lod, at) {
  const lo = lod > 0, fl = 0.62, zB = -4.245;
  // platform with its slanting edge
  const ed = [[-IN, -5.34], [0.06, -5.34], [0.06, -4.86], [-0.40, -4.30], [-0.42, zB], [-IN, zB]]; b.use(L.dusk); flatOn(b, ed.map(([x, z]) => [x, fl, z]), [0, 1, 0]); b.use(L.board); for (let i = 1; i < 4; i++) { const [p, q] = [ed[i], ed[i + 1]], l = Math.hypot(q[0] - p[0], q[1] - p[1]); quad(b, [[p[0], FL, p[1]], [q[0], FL, q[1]], [q[0], fl, q[1]], [p[0], fl, p[1]]], [-(p[1] - q[1]) / l * -1, 0, (p[0] - q[0]) / l]); }
  // cabinet behind him with what a bus thinks with; its rear face shows notices
  { const c = P.cabinet, x = -0.485; b.use(L.board); for (const [z, n] of [[zB, -1], [c, 1]]) quad(b, [[-IN, FL, z], [x, FL, z], [x, 2.40, z], [-IN, 2.40, z]], [0, 0, n]); quad(b, [[x, FL, zB], [x, FL, c], [x, 2.40, c], [x, 2.40, zB]], [1, 0, 0]); quad(b, [[-IN, 1.21, zB], [-IN, 1.21, c], [-IN, 2.40, c], [-IN, 2.40, zB]], [-1, 0, 0]); }
  { b.use(L.pit); quad(b, [[-1.20, 2.05, P.cabinet + 0.002], [-0.52, 2.05, P.cabinet + 0.002], [-0.52, 2.33, P.cabinet + 0.002], [-1.20, 2.33, P.cabinet + 0.002]], [0, 0, 1]); if (!lo) { b.use(L.card); label(b, { at: (x, y) => [x, y, P.cabinet + 0.004, 0, 0, 1] }, -1.03, -0.70, 1.66, 1.88, at('fee')); label(b, { at: (x, y) => [x, y, P.cabinet + 0.004, 0, 0, 1] }, -0.62, -0.53, 1.94, 1.98, at('exit')); for (const y of [1.98, 1.70]) spinAt(b, [-0.555, y, P.cabinet], [0, 0, 1], 0.013, 0.008, 6, L.steelI); } }
  // door of the booth, standing a little open, with its warning stripes; the post it hangs on
  { const A = [-0.42, -4.26], B = [-0.075, -4.36], dx = B[0] - A[0], dz = B[1] - A[1], l = Math.hypot(dx, dz), n = [-dz / l, 0, dx / l], p = (t, y, o) => [A[0] + dx * t + n[0] * o, y, A[1] + dz * t + n[2] * o]; for (const s of [1, -1]) { b.use(L.board); flatOn(b, [p(0, 0.655, s * 0.014), p(1, 0.655, s * 0.014), p(1, 1.310, s * 0.014), p(0.92, 1.365, s * 0.014), p(0, 1.420, s * 0.014)], n.map(v => v * s)); } b.use(L.shell2); quad(b, [p(0, 1.420, -0.014), p(0.92, 1.365, -0.014), p(0.92, 1.365, 0.014), p(0, 1.420, 0.014)], [0, 1, 0]); quad(b, [p(1, 0.655, -0.014), p(1, 0.655, 0.014), p(1, 1.310, 0.014), p(1, 1.310, -0.014)], [dx / l, 0, dz / l]); if (!lo) { b.use(L.pole); for (let i = 0; i < 6; i++) { const t = 0.06 + i * 0.145; quad(b, [p(t, 0.690, 0.0155), p(t + 0.075, 0.690, 0.0155), p(t + 0.135, 0.765, 0.0155), p(t + 0.06, 0.765, 0.0155)], n); } b.use(L.card); label(b, { at: (t, y) => [...p(t, y, 0.0155), ...n] }, 0.36, 0.70, 1.235, 1.330, at('strip')); } b.use(L.shell2); tube(b, [[A[0] - 0.01, FL, A[1]], [A[0] - 0.01, 2.40, A[1]]], 0.022, lo ? 3 : 6, [0, 0, 1], { caps: false }); }
  // fare box: a grey pillar with a black head
  slab(b, -0.135, 0.065, FL, 1.250, -4.990, -4.760, L.steelI); slab(b, -0.140, 0.070, 1.250, 1.430, -5.000, -4.750, L.board); if (!lo) { b.use(L.card); label(b, { at: (x, y) => [x, y, -4.7475, 0, 0, 1] }, -0.120, 0.050, 1.300, 1.390, at('fee')); b.use(L.pit); quad(b, [[0.020, 0.62, -4.7585], [0.034, 0.62, -4.7585], [0.034, 1.16, -4.7585], [0.020, 1.16, -4.7585]], [0, 0, 1]); }
  // dash: a hood over the instruments, desk to the left along the window, panel down to the floor on the right of it
  const dash = [[-5.560, 1.300], [-5.440, 1.345], [-5.300, 1.400], [-5.215, 1.405], [-5.190, 1.370], [-5.230, 1.215], [-5.290, 1.080], [-5.300, FL]], X = lo ? [-IN, -0.62, 0.02, IN - 0.03] : [-IN, -1.05, -0.86, -0.62, -0.38, -0.19, 0.02, 0.14, 0.6, IN - 0.03]; b.use(L.board); sheet(b, X.length, dash.length, (i, j) => { const x = X[i], k = smooth(0.42, 0.10, Math.abs(x + 0.62)), [z, y] = dash[j], up = j > 0 && j < 5 ? k * 0.125 * (j > 1 ? 1 : 0.4) : 0; return [x, y - 0.05 * smooth(-0.1, 0.25, x) * (j < 6 ? 1 : 0) + up, z + (j > 0 && j < 7 ? -0.05 * smooth(-0.1, 0.2, x) : 0)]; }, { flip: true });
  slab(b, -IN, -1.010, 0.80, 1.285, -5.25, zB, L.board); if (!lo) { b.use(L.card); label(b, { at: (z, u) => [-1.13 + u, 1.2865, z, 0, 1, 0] }, -4.98, -4.72, -0.07, 0.07, at('keys')); const o = [-0.62, 1.335, -5.212]; b.use(L.dial); label(b, { at: (x, v) => [x, o[1] + v, -5.2065 - (0.09 - v) * 0.12 + 0.012, 0, 0.1, 1] }, -0.80, -0.44, 0.02, 0.12, at('keys')); }
  // steering wheel on its column
  { const c = [-0.62, 1.575, -5.020], t = 0.50, m = lo ? 8 : 20, C = Array.from({ length: m }, (_, i) => { const w = i / m * Math.PI * 2, u = Math.cos(w) * 0.232, v = Math.sin(w) * 0.232; return [c[0] + u, c[1] + v * Math.sin(t), c[2] - v * Math.cos(t)]; }); b.use(L.wheel); tube(b, C, 0.0150, lo ? 3 : 5, [0, 1, 0], { loop: true }); if (!lo) { for (const w of [0.25, 2.89, 4.71]) { const u = Math.cos(w) * 0.22, v = Math.sin(w) * 0.22; tube(b, [[c[0], c[1] - 0.03, c[2] - 0.015], [c[0] + u, c[1] + v * Math.sin(t), c[2] - v * Math.cos(t)]], 0.012, 4, [0, 1, 0], { caps: false }); } spinAt(b, [c[0], c[1] - 0.045, c[2] - 0.025], [0, Math.cos(t), Math.sin(t)], 0.055, 0.03, 9); } tube(b, [[c[0], c[1] - 0.04, c[2] - 0.02], [c[0], 0.75, c[2] - 0.36]], 0.035, lo ? 3 : 6, [0, 0, 1], { caps: false }); }
  // his seat, high and black
  { const x = -0.62, z = -4.60; if (lo) { slab(b, x - 0.24, x + 0.24, 1.06, 1.16, z - 0.25, z + 0.22, L.dusk); slab(b, x - 0.23, x + 0.23, 1.14, 1.86, z + 0.17, z + 0.28, L.dusk); } else { b.use(L.dusk); box(b, x, 1.105, z - 0.01, 0.50, 0.12, 0.50, 0.035); sheet(b, 5, 7, (i, j) => { const u = (i - 2) / 2, R = [[0.170, 1.12, 0.245], [0.185, 1.22, 0.250], [0.215, 1.42, 0.240], [0.245, 1.62, 0.215], [0.262, 1.72, 0.160], [0.275, 1.80, 0.140], [0.285, 1.905, 0.120]][j]; return [x + u * R[2], R[1], z + R[0] - 0.028 * u * u]; }, { flip: false }); sheet(b, 5, 7, (i, j) => { const u = (i - 2) / 2, R = [[0.260, 1.12, 0.245], [0.275, 1.22, 0.250], [0.300, 1.42, 0.240], [0.318, 1.62, 0.215], [0.322, 1.72, 0.160], [0.325, 1.80, 0.140], [0.310, 1.905, 0.120]][j]; return [x + u * R[2], R[1], z + R[0] - 0.09 * u ** 4]; }, { flip: true }); b.use(L.pit); box(b, x, 0.84, z, 0.34, 0.42, 0.36, 0); b.use(L.red2); tube(b, bend([[x - 0.262, 1.90, z + 0.33], [x - 0.262, 1.55, z + 0.20, 0.1], [x + 0.10, 1.10, z - 0.08]], 0.1, 2), 0.012, 3, [0, 0, 1], { caps: false }); } }
  // low dark ceiling over him and the front door, bulkhead with the sign that tells the next stop
  const z = P.room[0]; b.use(L.board); quad(b, [[-IN, 2.400, -5.06], [IN, 2.400, -5.06], [IN, 2.400, z], [-IN, 2.400, z]], [0, -1, 0]); b.use(L.cove); { const R = [...CEIL, ...COVE.slice(0, -1), [1.0, 2.40]], c = b.v(0, 2.45, z + 0.001, 0, 0, 1), id = [...R.map(p => [p[0], p[1]]), ...R.slice(1).reverse().map(p => [-p[0], p[1]])].map(p => b.v(p[0], p[1], z + 0.001, 0, 0, 1)); for (let i = 0; i < id.length - 1; i++) face(b, c, id[i], id[i + 1]); face(b, c, id.at(-1), id[0]); }
  slab(b, -0.40, 0.44, 2.440, 2.575, z, z + 0.055, L.pit); b.use(L.sign); label(b, { at: (x, y) => [x, y, z + 0.0565, 0, 0, 1] }, -0.36, 0.40, 2.470, 2.546, null); b.use(L.glow); quad(b, [[-0.30, 2.404, z + 0.02], [0.34, 2.404, z + 0.02], [0.34, 2.404, z + 0.07], [-0.30, 2.404, z + 0.07]], [0, -1, 0]);
  if (lo) return; b.use(L.card); label(b, { at: (x, y) => [x, y, z + 0.004, 0, 0, 1] }, -0.115, 0.115, 2.64, 2.73, at('dark')); label(b, { at: (x, y) => [x, y, -5.045, 0, 0, -1] }, 0.36, 0.13, 2.25, 2.34, at('dark'));
  // inside mirror, the driver's screen, run number behind the windscreen
  b.use(L.pit); box(b, 0.02, 2.13, -5.06, 0.40, 0.20, 0.035); b.use(L.mirror); quad(b, [[-0.16, 2.045, -5.041], [0.20, 2.045, -5.041], [0.20, 2.215, -5.041], [-0.16, 2.215, -5.041]], [0, 0, 1]); b.use(L.pit); box(b, -0.36, 2.17, -5.07, 0.24, 0.17, 0.05); b.use(L.lcd); quad(b, [[-0.465, 2.10, -5.0435], [-0.255, 2.10, -5.0435], [-0.255, 2.235, -5.0435], [-0.465, 2.235, -5.0435]], [0, 0, 1]);
  b.use(L.pit); box(b, 0.800, 1.485, -5.405, 0.44, 0.185, 0.03, 0); b.use(L.runL); label(b, { at: (x, y) => [x, y, -5.4215, 0, 0, -1] }, 1.010, 0.590, 1.402, 1.568, at('runs'));
  // ramp in the floor by the front door: grey plate in a steel frame, yellow along its inner end
  { const y = FL + 0.002, x0 = 0.300, x1 = 1.262, za = -5.215, zb = -4.375; b.use(L.steelI); quad(b, [[x0 - 0.035, y, za - 0.035], [x1, y, za - 0.035], [x1, y, zb + 0.035], [x0 - 0.035, y, zb + 0.035]], [0, 1, 0]); b.use(L.ramp); quad(b, [[x0, y + 0.001, za], [x1, y + 0.001, za], [x1, y + 0.001, zb], [x0, y + 0.001, zb]], [0, 1, 0]); b.use(L.step2); quad(b, [[x0, y + 0.002, za], [x0 + 0.085, y + 0.002, za], [x0 + 0.085, y + 0.002, zb], [x0, y + 0.002, zb]], [0, 1, 0]); quad(b, [[-0.49, y, -3.335], [0.48, y, -3.335], [0.48, y, -3.300], [-0.49, y, -3.300]], [0, 1, 0]); }
  // grille and lid in the panel beside the door
  b.use(L.steelI); for (let i = 0; i < 4; i++) quad(b, [[0.34, 0.660 + i * 0.022, -5.3445], [0.62, 0.660 + i * 0.022, -5.3445], [0.62, 0.665 + i * 0.022, -5.3445], [0.34, 0.665 + i * 0.022, -5.3445]], [0, 0, 1]);
}

// ---------------------------------------------------------------- small things on ceiling, coves and poles
function fittings(b, P, lod, at) {
  if (lod) return; for (const [x, z] of P.domes ?? []) { b.use(L.cream2); spinAt(b, [x, 2.846, z], [0, -1, 0], 0.056, 0.022, 9); spinAt(b, [x, 2.826, z], [0, -1, 0.35], 0.030, 0.022, 8, L.pit); }
  if (P.board) { const z = P.board; slab(b, -0.41, 0.40, 2.700, 2.850, z - 0.022, z + 0.022, L.pit); slab(b, -0.090, 0.090, 2.690, 2.852, z + 0.02, z + 0.062, L.board); b.use(L.rim); quad(b, [[-0.41, 2.700, z + 0.0225], [0.40, 2.700, z + 0.0225], [0.40, 2.7035, z + 0.0225], [-0.41, 2.7035, z + 0.0225]], [0, 0, 1]); }
  // cards in the coves; the chart runs along the bus, its height follows the curve between two of its points
  const cardAt = sg => ({ at: (z, t) => { const n = [-0.755, -0.656], k = 0.006 - Math.sin(t * Math.PI) * 0.012; return [sg * (mixd(0.858, 1.018, t) + n[0] * k), mixd(2.684, 2.502, t) + n[1] * k, z, sg * n[0], n[1], 0]; } });
  for (const [sg, z, k] of P.cards ?? []) { const w = 1.08, S = cardAt(sg); b.use(L.card); label(b, S, sg > 0 ? z - w / 2 : z + w / 2, sg > 0 ? z + w / 2 : z - w / 2, 0.98, 0.02, at(k), { nv: 3 }); }
  // mirror by the rear door, reader for fare cards, stop buttons, blue notices on the panes
  for (const [x, y, z, r] of P.mirrors ?? []) { const R = [[0, 0.030], [0.4, 0.028], [0.86, 0.018], [1, 0]], m = 14, row = ([q, h]) => Array.from({ length: m }, (_, i) => { const w = i / m * Math.PI * 2; return b.v(x + Math.cos(w) * r * q, y + Math.sin(w) * r * q * 0.92, z + h - Math.sin(w) * r * q * 0.25, Math.cos(w) * q * 0.4, Math.sin(w) * q * 0.4, 1); }); for (let j = 0; j < 3; j++) { b.use(j === 2 ? L.steelI : L.panel); const A = row(R[j]), B = row(R[j + 1]); for (let i = 0; i < m; i++) { const k = (i + 1) % m; if (j) face(b, A[i], A[k], B[k]); face(b, A[i], B[k], B[i]); } } b.use(L.mirror); const f = Array.from({ length: m }, (_, i) => { const w = i / m * Math.PI * 2; return b.v(x + Math.cos(w) * r * 0.97, y + Math.sin(w) * r * 0.89, z - 0.004 - Math.sin(w) * r * 0.25, Math.cos(w) * 0.35, Math.sin(w) * 0.35 - 0.2, -1); }), c = b.v(x, y, z - 0.03, 0, -0.2, -1); for (let i = 0; i < m; i++) face(b, c, f[i], f[(i + 1) % m]); b.use(L.clampG); tube(b, [[x, y, z + 0.03], [Math.sign(x) * RAIL_X, 2.70, z + 0.02]], 0.012, 4, [0, 0, 1], { caps: false }); }
  for (const [x, y, z] of P.readers ?? []) { b.use(L.pit); box(b, x, y, z, 0.165, 0.245, 0.085, 0.030); b.use(L.board); box(b, x, y - 0.02, z + 0.048, 0.104, 0.146, 0.02, 0); } for (const [x, y, z] of P.buttons ?? []) stopBox(b, x, y, z);

  // steel ends of the side seats with their round corners and fine holes: a dull plate in a bright tube
  for (const [sg, z, y] of P.ends ?? []) { const C = [[sg * 0.622, y], [sg * 0.552, y + 0.360, 0.09], [sg * 1.035, y + 0.360, 0.09], [sg * 0.975, y]], T = bend(C.map(([x, v, r]) => [x, v, z, r]), 0.09, 3); b.use(L.mesh3); for (const s of [1, -1]) flatOn(b, T.map(p => [p[0], p[1], z + s * 0.004]), [0, 0, s]); b.use(L.bar); tube(b, T, 0.0125, 5, [0, 0, 1], { caps: false }); }
  for (const [sg, z, y] of P.exits ?? []) { b.use(L.card); label(b, { at: (q, v) => [sg * 1.262, v, q, -sg, 0, 0] }, sg > 0 ? z - 0.085 : z + 0.085, sg > 0 ? z + 0.085 : z - 0.085, y, y + 0.068, at('exit')); b.use(L.back2); const X = sg * 1.2632; quad(b, [[X, y, z - 0.085], [X, y, z + 0.085], [X, y + 0.068, z + 0.085], [X, y + 0.068, z - 0.085]], [sg, 0, 0]); }
  for (const [x0, x1, y0, y1, z0, z1, m] of P.boxes ?? []) slab(b, x0, x1, y0, y1, z0, z1, L[m]);
  for (const [x0, x1, y1, z0, z1] of P.hoods ?? []) { const C = [[x0, FL], [x0, y1 - 0.060], [x0 + 0.018, y1 - 0.018], [x0 + 0.060, y1], [x1, y1]]; b.use(L.board); drawn(b, C.map(p => [p[0], p[1]]).reverse(), [z0, z1], { sg: 1, m: L.board, crease: 0.5 }); for (const [z, n] of [[z0, -1], [z1, 1]]) flatOn(b, [...C, [x1, FL]].map(p => [p[0], p[1], z]), [0, 0, n]); b.use(L.steelI); quad(b, [[x0 - 0.002, FL, z0], [x0 - 0.002, FL, z1], [x0 - 0.002, FL + 0.10, z1], [x0 - 0.002, FL + 0.10, z0]], [-1, 0, 0]); b.use(L.bar); tube(b, bend([[1.13, y1, z0 + 0.36], [1.13, y1 + 0.165, z0 + 0.36, 0.06], [1.13, y1 + 0.165, z1 - 0.38, 0.06], [1.13, y1, z1 - 0.38]], 0.06, 2), 0.013, 4, [1, 0, 0], { caps: false }); }
}

// Signs in the upper panes of both sides: a dark box behind the glass, lettering in lamps outwards, a plain lid inwards
export function sideSigns(b, P, lod) {
  for (const [sg, z0, z1, lit0, lit1] of P.signs ?? []) { const x = sg * 1.236, y0 = 2.030, y1 = 2.345; if (lod < 2) { slab(b, sg * 1.110, x, y0, y1, z0, z1, L.lid); if (!lod) { b.use(L.shellG); const c = sg > 0 ? z0 + 0.62 : z0 + 0.40, q = sg * 1.1085; quad(b, [[q, 2.13, c - 0.11], [q, 2.13, c + 0.11], [q, 2.24, c + 0.11], [q, 2.24, c - 0.11]], [-sg, 0, 0]); } } b.use(L.pit); quad(b, [[x + sg * 0.0008, y0, z0], [x + sg * 0.0008, y0, z1], [x + sg * 0.0008, y1, z1], [x + sg * 0.0008, y1, z0]], [sg, 0, 0]); b.use(L.sign); label(b, { at: (z, y) => [x + sg * 0.0020, y, z, sg, 0, 0] }, sg > 0 ? lit1 : lit0, sg > 0 ? lit0 : lit1, 2.082, 2.178, null); }
}

// Box with the stop button on a pole: chamfered towards the aisle, where the red button sits.
function stopBox(b, x, y, z) {
  const g = Math.sign(x), C = [[0.038, -0.082], [0.038, 0.082], [-0.012, 0.082], [-0.036, 0.046], [-0.036, -0.046], [-0.012, -0.082]].map(([u, v]) => [x + g * u, y + v]); b.use(L.clampG); for (const s of [1, -1]) flatOn(b, C.map(p => [p[0], p[1], z + s * 0.027]), [0, 0, s]);
  for (let i = 0; i < C.length; i++) { const p = C[i], q = C[(i + 1) % C.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); quad(b, [[p[0], p[1], z - 0.027], [q[0], q[1], z - 0.027], [q[0], q[1], z + 0.027], [p[0], p[1], z + 0.027]], [-(q[1] - p[1]) / l * -g * -1, (q[0] - p[0]) / l * -g * -1, 0]); }
  b.use(L.red2); const X = x - g * 0.0368; quad(b, [[X, y - 0.030, z - 0.018], [X, y - 0.030, z + 0.018], [X, y + 0.030, z + 0.018], [X, y + 0.030, z - 0.018]], [-g, 0, 0]);
}

export function inside(b, P, lod, at) {
  if (lod > 1) return; const v0 = b.nv, i0 = b.ni, z1 = P.room[1]; linings(b, P, lod); floors(b, P, lod, at); if (P.wells) wells(b, P, lod); seats(b, P, lod); rails(b, P, lod); panels(b, P, lod); if (P.front) driver(b, P, lod, at); fittings(b, P, lod, at);
  if (P.rear) { // back wall and the box over the engine that carries the last bench
    const zb = P.seats.bench[0]; b.use(L.cove); const R = [[0, 2.862], [0.545, 2.838], [0.83, 2.68], [0.985, 2.44], [IN, 2.40], [IN, 1.30]], id = [...R, ...R.slice().reverse().map(p => [-p[0], p[1]])].map(p => b.v(p[0], p[1], z1, 0, 0, -1)), c = b.v(0, 2.0, z1, 0, 0, -1); for (let i = 0; i < id.length; i++) face(b, c, id[i], id[(i + 1) % id.length]); slab(b, -IN, IN, DK, DK + 0.43, zb - 0.16, z1, L.dusk); if (!lod) { b.use(L.card); label(b, { at: (x, y) => [x, y, z1 - 0.004, 0, 0, -1] }, 0.12, -0.12, 2.56, 2.655, at('dark')); }
  }
  bake(b, v0); if (P.front) for (let i = i0; i < b.ni; i += 3) { const T = [b.I[i], b.I[i + 1], b.I[i + 2]]; if (T.every(k => b.P[k * 3 + 2] < DARK + 0.02)) for (const k of T) b.M[k] = DIM.get(b.M[k]) ?? b.M[k]; }
}
