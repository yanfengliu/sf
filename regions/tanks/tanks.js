import { STY, plain } from '../../src/world/assets/landmarks/styles.js';
import { BASINS, CATWALKS, DIGESTERS, DRUM, GROUPS, HOUSES, TOWER } from './plan.js';

// Tanks as they are built: a wall of steel plates or cast concrete on a ring of concrete, a low cone or dome over it, a manhole near the foot, a ladder in its cage, hatches and vents.
plain('tkPlate', 'metal', { joint: [7.6, 2.44, 0.018, 0.2], weather: [0.1, 0.2, 0.08, 0] }); plain('tkRoof', 'metal', { joint: [2.3, 0, 0.02, 0.16], weather: [0.16, 0, 0.12, 0] });
plain('tkCast', 'concrete', { joint: [4.94, 0, 0.022, 0.2], weather: [0.16, 0.3, 0.12, 0] }); plain('tkRust', 'metal', { joint: [6.4, 1.83, 0.02, 0.24], weather: [0.34, 0.42, 0.3, 0] });
const TAU = Math.PI * 2, STEEL = 0x8b9294, WHITE = 0xd3d5d0, CON = 0xa7a399, polar = (t, a, r, y) => [t.x + r * Math.cos(a), y, t.z + r * Math.sin(a)];

