// Front and back of the PCC car, doorways, folding doors, bumpers, lamps, mirrors and the small things screwed to the body.
import { body, band, sAt, DOORS, SF, SR, Y } from './pcc.shape.js';
import { abs, min, max, PI, cos, sin, hypot, lerp, add, unit, cross, span, rounded, stadium, grow, split, roundPoly, round3, sheet, pierced, frames, run, pane, rivets, normal, bend, pipe, smooth, weave, atan2, brick, hose } from './shape.js';
import { LOOK as F, IN, lamp } from './look.js';
import { rib, along, ringBetween, setGlass, place, DOOR, edge } from './pcc.body.js';
const { sF, xs, xr } = place;
// s on the front for any x, also left of the middle, on the body or on the band above the moulding
export const xf = (x, y) => (x >= 0 ? xs(x, y) : 2 * SF - xs(-x, y)), xb = (x, y) => (x >= 0 ? xr(x, y) : 2 * SR - xr(-x, y));
const xBand = (x, y) => { let a = SF, b = SF + 1.2; for (let i = 0; i < 26; i++) { const c = (a + b) / 2; if (band(c, y)[0] < abs(x)) a = c; else b = c; } const s = (a + b) / 2; return x >= 0 ? s : 2 * SF - s; };
const on = (S, s, y, o = 0) => { const n = normal(S, s, y); return { p: add(S(s, y), n, o), n }; };

// The two flat panes of the windscreen stand in a pressed hollow under a double brow: they lean back 15° and look out 9° to the sides. Edge of the hollow traced from cars 1053, 1058 and 1062.
export const glassF = (x, y) => -7.022 + 0.165 * x + 0.268 * (y - 1.634), hollowF = (s, y) => { const x = body(s, y)[0]; return [x, y, glassF(abs(x), y)]; };
const RIM = [[0, 1.6], [0.3, 1.599], [0.6, 1.598], [0.75, 1.6], [0.82, 1.604], [0.87, 1.615], [0.9, 1.633], [0.923, 1.664], [0.936, 1.71], [0.942, 1.78], [0.944, 1.87], [0.943, 1.98], [0.94, 2.09], [0.934, 2.17], [0.923, 2.222], [0.907, 2.26], [0.886, 2.288], [0.856, 2.31], [0.815, 2.328], [0.76, 2.34], [0.69, 2.348], [0.6, 2.353], [0.5, 2.355], [0.4, 2.353], [0.3, 2.347], [0.2, 2.335], [0.1, 2.316], [0.05, 2.305], [0, 2.294]];
const browLoop = q => [...(q ? RIM.filter((_, i) => i % 2 === 0) : RIM).map(([x, y]) => [x ? xs(x, y) : SF, y]), ...[2.1, 1.9, 1.75].map(y => [SF, y])];
export const screenF = (k, flat) => { const P = roundPoly([[0.915, 1.638], [0.742, 2.319], [0.038, 2.318], [0.036, 1.64]], [0.085, 0.16, 0.05, 0.055], k); return flat ? P : P.map(([x, y]) => [xs(x, y), y]); }; // flat: in x and y
const flush = (S, T, s0, a, b) => (s, y) => abs(s - s0) < 1e-6 && y < b && y > a ? T(s, y) : S(s, y);

export function front(m, q) {
  m.mirrorX((M, w) => {
    const L = browLoop(q), end = w > 0 ? DOOR.front[0] : sF(-6.8), G = screenF(q ? 3 : 6);
    M.use(F.cream); pierced(M, body, [SF, end], [Y.belt3, Y.lip0], L, { rings: 1 }); ringBetween(M, flush(body, hollowF, SF, 1.605, 2.288), L, hollowF, split(G, 0.3), q ? { steps: 1 } : { wide: 0.62, steps: 4, edge: 0.006 }); setGlass(M, hollowF, split(G, q ? 0.6 : 0.3), { q, w: 0.026, h: 0.01, inset: 0.008 });
    if (w < 0) driverWindow(M, end, sAt(-5.8), q);
  });
  // the sign sits in a housing that stands a little proud of the roof
  const S = stadium(1.335, 0.215, q ? 3 : 6, [0, 2.534]), at = L => frames(band, L.map(([x, y]) => [xBand(x, y), y])), f = at(split(S, 0.3)); m.use(F.roof); if (!q) run(m, at(split(grow(S, 0.018), 0.3)), [[-0.004, 0.009], [0.02, 0.0105], [0.03, 0.008], [0.04, 0.0]], { crease: 1.2 });
  m.use(F.rubber); run(m, f, q ? [[-0.012, 0.012], [0.022, 0.012]] : [[-0.014, 0.003], [-0.011, 0.013], [0.003, 0.019], [0.016, 0.0145], [0.019, 0.006]], { crease: 1.2 });
}
// The roll sign itself, one flat board behind the glass; its text comes from the lettering sheet
export function sign(m, q, decal, on = 6 / 255) {
  const n = q ? 4 : 8, Y3 = [2.424, 2.534, 2.6, 2.644]; m.use({ ...lamp('#0d0d0d', on, 6), rough: 0.12, decal }); const id = span(-0.665, 0.665, n).map((x, i) => Y3.map(y => { const s = xBand(x, y), v = normal(band, s, y); return m.vert(add(band(s, y), v, 0.005), v, 1 - i / n, (y - 2.424) / 0.22); })); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const a = id[i][j], b = id[i + 1][j], c = id[i + 1][j + 1], d = id[i][j + 1]; m.face(a, c, b); m.face(a, d, c); }
}

