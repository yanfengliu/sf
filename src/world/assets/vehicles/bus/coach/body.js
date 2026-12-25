// Side walls of the high coach: skirt with its flaps, mouldings, the band of glass, flanges round the wheels.
import { E, rect, poly, and, bool, ring, outline, lift, flatFill, dress, drawn, label, box, tube, face, range, wire, mixd, clamp } from '../mesh.js';
import { L } from '../look.js';
import { marker, dot } from '../roof.js';
import { Y, HALF, wallC, pillar, PANES, LIFT, DOOR, JOINTS, END, ARCHES, PAINT, low } from './plan.js';

const J = 0.0040, G = E.GAP;
export const GAPS = { [G]: [[0.0006, -0.0010, 0.5, 0.86, -1], [0.0050, -0.0085, 0.7, 0.7, L.dark]] };
// The wall as a surface, chart (z, y): slow waves in the sheets and a few dents low down; only the normals move.
const DENTS = [[1, 1.9, 0.62, 0.20, 0.035], [1, -2.6, 0.45, 0.16, 0.045], [1, 6.8, 0.60, 0.20, 0.040], [-1, -0.9, 0.55, 0.22, 0.035], [-1, 2.1, 0.44, 0.15, 0.050], [-1, 6.7, 0.75, 0.22, 0.035], [1, 5.0, 1.55, 0.35, 0.018], [-1, 3.2, 1.60, 0.35, 0.018]];
export function wall(sg, calm = false) {
  const H = new Float64Array(6), e = 2e-3; return { sg, at(z, y) { let ny = y > 2.92 ? (wallC(y - e) - wallC(y + e)) / (2 * e) : 0, nz = 0; if (!calm) { const s = sg * 2.9; nz += 0.0036 * Math.sin(z * 4.3 + s + y * 2.1) + 0.0028 * Math.sin(z * 10.7 - y * 5.3 + s * 2); ny += 0.0050 * Math.sin(y * 8.9 + z * 1.3 + s) + 0.003 * Math.sin(z * 6.1 + y * 12.7 - s); for (const d of DENTS) if (d[0] === sg) { const dz = z - d[1], dy = y - d[2], q = (dz * dz + dy * dy) / (d[3] * d[3]); if (q < 4) { const g = Math.exp(-q * 1.6) * d[4] / d[3] * 1.8; nz += dz * g; ny += dy * g; } } }
    const l = 1 / Math.sqrt(1 + ny * ny + nz * nz); H[0] = sg * wallC(y); H[1] = y; H[2] = z; H[3] = sg * l; H[4] = ny * l; H[5] = nz * l; return H; } };
}
const box4 = (a0, a1, b0, b1, f = [0, 0, 0, 0]) => [[a0, b0, f[0]], [a1, b0, f[1]], [a1, b1, f[2]], [a0, b1, f[3]]], ALL = [G, G, G, G];
// Fill loops, split where the paint changes.
export function coat(b, S, loops, bands, lod, da, db, up = 0) {
  if (!loops.length) return; for (const [lo, hi, m] of bands) { const part = bands.length < 2 ? loops : and(loops, [[-99, lo - up * 96.5, 0], [99, lo + up * 101.5, 0], [99, hi + up * 101.5, 0], [-99, hi - up * 96.5, 0]]); if (!part.length) continue; b.use(L[m]); const R = flatFill(b, S, part, da, db); if (!lod) dress(b, R, GAPS); }
}
// ---------------------------------------------------------------- flanges round the wheels
const inRound = (A, z, y) => { if (z < A.z0 || z > A.z1 || y > A.top) return false; const cz = clamp(z, A.z0 + A.r, A.z1 - A.r), cy = Math.min(y, A.top - A.r); return y <= A.top - A.r || Math.hypot(z - cz, y - cy) <= A.r; };
export const archLoop = (A, d = 0, n = 5) => outline([[A.z0, -0.2, 0.004], [A.z1, -0.2, 0.004], [A.z1, A.top, A.r], [A.z0, A.top, A.r]], d, n).map(p => [p[0], p[1], 0]);
// Points of the opening from its rear foot over the top to the front one: [z, y, outwards z, outwards y, place on the outline z, y]
function opening(A, n) {
  const o = [], add = (z, y, nz, ny) => { let a = 0, c = 1.4; for (let i = 0; i < 22; i++) { const m = (a + c) / 2; if (inRound(A, z + nz * m, y + ny * m)) a = m; else c = m; } o.push([z, y, nz, ny, z + nz * a, y + ny * a]); }, last = A.open.length - 1;
  A.open.slice().reverse().forEach(([cz, cy, r], i) => { const tw = A.tip ? Math.asin((A.tip - cy) / r) : 0, w0 = i ? tw : 0, w1 = i < last ? Math.PI - tw : Math.PI; if (!i) add(cz + r, A.foot, 1, 0); for (let k = 0; k <= n; k++) { const w = mixd(w0, w1, k / n), c = Math.cos(w), s = Math.sin(w), t = A.tip ? clamp((s - 0.45) * 2) : 0; let nz = c, ny = s; if (A.tip && ((i < last && c < 0) || (i > 0 && c > 0))) { nz = c * (1 - 0.8 * Math.abs(c)); ny = 1; const l = Math.hypot(nz, ny); nz /= l; ny /= l; } void t; add(cz + c * r, cy + s * r, nz, ny); } if (i === last) add(cz - r, A.foot, -1, 0); });
  return o;
}
export function flange(b, sg, A, lod) {
  const n = [14, 6, 4][lod], O = opening(A, n), rows = lod === 2 ? [[0, 0.004, L.arch], [1, 0.012, L.arch], [1.02, -0.30, L.dark]] : lod ? [[0, 0.002, L.arch], [0.3, 0.030, L.arch], [1, 0.030, L.arch], [1.01, -0.03, L.dark], [1.01, -0.56, L.dark]] : [[0, -0.002, L.arch], [0.035, 0.012, L.arch], [0.30, 0.024, L.arch], [0.80, 0.035, L.arch], [1, 0.031, L.arch], [1.06, 0.010, L.arch], [0.86, 0.006, L.dark], [0.86, -0.56, L.dark]];
  // t 0 on the outline, 1 at the opening, beyond it towards the wheel; the wheel house itself is a little wider than the opening
  const at = ([z, y, nz, ny, oz, oy], [t, h]) => t <= 1 ? [mixd(oz, z, t), mixd(oy, y, t), h] : [z - nz * (t - 1), y - ny * (t - 1), h], R = rows.map(r => O.map(p => at(p, r)));
  for (let k = 0; k < rows.length - 1; k++) { b.use(rows[k + 1][2]); const deep = rows[k + 1][1] < -0.1, st = deep && !lod ? 2 : 1, id = [k, k + 1].map(q => R[q].map((p, i) => { const o = O[i], a = R[Math.max(0, k - (deep ? 0 : 1))][i], c = R[Math.min(rows.length - 1, k + 1 + (deep || k + 2 >= rows.length || rows[k + 2][1] < -0.1 ? 0 : 1))][i]; let da = Math.hypot(c[0] - a[0], c[1] - a[1]) * ((c[0] - a[0]) * o[2] + (c[1] - a[1]) * o[3] > 0 ? -1 : 1), dh = c[2] - a[2]; const l = Math.hypot(da, dh) || 1; da /= l; dh /= l; return b.v(sg * (HALF + p[2]), p[1], p[0], sg * Math.max(deep ? 0 : 0.02, da), -dh * -o[3] * -1, -dh * -o[2] * -1); })); const N = id[0].length; for (let i = 0; i < N - 1; i += st) { const j = Math.min(N - 1, i + st); b.t(id[0][i], id[0][j], id[1][j]); b.t(id[0][i], id[1][j], id[1][i]); } }
  if (lod < 2) { b.use(L.dark); const x = sg * (HALF - 0.56), Q = R.at(-1), c = A.open.map(([cz]) => b.v(x, 0.35, cz, sg, 0, 0)), id = Q.map(p => b.v(x, p[1], p[0], sg, 0, 0)), h = Math.ceil(Q.length / 2); for (let i = 0; i < id.length - 1; i++) face(b, c[A.open.length > 1 && i < h ? 1 : 0], id[i], id[i + 1]); }
}
// ---------------------------------------------------------------- bars along the wall: [[height above the wall, y, surface?], …] from bottom to top
export const along = (b, sg, z0, z1, sec, m, { n = 1, caps = true, crease = 0.75 } = {}) => { b.use(m); drawn(b, sec.map(([h, y, mm]) => [wallC(y) + h, y, mm]), range(z0, z1, (z1 - z0) / n), { sg, crease, m, caps }); };
const BELT = [[-0.001, 1.238], [0.006, 1.2405], [0.0100, 1.247], [0.0100, 1.262], [0.0045, 1.2665], [0.0045, 1.2715], [0.0100, 1.276], [0.0100, 1.290], [0.006, 1.2965], [-0.001, 1.299]], SILL = [[-0.001, 1.927, L.trim], [0.012, 1.930, L.lipG], [0.014, 1.936, L.trim], [0.014, 1.960, L.trim], [0.008, 1.966, L.trim], [0.008, 1.986, L.trim], [0.003, 1.996, L.seal], [-0.006, 2.001, L.seal]], DRIP = [[0.000, 2.934], [0.008, 2.939], [0.0095, 2.947], [0.0075, 3.008], [0.0105, 3.014], [0.0105, 3.030], [0.0055, 3.040], [-0.002, 3.043]];
const thin = S => [S[0], S[1], S.at(-2), S.at(-1)];
const rubY = z => 0.553 + 0.0085 * z;
// Rubber rail on the skirt, in pieces, with a dark clamp at every joint.
function rub(b, sg, cuts, lod) { const P = [[-0.002, -0.031], [0.022, -0.029], [0.030, -0.020], [0.031, 0.004], [0.026, 0.010], [0.031, 0.016], [0.028, 0.029], [-0.002, 0.033]], sec = lod ? [P[0], P[2], P[6], P[7]] : P; for (const [z0, z1] of cuts) { if (lod === 2) { b.use(L.rubber); label(b, lift(wall(sg, true), 0.02), z0, z1, rubY(z0) - 0.03, rubY(z0) + 0.03, null); continue; } const t = b.nv; along(b, sg, z0 + 0.002, z1 - 0.002, sec.map(([h, y]) => [h, 1 + y]), L.rubber); for (let i = t; i < b.nv; i++) b.P[i * 3 + 1] += rubY(b.P[i * 3 + 2]) - 1; if (!lod) for (const z of [z0 + 0.028, z1 - 0.028]) box(b, sg * (HALF + 0.018), rubY(z), z, 0.034, 0.070, 0.046, 0.004); } }

