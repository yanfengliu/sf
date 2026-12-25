// Inside of the PCC car after cars 1055, 1057 and 1058: green below, cream above, two rows of round lamps, card racks, seats in pairs with a chromed bar, rails along the aisle, step wells, the operator's place.
import { body, roof, band, sAt, tAt, SF, SR, ZF, ZR, Y, TOP, WIN } from './pcc.shape.js';
import { PI, abs, min, max, sin, cos, clamp, lerp, hypot, add, sub, unit, cross, span, rounded, stadium, pierced, sheet, round3, weave, brick, bend, hash, rivets } from './shape.js';
import { IN as F, LOOK, lamp } from './look.js';
import { along, DOOR, sideWindow, place, REARGLASS } from './pcc.body.js';
import { doorLine, screenF, screenR, glassF, glassR } from './pcc.ends.js';
const FL = Y.floor, T = 0.062, UP = [0, 1, 0], HEADIN = 2.1;

// The outer skin moved inwards by d, level by level
export const inset = d => (s, y) => { const p = body(s, y); if (s >= ZF && s <= ZR) return [p[0] - d, y, p[2]]; const a = body(s - 4e-3, y), b = body(s + 4e-3, y), x = b[0] - a[0], z = b[2] - a[2], l = hypot(x, z) || 1; return [p[0] - z / l * d, y, p[2] + x / l * d]; };
const wall = inset(T), proud = inset(T + 0.014), bandAt = d => (s, y) => { const p = band(s, y); if (s >= ZF && s <= ZR) return [p[0] - d, y, p[2]]; const k = 1 - d / (hypot(p[0], p[2] - (s < 0 ? ZF : ZR)) || 1); return [p[0] * k, y, (s < 0 ? ZF : ZR) + (p[2] - (s < 0 ? ZF : ZR)) * k]; }, bandIn = bandAt(T);
// Point and normal of the ceiling, 5 cm below the roof
const over = (s, t, d = 0.05) => { const e = 2e-3, p = roof(s, t), a = roof(s, max(0, t - e)), b = roof(s, min(1, t + e)), c = roof(s - e, t), f = roof(s + e, t); let n = t > 0.996 ? UP : cross(sub(b, a), sub(f, c)); n = hypot(...n) < 1e-12 ? UP : unit(n); return { p: add(p, n, -d), n: n.map(v => -v) }; };
function vault(m, C, R, d = 0.05) { const id = R.map((t, j) => C.map((s, i) => { const o = over(s, typeof t === 'function' ? t(s) : t, d); return m.vert(o.p, o.n, i / (C.length - 1), j / (R.length - 1)); })); for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < C.length - 1; i++) { const a = id[j][i], b = id[j][i + 1], c = id[j + 1][i + 1], e = id[j + 1][i]; m.face(a, b, c); m.face(a, c, e); } }
const RACK = [tAt(2.672), tAt(2.79), tAt(2.9)], tX = x => { let a = 0, b = 1; for (let i = 0; i < 24; i++) { const c = (a + b) / 2; if (roof(0, c)[0] > x) a = c; else b = c; } return (a + b) / 2; };