function driverWindow(m, s0, s1, q) {
  const a = sAt(-6.792, 1.98), b = sAt(-5.898, 1.98), L = rounded(b - a - 0.05, 0.714 - 0.05, 0, 0, [(a + b) / 2, 1.978]); m.use(F.cream); pierced(m, body, [s0, s1], [Y.belt3, Y.lip0], L);
  const f = frames(body, L); m.use(F.silver); run(m, f, q ? [[-0.02, 0.0], [0.028, 0.004]] : [[-0.02, -0.03], [-0.02, 0.005], [0.028, 0.005], [0.028, 0]]); m.use(F.dim); pane(m, f.map(x => add(x.p, x.o, -0.018, x.n, -0.022)), f[0].n); if (q) return;
  m.use(F.steel); const R = []; for (const t of span(0, 1, 7)) for (const y of [1.632, 2.325]) R.push([add(body(lerp(a, b, 0.04 + t * 0.92), y), normal(body, lerp(a, b, t), y), 0.005), normal(body, lerp(a, b, t), y)]); for (const y of span(1.72, 2.24, 4)) for (const s of [a + 0.013, b - 0.013]) R.push([add(body(s, y), normal(body, s, y), 0.005), normal(body, s, y)]); rivets(m, R, 0.005, 0.0025, 4);
  m.use(F.silver); for (const [z, w, d] of [[-6.466, 0.016, -0.004], [-6.338, 0.014, -0.012], [-6.06, 0.02, -0.004], [-5.955, 0.012, -0.012]]) { const s = sAt(z, 2), p = body(s, 1.655), r = body(s, 2.3), n = normal(body, s, 2), t = unit(cross([0, 1, 0], n)); m.quad(add(p, n, d, t, -w / 2), add(p, n, d, t, w / 2), add(r, n, d, t, w / 2), add(r, n, d, t, -w / 2), n); }
  for (const y of [1.662, 2.294]) { const c = [sAt(-6.466, 2), sAt(-6.06, 2)]; m.quad(add(body(c[1], y - 0.011), normal(body, c[1], y), -0.004), add(body(c[0], y - 0.011), normal(body, c[0], y), -0.004), add(body(c[0], y + 0.011), normal(body, c[0], y), -0.004), add(body(c[1], y + 0.011), normal(body, c[1], y), -0.004), normal(body, c[0], y)); }
  m.use(F.black); const s = sAt(-6.452, 1.8), n = normal(body, s, 1.8), p = add(body(s, 1.85), n, 0.004); m.at({ p, r: [0, PI + atan2(n[0], n[2]), 0] }, () => brick(m, 0.028, 0.17, 0.02, { bevel: 0.005 }));
}

