// Outer skin of the PCC car: panels with their stripes and mouldings, every window with rubber or sash, front, rear and doors.
// Everything is drawn for the right-hand side; Mesher.mirrorX makes the left one, which differs in doors and windows.
import { body, band, roof, sAt, tAt, paintLine, curl, hem, WIN, TOP, DOORS, SF, SR, ZF, ZR, Y } from './pcc.shape.js';
import { table, track, clamp, lerp, span, abs, min, max, floor, hypot, sign, PI, cos, sin, weave, add, sub, unit, cross, dot, mix, rounded, stadium, grow, split, sheet, pierced, frames, flatFrames, run, pane, rivets, onSkin, lace, normal, smooth, bend } from './shape.js';
import { LOOK as F, lamp } from './look.js';

const cols = (a, b, step) => span(a, b, max(1, Math.ceil(abs(b - a) / step)));
// Columns that get closer together where the plan bends
export const along = (a, b, q, wide = q ? 1.45 : 0.36) => { const o = [a], fine = q ? 0.2 : 0.11; let s = a; while (s < b - 1e-6) { const c = s < sAt(-6.35) || s > SR - 1.35, e = s < ZF - 0.2 - 1e-6 || s > ZR + 0.4 - 1e-6; const t = (s > SF + 0.5 && s < SF + 1.12) || (s > SR - 1.3 && s < SR - 0.5); let n = s + (t ? fine * 0.66 : c ? fine : e ? fine * 2.4 : wide); for (const k of [ZF - 0.2, ZR + 0.4]) if (s < k - 1e-6 && n > k) n = k; if (b - n < fine * 0.6) n = b; o.push(min(n, b)); s = n; } return o; };
const sF = z => sAt(z, 1.5), xs = (x, y) => { let a = SF, b = SF + 1.25; for (let i = 0; i < 26; i++) { const c = (a + b) / 2; if (body(c, y)[0] < x) a = c; else b = c; } return (a + b) / 2; }, xr = (x, y) => { let a = SR - 1.3, b = SR; for (let i = 0; i < 26; i++) { const c = (a + b) / 2; if (body(c, y)[0] > x) a = c; else b = c; } return (a + b) / 2; };
export const place = { sF, xs, xr };
// Lower edge of the skirt over s: low corners, a shallow cut in the middle of the front, open at the back
const cut = table([[0, 0.325], [0.245, 0.325], [0.31, 0.31], [0.5, 0.243], [0.6, 0.236], [0.9, 0.248], [1.3, 0.256]]);
export const edge = s => { const p = body(s, 0.6); return p[2] < -6.2 ? lerp(cut(p[0]), 0.256, smooth((p[2] + 6.6) / 0.3)) : p[2] > 6.5 ? 0.592 : hem(p[2]); };
export const DOOR = { front: DOORS.front.map(z => sAt(z, 1.5)), mid: DOORS.mid };
const spans = side => side > 0 ? [[SF, DOOR.front[0]], [DOOR.front[1], DOOR.mid[0]], [DOOR.mid[1], SR]] : [[SF, SR]];