// ---------------------------------------------------------------- glass
const pane = (sg, seed) => { const base = wall(sg, true), H = new Float64Array(6); return { at(z, y) { const Q = base.at(z, y); for (let i = 0; i < 6; i++) H[i] = Q[i]; H[4] += 0.005 * Math.sin(y * 5.3 + seed * 1.7) + 0.003 * Math.sin(z * 7 + seed); H[5] += 0.0045 * Math.sin(z * 3.7 + seed * 2.9) + 0.003 * Math.sin(y * 9 - seed); return H; } }; };
const EDGE = [[0, -0.0080, -1, 0.1, L.dark], [0, 0.0004, -0.7, 0.7, L.frit], [0.0016, 0.0012, 0, 1, L.frit], [0.038, 0.0012, 0, 1, L.frit]], RUBBER = [[0, -0.001, -0.9, 0.4, L.seal], [0.004, 0.0070, -0.35, 0.95, L.seal], [0.0200, 0.0085, 0.15, 1, L.seal], [0.0290, 0.0010, 0.85, 0.5, L.seal], [0.0335, -0.0045, 0.4, 0.9, L.seal]];
export function glazing(b, S, sg, C, framed, lod, seed, m = L.glass) { const seg = [4, 2, 1][lod], fill = (d, h) => { b.use(lod === 2 ? L.farSide : m); flatFill(b, lift(pane(sg, seed), h), [outline(C, d, seg).map(p => [p[0], p[1], 0])], lod ? 9 : 0.75, lod ? 9 : 0.5); }; if (lod === 2) { fill(0.02, 0.002); return; } if (framed) { ring(b, S, C, lod ? [RUBBER[0], RUBBER[2], RUBBER[4]] : RUBBER, seg); fill(0.0330, -0.0045); } else { ring(b, S, C, lod ? [EDGE[1], EDGE[3]] : EDGE, lod ? 1 : 2); fill(0.0375, 0.0010); } }

