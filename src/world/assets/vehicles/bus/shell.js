// The two side walls of an Xcelsior: panels with their joints, the red bands, framed windows, door openings, wheel arches.
import { E, rect, poly, and, bool, ring, outline, moved, lift, flatFill, dress, drawn, label, box, face, range, mixd } from './mesh.js';
import { L } from './look.js';
import { Y, HALF, wallX, pillar, driveZ, SEAM, lean } from './plan.js';

// ---------------------------------------------------------------- the wall as a surface: chart (z, y)
// Sheet metal is never flat: slow waves, and a few dents low down. Only the normals move.
function wave(z, y, sg) { const s = sg * 3.7; return [0.0045 * Math.sin(z * 5.1 + s + y * 2.3) + 0.0035 * Math.sin(z * 11.3 - y * 6.1 + s * 2), 0.0040 * Math.sin(y * 9.7 + z * 1.9 + s) + 0.003 * Math.sin(z * 7.7 + y * 13.1 - s)]; }
const DENTS = [[1, -2.1, 0.55, 0.22, 0.035], [1, 4.75, 0.52, 0.16, 0.05], [1, 2.55, 0.42, 0.13, 0.06], [-1, 0.9, 0.5, 0.25, 0.035], [-1, -4.6, 0.6, 0.15, 0.05], [-1, 4.6, 0.62, 0.2, 0.04], [1, 5.9, 0.9, 0.18, 0.035]];
export function wall(sg, calm = false) {
  const H = new Float64Array(6); return { sg, frame: (z, y) => { const k = y < 2.40 ? 0 : -0.0983, l = Math.hypot(1, k); return [0, 0, 1, sg * k / l, 1 / l, 0]; }, at(z, y) {
    const k = y < 2.40 ? 0 : 0.0983; let ny = k, nz = 0; if (!calm) { const w = wave(z, y, sg); nz += w[0]; ny += w[1]; for (const d of DENTS) if (d[0] === sg) { const dz = z - d[1], dy = y - d[2], q = (dz * dz + dy * dy) / (d[3] * d[3]); if (q < 4) { const g = Math.exp(-q * 1.6) * d[4] / d[3] * 1.8; nz += dz * g; ny += dy * g; } } }
    const l = 1 / Math.sqrt(1 + ny * ny + nz * nz); H[0] = sg * wallX(y); H[1] = y; H[2] = z; H[3] = sg * l; H[4] = ny * l; H[5] = nz * l; return H; } };
}

// ---------------------------------------------------------------- windows
// Corners of a frame [z, y, radius], counter-clockwise in the chart.
export function corners(w) {
  const [a, b, kind, high] = w, y0 = high ? Y.high : Y.sill, y1 = Y.head, r = 0.14; if (kind === 'cut') return [[a, y0, r], [b - 0.446, y0, 0.155], [b + 0.005, y0 + 0.385, 0.165], [b + 0.005, y1, r], [a, y1, r]];
  if (kind === 'drive') return [[driveZ(Y.drive), Y.drive, 0.15], [b, Y.drive, 0.15], [b, y1, 0.15], [driveZ(y1), y1, 0.13]]; return rect(a, b, y0, y1, r);
}
// Outline clipped above or below a height, corners kept where they were.
function half(C, y, up) { const out = []; for (let i = 0; i < C.length; i++) { const p = C[i], q = C[(i + 1) % C.length], pin = up ? p[1] > y : p[1] < y, qin = up ? q[1] > y : q[1] < y; if (pin) out.push(p); if (pin !== qin) { const t = (y - p[1]) / (q[1] - p[1]); out.push([p[0] + (q[0] - p[0]) * t, y, 0.006]); } } return out; }
const FRAME = m => [[0, -0.002, -0.9, 0.4, m], [0.003, 0.0055, -0.25, 1, m], [0.0270, 0.0052, 0.1, 1, m], [0.0325, 0.0046, -0.1, 1, L.groove], [0.0580, -0.0030, 0.35, 0.94, m], [0.0715, -0.0118, 0.55, 0.85, L.seal]];
const FRAME1 = m => [[0, 0.0050, -0.35, 0.95, m], [0.047, 0.0042, 0.3, 0.95, m], [0.062, -0.0075, 0.8, 0.6, m], [0.071, -0.0118, 0.7, 0.7, L.seal]];
const FRAME2 = m => [[0, 0, 0, 1, m], [0.062, 0, 0, 1, m]];
const SASH = m => [[0, -0.0118, -0.6, 0.8, L.seal], [0.0055, -0.0028, -0.35, 0.95, m], [0.0178, -0.0030, 0.35, 0.95, m], [0.0225, -0.0100, 0.7, 0.7, L.seal]];
const SASH1 = m => [[0, -0.0118, -0.7, 0.7, L.seal], [0.006, -0.0028, -0.35, 0.95, m], [0.0215, -0.0040, 0.45, 0.9, m]];
// Glass follows its own slow waves, so that reflections swim a little.
const pane = (sg, seed) => { const base = wall(sg, true), H = new Float64Array(6); return { frame: base.frame, at(z, y) { const Q = base.at(z, y); for (let i = 0; i < 6; i++) H[i] = Q[i]; H[4] += 0.004 * Math.sin(y * 6.3 + seed * 1.7) + 0.0025 * Math.sin(z * 9 + seed); H[5] += 0.004 * Math.sin(z * 4.7 + seed * 2.9) + 0.0025 * Math.sin(y * 11 - seed); return H; } }; };
const loopOf = (C, d, seg) => [outline(C, d, seg).map(p => [p[0], p[1], 0])];
export function glassIn(b, S, C, d, h, m, seg, da = 0.4, db = 0.35) { b.use(m); flatFill(b, lift(S, h), loopOf(C, d, seg), da, db); }

