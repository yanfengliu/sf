// Cab of the LRV4 from outside: sides with their slanted window, domed roof, the red ring, windscreen and sign under one black glass, chin with lamps, bumper with louvres, and the coupler with what stands behind it.
import { K, NOSE, Y, BASE, RING, cab, flank, sOf, winTop, winLow, redLine, base, APRON, outer, inner, ringAt, bow, dome, glass, fascia, halfWidth, crownY } from './lrv.shape.js';
import { table, clamp, lerp, smooth, span, add, sub, unit, cross, abs, min, max, hypot, PI, sin, cos, sheet, surf, weave, pierced, onSkin, normal, frames, run, roundPoly, split, rivets, round3, brick, rounded, bend, hose } from './shape.js';
import { F, lamp } from './lrv.look.js';

const mir = a => [...a.map(v => -v).reverse(), ...a.filter(v => v !== 0)], neg = L => L.map(([x, y]) => [-x, y]).reverse();
// Fills a loop on a skin with a fan whose normals come from the skin
export function fill(m, S, L, { lift = 0, flip = 1, at = null } = {}) { const n = L.length, c = at ?? [L.reduce((a, p) => a + p[0], 0) / n, L.reduce((a, p) => a + p[1], 0) / n], o = onSkin(m, S, ...c, { lift, flip }), id = L.map(p => onSkin(m, S, ...p, { lift, flip })); for (let i = 0; i < n; i++) { const a = id[i], b = id[(i + 1) % n]; if (flip > 0) m.face(o, b, a); else m.face(o, a, b); } return m; }
// A flat strip that lies on a skin along a polyline: seams, gaps, edges
export function seam(m, S, P, w, { lift = 0.0012, loop = false } = {}) {
  const n = P.length, id = P.map((p, i) => { const a = P[loop ? (i + n - 1) % n : max(0, i - 1)], b = P[loop ? (i + 1) % n : min(n - 1, i + 1)], A = S(...a), B = S(...b), N = normal(S, ...p), t = unit(sub(B, A)), o = unit(cross(N, t)), q = add(S(...p), N, lift); return [m.vert(add(q, o, -w / 2), N, i / (n - 1), 0), m.vert(add(q, o, w / 2), N, i / (n - 1), 1)]; });
  for (let i = 0; i < (loop ? n : n - 1); i++) { const [a, b] = id[i], [d, c] = id[(i + 1) % n]; m.face(a, d, c); m.face(a, c, b); } return m;
}
const COL = [0, 0.05, 0.15, 0.28, 0.42, 0.56, 0.7, 0.85, 1], COLQ = [0, 0.3, 0.62, 1];
// The window as a unit square: s from the ring to K, v from its lower to its upper edge
const win = (s, v) => flank(s, lerp(winLow(s), winTop(s), v));
export const CLEAR = [[0.803, 0.24], [0.762, 0.948], [0.1, 0.95], [0.074, 0.72], [0.068, 0.06], [0.1, 0.04], [0.63, 0.046], [0.7, 0.08]];

