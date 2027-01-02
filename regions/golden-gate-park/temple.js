import { arc, dentils, line, mould, shift } from '../../src/world/assets/landmarks/kit.js';
import { Geo } from '../../src/world/assets/landmarks/mesh.js';
import { STY, plain } from '../../src/world/assets/landmarks/styles.js';
import { acanthus, atticBase, baluster, coil, corinthianCapital, ionicBlock, ionicCapital, mirror, net, once, reflect, shaft, sheet, spiral, stamp, tint } from '../richmond/kit.js';
import { settle } from './glasshouse.js';
import { carved } from './temple.figures.js';
import { AT, COLS, LEAN, MIDDLE, ROT, ROW } from './temple.plan.js';

// The Spreckels Temple of Music at the south-western end of the Concourse: a block like a triumphal arch whose half dome of coffers throws the sound into the bowl, one big Corinthian column at each corner, and a colonnade of seven Ionic ones on either side. Reid Brothers, 1900, sandstone from Colusa.
// Measured in the laser points of 2023 (plan of the columns, every ledge, roofs, rims); what those cannot show, the coffers, the order, the carving, follows photographs (notes.md). Drawn at rest: x to the right as one stands before it, z out of the front, y above the sea. Floors and steps are ground (temple.ground.js).
const LEDGES = [90.15, 3.0, 76.85, 1.6, 82.6, 1.4, 93.4, 1.6], SAND = { of: 'stone', bed: 0.5, pit: 0.35, sand: 0.9, soot: 0.75, grow: 0.6, chip: 0.3 };
plain('tmWall', 'stone', { joint: [1.9, 0.86, 0.008, -0.2], weather: [0.1, 0.2, 0.08, 0], more: [1, 0.13, 0, 0.7, ...LEDGES], fine: { ...SAND, mortar: 0.75, foot: [74.6, 0.6] } });
plain('tmAttic', 'stone', { joint: [2.9, 0.92, 0.011, -0.3], weather: [0.12, 0.2, 0.06, 0], more: [1, 0.05, 0, 0.6, ...LEDGES], fine: { of: 'stone', pit: 0.3, sand: 0.8, mortar: 0.9, soot: 0.5, grow: 0.5 } }); // rendered again not long ago, greyer than the stone
plain('tmShaft', 'stone', { weather: [0.1, 0.24, 0.07, 0], more: [0, 0, 0, 0.6, 77.4, 1.2, 75.5, 1.0], fine: { ...SAND, foot: [75.1, 1.2] } });
plain('tmCarved', 'stone', { weather: [0.08, 0.2, 0.06, 0], more: [0, 0, 0, 0.5, ...LEDGES], fine: { ...SAND, soot: 0.95, grow: 0.8 } });
plain('tmShell', 'concrete', { weather: [0.1, 0.16, 0.08, 0], fine: { of: 'stone', pit: 0.12, sand: 0.4, soot: 0.6, grow: 0.15 } });
plain('tmMetal', 'metal', { joint: [2.4, 0, 0.012, 0.16], weather: [0.14, 0.2, 0.06, 0] });
plain('tmCast', 'concrete', { weather: [0.16, 0.3, 0.14, 0], fine: { of: 'stone', pit: 0.5, sand: 0.9, soot: 0.7, grow: 0.85, lichen: 0.5, chip: 0.4 } });
plain('tmIron', 'metal', { weather: [0.1, 0.16, 0.14, 0] });
const STONE = 0x9d8d76, PALE = 0xa5957d, DARK = 0x8c7e6b, ATTIC = 0x8f8c7b, COFFER = 0x8e8a7c, RIB = 0x99958a, CREAM = 0xaeaa90, METAL = 0xb9bab4, CAST = 0x98907f, IRON = 0x2f3331;
export const Y = { stage: 74.47, floor: 75.05, pedestal: 76.85, cap: 87.55, spring: 80.3, cornice: 90.15, top: 94.1, beam: 80.55, eave: 82.68, rail: 84.42 };
const TAU = Math.PI * 2, R = 6.05, CZ = 3.8, loop = P => [...P, ...P.slice().reverse().map(([x, z]) => [-x, z])], blank = () => new Geo(1 << 12), deg = Math.PI / 180;

// Plans of the right half from the middle of the front round to the middle of the back: faces of the beam, edge of the cornice, attic, ridge of its cap.
const BEAM = loop([[6.62, 4.85], [6.62, 5.62], [8.07, 5.62], [8.07, 4.42], [8.9, 4.42], [8.9, 2.75], [8.42, 2.75], [8.42, -2.75], [8.9, -2.75], [8.9, -4.42], [8.07, -4.42], [8.07, -5.62], [6.62, -5.62], [6.62, -4.85]]);
const EDGE = loop([[5.95, 6.43], [5.95, 6.82], [9.46, 6.82], [9.46, 5.6], [10.02, 5.6], [10.02, 2.2], [10.02, 2.1], [10.02, -2.1], [10.02, -2.2], [10.02, -5.6], [9.46, -5.6], [9.46, -6.82], [5.95, -6.82], [5.95, -6.43]]);
const ATT = loop([[6.58, 4.97], [6.58, 5.34], [8.2, 5.34], [8.2, 4.55], [8.85, 4.55], [8.85, 3.0], [8.79, 2.98], [8.79, -2.98], [8.85, -3.0], [8.85, -4.55], [8.2, -4.55], [8.2, -5.34], [6.58, -5.34], [6.58, -4.97]]);
const RIDGE = loop([[6.58, 4.5], [6.7, 4.5], [8.2, 4.5], [8.4, 4.5], [8.4, 4.4], [8.4, 3.0], [8.4, 2.9], [8.4, -2.9], [8.4, -3.0], [8.4, -4.4], [8.4, -4.5], [8.2, -4.5], [6.7, -4.5], [6.58, -4.5]]), BASIN = [[-8.4, 4.5], [8.4, 4.5], [8.4, -4.5], [-8.4, -4.5]];