function lining(m, q, D) {
  const front = sAt(-6.62), endB = place.xr(0.83, 1.6);
  m.mirrorX((M, w) => {
    const right = w > 0, J = [DOOR.front[1] + 0.014, DOOR.mid[0] - 0.014, DOOR.mid[1] + 0.014], spans = right ? [[J[0], J[1]], [J[2], SR]] : [[front, SR]]; // the lining ends a little behind the jambs
    { const C = along(SF, right ? DOOR.front[0] - 0.02 : front, 1); M.use(F.green); sheet(M, wall, C, [FL, 1.2, 1.57], { flip: -1 }); }
    for (const [a, b] of spans) { // lower wall, the ledge below the windows, the panel over them
      const C = along(a, b, 1), e = min(b, sAt(5.81)); M.use(F.green); sheet(M, wall, C, [FL, 1.2, Y.sill], { flip: -1 });
      if (!q) { M.use(F.steel); for (let i = 0; i < C.length - 1; i++) { const p = wall(C[i], 0.99), r = wall(C[i + 1], 0.99); if (abs(p[2]) > 5.3 || abs(r[2]) > 5.3) continue; M.quad([p[0] - 0.09, 0.87, p[2]], [r[0] - 0.09, 0.87, r[2]], [r[0] - 0.09, 0.98, r[2]], [p[0] - 0.09, 0.98, p[2]], [-1, 0, 0]); M.quad([p[0] - 0.09, 0.98, p[2]], [r[0] - 0.09, 0.98, r[2]], [r[0], 1.02, r[2]], [p[0], 1.02, p[2]], UP); } }
      const P = along(a === front ? sAt(-5.8) : a, e, 1); M.use(F.cream); const id = [[0.02, HEADIN - 0.004], [T + 0.016, HEADIN - 0.004], [T + 0.022, HEADIN + 0.01], [T + 0.014, HEADIN + 0.03], [T + 0.012, 2.334]].map(([d, y]) => P.map(s => inset(d)(s, y))); if (q) weave(M, [id[1], id[4]], { out: [-1, 0, 0] }); else { weave(M, [id[0], id[1]], { out: [0, -1, 0] }); weave(M, id.slice(1), { out: [-1, 0, 0] }); M.use(F.cord); M.tube(P.filter((_, i) => i % 2 === 0 || i === P.length - 1).map(s => add(inset(T + 0.035)(s, HEADIN - 0.012), UP, 0)), 0.0045, 3); }
    }
    // around the side windows: green posts, the depth of the wall
    const W = WIN.map((_, k) => k).filter(k => !right || (k > 0 && (k < 8 || k > 10))), eL = k => right && k === 1 ? J[0] : right && k === 11 ? J[2] : k ? (sAt(WIN[k - 1][1]) + sAt(WIN[k][0])) / 2 : sAt(-5.8), eR = k => right && k === 7 ? J[1] : k < 15 ? (sAt(WIN[k][1]) + sAt(WIN[k + 1][0])) / 2 : sAt(5.81);
    const reveal = (S0, d0, S1, L, look) => { M.use(look); weave(M, [L.map(p => S0(...p, d0)), L.map(p => S1(...p))], { loop: true, out: p => { const c = S1(...mid(L)); return sub(c, p); } }); };
    for (const k of W) { const o = sideWindow(M, k, w, 1, 0); M.use(F.green); pierced(M, wall, [eL(k), eR(k)], [Y.sill, HEADIN], rounded(o.W - 0.004, o.h - 0.012, 0, 0, [o.c[0], o.c[1] - 0.004]), { flip: -1 }); if (!q) reveal((s, y) => inset(0.03)(s, y), 0, wall, rounded(o.W - 0.004, o.h - 0.012, 0, 0, [o.c[0], o.c[1] - 0.004]), F.green); }
    // small windows
    const c = z => sAt(z, 2.394), K = TOP.map((_, k) => k).filter(k => !right || (k > 0 && (k < 8 || k > 10))), rack = 2.672, H4 = q ? [2.334, rack] : [2.334, 2.42, 2.5, 2.59, rack], H5 = [2.4, ...H4.slice(q ? 1 : 2)]; M.use(F.cream);
    for (const k of K) { const s = c(TOP[k]), L = stadium(0.585, 0.21, q ? 1 : 3, [s, 2.501]), cell = [c(TOP[k] - 0.36215), c(TOP[k] + 0.36215)]; M.use(F.cream); pierced(M, bandIn, cell, [2.334, rack], L, { flip: -1 }); if (!q) { M.use(F.seal); const O = stadium(0.573, 0.197, 3, [s, 2.501]); weave(M, [O.map(p => band(...p)), L.map(p => bandIn(...p))], { loop: true, out: p => sub(bandIn(s, 2.501), p) }); M.use(F.line); const z = cell[1], p = bandIn(z, 2.34), r = bandIn(z, rack - 0.004); M.quad(add(p, [1, 0, 0], -0.0012, [0, 0, 1], -0.0018), add(p, [1, 0, 0], -0.0012, [0, 0, 1], 0.0018), add(r, [1, 0, 0], -0.0012, [0, 0, 1], 0.0018), add(r, [1, 0, 0], -0.0012, [0, 0, 1], -0.0018), [-1, 0, 0]); } }
    M.use(F.cream); if (right) { const h = 0.36215; for (const [a, b, H] of [[c(TOP[7] + h), J[1], H4], [J[1], J[2], H5], [J[2], c(TOP[11] - h), H4], [J[0], c(TOP[1] - h), H4]]) sheet(M, bandIn, [a, b], H, { flip: -1 }); sheet(M, bandIn, along(sAt(-6.7), J[0], 1), H5, { flip: -1 }); } else sheet(M, bandIn, along(sAt(-6.7), c(TOP[0] - 0.36215), 1), H4, { flip: -1 }); sheet(M, bandIn, along(c(TOP[15] + 0.36215), SR, 1), H4, { flip: -1 });
    // quarter window and back windows
    const G = REARGLASS(q ? 2 : 1); M.use(F.cream); pierced(M, wall, [sAt(5.81), endB], [Y.sill, 2.334], G, { flip: -1 });
    const back = (u, y) => [-u, y, glassR(-u, y) - 0.05], B = screenR(q ? 1 : 3, true).map(([x, y]) => [-x, y]); pierced(M, back, [-0.9, 0], [Y.sill, 2.334], B, { flip: -1 });
    // round the windscreen, green
    const ahead = (x, y) => [x, y, glassF(x, y) + 0.045], A = screenF(q ? 2 : 4, true); M.use(F.green); pierced(M, ahead, [0, right ? 0.9 : 0.96], [1.56, 2.34], A, { flip: -1 });
    if (!right) { const a = sAt(-6.78), b = sAt(-5.8); pierced(M, wall, [a, b], [Y.sill, 2.334], rounded(0.93, 0.66, 0.02, 1, [(sAt(-6.792, 1.98) + sAt(-5.898, 1.98)) / 2, 1.978]), { flip: -1 }); }
    // ceiling, racks with their cards, mouldings, ribs
    const Cc = along(SF, SR, 1), inner = Cc.filter(s => { const z = body(s, 2.394)[2]; return z > -6.3 && z < 6.2; }); M.use(F.ceiling); vault(M, Cc, q ? [RACK[0], 0.7, 1] : [RACK[2], 0.6, 0.78, 0.9, 1]); if (q) return; M.use(F.cream); vault(M, Cc, RACK);
    for (const [t, r] of [[RACK[0], 0.017], [RACK[2], 0.011]]) { const R = [-1, -0.5, 0.2, 1].map(k => inner.map(s => { const o = over(s, t + k * r * 0.45), h = (1 - k * k) * r; return add(o.p, o.n, h); })); weave(M, R, { out: [-0.5, -1, 0] }); }
    M.use(F.ceiling); for (let i = 0; i < 9; i++) { const z = -5.79 + i * 1.4486, A = [RACK[2], 0.6, 0.7, 0.8, 0.9, 0.96, 1].map(t => over(z, t)), row = (dz, h) => A.map(o => add(o.p, o.n, h, [0, 0, 1], dz)); weave(M, [row(-0.018, 0), row(-0.011, 0.006), row(0.011, 0.006), row(0.018, 0)], { out: [0, -1, 0] }); }
    // cards with advertisements and notices
    for (let i = 1; i < 15; i++) { const z0 = -5.36 + i * 0.7243, k = hash(i, w + 3); if (k < 0.22 && i > 1) continue; const d = D?.cards?.[Math.floor(hash(i + 9, w * 5) * D.cards.length)], z1 = z0 + 0.69; M.use({ ...F.card, color: d ? '#c9c5b6' : ['#8c2f22', '#2f4d73', '#c9c5b6', '#c08a2c', '#3f5c46'][Math.floor(k * 37) % 5], ...(d ? { decal: d } : {}) }); const id = [RACK[0] + 0.012, RACK[1], RACK[2] - 0.008].map((t, j) => [z0, z1].map((z, h) => { const o = over(z, t, 0.0545); return M.vert(o.p, o.n, w > 0 ? h : 1 - h, j / 2); })); for (let j = 0; j < 2; j++) { const [a, b] = id[j], [e, f] = id[j + 1]; M.face(a, b, f); M.face(a, f, e); } }
  });
  // walls over the windscreen and over the back windows
  m.use(F.cream); for (const [zw, e, w] of [[-6.71, 1, 0.94], [6.47, -1, 0.88]]) { const P = span(-w, w, q ? 4 : 8).map(x => [[x * e, 2.33, zw], [x * e, min(2.84, underRoof(abs(x), zw) + 0.012), zw]]); weave(m, [P.map(p => p[0]), P.map(p => [p[0][0], (p[0][1] + p[1][1]) / 2, zw]), P.map(p => p[1])], { out: [0, 0, e] }); } m.use(F.green); { const X = span(-0.94, 0.94, 6); weave(m, [X.map(x => [x, 2.335, -6.7]), X.map(x => [x, 2.335, min(-6.7, glassF(abs(x), 2.335) + 0.035)])], { out: [0, -1, 0] }); m.use(F.cream); weave(m, [X.map(x => [x * 0.92, 2.335, 6.47]), X.map(x => [x * 0.92, 2.335, max(6.47, glassR(abs(x) * 0.92, 2.335) - 0.035)])], { out: [0, -1, 0] }); }
}
// Height of the ceiling over a point of the ends, where the roof is a fan around the middle of the last straight frame
const underRoof = (x, z) => { const F = z < 0 ? ZF : ZR, S = z < 0 ? SF : SR, aim = Math.atan2(x, abs(z - F)), d = hypot(x, z - F); let a = F, b = S; for (let i = 0; i < 24; i++) { const c = (a + b) / 2, p = body(c, 2.394); if (Math.atan2(p[0], abs(p[2] - F)) > aim) a = c; else b = c; } let u = 0, v = 1; for (let i = 0; i < 24; i++) { const c = (u + v) / 2, p = roof(a, c); if (hypot(p[0], p[2] - F) > d) u = c; else v = c; } return roof(a, u)[1] - 0.05; };
const mid = L => L.reduce((a, p) => [a[0] + p[0] / L.length, a[1] + p[1] / L.length], [0, 0]);