export function flanks(m, q) {
  const C = q ? COLQ : COL, dent = { rough: q ? 0 : 0.012 };
  m.mirrorX((m, sd) => {
    m.use(F.white); surf(m, (s, v) => { const y = lerp(winTop(s) + 0.012, base(s), v), z = lerp(outerZ(lerp(y, 2.76, v)), NOSE, s); return cab(z, y); }, C, [0, 1], { flip: true });
    const low = s => max(redLine(s), winLow(s) - 0.012); sheet(m, flank, q ? [0, 0.42, 0.56, 1] : [0, 0.03, 0.12, 0.24, 0.34, 0.42, 0.48, 0.56, 0.7, 0.85, 1], [redLine, s => lerp(redLine(s), low(s), 0.5), low].filter((_, i) => !q || i !== 1), dent);
    m.use(F.red); sheet(m, flank, q ? [0, 0.42, 0.56, 1] : [0, 0.03, 0.12, 0.24, 0.34, 0.42, 0.48, 0.56, 0.7, 0.85, 1], q ? [() => 0.858, redLine] : [() => 0.858, s => lerp(0.858, redLine(s), 0.2527), s => lerp(0.858, redLine(s), 0.6085), redLine], dent);
    // the apron below the seam: a red strip, then slate down to its lower edge
    const O = (q ? APRON.filter((_, i) => i !== 1 && i !== 3 && i !== 8) : bend(APRON.map(p => [...p, 0]), [0, 0.02, 0, 0.04, 0.035, 0.022, 0, 0, 0], 2)).map(p => [p[0], p[1]]), front = y => lerp(-3.466, -3.552, clamp((y - 0.68) / 0.17)), skin = (t, y) => cab(lerp(front(y), NOSE, t), y), T = q ? [0, 0.5, 1] : [0, 0.12, 0.3, 0.52, 0.76, 1]; // t runs along the upper part, whose front end is slanted
    sheet(m, skin, T, [() => 0.806, () => 0.85]); m.use(F.skirt); sheet(m, skin, T, [t => lerp(0.69, 0.68, min(1, t * 2)), () => 0.806]);
    const N0 = O.filter(p => p[1] < 0.6795 && p[0] > -3.2), rows = [[N0[0][0] - 0.001, 0.68], ...N0.slice(0, -1)], id = rows.map(([z, y]) => { const r = y < 0.3 ? lerp(0.21, 0.3, (y - 0.219) / 0.081) : y; return (q ? [0, 1] : [0, 0.3, 0.65, 1]).map(t => onSkin(m, cab, lerp(z, NOSE, t), lerp(y, r, t))); }); for (let j = 0; j < id.length - 1; j++) for (let i = 0; i < id[0].length - 1; i++) { const a = id[j][i], b = id[j][i + 1], c = id[j + 1][i + 1], d = id[j + 1][i]; m.face(a, c, d); m.face(a, b, c); }
    // its edge is folded inwards all round, a hand wide, with a soft bend
    const flange = O => { const E = O.map(([z, y], i) => { const a = O[max(0, i - 1)], b = O[min(O.length - 1, i + 1)], p = cab(z, y), n = normal(cab, z, y), o = unit(cross(n, sub(cab(...b), cab(...a)))); return { p, o, w: lerp(0.095, 0.11, smooth((z + 3.4) / 0.3)) }; }), fold = (d, h) => E.map(({ p, o, w }) => Object.assign(add(p, o, d, [-1, 0, 0], h ?? w), { o })); weave(m, q ? [fold(0, 0), fold(0)] : [fold(0, 0), fold(0.004, 0.003), fold(0.006, 0.012), fold(0.006)], { out: p => p.o }); }; flange(O); m.use(F.red); flange([[front(0.85), 0.85], [front(0.806), 0.806]]);
    m.use(F.line); seam(m, flank, C.map(s => [s, 0.854]), 0.011, { lift: -0.0005 });
    // window: black border, clear part, rubber around it, rounded corners in front
    const L = roundPoly(CLEAR, [0.05, 0.05, 0.06, 0.1, 0.06, 0.1, 0.1, 0.1], q ? 1 : 3), S0 = [0, 0.994], turn = (v, e) => span(0, 1, q ? 1 : 4).map(t => { const a = t * PI / 2; return [0.013 + (0.05 / 0.93) * (1 - sin(a)), v + e * (0.05 / 1.24) * (1 - cos(a))]; }); m.use(F.band); pierced(m, win, S0, [0, 1], split(L, q ? 1 : 0.34), { rings: 1 });
    m.use(F.glass); fill(m, win, L, { at: [0.42, 0.5] });
    m.use(F.seal); const edge = [...turn(0, 1).reverse(), ...(q ? [] : [[0.25, 0], [0.5, 0], [0.75, 0]]), [0.994, 0], [0.994, 1], ...(q ? [] : [[0.75, 1], [0.5, 1], [0.25, 1]]), ...turn(1, -1), ...(q ? [] : [[0.013, 0.75], [0.013, 0.5], [0.013, 0.25]])]; seam(m, win, edge, 0.024, { loop: true, lift: 0.0036 });
    if (q) return;
    // the operator's side has a small window that opens: a black joint with round corners in the dark glass, light catches its rear and lower edge
    if (sd < 0) { const P = roundPoly([[-3.03, 1.822], [-2.812, 1.822], [-2.812, 2.405], [-3.03, 2.405]], 0.03, 2); m.use(F.black); seam(m, cab, P, 0.011, { loop: true, lift: 0.0016 }); m.use(F.clip2); seam(m, cab, [[-3.0, 1.815], [-2.825, 1.815]], 0.0035, { lift: 0.0024 }); seam(m, cab, [[-2.8045, 1.84], [-2.8045, 2.39]], 0.0035, { lift: 0.0024 }); }
    for (const [v, e] of [[0, 1], [1, -1]]) { m.use(v ? F.white : F.red); const o = onSkin(m, win, 0, v - e * 0.004, { lift: 0.003 }), id = turn(v, e).map(p => onSkin(m, win, ...p, { lift: 0.003 })); for (let i = 0; i < 4; i++) if (e < 0) m.face(o, id[i], id[i + 1]); else m.face(o, id[i + 1], id[i]); }
    fittings(m, sd);
  });
  // rubber between cab and body, all round, and the wall that closes the dome behind
  const sec = [[1.325, 0.207], [1.325, 0.86], [1.325, 1.55], [1.325, 2.3], [1.325, 2.8], [1.3135, 2.93], [1.286, 3.155], ...span(BASE + 3, RING, q ? 4 : 11).map(i => dome(0, i).slice(0, 2))], full = [...sec, ...neg(sec).slice(1).map(p => p)], c = (z, d) => full.map(([x, y]) => { const s = Math.sign(x) || 1, u = abs(x) > 1.27 && y < 3.16 ? cab(z, y)[0] : abs(x); return [s * (u - (y < 3.1 ? d : d * 0.4)), y - (y > 3.3 ? d : 0), z]; });
  m.use(F.seal); weave(m, [c(NOSE, 0.003), c(K, 0.003)], { out: p => [p[0], p[1] > 3.3 ? 2 : 0, 0] });
  if (!q) return; m.use(F.dull); const top = full.filter(p => p[1] > 3.15), w = top.map(([x, y]) => m.vert([x, y, K + 0.001], [0, 0, 1])), o = m.vert([0, 3.16, K + 0.001], [0, 0, 1]); for (let i = 0; i < w.length - 1; i++) m.face(o, w[i], w[i + 1]);
}
const outerZ = y => { let a = 0, b = BASE + 1; for (let k = 0; k < 24; k++) { const c = (a + b) / 2; if (outer(c)[1] < y) a = c; else b = c; } return outer((a + b) / 2)[2]; };

