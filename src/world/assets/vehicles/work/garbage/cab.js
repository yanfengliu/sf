// The cab of the rear loader: skin with its gaps, two flat panes in one rubber, punched sheet behind a cast guard, lamps, bumper, steps, mudguards, roof, and what one sees inside. The doors are leaves of their own (door.js).
import { E, ring, along, lift, flatFill, fill, plain, sub, label, box, tube, sheet } from '../../bus/mesh.js';
import { lengthwise } from '../../bus/front.js';
import { bend } from '../../bus/gear.js';
import { L, W } from '../look.js';
import { G, GAPS, dress, quad, fold, wallZ, deck, loop, flag, flip, both, patch, pad, turnedAt, rivets, mixd } from '../tools.js';
import { CAB, YR, BACK, FLOOR, WIND, MOUTH, LOWER, GUARD_AT, FENCE, PANES, DOOR, GUARD, BUMPER, SB, sz, cabX } from './plan.js';

export const J = 0.0028, S0 = CAB.surface(), SK = CAB.surface((s, y) => 0.0005 * Math.sin(s * 5.3 + y * 2.1) + 0.0003 * Math.sin(y * 12.0 - s * 6.9)); // J: half a gap; SK: the skin with the faint waves of pressed sheet
const COLS = [[0, 0.32, 0.67, 0.88, 1.00, 1.05, 1.10, 1.15, 1.20, 1.25, 1.30, 1.36, 1.62, 2.0, 2.35, 2.62], [0, 0.67, 1.00, 1.10, 1.20, 1.31, 1.62, 2.62]], ROWS = [[0.70, 0.90, 1.0, 1.096, 1.2, 1.33, 1.44, 1.555, 1.584, 1.613, 1.68, 1.75, 1.9, 2.2, 2.45, 2.54], [0.70, 1.0, 1.096, 1.33, 1.55, 1.75, 2.2, 2.54]];
const wide = A => [...A.slice(1).map(s => -s).reverse(), ...A], GRID = [0, 1].map(l => plain(wide(COLS[l]), ROWS[l]));
export const HALF = [0, 1].map(l => plain(COLS[l].filter(s => s > 1.2), ROWS[l]));
const RC = 0.040, e = y => sz(BACK - RC, y), P = (s, y, h = 0) => { const H = S0.at(s, y); return [H[0] + H[3] * h, H[1] + H[4] * h, H[2] + H[5] * h]; }, N = (s, y) => [...S0.at(s, y)].slice(3);
const gate = (g, d) => flip(along(DOOR)(d).map(p => [p[0], p[1], G]), g), slot = (x0, x1, y0, y1, r) => flag(loop([[x0, y0, r], [x1, y0, r], [x1, y1, r], [x0, y1, r]], 0, 2));
const SLOTS = [1.613, 1.584, 1.555], GRIP = [0.012, 0.260, 1.545, 1.624];