// Lamps in the ceiling, ventilators with a lamp in the middle, rails and stanchions
function above(m, q) {
  const X = 0.62, t = tX(X); m.mirrorX((M, w) => {
    for (let i = 0; i < 12; i++) { const z = -5.42 + i * 0.99, o = over(z, t); if (q) { M.use(F.bulb); round3(M, add(o.p, o.n, 0.01), o.n, [[0.075, 0], [0, 0.02]], 6); continue; } M.use(F.cream); round3(M, o.p, o.n, [[0.104, 0], [0.095, 0.016], [0.073, 0.021]], 10); M.use(F.bulb); round3(M, o.p, o.n, [[0.075, 0.018], [0.05, 0.038], [0, 0.044]], 10); }
    if (q) { M.use(F.steel); for (const s of rows(w)) M.rod([0.372, 1.86, s + 0.36], [0.372, 2.8, s + 0.36], 0.018, 4, { caps: false }); return; }
    M.use(F.steel); const R = w > 0 ? [[-4.75, -0.1], [2.55, 5.34]] : [[-4.72, 5.14]]; for (const [a, b] of R) { M.tube(bend([[0.372, 3.0, a], [0.372, 2.8, a], [0.372, 2.8, b], [0.372, 3.0, b]], 0.07, 2), 0.0165, 6, { up: [1, 0, 0] }); for (let z = a + 0.72; z < b - 0.4; z += 1.4486) { M.rod([0.372, 2.8, z], [0.352, 3.02, z], 0.013, 5, { caps: false, r2: 0.02 }); const o = over(z, tX(0.352)); round3(M, add(o.p, o.n, -0.002), o.n, [[0.045, 0], [0.04, 0.014], [0.02, 0.018]], 8); } }
    for (const s of rows(w)) { const z = s + 0.355; M.use(F.steel); M.rod([0.372, 1.85, z], [0.372, 2.8, z], 0.0165, 6, { caps: false }); M.use(F.fitting); M.rod([0.372, 2.76, z], [0.372, 2.83, z], 0.024, 6, { caps: false }); M.rod([0.372, 1.85, z], [0.372, 1.93, z], 0.0215, 6, { caps: false }); }
    // straps
    M.use(F.strap); for (const z of w > 0 ? [-3.6, -3.35, -1.2, 3.9] : [-4.2, -3.9, -1.6, 0.4, 2.7]) { const P = [[0.372, 2.815, z - 0.012], [0.372, 2.68, z - 0.03], [0.372, 2.56, z - 0.045], [0.372, 2.52, z], [0.372, 2.56, z + 0.045], [0.372, 2.68, z + 0.03], [0.372, 2.815, z + 0.012]]; weave(M, [P.map(p => add(p, [1, 0, 0], -0.014)), P.map(p => add(p, [1, 0, 0], 0.014))], { out: [0, 0, 1] }); }
  });
  if (q) return; for (const [z, on] of [[-4.4, 0], [-2.55, 1], [-0.75, 1], [1.05, 0], [2.85, 1], [4.65, 0]]) { const p = [0, 3.063, z], n = [0, -1, 0]; m.use(F.cream); round3(m, p, n, on ? [[0.2, 0], [0.19, 0.018], [0.165, 0.02], [0.158, 0.012], [0.14, 0.034], [0.115, 0.036], [0.108, 0.026], [0.078, 0.05]] : [[0.15, 0], [0.14, 0.016], [0.1, 0.02], [0, 0.021]], 12); if (on) { m.use(F.bulb); round3(m, p, n, [[0.078, 0.048], [0.05, 0.066], [0, 0.074]], 10); } else { m.use(F.mesh); round3(m, p, n, [[0.105, 0.0215], [0, 0.0225]], 12); } }
}
const rows = w => (w > 0 ? [-2.53, -1.8057, -1.0814, -0.3571, 2.75, 3.4743, 4.1986, 4.9229] : [-2.53, -1.8057, -1.0814, -0.3571, 0.3672, 1.0915, 1.8158, 2.5401, 3.2644, 3.9887, 4.713]);