// Small things on the sides of the cab: a rain bar over the window; on the right three catches, on the left the boxes of the belts that are drawn to the next car, and a hatch
function fittings(m, sd) {
  const at = (z, y, f) => { const p = cab(z, y), n = normal(cab, z, y); m.at({ p, r: [0, Math.atan2(n[0], n[2]) - PI / 2, 0] }, () => f(m)); }; // there +x points outwards and +z to the rear
  m.use(F.seal); const a = cab(-2.713, 2.716), b = cab(-3.25, 2.601), n = normal(cab, -2.98, 2.65); weave(m, [[0, -0.014], [0.018, -0.014], [0.018, 0.014], [0, 0.014]].map(([o, h]) => span(0, 1, 3).map(t => { const z = lerp(-2.713, -3.25, t), y = lerp(2.716, 2.601, t); return add(cab(z, y), n, o, [0, 1, 0], h); })), { out: n }); m.use(F.line); for (const p of [a, b]) m.at({ p: add(p, n, 0.009) }, () => m.box(0.02, 0.028, 0.006));
  if (sd > 0) { for (const y of [1.417, 1.187, 0.956]) at(-2.854, y, m => { m.use(F.black); brick(m, 0.014, 0.1, 0.017, { at: [0.006, 0, 0], bevel: 0.003 }); m.use(F.line); m.box(0.006, 0.06, 0.008, { at: [0.013, 0, 0] }); }); at(-3.021, 1.17, m => { m.use(F.line); for (const [y, z, h, w] of [[0.074, 0, 0.004, 0.152], [-0.074, 0, 0.004, 0.152], [0, 0.075, 0.148, 0.004], [0, -0.075, 0.148, 0.004]]) m.quad([0.0015, y - h / 2, z + w / 2], [0.0015, y - h / 2, z - w / 2], [0.0015, y + h / 2, z - w / 2], [0.0015, y + h / 2, z + w / 2], [1, 0, 0]); round3(m, [0.0015, 0.012, -0.072], [1, 0, 0], [[0.019, 0.0005], [0, 0.0005]], 10); m.use(F.steel); round3(m, [0, -0.058, -0.018], [1, 0, 0], [[0.013, 0], [0.012, 0.004], [0, 0.005]], 10); }); }
  else for (const y of [1.417, 1.187, 0.958]) at(-2.87, y, m => { m.use(F.black); brick(m, 0.085, 0.098, 0.128, { at: [0.036, 0, 0], bevel: 0.012 }); m.use(F.line); m.quad([0.0795, -0.03, 0.02], [0.0795, -0.03, -0.045], [0.0795, 0.03, -0.045], [0.0795, 0.03, 0.02], [1, 0, 0]); });
}

export function ring(m, q) {
  const I = q ? [0, 3, 7, 11, 14, 16, 18, 21] : [0, 1, 2, 3, 4, 6, 8, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 22, 24], V = [...I, RING, ...I.map(i => 2 * RING - i).reverse()], U = q ? [0, 0.36, 0.66, 1] : [0, 0.2, 0.36, 0.5, 0.64, 0.8, 1];
  m.use(F.red); surf(m, (u, i) => ringAt(i, u), U, V, { ev: 0.02, dent: q ? 0 : 0.008 });
  // roof of the cab
  m.use(F.white); surf(m, dome, q ? [0, 0.3, 0.65, 1] : [0, 0.1, 0.2, 0.27, 0.34, 0.42, 0.55, 0.75, 1], V.filter(i => i >= BASE && i <= 2 * RING - BASE), { ev: 0.02, dent: q ? 0 : 0.01 });
  // edge of the ring down to the glass, then a line of rubber
  const S = (x, y) => (y < 1.4 ? fascia(x, y) : glass(x, y)), foot = (i, w) => { const p = inner(i), [, , , , t] = bow(i), l = hypot(t[0], t[1]); return S(p[0] + t[0] / l * w, p[1] + t[1] / l * w); };
  m.use(F.red); surf(m, (w, i) => { const p = inner(i); return [p[0], p[1], lerp(p[2], S(p[0], p[1])[2] + 0.004, w)]; }, [0, 1], V, { ev: 0.02 });
  m.use(F.seal); surf(m, (w, i) => foot(i, w * 0.015), [0, 1], V, { ev: 0.02, lift: 0.003 });
}