export const glassR = (x, y) => 6.765 - 0.155 * (y - 1.633) - 0.1 * x, hollowR = (s, y) => { const x = body(s, y)[0]; return [x, y, glassR(abs(x), y)]; };
export const screenR = (k, flat) => { const P = roundPoly([[0.06, 1.64], [0.066, 2.332], [0.677, 2.327], [0.673, 1.64]], 0.062, k); return flat ? P : P.map(([x, y]) => [xr(x, y), y]); };
export function back(m, q) {
  m.mirrorX(M => {
    const P = [[0.72, 1.612], [0.68, 1.607], [0.5, 1.605], [0.25, 1.605], [0, 1.605], [0, 1.8], [0, 2.0], [0, 2.2], [0, 2.352], [0.25, 2.354], [0.5, 2.354], [0.67, 2.352], [0.715, 2.345], [0.735, 2.32], [0.738, 2.2], [0.738, 2.0], [0.738, 1.8], [0.735, 1.64]], L = P.map(([x, y]) => [x ? xr(x, y) : SR, y]), G = screenR(q ? 2 : 4), S1 = xr(0.83, 1.6);
    M.use(F.cream); pierced(M, body, [S1, SR], [Y.belt3, Y.lip0], L); ringBetween(M, flush(body, hollowR, SR, 1.61, 2.34), L, hollowR, split(G, 0.3), q ? { steps: 1 } : { wide: 0.8, steps: 2, edge: 0 }); setGlass(M, hollowR, split(G, q ? 0.7 : 0.3), { q, w: 0.032, h: 0.011, inset: 0.008 });
    if (!q) { M.use(F.gap); const a = hollowR(SR, 1.62), b = hollowR(SR, 2.33); M.quad(add(a, [0, 0, 1], 0.001), add(a, [0, 0, 1], 0.001, [1, 0, 0], 0.003), add(b, [0, 0, 1], 0.001, [1, 0, 0], 0.003), add(b, [0, 0, 1], 0.001), [0, 0, 1]); }
  });
}
// Moulding between the window band and the band above: small on the sides, a lip that stands out over the back windows, a screwed strip over the brow
export function lip(m, q) {
  m.mirrorX(M => {
    const C = along(SF, SR, q, q ? 1.45 : 1.05), k = s => (s > SR - 1.55 ? lerp(1, 3.1, smooth((s - SR + 1.55) / 0.5)) : 1); M.use(F.cream); const mid = (Y.lip0 + Y.lip1) / 2, sec = [[0, -0.019], [0.01, -0.012], [0.011, 0.006], [0, 0.019]];
    if (q) rib(M, body, C, [[0, -0.018], [0.012, 0], [0, 0.018]], { y: mid }); else { const cut = C.findIndex(s => s > SR - 1.55); rib(M, body, C.slice(0, cut + 1), sec, { y: mid, ends: false }); let prev = null; for (const s of C.slice(cut)) { const p = body(s, mid), n = normal(body, s, 2.2), e = k(s), row = sec.map(([a, v], i) => { const u = sec[max(0, i - 1)], r = sec[min(3, i + 1)], dx = (r[0] - u[0]) * e, dy = r[1] - u[1], l = hypot(dx, dy); return M.vert(add(p, n, a * e, [0, 1, 0], v), add([0, 0, 0], n, dy / l, [0, 1, 0], -dx / l)); }); if (prev) for (let i = 0; i < 3; i++) { M.face(prev[i], row[i + 1], row[i]); M.face(prev[i], prev[i + 1], row[i + 1]); } prev = row; } }
  });
  if (!q) { m.use(F.steel); m.mirrorX(M => { const R = []; for (let i = 0; i < 7; i++) { const s = SF + 0.06 + i * 0.137, n = normal(body, s, 2.3); R.push([add(body(s, 2.381), n, 0.012), n]); } rivets(M, R, 0.0055, 0.003, 5); }); }
}