function skin(b, lod) {
  const lo = lod > 0, grid = GRID[lod], seg = lo ? 2 : 5, paint = (loops, st = GAPS) => { b.use(W.coat); const R = fill(b, SK, loops, grid); if (!lo) dress(b, R, st); };
  const up = (lo ? [1.102, 1.75, YR] : [1.102, 1.40, 1.75, 2.15, YR]).map(y => [e(y), y, 0]), outer = [...up, ...up.slice().reverse().map(p => [-p[0], p[1], 0])]; outer.at(-1)[2] = E.HOLE;
  const wind = loop(both(WIND), 0.006, seg), cuts = lo ? [] : [slot(...GRIP, 0.008), ...SLOTS.map(y => slot(-0.288, -0.018, y - 0.0065, y + 0.0065, 0.005)), ...[1, -1].map(g => flag([[g * 0.318 - J, 1.50], [g * 0.318 + J, 1.50], [g * 0.318 + J, 1.80], [g * 0.318 - J, 1.80]]))];
  paint(sub([outer], gate(1, -J), gate(-1, -J), flag(loop(both(MOUTH), 0, seg), E.HOLE), wind, ...cuts), { ...GAPS, [E.HOLE]: [[0.0012, -0.0018, 0.6, 0.8, -1], [0.0042, -0.0065, 0.9, 0.4, -1], [0.0050, -0.042, 0.95, 0.2, W.coat, 86]] });
  // corner panel with its lamp and the sill under the door, 3 cm behind the upper panel
  for (const g of [1, -1]) paint(sub([flip([[LOWER, 0.742], [sz(-3.205, 0.742), 0.742], [sz(-3.215, 0.88), 0.88], [sz(-3.16, 1.03), 1.03], [sz(-3.095, 1.092), 1.092], [LOWER, 1.092]].map((p, i) => [...p, i === 5 ? E.HOLE : 0]), g)], gate(g, -J)), { ...GAPS, [E.HOLE]: [[0.004, -0.004, 0.8, 0.6, -1], [0.006, -0.050, 0.95, 0.2, W.coat, 86]] });
  for (const g of [1, -1]) {
    const D = along(DOOR), C = g > 0 ? D : d => D(d).slice().reverse().map(p => [-p[0], p[1], -p[2], p[3]]); // jamb: a rebate, then the painted return
    ring(b, S0, C, lo ? [[-0.004, -0.004, 0.2, 0.9, L.dark], [0.006, -0.050, 0.9, 0.2, W.coat, 90]] : [[-0.010, -0.0085, 0.1, 1, L.dark], [0.004, -0.0085, 0.4, 0.9, L.dark], [0.006, -0.018, 0.9, 0.3, W.coat, 100], [0.022, -0.020, 0.2, 1, W.coat, 100], [0.026, -0.024, 0.9, 0.3, L.rubber], [0.028, -0.080, 0.95, 0.1, W.trimG, 60]]);
    if (lo) { b.use(L.dark); const Q = [D(-0.003), D(0.003)].map(A => A.map(p => { const H = S0.at(g * p[0], p[1]); return b.v(H[0] + H[3] * 0.001, H[1], H[2] + H[5] * 0.001, H[3], H[4], H[5]); })), n = DOOR.length; for (let i = 0; i < n; i++) { const j = (i + 1) % n; if (g > 0) b.q(Q[0][i], Q[0][j], Q[1][j], Q[1][i]); else b.q(Q[0][i], Q[1][i], Q[1][j], Q[0][j]); } }
    // rounded post at the back of the cab
    const ys = lo ? [1.102, 1.75, YR] : [1.102, 1.5, 1.75, 2.15, YR], n = lo ? 2 : 4; b.use(W.coat, 118); sheet(b, n + 1, ys.length, (i, j) => { const w = i / n * Math.PI / 2, y = ys[j]; return [g * (cabX(y) - RC + RC * Math.cos(w)), y, BACK - RC + RC * Math.sin(w)]; }, { flip: g > 0 });
  }
  // one rubber round both panes, a strip between them; the middle of each pane is flat, its end turns the corner
  const C = both(WIND), GL = g => ({ at(s, y) { const n = N(Math.abs(s) < 0.95 ? g * 0.52 : s, y), q = P(s, y, -0.0062); return [...q, ...n]; } });
  ring(b, S0, C, lo ? [[0, -0.002, -0.6, 0.8, L.seal], [0.014, 0.009, 0, 1, L.seal], [0.032, 0.001, 0.6, 0.8, L.seal], [0.045, -0.006, 0, 1, L.frit]] : [[-0.003, -0.003, -0.9, 0.4, L.dark], [0.0005, 0.0060, -0.75, 0.65, L.seal], [0.0080, 0.0105, 0, 1, L.seal], [0.0230, 0.0085, 0.25, 0.96, L.seal], [0.0310, 0.0010, 0.85, 0.5, L.seal], [0.0315, -0.0060, 0.3, 0.95, L.frit], [0.0450, -0.0060, 0, 1, L.frit]], seg);
  b.use(L.clear); const glass = [loop(C, 0.0445, seg)]; for (const g of [1, -1]) fill(b, GL(g), sub(glass, [[-2 * g, 1.6, 0], [0, 1.6, 0], [0, 2.7, 0], [-2 * g, 2.7, 0]].slice()[g > 0 ? 'slice' : 'reverse']()), grid);
  const V = lo ? [1.775, 2.488] : [1.775, 1.95, 2.2, 2.35, 2.488], T = lo ? [[-0.022, 0.003], [0.022, 0.003]] : [[-0.024, -0.006], [-0.020, 0.004], [-0.012, 0.0065], [0.012, 0.0065], [0.020, 0.004], [0.024, -0.006]]; b.use(L.seal); sheet(b, T.length, V.length, (i, j) => P(T[i][0], V[j], T[i][1]), { flip: false });
}