// A seat for two: cushion and back in dark green leather, a painted plate behind, the chromed bar with its hump on the aisle, one foot. z is the middle of the cushion, the aisle at x = 0.345
function pair(m, z, q) {
  const c = 0.77, y = FL + 0.45, lean = 0.2, at = (h, d) => [z + 0.2 + sin(lean) * h + cos(lean) * d, y + 0.0 + cos(lean) * h - sin(lean) * d];
  if (q) { m.use(F.leather); m.box(0.83, 0.12, 0.44, { at: [c, y - 0.06, z] }); m.at({ p: [c, y - 0.02, z + 0.22], r: [lean, 0, 0] }, () => m.box(0.83, 0.54, 0.05, { at: [0, 0.27, 0] })); return; }
  m.use(F.leather); brick(m, 0.83, 0.115, 0.45, { at: [c, y - 0.0575, z], bevel: 0.032 }); m.at({ p: [c, y - 0.03, z + 0.215], r: [lean, 0, 0] }, () => { brick(m, 0.81, 0.5, 0.055, { at: [0, 0.27, 0], bevel: 0.022 }); m.use(F.plate); m.quad([-0.41, 0.0, 0.031], [0.41, 0.0, 0.031], [0.41, 0.505, 0.031], [-0.41, 0.505, 0.031], [0, 0, 1]); m.use(F.steel); m.quad([-0.41, 0.462, 0.033], [0.41, 0.462, 0.033], [0.41, 0.474, 0.033], [-0.41, 0.474, 0.033], [0, 0, 1]); m.use(F.frame); m.box(0.022, 0.55, 0.07, { at: [-0.413, 0.235, 0.0] }); });
  const p = (x, h) => { const [a, b] = at(h, 0.03); return [x, b, a]; }; m.use(F.steel); m.tube(bend([p(0.352, 0.2), p(0.352, 0.565), p(0.5, 0.565), p(0.6, 0.53), p(1.17, 0.53)], 0.05, 2), 0.0135, 4);
  m.use(F.frame); m.box(0.035, 0.33, 0.3, { at: [0.44, FL + 0.165, z] }); m.box(0.78, 0.03, 0.34, { at: [c, y - 0.13, z] });
}
// A bench along the side, its back against the wall below the windows
function bench(m, z0, z1, q) { const y = FL + 0.45, zc = (z0 + z1) / 2, L = z1 - z0, n = 3; m.use(F.leather); if (q) { m.box(0.45, 0.12, L, { at: [0.95, y - 0.06, zc] }); m.box(0.06, 0.4, L, { at: [1.13, y + 0.2, zc] }); return; } for (let i = 0; i < n; i++) { const a = z0 + L * (i + 0.5) / n; brick(m, 0.46, 0.115, L / n - 0.008, { at: [0.94, y - 0.0575, a], bevel: 0.03 }); m.at({ p: [1.12, y + 0.02, a], r: [0, 0, -0.12] }, () => brick(m, 0.055, 0.42, L / n - 0.008, { at: [0, 0.2, 0], bevel: 0.02 })); } m.use(F.frame); m.box(0.4, 0.33, L - 0.06, { at: [0.97, FL + 0.165, zc] }); m.use(F.steel); m.rod([0.72, 1.55, z0 - 0.02], [0.72, 1.2, z0 - 0.02], 0.0135, 5, { caps: false }); m.tube(bend([[0.72, 1.2, z1 + 0.02], [0.72, 1.62, z1 + 0.02], [1.16, 1.62, z1 + 0.02]], 0.06, 2), 0.0135, 5); }