// ---- the shell ----
// A piece of the half dome seen from inside: p from -90 to 90 degrees, 0 at the back; t above the springing.
const ball = (p, t, r) => [r * Math.cos(t) * Math.sin(p), Y.spring + r * Math.sin(t), CZ - r * Math.cos(t) * Math.cos(p)];
function patch(G, p0, p1, t0, t1, r, m = 1, n = 1) { const b = G.n, W = m + 1; for (let j = 0; j <= n; j++) for (let i = 0; i <= m; i++) { const p = p0 + (p1 - p0) * i / m, t = t0 + (t1 - t0) * j / n, q = ball(p, t, r), c = Math.cos(t); G.v(q[0], q[1], q[2], -c * Math.sin(p), -Math.sin(t), c * Math.cos(p), p * R, t * R); } for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) { const a = b + j * W + i; G.t(a, a + 1, a + W + 1); G.t(a, a + W + 1, a + W); } }
const ROWS = [0, 16.8, 32.8, 46.5, 58.2, 67.2, 73.6].map(a => a * deg), N = 11;
function coffers(G, near) {
  const side = (A, r0, r1) => { const [p0, p1, t0, t1] = A, q = (b, a) => G.quad(...ball(...a, r0), ...ball(...b, r0), ...ball(...b, r1), ...ball(...a, r1)); q([p1, t0], [p0, t0]); q([p0, t1], [p1, t1]); q([p0, t0], [p0, t1]); q([p1, t1], [p1, t0]); };
  const frame = (A, B, r, m) => { patch(G, A[0], A[1], A[2], B[2], r, m); patch(G, A[0], A[1], B[3], A[3], r, m); patch(G, A[0], B[0], B[2], B[3], r); patch(G, B[1], A[1], B[2], B[3], r); };
  const inset = ([p0, p1, t0, t1], g) => { const k = g / R / Math.cos((t0 + t1) / 2); return [p0 + k, p1 - k, t0 + g / R, t1 - g / R]; };
  for (let j = 0; j < ROWS.length - 1; j++) for (let i = 0; i < N; i++) { const A = [(-90 + 180 * i / N) * deg, (-90 + 180 * (i + 1) / N) * deg, ROWS[j], ROWS[j + 1]], g = [0.17, 0.17, 0.16, 0.15, 0.13, 0.11][j], B = inset(A, g), m = near ? 2 : 1;
    G.use(RIB, { sty: STY.tmShell, rough: 0.9 }); frame(A, B, R, m);
    if (near) { G.use(COFFER, { sty: STY.tmShell, rough: 0.9, ao: 0.8 }); side(B, R, R + 0.09); const C = inset(B, 0.11); G.use(RIB, { sty: STY.tmShell, rough: 0.9, ao: 0.86 }); frame(B, C, R + 0.09, 1); G.use(COFFER, { sty: STY.tmShell, rough: 0.9, ao: 0.62 }); side(C, R + 0.09, R + 0.19); G.use(COFFER, { sty: STY.tmShell, rough: 0.9, ao: 0.74 }); patch(G, ...C, R + 0.19, 2, 1); }
    else { G.use(COFFER, { sty: STY.tmShell, rough: 0.9, ao: 0.72 }); patch(G, ...B, R); } } // from afar a darker field does for the hollow
  G.use(RIB, { sty: STY.tmShell, rough: 0.9 }); patch(G, -90 * deg, 90 * deg, ROWS.at(-1), 90 * deg, R, near ? 22 : 11, near ? 4 : 2);
}
const inner = n => [[-6.74, 4.7], [-R, 4.7], [-R, CZ], ...Array.from({ length: n - 1 }, (_, i) => { const p = (-90 + 180 * (i + 1) / n) * deg; return [R * Math.sin(p), CZ - R * Math.cos(p)]; }), [R, CZ], [R, 4.7], [6.74, 4.7]];