// ---------------------------------------------------------------- grille: a cast guard with seven openings before punched sheet
function grille(b, lod, at) {
  const lo = lod > 0, n = Math.hypot(1, 0.042), GS = { at: (x, y) => [x, y, GUARD_AT(y), 0, 0.042 / n, -1 / n] }, O = both(FENCE), seg = lo ? 1 : 3, R = 0.013;
  b.use(L.dark, 90); quad(b, [[-0.72, 0.74, -4.235], [0.72, 0.74, -4.235], [0.72, 1.58, -4.225], [-0.72, 1.58, -4.225]], [0, 0, -1]);
  if (lo) { patch(b, GS, -0.585, 0.585, 0.99, 1.50, W.punchF, -0.03); patch(b, GS, -0.50, 0.50, 0.83, 0.99, W.punchF, -0.03); b.use(W.plastic); flatFill(b, GS, sub([loop(O, 0, 1)], ...PANES.map(p => loop(p, 0, 1))), 9, 9); ring(b, GS, O, [[0, -0.03, -1, 0.1, W.plastic], [0, 0, -0.7, 0.7, W.plastic]], 1); }
  else {
    const K = at('holes'), tiles = (x0, x1, y0, y1) => { const nx = Math.round((x1 - x0) / 0.064), ny = Math.round((y1 - y0) / 0.0554), S = lift(GS, -0.034); b.use(W.punch); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) label(b, S, x0 + (x1 - x0) * i / nx, x0 + (x1 - x0) * (i + 1) / nx, y0 + (y1 - y0) * j / ny, y0 + (y1 - y0) * (j + 1) / ny, K); }; tiles(-0.6080, 0.6080, 0.990, 1.4886); tiles(-0.512, 0.512, 0.8238, 0.990);
    ring(b, GS, O, [[0, -0.036, -1, 0.1, W.plastic], [0, -R, -1, 0.1, W.plastic], [R * 0.3, -R * 0.3, -0.7, 0.7, W.plastic], [R, 0, 0, 1, W.plastic]], seg); for (const p of PANES) ring(b, GS, p, [[0, -0.032, 1, 0.1, W.plastic], [0, -R, 1, 0.1, W.plastic], [-R * 0.3, -R * 0.3, 0.7, 0.7, W.plastic], [-R, 0, 0, 1, W.plastic]], seg);
    b.use(W.plastic); flatFill(b, GS, sub([loop(O, R, seg)], ...PANES.map(p => loop(p, -R, seg))), 9, 9); for (const g of [1, -1]) turnedAt(b, [g * 0.585, 1.075, GUARD_AT(1.07) - 0.001], [0, 0, -1], [[-0.030, 0.012], [0.003, 0.012], [0.006, 0.008], [0.0065, 0]], 8, L.steel);
    // behind the slots of the panel above: dark; a handle lies in the wider one
    b.use(L.dark, 80); quad(b, [[-0.32, 1.53, -4.262], [0.30, 1.53, -4.262], [0.30, 1.64, -4.255], [-0.32, 1.64, -4.255]], [0, 0, -1]); for (const s of [0.030, 0.232]) { b.use(W.plastic); box(b, ...P(s, 1.585, -0.010), 0.026, 0.046, 0.046, 0.005); } b.use(W.plasticL); box(b, ...P(0.131, 1.586, 0.008), 0.196, 0.040, 0.017, 0.006, 2);
    // louvres beside the grille, the truck's number under the panes
    for (const g of [1, -1]) { const x0 = g > 0 ? 0.780 : -0.966, x1 = x0 + 0.186; pad(b, S0, [[x0, 1.178, 0.010], [x1, 1.178, 0.010], [x1, 1.332, 0.010], [x0, 1.332, 0.010]], 0.0025, W.coat, { r: 0.002, seg: 2 }); b.use(W.coat, 40); for (let i = 0; i < 7; i++) label(b, lift(S0, 0.0030), x0 + 0.018, x1 - 0.018, 1.193 + i * 0.0188, 1.1995 + i * 0.0188, null); b.use(W.coat); const u = g > 0 ? 0.985 : -0.795; label(b, lift(S0, 0.0012), u, u - 0.190, 1.632, 1.709, at('unit'), { nu: 2 }); }
    // hinges on which the cab tips
    for (const g of [1, -1]) { b.use(W.coat, 88); tube(b, [[g * 0.586, 0.935, -4.280], [g * 0.718, 0.935, -4.280]], 0.036, 12); b.use(W.frame, 118); box(b, g * 0.640, 0.850, -4.300, 0.120, 0.090, 0.070, 0.008); }
  }
  if (lo) { patch(b, S0, GRIP[0], GRIP[1], GRIP[2], GRIP[3], L.dark, 0.002); patch(b, S0, -0.288, -0.018, 1.548, 1.620, L.dark, 0.002, { s: 150 }); }
}