// Panels from the skirt to the belt
function lower(m, side, q) {
  const rough = q ? 0 : 0.012;
  for (const [a, b] of spans(side)) {
    const C = along(a, b, q), low = C.filter(s => s <= SR - 0.95 || b < SR); m.use(F.tint);
    // extra columns where the skirt curves around the trucks
    const K = [...new Set([...low, ...[-4.8, -4.7, -4.61, -4.54, -4.46, -4.36, -4.25, -2.53, -2.42, -2.31, -2.21, -2.11, -2.0, -1.91, -1.84, -1.77, 2.06, 2.14, 2.2, 2.32, 2.45, 2.54, 2.63, 4.29, 4.46, 4.58, 4.7, 4.85, 5.04, 5.49, 5.73, 5.88, 6.02, 6.15, 6.27, 6.42, 6.55].map(z => sAt(z, 0.5)).filter(s => s > a + 0.02 && s < min(b, SR - 0.95) - 0.02)])].sort((p, r) => p - r);
    sheet(m, body, q ? K.filter((s, i) => !i || i === K.length - 1 || i % 2 === 0 || s < SF + 1.3) : K, q ? [edge, Y.strip0] : [edge, s => lerp(edge(s), Y.strip0, 0.5), Y.strip0]);
    sheet(m, body, C, q ? [Y.strip1, Y.belt0] : [Y.strip1, 0.9, 1.08, 1.26, Y.belt0], { rough });
    sheet(m, body, C, [Y.belt1, Y.belt2]);
    // rolled lower edge, so that the skirt has a thickness
    if (!q) { m.use({ ...F.tint, kind: 'PLAIN', rough: 0.95 }); const E = K.map(s => ({ p: body(s, edge(s)), n: normal(body, s, 0.4), o: [0, -1, 0] })); run(m, E, [[0, 0], [0.005, -0.012]], { loop: false }); }
  }
}
// Ribs that run along the body at one height: section [[outward, up], …] swept over the columns
export function rib(m, S, C, sec, { ends = true, y = null } = {}) {
  const fr = C.map(s => { const h = typeof y === 'function' ? y(s) : y, p = S(s, h), n = normal(S, s, h); return { p, n }; }), rows = [], N = sec.map((p, i) => { const a = sec[max(0, i - 1)], b = sec[min(sec.length - 1, i + 1)], x = b[0] - a[0], v = b[1] - a[1], l = hypot(x, v) || 1; return [v / l, -x / l]; });
  sec.forEach(([a, v], i) => rows.push(fr.map(f => { const up = unit(cross(f.n, unit(cross([0, 1, 0], f.n)))); return m.vert(add(f.p, f.n, a, up, v), add([0, 0, 0], f.n, N[i][0], up, N[i][1])); }))); for (let i = 0; i < rows.length - 1; i++) for (let k = 0; k < C.length - 1; k++) { const a = rows[i][k], b = rows[i][k + 1], c = rows[i + 1][k + 1], d = rows[i + 1][k]; m.face(a, c, b); m.face(a, d, c); }
  if (ends) for (const [k, w] of [[0, 1], [C.length - 1, -1]]) { const f = fr[k], t = unit(cross([0, 1, 0], f.n)), up = unit(cross(f.n, t)), low = min(...sec.map(p => p[0])), nn = t.map(e => e * -w), at = (a, v) => m.vert(add(f.p, f.n, a, up, v), nn), id = sec.map(([a, v]) => [at(low, v), at(a, v)]); for (let i = 0; i < id.length - 1; i++) { const [a, b] = id[i], [d, c] = id[i + 1]; if (w > 0) { m.face(a, b, c); m.face(a, c, d); } else { m.face(a, c, b); m.face(a, d, c); } } } return m;
}
const half = (h, d, n = 3) => Array.from({ length: n + 1 }, (_, i) => { const a = -PI / 2 + PI * i / n; return [cos(a) * d, sin(a) * h / 2]; });
function stripes(m, side, q) {
  for (const [a, b] of spans(side)) {
    const C = along(a, b, q, q ? 1.45 : 1.05), e0 = a === SF ? sF(-6.775) : a, e1 = b === SR ? sAt(6.57, 0.66) : b, D = [e0, ...C.filter(s => s > e0 + 0.03 && s < e1 - 0.03), e1];
    m.use(F.silver); if (q) sheet(m, (s, y) => add(body(s, y), normal(body, s, y), 0.006), D, [Y.strip0, Y.strip1]); else rib(m, body, D, [[0, -0.059], [0.007, -0.0585], [0.007, 0.0585], [0, 0.059]], { y: (Y.strip0 + Y.strip1) / 2 });
    m.use(F.cream); for (const [y0, y1] of [[Y.belt0, Y.belt1], [Y.belt2, Y.belt3]]) if (q) sheet(m, body, C, [y0, y1]); else rib(m, body, C, half(y1 - y0 + 0.008, 0.012, 3), { y: (y0 + y1) / 2 });
  }
}

