import { Geo } from '../mesh.js';
import { STY, plain } from '../styles.js';
import { BANDS, GG, HAND, HANGERS, IO, LG, MATT, NODES, RC, ROPE, TL, bandOf, cable, slope } from './plan.js';
import { handRope } from './work.js';
import { bolt, box, carry, paint, spin } from './parts.js';

// The cables of the Golden Gate Bridge from close by. Everything that comes again and again is made once and set in place many times (index.js): the skin of a cable between two hangers, the cast bands, the ropes that run over them in their grooves, the clamps below.
// Frame of a piece: x along the cable, uphill at the bands, y up, z across it.
plain('ggWrap', 'metal', { joint: [0, 0.0042, 0.001, 0], weather: [0.09, 0, 0.05, 0] }); // wire of 4 mm wound round the cable under its paint
const SEG = 40, D = Math.PI / 180;
function skin(G) { // one metre of cable, to be drawn out to the length between two hangers; u metres along it, v metres round it from the top
  G.use(IO, { rough: MATT, sty: STY.ggWrap }); const n0 = G.n; for (let i = 0; i <= SEG; i++) { const a = (i / SEG - 0.5) * 2 * Math.PI, y = Math.cos(a), z = Math.sin(a); for (const x of [0, 1]) G.v(x, y * RC, z * RC, 0, y, z, x, a * RC); } for (let i = 0; i < SEG; i++) { const k = n0 + i * 2; G.t(k, k + 2, k + 3); G.t(k, k + 3, k + 1); }
}
// A band: two halves of cast steel, left and right of the cable, pulled together by bolts through their edges above and below. The ropes cross its upper edge through two gaps, the farther uphill the steeper the cable is.
function band(G, { deg, half }) {
  const s = 0.55 * Math.tan(deg * D), c = Math.cos(deg * D), gaps = [-ROPE.s * c + s, ROPE.s * c + s], X = [1, 0, 0], O = [0, 0, 0]; paint(G, 0, 0.55);
  spin(G, O, X, [[-half, RC - 0.02], [-half, 0.5], [-half + 0.025, 0.517], [-half + 0.05, 0.532], [-half + 0.1, 0.532], [-half + 0.12, 0.517], [half - 0.12, 0.517], [half - 0.1, 0.532], [half - 0.05, 0.532], [half - 0.025, 0.517], [half, 0.5], [half, RC - 0.02]], SEG);
  const parts = [[-half + 0.03, gaps[0] - 0.085], [gaps[0] + 0.085, gaps[1] - 0.085], [gaps[1] + 0.085, half - 0.03]].filter(([a, b]) => b - a > 0.05), rim = (a, b, e) => { for (const f of [1, -1]) carry(G, [[f * 0.007, e * 0.47], [f * 0.105, e * 0.47], [f * 0.092, e * 0.6], [f * 0.075, e * 0.618], [f * 0.007, e * 0.618]], a, b, false); };
  const row = (a, b, e) => { const n = Math.max(1, Math.round((b - a) / 0.185)); for (let i = 0; i < n; i++) { const x = a + (b - a) * (i + 0.5) / n; for (const f of [1, -1]) { bolt(G, [x, e * 0.565, f * 0.095], [0, 0, f], 0.04, 0.04); spin(G, [x, e * 0.565, f * 0.13], [0, 0, f], [[0, 0.021], [0.022, 0.018], [0.03, 0]], 7); } } };
  for (const [a, b] of parts) { rim(a, b, 1); row(a, b, 1); } rim(-half + 0.03, half - 0.03, -1); row(-half + 0.03, half - 0.03, -1);
  for (const x of [-half + 0.36, half - 0.36]) for (const f of [1, -1]) box(G, [x - 0.012, 0.3, f * 0.3], [x + 0.012, 0.47, f * 0.44]); // where the posts of the hand ropes stand
}
// The two loops of a hanger where they run over the band, between raised lips. Upright, x level along the bridge; higher than drawn by as much as the slanting cable is higher when cut upright.
function loops(G) {
  const arc = (x, R, r, seg, a0, a1, n) => { const b = G.n; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, y = Math.sin(a), z = Math.cos(a); for (let j = 0; j <= seg; j++) { const u = j / seg * Math.PI * 2, c = Math.cos(u), d = Math.sin(u); G.v(x + r * d, y * (R + r * c), z * (R + r * c), d, y * c, z * c, a * R, u * r); } } for (let i = 0; i < n; i++) for (let j = 0; j < seg; j++) { const k = b + i * (seg + 1) + j, l = k + seg + 1; G.t(k, l + 1, l); G.t(k, k + 1, l + 1); } };
  for (const x of [ROPE.s, -ROPE.s]) { paint(G, 1, 0.6); arc(x, ROPE.side, ROPE.r, 8, 0, Math.PI, 24); paint(G, 0, 0.55); for (const e of [1, -1]) arc(x + e * 0.062, 0.528, 0.026, 5, -0.3, Math.PI + 0.3, 24); }
}
// The clamp that brings the four ropes together, and lower down keeps them apart: two pairs of cheeks and a tie between them.
function clamp(G) { paint(G, 2, 0.55); for (const e of [1, -1]) { const z = e * ROPE.t; for (const f of [1, -1]) carry(G, [[-0.235, -0.045], [-0.2, -0.075], [0.2, -0.075], [0.235, -0.045], [0.235, 0.045], [0.2, 0.075], [-0.2, 0.075], [-0.235, 0.045]], z + f * 0.01, z + f * 0.058); for (const x of [-0.205, 0, 0.205]) for (const f of [1, -1]) bolt(G, [x, 0, z + f * 0.058], [0, 0, f], 0.027, 0.03); } for (const x of [0.07, -0.07]) box(G, [x - 0.012, -0.05, -ROPE.t], [x + 0.012, 0.05, ROPE.t]); }
export function units() { const make = (name, f) => { const G = new Geo(1 << 10); f(G); return { name, G }; }; return [make('skin', skin), ...BANDS.map((b, i) => make('band' + i, G => band(G, b))), make('loops', loops), make('clamp', clamp)]; }