// ---------------------------------------------------------------- lamps
export const HEADLAMP = [0.998, 0.9365, -4.306];
function lamps(b, lod) {
  const lo = lod > 0, [hx, hy, hz] = HEADLAMP, F = wallZ(-1, hz); for (const g of [1, -1]) {
    const x = g * hx, C = [[x - 0.114, hy - 0.110, 0.024], [x + 0.114, hy - 0.110, 0.024], [x + 0.114, hy + 0.110, 0.024], [x - 0.114, hy + 0.110, 0.024]];
    if (lo) { ring(b, F, C, [[0, -0.060, -1, 0, W.bezV], [0, 0, -0.5, 0.8, W.bezV]], 1); b.use(W.bezV); flatFill(b, F, [loop(C, 0, 1)], 9, 9); turnedAt(b, [x, hy, hz], [0, 0, -1], [[0.004, 0.090], [0.005, 0]], 9, W.beamT); }
    else {
      const hole = Array.from({ length: 24 }, (_, i) => { const w = i / 24 * Math.PI * 2; return [x + Math.cos(w) * 0.0925, hy + Math.sin(w) * 0.0925, 0]; }); ring(b, F, C, [[0, -0.070, -1, 0, W.bezV], [0, -0.006, -0.95, 0.3, W.bezV], [0.0025, -0.0015, -0.6, 0.8, W.bezV], [0.0070, 0, 0, 1, W.bezV]], 4); b.use(W.bezV); flatFill(b, F, sub([loop(C, 0.0070, 4)], hole), 9, 9);
      turnedAt(b, [x, hy, hz], [0, 0, -1], [[-0.0015, 0.0975], [-0.0015, 0.0920], [-0.0105, 0.0900], [-0.0110, 0.0870], [0.0025, 0.0865], [0.0035, 0.0845], [0.0030, 0.0800], [-0.0060, 0.0790]], 28, W.bezV, [L.dark, L.dark, L.dark, W.bezV, W.bezV, W.bezV, L.dark]); reflector(b, x, hy, hz);
      rivets(b, F, [[x - 0.101, hy + 0.097], [x + 0.101, hy + 0.097], [x - 0.101, hy - 0.097], [x + 0.101, hy - 0.097]], 0.0050, L.steel, 6);
    }
    // amber: a box on a bracket at the corner, an upright lamp and a small one on the side
    const s = v => g * sz(v, 1.36), k = [g * 1.262, 1.598, -4.030]; b.use(W.plastic); box(b, g * 1.196, 1.598, -4.030, 0.026, 0.094, 0.072, lo ? 0 : 0.006); box(b, ...k, 0.132, 0.092, 0.040, lo ? 0 : 0.010, 2); for (const z of [-1, 1]) { const Q = wallZ(z, k[2]); patch(b, Q, k[0] - 0.056, k[0] + 0.056, 1.560, 1.636, z < 0 ? W.amberB : L.amberC, 0.0245); }
    const A = [[s(-4.005) - 0.046, 1.274, 0.040], [s(-4.005) + 0.046, 1.274, 0.040], [s(-4.005) + 0.046, 1.456, 0.040], [s(-4.005) - 0.046, 1.456, 0.040]]; if (lo) patch(b, S0, s(-4.005) - 0.034, s(-4.005) + 0.034, 1.288, 1.442, L.amberC, 0.008); else { ring(b, S0, A, [[0, -0.001, -1, 0.1, L.chrome2], [0.002, 0.012, -0.7, 0.7, L.chrome2], [0.008, 0.016, 0, 1, L.chrome2], [0.013, 0.012, 0.7, 0.7, L.chrome2], [0.0132, 0.012, -0.5, 0.86, L.amberC], [0.020, 0.0165, -0.2, 0.98, L.amberC]], 4); b.use(L.amberC); flatFill(b, lift(S0, 0.0165), [loop(A, 0.020, 4)], 9, 9); }
    patch(b, S0, s(-4.055), s(-3.998), 0.942, 0.990, L.amberC2, 0.006); if (!lo) pad(b, S0, [[Math.min(s(-4.060), s(-3.993)), 0.937, 0.004], [Math.max(s(-4.060), s(-3.993)), 0.937, 0.004], [Math.max(s(-4.060), s(-3.993)), 0.995, 0.004], [Math.min(s(-4.060), s(-3.993)), 0.995, 0.004]], 0.0052, W.plastic, { r: 0.002, seg: 1 });
  }
}

// Lens of the round lamp: bright bowl above, dark one below, a bar with three chips between them.
function reflector(b, x, hy, hz) {
  const R = 0.0795, n = 12; for (const up of [1, -1]) for (let i = 0; i < n; i++) {
    const m = up > 0 ? W.beamT : W.bowlG, k = up > 0 ? [148, 104] : [88, 46], s = (i & 1 ? 0.86 : 1.06), P = [0, 1].map(d => { const w = (0.08 + 0.84 * (i + d) / n) * Math.PI; return [Math.cos(w), Math.sin(w) * up]; }), at = ([c, d], r, z, lean) => b.v(x + c * r, hy + d * r, hz - z, -c * lean, -d * lean, -Math.sqrt(1 - lean * lean));
    const ring = P.map(p => [[R, -0.0055, 0.55], [R * 0.72, -0.0125, 0.42], [R * 0.34, -0.0155, 0.20]].map(([r, z, l], j) => { b.use(m, Math.round(mixd(k[0], k[1], j / 2) * s)); return at(p, r, z, l); })); for (let j = 0; j < 2; j++) b.q(ring[0][j], ring[0][j + 1], ring[1][j + 1], ring[1][j]); b.use(m, Math.round(k[1] * 0.8)); const c = [ring[0][2], ring[1][2], b.v(x, hy, hz + 0.016, 0, 0, -1)]; b.t(...c);
  }
  b.use(W.slot, 150); box(b, x, hy, hz - 0.0005, 2 * R - 0.004, 0.0165, 0.012, 0.003); b.use(W.bezelG); for (const d of [-0.040, 0, 0.040]) box(b, x + d, hy, hz - 0.0068, 0.014, 0.0085, 0.002);
}