// ---- the order of the block ----
// Flat Corinthian capital w wide and h high on the plane z = 0, its top at y = 0.
function flatCap(G, w, h) {
  const C = G.C; G.C = tint(C, 0.74); G.quad(-w / 2, -h, 0.02, w / 2, -h, 0.02, w / 2 + 0.03, -h * 0.13, 0.07, -w / 2 - 0.03, -h * 0.13, 0.07); G.C = C;
  for (let i = 0; i < 4; i++) { G.at(w * (i - 1.5) / 4.1, 0, 0); acanthus(G, 0.03, -h, h * 0.4, w * 0.25, 0.24); } for (let i = 0; i < 5; i++) { G.at(w * (i - 2) / 4.2, 0, 0); acanthus(G, 0.05, -h * 0.94, h * 0.62, w * 0.22, 0.26); } G.at(0, 0, 0);
  for (const e of [-1, 1]) { coil(G, [[0.02, -h * 0.5], [0.08, -h * 0.36], [0.2, -h * 0.22], [0.3, -h * 0.155], ...spiral(0.34, -h * 0.262, h * 0.112, h * 0.03, 105, -280, 7)], 0.08, -0.04, e * 0.7, { x: e * (w / 2 - 0.06), z: 0 }); coil(G, [[0.05, -h * 0.5], [0.1, -h * 0.34], [0.16, -h * 0.2], ...spiral(0.19, -h * 0.25, h * 0.08, h * 0.02, 100, -260, 6)], 0.07, -0.035, e * 0.2, { x: e * 0.16, z: 0 }); }
  mould(G, [[-w / 2 - 0.02, -0.03], [-w / 2 - 0.02, 0.05], [w / 2 + 0.02, 0.05], [w / 2 + 0.02, -0.03]], [[0.06, -h * 0.13], [0.13, -h * 0.075], [0.15, -h * 0.06], [0.24, -h * 0.05], [0.24, 0]]); G.C = tint(C, 0.7); G.quad(-w / 2 - 0.26, -h * 0.05, 0, w / 2 + 0.26, -h * 0.05, 0, w / 2 + 0.26, -h * 0.05, 0.29, -w / 2 - 0.26, -h * 0.05, 0.29); G.C = C;
}
// One corner of the block, front right: pedestal, column, and the flat pier on the side.
const PED = [[6.35, 4.7], [6.35, 5.78], [8.25, 5.78], [8.25, 4.6], [9.05, 4.6], [9.05, 2.6], [8.3, 2.6]], PIER = [[8.45, 4.42], [8.9, 4.42], [8.9, 2.75], [8.3, 2.75]];
function corner(G, D, near) {
  G.use(STONE, { sty: STY.tmWall, rough: 0.92, seed: 21 }); mould(G, PED, near ? [[0.26, 72.9], [0.26, 73.62], [0.2, 73.7], [0.2, 73.8], [0.1, 73.9], [0.04, 74.0], [0, 74.08], [0, 76.18], [0.05, 76.23], [0.05, 76.32], [0.13, 76.42], [0.24, 76.5], [0.3, 76.55], [0.3, 76.73], [0.24, 76.79], [0.2, Y.pedestal]] : [[0.26, 72.9], [0.26, 73.7], [0, 74.05], [0, 76.25], [0.3, 76.52], [0.3, 76.75], [0.2, Y.pedestal]]);
  const Q = shift(PED, 0.2); G.cap2([...Q, [8.3, 4.38], [8.03, 4.38], [8.03, 4.66]], Y.pedestal);
  line(G, [[8.07, 4.7], [8.07, 4.42], [8.45, 4.42]], Y.pedestal, Y.cap); G.use(STONE, { sty: STY.tmShaft, rough: 0.92, seed: 33 });
  mould(G, PIER, near ? [[0.12, Y.pedestal], [0.12, 77.08], [0.1, 77.16], [0.05, 77.22], [0.03, 77.27], [0.07, 77.33], [0.06, 77.4], [0.02, 77.45], [0, 77.55], [0, Y.cap]] : [[0.12, Y.pedestal], [0.12, 77.1], [0, 77.5], [0, Y.cap]]);
  G.at(7.36, 0, 4.98); shaft(G, 0.6, 0.52, 77.5, Y.cap - 0.1, near ? 28 : 10); G.at(0, 0, 0);
  if (near) { D.use(PALE, { sty: STY.tmCarved, rough: 0.92 }); D.at(7.36, Y.pedestal, 4.98); atticBase(D, 0.6, { seg: 24 }); D.at(7.36, Y.cap, 4.98); corinthianCapital(D, 0.52, 1.28); D.at(0, 0, 0); const F = blank(); F.use(PALE, { sty: STY.tmCarved, rough: 0.92 }); flatCap(F, 1.67, 1.28); stamp(D, F, 8.9, Y.cap, 3.585, Math.PI / 2); }
  else { G.use(DARK, { sty: STY.tmCarved, rough: 0.92 }); G.at(7.36, 0, 4.98); G.lathe(0, 0, [[0.78, Y.pedestal], [0.78, 77.3], [0.6, 77.5]], 8); G.lathe(0, 0, [[0.55, Y.cap - 1.28], [0.7, Y.cap - 0.5], [0.84, Y.cap]], 8, { smooth: true }); G.at(0, 0, 0); mould(G, PIER, [[0.03, Y.cap - 1.28], [0.1, Y.cap - 0.5], [0.24, Y.cap]]); }
}
// A bracket under the cornice: w wide, h high, l long, its end rolled up. It hangs from y = 0 and points along +z.
const bracket = near => { const T = blank(), w = 0.27, L = near ? [[0, -0.27], [0.34, -0.25], [0.56, -0.2], [0.68, -0.21], [0.78, -0.2], [0.84, -0.14], [0.84, -0.07], [0.8, 0]] : [[0, -0.27], [0.8, -0.16], [0.82, 0]]; T.use(PALE, { sty: STY.tmCarved, rough: 0.92 }); for (let i = 0; i + 1 < L.length; i++) { const [a, p] = L[i], [b, q] = L[i + 1]; T.quad(-w / 2, p, a, w / 2, p, a, w / 2, q, b, -w / 2, q, b); } for (const e of [-1, 1]) for (let i = 0; i + 1 < L.length; i++) { const [a, p] = L[i], [b, q] = L[i + 1]; e > 0 ? T.quad(w / 2, p, a, w / 2, 0, a, w / 2, 0, b, w / 2, q, b) : T.quad(-w / 2, 0, a, -w / 2, p, a, -w / 2, q, b, -w / 2, 0, b); } return T; };
// Brackets along a closed outline, `out` before it, one in each corner region and evenly between.
function brackets(G, P, y, out, pitch, T) { const n = P.length; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 1.2) continue; const t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], m = [-t[1], t[0]], k = Math.max(1, Math.round((l - 0.3) / pitch)), r = Math.atan2(m[0], m[1]); for (let j = 0; j <= k; j++) { const u = 0.15 + (l - 0.3) * j / k; stamp(G, T, a[0] + t[0] * u + m[0] * out, y, a[1] + t[1] * u + m[1] * out, r); } } }