// Bumpers: a riveted channel with three ribs that follows the corners. In the middle a pocket for the tow bar between two rounded lips, with its pin, chain and cord.
export function bumper(m, end, q) {
  const E = end < 0 ? [SF, sF(-6.785)] : [xr(0.985, 0.66), SR], y0 = 0.505, off = s => { const t = abs(s - (end < 0 ? SF : SR)) / (E[1] - E[0]); return end < 0 ? lerp(0.066, 0.02, smooth(t * 1.05)) : lerp(0.04, 0.022, t); }, S = (s, y) => add(body(s, 0.66), normal(body, s, 0.66).map((v, i) => (i === 1 ? 0 : v)), off(s), [0, 1, 0], y - 0.66), H = 0.278, P = [[-0.05, 0], [0.032, 0], [0.032, 0.017], [0.006, 0.024], [0.006, 0.118], [0.031, 0.127], [0.031, 0.151], [0.006, 0.16], [0.006, 0.254], [0.032, 0.261], [0.032, H], [-0.05, H]], sx = x => (end < 0 ? xf(x, 0.66) : xb(x, 0.66));
  m.mirrorX(M => { const C = span(E[0], E[1], q ? 5 : 12); M.use(F.silver); rib(M, S, C, q ? [[-0.05, 0], [0.024, 0], [0.024, H], [-0.05, H]] : P, { y: y0 }); if (!q) { const R = []; for (let i = 0; i < 7; i++) { const s = lerp(E[0], E[1], end < 0 ? 0.37 + i * 0.1 : 0.03 + i * 0.1), n = normal(body, s, 0.66); for (const y of [0.071, 0.207]) R.push([add(S(s, y0 + y), n, 0.006), n]); } rivets(M, R, 0.0155, 0.009, 6); } });
  if (q) return;
  const T = (x, y) => add(S(sx(x), y0 + 0.139 + y), [0, 0, end], 0.028), L = rounded(0.6, 0.125, 0.032, 3), FR = split(L, 0.12).map(([x, y]) => [x, y * (1 - 0.36 * (abs(x) / 0.3) ** 2.4)]).map(([x, y]) => ({ p: T(x, y), n: [0, 0, end], o: unit([x / 0.3 * (abs(x) > 0.265 ? 1 : 0.02), y / 0.0625 * (abs(y) > 0.03 ? 1 : 0.05), 0]) }));
  m.use(F.silver); run(m, FR, [[-0.019, -0.03], [-0.016, 0.004], [0, 0.012], [0.017, 0.005], [0.024, -0.02]], { crease: 1.2, flip: false }); m.use(F.grime); { const id = [-0.29, 0, 0.29].map(x => [-0.05, 0.05].map(y => add(T(x, y), [0, 0, end], -0.024))); for (let i = 0; i < 2; i++) { const a = id[i], b = id[i + 1]; if (end < 0) m.quad(b[0], a[0], a[1], b[1], [0, 0, end]); else m.quad(a[0], b[0], b[1], a[1], [0, 0, end]); } }
  m.use(F.steel); for (const x of [-0.21, 0.09]) round3(m, add(T(x, 0.012), [0, 0, end], -0.024), [0, 0, end], [[0.016, 0], [0.014, 0.01], [0, 0.012]], 7);
  // chain, pin and cord in yellow
  const at = (x, y, o = 0) => add(T(x * -end, y), [0, 0, end], 0.012 + o); m.use(F.yellow); m.rod(at(0.012, 0.055), at(0.012, -0.175), 0.011, 7); m.at({ p: at(0.012, 0.05) }, () => brick(m, 0.05, 0.022, 0.026, { bevel: 0.006 }));
  hose(m, bend([at(0, 0.052), at(-0.12, 0.058, 0.006), at(-0.25, 0.045, 0.004), at(-0.285, 0.01), at(-0.27, -0.03)], 0.05, 3), 0.0045, 5); for (let i = 0; i < 12; i++) { const t = i / 11, x = lerp(0.2, 0.03, t), y = 0.075 - sin(t * PI) * 0.19; m.at({ p: at(x, y, i % 2 ? 0.004 : 0), r: [0, 0, atan2(cos(t * PI) * -0.6, -0.17 * -end) + PI / 2] }, () => m.box(i % 2 ? 0.007 : 0.021, 0.036, i % 2 ? 0.021 : 0.007)); }
  if (end < 0) { m.use(F.steel); const s = xs(0.138, 0.435), { p, n } = on(body, s, 0.435); round3(m, p, n, [[0.036, 0], [0.034, 0.012], [0.026, 0.014], [0.024, 0.003], [0, 0.002]], 10); m.use(F.gap); for (const x of [-0.24, 0.24]) { const a = on(body, xf(x, 0.35), 0.35, 0.0008), b = on(body, xf(x, 0.5), 0.5, 0.0008); m.quad(add(a.p, [1, 0, 0], 0.002), add(a.p, [1, 0, 0], -0.002), add(b.p, [1, 0, 0], -0.002), add(b.p, [1, 0, 0], 0.002), a.n); } m.use(F.steel); rivets(m, [-0.262, 0.262].flatMap(x => [0.36, 0.41, 0.46].map(y => { const v = on(body, xf(x, y), y); return [v.p, v.n]; })), 0.006, 0.003, 4); }
}