// Two wipers that lie over to the same side: a double arm from the panel, a blade upright on the glass.
function wipers(b, lod) {
  if (lod) { for (const [x, u] of [[0.42, 0.33], [-0.40, -0.155]]) { b.use(L.dark); tube(b, [P(x, 1.53, 0.012), P(u, 2.14, 0.035)], 0.009, 3, null, { caps: false }); tube(b, [P(u + 0.05, 1.93, 0.012), P(u - 0.02, 2.42, 0.012)], 0.010, 3, null, { caps: false }); } return; }
  for (const [x, u, v, b0, b1] of [[0.425, 0.322, 1.86, [0.402, 1.965], [0.296, 2.405]], [-0.395, -0.195, 1.96, [-0.150, 1.885], [-0.158, 2.415]]]) {
    const m = [(b0[0] + b1[0]) / 2, (b0[1] + b1[1]) / 2]; b.use(L.dark, 118); turnedAt(b, P(x, 1.500, -0.018), N(x, 1.50), [[0, 0.020], [0.020, 0.018], [0.030, 0.012], [0.031, 0]], 10, W.plastic); b.use(L.dark, 118); tube(b, [P(x, 1.500, 0.012), P(x * 0.86 + u * 0.14, 1.60, 0.026), P(u, v, 0.034), P(m[0], m[1], 0.030)], 0.0085, 5, null, { scale: [1.5, 1.4, 0.9, 0.8] }); tube(b, [P(x + 0.028, 1.560, 0.016), P(u + 0.022, v, 0.028), P(m[0] + 0.012, m[1] - 0.02, 0.026)], 0.0045, 4);
    const on = (t, h) => P(b0[0] + (b1[0] - b0[0]) * t, b0[1] + (b1[1] - b0[1]) * t, h); tube(b, [on(0, 0.004), on(0.5, 0.005), on(1, 0.004)], 0.0062, 4); tube(b, [on(0.04, 0.010), on(0.24, 0.020), on(0.5, 0.027), on(0.76, 0.020), on(0.96, 0.010)], 0.0050, 4); box(b, ...on(0.5, 0.024), 0.022, 0.060, 0.020, 0.005);
  }
}

// ---------------------------------------------------------------- roof, back wall
function roof(b, lod) {
  const lo = lod > 0, o = [0, 0, 0], X = cabX(YR), RO = deck(YR), S = (lo ? [0, 0.55, 0.96, 1.06, 1.16] : [0, 0.30, 0.60, 0.88, 0.99, 1.04, 1.09, 1.14, 1.20]).map(s => { CAB.bare(s, YR, o); return [o[0], o[2]]; }), side = [...S, [X, BACK - RC], ...(lo ? [] : [[X - 0.012, BACK - 0.012]]), [X - RC, BACK]], O = [...side, ...side.slice(1).reverse().map(([x, z]) => [-x, z])].map(p => [p[0], p[1], 0]), C = along(O);
  const rows = lo ? [[0, 0, -0.7, 0.3, W.coat], [-0.012, 0.026, -0.75, 0.66, W.coat], [0.090, 0.066, -0.05, 1, W.coat]] : [[0.004, -0.004, -0.3, -0.95, W.coat], [-0.010, 0.002, -0.85, -0.5, W.coat], [-0.0145, 0.014, -1, 0.1, W.coat], [-0.0105, 0.029, -0.80, 0.60, W.coat], [0.006, 0.045, -0.50, 0.86, W.coat], [0.036, 0.057, -0.25, 0.97, W.coat], [0.090, 0.065, -0.07, 1, W.coat]]; ring(b, RO, C, rows); b.use(W.coat);
  const T = { at(x, z) { const w = 0.012 * Math.sin(x * 4.1 + z * 2.2), q = 0.010 * Math.sin(z * 5.3 - x * 1.7), l = 1 / Math.hypot(1, w, q); return [x, YR + 0.0655, z, w * l, l, q * l]; } }; fill(b, T, [C(0.090).map(p => [p[0], p[1], 0])], plain(lo ? [-1.2, 0.01, 1.2] : [-1.2, -0.55, 0.01, 0.55, 1.2], lo ? [-4.2, -3.4, -2.8] : [-4.2, -3.75, -3.3, -2.8]));
  for (const s of [-1.030, -0.155, 0, 0.155, 1.030]) { CAB.bare(s, YR, o); const c = [o[0], YR + 0.026, o[2] - 0.010]; if (lo) { b.use(L.amberC); box(b, ...c, 0.036, 0.030, 0.030); } else { turnedAt(b, c, [0, 0.45, -1], [[0, 0.0210], [0.004, 0.0205], [0.006, 0.0180]], 10, L.rubber); turnedAt(b, c, [0, 0.45, -1], [[0.005, 0.0185], [0.013, 0.0160], [0.018, 0.0085], [0.019, 0]], 10, W.amberB); } }
  const K = wallZ(1, BACK, 0.004, 1.3), xs = X - RC, win = [[-0.42, 1.880, 0.050], [0.42, 1.880, 0.050], [0.42, 2.340, 0.050], [-0.42, 2.340, 0.050]]; b.use(W.coat, 112); fill(b, K, sub([[[-xs - 0.02, 1.040, 0], [xs + 0.02, 1.040, 0], [xs, 1.75, 0], [xs, YR, 0], [-xs, YR, 0], [-xs, 1.75, 0]]], loop(win, 0.004, lo ? 1 : 3)), plain([-1.2, 0.01, 1.2], [1.0, 1.75, 2.1, 2.6])); if (!lo) ring(b, K, win, [[-0.004, 0, -0.8, 0.6, L.seal], [0.004, 0.007, 0, 1, L.seal], [0.018, 0.003, 0.7, 0.7, L.seal], [0.022, -0.004, 0.9, 0.3, L.seal]], 3); b.use(L.tinted ?? L.glass); flatFill(b, lift(K, -0.004), [loop(win, lo ? 0 : 0.020, lo ? 1 : 3)], 9, 0.25);
  if (lo) return; b.use(W.coat, 100); for (const y of [1.42, 1.66]) label(b, lift(K, 0.0006), -1.0, 1.0, y, y + 0.004, null, { nu: 2 }); b.use(L.dark); for (const g of [1, -1]) box(b, g * 0.62, 1.115, BACK + 0.030, 0.16, 0.13, 0.07, 0.010);
}