// Windscreen: u from −1 to 1 across the glass between the legs of the ring
const hw = y => halfWidth(y) + 0.012, scr = (u, y) => glass(u * hw(y), y), clearU = y => (halfWidth(y) - lerp(0.016, 0.03, clamp((y - 1.5) / 0.8))) / hw(y);
export function screen(m, q, D, B) {
  const XS = q ? [-0.87, -0.545, -0.27, 0.005, 0.28, 0.555, 0.87] : mir([0, 0.2, 0.4, 0.58, 0.72, 0.8, 0.87]), top = x => crownY(x) + 0.015; m.use(F.band); sheet(m, glass, XS, q ? [2.662, 2.94, top] : [2.662, 2.8, 2.94, top]);
  const y0 = 1.475, y1 = 2.612, L = roundPoly([[clearU(y0), y0], [clearU(1.95), 1.95], [clearU(y1), y1], [-clearU(y1), y1], [-clearU(1.95), 1.95], [-clearU(y0), y0]], [0.055, 0, 0.055, 0.055, 0, 0.055], q ? 1 : 3); m.use(F.band); pierced(m, scr, [-1, 1], [1.4, 2.648], split(L, q ? 0.5 : 0.24), { rings: 1 });
  m.use(F.glass); const R = q ? [y0, 1.95, y1] : [y0, y0 + 0.016, y0 + 0.055, 1.75, 2.05, 2.32, y1 - 0.055, y1 - 0.016, y1], w = y => { const d = max(0, 0.055 - min(y - y0, y1 - y)), r = 0.055; return clearU(y) - (q ? 0 : (r - Math.sqrt(max(0, r * r - d * d))) / hw(y)); }; surf(m, (t, y) => scr(t * w(clamp(y, y0, y1)), y), q ? [1, 0, -1] : span(1, -1, 8), R, { flip: false });
  m.use({ color: '#4d4a46', kind: 'PLAIN', rough: 0.7 }); sheet(m, (x, y) => add(glass(x, y), [0, 0, -1], 0.002), q ? mir([0, 0.45, 0.835]) : mir([0, 0.2, 0.4, 0.6, 0.835]), [2.648, 2.664]);
  // the sign: a slightly lighter field, lamps for symbol and destination, a block at each end that is amber in front and red behind
  const pane = (x, y) => add(glass(x, y), [0, 0, -1], q ? 0.004 : 0.0015); m.use({ color: '#1b2027', kind: 'PLAIN', rough: 0.09 }); sheet(m, pane, q ? [-0.762, -0.545, -0.27, 0.005, 0.28, 0.555, 0.762] : span(-0.762, 0.762, 8), [2.752, 2.935]);
  const lit = (x, y) => add(glass(x, y), [0, 0, -1], q ? 0.008 : 0.003); m.use({ color: '#ffac33', rough: 0.35, kind: 'SCREEN' }); surf(m, lit, span(0.555, -0.545, q ? 4 : 6), [2.79, 2.926]);
  m.use(B); for (const s of [-1, 1]) sheet(m, lit, s > 0 ? [0.638, 0.694] : [-0.688, -0.63], [2.797, 2.93]);
  for (const c of D.lrvno ?? []) { m.use({ ...F.band, decal: c.decal }); surf(m, lit, [0.222 - 0.444 * c.a, 0.222 - 0.444 * c.b], [2.984, 3.1]); }
  if (q) return;
  // wipers: two rods from the middle of the lower edge to a blade that stands upright on the left of the car
  const on = (x, y, d) => add(glass(x, y), [0, 0, -1], d); m.use(F.black); hose(m, [on(-0.175, 1.41, 0.02), on(-0.18, 1.44, 0.045), on(-0.6, 1.885, 0.05)], 0.0075, 6); hose(m, [on(-0.225, 1.4, 0.02), on(-0.23, 1.43, 0.04), on(-0.655, 1.87, 0.05)], 0.0065, 6); m.rod(on(-0.56, 1.9, 0.052), on(-0.69, 1.86, 0.052), 0.011, 6); m.rod(on(-0.612, 1.45, 0.014), on(-0.575, 2.47, 0.014), 0.0065, 5); m.rod(on(-0.612, 1.62, 0.03), on(-0.585, 2.2, 0.03), 0.009, 5); m.box(0.02, 0.05, 0.04, { at: on(-0.6, 1.9, 0.035) });
}