function block(G, D, near) {
  const stone = (c = STONE, s = STY.tmWall, o = {}) => G.use(c, { sty: s, rough: 0.92, ...o });
  // wall with the arch, sides, back
  stone(); arched(G, near); for (const e of [-1, 1]) { const P = e > 0 ? [[8.3, 2.8], [8.3, -2.8]] : [[-8.3, -2.8], [-8.3, 2.8]]; line(G, P, 73, Y.cap); } line(G, [[8.07, -4.7], [-8.07, -4.7]], 73, Y.cap);
  // corners: drawn once on the right, laid over to the left, both turned round for the back
  { const A = blank(), B = near ? blank() : null; corner(A, B, near); mirror(A); if (B) mirror(B); stamp(G, A); stamp(G, A, 0, 0, 0, Math.PI, { tone: 0.97 }); if (B) { stamp(D, B); stamp(D, B, 0, 0, 0, Math.PI, { tone: 0.97 }); } }
  // the shell with its wall and the moulding at the springing
  const seg = near ? 36 : 12, I = inner(seg); G.use(CREAM, { sty: STY.tmShell, rough: 0.9, seed: 5 }); mould(G, I.slice(2, -2), [[0, 74.3], [0, 79.62]], { soft: 20 }); stone(PALE, STY.tmCarved); mould(G, I, near ? [[0, 79.6], [0.03, 79.61], [0.03, 79.72], [0.07, 79.79], [0.07, 79.87], [0.13, 79.94], [0.17, 80.05], [0.17, 80.17], [0.1, 80.25], [0, Y.spring]] : [[0, 79.6], [0.07, 79.8], [0.17, 80.1], [0, Y.spring]], { soft: 20 }); coffers(G, near);
  // archivolt in three steps
  stone(PALE, STY.tmCarved); { const P = near ? [[R, 4.68], [R, 4.79], [6.24, 4.79], [6.26, 4.83], [6.43, 4.83], [6.45, 4.88], [6.58, 4.88], [6.62, 4.95], [6.7, 4.98], [6.74, 4.96], [6.74, 4.68]] : [[R, 4.68], [R, 4.8], [6.66, 4.92], [6.74, 4.68]], m = near ? 44 : 16; for (let k = 0; k + 1 < P.length; k++) net(G, m, 1, (i, j) => { const [r, z] = P[k + j], a = Math.PI * (1 - i / m); return [r * Math.cos(a), Y.spring + r * Math.sin(a), z]; }); }
  keystone(near ? D : G, near);
  // beam, frieze, cornice
  stone(DARK, STY.tmCarved); G.cap2(BEAM, Y.cap, false); stone(PALE, STY.tmCarved);
  mould(G, BEAM, near ? [[0, Y.cap], [0, 87.74], [0.03, 87.75], [0.03, 87.94], [0.06, 87.95], [0.06, 88.1], [0.1, 88.13], [0.16, 88.22], [0.16, 88.27], [0, 88.29]] : [[0, Y.cap], [0.16, 88.27], [0, 88.29]], { closed: true });
  stone(); mould(G, BEAM, [[0, 88.29], [0, 88.9]], { closed: true }); stone(PALE, STY.tmCarved); mould(G, BEAM, near ? [[0, 88.9], [0.05, 88.94], [0.08, 89.0], [0.08, 89.28], [0.2, 89.29], [0.25, 89.35], [0.27, 89.38], [0.27, 89.66]] : [[0, 88.9], [0.16, 89.05], [0.27, 89.66]], { closed: true });
  stone(DARK, STY.tmCarved); G.cap2(shift(EDGE, -0.14, true), 89.65, false); stone(PALE, STY.tmCarved); mould(G, EDGE, near ? [[-0.14, 89.64], [-0.14, 89.86], [-0.11, 89.88], [-0.1, 89.94], [-0.03, 90.02], [0, 90.1], [0, Y.cornice]] : [[-0.14, 89.64], [-0.14, 89.88], [0, 90.08], [0, Y.cornice]], { closed: true });
  G.use(METAL, { sty: STY.tmMetal, rough: 0.6 }); G.loft(EDGE, Y.cornice, shift(ATT, 0.13, true), 90.46);
  if (near) { D.use(PALE, { sty: STY.tmCarved, rough: 0.92 }); dentils(D, [...shift(BEAM, 0.08, true), shift(BEAM, 0.08, true)[0]], 89.04, 0.13, 0.22, 0.11, 0.085); brackets(D, BEAM, 89.65, 0.27, 0.62, bracket(true)); } else brackets(G, BEAM, 89.65, 0.27, 3.1, bracket(false));
  // attic: a base of the old stone, plain fields, a cap of sheet metal, and the basin behind it that nobody sees from below
  stone(DARK); mould(G, ATT, near ? [[0.13, 90.42], [0.13, 91.2], [0.04, 91.3], [0, 91.31]] : [[0.13, 90.42], [0.13, 91.2], [0, 91.31]], { closed: true }); stone(ATTIC, STY.tmAttic, { seed: 9 }); mould(G, ATT, [[0, 91.31], [0, 93.06]], { closed: true }); stone(PALE, STY.tmCarved); mould(G, ATT, near ? [[0, 93.06], [0.07, 93.08], [0.12, 93.18], [0.33, 93.24], [0.38, 93.34], [0.38, 93.44]] : [[0, 93.06], [0.33, 93.24], [0.38, 93.44]], { closed: true });
  G.use(METAL, { sty: STY.tmMetal, rough: 0.55 }); mould(G, ATT, [[0.38, 93.44], [0.4, 93.44], [0.4, 93.5]], { closed: true }); G.loft(shift(ATT, 0.4, true), 93.5, RIDGE, Y.top); mould(G, BASIN, [[0, Y.top], [-0.9, 93.5]], { closed: true }); stone(ATTIC, STY.tmAttic); mould(G, BASIN, [[-0.9, 93.5], [-0.95, 93.0], [-2.05, 92.98], [-2.05, 91.15]], { closed: true }); G.use(0x8d8c86, { sty: STY.tmShell, rough: 0.95 }); G.cap2(shift(BASIN, -2.05, true), 91.15);
  // doors from the colonnades, dark
  for (const e of [-1, 1]) { G.use(PALE, { sty: STY.tmCarved, rough: 0.92 }); const x = e * 8.3, a = e > 0 ? 0 : 0.05, b = e > 0 ? 0.05 : 0; G.box(x - a, 77.45, -0.78, x + b, 77.62, 0.78, ''); for (const z of [-0.69, 0.69]) G.box(x - a, Y.floor - 0.1, z - 0.09, x + b, 77.45, z + 0.09, ''); G.use(0x3c3a33, { sty: STY.tmIron, rough: 0.5 }); G.quad(x + e * 0.015, 75, e * 0.6, x + e * 0.015, 75, -e * 0.6, x + e * 0.015, 77.45, -e * 0.6, x + e * 0.015, 77.45, e * 0.6); }
  if (near) { for (const s of [1, -1]) { const T = blank(); T.use(PALE, { sty: STY.tmCarved, rough: 0.92 }); carved(T, s, { R: 6.74, spring: Y.spring, top: Y.cap, x1: 6.78 }); stamp(D, T, 0, 0, 4.7); }
    D.use(0x1d1d1b, { sty: STY.tmIron, rough: 0.9 }); for (let i = -3; i <= 3; i++) { const p = i * 21 * deg, q = [Math.sin(p) * (R - 0.012), CZ - Math.cos(p) * (R - 0.012)]; D.at(q[0], 79.25, q[1], -p); D.quad(-0.05, -0.05, 0, 0.05, -0.05, 0, 0.05, 0.05, 0, -0.05, 0.05, 0); } D.at(0, 0, 0); // fixings of the lamps
    D.use(0x77797a, { sty: STY.tmIron, rough: 0.5 }); for (const x of [-5.6, 5.6]) { D.tube(x, Y.top - 0.05, 4.5, x, Y.top + 0.25, 5.1, 0.025, 0.025, 6); D.tube(x, Y.top + 0.25, 5.1, x, Y.top + 0.3, 6.1, 0.022, 0.022, 6); D.at(x, Y.top + 0.27, 6.2, 0); D.box(-0.16, -0.06, -0.14, 0.16, 0.07, 0.2, ''); D.at(0, 0, 0); } }
}
// The front wall with its round opening, its sides going back to the shell.
function arched(G, near) {
  const seg = near ? 40 : 12, H = arc(0, Y.spring, R, R, 180, 0, seg), y0 = 74.3, z = 4.7, q = (a, b, c, d, e, f, g, h) => G.quad8(a, b, z, c, d, z, e, f, z, g, h, z, a, b, c, d, e, f, g, h); q(-8.07, y0, -R, y0, -R, Y.cap, -8.07, Y.cap); q(R, y0, 8.07, y0, 8.07, Y.cap, R, Y.cap);
  for (let i = 0; i < seg; i++) { const [a, b] = H[i], [c, d] = H[i + 1]; q(a, b, c, d, c, Y.cap, a, Y.cap); } G.use(PALE, { sty: STY.tmShaft, rough: 0.92 }); net(G, seg, 1, (i, j) => [H[i][0], H[i][1], j ? z : CZ]); G.quad(-R, y0, z, -R, y0, CZ, -R, Y.spring, CZ, -R, Y.spring, z, 0, y0, 0.9, Y.spring); G.quad(R, y0, CZ, R, y0, z, R, Y.spring, z, R, Y.spring, CZ, 0, y0, 0.9, Y.spring); G.use(STONE, { sty: STY.tmWall, rough: 0.92 });
}
// The keystone: a bracket with five hollows, leaning forward, under a small cap.
function keystone(G, near) {
  G.use(PALE, { sty: STY.tmCarved, rough: 0.92, seed: 3 }); const y0 = Y.spring + R - 0.06, y1 = Y.cap, w = t => 0.62 + 0.09 * t, zf = t => 5.0 + 0.1 * Math.sin(t * 2.6) + 0.22 * t * t, m = near ? 30 : 1, n = near ? 6 : 1;
  net(G, m, n, (i, j) => { const t = j / n, s = i / m * 2 - 1, f = near && Math.abs(s) < 0.9 ? 0.035 * Math.abs(Math.sin((s + 0.9) / 1.8 * Math.PI * 5)) : 0; return [s * w(t), y0 + (y1 - 0.18 - y0) * t, zf(t) - f]; }, { tone: near ? (i, j) => { const s = i / m * 2 - 1; return Math.abs(s) < 0.9 && Math.abs(Math.sin((s + 0.9) / 1.8 * Math.PI * 5)) > 0.8 ? 0.84 : 1; } : null });
  for (const e of [-1, 1]) for (let j = 0; j < n; j++) { const a = j / n, b = (j + 1) / n, Y0 = y0 + (y1 - 0.18 - y0) * a, Y1 = y0 + (y1 - 0.18 - y0) * b; e > 0 ? G.quad(w(a), Y0, zf(a), w(a), Y0, 4.6, w(b), Y1, 4.6, w(b), Y1, zf(b)) : G.quad(-w(a), Y0, 4.6, -w(a), Y0, zf(a), -w(b), Y1, zf(b), -w(b), Y1, 4.6); }
  G.quad(-w(0), y0, 4.6, w(0), y0, 4.6, w(0), y0, zf(0), -w(0), y0, zf(0)); mould(G, [[-0.71, 4.7], [-0.71, 5.3], [0.71, 5.3], [0.71, 4.7]], [[0, y1 - 0.18], [0.05, y1 - 0.15], [0.07, y1 - 0.06], [0.07, y1]]);
}