function rail(W, t, r, y, { from = 0, to = TAU, step = 2, col = STEEL } = {}) {
  const n = Math.max(4, Math.round(r * (to - from) / step)); W.use(col); let was = null; for (let i = 0; i <= n; i++) { const a = from + (to - from) * i / n, top = polar(t, a, r, y + 1.07), mid = polar(t, a, r, y + 0.55); if (i < n || to - from < TAU - 0.01) W.seg(...polar(t, a, r, y), ...top, 0.022); if (was) W.seg(...was[0], ...top, 0.024).seg(...was[1], ...mid, 0.018); was = [top, mid]; }
}
function ladder(W, t, a, y0, y1, r) {
  const e = [-Math.sin(a), Math.cos(a)], P = (s, o, y) => [t.x + (r + o) * Math.cos(a) + e[0] * s, y, t.z + (r + o) * Math.sin(a) + e[1] * s]; W.use(STEEL); for (const s of [-0.21, 0.21]) W.seg(...P(s, 0.2, y0), ...P(s, 0.2, y1 + 1.05), 0.022); for (let y = y0 + 0.3; y < y1; y += 0.3) W.seg(...P(-0.21, 0.2, y), ...P(0.21, 0.2, y), 0.011);
  const hoop = y => { let p = P(-0.21, 0.2, y); for (let k = 1; k <= 6; k++) { const b = Math.PI * k / 6, q = P(-0.21 - 0.14 * Math.sin(b) + 0.42 * (1 - Math.cos(b)) / 2 + (k > 3 ? 0.28 * Math.sin(b) : 0), 0.2 + 0.68 * Math.sin(b), y); W.seg(...p, ...q, 0.014); p = q; } }; for (let y = y0 + 2.3; y < y1 + 1; y += 1.22) hoop(y); for (const [s, o] of [[-0.3, 0.6], [0, 0.88], [0.3, 0.6]]) W.seg(...P(s, o, y0 + 2.3), ...P(s, o, y1 + 1), 0.012);
}
// A walkway between two points, with a rail on both sides.
function walk(G, W, near, [ax, ay, az], [bx, by, bz], wide = 0.95) {
  const l = Math.hypot(bx - ax, bz - az), u = [(bx - ax) / l, (bz - az) / l]; G.at().use(0x9b9d97, { sty: STY.metal, rough: 0.7 }); G.beam(ax, ay, az, bx, by, bz, wide, 0.14, 0, 1, 0, true); if (!near) return; const n = Math.max(1, Math.round(l / 2)); W.use(STEEL);
  for (const s of [-1, 1]) { const o = [-u[1] * s * wide * 0.48, u[0] * s * wide * 0.48], q = (k, h) => { const f = k / n; return [ax + (bx - ax) * f + o[0], ay + (by - ay) * f + h, az + (bz - az) * f + o[1]]; }; for (let k = 0; k <= n; k++) { W.seg(...q(k, 0), ...q(k, 1.07), 0.022); } W.seg(...q(0, 1.07), ...q(n, 1.07), 0.024).seg(...q(0, 0.55), ...q(n, 0.55), 0.018); }
}
const foot = (G, t, n, r = t.r) => { G.at(t.x, 0, t.z).use(CON, { sty: STY.concrete, rough: 0.95 }); G.lathe(0, 0, [[r + 0.32, t.low - 1.2], [r + 0.32, t.g + 0.12], [r - 0.05, t.g + 0.12]], n); };
// Something that stands on the wall, seen from outside: a manhole with its ring of bolts, a pipe that goes into the ground.
function fittings(G, t, a) {
  const c = Math.cos(a), s = Math.sin(a), at = (r, y, k = 0) => [t.x + r * c - k * s, y, t.z + r * s + k * c]; G.at().use(t.wall, { sty: STY.paint, rough: 0.6 }); G.tube(...at(t.r - 0.1, t.g + 0.95), ...at(t.r + 0.2, t.g + 0.95), 0.33, 0.33, 14); G.tube(...at(t.r + 0.16, t.g + 0.95), ...at(t.r + 0.22, t.g + 0.95), 0.44, 0.44, 14, true);
  G.use(0x7c8486, { sty: STY.metal, rough: 0.6 }); G.tube(...at(t.r - 0.1, t.g + 0.55, 2.4), ...at(t.r + 0.85, t.g + 0.55, 2.4), 0.2, 0.2, 12); G.tube(...at(t.r + 0.85, t.g + 0.62, 2.4), ...at(t.r + 0.85, t.g - 0.6, 2.4), 0.2, 0.2, 12, true); G.tube(...at(t.r + 0.38, t.g + 0.55, 2.4), ...at(t.r + 0.48, t.g + 0.55, 2.4), 0.32, 0.32, 12, true); G.tube(...at(t.r + 0.43, t.g + 0.55, 2.4), ...at(t.r + 0.43, t.g + 1.12, 2.4), 0.05, 0.05, 6); G.tube(...at(t.r + 0.43, t.g + 1.1, 2.4), ...at(t.r + 0.43, t.g + 1.16, 2.4), 0.2, 0.2, 10, true);
}
function tank(G, F, W, near, t) {
  const n = near ? Math.max(28, Math.round(t.r * 4)) : t.r > 9 ? 28 : t.r > 4 ? 18 : 10, sty = t.rust ? STY.tkRust : STY.tkPlate, brim = t.band ? t.band[2] : t.r;
  foot(G, t, n); G.at(t.x, 0, t.z).use(t.wall, { sty, rough: t.rust ? 0.8 : 0.55 }); G.lathe(0, 0, [[t.r, t.low - 0.6], [t.r, t.eave]], n, { smooth: true }); if (t.band) { G.use(t.wall, { sty: STY.paint, rough: 0.55 }); G.lathe(0, 0, [[t.r, t.band[0]], [t.band[2], t.band[0] + 0.12], [t.band[2], t.band[1]], [t.band[2] - 0.12, t.band[1]], [t.band[2] - 0.12, t.eave - 0.05]], n); }
  const lip = t.band ? brim - 0.12 : t.r + 0.07, P = []; for (let i = 0, m = near ? 7 : 3; i <= m; i++) { const f = 1 - i / m; P.push([lip * f, t.mid - (t.mid - t.eave) * f ** (Math.log((t.mid - t.eave) / Math.max(0.01, t.mid - t.half)) / Math.LN2)]); } if (!t.band) P.unshift([lip, t.eave - 0.11]); // through eave, half and middle
  G.use(t.top, { sty: STY.tkRoof, rough: t.rust ? 0.85 : 0.6 }); if (!t.band) G.lathe(0, 0, P.slice(0, 2), n, { smooth: true }); G.lathe(0, 0, t.band ? P : P.slice(1), n, { smooth: true }); const roof = r => { const f = Math.min(1, r / lip); return t.mid - (t.mid - t.eave) * f ** (Math.log((t.mid - t.eave) / Math.max(0.01, t.mid - t.half)) / Math.LN2); };
  if (t.vent) { G.use(t.top, { sty: STY.paint, rough: 0.6 }); G.cyl(0, 0, 0.42, t.mid - 0.1, t.mid + 0.42, near ? 14 : 6, false); G.lathe(0, 0, [[0.62, t.mid + 0.36], [0.62, t.mid + 0.44], [0, t.mid + 0.62]], near ? 14 : 6); }
  for (const [u, v, w, d] of t.hatch ?? []) { const y = roof(Math.hypot(u, v)); G.use(WHITE, { sty: STY.paint, rough: 0.6 }); G.cbox(u, y + 0.2, v, w, 0.5, d, 'b'); if (near) { G.use(0x9da3a2, { sty: STY.paint }); G.cbox(u, y + 0.475, v, w + 0.08, 0.05, d + 0.08); } } for (const [u, v] of t.round ?? []) { const y = roof(Math.hypot(u, v)); G.use(WHITE, { sty: STY.paint, rough: 0.6 }); G.cyl(u, v, 0.55, y - 0.1, y + 0.55, near ? 14 : 6, false); G.lathe(u, v, [[0.75, y + 0.5], [0.75, y + 0.58], [0, y + 0.8]], near ? 14 : 6); }
  if (t.stair) stair(G, W, near, t); if (!near) return; fittings(F, t, (t.ladder ?? 0.4) + 0.5); if (t.ladder != null && t.r > 3) ladder(W, t, t.ladder, t.g + 0.1, t.eave, t.r); if (t.rail || t.band) rail(W, t, (t.band ? t.band[2] : t.r) - 0.1, t.band ? t.band[1] : t.eave + 0.02); else if (t.ladder != null && t.r > 3) rail(W, t, t.r - 0.08, t.eave + 0.02, { from: t.ladder - 3.2 / t.r, to: t.ladder + 3.2 / t.r, step: 1.4 });
}
// The stair that winds around a tank: from the angle at its foot, so many radians on, to the roof.
function stair(G, W, near, t) {
  const [a0, turn] = t.stair, y0 = t.g, y1 = (t.band?.[1] ?? t.eave), n = near ? Math.round((y1 - y0) / 0.19) : 30, r0 = (t.band?.[2] ?? t.r) + 0.08, r1 = r0 + 0.85, P = (i, r, h = 0) => polar({ x: 0, z: 0 }, a0 + turn * i / n, r, y0 + (y1 - y0) * i / n + h); G.at(t.x, 0, t.z).use(0xb9bdbc, { sty: STY.metal, rough: 0.6 });
  for (let i = 0; i < n; i++) { if (near) for (const r of [r0, r1]) G.beam(...P(i, r, 0.02), ...P(i + 1, r, 0.02), 0.05, 0.26); else G.beam(...P(i, r0 + 0.42, 0), ...P(i + 1, r0 + 0.42, 0), 0.9, 0.3); if (near) { const a = P(i + 0.5, r0), b = P(i + 0.5, r1); G.beam(...a, ...b, 0.27, 0.04, 0, 1, 0, true); } }
  if (!near) return; W.use(STEEL); const at = p => [p[0] + t.x, p[1], p[2] + t.z], s = 5; for (let i = 0; i + s <= n; i += s) { W.seg(...at(P(i, r1)), ...at(P(i, r1, 1)), 0.02).seg(...at(P(i, r1, 1)), ...at(P(i + s, r1, 1)), 0.024).seg(...at(P(i, r1, 0.52)), ...at(P(i + s, r1, 0.52)), 0.016); }
}