// ---------------------------------------------------------------- bumper, steps, mudguards
function low(b, lod, at) {
  const lo = lod > 0, end = BUMPER.ofZ(-3.912, 0.7), F = wallZ(-1, -4.398), A = lo ? [-end, -1.22, -1.09, 1.09, 1.22, end] : [-end, -1.262, -1.222, -1.182, -1.142, -1.104, -1.06, -0.5, 0.5, 1.06, 1.104, 1.142, 1.182, 1.222, 1.262, end];
  lengthwise(b, SB, -end, end, lo ? [[0.820, -0.10], [0.820, -0.003], [0.817, 0], [0.578, 0], [0.575, -0.10]] : [[0.820, -0.095], [0.820, -0.009], [0.8175, -0.0025], [0.811, 0], [0.584, 0], [0.5775, -0.0025], [0.575, -0.009], [0.575, -0.095]], W.bump, A); b.use(W.bump, 80); for (const g of [1, -1]) quad(b, [[g * 1.218, 0.575, -3.912], [g * 1.218, 0.820, -3.912], [g * 1.123, 0.820, -3.912], [g * 1.123, 0.575, -3.912]], [0, 0, 1]);
  if (lo) patch(b, F, -0.152, 0.152, 0.618, 0.770, W.tapeW, 0.010); else {
    b.use(W.frameL); box(b, 0, 0.694, -4.403, 0.318, 0.164, 0.008, 0.003); b.use(L.white); label(b, lift(F, 0.0098), 0.1524, -0.1524, 0.618, 0.770, at('plateC')); rivets(b, F, [0.336, 0.438].flatMap(x => [0.660, 0.749].flatMap(y => [[x, y], [-x, y]])), 0.0135, L.steel, 6); rivets(b, lift(F, 0.0025), [0.336, 0.438].flatMap(x => [0.660, 0.749].flatMap(y => [[x, y], [-x, y]])), 0.0070, L.steel, 5, 150);
    for (const g of [1, -1]) patch(b, F, g * 0.533 - 0.028, g * 0.533 + 0.028, 0.647, 0.770, L.dark, 0.0012, { s: 70 }); b.use(W.tapeW); label(b, deck(0.8212), -0.02, 0.14, -4.390, -4.330, null); }
  b.use(W.plastic, 88); quad(b, [[-0.36, 0.470, -4.120], [0.36, 0.470, -4.120], [0.40, 0.590, -4.200], [-0.40, 0.590, -4.200]], [0, -0.5, -1]); quad(b, [[-1.12, 0.60, -4.262], [1.12, 0.60, -4.262], [1.12, 0.86, -4.262], [-1.12, 0.86, -4.262]], [0, 0, -1]);
  const K = lo ? null : at('holes'); for (const g of [1, -1]) {
    // recess with two gripping steps
    const q = (Q, n, m, s) => { b.use(m, s); fold(b, Q.map(p => [g * p[0], p[1], p[2]]), [g * n[0], n[1], n[2]]); }; q([[1.020, 0.400, -3.880], [1.020, 0.400, -3.200], [1.020, 0.760, -3.200], [1.020, 0.760, -3.880]], [1, 0, 0], W.coat, 74); q([[1.020, 0.742, -3.880], [1.020, 0.742, -3.200], [1.188, 0.742, -3.200], [1.188, 0.742, -3.880]], [0, -1, 0], W.coat, 60);
    for (const [z, x1, y0] of [[-3.880, 1.205, 0.400], [-3.190, 1.165, 0.395]]) { q([[1.02, y0, z], [x1 - 0.02, y0, z], [x1, y0 + 0.05, z], [x1, 0.745, z], [1.02, 0.745, z]], [0, 0, 1], W.coat, 92); q([[1.02, y0, z - 0.006], [x1 - 0.02, y0, z - 0.006], [x1, y0 + 0.05, z - 0.006], [x1, 0.745, z - 0.006], [1.02, 0.745, z - 0.006]], [0, 0, -1], W.coat, 92); if (!lo) q([[x1, y0 + 0.05, z - 0.006], [x1, y0 + 0.05, z], [x1, 0.745, z], [x1, 0.745, z - 0.006]], [1, 0, 0], W.coat, 110); }
    for (const [y, z0, z1, x0, x1] of [[0.758, -3.845, -3.225, 1.120, 1.228], [0.440, -3.868, -3.200, 1.024, 1.228]]) {
      b.use(W.tread); box(b, g * (x0 + x1) / 2, y - 0.020, (z0 + z1) / 2, x1 - x0, 0.034, z1 - z0); if (lo) continue; const nz = Math.round((z1 - z0) / 0.075), nx = Math.round((x1 - x0) / 0.056), I = { at(z, x) { return [g * x, y - 0.0024, z, 0, 1, 0]; } }; for (let i = 0; i < nz; i++) for (let j = 0; j < nx; j++) label(b, I, z0 + (z1 - z0) * i / nz, z0 + (z1 - z0) * (i + 1) / nz, x0 + (x1 - x0) * j / nx, x0 + (x1 - x0) * (j + 1) / nx, K);
      b.use(W.treadL); const nt = Math.round((z1 - z0) / 0.024); for (let i = 0; i < nt; i++) { const z = z0 + (i + 0.5) * (z1 - z0) / nt; for (const x of x1 - x0 > 0.15 ? [x1 - 0.006, x1 - 0.062, x1 - 0.118] : [x1 - 0.006, x1 - 0.056]) fold(b, [[g * (x + 0.005), y - 0.006, z - 0.007], [g * (x + 0.005), y - 0.006, z + 0.007], [g * (x - 0.004), y + 0.003, z + 0.004], [g * (x - 0.004), y + 0.003, z - 0.004]], [g, 1, 0]); }
    }
    // mudguard: broad top, rounded lip, turned in below; its mud flap
    const M = lo ? [0, 2, 4, 6, 8, 10, 11].map(i => GUARD[i]) : GUARD, nn = M.map((p, i) => { const a = M[Math.max(0, i - 1)], c = M[Math.min(M.length - 1, i + 1)], u = c[0] - a[0], v = c[1] - a[1], l = Math.hypot(u, v); return [-v / l, u / l]; }), on = (i, x, h) => [g * x, M[i][1] + nn[i][1] * h, M[i][0] + nn[i][0] * h], run = (sec, m, s, up) => { b.use(m, s); sheet(b, M.length, sec.length, (i, j) => on(i, ...sec[j]), { flip: (g > 0) === up }); };
    run(lo ? [[0.80, 0.004], [1.262, 0.004]] : [[0.80, 0.004], [1.10, 0.012], [1.215, 0.010], [1.248, 0.004]], W.fender, 118, true); run(lo ? [[1.262, 0.004], [1.262, -0.042]] : [[1.248, 0.004], [1.262, -0.002], [1.269, -0.012], [1.271, -0.026], [1.270, -0.046]], W.fender, 124, true); if (!lo) run([[1.270, -0.046], [1.252, -0.047], [1.248, -0.018]], W.fender, 84, true); run([[1.250, -0.012], [0.80, -0.012]], W.fender, 58, true);
  }
}