// ---- the colonnades ----
function wing(G, D, near) { // x > 0
  const X1 = 25.12, Z = 2.57, P = [[8.3, Z], [X1, Z], [X1, -Z], [8.3, -Z]], stone = (c = STONE, s = STY.tmShaft) => G.use(c, { sty: s, rough: 0.92, seed: 12 });
  const all = [...COLS, 8.42].flatMap(x => [[x, ROW], [x, -ROW]]), base = once(() => { const T = blank(); T.use(PALE, { sty: STY.tmCarved, rough: 0.92 }); atticBase(T, 0.4, { seg: 18 }); return T; }), cap = once(() => { const T = blank(); T.use(PALE, { sty: STY.tmCarved, rough: 0.92 }); ionicCapital(T, 0.335); return T; });
  stone(); for (const [i, [x, z]] of all.entries()) { G.at(x, 0, z); G.C = tint(G.C, 1); shaft(G, 0.405, 0.335, Y.floor + 0.44, Y.beam - 0.06, near ? 20 : z > 0 ? 6 : 4); G.at(0, 0, 0); if (near) { stamp(D, base(), x, Y.floor, z, 0, { tone: 0.97 + 0.02 * (i % 4) }); stamp(D, cap(), x, Y.beam, z, 0, { tone: 0.97 + 0.02 * (i % 3) }); } else { G.box(x - 0.56, Y.floor - 0.05, z - 0.56, x + 0.56, Y.floor + 0.3, z + 0.56, 'b'); if (z > 0) { G.at(x, Y.beam, z); ionicBlock(G, 0.335); G.at(0, 0, 0); } else G.box(x - 0.44, Y.beam - 0.36, z - 0.4, x + 0.44, Y.beam, z + 0.4, 'tb'); } }
  // beam in two steps, frieze, small cornice
  stone(DARK, STY.tmCarved); G.cap2([[8.3, Z], [X1, Z], [X1, 1.79], [8.3, 1.79]], Y.beam, false); G.cap2([[8.3, -1.79], [X1, -1.79], [X1, -Z], [8.3, -Z]], Y.beam, false); G.cap2([[X1 - 0.78, 1.79], [X1, 1.79], [X1, -1.79], [X1 - 0.78, -1.79]], Y.beam, false);
  stone(PALE, STY.tmShell); line(G, [[X1 - 0.78, 1.79], [8.3, 1.79]], Y.beam, 81.1); line(G, [[8.3, -1.79], [X1 - 0.78, -1.79]], Y.beam, 81.1); line(G, [[X1 - 0.78, -1.79], [X1 - 0.78, 1.79]], Y.beam, 81.1); G.cap2([[8.3, 1.79], [X1 - 0.78, 1.79], [X1 - 0.78, -1.79], [8.3, -1.79]], 81.08, false); if (near) for (const x of COLS.slice(0, -1)) { D.use(PALE, { sty: STY.tmShell, rough: 0.9 }); D.box(x - 0.26, 80.82, -1.79, x + 0.26, 81.09, 1.79, 'tlr'); }
  stone(PALE, STY.tmCarved); mould(G, P, near ? [[0, Y.beam], [0, 80.76], [0.03, 80.77], [0.03, 81.0], [0.07, 81.03], [0.11, 81.1], [0.11, 81.15], [0, 81.17]] : [[0, Y.beam], [0.03, 81.0], [0.11, 81.14], [0, 81.17]]); stone(STONE, STY.tmWall); mould(G, P, [[0, 81.17], [0, 81.84]]);
  stone(PALE, STY.tmCarved); mould(G, P, near ? [[0, 81.84], [0.05, 81.88], [0.07, 81.94], [0.07, 82.14], [0.17, 82.15], [0.22, 82.22], [0.24, 82.28], [0.48, 82.29], [0.48, 82.45], [0.52, 82.47], [0.57, 82.56], [0.61, 82.62], [0.61, Y.eave], [0.5, 82.72]] : [[0, 81.84], [0.22, 82.2], [0.48, 82.3], [0.48, 82.45], [0.61, 82.62], [0.61, Y.eave], [0.5, 82.72]]); if (near) { D.use(PALE, { sty: STY.tmCarved, rough: 0.92 }); dentils(D, shift(P, 0.07), 81.96, 0.1, 0.16, 0.085, 0.06); }
  // roof and balustrade: a plinth, a pier over every column, five balusters between two, nine at the end
  G.use(0x8f8d86, { sty: STY.tmShell, rough: 0.95 }); { const A = shift(P, 0.5), T = [[8.3, 0.2], [X1 - 2, 0.2], [X1 - 2, -0.2], [8.3, -0.2]]; G.loft(A, 82.72, [[8.3, Z], [X1, Z], [X1, -Z], [8.3, -Z]], 82.86, { skip: i => i === 3 }); G.loft([[8.3, 2.1], [X1 - 0.47, 2.1], [X1 - 0.47, -2.1], [8.3, -2.1]], 83.02, T, 83.16, { skip: i => i === 3 }); G.cap2(T, 83.16); }
  const rail = (T, y0, y1, a, b) => { const Q = [[8.3, a], [X1 - (Z - a), a], [X1 - (Z - a), -a], [8.3, -a]], S = [[8.3, b], [X1 - (Z - b), b], [X1 - (Z - b), -b], [8.3, -b]]; line(T, Q, y0, y1); if (near) line(T, S.slice().reverse(), y0, y1); for (let i = 0; i < 3; i++) for (const [y, up] of [[y1, true], [y0, false]]) { const [p, q] = [Q[i], Q[i + 1]], [r, s] = [S[i], S[i + 1]]; up ? T.quad(p[0], y, p[1], q[0], y, q[1], s[0], y, s[1], r[0], y, r[1]) : T.quad(r[0], y, r[1], s[0], y, s[1], q[0], y, q[1], p[0], y, p[1]); } };
  stone(PALE, STY.tmCarved); rail(G, 82.8, 83.14, 2.5, 2.1); rail(G, 84.1, Y.rail - 0.08, 2.5, 2.1); rail(G, Y.rail - 0.08, Y.rail, 2.54, 2.06);
  for (const x of [...COLS, 8.56]) for (const e of [-1, 1]) G.box(x - 0.27 + (x > 24 ? 0.06 : 0), 83.1, e * 2.3 - 0.24, x + 0.27 + (x > 24 ? 0.06 : 0), 84.14, e * 2.3 + 0.24, near || e > 0 || x > 24 ? 'tb' : 'tblr'); const B = once(() => { const T = blank(); T.use(PALE, { sty: STY.tmCarved, rough: 0.92 }); near ? baluster(T, 0.98, 0.105, 7) : T.box(-0.075, 0, -0.075, 0.075, 0.98, 0.075, 'tb'); return T; }), to = near ? D : G, thin = once(() => { const T = blank(); T.use(PALE, { sty: STY.tmCarved, rough: 0.92 }); T.box(-0.12, 0, -0.06, 0.12, 0.98, 0.06, 'tblr'); return T; }), put = (x, z) => stamp(to, near || Math.abs(z) < 2.2 ? B() : thin(), x, 83.13, z);
  const S = [8.56, ...COLS]; for (let i = 0; i + 1 < S.length; i++) { const a = S[i] + 0.27, l = S[i + 1] - S[i] - 0.54, n = near ? 5 : 2; for (const e of [-1, 1]) for (let k = 0, m = near || e > 0 ? n : 1; k < m; k++) put(a + l * (k + 0.5) / m, e * 2.3); } { const n = near ? 10 : 4; for (let k = 0; k < n; k++) put(X1 - 0.27, -2.06 + 4.12 * (k + 0.5) / n); }
  // what carries the floor: its edge towards the steps belongs to the ground, the plinth below it closes the gap
  stone(PALE, STY.tmCast); line(G, [[8.3, 2.62], [X1 + 0.18, 2.62], [X1 + 0.18, -2.62], [8.3, -2.62]], 72.9, Y.floor - 0.02);
}