// A window of the sides: the edge of the sheet turned in, a frame of aluminium, the lower half of which slides up, and the glass
export function sideWindow(m, k, side, q, lift) {
  const [z0, z1] = WIN[k], w = z1 - z0, h = Y.head - Y.sill, R = 0.062, r = 0.012, big = { 0: [R, R, R, R], 1: [r, r, R, R], 7: [R, R, r, r], 8: [r, r, R, R], 10: [R, R, r, r], 11: [r, r, R, R] }[k] ?? [r, r, r, r], c = [(sAt(z0) + sAt(z1)) / 2, (Y.head + Y.sill) / 2], W = sAt(z1) - sAt(z0); void w;
  const L = rounded(W, h, big, q || max(...big) < 0.02 ? 1 : 3, c); return { L, c, W, h, lift, big };
}
function sash(m, S, o, q) {
  const { c, W, h, lift } = o, d = -0.02, G = rounded(W - 0.012, h - 0.012, o.big.map(v => (v < 0.02 ? 0 : v - 0.006)), 2, c);
  m.use(F.gap); run(m, frames(S, o.L), [[-0.009, -0.034], [0, -0.034], [0, -0.004]], {});
  m.use(F.alu); run(m, frames(S, G, { depth: 0.03 }), [[-0.015, 0], [-0.015, 0.012], [0, 0.012]], {}); const bar = (y, t, dep) => { const s0 = c[0] - W / 2 + 0.01, s1 = c[0] + W / 2 - 0.01, a = S(s0, y), b = S(s1, y), n = normal(S, c[0], y), P = [[dep - 0.012, -t / 2], [dep, -t / 2], [dep, t / 2], [dep - 0.012, t / 2]]; for (let i = 0; i < 3; i++) { const p = P[i], r = P[i + 1], nn = i === 1 ? n : [0, i ? 1 : -1, 0]; m.quad(add(b, n, p[0], [0, 1, 0], p[1]), add(a, n, p[0], [0, 1, 0], p[1]), add(a, n, r[0], [0, 1, 0], r[1]), add(b, n, r[0], [0, 1, 0], r[1]), nn); } };
  const mid = c[1] + 0.009, low = c[1] - h / 2; bar(mid + lift * 0.2, 0.024, d + 0.008); if (lift > 0.02) { bar(mid + lift, 0.022, d); bar(low + 0.018 + lift, 0.03, d); } bar(low + 0.018, 0.028, d + 0.012); void q;
  m.use(F.glass); const top = c[1] + h / 2, g = (y0, y1, dep) => { const s0 = c[0] - W / 2 + 0.008, s1 = c[0] + W / 2 - 0.008, n = normal(S, c[0], y0), t = [n[0], n[1] + (y0 * 7 % 1 - 0.5) * 0.02, n[2] + (c[0] * 3.3 % 1 - 0.5) * 0.02]; m.quad(add(S(s1, y0), n, dep), add(S(s0, y0), n, dep), add(S(s0, y1), n, dep), add(S(s1, y1), n, dep), t); };
  g(mid, top - 0.01, d - 0.004); g(low + 0.02 + lift, mid + lift, d - 0.009);
}
// Rubber around a pane that is set into the sheet, and the pane
export function setGlass(m, S, L, { w = 0.024, h = 0.008, q = 0, look = F.glass, inset = 0.006, plain = false } = {}) {
  const f = frames(S, L), o = { crease: 1.2 }; m.use(F.rubber); if (q || plain) run(m, f, [[-w * 0.75, -0.01], [-w * 0.4, h], [w * 0.25, 0.001]], o); else { run(m, f, [[-w * 0.8, -0.012], [-w * 0.72, h * 0.6], [-w * 0.4, h]], o); run(m, f, [[-w * 0.18, h], [w * 0.08, h * 0.8], [w * 0.25, 0]], o); m.use(F.filler); run(m, f, [[-w * 0.4, h * 0.94], [-w * 0.18, h * 0.94]], o); } m.use(look); const n = f.reduce((a, x) => add(a, x.n, 1), [0, 0, 0]); pane(m, f.map(x => add(x.p, x.o, -w * 0.75, x.n, -inset)), unit(n), { bulge: 0.012 });
}

const quarter = L => L.map(([z, y]) => [sAt(z, y), y]), fine = (L, n) => { const c = track(L, { loop: true }); return span(0, 1 - 1 / n, n - 1).map(t => c.at(t)); };
const RECESS = [[5.876, 2.06], [5.89, 2.095], [5.943, 2.118], [6.07, 2.119], [6.196, 2.104], [6.314, 2.048], [6.433, 1.952], [6.518, 1.838], [6.557, 1.733], [6.552, 1.685], [6.52, 1.645], [6.44, 1.613], [6.1, 1.61], [5.9, 1.61], [5.876, 1.63]].reverse(), REAR = [[5.884, 2.04], [5.9, 2.075], [5.943, 2.088], [6.079, 2.088], [6.196, 2.072], [6.314, 1.999], [6.416, 1.895], [6.484, 1.798], [6.514, 1.718], [6.495, 1.668], [6.45, 1.649], [6.2, 1.649], [5.96, 1.649], [5.9, 1.664], [5.884, 1.7]].reverse();
export const REARGLASS = k => quarter(REAR.filter((_, i) => i % k === 0)); // glass of the quarter window as a loop of (s, y)