// Where they stand, in metres of the city: { kind: [[place, along, across, longer, higher, seed], …] }. Nothing but numbers, so index.js can pick from them what the camera sees.
export function places() {
  const P = {}, put = (k, s, y, t, a, o = {}) => { (P[k] ??= []).push({ at: [GG.X(s, t), y, GG.Z(s, t)], a, long: 1, high: 1, seed: 0, ...o }); }, dir = (ds, dy) => { const l = Math.hypot(ds, dy); return [GG.ux * ds / l, dy / l, GG.uz * ds / l]; };
  let q = 0; for (const t of [TL, -TL]) {
    for (let i = 0; i + 1 < NODES.length; i++) { let [a, p] = NODES[i], [b, r] = NODES[i + 1]; const k = (r - p) / (b - a); for (const m of [0, LG]) { if (a === m) { a += 7.25; p += k * 7.25; } if (b === m) { b -= 7.25; r -= k * 7.25; } } put('skin', a, p, t, dir(b - a, r - p), { long: Math.hypot(b - a, r - p), seed: q++ % 13 }); }
    for (const s of HANGERS) { const k = slope(s), e = k < 0 ? -1 : 1, y = cable(s); put('band' + bandOf(s), s, y, t, dir(e, e * k), { seed: (q * 7) % 16 }); put('loops', s, y, t, dir(e, 0), { high: Math.hypot(1, k), seed: (q * 5) % 16 }); put('clamp', s, y - ROPE.clamp, t, dir(1, 0), { seed: q++ % 16 }); if (y > 150) put('clamp', s, y - 54, t, dir(1, 0), { seed: q % 16 }); }
  } return P;
}
// The hand ropes on their posts, a wire for the men's lamps along the cable, in metres of the city. L: Lines.
export function hands(L) {
  const p = (s, t, h) => [GG.X(s, t), cable(s) + h, GG.Z(s, t)], H = s => RC * Math.hypot(1, slope(s)) + HAND.up;
  for (const t of [TL, -TL]) {
    for (const s of HANGERS) { const k = slope(s), c = 1 / Math.hypot(1, k), q = (x, h, z) => [GG.X(s + (x - h * k) * c, t + z), cable(s) + (x * k + h) * c, GG.Z(s + (x - h * k) * c, t + z)], half = BANDS[bandOf(s)].half; L.use(IO); for (const f of [1, -1]) { const top = p(s, t + f * HAND.side, H(s)); for (const x of [half - 0.36, 0.36 - half]) L.seg(...q(x, 0.42, f * 0.37), ...top, 0.0125); L.seg(...q(0, 0.6, f * 0.1), ...top, 0.009); L.seg(top[0], top[1] - 0.05, top[2], top[0], top[1] + 0.03, top[2], 0.02); } }
    const run = (a, b) => { const n = 4; L.use(0x8b5443); for (const f of [1, -1]) { const P = Array.from({ length: n + 1 }, (_, i) => { const u = i / n, s = a + (b - a) * u; return p(s, t + f * HAND.side, handRope(s)); }); L.path(P, HAND.r); } L.use(0x6b4238); const w = 0.62; for (let i = 0; i < 2; i++) { const s0 = a + (b - a) * i / 2, s1 = a + (b - a) * (i + 1) / 2, y = (RC + 0.02) * Math.cos(w); L.seg(...p(s0, t + (RC + 0.02) * Math.sin(w), y), ...p(s1, t + (RC + 0.02) * Math.sin(w), y), 0.012); } };
    for (let i = 0; i + 1 < HANGERS.length; i++) { const a = HANGERS[i], b = HANGERS[i + 1], m = a < 0 && b > 0 ? 0 : a < LG && b > LG ? LG : null; if (m === null) run(a, b); else { run(a, m - 2.3); run(m + 2.3, b); } } // the last piece up to the pedestal: head.js
  }
}
