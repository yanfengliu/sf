import { frame, urn } from '../../src/world/assets/landmarks/parts.js';
import { STY, plain, win, mould, slope, pierce, head, pane } from '../../src/world/assets/landmarks/kit.js';
import { net, stamp, once, tint, acanthus, squares, rnd } from './kit.js';

// Temple Emanu-El: axes, surfaces, colours and the parts that repeat.
// Drawn at rest: the axis of the dome stands at 0, x runs east along Lake Street, z south towards it, y metres above the sea. Fitted to the laser scan of 2023; fronts read off two photographs whose places were computed from that scan.
export const PLACE = frame(-3527.70, 1568.05, 3.6 * Math.PI / 180), TAU = Math.PI * 2, QUARTER = Math.PI / 2, PITCH = 0.745, RISE = 0.4835; // pitch of the corbels, slope of the big roofs

// ---- surfaces and colours (in even light) ----
plain('tePlaster', 'concrete', { weather: [0.07, 0.09, 0.05, 0] });
plain('teStone', 'stone', { weather: [0.1, 0.16, 0.08, 0] });
plain('tePaving', 'stone', { joint: [0.62, 0.62, 0.012, 0.2], weather: [0.12, 0.1, 0.05, 0] });
win('teGlass', { cell: [0.42, 0.5], open: [0.06, 0.05, 0.94, 0.95], depth: 0.015, glass: '#1c1e20', frame: '#77786f', blinds: 0, lit: 0, tilt: 0.02, rough: 0.55, kind: 'metal', weather: [0.05, 0.05, 0, 0] });
win('teGrille', { cell: [0.3, 0.3], open: [0.16, 0.16, 0.84, 0.84], depth: 0.03, glass: '#120f0c', frame: '#3d3225', blinds: 0, lit: 0, tilt: 0, rough: 0.6, arch: 0.5, kind: 'metal', weather: [0.1, 0.05, 0, 0] });
win('teLattice', { cell: [0.19, 0.19], open: [0.2, 0.2, 0.8, 0.8], depth: 0.05, glass: '#2a1711', frame: '#8f4a35', blinds: 0, lit: 0, tilt: 0, rough: 0.9, arch: 0.4, kind: 'brick', weather: [0.1, 0.1, 0.1, 0] });
win('teScale', { cell: [1.5, 1.15], open: [0.06, 0.03, 0.94, 0.97], depth: 0.1, glass: '#24272a', frame: '#a08f74', blinds: 0, lit: 0, tilt: 0.01, rough: 0.5, arch: 0.45, kind: 'stone', weather: [0.05, 0.05, 0, 0] });
win('teCorbel', { cell: [PITCH, 0.62], open: [0.4, 0, 1, 0.98], depth: 0.2, glass: '#9b8b6f', frame: '#b3a282', blinds: 0, lit: 0, tilt: 0, rough: 0.9, kind: 'stone', weather: [0.1, 0.12, 0.05, 0] });
win('teBillet', { cell: [0.24, 0.13], open: [0.5, 0, 1, 1], depth: 0.05, glass: '#7a6b51', frame: '#b8a786', blinds: 0, lit: 0, tilt: 0, rough: 0.9, kind: 'stone', weather: [0.08, 0.1, 0.05, 0] });
win('teWeave', { cell: [0.33, 0.33], open: [0.24, 0.24, 0.76, 0.76], depth: 0.05, glass: '#2b2827', frame: '#a88d6d', blinds: 0, lit: 0, tilt: 0.02, rough: 0.6, kind: 'stone', weather: [0.06, 0.05, 0, 0] });
export const C = { wall: 0xcebca0, stone: 0xbfab8d, warm: 0xd8b897, lintel: 0x9c8e77, tile: 0x744030, dome: 0x845136, rib: 0x8b5a43, terra: 0x8f4a35, flat: 0x9c937f, floor: 0x968a76, step: 0xaca18d, bronze: 0x38413a, iron: 0x2f2d29, gutter: 0x76806f, deep: 0x4a4133, sail: 0x22558a, black: 0x23211f, pool: 0x2b3a3a };
export const wall = (G, c = C.wall, seed = 1, ex = 0) => G.use(c, { sty: STY.tePlaster, rough: 0.92, seed, ex }), stone = (G, c = C.stone, seed = 2) => G.use(c, { sty: STY.teStone, rough: 0.88, seed }), iron = (G, c = C.iron) => G.use(c, { sty: STY.smooth, rough: 0.55 }), paved = (G, c = C.floor) => G.use(c, { sty: STY.tePaving, rough: 0.93, seed: 6 });
export const glass = (nx, ny, { ex = 18, c = 0x2c2d2d, sty = 'teGlass', seed = 3 } = {}) => pane(STY[sty], c, { nx, ny, rough: 0.7, seed, ex });