// Everything below the windscreen: black chin with a plate, four rows of lamps on either side, louvred bumper
const rim2 = table([[0, 1.396], [0.3, 1.39], [0.42, 1.384], [0.6, 1.395], [0.74, 1.424]]), chinTop = x => rim2(abs(x)) - 0.004;
export const LAMPS = { x: [0.609, 0.558, 0.508, 0.459, 0.41, 0.36], top: 1.1485, low: 1.044, mid: [1.1095, 1.0905] };
export function chin(m, q, D, lead) {
  const XS = q ? mir([0, 0.35, 0.688, 0.72]) : mir([0, 0.2, 0.4, 0.55, 0.688, 0.703, 0.72]); m.use(F.chin); sheet(m, fascia, XS, q ? [0.862, 1.0, 1.25, chinTop] : [0.862, 0.9, 1.0, 1.25, 1.33, chinTop], { rough: q ? 0 : 0.006 }); m.use(F.seal); sheet(m, (x, y) => add(fascia(x, y), [0, 0, -1], 0.001), XS, [x => chinTop(x) - 0.004, x => chinTop(x) + 0.012]); 
  // plate in the middle with a groove round it and four screws
  const P = roundPoly([[0.281, 1.316], [0.15, 1.432], [-0.15, 1.432], [-0.281, 1.316], [-0.268, 1.182], [-0.214, 1.137], [0.214, 1.137], [0.268, 1.182]], 0.03, q ? 1 : 3), up = d => (x, y) => add(fascia(x, min(y, 1.42)), [0, 0, -1], d); m.use(F.chin); fill(m, (x, y) => { const p = up(0.012)(x, y); return [p[0], y, p[2]]; }, split(P, 0.16));
  if (q) { m.use(F.line); } else { const E = (d, g) => P.map(([x, y]) => { const p = up(d)(x * g, 1.28 + (y - 1.28) * g); return [p[0], 1.28 + (y - 1.28) * g, p[2]]; }); m.use(F.chin); weave(m, [E(0.012, 1), E(0.006, 1.015), E(-0.002, 1.02)], { loop: true, out: p => [p[0], p[1] - 1.28, -0.02] }); m.use({ color: '#5d5e60', kind: 'PLAIN', rough: 0.3, metal: 0.6 }); for (const [x, y] of [[0.231, 1.318], [-0.231, 1.318], [0.187, 1.203], [-0.187, 1.203]]) round3(m, up(0.012)(x, y), [0, 0, -1], [[0.011, 0], [0.01, 0.004], [0, 0.005]], 8); }
  if (D.muni) { m.use({ ...F.chin, decal: D.muni }); surf(m, up(q ? 0.022 : 0.0185), [0.105, 0, -0.105], [1.205, 1.315]); }
  const L = up(q ? 0.006 : 0.0025); if (D.stop) { m.use({ ...F.chin, decal: D.stop }); surf(m, L, [0.133, 0, -0.185], q ? [0.916, 1.092] : [0.916, 1.0, 1.092]); } if (D.pass) { m.use({ ...F.chin, decal: D.pass }); surf(m, L, q ? [-0.186, -0.4, -0.686] : [-0.186, -0.4, -0.55, -0.686], q ? [0.8985, 1.004] : [0.8985, 0.95, 1.004]); }
  // lamps
  const W = lead ? lamp('#e8eef7', 0.34) : { color: '#3a3f44', kind: 'PLAIN', rough: 0.12 }, G = { color: '#42474d', kind: 'PLAIN', rough: 0.1 }, T = lead ? lamp('#e8eef7', 0.2) : lamp('#ff1408', 0.11), C = lead ? T : G;
  m.mirrorX((m, sd) => {
    const out = [[0.657, 1.181], [0.338, 1.162], [0.303, 1.0085], [0.658, 1.012]], O = q ? out : roundPoly(out, 0.016, 2), n = unit([0.155, 0, -1]); m.use({ color: '#15171a', kind: 'PLAIN', rough: 0.1 }); fill(m, fascia, split(O, 0.14), { lift: q ? 0.004 : 0.002 });
    if (q) { m.use(C); surf(m, (x, y) => add(fascia(x, y), n, 0.008), [0.625, 0.34], [1.078, 1.112]); m.use(lead ? W : G); surf(m, (x, y) => add(fascia(x, y), n, 0.008), [0.625, 0.335], [1.024, 1.06]); return; }
    m.use({ color: '#4a4c4f', kind: 'PLAIN', rough: 0.4 }); seam(m, fascia, O, 0.006, { loop: true, lift: 0.0035 });
    for (const [y, u, low] of [[LAMPS.top, 0, 0], [LAMPS.low, 0, 1]]) for (const x of LAMPS.x) { const p = add(fascia(x, y - (0.607 - x) * (low ? 0.024 : 0.075)), n, 0.002); m.use({ color: low ? '#7f8388' : '#5c5f63', kind: 'PLAIN', rough: 0.22, metal: 0.7 }); round3(m, p, n, low ? [[0.0215, 0.004], [0.0138, 0.001]] : [[0.021, 0.001], [0.0175, 0.004]], low ? 9 : 8); m.use(low ? W : G); round3(m, p, n, low ? [[0.0142, 0.001], [0, 0.006]] : [[0.0178, 0.004], [0, 0.009]], low ? 9 : 8); void u; }
    for (const [j, y] of LAMPS.mid.entries()) for (let i = 0; i < 12; i++) { const x = 0.618 - i * 0.0252 + j * 0.0145, p = add(fascia(x, y - (0.62 - x) * 0.076), n, 0.003); m.use(sd && (lead || i > 4) ? T : G); round3(m, p, n, [[0.0092, 0], [0, 0.003]], 5); }
  });
  bumper(m, q);
}
export function bumper(m, q) {
  // a flat face with crisp edges above and below, folded back at both ends; worn along the edges
  const z0 = table([[0.688, -3.77], [0.696, -3.801], [0.704, -3.806], [0.854, -3.806], [0.861, -3.802], [0.867, -3.79]]), S = (x, y) => [x, y, z0(y) + 0.28 * x * x + 0.022 * max(0, (abs(x) - 0.5) / 0.2) ** 2], XS = q ? mir([0, 0.4, 0.686]) : mir([0, 0.2, 0.4, 0.55, 0.686]);
  m.use(F.bumper); sheet(m, S, XS, q ? [0.696, 0.861] : [0.688, 0.696, 0.704, 0.854, 0.861]); m.use(F.ledge); sheet(m, S, XS, [0.861, 0.867]); weave(m, [XS.map(x => S(x, 0.867)), XS.map(x => [x, 0.871, -3.7 + 0.2 * x * x])], { out: [0, 1, 0] }); if (!q) sheet(m, (x, y) => add(S(x, y), [0, 0, -1], 0.0008), XS, [0.697, 0.7]);
  m.use(F.bumper); m.mirrorX(m => weave(m, [[0.867, 0.71, -3.598], [0.78, 0.722, -3.586], [0.696, 0.737, -3.57]].map(([y, x, z]) => [S(0.686, y), [x, y, z]]), { out: [0.75, 0, -0.6] })); if (q) { m.use(F.line); for (const [y, a, b] of [[0.824, 0.53, 0.005], [0.772, 0.53, 0.005], [0.725, 0.53, 0.005], [0.799, -0.003, -0.535], [0.75, -0.003, -0.535]]) sheet(m, (x, v) => add(S(x, v), [0, 0, -1], 0.004), [b, (a + b) / 2, a], [y - 0.009, y + 0.009]); return; }
  for (const [y, a, b, n] of [[0.824, 0.532, 0.005, 0], [0.772, 0.532, 0.005, 1], [0.725, 0.532, 0.005, 0], [0.799, -0.003, -0.536, 1], [0.75, -0.003, -0.536, 0]]) { const cuts = n ? [0, 0.27, 0.6, 0.86, 1] : [0, 0.33, 0.68, 1]; for (let i = 0; i < cuts.length - 1; i++) { const x0 = lerp(a, b, cuts[i]) - 0.006, x1 = lerp(a, b, cuts[i + 1]) + 0.006, xs = [x1, (x0 + x1) / 2, x0]; m.use(F.gap); sheet(m, (x, v) => add(S(x, v), [0, 0, -1], 0.001), xs, [y - 0.0095, y + 0.0095]); m.use(F.bumper); const e = xs.map(x => S(x, y)), pr = [[0.001, 0.011], [0.013, 0.0085], [0.012, 0.0125], [0.001, 0.0185]]; weave(m, pr.map(([d, h]) => e.map(p => [p[0], p[1] + h - 0.001, p[2] - d])), { out: [0, 0.2, -1] }); weave(m, pr.map(([d, h]) => e.map(p => [p[0], p[1] - h, p[2] - d * 0.5])), { out: [0, 0.4, -1] }); } }
}