// Doorways: jambs 8.5 cm deep, header, the step edge below the doors
const DEEP = 0.085; export const HEAD = 2.352;
export const doorLine = Object.fromEntries(['front', 'mid'].map(k => { const [s0, s1] = DOOR[k], p = body(s0, 1.2), r = body(s1, 1.2), t = unit([r[0] - p[0], 0, r[2] - p[2]]), n = [t[2], 0, -t[0]], a = add(p, n, -DEEP), b = add(r, n, -DEEP); return [k, { a: [a[0], a[2]], b: [b[0], b[2]] }]; }));
export const DOORH = [0.345, 2.306];
export function doorway(m, q) {
  for (const k of ['front', 'mid']) {
    const { a, b } = doorLine[k], [s0, s1] = DOOR[k], C = k === 'front' ? span(s0, s1, q ? 2 : 6) : span(s0, s1, 1), t = unit([b[0] - a[0], 0, b[1] - a[1]]), n = [t[2], 0, -t[0]], deep = 0.04;
    m.use(F.cream); sheet(m, body, C, [HEAD, Y.lip0]); if (k === 'mid') { m.use(F.tint); } m.use(F.cream);
    const on = (w, y) => add([a[0] + (b[0] - a[0]) * w, y, a[1] + (b[1] - a[1]) * w], n, -deep); // point on the plane behind the doors
    const H = C.map((s, i) => [body(s, HEAD), on(i / (C.length - 1), HEAD)]); for (let i = 0; i < H.length - 1; i++) m.quad(H[i][1], H[i][0], H[i + 1][0], H[i + 1][1], [0, -1, 0]);
    m.use(F.dark); { const at = (w, y) => add(on(w, y), n, deep - 0.004); m.quad(at(1, DOORH[1] + 0.003), at(0, DOORH[1] + 0.003), at(0, HEAD), at(1, HEAD), n); }
    for (const [s, w, d] of [[s0, 0, 1], [s1, 1, -1]]) for (const [y, f] of [[[edge(s), 0.8, Y.belt0], F.tint], [[Y.belt0, 1.9, HEAD], F.cream]]) { m.use(f); for (let i = 0; i < 2; i++) { const p = body(s, y[i]), r = body(s, y[i + 1]), e = on(w, y[i]), g = on(w, y[i + 1]), u = add(e, n, deep), v = add(g, n, deep), N = add([0, 0, 0], t, d); if (d > 0) m.quad(u, p, r, v, N); else m.quad(p, u, v, r, N); if (q) continue; m.use(f === F.tint ? IN.green : IN.cream); if (d > 0) m.quad(e, u, v, g, N); else m.quad(u, e, g, v, N); m.use(F.rubber); const P0 = add(p, t, -d * 0.03, n, -0.01), P1 = add(r, t, -d * 0.03, n, -0.01); /* a flange behind the edge of the shell, so that no light falls through between the two */ if (d > 0) m.quad(p, P0, P1, r, n); else m.quad(P0, p, r, P1, n); m.use(f); } }
    // black rubber between jamb and leaf
    if (!q) { m.use(F.rubber); for (const [p, d] of [[a, 1], [b, -1]]) { const A = add([p[0], DOORH[0], p[1]], t, -d * 0.006), B = add(A, t, d * 0.05), up = [0, DOORH[1] - DOORH[0], 0]; if (d > 0) m.quad(B, A, add(A, up, 1), add(B, up, 1), n); else m.quad(A, B, add(B, up, 1), add(A, up, 1), n); } }
    // step edge: a worn board that stands out under the doors
    const y = 0.33, o = DEEP + 0.045, L = add([a[0], y, a[1]], t, 0.004), R = add([b[0], y, b[1]], t, -0.004), W = [0, 1, 0]; m.use(F.sill); m.quad(add(R, n, o), add(L, n, o), add(L, n, -0.1), add(R, n, -0.1), W); m.use(F.cream); const f = (u0, v0, u1, v1, nn) => m.quad(add(R, n, u0, W, v0), add(L, n, u0, W, v0), add(L, n, u1, W, v1), add(R, n, u1, W, v1), nn); f(o - 0.012, -0.062, o - 0.012, -0.03, n); f(o - 0.012, -0.03, o, -0.03, [0, -1, 0]); f(o, -0.03, o, 0, n); f(o - 0.1, -0.062, o - 0.012, -0.062, [0, -1, 0]); if (!q) for (const [p, d] of [[L, -1], [R, 1]]) m.quad(...(d < 0 ? [add(p, n, DEEP), add(p, n, o), add(p, n, o, W, -0.05), add(p, n, DEEP, W, -0.05)] : [add(p, n, o), add(p, n, DEEP), add(p, n, DEEP, W, -0.05), add(p, n, o, W, -0.05)]), add([0, 0, 0], t, d));
  }
}
// One door leaf: hinge at the origin, running along +z (dir 1) or -z (dir -1), outside towards +x. kind 0 hangs on the jamb, kind 1 carries the rubber edge in the middle of the doorway.
export const LEAFW = 0.372;
export function leaf(dir, kind, q, inside = IN.green, light = IN.cream) {
  return M => {
    const w = LEAFW, h = DOORH[1] - DOORH[0], t = 0.03, z = v => (dir > 0 ? v : -v), g = kind ? [0.045, 0.25] : [0.122, 0.327], holes = [[0.109, 0.43], [0.529, 0.806], [1.28, 1.79]], split_ = Y.belt3 - DOORH[0], W = [0, 1, 0], Q = (x, y0, y1, a, b, s) => { const p = [[x, y0, z(a)], [x, y0, z(b)], [x, y1, z(b)], [x, y1, z(a)]]; M.quad(...((s > 0) === (dir > 0) ? [p[1], p[0], p[3], p[2]] : p), [s, 0, 0]); };
    for (const [x, s, low] of [[t / 2, 1, F.tint], [-t / 2, -1, inside]]) { M.use(low); Q(x, 0, split_, 0, g[0], s); Q(x, 0, split_, g[1], w, s); Q(x, 0, holes[0][0], g[0], g[1], s); Q(x, holes[0][1], holes[1][0], g[0], g[1], s); Q(x, holes[1][1], split_, g[0], g[1], s); M.use(s > 0 ? F.cream : light); Q(x, split_, h, 0, g[0], s); Q(x, split_, h, g[1], w, s); Q(x, split_, holes[2][0], g[0], g[1], s); Q(x, holes[2][1], h, g[0], g[1], s); }
    M.use(F.cream); if (!q) for (const y of [Y.belt0, Y.belt2]) Q(t / 2 + 0.001, y - DOORH[0], y + 0.03 - DOORH[0], kind ? 0.03 : 0, kind ? w : w - 0.03, 1);
    M.use(F.rubber); for (const [a, s] of [[w, 1], [0, -1]]) { const p = [[t / 2, 0, z(a)], [-t / 2, 0, z(a)], [-t / 2, h, z(a)], [t / 2, h, z(a)]]; M.quad(...(s * dir > 0 ? [p[1], p[0], p[3], p[2]] : p), [0, 0, s * dir]); }
    for (const [y0, y1] of holes) { const c = [(g[0] + g[1]) / 2, (y0 + y1) / 2], L = rounded(g[1] - g[0], y1 - y0, 0.022, q ? 0 : 2, c).map(([a, b]) => [0, b, z(a)]), fr = L.map(p => ({ p, n: [1, 0, 0], o: unit([0, abs(p[1] - c[1]) > (y1 - y0) / 2 - 0.021 ? p[1] - c[1] : 0, abs(p[2] - z(c[0])) > (g[1] - g[0]) / 2 - 0.021 ? p[2] - z(c[0]) : 0]) })); M.use(F.rubber); if (!q) { run(M, fr, [[0.006, -0.0165], [-0.007, -0.0175], [-0.007, 0.0175], [0.006, 0.0165]], { flip: false }); } M.use(F.glass); pane(M, fr.map(f => add(f.p, f.o, 0.01)), [1, 0, 0]); }
    if (q) return M;
    // riveted strip over the hinge between the two leaves; towards the middle of the doorway a wide black rubber edge
    const S = kind ? [0, 0.032] : [w - 0.032, w], x = t / 2 + 0.003; M.use(F.strip); Q(x, 0, h, S[0], S[1], 1); M.use(F.rivet); rivets(M, span(0.05, h - 0.05, 13).map(y => [[x, y, z((S[0] + S[1]) / 2)], [1, 0, 0]]), 0.005, 0.003, 4);
    if (kind) { M.use(F.rubber); const P = [[w - 0.052, t / 2 + 0.002], [w - 0.03, t / 2 + 0.006], [w - 0.004, 0.012], [w + 0.006, 0], [w - 0.004, -0.012], [w - 0.04, -t / 2 - 0.004]]; weave(M, P.map(([a, b]) => [[b, 0, z(a)], [b, h, z(a)]]), { out: p => [p[0], 0, p[2] * 0.2] }); M.use(F.dull); rivets(M, span(0.08, h - 0.08, 9).map(y => [[t / 2 + 0.004, y, z(w - 0.044)], [1, 0, 0]]), 0.004, 0.003, 4); }
    else { M.use(IN.steel); pipe(M, [[-t / 2, 1.02, z(w * 0.18)], [-t / 2 - 0.05, 1.0, z(w * 0.18)], [-t / 2 - 0.05, 0.62, z(w * 0.86)], [-t / 2, 0.6, z(w * 0.86)]], 0.011, 6, { bends: 0.03, k: 2 }); }
    void W; return M;
  };
}
export const LEAVES = [[1, 0], [1, 1], [-1, 0], [-1, 1]]; // the four meshes in the order of the facts