// ---- walls with openings: cut in the near version, dark panes on the wall in the far one ----
export function openings(T, x0, x1, y0, top, z, holes, depth = 0.4) {
  const { G, near } = T; wall(G); if (near) { pierce(G, x0, x1, y0, top, z, holes.map(o => ({ point: 0, seg: 8, ...o })), { depth }); return; }
  const f = typeof top === 'function' ? top : () => top; G.quad8(x0, y0, z, x1, y0, z, x1, f(x1), z, x0, f(x0), z, x0, y0, x1, y0, x1, f(x1), x0, f(x0)); for (const o of holes) o.back?.(G, { point: 0, seg: 4, ...o, w: o.w * (o.w < 1.3 ? 0.86 : 1) }, z + 0.04); // seen at an angle a deep opening looks narrower
}
// Buttress on the plane z from x0 to x1, d thick, with a sloping head from y1 at its face to y2 at the wall.
export function buttress(G, x0, x1, y0, y1, y2, z, d) { wall(G); const f = z + d; G.quad(x0, y0, f, x1, y0, f, x1, y1, f, x0, y1, f, x0, y0, x1, y1); G.quad(x0, y1, f, x1, y1, f, x1, y2, z, x0, y2, z, x0, y1, x1, y2); G.quad(x1, y0, f, x1, y0, z, x1, y1, z, x1, y1, f, 0, y0, d, y1); G.tri(x1, y1, f, x1, y1, z, x1, y2, z); G.quad(x0, y0, z, x0, y0, f, x0, y1, f, x0, y1, z, 0, y0, d, y1); G.tri(x0, y1, z, x0, y1, f, x0, y2, z); }

// Inside of a barrel vault along z, round to the eye: radius r about the height cy, from z0 to z1, its side walls down to y0.
export function vault(G, r, cy, z0, z1, y0, seg) { const b = G.n; for (let i = 0; i <= seg; i++) { const a = Math.PI * i / seg, c = Math.cos(a), s = Math.sin(a); for (const z of [z1, z0]) G.v(r * c, cy + r * s, z, -c, -s, 0, r * a, z); if (i) { const o = b + 2 * i - 2; G.t(o + 1, o, o + 2); G.t(o + 1, o + 2, o + 3); } } if (y0 >= cy) return; G.quad(r, y0, z0, r, y0, z1, r, cy, z1, r, cy, z0, z0, y0, z1, cy); G.quad(-r, y0, z1, -r, y0, z0, -r, cy, z0, -r, cy, z1, z1, y0, z0, cy); }