// Band of the side windows between belt and moulding
function windows(m, side, q, only = null) {
  const y0 = Y.belt3, y1 = 2.16, yT = Y.lip0, W = WIN.map((_, k) => k).filter(k => side < 0 || (k > 0 && (k < 8 || k > 10))), g = k => sideWindow(m, k, side, q, LIFT[side < 0 ? k : k + 16] ?? 0), edgeL = k => side > 0 && k === 1 ? DOOR.front[1] : side > 0 && k === 11 ? DOOR.mid[1] : k ? (sAt(WIN[k - 1][1]) + sAt(WIN[k][0])) / 2 : sAt(-5.8), edgeR = k => side > 0 && k === 7 ? DOOR.mid[0] : k < 15 ? (sAt(WIN[k][1]) + sAt(WIN[k + 1][0])) / 2 : sAt(5.81);
  for (const k of W) { const o = g(k); m.use(F.cream); pierced(m, body, [edgeL(k), edgeR(k)], [y0, y1], o.L); if (!q) sash(m, body, o, q); else { m.use(F.alu); const f = frames(body, rounded(o.W, o.h, o.big.map(v => (v < 0.02 ? 0 : v)), 1, o.c)); run(m, f, [[-0.018, -0.012], [0, -0.012]]); m.use(F.glass); pane(m, f.map(x => add(x.p, x.n, -0.012)), f[0].n); m.use(F.alu); const a = body(o.c[0] - o.W / 2, 1.864), b = body(o.c[0] + o.W / 2, 1.864); m.quad(add(b, [0, 1, 0], -0.012, [1, 0, 0], -0.008), add(a, [0, 1, 0], -0.012, [1, 0, 0], -0.008), add(a, [0, 1, 0], 0.012, [1, 0, 0], -0.008), add(b, [0, 1, 0], 0.012, [1, 0, 0], -0.008), [1, 0, 0]); } }
  // above the windows
  m.use(F.cream); const from = side > 0 ? DOOR.front[1] : sAt(-5.8), to = sAt(5.81); for (const [a, b] of side > 0 ? [[from, DOOR.mid[0]], [DOOR.mid[1], to]] : [[from, to]]) sheet(m, body, along(a, b, q), [y1, yT]);
  // pressed line above the windows, turned down at its ends
  const lines = side > 0 ? [[DOOR.front[1] + 0.02, DOOR.mid[0] - 0.02], [DOOR.mid[1] + 0.02, sAt(6.6, 1.95)]] : [[sAt(-5.857), sAt(6.6, 1.95)]];
  for (const [a, b] of lines) { const C = [...new Set([a, ...along(a, b, q, 1.05), ...(q ? [] : [-5.8, -5.72, -5.63, -5.53, -5.4, 6.0, 6.1, 6.2, 6.28, 6.35, 6.41, 6.46, 6.5, 6.55]).map(z => sAt(z, 2.1)).filter(s => s > a && s < b)])].sort((p, r) => p - r); if (q) continue; const L = s => curl(body(s, 2.1)[2]); rib(m, body, C, [[0, -0.013], [0.007, -0.008], [0.009, 0], [0.006, 0.009], [0, 0.016]], { y: L }); }
  // quarter window at the back, set into a pressed hollow
  const R = quarter(q ? RECESS : fine(RECESS, 34)), G = quarter(q ? REAR : fine(REAR, 26)), S0 = sAt(5.81), S1 = xr(0.83, 1.6); m.use(F.cream); pierced(m, body, [S0, S1], [y0, yT], q ? split(R, 0.6) : R, { rings: q ? 2 : 3 });
  const deep = (s, y) => add(body(s, y), normal(body, s, y), -0.014); ringBetween(m, body, q ? split(R, 0.6) : R, deep, G, q ? { steps: 1 } : { wide: 0.8, steps: 2 }); setGlass(m, deep, q ? split(G, 0.6) : G, { q, w: 0.03 });
  void only;
}
// Pressed hollow between two loops that lie on two skins, matched by the angle around their middle: a small rounded edge, a cove that takes the share `wide` of the way, then flat
export function ringBetween(m, S, A, T, B, { wide = 0.45, steps = 3, edge = 0.004 } = {}) {
  const c = B.reduce((a, p) => [a[0] + p[0] / B.length, a[1] + p[1] / B.length], [0, 0]), cast = rayTo(B, c), fr = frames(S, A), Q = A.map((p, i) => { const g = cast(Math.atan2(p[1] - c[1], p[0] - c[0])), a = S(...p), na = normal(S, ...p), b = T(...g), n = normal(T, ...g), d = sub(b, a), h = dot(d, n), i_ = fr[i].o.map(v => -v), e = clamp(dot(add(d, n, -h), i_) * 0.4, 0, edge); return { a, na, b, n, in: i_, E: add(a, i_, e, n, sign(h) * min(abs(h), edge)) }; });
  const round_ = steps > 1 && edge, R = [Q.map(q => q.a)], fix = { 0: Q.map(q => q.na) }; if (round_) { R.push(Q.map(q => q.E)); fix[1] = Q.map(q => unit(add(q.na, q.in, 0.8))); }
  for (let k = 1; k <= steps; k++) { const w = k / steps * PI / 2; R.push(Q.map(q => { const o = round_ ? q.E : q.a, d = sub(q.b, o), h = dot(d, q.n), l = wide * (1 - cos(w)); return add(o, add(d, q.n, -h), l, q.n, h * sin(w)); })); } fix[R.length] = Q.map(q => q.n); R.push(Q.map(q => q.b)); weave(m, R, { loop: true, out: Q[0].n, fix });
}
export const rayTo = (L, c) => a => { const dx = cos(a), dy = sin(a); let best = null; for (let i = 0; i < L.length; i++) { const p = L[i], q = L[(i + 1) % L.length], ex = q[0] - p[0], ey = q[1] - p[1], det = dx * -ey + dy * ex; if (abs(det) < 1e-12) continue; const px = p[0] - c[0], py = p[1] - c[1], t = (px * -ey + py * ex) / det, u = (dx * py - dy * px) / det; if (t > 0 && u >= -1e-6 && u <= 1 + 1e-6 && (best === null || t > best)) best = t; } return [c[0] + dx * (best ?? 0), c[1] + dy * (best ?? 0)]; };
export const LIFT = { 5: 0.11, 9: 0.13, 15: 0.095, 14: 0.12, 28: 0.1, 31: 0.09, 20: 0.15 }; // how far the lower sash of some windows is pushed up