function windows(b, P, sg, lod) {
  const S = wall(sg, true), N = PANES[sg > 0 ? 'right' : 'left'], y0 = 1.996, y1 = 2.938, framed = P.framed; const z1 = END.side + 0.004;
  // black behind and between the panes
  const hole = [], C = N.slice(0, -1).map((a, i) => { const c = N[i + 1], blank = sg > 0 && i === 2; if (blank) return null; const k = framed ? 0.0525 : 0.0045; return framed ? rect(a + (sg > 0 && i === 3 ? 0.090 : k), c - (sg > 0 && i === 3 ? 0.090 : k), y0 + 0.040, y1 - 0.045, 0.075) : rect(a + k, c - k, y0 + 0.006, y1 - 0.004, 0.012); });
  if (framed || lod === 2) { for (const c of C) if (c && framed) hole.push(outline(c, 0.003, [4, 2, 1][lod]).map(p => [p[0], p[1], 0])); let F = [box4(N[0] - 0.065, z1, y0, y1)]; for (const h of hole) F = bool(F, h, 'sub'); b.use(L.trim); flatFill(b, S, F, 9, 9); }
  else { b.use(L.dark); flatFill(b, lift(S, -0.0075), [box4(N[0] - 0.065, N[0] + 0.03, y0, y1), ...N.slice(1).map(z => box4(z - 0.03, z + 0.03, y0, y1))], 9, 9); if (sg > 0) { b.use(L.frit); flatFill(b, lift(S, 0.0012), [box4(N[2] + 0.004, N[3] - 0.004, y0 + 0.006, y1 - 0.004)], 9, 9); } b.use(L.trim); flatFill(b, lift(S, 0.001), [box4(N[0] - 0.068, N[0] - 0.004, y0, y1)], 9, 9); }
  C.forEach((c, i) => { if (c) glazing(b, S, sg, c, framed, lod, i * 1.3 + sg); });
}