// Floor with the wells of both doors: two steps down, yellow edges
// Black sheets between skin and lining, so that no lamplight comes through the joints of the skin
function backing(m) {
  const S = bandAt(0.045), c = z => sAt(z, 2.394), h = 0.36215; m.mirrorX((M, w) => { const right = w > 0, a = sAt(-6.72), b = sAt(6.3), D = [DOOR.front[1] + 0.02, DOOR.mid[0] - 0.02, DOOR.mid[1] + 0.02]; M.use(LOOK.gap); for (const [u, v, lo] of right ? [[a, D[0], 2.36], [D[0], D[1], 2.13], [D[1], D[2], 2.36], [D[2], b, 2.13]] : [[a, sAt(-5.82), 2.342], [sAt(-5.82), b, 2.13]]) sheet(M, inset(0.045), along(u, v, 1), [lo, 2.4]);
    for (const s of right ? [c(TOP[1] - h), c(TOP[7] + h), c(TOP[11] - h), c(TOP[15] + h)] : [c(TOP[0] - h), c(TOP[15] + h)]) sheet(M, S, [s - 0.03, s + 0.03], [2.405, 2.66]);
    const X = span(-0.9, 0, 4), P = y => X.map(x => [-x, y, glassR(-x, y) - 0.028]); weave(M, [P(2.338), P(2.392)], { out: [0, 0, 1] }); });
}
function ground(m, q) {
  const E = (z, w) => wall(sAt(clamp(z, -6.7, 6.4), 0.9), 0.9)[0] * w, a = -6.7, b = 6.42, Z = q ? [a, -5.1, 0.41, 1.95, 4.5, b] : [a, -6.0, -5.1, -4, -3, -2, -1, 0.0, 0.41, 1.18, 1.95, 3, 4, 5, 5.8, b], edge = { front: 0.62, mid: 0.6 };
  const F0 = doorLine.front, t = unit([F0.b[0] - F0.a[0], 0, F0.b[1] - F0.a[1]]), n = [t[2], 0, -t[0]], inn = (k, d, w) => { const { a, b } = doorLine[k]; return [lerp(a[0], b[0], w) - (k === 'front' ? n[0] : 1) * d, 0, lerp(a[1], b[1], w) - (k === 'front' ? n[2] : 0) * d]; };
  const lineX = z => { const p = inn('front', edge.front, 0), r = inn('front', edge.front, 1); return lerp(p[0], r[0], clamp((z - p[2]) / (r[2] - p[2]))); };
  m.use(F.floor); for (let i = 0; i < Z.length - 1; i++) { const z0 = Z[i], z1 = Z[i + 1], X = z => (z1 <= -5.05 ? lineX(z) : z0 >= 0.4 && z1 <= 1.96 ? doorLine.mid.a[0] - edge.mid : E(z, 1)), C = q ? [-1, 1] : [-1, -0.33 / 1.19, 0.33 / 1.19, 1], P = z => C.map(c => [c < -0.9 ? E(z, -1) : c > 0.9 ? X(z) : min(c * 1.19, X(z) - 0.01), FL, z]), A = P(z0), B = P(z1); for (let j = 0; j < C.length - 1; j++) { m.use(!q && j === 1 ? F.aisle : F.floor); m.quad(A[j], B[j], B[j + 1], A[j + 1], UP); } }
  const side = (z, y) => [wall(sAt(z, y), y)[0], y, z]; m.use(F.floor); m.quad([0.3, FL, -6.62], side(-6.62, FL), side(-6.95, FL), [0.3, FL, -6.95], UP);
  for (const k of ['front', 'mid']) { const e = edge[k], S = [[0.0, 0.345], [0.37, 0.345], [0.37, 0.6], [e, 0.6], [e, FL]], p = (d, y, w) => { const o = inn(k, d, w); return [o[0], y, o[2]]; }; for (let i = 0; i < 4; i++) { const [d0, y0] = S[i], [d1, y1] = S[i + 1], flat = y0 === y1; m.use(flat ? F.floor : F.green); m.quad(p(d0, y0, 0), p(d1, y1, 0), p(d1, y1, 1), p(d0, y0, 1), flat ? UP : k === 'front' ? n : [1, 0, 0]); }
    m.use(F.green); for (const w of [0, 1]) { const s = w ? -1 : 1, dir = k === 'front' ? t.map(v => v * s) : [0, 0, s]; for (const [d0, d1, y0] of [[0, 0.37, 0.33], [0.37, e, 0.6]]) { const i = d0 ? d0 - 0.05 : 0.004, P = [p(i, y0, w), p(d1, y0, w), p(d1, FL, w), p(i, FL, w)]; m.quad(...(w ? P : [P[1], P[0], P[3], P[2]]), dir); } }
    if (!q) { m.use(LOOK.grime); const g = 0.02, V = [0, 1].map(w => S.map(([d, y], i) => { const o = p(d + (i ? g : -0.03), y - g, w), z = (w ? 1 : -1) * g; return k === 'front' ? add(o, t, z) : [o[0], o[1], o[2] + z]; })); for (let i = 0; i < 4; i++) m.quad(V[0][i], V[1][i], V[1][i + 1], V[0][i + 1], S[i][1] === S[i + 1][1] ? [0, -1, 0] : [-1, 0, 0]); for (const w of [0, 1]) { const P = [V[w][0], V[w][1], V[w][4], p(-0.03, FL - g, w)]; if (k === 'front') P[3] = add(P[3], t, (w ? 1 : -1) * g); else P[3][2] += (w ? 1 : -1) * g; m.quad(...(w ? [P[1], P[0], P[3], P[2]] : P), k === 'front' ? t.map(v => v * (w ? 1 : -1)) : [0, 0, w ? 1 : -1]); } }
    m.use(F.yellow); for (const [d, y] of [[0.37, 0.6], [e, FL]]) m.quad(p(d, y + 0.003, 0), p(d + 0.05, y + 0.003, 0), p(d + 0.05, y + 0.003, 1), p(d, y + 0.003, 1), UP); if (q) continue;
    // housing of the door engine above the leaves, with its slots
    const c0 = p(0.07, 2.46, 0), c1 = p(0.07, 2.46, 1), yaw = Math.atan2(c1[0] - c0[0], c1[2] - c0[2]), len = hypot(c1[0] - c0[0], c1[2] - c0[2]); m.at({ p: [(c0[0] + c1[0]) / 2, 2.475, (c0[2] + c1[2]) / 2], r: [0, yaw, 0] }, () => { m.use(F.cream); brick(m, 0.19, 0.31, len, { at: [-0.03, 0, 0], bevel: 0.025 }); m.use(F.line); for (let i = 0; i < 6; i++) m.quad([-0.1262, -0.075 + (i % 2) * 0.05, -len / 2 + 0.2 + i * 0.2], [-0.1262, -0.075 + (i % 2) * 0.05, -len / 2 + 0.31 + i * 0.2], [-0.1262, -0.068 + (i % 2) * 0.05, -len / 2 + 0.31 + i * 0.2], [-0.1262, -0.068 + (i % 2) * 0.05, -len / 2 + 0.2 + i * 0.2], [-1, 0, 0]); m.use(F.iron); m.box(0.05, 0.03, 0.34, { at: [0.02, -0.17, 0] }); }); }
  if (q) return; // panels and rails beside the wells
  m.use(F.frame); for (const [z, x] of [[-5.04, 0.62], [0.36, 0.6], [2.0, 0.6]]) { m.box(1.18 - x, 0.62, 0.025, { at: [(1.18 + x) / 2, 1.25, z] }); }
  m.use(F.steel); for (const [z, x] of [[-5.04, 0.6], [0.36, 0.58], [2.0, 0.58]]) { m.tube(bend([[x, FL, z], [x, 1.66, z], [1.17, 1.66, z]], 0.06, 2), 0.0155, 6); m.rod([x, 1.6, z], [x, 2.985, z], 0.0155, 6, { caps: false }); }
  m.rod([0.5, FL, 1.18], [0.5, 3.04, 1.18], 0.0165, 7, { caps: false }); round3(m, [0.5, FL, 1.18], UP, [[0.045, 0], [0.04, 0.012], [0.018, 0.016]], 8);
}