// A bar on the wall along z: section [[y, height], …] from bottom to top.
export function rail(b, sg, a0, a1, sec, m, { n = 1, crease = 0.75, caps = true } = {}) { b.use(m); drawn(b, sec.map(([y, h, mm]) => [wallX(y) + h, y, mm]), range(a0, a1, (a1 - a0) / n), { sg, crease, m, caps }); }
function post(b, sg, z, y0, y1, w, h0, h1, m) { b.use(m); const x = sg * (HALF + (h0 + h1) / 2); const o = sg * (HALF + h1), i = sg * (HALF + h0), Q = [[i, z - w / 2], [o, z - w / 2 + 0.003], [o, z + w / 2 - 0.003], [i, z + w / 2]]; for (let k = 0; k < 3; k++) { const [p, q] = [Q[k], Q[k + 1]], n = k === 1 ? [sg, 0, 0] : [sg * 0.35, 0, k ? 1 : -1], id = [[...p, y0], [...q, y0], [...q, y1], [...p, y1]].map(([X, Z, Yy]) => b.v(X, Yy, Z, ...n)); face(b, id[0], id[1], id[2]); face(b, id[0], id[2], id[3]); } void x; }

// The driver's window: a deep channel in which two panes slide, the rear one pushed forward a little; a grip plate on the middle post, slots in the sill let the rain out.
const TRACK = m => [[0, -0.002, -0.9, 0.4, m], [0.003, 0.0055, -0.25, 1, m], [0.0285, 0.0055, 0.2, 1, m], [0.0305, 0.0010, 0.6, 0.8, L.seal], [0.0335, 0.0010, -0.6, 0.8, L.seal], [0.0355, 0.0042, -0.3, 0.95, m], [0.0500, 0.0036, 0.3, 0.95, m], [0.0530, -0.0040, 0.9, 0.4, m], [0.0545, -0.0420, 1, 0, L.dull]];
function drive(b, S, G, C, lod, seg) {
  const m = L.alu, O = moved(C, 0.0525), open = lod ? 0 : 0.055, A = [O[0], [-4.805, O[1][1], 0.004], [-4.805, O[2][1], 0.004], O[3]], B = [[-4.812, O[0][1], 0.004], [O[1][0] - open, O[1][1], O[1][2]], [O[2][0] - open, O[2][1], O[2][2]], [-4.812, O[3][1], 0.004]], q = (lod ? SASH1(m) : SASH(m)).map(r => [r[0] * 1.35, ...r.slice(1)]), F = lift(S, -0.0025), K = lift(S, -0.0165);
  ring(b, S, C, lod ? FRAME1(m) : TRACK(m), seg); ring(b, K, B, q, lod ? 2 : 4); ring(b, F, A, q, lod ? 2 : 4); glassIn(b, lift(G, -0.0145), A, 0.026, 0, L.clear, seg); glassIn(b, lift(G, -0.0285), B, 0.026, 0, L.clear, seg); if (lod) return;
  b.use(L.dark); for (const z of [-5.12, -4.93, -4.72, -4.62]) label(b, lift(S, 0.0048), z, z + 0.046, Y.drive + 0.040, Y.drive + 0.0475, null); b.use(m); const x = -HALF; box(b, x - 0.004, 1.780, -4.781, 0.013, 0.122, 0.036, 0.002);
}