// Columns shared by the band of the small windows and the roof above it, so that their common edge has no cracks: with places where the paint line bends or passes over a window row
const TOPROW = 2.606, columns = {}; export const COL = q => columns[q] ??= (() => { const c = z => sAt(z, 2.394), X = [-6.8, ...(q ? [-6.566] : [-6.775, -6.747, -6.71, -6.674, -6.62, -6.566, -6.51, -6.45, -6.39, -6.14, -5.87]), 6.55, ...(q ? [6.382] : [5.76, 5.86, 6.06, 6.15, 6.23, 6.31, 6.382, 6.47])].map(c); for (const [a, b] of [[-6.7, -6.1], [6.0, 6.5]]) { let u = a, v = b; const f = z => paintLine(z) - TOPROW, s = f(a) > 0; for (let i = 0; i < 40; i++) { const w = (u + v) / 2; if ((f(w) > 0) === s) u = w; else v = w; } X.push(c((u + v) / 2)); } for (const k of [0, 15]) X.push(c(TOP[k] + (k ? 0.36215 : -0.36215))); const L = [...X, ...along(SF, SR, q, q ? 1.45 : 0.72).filter(s => X.every(x => abs(x - s) > 0.02))].sort((p, r) => p - r); return L; })();
const between = (q, a, b) => COL(q).filter(s => s > a - 1e-6 && s < b + 1e-6);
// Band of the small windows and its paint edge
function upper(m, side, q) {
  const K = TOP.map((_, k) => k).filter(k => side < 0 || (k > 0 && (k < 8 || k > 10))), h = 0.197, w = 0.573, y1 = TOPROW, P = s => max(2.396, paintLine(body(s, 2.394)[2])), c = z => sAt(z, 2.394), R3 = q ? [Y.lip1] : [Y.lip1, 2.45, 2.503, 2.556], under = q ? R3 : R3.map((y, i) => (i ? s => min(P(s), y) : y)), a0 = c(-6.8), a1 = c(6.55), cell = k => [c(TOP[k] - 0.36215), c(TOP[k] + 0.36215)];
  m.use(F.tint); for (const k of K) { const s = c(TOP[k]); pierced(m, band, cell(k), [Y.lip1, y1], stadium(w, h, q ? 2 : 4, [s, 2.501])); setGlass(m, band, stadium(w, h, q ? 2 : 4, [s, 2.501]), { q, plain: true }); m.use(F.tint); }
  if (side > 0) for (const [a, b] of [[cell(1)[0], a0], [cell(7)[1], cell(11)[0]]]) { const lo = min(a, b), hi = max(a, b); sheet(m, band, lo === a0 ? [...between(q, lo, hi - 0.02), hi] : cols(lo, hi, q ? 0.7 : 0.3), lo === a0 ? [...under, s => min(P(s), y1)] : [...R3, y1]); } else sheet(m, band, between(q, a0, cell(0)[0]), [...under, s => min(P(s), y1)]);
  sheet(m, band, between(q, cell(15)[1], a1), [...under, s => min(P(s), y1)]); // rows between, because the panels with windows follow the curve of the sheet at their edges
  // above the small windows up to the roof colour
  const C = between(q, a0, a1).filter(s => P(s) > y1 - 1e-4), L = [y1, ...(q ? [] : [2.655]), null]; sheet(m, band, C, L.map(y => y === null ? P : s => min(y, P(s))));
  if (!q) { m.use(F.tint); rib(m, band, [c(-5.19), c(-5.15), ...cols(c(-5.1), c(5.13), 0.7), c(5.19)], [[0, -0.014], [0.012, -0.012], [0.014, 0], [0.004, 0.014], [0, 0.015]], { y: Y.gutter }); }
}
// Rows of the roof between its edge and the strip to walk on, and that strip. onShell: a point as the finished mesh has it, flat between its rows
const ROWS = [[0, 0.13, 0.3, 0.52, 0.78, 1], [0, 0.35, 0.7, 1]], t1 = 0.60, t2 = 0.80, edgeT = s => { const z = body(s, 2.394)[2]; return z < -6.8 || z > 6.55 ? 0 : tAt(max(2.396, paintLine(z))); };
export const onShell = q => (s, t) => { const a = edgeT(s), R = [...ROWS[q ? 1 : 0].map(v => lerp(a, t1, v)), t2, 1]; let i = 0; while (i < R.length - 2 && t > R[i + 1]) i++; const p = roof(s, R[i]), r = roof(s, R[i + 1]), k = clamp((t - R[i]) / (R[i + 1] - R[i])); return [0, 1, 2].map(j => lerp(p[j], r[j], k)); };
// Roof shell above the paint edge; a matt strip to walk on lies along both sides of the middle
export function shell(m, q, look = F.roof) {
  const T = edgeT, C = COL(q);
  const t0 = T, V = ROWS[q ? 1 : 0]; m.use(look);
  grid(m, C, V.map(v => s => lerp(t0(s), t1, v))); grid(m, C, [t2, 1].map(v => () => v));
  const W = C.filter(s => { const z = body(s, 2.394)[2]; return z > -5.75 && z < 5.75; }); grid(m, C.filter(s => s <= W[0]), [t1, t2].map(v => () => v)); grid(m, C.filter(s => s >= W[W.length - 1]), [t1, t2].map(v => () => v)); m.use(F.walk); grid(m, W, [t1, t2].map(v => () => v));
}
export function grid(m, C, R) { const e = 1.5e-3, id = R.map(r => C.map(s => { const t = r(s), a = roof(s, max(0, t - e)), b = roof(s, min(1, t + e)), c = roof(s - e, t), d = roof(s + e, t), p = roof(s, t); let n = t > 0.995 ? [0, 1, 0] : cross(sub(b, a), sub(d, c)); if (hypot(...n) < 1e-12) n = [0, 1, 0]; return m.vert(p, unit(n)); })); for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < C.length - 1; i++) { const a = id[j][i], b = id[j][i + 1], c = id[j + 1][i + 1], d = id[j + 1][i]; m.face(a, c, b); m.face(a, d, c); } return m; }

export function skin(m, q = 0) {
  m.mirrorX((M, w) => { const side = w; lower(M, side, q); stripes(M, side, q); windows(M, side, q); upper(M, side, q); shell(M, q); });
  return m;
}
void clamp; void floor; void grow; void flatFrames; void rivets; void onSkin; void bend; void mix; void DOORS; void ZR; void lamp;