// The operator's place: cabinet behind him with notices, seat, dash, farebox, mirrors, fan
function cab(m, q, D) {
  m.use(F.green); if (q) { m.box(0.7, 1.8, 0.18, { at: [-0.77, FL + 0.9, -5.11] }); m.box(1.58, 0.66, 0.3, { at: [-0.1, FL + 0.33, -6.7] }); m.use(F.leather); m.box(0.44, 0.1, 0.42, { at: [-0.56, 1.29, -5.86] }); m.box(0.42, 0.5, 0.07, { at: [-0.56, 1.6, -5.63] }); m.use(F.dark); m.box(0.24, 0.85, 0.28, { at: [0.1, FL + 0.43, -6.32] }); return; }
  m.box(0.57, 1.91, 0.16, { at: [-0.705, FL + 0.955, -5.12] }); m.box(0.17, 1.76, 0.155, { at: [-1.07, FL + 0.88, -5.12] }); m.use(F.steel); for (const x of [-0.425, -0.98]) brick(m, 0.03, 1.91, 0.17, { at: [x, FL + 0.955, -5.12], bevel: 0.004 }); m.box(0.6, 0.02, 0.006, { at: [-0.71, 1.62, -5.036] }); m.box(0.6, 0.02, 0.006, { at: [-0.71, 2.1, -5.036] });
  for (const [x, y, w, h, k, c] of [[-0.71, 1.86, 0.5, 0.42, 0, '#c4c1b2'], [-0.71, 2.33, 0.36, 0.38, 1, '#c4c1b2']]) { m.use({ ...F.card, color: c, ...(D?.notices?.[k] ? { decal: D.notices[k] } : {}) }); m.quad([x - w / 2, y - h / 2, -5.035], [x + w / 2, y - h / 2, -5.035], [x + w / 2, y + h / 2, -5.035], [x - w / 2, y + h / 2, -5.035], [0, 0, 1]); }
  m.use(F.steel); m.tube(bend([[-0.41, 1.3, -5.02], [-0.41, 1.3, -4.96], [-0.41, 1.95, -4.96], [-0.41, 1.95, -5.02]], 0.03, 2), 0.0155, 6, { up: [0.02, 0, 1] });
  // seat on a post
  m.use(F.iron); m.rod([-0.56, FL, -5.84], [-0.56, 1.26, -5.84], 0.05, 8, { caps: false }); m.use(F.dark); brick(m, 0.46, 0.09, 0.42, { at: [-0.56, 1.295, -5.86], bevel: 0.03 }); m.at({ p: [-0.56, 1.33, -5.65], r: [0.12, 0, 0] }, () => brick(m, 0.44, 0.52, 0.075, { at: [0, 0.29, 0], bevel: 0.03 }));
  // dash: a green cupboard under a dark sloping top, pedals, switches, a wheel for the brake
  const X0 = -0.98, X1 = 0.56; m.use(F.green); m.box(X1 - X0, 0.62, 0.02, { at: [(X0 + X1) / 2, FL + 0.31, -6.62] }); m.quad([X1, FL, -6.62], [X1, FL, -6.95], [X1, 1.47, -6.95], [X1, 1.47, -6.62], [1, 0, 0]); m.use(F.dark); m.quad([X0, 1.49, -6.56], [X1, 1.49, -6.56], [X1, 1.585, -6.95], [X0 + 0.14, 1.585, -6.95], [0, 1, 0.2]); m.quad([X0, 1.44, -6.56], [X1, 1.44, -6.56], [X1, 1.49, -6.56], [X0, 1.49, -6.56], [0, 0, 1]); m.use(F.line); for (const x of [0.14, 0.35]) m.box(0.003, 0.55, 0.002, { at: [x, FL + 0.31, -6.609] });
  m.use(F.iron); m.at({ p: [-0.56, 1.52, -6.62], r: [0.45, 0, 0] }, () => brick(m, 0.5, 0.05, 0.2, { bevel: 0.01 })); m.use(F.dial); for (const x of [-0.68, -0.56, -0.44]) round3(m, [x, 1.556, -6.607], [0, 0.9, 0.436], [[0.038, 0], [0.036, 0.006], [0, 0.006]], 8); for (let i = 0; i < 6; i++) { m.use(lamp(['#a01410', '#a01410', '#1c8a40', '#c07a10', '#c9c5b6', '#c9c5b6'][i], i < 4 ? 0.03 : 0.02)); m.box(0.018, 0.012, 0.018, { at: [-0.3 + i * 0.045, 1.52, -6.6] }); }
  // side desk with switches at the left hand
  m.use(F.green); m.box(0.2, 0.5, 0.72, { at: [-0.92, FL + 0.3, -5.98] }); m.use(F.dark); m.box(0.21, 0.02, 0.72, { at: [-0.92, FL + 0.56, -5.98] }); m.use(F.steel); for (let i = 0; i < 5; i++) m.rod([-0.9, FL + 0.57, -6.26 + i * 0.12], [-0.89, FL + 0.6, -6.27 + i * 0.12], 0.006, 4);
  // farebox on its stand, the pole beside it with a bar to the dash
  m.use(F.box); brick(m, 0.25, 0.62, 0.3, { at: [0.09, FL + 0.31, -6.3], bevel: 0.012 }); m.use(F.steel); m.box(0.255, 0.012, 0.305, { at: [0.09, FL + 0.63, -6.3] }); m.use(F.dark); weave(m, [[1.48, 0.15], [1.7, 0.15], [1.7, 0.15], [1.8, -0.06], [1.8, -0.06], [1.78, -0.15], [1.48, -0.15]].map(([y, z]) => [[-0.038, y, -6.3 + z], [0.218, y, -6.3 + z]]), { out: p => [0, p[1] - 1.6, p[2] + 6.3] }); for (const s of [-1, 1]) { const P = [[1.48, 0.15], [1.48, -0.15], [1.78, -0.15], [1.8, -0.06], [1.7, 0.15]].map(([y, z]) => m.vert([0.09 + s * 0.128, y, -6.3 + z], [s, 0, 0])); for (let i = 1; i < 4; i++) if (s > 0) m.face(P[0], P[i], P[i + 1]); else m.face(P[0], P[i + 1], P[i]); } m.use(F.screenlet); m.quad([0.01, 1.725, -6.198], [0.17, 1.725, -6.198], [0.17, 1.782, -6.318], [0.01, 1.782, -6.318], [0, 0.9, 0.43]);
  m.use(F.steel); const px = 0.3, pz = -6.16; m.rod([px, FL, pz], [px, 3.0, pz], 0.0165, 7, { caps: false }); for (const [y, n] of [[FL, UP], [2.985, [0, -1, 0]]]) round3(m, [px, y, pz], n, [[0.045, 0], [0.04, 0.012], [0.018, 0.016]], 8); m.tube(bend([[px, 1.62, pz], [px + 0.02, 1.62, pz - 0.12], [px + 0.2, 1.64, pz - 0.3], [px + 0.2, FL + 0.02, pz - 0.36]], 0.07, 2), 0.0155, 6, { up: [1, 0, 0.1] }); m.rod([-0.38, FL, -5.32], [-0.38, 3.02, -5.32], 0.0165, 7, { caps: false });
  // mirrors, fan, number and signs on the wall over the windscreen
  for (const [x, y, z, r] of [[0.43, 2.52, -6.6, 0.095], [-0.3, 2.5, -6.6, 0.07]]) { m.use(F.dark); round3(m, [x, y, z - 0.05], [0, -0.1, 1], [[0.03, -0.06], [0.03, 0.02], [r, 0.03], [r, 0.045]], 12); m.use(F.mirror); round3(m, [x, y, z - 0.05], [0, -0.1, 1], [[r - 0.004, 0.045], [r * 0.5, 0.056], [0, 0.06]], 12); }
  m.use(F.dark); round3(m, [0.02, 2.2, -6.62], [0, 0, 1], [[0.05, -0.08], [0.05, 0], [0.03, 0.02], [0, 0.022]], 8); for (let i = 0; i < 3; i++) m.at({ p: [0.02, 2.2, -6.6], r: [0, 0, i * 2.094] }, () => m.quad([-0.025, 0.02, 0.01], [0.03, 0.02, -0.008], [0.045, 0.1, -0.008], [-0.03, 0.095, 0.012], [0, 0, 1])); for (const r of [0.07, 0.115]) m.tube(Array.from({ length: 12 }, (_, i) => [0.02 + cos(i * PI / 6) * r, 2.2 + sin(i * PI / 6) * r, -6.58]), 0.0025, 3, { loop: true }); m.rod([0.02, 2.25, -6.66], [0.02, 2.34, -6.7], 0.01, 5);
  const wallY = y => lerp(-6.72, -6.66, (y - 2.33) / 0.53) + 0.003, sign = (x, y, w, h, look, decal) => { m.use({ ...look, ...(decal ? { decal } : {}) }); m.quad([x - w / 2, y - h / 2, wallY(y - h / 2)], [x + w / 2, y - h / 2, wallY(y - h / 2)], [x + w / 2, y + h / 2, wallY(y + h / 2)], [x - w / 2, y + h / 2, wallY(y + h / 2)], [0, 0, 1]); };
  if (D) { signOn(m, sign, D); } else sign(0.2, 2.53, 0.24, 0.17, { ...F.card, color: '#8e1c18' });
}
// On the wall over the windscreen: red exit notice, three round prohibitions, the number of the car
const signOn = (m, sign, D) => { sign(0.2, 2.53, 0.24, 0.17, { ...F.card, color: '#8e1c18' }, D.exit); sign(-0.08, 2.55, 0.26, 0.09, { ...F.card, color: '#c6bc93' }, D.rounds); sign(0.0, 2.72, 0.17, 0.05, { ...F.card, color: '#c6bc93' }, D.inside); };

export function inside(m, q, D = null) {
  lining(m, q, D); if (!q) backing(m, q); above(m, q); ground(m, q); cab(m, q, D);
  m.mirrorX((M, w) => { for (const z of rows(w)) pair(M, z, q); if (w > 0) bench(M, -4.92, -3.42, q); else bench(M, -4.9, -3.42, q); });
  m.use(F.leather); const y = FL + 0.45; if (q) { m.box(1.9, 0.12, 0.46, { at: [0, y - 0.06, 6.08] }); m.box(1.8, 0.4, 0.06, { at: [0, y + 0.2, 6.34] }); return m; } for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 0.475; brick(m, 0.468, 0.115, 0.46, { at: [x, y - 0.0575, 6.08], bevel: 0.03 }); m.at({ p: [x, y - 0.02, 6.3], r: [0.16, 0, 0] }, () => brick(m, 0.468, 0.42, 0.06, { at: [0, 0.22, 0], bevel: 0.02 })); } m.use(F.frame); m.box(1.86, 0.33, 0.4, { at: [0, FL + 0.165, 6.1] });
  return m;
}
void rivets; void proud;