// Upper panes, each in a frame of its own: the front one slides on the outer track, the rear one behind it. Somebody has pushed most of them a hand's width open.
const AJAR = { 1: [[0, 0], [0, 0], [0.105, 0.170], [0.085, 0.140], [0, 0.090]], '-1': [[0, 0], [0, 0], [0, 0], [0, 0.120], [0.095, 0.150], [0, 0], [0.110, 0]] };
const RAIL = m => [[0, -0.026, -1, 0, m], [0.0008, 0.0002, -0.6, 0.8, m], [0.0345, -0.0030, 0.3, 0.95, m], [0.0375, -0.0100, 0.9, 0.4, L.seal]];
function vents(b, sg, S, G, w, i, m, g) {
  const [p, q] = w[4] ?? AJAR[sg][i] ?? [0, 0], y0 = Y.bar1 + 0.001, y1 = Y.head - 0.0545, z0 = w[0] + 0.0535, z1 = w[1] - 0.0535, zm = mixd(z0, z1, 0.5 + 0.035 * Math.sin(i * 7 + sg)), r = 0.0855, one = 1;
  const A = [[z0 + p, y0, 0.003, 1, one], [zm + 0.018, y0, 0.003, 1, one], [zm + 0.018, y1, 0.003, 1, one], [z0 + p, y1, r, 1, 4]], B = [[zm - 0.018, y0, 0.003, 1, one], [z1 - q, y0, 0.003, 1, one], [z1 - q, y1, r, 1, 4], [zm - 0.018, y1, 0.003, 1, one]];
  for (const [C, h] of [[B, -0.0165], [A, -0.0035]]) { ring(b, lift(S, h), C, RAIL(m), 4); b.use(g); flatFill(b, lift(G, h - 0.0085), [outline(C, 0.0365, 4).map(p => [p[0], p[1], 0])], 0.8, 9); }
}

export function windowUnit(b, sg, w, lod, i) {
  const S = wall(sg, true), G = pane(sg, i + sg * 3), C = corners(w), kind = w[2], m = L.alu, seg = [4, 2, 1][lod], fine = [2, 1, 1][lod]; if (lod === 2) { ring(b, S, C, FRAME2(m), 1); glassIn(b, S, C, 0.062, 0, L.farSide, 1, 9, 9); if (kind !== 'drive') { b.use(m); label(b, lift(S, 0.012), w[0] + 0.05, w[1] - 0.05, Y.bar0, Y.bar1, null); } return; }
  ring(b, S, C, lod ? FRAME1(m) : FRAME(m), seg); const gh = -0.0115, r0 = 0.066, inner = lod ? 0.066 : 0.0545; // d of the daylight opening
  if (kind === 'drive') { drive(b, S, G, C, lod, seg); return; }
  const y0 = Y.bar0, y1 = Y.bar1, a = w[0] + 0.050, z1 = w[1] - 0.050; // transom with its two lips
  if (lod) rail(b, sg, a, z1, [[y0, -0.0118], [y0 + 0.002, 0.004], [y1 - 0.004, 0.004], [y1, -0.0118]], m, { caps: false }); else rail(b, sg, a, z1, [[y0, -0.0118], [y0 + 0.001, 0.0015], [y0 + 0.003, 0.0032], [y0 + 0.024, 0.0032], [y0 + 0.0255, 0.0008, L.groove], [y0 + 0.029, 0.0008], [y0 + 0.030, 0.0040], [y0 + 0.032, 0.0052], [y0 + 0.049, 0.0052], [y0 + 0.052, 0.0020], [y1 - 0.004, 0.0000], [y1, -0.0118]], m, { caps: false });
  const O = moved(C, inner), up = half(O, y1 - 0.002, true), low = half(O, y0 + 0.002, false), g = kind === 'drive' ? L.clear : L.glass;
  if (!w[3] && kind !== 'plain') { ring(b, S, low, (lod ? SASH1(m) : SASH(m)).map(q => [q[0] * 1.25, q[1] + 0.003, ...q.slice(2)]), fine); glassIn(b, G, low, 0.024, gh, g, seg); } else glassIn(b, G, moved(C, r0), 0, gh, g, seg, 0.4, 0.35);
  if (kind === 'slide' || kind === 'cut') { if (lod) { ring(b, S, up, SASH1(m).map(q => [q[0] * 1.5, ...q.slice(1)]), fine); post(b, sg, (a + z1) / 2, y1 + 0.008, up.reduce((s, p) => Math.max(s, p[1]), 0) - 0.012, 0.036, -0.012, -0.0015, m); glassIn(b, G, up, 0.030, gh, g, seg); } else vents(b, sg, S, G, w, i, m, g); }
  else if (kind !== 'plain') glassIn(b, G, up, 0.008, gh, g, seg);
  if (!lod) { b.use(L.dark); for (const e of [w[0], w[1] - 0.046]) label(b, lift(S, 0.0062), e + 0.0008, e + 0.045, y1 - 0.0150, y1 - 0.0115, null); } // the frame is cut in two beside the transom
}