// Lamps, bell cover, wings, mirrors and wipers
export function fittings(m, q, D = null) {
  const seg = q ? 10 : 22, flat = n => unit([n[0], n[1] * 0.35, n[2]]);
  { const { p, n } = on(body, SF, 1.071), a = flat(n); m.use(F.chrome); round3(m, p, a, [[0.133, -0.02], [0.134, 0.036], [0.129, 0.05], [0.118, 0.055], [0.113, 0.05]], q ? seg : 28); m.use(D ? { ...F.lens, decal: D.lens } : F.lens); round3(m, p, a, [[0.113, 0.05], [0.08, 0.061], [0, 0.069]], q ? seg : 28);
    if (!q) { m.use(F.tint); const c = p[2]; weave(m, [[0.075, 0.965, 0.036], [0.07, 0.94, 0.034], [0.055, 0.905, 0.025], [0.03, 0.88, 0.012], [0.004, 0.868, 0]].map(([w, y, d]) => span(-1, 1, 6).map(u => [u * w, y + (1 - cos(u * 1.2)) * 0.02, body(SF, y)[2] - d * cos(u * PI / 2)])), { out: [0, -0.3, -1] }); void c; } }
  { const { p, n } = on(body, SF, 1.447), a = flat(n); m.use(F.tint); if (!q) round3(m, p, a, [[0.129, -0.03], [0.129, 0.0], [0.124, 0.004], [0.118, 0.004]], seg); m.use(F.black); round3(m, p, a, [[0.121, -0.02], [0.121, 0.02], [0.112, 0.045], [0.088, 0.085], [0.05, 0.111], [0, 0.12]], seg); }
  if (!q) { m.use(F.chrome); m.mirrorX(M => { for (let i = 0; i < 3; i++) { const y1 = 1.19 - i * 0.063, y0 = y1 - 0.052, xo = 0.35 - i * 0.075, xi = 0.1, xb_ = xo - 0.058, P = (x, y, o) => { const s = xs(x, y); return add(body(s, y), normal(body, s, y), o); }; const A = P(xi, y0, 0.01), B = P(xb_, y0, 0.01), C = P(xo, y1, 0.018), D = P(xi, y1, 0.022); M.use(F.chrome); M.quad(B, A, D, C); M.quad(C, D, P(xi, y1, 0), P(xo, y1, 0), [0, 1, -0.1]); M.quad(B, C, P(xo, y1, 0), P(xb_, y0, 0), [1, -0.6, 0]); if (i < 2) { M.use(F.silver); M.quad(P(xb_ - 0.004, y0 - 0.011, 0.0215), P(xi, y0 - 0.011, 0.0225), P(xi, y0 + 0.002, 0.016), P(xb_ + 0.002, y0 + 0.002, 0.016)); } } }); }
  { // tail lamps, dome and the panel of the back
    m.mirrorX(M => { const s = xr(0.565, 1.316), { p, n } = on(body, s, 1.316); M.use(F.chrome); round3(M, p, n, [[0.104, -0.01], [0.104, 0.03], [0.094, 0.046], [0.079, 0.048]], seg); M.use(lamp('#7e0b0e', 0.16)); round3(M, p, n, [[0.08, 0.044], [0.05, 0.056], [0, 0.061]], seg);
      const u = xr(0.77, 1.9), v = on(band, u, 2.52); M.use(F.chrome); round3(M, v.p, v.n, [[0.052, -0.004], [0.05, 0.008], [0.03, 0.014]], q ? 8 : 14, { squash: 1.15 }); M.use(lamp('#7e0b0e', 0.1)); round3(M, v.p, v.n, [[0.032, 0.01], [0.026, 0.03], [0.012, 0.044], [0, 0.048]], q ? 8 : 12); });
    const { p, n } = on(body, SR, 1.447); m.use(F.tint); if (!q) round3(m, p, n, [[0.124, -0.01], [0.124, 0.035], [0.112, 0.036]], seg); m.use(F.black); round3(m, p, n, [[0.112, 0.03], [0.108, 0.055], [0.085, 0.09], [0.045, 0.114], [0, 0.122]], seg);
    if (!q) { m.use(F.gap); const S = (x, y) => add(body(xb(x, y), y), normal(body, xb(x, y), y), 0.0012), line = (a, b, k, w = 0.0045) => { const P = span(0, 1, k).map(t => S(lerp(a[0], b[0], t), lerp(a[1], b[1], t))), hz = abs(a[1] - b[1]) < 1e-6; for (let i = 0; i < k; i++) { const u = hz ? [0, 1, 0] : [1, 0, 0]; m.quad(add(P[i], u, -w / 2), hz ? add(P[i + 1], u, -w / 2) : add(P[i], u, w / 2), add(P[i + 1], u, w / 2), hz ? add(P[i], u, w / 2) : add(P[i + 1], u, -w / 2), [0, 0, 1]); } }; line([-0.6, 1.215], [0.6, 1.215], 6); line([-0.6, 0.805], [0.6, 0.805], 6); line([-0.6, 0.805], [-0.6, 1.215], 1); line([0.6, 0.805], [0.6, 1.215], 1); line([0, 0.805], [0, 1.215], 1, 0.003); m.use(F.steel); for (const y of [1.175, 0.845]) round3(m, S(0.03, y), [0, 0, 1], [[0.016, 0], [0.013, 0.005], [0, 0.006]], 8); } }
  // turn signals under hoods with a screwed flange
  m.mirrorX(M => { const s = xs(0.68, 1.353), c = body(s, 1.353), n = unit([0.3, 0, -1]); M.at({ p: add(c, n, 0.012), r: [0, atan2(-n[0], -n[2]), 0] }, () => {
    M.use(F.tint); if (q) M.box(0.25, 0.135, 0.14); else { const o = [[-0.125, 0.05], [-0.125, -0.052], [-0.116, -0.066], [-0.1, -0.07], [0.1, -0.07], [0.116, -0.066], [0.125, -0.052], [0.125, 0.05]], row = (y, k, d) => o.map(([x, z]) => [x * k, y, z < 0 ? z + d : z]); weave(M, [row(-0.0675, 1, 0), row(0.052, 1, 0)], { out: p => [p[0], 0, p[2] - 0.03] }); weave(M, [row(0.052, 1, 0), row(0.063, 0.97, 0.005), row(0.067, 0.9, 0.018)], { out: [0, 1, 0] }); M.quad([-0.112, 0.067, -0.05], [-0.112, 0.067, 0.05], [0.112, 0.067, 0.05], [0.112, 0.067, -0.05], [0, 1, 0]); M.use(F.dark); M.quad([0.12, -0.064, 0.05], [-0.12, -0.064, 0.05], [-0.12, -0.064, -0.064], [0.12, -0.064, -0.064], [0, -1, 0]); M.use(F.tint); M.box(0.03, 0.135, 0.006, { at: [-0.139, 0, -0.002] }); M.use(F.steel); rivets(M, [-0.05, 0, 0.05].map(y => [[-0.141, y, -0.005], [0, 0, -1]]), 0.006, 0.003, 4); }
    M.use(lamp('#c4560a', 0.09)); round3(M, [0.012, 0.004, -0.07], [0, 0, -1], [[0.058, 0], [0.056, 0.007], [0.05, 0.009], [0, 0.011]], q ? 8 : 14, { squash: 0.48 }); }); });
  // mirror at the front door, chromed, on a bent tube
  { m.use(F.steel); const a = [0.915, 2.36, -6.835], P = [a, [0.985, 2.415, -6.94], [1.0, 2.405, -7.0], [1.005, 2.19, -7.01]]; m.tube(q ? P : bend(P, 0.045, 3), 0.0125, q ? 4 : 7, { caps: true }); if (!q) { m.use(F.silver); m.at({ p: [0.915, 2.345, -6.83], r: [0, -0.7, 0] }, () => brick(m, 0.05, 0.11, 0.05, { bevel: 0.006 })); }
    m.at({ p: [1.005, 2.085, -7.01], r: [0.06, -0.12, 0] }, () => { const R = (w, h, z, r) => rounded(w, h, r, q ? 1 : 3).map(([x, y]) => [x, y, z]); m.use(F.chrome); weave(m, [R(0.19, 0.2, 0.02, 0.035), R(0.19, 0.2, -0.004, 0.035), R(0.15, 0.158, -0.03, 0.045), R(0.05, 0.05, -0.05, 0.02)], { loop: true, out: p => [p[0], p[1], -0.02] }); pane(m, R(0.05, 0.05, -0.05, 0.02), [0, 0, -1]); m.use(F.rubber); weave(m, [R(0.19, 0.2, 0.02, 0.035), R(0.2, 0.21, 0.024, 0.038), R(0.185, 0.195, 0.032, 0.033)], { loop: true, out: p => [p[0], p[1], 0.05] }); m.use(F.chrome); pane(m, R(0.187, 0.197, 0.03, 0.034), [0, 0, 1], { bulge: 0.12 }); }); }
  if (q) return m;
  // wipers: two arms side by side and the blade against the glass
  for (const [px, tx, ty] of [[0.545, 0.2, 2.03], [-0.42, -0.79, 2.02]]) { const s = xf(px, 1.52), pv = body(s, 1.52), n = unit([normal(body, s, 1.52)[0], 0.25, -1]), g = (x, y, o) => [x, y, glassF(abs(x), y) - o], P = add(pv, n, 0.032), Q = g(tx, ty, 0.045), side = [0.026, 0.012, 0]; m.use(F.black); m.at({ p: add(pv, n, 0.008), r: [0.1, atan2(-n[0], -n[2]), 0] }, () => brick(m, 0.11, 0.022, 0.02, { bevel: 0.006 })); round3(m, add(pv, n, 0.01), n, [[0.02, 0], [0.018, 0.024], [0, 0.03]], 8); m.rod(P, Q, 0.0065, 5, { r2: 0.0045 }); m.rod(add(P, side, 1), add(Q, side, 0.8), 0.0055, 5, { r2: 0.004 }); m.rod(g(tx, ty - 0.2, 0.014), g(tx + 0.012, ty + 0.17, 0.014), 0.007, 4); m.rod(g(tx, ty - 0.11, 0.03), g(tx + 0.008, ty + 0.09, 0.03), 0.005, 4); m.rod(g(tx, ty, 0.014), Q, 0.007, 4); }
  return m;
}
void sheet; void min;