export const tanks = id => (ctx, near) => { const G = ctx.geo(), F = ctx.geo(), W = ctx.thin(); for (const t of GROUPS[id]) tank(G, F, W, near, t); if (id === 'pier90') for (const [a, b, c, d] of CATWALKS) walk(G, W, near, [a, 13.05, b], [c, 13.05, d]); ctx.put('tanks ' + id, G); if (near) { ctx.put('fittings ' + id, F, { feature: 0.3 }); ctx.wires('rails ' + id, W, { round: true }); } };

export const digesters = (ctx, near) => {
  const G = ctx.geo(), F = ctx.geo(), W = ctx.thin(), n = near ? 64 : 20, { r, rim, low } = DRUM, COL = { salmon: 0xc2977b, white: 0xd2d4d1, moat: 0xd2d4d1, dome: 0xd6d7d2 };
  for (const [x, z, g, kind, way] of DIGESTERS) { const t = { x, z, r, low, g }; foot(G, t, n); G.at(x, 0, z).use(0xaaa79d, { sty: STY.tkCast, rough: 0.92 }); G.lathe(0, 0, [[r, low - 0.6], [r, rim - 0.4]], n, { smooth: true }); G.use(0xb4b1a7, { sty: STY.concrete, rough: 0.9 }); G.lathe(0, 0, [[r, rim - 0.4], [r + 0.14, rim - 0.4], [r + 0.14, rim], [r - 0.42, rim], [r - 0.42, kind === 'dome' ? 6 : 11.9]], n);
    const C = kind === 'dome' ? [[15.1, 6.1], [14.2, 6.9], [13.3, 8.6], [12.3, 10.1], [10.9, 11.5], [9.4, 12.6], [7.8, 13.35], [6.2, 13.88], [4.4, 14.2], [2.4, 14.32], [0, 14.36]] : [[r - 0.42, 12.08], [12.5, 12.33], [9.4, 12.62], [6.2, 13.06], [3.1, 13.42], [0, 13.68]], high = q => { for (let i = 1; i < C.length; i++) if (q >= C[i][0]) return C[i][1] + (C[i - 1][1] - C[i][1]) * (q - C[i][0]) / (C[i - 1][0] - C[i][0]); return C.at(-1)[1]; };
    G.use(COL[kind], { sty: STY.tkRoof, rough: 0.75 }); if (kind === 'moat') { G.use(0x2c3133, { sty: STY.smooth, rough: 0.35 }); G.lathe(0, 0, [[r - 0.42, 12.1], [10.6, 12.1]], n, { smooth: true }); G.use(COL.moat, { sty: STY.tkRoof, rough: 0.75 }); G.lathe(0, 0, [[10.6, 12.1], [10.6, 12.5], [9.4, 12.62], [6.2, 13.06], [3.1, 13.42], [0, 13.68]], n, { smooth: true }); } else G.lathe(0, 0, C, n, { smooth: true });
    if (kind === 'salmon') { G.use(0xd9d8d2, { sty: STY.paint, rough: 0.8 }); for (const [a, b] of [[6.9, 6.4], [2.9, 2.5]]) G.lathe(0, 0, [[a, high(a) + 0.02], [b, high(b) + 0.02]], near ? 40 : 20, { smooth: true }); }
    if (kind !== 'dome') { G.use(0x9da3a2, { sty: STY.paint, rough: 0.6 }); G.cyl(0, 0, 0.7, 13.5, 14.7, near ? 16 : 7); if (near) { G.cyl(0, 0, 0.4, 14.7, 15.5, 12); G.use(0xc6c9c5, { sty: STY.paint }); for (let k = 0; k < 14; k++) { const a = k * TAU / 14 + 0.2, q = kind === 'salmon' ? 13.6 : 12; F.at(x, 0, z).use(0xb9bcb8, { sty: STY.paint }); F.cyl(q * Math.cos(a), q * Math.sin(a), 0.24, 12.1, high(q) + 0.45, 10); } } }
    if (way) { const l = Math.hypot(...way), u = [way[0] / l, way[1] / l]; walk(G, W, near, [x + u[0] * 0.8, 14.5, z + u[1] * 0.8], [x + u[0] * (r - 0.1), rim + 0.1, z + u[1] * (r - 0.1)], 1.1); }
    const [hx, hz] = HOUSES.reduce((a, b) => Math.hypot(a[0] - x, a[1] - z) < Math.hypot(b[0] - x, b[1] - z) ? a : b), d = Math.hypot(hx - x, hz - z), u = [(hx - x) / d, (hz - z) / d]; if (d < 34) walk(G, W, near, [x + u[0] * (r - 0.2), rim + 0.02, z + u[1] * (r - 0.2)], [x + u[0] * (d - 10.6), rim - 0.1, z + u[1] * (d - 10.6)], 1.5); if (near) rail(W, t, r - 0.1, rim, { step: 2.4 }); }
  ctx.put('digesters', G); if (near) { ctx.put('vents', F, { feature: 0.3 }); ctx.wires('digester rails', W, { round: true }); }
};