// ---------------------------------------------------------------- what sits in the skirt
const slotIn = (b, S, z, y0, y1, w) => { const C = rect(z - w / 2, z + w / 2, y0, y1, 0.008); ring(b, S, C, [[0, 0.0004, 0.4, 0.9, L.dark], [0.004, -0.006, 0.8, 0.6, L.dark]], 1); b.use(L.dark); flatFill(b, lift(S, 0.0006), [outline(C, 0.0005, 1).map(p => [p[0], p[1], 0])], 9, 9); };
const line = (b, S, C, w = 0.0045) => { ring(b, lift(S, 0.0008), C, [[0, 0, 0, 1, L.dark], [w, 0, 0, 1, L.dark]], 2); }; // a flap in a flap: a thin dark joint
const latch = (b, S, z, y, w = 0.075, h = 0.10) => { const C = rect(z - w / 2, z + w / 2, y - h / 2, y + h / 2, 0.006); ring(b, S, C, [[0, 0.0005, -0.5, 0.8, L.steel], [0.004, 0.0035, 0, 1, L.steel], [0.010, 0.0030, 0.4, 0.9, L.steel]], 1); b.use(L.dark); label(b, lift(S, 0.0030), z - w * 0.36, z + w * 0.02, y - h * 0.38, y + h * 0.38, null); b.use(L.chrome2); label(b, lift(S, 0.0034), z + w * 0.02, z + w * 0.36, y - h * 0.38, y + h * 0.38, null); };
// Lamp that lights the ground beside the coach, sunk in a dark tray.
function flood(b, S, z, y, lod) { const C = rect(z - 0.094, z + 0.094, y - 0.056, y + 0.056, 0.014), D = rect(z - 0.066, z + 0.066, y - 0.036, y + 0.030, 0.012); if (lod) { b.use(L.dark); label(b, lift(S, 0.003), z - 0.094, z + 0.094, y - 0.056, y + 0.056, null); b.use(L.beam2); label(b, lift(S, 0.006), z - 0.064, z + 0.064, y - 0.034, y + 0.028, null); return; }
  ring(b, S, C, [[0, 0.0005, -0.4, 0.9, L.trim], [0.004, 0.0050, 0, 1, L.trim], [0.013, 0.0045, 0.3, 0.95, L.trim], [0.022, 0.0012, 0.9, 0.4, L.dark]], 2); b.use(L.dark); flatFill(b, lift(S, 0.0012), [outline(C, 0.020, 2).map(p => [p[0], p[1], 0])], 9, 9); ring(b, S, D, [[0, 0.0014, -1, 0.1, L.chrome2], [0.002, 0.0085, -0.4, 0.9, L.chrome2], [0.007, 0.0090, 0.3, 0.95, L.chrome2]], 2); b.use(L.flute); flatFill(b, lift(S, 0.0088), [outline(D, 0.0065, 2).map(p => [p[0], p[1], 0])], 9, 9); }