// ---- before the Temple ----
// A bowl of cast stone on a square pedestal, 1.6 m high; what grows in it: garden (temple.ground.js).
export const BOWLS = [[-114.5, -26.95, 72.86], [-114.45, -10.3, 72.86], [-114.35, 12.45, 72.9], [-114.2, 28.25, 72.9]];
const local = (u, v) => { const a = u - MIDDLE[0], b = -(v - MIDDLE[1]), c = Math.cos(LEAN), s = Math.sin(LEAN); return [b * c + a * s * -1, a * c + b * s]; }; // from the axes of the bowl to those of the Temple
function bowl(G, x, z, y, near) {
  G.use(CAST, { sty: STY.tmCast, rough: 0.94, seed: Math.round(x * 7) & 255 }); const P = [[-0.5, 0.5], [0.5, 0.5], [0.5, -0.5], [-0.5, -0.5]].map(([a, b]) => [x + a, z + b]); mould(G, P, near ? [[0.14, y - 0.3], [0.14, y + 0.2], [0.1, y + 0.24], [0.04, y + 0.3], [0, y + 0.34], [0, y + 0.86], [0.04, y + 0.9], [0.1, y + 0.95], [0.12, y + 0.98], [0.12, y + 1.06], [0, y + 1.08]] : [[0.14, y - 0.3], [0.14, y + 0.24], [0, y + 0.34], [0, y + 0.9], [0.12, y + 1.08]], { closed: true }); G.cap2(P, y + 1.08);
  G.lathe(x, z, near ? [[0.34, y + 1.08], [0.36, y + 1.11], [0.48, y + 1.14], [0.6, y + 1.21], [0.67, y + 1.3], [0.69, y + 1.4], [0.67, y + 1.5], [0.63, y + 1.56], [0.585, y + 1.58], [0.55, y + 1.56], [0.53, y + 1.5], [0.53, y + 1.44]] : [[0.34, y + 1.08], [0.6, y + 1.2], [0.69, y + 1.4], [0.6, y + 1.58], [0.53, y + 1.44]], near ? 32 : 6, { smooth: true }); G.use(0x4a3c2a, { sty: STY.tmShell, rough: 1 }); G.lathe(x, z, [[0.54, y + 1.45], [0, y + 1.49]], near ? 16 : 6);
}