// ---------------------------------------------------------------- arches: a half circle on nearly upright legs
export const ARCH = { r: 0.580, y: 0.573, leg: 0.593 };
// Points round an arch, moved inwards by d: [along the wall, height, outwards along, outwards up], from its rear foot over the top to the front one.
export const around = (d, n, y1 = Y.low - 0.008) => { const r = ARCH.r - d, o = [[ARCH.leg - d, y1, 1, 0]]; for (let i = 0; i <= n; i++) { const w = Math.PI * i / n; o.push([Math.cos(w) * r, ARCH.y + Math.sin(w) * r, Math.cos(w), Math.sin(w)]); } o.push([d - ARCH.leg, y1, -1, 0]); return o; };
const arch = (z, d, n, y1) => around(d, n, y1).map(p => [z + p[0], p[1], E.ARCH]), PIECES = [20, 12, 7], THIN = [16, 10, 6];
// Rubber flare [inwards, proud of the wall]: rolls outwards, then inwards, and behind it opens the wider wheel house.
const LIP = [[[-0.002, -0.001], [0.004, 0.0170], [0.050, 0.0295], [0.077, 0.0225], [0.0855, -0.030], [-0.040, -0.031], [-0.040, null]], [[-0.002, 0], [0.026, 0.028], [0.086, 0.004], [-0.040, -0.031], [-0.040, null]], [[0, 0.004], [0.083, 0.012], [0.088, -0.30]]], SLIM = LIP[0].filter((_, i) => i !== 5);
export function flare(b, sg, z, lod, deep = 0.56, wide = -0.040) { // wide: how far the wheel house behind the lip reaches past the opening
  const n = (b.slim ? THIN : PIECES)[lod], prof = (b.slim > 1 && !lod ? SLIM : LIP[lod]).map(([d, h]) => [d === -0.040 ? wide : d, h ?? -deep]), last = lod === 2 ? 1 : prof.length - (lod || b.slim > 1 ? 3 : 4), R = prof.map(([d, h]) => around(d, n).map(p => [sg * (HALF + h), p[1], z + p[0], p[2], p[3]]));
  const edge = b.slim > 1 && !lod ? around(0.0725, n).map(p => [sg * (HALF - 0.012), p[1], z + p[0], p[2], p[3]]) : null; // the wheel house has half as many corners as the lip: it begins a little wider and in front of the lip's edge
  const dir = (p, q) => { const x = q[0] - p[0], y = p[1] - q[1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; }, mean = (u, v) => { const x = u[0] + v[0], y = u[1] + v[1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; }; // [outwards of the wall, away from the middle]
  for (let k = 0; k < prof.length - 1; k++) { const far = k >= last && lod < 2, e = dir(prof[k], prof[k + 1]), na = !far && k > 0 && lod < 2 ? mean(e, dir(prof[k - 1], prof[k])) : e, nb = !far && k + 1 < last ? mean(e, dir(prof[k + 1], prof[k + 2])) : e; b.use(far ? L.dark : L.arch); const put = (v, [h, r]) => b.v(v[0], v[1], v[2], sg * h, r * v[4], r * v[3]), A = (edge && k === prof.length - 2 ? edge : R[k]).map(v => put(v, na)), B = R[k + 1].map(v => put(v, nb)); const st = lod === 0 && k === prof.length - 2 ? 2 : 1; for (let i = 0; i < A.length - 1; i += st) { face(b, A[i], A[i + st], B[i + st]); face(b, A[i], B[i + st], B[i]); } }
  if (lod < 2) { b.use(L.dark); const Q = around(wide, n), x0 = sg * (HALF - deep), c = b.v(x0, 0.35, z, sg, 0, 0), id = Q.map(p => b.v(x0, p[1], z + p[0], sg, 0, 0)); const st = lod ? 1 : 2; for (let i = 0; i < id.length - 1; i += st) face(b, c, id[i], id[i + st]); }
}

// ---------------------------------------------------------------- panels
const GAPS = { [E.GAP]: [[0.0006, -0.0010, 0.5, 0.86, -1], [0.0050, -0.0085, 0.7, 0.7, L.dark]] };
const J = 0.0040; // half a joint
// Fill panels and split them where the paint changes. `cut`: loops taken out of them (windows, arches, doors, lettering).
export function panels(b, sg, P, cut, lod) {
  const S = wall(sg, lod > 0), da = [b.slim ? 0.62 : 0.48, 9, 9][lod], db = [b.slim ? 0.50 : 0.40, 9, 9][lod]; for (const q of P) { let loops = [q]; for (const c of cut) loops = bool(loops, c, 'sub'); const y0 = Math.min(...q.map(p => p[1])), y1 = Math.max(...q.map(p => p[1]));
    for (const [lo, hi, m] of [[-1, Y.red, L.red], [Y.red, Y.head + 0.02, L.silver], [Y.head + 0.02, 9, L.red]]) { if (y1 <= lo + 1e-4 || y0 >= hi - 1e-4) continue; const part = y0 >= lo - 1e-4 && y1 <= hi + 1e-4 ? loops : and(loops, poly(rect(-99, 99, lo, hi))); if (!part.length) continue; b.use(m); const R = flatFill(b, S, part, da, db); if (lod === 0) dress(b, R, GAPS); } }
}
function behind(b, sg, L0, w = 0.022) { b.use(L.dark); for (let i = 0; i < L0.length - 1; i++) { const [z0, y0] = L0[i], [z1, y1] = L0[i + 1], l = Math.hypot(z1 - z0, y1 - y0), a = -(y1 - y0) / l * w, c = (z1 - z0) / l * w, k = [[z0 + a, y0 + c], [z1 + a, y1 + c], [z1 - a, y1 - c], [z0 - a, y0 - c]].map(([z, y]) => b.v(sg * (wallX(y) - 0.0135), y, z, sg, 0, 0)); face(b, k[0], k[1], k[2]); face(b, k[0], k[2], k[3]); } }
const box4 = (a0, a1, b0, b1, f = [0, 0, 0, 0]) => [[a0, b0, f[0]], [a1, b0, f[1]], [a1, b1, f[2]], [a0, b1, f[3]]];
export function sides(b, P, lod, labels = []) {
  const G = E.GAP, n = (b.slim ? THIN : PIECES)[lod]; for (const [sg, side] of [[1, P.right], [-1, P.left]]) {
    const holes = side.windows.map(w => outline(corners(w), 0.004, [4, 2, 1][lod]).map(p => [p[0], p[1], 0])), arches = P.arches.map(z => arch(z, 0.004, n, 0.1)), H = side.doors.map(d => d.kind === 'front' ? [[pillar(0.2) - 0.3, 0.1, 0], [d.b, 0.1, 0], [d.b, Y.head + 0.006, 0], [pillar(Y.head) - 0.3, Y.head + 0.006, 0]] : poly(rect(d.a, d.b, 0.1, Y.head + 0.006)));
    const lab = labels.filter(l => l.sg === sg && lod < 2), cuts = [...holes, ...arches, ...H, ...lab.map(l => poly(rect(Math.min(l.a0, l.a1), Math.max(l.a0, l.a1), l.b0, l.b1)))], left = P.front && sg < 0, lead = P.front ? () => 0 : lean, trail = P.rear ? () => 0 : lean, zp = P.upright?.[sg > 0 ? 0 : 1], top1 = Y.head + 0.02, // at a joint the walls end in a line that leans forward, in front of it stands a panel of its own, and the lower corner is cut off
      at0 = y => !P.front ? P.z0 : left ? SEAM + 0.0035 : pillar(y) + 0.002, z0 = P.z0, zE = P.z1, W = [], low = [];
    // lower panels, joint at the window line; behind the last window the joint climbs along its cut corner
    const zc = sg > 0 ? 5.31 : P.grille, dz = sg > 0 ? 0 : -0.215, bow = [[4.985 + dz, 1.262], [5.075 + dz, 1.318], [5.16 + dz, 1.402]]; // the joint turns up in a soft curve
    if (P.rear) low.push([[P.front ? at0(Y.low) : -0.76, Y.low, 0], [zc - J, Y.low, G], [zc - J, 1.60, G], ...bow.slice().reverse().map(p => [p[0] + J, p[1] - J * 0.8, G]), [4.872 + dz, Y.line - J, G], [at0(Y.line), Y.line - J, 0], ...(P.front ? [] : [[z0, 0.395, 0]])]); else low.push([[at0(Y.low), Y.low, 0], [2.85, Y.low, 0], [zE, 0.410, 0], [zE, Y.line - J, G], [at0(Y.line), Y.line - J, 0]]);
    const top = left ? [[-5.25, Y.head + 0.02, 0], [-5.25, Y.drive + J, G], [at0(1.3), Y.drive + J, 0]] : P.front ? [[at0(Y.head), top1, 0]] : [[zp + J, top1, G]], w0 = P.front ? at0(Y.line) : zp + J;
    if (P.rear) W.push([[w0, Y.line + J, G], [4.868 + dz, Y.line + J, G], ...bow.map(p => [p[0] - J * 0.6, p[1] + J, G]), [zc - J * 0.4, 1.608, G], [zc + J, 1.36 + J, G], [zE - J, 1.36 + J, G], [zE - J, Y.head + 0.02, 0], ...top]); else W.push([[w0, Y.line + J, G], [zp - J, Y.line + J, G], [zp - J, top1, 0], ...top], [[zp + J, Y.line + J, G], [zE, Y.line + J, 0], [zE, 1.30, 0], [zE + lean(top1), top1, 0], [zp + J, top1, G]]);
    if (!P.front) W.push([[z0, Y.line + J, G], [zp - J, Y.line + J, G], [zp - J, top1, 0], [z0 + lean(top1), top1, 0], [z0, 1.30, 0]]);
    panels(b, sg, low, cuts, lod); panels(b, sg, W, cuts, lod);
    if (lod === 1) { const up = bow.map(p => [p[0], p[1]]); behind(b, sg, [[at0(Y.line) + 0.05, Y.line], [P.rear ? 4.87 + dz : zE, Y.line], ...(P.rear ? [...up, [zc, 1.60]] : [])]); if (zp) behind(b, sg, [[zp, Y.line], [zp, Y.head]]); if (P.rear) { behind(b, sg, [[zc, 0.31], [zc, 1.66]]); behind(b, sg, [[zc, 1.3575], [6.357, 1.3575], [6.357, 0.45]]); behind(b, sg, [[6.017, 1.35], [6.017, 2.80]]); } }
    if (P.rear && !lod) behind(b, sg, [[6.017, Y.head], [6.017, Y.top + 0.03]], 0.018); side.windows.forEach((w, i) => windowUnit(b, sg, w, lod, i)); for (const z of P.arches) flare(b, sg, z, lod, 0.56, P.mid && z > 0 ? 0.035 : undefined);
    // rail over the windows, red band, painted strip along the edge of the roof
    const band = P.front ? frontBand() : [[z0 + lead(Y.rail), Y.rail], [z0 + lead(Y.top), Y.top]], zj = P.joint ?? 0.40;
    const zr0 = !P.front ? z0 + lead(2.4) : left ? -5.305 : pillar(2.39) + 0.012, zr1 = zE - 0.004 + trail(2.4); if (lod < 2) rail(b, sg, zr0, zr1, lod ? [[Y.head + 0.004, 0], [Y.head + 0.006, 0.007], [Y.rail - 0.002, 0.007], [Y.rail, 0]] : [[Y.head + 0.004, 0], [Y.head + 0.006, 0.0090], [Y.head + 0.024, 0.0095], [Y.head + 0.0275, 0.0060], [Y.head + 0.031, 0.0085], [Y.rail - 0.003, 0.0080], [Y.rail, 0]], L.alu);
    else { b.use(L.alu); label(b, wall(sg, true), zr0, zr1, Y.head + 0.02, Y.rail, null); }
    const parts = zj && lod === 0 ? [[-99, zj - J], [zj + J, 99]] : [[-99, 99]], bandP = band.slice().reverse().map(p => [p[0], p[1], 0]); // from the top down to the rail at the front
    let loops = [[[zE - 0.002 + trail(Y.rail), Y.rail, 0], [zE - 0.002 + trail(Y.top), Y.top, 0], ...bandP]]; for (const l of lab) if (l.b0 > Y.rail) loops = bool(loops, poly(rect(Math.min(l.a0, l.a1), Math.max(l.a0, l.a1), l.b0, l.b1)), 'sub');
    for (const [p, q] of parts) { const cutp = parts.length > 1 ? and(loops, box4(p, q, 2, 3, [0, q < 50 ? G : 0, 0, p > -50 ? G : 0])) : loops; b.use(L.red); const R = flatFill(b, wall(sg, lod > 0), cutp, [b.slim ? 0.60 : 0.42, 9, 9][lod], [b.slim ? 0.28 : 0.20, 9, 9][lod]); if (lod === 0) dress(b, R, GAPS); }
    if (parts.length > 1) for (const [y0, y1, h0, h1, m, e] of [[Y.rail, Y.top, 0.0006, 0.0080, L.red, L.redD], [Y.top, Y.drip - 0.004, 0.0036, 0.0125, L.silver, L.black]]) { const z = zj + J + 0.0004, q = (y, h, zz, nx, nz) => b.v(sg * (wallX(y) + h), y, zz, sg * nx, 0, nz); b.use(m); const a = [q(y0, h1, z, 0.985, 0.17), q(y1, h1, z, 0.985, 0.17), q(y1, h0, z + 0.050, 0.985, 0.17), q(y0, h0, z + 0.050, 0.985, 0.17)]; b.use(e); const c = [q(y0, h1, z, 0.1, -1), q(y1, h1, z, 0.1, -1), q(y1, -0.006, z, 0.1, -1), q(y0, -0.006, z, 0.1, -1)]; for (const p of [a, c]) { face(b, p[0], p[1], p[2]); face(b, p[0], p[2], p[3]); } }
    if (lod === 2) for (const l of labels) if (l.sg === sg && Math.abs(l.a1 - l.a0) > 0.4) { b.use(l.m); label(b, lift(wall(sg, true), 0.006), l.a0, l.a1, l.b0, l.b1, l.R, { nu: 1, nv: 1 }); }
    for (const l of lab) { b.use(l.m); label(b, wall(sg, lod > 0), l.a0, l.a1, l.b0, l.b1, l.R, { nu: lod ? 1 : Math.max(1, Math.round(Math.abs(l.a1 - l.a0) / 0.24)), nv: 1 }); }
    if (left && lod < 2) { b.use(L.dark); const x = -HALF + 0.014, id = [[0.30, -5.408], [0.30, -5.366], [1.312, -5.366], [1.312, -5.408]].map(([y, z]) => b.v(x, y, z, -1, 0, 0)); face(b, id[0], id[1], id[2]); face(b, id[0], id[2], id[3]); } // behind the joint of the mask
    if (lod < 2) rail(b, sg, P.front ? P.cap - 0.005 : z0 + lead(2.83), zE + trail(2.83), lod ? [[Y.top - 0.001, 0], [Y.drip - 0.006, 0.003], [Y.drip, -0.02]] : [[Y.top - 0.001, 0], [Y.top + 0.002, 0.0032], [Y.top + 0.012, 0.0040], [Y.top + 0.030, 0.0016], [Y.drip - 0.004, -0.0040], [Y.drip, -0.02]], L.silver, { n: lod ? 1 : 4, crease: 0.5 });
  }
}
// Front end of the red band: from the rail it rises along the round corner of the front. [z, y] from bottom to top.
export function frontBand() { return [[-5.257, Y.rail], [-5.252, 2.47], [-5.238, 2.54], [-5.213, 2.61], [-5.175, 2.675], [-5.125, 2.735], [-5.068, 2.78], [-5.01, Y.top]]; }