const refl = (b, S, z, y, w, h, m, lod) => { if (lod === 2) return; ring(b, S, rect(z - w / 2, z + w / 2, y - h / 2, y + h / 2, 0.004), [[0, 0, -1, 0.1, m], [0.0015, 0.006, -0.4, 0.9, m], [0.004, 0.0068, 0, 1, m]], 1); b.use(m); label(b, lift(S, 0.0068), z - w / 2 + 0.0038, z + w / 2 - 0.0038, y - h / 2 + 0.0038, y + h / 2 - 0.0038, null); };
const slits = (b, S, z0, z1, y0, y1, n, m = L.dark) => { b.use(m); for (let i = 0; i < n; i++) { const z = mixd(z0, z1, (i + 0.5) / n), w = (z1 - z0) / n * 0.22; label(b, lift(S, 0.0010), z - w, z + w, y0, y1, null); } };

export function side(b, P, sg, lod) {
  const S = wall(sg, lod > 0), key = sg > 0 ? 'right' : 'left', K = PAINT[P.paint], X = JOINTS[key], da = [0.62, 9, 9][lod], db = [0.42, 9, 9][lod], z0 = -4.785, arch = ARCHES.map(A => archLoop(A, 0.004, [5, 2, 1][lod])), skirt = [];
  // skirt, piece by piece
  const cuts = [ARCHES[0].z1 - 0.03, ...X.filter(z => z < 4), ARCHES[1].z0 + 0.03], back = [ARCHES[1].z1 - 0.03, ...X.filter(z => z > 4), END.skirt]; const pieces = lod ? [[cuts[0], cuts.at(-1)], [back[0], back.at(-1)]] : [cuts, back].flatMap(c => c.slice(0, -1).map((z, i) => [z, c[i + 1]])); for (const [a, c] of pieces) { const j = lod ? 0 : J; skirt.push(box4(a + j, c - j, low(a), Y.skirt - j, lod ? undefined : ALL)); }
  let F = skirt; for (const A of arch) F = bool(F, A, 'sub'); if (sg < 0 && lod < 2) F = bool(F, box4(-0.140, 1.140, 0.322, 1.118), 'sub'); coat(b, S, F, [[-9, 9, K.skirt]], lod, da, db); if (!lod) { b.use(L.dark); for (const z of [...X, END.side + 0.0]) label(b, lift(S, -0.0080), z - 0.02, z + 0.02, low(z) + 0.005, Y.skirt, null); } if (lod === 1) { b.use(L.dark); for (const z of X) label(b, lift(S, 0.002), z - 0.004, z + 0.004, low(z), Y.skirt, null); }
  { b.use(L.under); const lip = (a, c, y) => { const id = [[HALF - 0.002, a], [HALF - 0.002, c], [HALF - 0.12, c], [HALF - 0.12, a]].map(([x, z]) => b.v(sg * x, y + 0.001, z, 0, -1, 0)); face(b, id[0], id[1], id[2]); face(b, id[0], id[2], id[3]); }; if (lod < 2) for (const [a, c] of [[cuts[0], cuts.at(-1)], [back[0], back.at(-1)]]) lip(a, c, low(a)); }
  for (const A of ARCHES) flange(b, sg, A, lod);
  // panel between the moulding and the windows; on the right the lift door is cut out of it
  const mid = (sg > 0 ? [z0 + 0.02, LIFT[0], LIFT[1], END.side] : [z0 + 0.02, END.side]), M = mid.slice(0, -1).map((z, i) => box4(z + (i ? J : 0), mid[i + 1] - J, Y.belt - 0.001, Y.sill + 0.004, [i ? G : 0, G, 0, i ? G : 0])); coat(b, S, lod ? [box4(mid[0], END.side, Y.belt - 0.001, Y.sill + 0.004)] : M, K.side, lod, da, db, K.lift ?? 0);
  if (lod < 2) { b.use(L.dark); for (const z of mid.slice(1)) label(b, lift(S, lod ? 0.0015 : -0.0080), z - (lod ? 0.004 : 0.02), z + (lod ? 0.004 : 0.02), Y.belt, Y.sill, null); }
  // mouldings
  const m = L[K.skirt]; if (lod < 2) { along(b, sg, z0 + 0.03, END.side + 0.29, lod ? thin(BELT) : BELT, m); along(b, sg, z0 + 0.02, END.side, lod ? thin(SILL) : SILL, L.trim); along(b, sg, pillar(2.98) + 0.012, END.side, lod ? thin(DRIP) : DRIP, L.arch); } else { b.use(L.trim); for (const [a, c] of [[Y.sill, 2.0], [2.934, 3.040]]) label(b, lift(S, 0.004), z0, END.side, a, c, null); }
  if (!lod) { b.use(L.stud); for (let z = -4.95; z < 7.05; z += 0.4475) dot(b, [sg * (wallC(2.978) + 0.0098), 2.978, z], [sg, 0.1, 0], 0.0072, 5); }
  windows(b, P, sg, lod); rub(b, sg, sg > 0 ? [[-3.400, -3.211], [-3.211, -1.753], [-1.590, -0.365], [-0.105, 0.484], [0.530, 1.239], [1.282, 2.717], [2.717, 3.350], [5.915, 6.405], [6.405, 7.430]] : [[-3.400, -3.193], [-3.193, -1.771], [-1.771, -0.160], [1.204, 2.650], [2.650, 3.350], [5.915, 6.260], [6.260, 7.430]], lod);
  if (lod === 2) return; const lo = lod > 0;
  if (sg > 0) {
    for (const [z, y] of [[-2.940, 0.862], [-1.437, 0.866], [-0.506, 0.866], [6.597, 0.905]]) flood(b, S, z, y, lod); refl(b, S, 1.476, 1.035, 0.118, 0.062, L.reflA, lod); refl(b, S, 7.227, 1.068, 0.115, 0.066, L.reflR, lod); if (lo) return;
    for (const z of [-2.475, -0.967, 2.010]) slotIn(b, S, z, 0.822, 1.126, 0.108); line(b, S, rect(-1.604, -0.351, 0.330, 0.735, 0.012)); latch(b, S, -0.976, 0.640); latch(b, S, 0.880, 0.755); latch(b, S, 7.270, 0.895, 0.100, 0.082); line(b, S, rect(0.894, 1.122, 0.853, 1.043, 0.010)); slits(b, S, 0.900, 1.130, 1.088, 1.130, 7); line(b, S, rect(0.050, 0.335, 1.036, 1.232, 0.010)); slits(b, S, 0.330, 0.420, 0.921, 1.013, 2); slits(b, S, 0.075, 0.300, 0.921, 1.013, 6); slits(b, S, -0.045, 0.035, 0.921, 1.013, 2); line(b, S, rect(2.999, 3.271, 0.792, 0.928, 0.010)); b.use(L.stud); dot(b, [sg * (HALF + 0.004), 0.904, 3.165], [1, 0, 0], 0.012, 8);
    b.use(L.alu); along(b, sg, LIFT[1] + 0.02, 0.777, [[0.006, 1.893], [0.030, 1.895], [0.034, 1.902], [0.034, 1.918], [0.024, 1.921], [0.024, 1.927], [0.034, 1.930], [0.034, 1.946], [0.030, 1.952], [0.006, 1.954]], L.alu, { caps: true }); latch(b, S, -0.345, 1.635, 0.115, 0.078);
  } else {
    refl(b, S, 1.390, 1.060, 0.118, 0.062, L.reflA, lod); refl(b, S, 7.227, 1.060, 0.115, 0.062, L.reflR, lod); condenser(b, S, P, lod); if (lo) return; for (const z of [-2.485, -1.010, 1.913]) slotIn(b, S, z, 0.842, 1.146, 0.100); latch(b, S, 7.230, 0.888, 0.100, 0.082);
  }
}
// Two punched sheets in a frame: behind them the condenser of the air conditioning.
function condenser(b, S, P, lod) {
  const z0 = -0.140, z1 = 1.140, y0 = 0.322, y1 = 1.118, m = L[PAINT[P.paint].skirt], F = [box4(z0, z1, y0, y1)], H = [rect(z0 + 0.035, z1 - 0.035, 0.752, 1.080, 0.006), rect(z0 + 0.035, z1 - 0.035, 0.352, 0.716, 0.006)]; let f = F; for (const c of H) f = bool(f, outline(c, 0, 1).map(p => [p[0], p[1], G]), 'sub'); b.use(m); const R = flatFill(b, S, f, 9, 9); if (!lod) dress(b, R, { [G]: [[0.001, -0.002, 0.7, 0.7, -1], [0.003, -0.012, 1, 0.2, L.dark]] });
  for (const c of H) { const [a, d, e, g] = [c[0][0] - 0.004, c[1][0] + 0.004, c[0][1] - 0.004, c[2][1] + 0.004]; if (P.mesh && !lod) wire(b, lift(S, -0.010), a, d, e, g, P.mesh); else { b.use(L.mesh2); label(b, lift(S, -0.008), a, d, e, g, null); } }
}