// Upright walls over a line in plan [x, z]; the outside lies on the left when one walks along it
const prism = (m, P, y0, y1) => { for (let i = 0; i < P.length - 1; i++) { const [a, b] = P[i], [c, d] = P[i + 1]; m.quad([a, y0, b], [c, y0, d], [c, y1, d], [a, y1, b], unit([b - d, 0, c - a])); } m.polygon(P.map(([x, z]) => [x, y0, z]).reverse(), [0, -1, 0]); }, CRATE = [[-0.598, -2.5], [-0.598, -3.15], [-0.94, -2.92], [-0.94, -2.5]];
// Automatic coupler: a cast face with cone and funnel, a plate over it, ribbed covers of the cable couplers left and right, the arm behind, and the boxes that show under the bumper
export function coupler(m, q) {
  const Z = -4.028, f = [0, 0, -1];
  if (q) { m.use(F.cast); m.box(0.48, 0.3, 0.05, { at: [-0.01, 0.44, Z + 0.025] }); m.use(F.gap); m.quad([-0.03, 0.35, Z - 0.003], [-0.21, 0.35, Z - 0.003], [-0.21, 0.53, Z - 0.003], [-0.03, 0.53, Z - 0.003], f); m.use(F.cast); round3(m, [0.09, 0.441, Z], f, [[0.1, 0], [0.07, 0.1], [0, 0.15]], 7); m.use(F.dull); m.mirrorX(m => m.box(0.12, 0.27, 0.28, { at: [0.35, 0.443, -3.86] })); m.use(F.lid2); m.box(0.84, 0.02, 0.24, { at: [0, 0.602, -3.91] }); m.use(F.dull); m.box(0.26, 0.2, 0.9, { at: [0, 0.46, -3.5] }); m.use(F.bin); m.box(0.334, 0.2, 0.35, { at: [0.741, 0.43, -3.085] }); m.use(F.crate); prism(m, CRATE, 0.305, 0.66); return; }
  const X0 = -0.25, X1 = 0.231, Y0 = 0.291, Y1 = 0.588, hole = Array.from({ length: 14 }, (_, i) => { const a = i / 14 * 2 * PI; return [-0.121 + cos(a) * 0.101, 0.439 + sin(a) * 0.101]; }), edge = roundPoly([[X1, Y0], [X1, Y1], [X0, Y1], [X0, Y0], [-0.058, Y0], [-0.034, 0.331], [0.014, 0.331], [0.038, Y0]], [0.012, 0.01, 0.01, 0.012, 0.01, 0.02, 0.02, 0.01], 1);
  m.use(F.cast); m.at({ p: [0, 0, Z + 0.045], r: [0, PI, 0] }, () => m.extrude(neg(edge), 0.045, { bevel: 0.004, holes: [hole.map(([x, y]) => [-x, y])] }));
  m.use(F.rusty); for (const [x, y, w, h] of [[X1 - 0.012, 0.43, 0.022, 0.26], [X0 + 0.012, 0.43, 0.022, 0.26], [0.13, Y1 - 0.02, 0.19, 0.032], [-0.2, Y1 - 0.02, 0.09, 0.032], [0.15, Y0 + 0.008, 0.15, 0.014]]) m.box(w, h, 0.008, { at: [x, y, Z - 0.002] });
  // funnel, cone with its mouth, bolts
  m.use(F.cast); round3(m, [-0.121, 0.439, Z], f, [[0.103, 0.004], [0.101, -0.02], [0.075, -0.11], [0.04, -0.16], [0, -0.17]], 14); m.use(F.gap); round3(m, [-0.105, 0.444, Z + 0.1], f, [[0.05, 0], [0, 0.002]], 10);
  m.use(F.cone); round3(m, [0.09, 0.441, Z], f, [[0.107, 0], [0.103, 0.03], [0.092, 0.075], [0.07, 0.122], [0.045, 0.147], [0, 0.156]], 14); m.use(F.gap); m.box(0.06, 0.036, 0.1, { at: [0.035, 0.441, Z - 0.112] }); m.use(F.rusty); m.box(0.03, 0.05, 0.07, { at: [-0.012, 0.441, Z - 0.06] });
  m.use(F.rim); rivets(m, [[0.193, 0.531], [0.191, 0.347], [-0.007, 0.5], [-0.007, 0.38], [-0.236, 0.545], [-0.236, 0.335]].map(([x, y]) => [[x, y, Z - 0.001], f]), 0.0125, 0.007, 6);
  // plate over it with cut corners
  m.use(F.lid2); m.at({ p: [0, 0.592, -4.05], r: [PI / 2, 0, 0] }, () => m.extrude(roundPoly([[0.43, 0.06], [0.43, 0.2], [0.36, 0.27], [-0.36, 0.27], [-0.43, 0.2], [-0.43, 0.06], [-0.33, 0], [0.33, 0]], 0.03, 2), 0.012, { bevel: 0.002 })); m.use(F.rusty); rivets(m, [[0.27, -4.01], [0.02, -4.0], [-0.1, -4.02], [-0.25, -4.01], [-0.3, -4.0], [0.36, -3.93], [-0.37, -3.93]].map(([x, z]) => [[x, 0.5925, z], [0, 1, 0]]), 0.014, 0.01, 6);
  m.mirrorX((m, s) => { // ribbed cover, bent round the corner, with its label
    const sec = bend([[0.3, 0, -3.99], [0.412, 0, -3.985], [0.425, 0, -3.74]], 0.085, 3); m.use(F.black); const R = []; for (let i = 0; i <= 16; i++) { const y = 0.309 + i * 0.01664, d = i > 1 && i < 15 && i % 2 ? 0.007 : 0; R.push(sec.map(p => add(p, unit([p[0] - 0.33, 0, p[2] + 3.88]), d, [0, 1, 0], y))); } weave(m, R, { out: p => [p[0] - 0.33, 0, p[2] + 3.86] }); m.use(F.black); m.box(0.13, 0.27, 0.02, { at: [0.36, 0.443, -3.965] }); m.box(0.12, 0.01, 0.25, { at: [0.36, 0.312, -3.87] });
    m.use(F.rim); hose(m, bend([[0.291, 0.3, -3.985], [0.291, 0.274, -3.985], [0.402, 0.274, -3.985], [0.402, 0.3, -3.985]], 0.01, 1), 0.005, 3, { caps: false }); m.rod([0.27, 0.53, -4.03], [0.27, 0.53, -3.95], 0.011, 6); m.rod([0.27, 0.34, -4.03], [0.27, 0.34, -3.95], 0.011, 6); m.use(F.dull); m.box(0.03, 0.27, 0.1, { at: [0.265, 0.44, -3.95] });
    // hoses that turn back close behind the box, one long cable along the arm, screws and labels
    m.use(F.cable); for (const [P, b, r] of [[[[0.36, 0.555, -3.75], [0.365, 0.565, -3.6], [0.355, 0.43, -3.59], [0.345, 0.42, -3.75]], 0.055, 0.02], [[[0.405, 0.4, -3.75], [0.425, 0.42, -3.585], [0.4, 0.33, -3.575], [0.34, 0.265, -3.68], [0.22, 0.28, -3.74]], 0.045, 0.0085], [[[0.29, 0.5, -3.78], [0.27, 0.43, -3.5], [0.2, 0.42, -3.0]], 0.1, 0.02]]) hose(m, bend(P, b, 2), r, r < 0.01 ? 4 : 5, { caps: false });
    m.use(F.rim); rivets(m, [[0.52, -3.765], [0.455, -3.755], [0.4, -3.77]].map(([y, z]) => [[0.424, y, z], [1, 0, 0]]), 0.013, 0.022, 5); m.use({ color: '#8b8982', kind: 'PLAIN', rough: 0.7 }); for (const [y0, y1] of [[0.345, 0.39], [0.495, 0.535]]) m.quad([0.4235, y0, -3.822], [0.4225, y0, -3.852], [0.4225, y1, -3.852], [0.4235, y1, -3.822], [1, 0, 0]);
    m.use({ color: '#d8a915', kind: 'PLAIN', rough: 0.6 }); m.tri([0.35, 0.335, -3.9925], [0.302, 0.335, -3.9925], [0.326, 0.374, -3.9925], f);
  });
  m.use(F.under); m.rod([0, 0.45, -3.98], [0, 0.46, -2.9], 0.085, 10); m.use(F.iron); m.box(0.54, 0.028, 0.25, { at: [0, 0.7, -3.58] }); m.box(0.54, 0.03, 0.22, { at: [0, 0.645, -3.6] }); m.box(0.16, 0.12, 0.3, { at: [0, 0.6, -3.55] });
  // behind the bumper: a horn, a sand box, a control box, pale brackets
  m.use(F.dull); brick(m, 0.19, 0.13, 0.12, { at: [0.468, 0.633, -3.6], bevel: 0.02 }); m.use(F.rim); round3(m, [0.468, 0.633, -3.662], f, [[0.045, 0], [0.043, 0.006], [0.036, 0.002]], 10); round3(m, [0.468, 0.633, -3.662], f, [[0.012, 0], [0, 0.006]], 6);
  const B = [[-3.26, 0.33], [-3.26, 0.435], [-3.243, 0.485], [-3.205, 0.518], [-3.16, 0.53], [-2.91, 0.53]]; m.use(F.bin); weave(m, B.map(([z, y]) => [0.574, 0.908].map(x => [x, y, z])), { out: [0, 0.6, -1] }); for (const [x, s] of [[0.574, -1], [0.908, 1]]) m.polygon((s < 0 ? [...B, [-2.91, 0.33]].reverse() : [...B, [-2.91, 0.33]]).map(([z, y]) => [x, y, z]), [s, 0, 0]);
  m.use(F.dusty); m.box(0.14, 0.11, 0.06, { at: [0.85, 0.63, -3.16] }); m.box(0.26, 0.07, 0.2, { at: [0.76, 0.3, -3.08] }); m.box(0.05, 0.27, 0.24, { at: [0.985, 0.42, -3.0] }); m.use(F.under); m.box(0.46, 0.012, 0.12, { at: [0.83, 0.262, -2.97] });
  m.use(F.crate); prism(m, CRATE, 0.305, 0.66); m.use(F.under); m.box(0.26, 0.035, 0.2, { at: [-0.77, 0.29, -2.75] }); m.use(F.rusty); m.box(0.05, 0.16, 0.012, { at: [-0.54, 0.53, -3.16] }); m.box(0.09, 0.05, 0.012, { at: [-0.51, 0.42, -3.16] });
}
void add; void cos; void rounded; void frames; void run; void sOf; void hypot; void smooth;
export const PARTS = { flanks, ring, screen, chin: (m, q, D) => chin(m, q, D, true), coupler };