// The low building behind the shell: rooms for the musicians, two doors, a flat roof behind a coping.
function back(G, D, near) {
  const P = [[8.75, -5.4], [8.75, -14.1], [-8.75, -14.1], [-8.75, -5.4]]; G.use(ATTIC, { sty: STY.tmAttic, rough: 0.93, seed: 31 }); mould(G, P, [[0.05, 73.9], [0.05, 74.95], [0, 75.0], [0, 77.3]]); G.use(PALE, { sty: STY.tmCast, rough: 0.93 }); mould(G, P, [[0, 77.3], [0.07, 77.36], [0.07, 77.62], [-0.28, 77.64], [-0.28, 77.42]]); G.use(0x9a978d, { sty: STY.tmShell, rough: 0.95 }); G.cap2([[-8.5, -5.4], [8.5, -5.4], [8.5, -13.85], [-8.5, -13.85]], 77.42);
  const T = D; if (near) for (const x of [-4.6, 4.9]) { T.use(0x4c5550, { sty: STY.tmIron, rough: 0.6 }); T.box(x - 0.95, 74.6, -14.16, x + 0.95, 76.85, -14.02, 'bf'); if (near) { T.use(PALE, { sty: STY.tmCarved, rough: 0.92 }); T.box(x - 1.15, 74.5, -14.22, x - 0.95, 77.05, -14.0, 'b'); T.box(x + 0.95, 74.5, -14.22, x + 1.15, 77.05, -14.0, 'b'); T.box(x - 0.95, 76.85, -14.22, x + 0.95, 77.05, -14.0, 'lr'); T.use(0x26292a, { sty: STY.tmIron, rough: 0.5 }); T.box(x - 0.012, 74.6, -14.175, x + 0.012, 76.85, -14.15, 'tb'); T.tube(x + 0.1, 75.5, -14.21, x + 0.1, 75.85, -14.21, 0.013, 0.013, 6); } }
  if (near) { T.use(METAL, { sty: STY.tmMetal, rough: 0.5 }); for (const [x, z, h] of [[-3.1, -8.4, 0.9], [-5.9, -10.8, 0.6], [5.6, -9.2, 1.05]]) { T.box(x - 0.55, 77.42, z - 0.45, x + 0.55, 77.42 + h, z + 0.45, 'b'); } }
}

export function temple(ctx, near) {
  const G = ctx.geo(0, 1 << 15), D = near ? ctx.geo(0, 1 << 16) : null, out = (name, g, o) => { if (g?.n) { settle(g, ...AT, ROT); ctx.put(name, g, o); } };
  block(G, D, near); back(G, D, near); { const W = blank(), F = near ? blank() : null; wing(W, F, near); stamp(G, W); reflect(W, G); if (F) { stamp(D, F); reflect(F, D); } }
  for (const [u, v, y] of BOWLS) bowl(G, ...local(u, v), y, near);
  out('Temple of Music', G); out('Temple of Music, carving', D, { feature: 0.05 });
}
export default temple;