// The settling basins of Treasure Island, open to the sky, with the bridges from which their rakes hang, and the round tower of the trickling filter beside them.
const filter = (G, W, near, b, n) => {
  G.use(0x33352f, { sty: STY.concrete, rough: 0.95 }); G.lathe(0, 0, [[b.r - 0.4, b.bed], [0, b.bed]], n); G.use(0x8e9391, { sty: STY.smooth, rough: 0.5 }); G.cyl(0, 0, 0.42, b.bed - 0.05, b.bed + 1.5, near ? 14 : 6); G.cyl(0, 0, 0.16, b.bed + 1.5, b.bed + 3.1, near ? 10 : 5);
  for (let k = 0; k < 4; k++) { const a = 0.92 + k * Math.PI / 2, c = Math.cos(a), s = Math.sin(a); G.tube(0.4 * c, b.bed + 0.55, 0.4 * s, (b.r - 0.7) * c, b.bed + 0.5, (b.r - 0.7) * s, 0.13, 0.1, near ? 10 : 5, true); if (near) W.use(STEEL).seg(b.x, b.bed + 3, b.z, b.x + 5.2 * c, b.bed + 0.62, b.z + 5.2 * s, 0.012); }
  if (near) { ladder(W, b, 2.64, b.low + 0.6, b.rim, b.r); rail(W, b, b.r - 0.2, b.rim); }
};
export const basins = (ctx, near) => {
  const G = ctx.geo(), W = ctx.thin(); for (const b of BASINS) { const n = near ? Math.round(b.r * 4) : 26; G.at(b.x, 0, b.z).use(CON, { sty: STY.tkCast, rough: 0.95 }); G.lathe(0, 0, [[b.r, b.low - 1], [b.r, b.rim]], n, { smooth: true }); G.use(0xb2afa5, { sty: STY.concrete, rough: 0.9 }); G.lathe(0, 0, [[b.r, b.rim], [b.r - 0.4, b.rim], [b.r - 0.4, (b.water ?? b.bed) - 0.1]], n);
    if (b.bed) { filter(G, W, near, b, n); continue; } G.use(0x161e1d, { sty: STY.smooth, rough: 0.06 }); G.lathe(0, 0, [[b.r - 0.4, b.water], [0, b.water]], n);
    const [u, v] = b.bridge ?? b.arm, y = b.rim + 0.25; walk(G, W, near, b.bridge ? [b.x - u * b.r, y, b.z - v * b.r] : [b.x, y, b.z], [b.x + u * b.r, y, b.z + v * b.r], b.arm ? 1 : 1.3); G.at(b.x, 0, b.z).use(0xb7bab5, { sty: STY.concrete, rough: 0.9 }); G.cyl(0, 0, b.arm ? 1.1 : 1.7, y - 0.12, y + 0.1, near ? 20 : 8); G.use(0x5f7584, { sty: STY.smooth, rough: 0.55 }); G.cyl(0, 0, 0.55, y + 0.1, y + 1.45, near ? 16 : 6);
    G.use(0x7c8081, { sty: STY.metal, rough: 0.7 }); { const q = b.arm ? 2 : 4.2; G.lathe(0, 0, [[q, b.water - 0.1], [q, b.rim - 0.15], [q - 0.12, b.rim - 0.15], [q - 0.12, b.water - 0.1]], near ? 36 : 16); } if (near) rail(W, { x: b.x, z: b.z }, b.r - 0.2, b.rim); }
  ctx.put('settling basins', G); if (near) ctx.wires('basin rails', W, { round: true });
};