// ---- roofs ----
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
// Tiled slope: corners as seen from outside, the first two along its eave. Close by, rows of half-round tiles lie on it (G.caps, a piece of its own); the pattern of the plain surface runs in the same rows.
export const ROW = 0.42, CAP = [[-1, 0], [-0.72, 0.68], [0, 1], [0.72, 0.68], [1, 0]]; const across = (q, s) => { let a = Infinity, b = -Infinity; for (let i = 0; i < q.length; i++) { const [s0, t0] = q[i], [s1, t1] = q[(i + 1) % q.length]; if ((s0 <= s && s1 >= s) || (s1 <= s && s0 >= s)) { const t = Math.abs(s1 - s0) < 1e-6 ? t0 : t0 + (t1 - t0) * (s - s0) / (s1 - s0); a = Math.min(a, t); b = Math.max(b, t); } } return b > a ? [a, b] : null; };
export function tiles(G, P, c = C.tile, seed = 1) {
  const e = unit(sub(P[1], P[0])), n = unit(cross3(e, sub(P[2], P[0]))), s = cross3(n, e), b = G.n, q = P.map(p => { const o = sub(p, P[0]); return [dot3(o, e), dot3(o, s)]; }), lo = Math.min(...q.map(o => o[0])), hi = Math.max(...q.map(o => o[0])), N = Math.max(1, Math.round((hi - lo) / ROW)), x0 = (lo + hi - N * ROW) / 2, U = x => (x - x0) / ROW * 0.3;
  G.use(c, { sty: STY.tile, rough: 0.9, seed }); if (!G.caps) G.C = tint(G.C, 0.9); P.forEach((p, i) => G.v(p[0], p[1], p[2], n[0], n[1], n[2], U(q[i][0]), q[i][1])); for (let k = 1; k + 1 < P.length; k++) G.t(b, b + k, b + k + 1);
  const R = G.caps; if (!R) return; Object.assign(R, { ox: G.ox, oy: G.oy, oz: G.oz, c: G.c, s: G.s }); const at = (x, t, h) => [0, 1, 2].map(k => P[0][k] + e[k] * x + s[k] * t + n[k] * h);
  for (let i = 0; i < N; i++) { const x = x0 + (i + 0.5) * ROW, mid = across(q, x); if (!mid || mid[1] - mid[0] < 0.25) continue; R.use(c, { sty: STY.tile, rough: 0.9, seed: seed + i }); R.C = tint(R.C, 0.92 + 0.18 * rnd(i, seed, 11)); const o = R.n, eave = mid[0] < 0.02 ? -0.07 : 0; for (const [a, h] of CAP) { const X = x + a * 0.135, r = across(q, X) ?? mid, m = [0, 1, 2].map(k => e[k] * a * 0.8 + n[k] * (0.35 + 0.65 * h)); for (const t of [r[0] + eave, r[1]]) R.v(...at(X, t, 0.012 + h * 0.095), ...m, U(X), t); } for (let k = 0; k < 4; k++) { const v = o + 2 * k; R.t(v, v + 2, v + 3); R.t(v, v + 3, v + 1); }
    if (eave) { R.use(0x3d251b, { sty: STY.tePlaster, rough: 0.95 }); const f = R.n; for (const [a, h] of CAP) R.v(...at(x + a * 0.135, eave + 0.004, 0.012 + h * 0.095), ...s.map(v => -v), 0, 0); for (let k = 1; k < 4; k++) R.t(f, f + k + 1, f + k); } }
}
// Half-round tiles along a ridge, a hip or the edge of a gable.
export function ridge(G, p, q, r = 0.13, c = C.rib) { const d = unit(sub(q, p)), h = unit(cross3(d, [0, 1, 0])), u = cross3(h, d); G.use(c, { sty: STY.tePlaster, rough: 0.9, seed: 4 }); const at = (o, a) => [0, 1, 2].map(k => o[k] + h[k] * r * Math.cos(a) + u[k] * r * Math.sin(a)); for (let i = 0; i < 3; i++) { const a = Math.PI * i / 3, b = Math.PI * (i + 1) / 3; G.quad(...at(p, a), ...at(q, a), ...at(q, b), ...at(p, b)); } }
// What hangs below an eave at the height y along the wall line L (left to right from outside): slab, chequered band, carved corbels with the plain wall between them. k: size of the corbels.
const BAND = 0.26; const billets = (G, a, b, c, d, l) => { G.use(C.stone, { sty: STY.teBillet, rough: 0.9, seed: 2 }); const m = Math.max(1, Math.round(l / 0.24)), h = (p, q) => p.map((v, i) => (v + q[i]) / 2), e = h(a, d), f = h(b, c); G.quad8(...a, ...b, ...f, ...e, 0, 0, m, 0, m, 1, 0, 1); G.quad8(...e, ...f, ...c, ...d, 0.5, 0, m + 0.5, 0, m + 0.5, 1, 0.5, 1); };
export function eaves(T, L, y, { out = 0.3, k = 1, corbels = true, closed = false, gutter = false } = {}) {
  const { G, D, M, P, near } = T, Q = closed ? [...L, L[0]] : L, drop = corbels ? BAND * k + 0.06 : 0.1; stone(G, gutter ? C.gutter : C.stone, 3); mould(G, L, near ? [[0, y - drop], [out - 0.03, y - drop], [out - 0.03, y - 0.06], [out, y - 0.05], [out, y - 0.01]] : [[0, y - drop], [out, y - drop], [out, y - 0.01]], { closed, caps: !closed });
  if (corbels) for (let i = 0; i + 1 < Q.length; i++) { const a = Q[i], b = Q[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [-t[1], t[0]], at = (s, o, h) => [a[0] + t[0] * s + n[0] * o, h, a[1] + t[1] * s + n[1] * o], rot = -Math.atan2(t[1], t[0]);
    const m = Math.max(1, Math.round(l / (PITCH * k))), o = 0.16 * k, h = 0.46 * k, y0 = y - drop; if (near) { const w = out - 0.022; billets(D, at(0, w, y0 + 0.01), at(l, w, y0 + 0.01), at(l, w, y - 0.07), at(0, w, y - 0.07), l); for (let j = 0; j < m; j++) { const [x, , z] = at((j + 0.5) * l / m, 0, 0); stamp(D, P.corbel(), x, y0, z, rot, { k }); } }
    M.use(C.stone, { sty: STY.teCorbel, rough: 0.9, seed: 2 }); M.quad(...at(0, o, y0 - h), ...at(l, o, y0 - h), ...at(l, o, y0), ...at(0, o, y0), 0.3, 0, m + 0.3, 1); }
}
// Gable towards +z: the same along both slopes. w: half width at the eaves, top: height of the ridge, z: wall, out: how far the roof stands out.
export function rakes(T, w, top, z, out = 0.22, k = RISE) {
  const { G, D, M, P, near } = T, y = x => top - Math.abs(x) * k, b = BAND + 0.08; stone(G); const S = near ? [[z, -b], [z + out - 0.03, -b], [z + out - 0.03, -0.06], [z + out, -0.05], [z + out, 0]] : [[z, -b], [z + out, -b], [z + out, 0]]; slope(G, [-w, y(w)], [0, top], S); slope(G, [0, top], [w, y(w)], S);
  const m = Math.round(w / PITCH), h = 0.46, q = z + 0.16; M.use(C.stone, { sty: STY.teCorbel, rough: 0.9, seed: 2 }); for (const [a, c] of [[-w, 0], [0, w]]) M.quad8(a, y(a) - b - h, q, c, y(c) - b - h, q, c, y(c) - b, q, a, y(a) - b, q, 0.3, 0, m + 0.3, 0, m + 0.3, 1, 0.3, 1);
  if (!near) return; const f = z + out - 0.022, l = Math.hypot(w, w * k); for (const [a, c] of [[-w, 0], [0, w]]) billets(D, [a, y(a) - b + 0.01, f], [c, y(c) - b + 0.01, f], [c, y(c) - 0.07, f], [a, y(a) - 0.07, f], l); for (let j = 0; j < m; j++) { const x = (j + 0.5) * w / m; stamp(D, P.down(), x, y(x) - b, z); stamp(D, P.up(), -x, y(x) - b, z); }
  ridge(G, [-w, y(w) + 0.02, z + out - 0.1], [0, top + 0.02, z + out - 0.1], 0.13); ridge(G, [0, top + 0.02, z + out - 0.1], [w, y(w) + 0.02, z + out - 0.1], 0.13);
}

// ---- patterns ----
export function patterns(ctx, near) {
  const make = f => once(() => { const g = ctx.geo(); g.at(0, 0, 0); f(g); return g; });
  const corbel = (shear, col = C.stone) => g => { stone(g, col); const w = 0.16, S = [[0.03, -0.46], [0.13, -0.43], [0.2, -0.35], [0.24, -0.23], [0.2, -0.13]], c = g.C; g.C = tint(c, 0.92); g.box(-w - 0.035, -0.1, 0, w + 0.035, 0, 0.27, 'kt'); net(g, 6, S.length - 1, (i, j) => { const e = Math.sin(Math.PI * i / 6), r = i % 2 && j && j < 4; return [-w + 2 * w * i / 6, S[j][1], S[j][0] + 0.03 * e + (r ? -0.045 : 0)]; }, { tone: (i, j) => (i % 2 ? 0.7 : 1.08) * (j ? 1 : 0.8) });
    g.C = tint(c, 0.8); g.quad(-w, -0.13, 0.2, w, -0.13, 0.2, w, -0.1, 0.2, -w, -0.1, 0.2); for (let i = 0; i + 1 < S.length; i++) { const [z0, y0] = S[i], [z1, y1] = S[i + 1]; g.quad(w, y0, z0, w, y0, 0, w, y1, 0, w, y1, z1); g.quad(-w, y0, 0, -w, y0, z0, -w, y1, z1, -w, y1, 0); } g.C = c; if (shear) for (let i = 0; i < g.n; i++) g.P[i * 3 + 1] += shear * g.P[i * 3]; };
  // column of the arcades with a carved cushion capital: foot at 0, h high with its slab; k: how much of it is capital
  const column = (r, h, { cap = 0.5, seg = 14, leaves = 8, smooth = true, c: body = C.wall, top = C.stone } = {}) => g => { stone(g, body); squares(g, 0, 0, [[r * 1.5, 0], [r * 1.5, r * 0.45]], { top: true }); g.lathe(0, 0, [[r * 1.42, r * 0.45], [r * 1.45, r * 0.7], [r * 1.18, r * 0.86], [r * 1.24, r * 1.1], [r, r * 1.2], [r * 0.9, h - cap - 0.06], [r * 1.05, h - cap - 0.05], [r * 1.05, h - cap]], seg, { smooth }); stone(g, top); const c = g.C; g.C = tint(c, 0.78); g.lathe(0, 0, [[r * 0.92, h - cap], [r * 1.05, h - cap * 0.6], [r * 1.5, h - 0.09]], seg, { smooth: true }); g.C = c; for (let i = 0; i < leaves; i++) { g.at(0, 0, 0, i * TAU / leaves); acanthus(g, r * 0.98, h - cap, cap * 0.84, r * 0.95, r * 0.55, { m: 2, n: 3 }); } g.at(0, 0, 0); squares(g, 0, 0, [[r * 1.42, h - 0.1], [r * 1.62, h - 0.06], [r * 1.62, h]], { top: true, bottom: true }); };
  const plainColumn = (r, h, cap = 0.5) => g => { stone(g, C.wall); g.lathe(0, 0, [[r * 1.3, 0], [r, r], [r * 0.9, h - cap], [r * 1.5, h]], 6, { smooth: true }); };
  if (!near) return { arcade: make(plainColumn(0.24, 3.22)), gate: make(plainColumn(0.33, 5.6, 0.7)) };
  return { far: patterns(ctx, false), corbel: make(corbel(0)), up: make(corbel(RISE)), down: make(corbel(-RISE)), warm: make(corbel(0, 0xc9a988)), warmUp: make(corbel(RISE, 0xc9a988)), warmDown: make(corbel(-RISE, 0xc9a988)),
    arcade: make(column(0.24, 3.22)), gate: make(column(0.33, 5.6, { cap: 0.72, seg: 18 })), portal: make(column(0.4, 3.35, { cap: 0.9, seg: 8, leaves: 12, smooth: false, c: C.warm, top: 0xc9a988 })), small: make(column(0.115, 1.95, { cap: 0.26, seg: 8, leaves: 6, smooth: false, c: C.warm, top: 0xc9a988 })), slim: make(g => { stone(g, C.wall); g.lathe(0, 0, [[0.15, 0], [0.11, 0.12], [0.1, 1.72], [0.17, 1.98]], 8, { smooth: true }); }) };
}
// Fish scales of stone before a big window: columns of half circles, every second one half a step higher. top(x): the arch that ends them.
export function scales(D, x0, n, r, y0, step, top, z) { stone(D, C.warm); for (let c = 0; c < n; c++) for (let j = 0; ; j++) { const x = x0 + (2 * c + 1) * r, y = y0 + (j + (c % 2) / 2) * step; if (y + r > Math.min(top(x - r * 0.7), top(x + r * 0.7))) break; const H = head(x, y, 2 * r - 0.1, r - 0.05, { point: 0, seg: 8 }), I = head(x, y, 2 * r - 0.34, r - 0.17, { point: 0, seg: 8 }); for (let i = 0; i < 8; i++) { const [a, b] = H[i], [d, e] = H[i + 1], [f, g] = I[i + 1], [h, k] = I[i]; D.quad(h, k, z, f, g, z, d, e, z, a, b, z); D.quad(h, k, z - 0.16, f, g, z - 0.16, f, g, z, h, k, z); } for (const s of [-1, 1]) D.box(x + s * (r - 0.1) - 0.05, y - step + r * 0.4, z - 0.16, x + s * (r - 0.1) + 0.05, y, z, 'bkt'); } }
export { STY, stamp, urn };