// ---------------------------------------------------------------- inside
export const SEAT = { x: -0.620, y: 1.500, z: -3.330 };
function inside(b, lod) {
  const lo = lod > 0, zf = -4.225, zb = BACK - 0.025, X = 1.135; b.use(W.mat, 74); quad(b, [[-X, FLOOR, zf], [X, FLOOR, zf], [X, FLOOR, zb], [-X, FLOOR, zb]], [0, 1, 0]); b.use(W.dirt, 90); quad(b, [[-1.15, FLOOR - 0.05, zf], [1.15, FLOOR - 0.05, zf], [1.15, FLOOR - 0.05, BACK], [-1.15, FLOOR - 0.05, BACK]], [0, -1, 0]);
  b.use(W.trimL, 72); fold(b, [[-0.98, YR - 0.045, -3.975], [0.98, YR - 0.045, -3.975], [1.12, YR - 0.045, -3.86], [1.12, YR - 0.045, zb], [-1.12, YR - 0.045, zb], [-1.12, YR - 0.045, -3.86]], [0, -1, 0]); b.use(W.trimG, 78); fill(b, wallZ(-1, zb), sub([[[-1.14, FLOOR, 0], [1.14, FLOOR, 0], [1.12, YR, 0], [-1.12, YR, 0]]], loop([[-0.42, 1.880, 0.05], [0.42, 1.880, 0.05], [0.42, 2.340, 0.05], [-0.42, 2.340, 0.05]], 0, 1)), plain([-1.2, 0.01, 1.2], [1, 2.1, 2.6]));
  for (const g of [1, -1]) { b.use(W.trimG, 70); fold(b, [[g * X, FLOOR, -4.16], [g * X, FLOOR, -3.935], [g * (X - 0.02), YR - 0.04, -3.93]], [-g, 0, 0]); quad(b, [[g * X, FLOOR, -3.085], [g * X, FLOOR, zb], [g * (X - 0.02), YR - 0.04, zb], [g * (X - 0.02), YR - 0.04, -3.085]], [-g, 0, 0]); quad(b, [[g * (X - 0.02), 2.435, -3.95], [g * (X - 0.02), 2.435, -3.07], [g * (X - 0.02), YR - 0.04, -3.07], [g * (X - 0.02), YR - 0.04, -3.95]], [-g, 0, 0]); }
  // dashboard: a shelf under the panes, a hood over the dials on the left, the engine's cover between the seats
  const xs = lo ? [-X, -0.95, 0.95, X] : [-X, -1.08, -0.98, -0.5, 0.4, 0.98, 1.08, X], edge = xs.map(x => S0.at(CAB.ofX(x, 1.742), 1.742)[2] + 0.030), sec = [[1.742, 0], [1.738, -4.020], [1.705, -3.965], [1.520, -3.945], [1.420, -4.010], [1.300, -4.100], [FLOOR, -4.120]]; b.use(W.dash, 88); sheet(b, xs.length, sec.length, (i, j) => [xs[i], sec[j][0], j ? sec[j][1] : edge[i]]); b.use(W.trimG, 70); box(b, 0, 1.175, -3.42, 0.60, 0.28, 0.92, lo ? 0 : 0.050, 2);
  const [sx, sy, sz0] = [SEAT.x, SEAT.y, SEAT.z], n = lo ? 10 : 22, t = 0.52, u = [0, Math.sin(t), -Math.cos(t)], c = [sx, 1.800, sz0 - 0.450], on = (w, r, h = 0) => [c[0] + Math.cos(w) * r, c[1] + Math.sin(w) * r * u[1] + h * Math.cos(t), c[2] + Math.sin(w) * r * u[2] + h * Math.sin(t)];
  if (!lo) { b.use(W.dash, 84); box(b, sx, 1.752, -4.000, 0.52, 0.110, 0.130, 0.035, 2); const F = { at: (x, y) => [x, y, -3.9440, 0, 0, 1] }; patch(b, F, sx - 0.20, sx + 0.20, 1.575, 1.690, W.dialG, 0); for (const x of [-0.12, 0, 0.12]) turnedAt(b, [sx + x, 1.632, -3.9430], [0, 0, 1], [[0, 0.036], [0.001, 0.033], [0, 0.031]], 12, W.trimL); b.use(W.slot); for (const x of [0.36, 0.56, 0.90]) label(b, F, sx + x, sx + x + 0.16, 1.59, 1.67, null); b.use(W.trimL, 92); box(b, 0.36, 1.752, -4.10, 0.24, 0.016, 0.30, 0.004); }
  b.use(L.trim, 100); tube(b, Array.from({ length: n }, (_, i) => on(i / n * 6.28319, 0.228)), 0.0155, lo ? 3 : 6, [0, 1, 0.5], { loop: true }); for (const w of [0.12, 3.02, 4.71]) tube(b, [on(w, 0.222), on(w, 0.10, -0.020), on(w, 0.03, -0.028)], 0.013, lo ? 3 : 4); if (!lo) turnedAt(b, on(0, 0, -0.050), [0, Math.cos(t), Math.sin(t)], [[0, 0.060], [0.030, 0.062], [0.036, 0.050], [0.038, 0]], 12, L.trim); tube(b, [on(0, 0, -0.045), [sx, 1.52, -3.98], [sx, FLOOR, -4.08]], 0.036, lo ? 4 : 8);
  const back = (x, y0, z0, w, h, d, lean, m, s) => { const k = b.nv; b.use(m, s); box(b, 0, 0, 0, w, h, d, lo ? 0 : 0.045, 2); const cs = Math.cos(lean), sn = Math.sin(lean); for (let i = k; i < b.nv; i++) { const j = i * 3, y = b.P[j + 1], z = b.P[j + 2], ny = b.N[j + 1], nz = b.N[j + 2]; b.P[j] += x; b.P[j + 1] = y0 + y * cs - z * sn; b.P[j + 2] = z0 + z * cs + y * sn; b.N[j + 1] = ny * cs - nz * sn; b.N[j + 2] = nz * cs + ny * sn; } };
  for (const x of [sx, -sx]) { b.use(W.seat, 90); box(b, x, sy - 0.065, sz0 - 0.010, 0.500, 0.130, 0.490, lo ? 0 : 0.045, 2); back(x, 1.810, sz0 + 0.262, 0.470, 0.580, 0.110, 0.14, W.seat, 84); back(x, 2.185, sz0 + 0.318, 0.270, 0.165, 0.085, 0.14, W.seat, 84); b.use(W.seatS, 74); box(b, x, 1.220, sz0, 0.40, 0.33, 0.40); if (!lo) { b.use(L.dark); tube(b, [[x - 0.17, 2.09, sz0 + 0.34], [x + 0.20, 1.58, sz0 + 0.19], [x + 0.26, 1.52, sz0 + 0.10]], 0.012, 4); } }
}
export function cab(b, lod, at) { skin(b, lod); grille(b, lod, at); lamps(b, lod); wipers(b, lod); roof(b, lod); low(b, lod, at); inside(b, lod); }