// The blue water tower of McLaren Park: a round wall around its foot, the shaft, a gallery with a closed parapet, a low dome with its vent.
export const tower = (ctx, near) => {
  const G = ctx.geo(), W = ctx.thin(), { x, z, low, g } = TOWER, n = near ? 48 : 24, BLUE = 0x6d95b3, PALE = 0xbfd3df, t = { x, z, r: 4.62 };
  G.at(x + 0.1, 0, z).use(CON, { sty: STY.concrete, rough: 0.95 }); G.lathe(0, 0, [[7.75, low - 1.2], [7.75, g + 0.1], [7.4, g + 0.1]], n); G.use(BLUE, { sty: STY.concrete, rough: 0.75 }); G.lathe(0, 0, [[7.45, low - 0.6], [7.45, 156.85]], n, { smooth: true }); G.lathe(0, 0, [[7.45, 156.85], [7.62, 156.85], [7.62, 157.2], [4.5, 157.35]], n);
  G.at(x, 0, z).use(BLUE, { sty: STY.tkPlate, rough: 0.55 }); G.lathe(0, 0, [[4.62, 157], [4.62, 173.1]], n, { smooth: true }); G.use(BLUE, { sty: STY.paint, rough: 0.6 }); G.lathe(0, 0, [[4.62, 173.1], [5.5, 174.05], [5.5, 175.6], [5.36, 175.6], [5.36, 174.5], [4.3, 174.5]], n); G.lathe(0, 0, [[4.34, 174.5], [4.34, 176.35]], n, { smooth: true });
  G.use(PALE, { sty: STY.tkRoof, rough: 0.5 }); G.lathe(0, 0, [[4.5, 176.25], [4.5, 176.4], [4.05, 176.85], [3.2, 177.28], [2.1, 177.6], [0.95, 177.76]], n, { smooth: true }); G.lathe(0, 0, [[0.95, 177.6], [0.95, 178.3], [1.12, 178.3], [1.12, 178.42], [0, 178.7]], near ? 20 : 8);
  if (near) { ladder(W, t, 0.72, 157.3, 173.3, 4.62); W.use(0x9aa1a3); for (const [a, h] of [[2.4, 3.6], [4.4, 5.2], [5.5, 2.7]]) W.seg(...polar(t, a, 5.43, 174.6), ...polar(t, a, 5.43, 175.6 + h), 0.03); G.at(x + 0.1, 0, z, 0).use(0x3f6686, { sty: STY.paint, rough: 0.6 }); G.cbox(0, g + 1.12, 7.42, 1.1, 2.2, 0.16); G.use(BLUE, { sty: STY.paint, rough: 0.6 }); for (const s of [-0.62, 0.62]) G.cbox(s, g + 1.16, 7.42, 0.14, 2.32, 0.24); G.cbox(0, g + 2.32, 7.42, 1.38, 0.14, 0.24); G.use(CON, { sty: STY.concrete }); G.cbox(0, g + 0.02, 7.95, 1.6, 0.2, 1.1); }
  ctx.put('water tower', G); if (near) ctx.wires('tower ladder', W, { round: true });
};
