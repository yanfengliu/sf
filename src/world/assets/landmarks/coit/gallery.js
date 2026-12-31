// The low gallery round the foot: four corners with slits, three round fronts of four fluted columns each, one lintel and parapet all round, a terrace of tiles on top. Numbers: plan.js.
import { mould, shift } from '../kit.js';
import { CON, LINTEL, TILE, STEEL, S } from './look.js';
import { B, F, G as K, Y, polar } from './plan.js';
import { at, fluted, joint, mirror, out, round, turn } from './forms.js';
import { slit, window3 } from './steel.js';
import { inside } from '../mesh.js';
import { noise } from '../../hill/plan.js';
import { strew } from '../../hill/litter.js';
const { PI, min, max, abs, asin } = Math, RAD = PI / 180, DRAINS = [[8.0, -8.0], [-8.0, -8.0], [8.0, 7.9], [-8.0, 7.9]];
export const SIDES = [PI / 2, PI, -PI / 2], LEAN = asin(K.lean / K.R) / RAD; // west, south, east; the angle at which a bow meets its piers
// The outline of the building at the height of the lintel, from the right edge of the entrance block round to its left one. n: corners of a bow.
export const outline = n => { const bow = [[-K.step, K.half], [-K.step, K.out], [-K.flat, K.out], ...round(K.R, -LEAN, LEAN, n), [K.flat, K.out], [K.step, K.out], [K.step, K.half]], wing = [[-K.half, K.north], [-F.wing[0], K.north], [-F.wing[0], F.wing[1]], [-F.flank[0] + 0.3, F.wing[1]]]; return [...mirror(wing), ...turn(SIDES[0], bow), [K.half, -K.half], ...turn(SIDES[1], bow), [-K.half, -K.half], ...turn(SIDES[2], bow), ...wing]; };

export function gallery(q) {
  const { body: G, near } = q, n = near ? 40 : 10, rim = outline(n), concrete = (sty, seed, more, k = sty === 'lintel' ? LINTEL : CON) => G.use(k, { sty: S[sty], seed, rough: 0.92, ...more }), base = Y.soffit - 0.014;
  // lintel, parapet, its broad top and its inner face in one piece, with the fine line above the lintel; below it the deep joint that runs round the whole house
  at(G); concrete('lintel', 21); mould(G, rim, near ? [[-0.03, Y.soffit - 0.006], [-0.03, Y.soffit + 0.006], [0, Y.soffit + 0.017], ...joint(Y.line, 0.007, 0.008), [0, Y.parapet - 0.024], [-0.024, Y.parapet], [-K.wall + 0.024, Y.parapet - 0.012], [-K.wall, Y.parapet - 0.034]] : [[0, Y.soffit], [0, Y.parapet], [-K.wall, Y.parapet]], { soft: 14 });
  concrete('base', 20, {}, LINTEL); mould(G, rim, [[-K.wall, Y.parapet - (near ? 0.034 : 0)], [-K.wall, Y.roof - 0.06]], { soft: 14 });
  terrace(rim);
  const foot = near ? [[0, Y.under], ...joint(Y.sill, 0.012, 0.01), [0, Y.sill + 0.02]] : [[0, Y.under], [0, Y.sill]], up = near ? [[0, Y.sill + 0.02], [0, base], [-0.03, base + 0.011]] : [[0, Y.sill], [0, Y.soffit]], top = [near ? Y.sill + 0.02 : Y.sill, near ? base : Y.soffit];
  const pier = [K.inner, [K.lean, out(K.R, K.lean)], [K.flat, K.out], [K.step, K.out], [K.step, K.half]], left = mirror(pier);
  SIDES.forEach((r, i) => { at(G, r); const e = i === 2 ? K.north : K.half, a = i === 0 ? K.north : K.half; /* the corners towards the entrance are a hand shorter */
    concrete('wall', 23 + i); mould(G, [...pier, [e, K.half]], foot); mould(G, [[-a, K.half], ...left], foot); mould(G, pier, up); mould(G, left, up); for (const [x0, x1, s] of [[K.step, e, 1], [-a, -K.step, -1]]) corner(x0, x1, K.half, s, r); bow(r, i); });
  for (const s of [1, -1]) { at(G); concrete('wall', 28 + s); const l = [[K.half, K.north], [F.wing[0], K.north], [F.wing[0], F.wing[1]], [F.flank[0] - 0.05, F.wing[1]]], P = s > 0 ? l.reverse() : l.map(([x, z]) => [-x, z]); mould(G, P, foot); mould(G, s > 0 ? P.slice(0, 3) : P.slice(1), up); corner(s > 0 ? F.wing[0] : -K.half, s > 0 ? K.half : -F.wing[0], K.north, s, 0); }

  // One face of a corner with its slit; above it the slanting edge of the deep joint.
  function corner(x0, x1, z, s, r) { at(G, r); concrete('wall', 30 + s); slit(G, x0, x1, ...top, z, { ...K.slits, x: s * K.slits.at }, near); if (near) { concrete('wall', 30 + s); G.quad(x0, base, z, x1, base, z, x1, base + 0.011, z - 0.03, x0, base + 0.011, z - 0.03, x0, base, x1, base + 0.011); } }
  // The tiles run on under the square base. Along the walls, where the rain dries last, a strip that grows darker.
  function terrace(rim) {
    const y = Y.roof, P = shift(rim, 0.01 - K.wall); G.use(TILE, { sty: S.tile, seed: 22, rough: 0.8 }); G.cap2(P, y); if (!near) return;
    stains(P, y + 0.002);
    const edge = (A, B, k0, k1) => { for (let i = 0; i + 1 < A.length; i++) { const [a, b, c, d] = [A[i], A[i + 1], B[i + 1], B[i]]; if ((b[0] - a[0]) * (c[0] - d[0]) + (b[1] - a[1]) * (c[1] - d[1]) < 1e-4) continue; /* short pieces turn over where the strip bends */ const v = [[a, k0], [b, k0], [c, k1], [d, k1]].map(([p, k]) => { G.use(TILE, { sty: S.tile, seed: 22, rough: 0.8, ao: k }); return G.v(p[0], y + 0.005, p[1], 0, 1, 0, p[0], p[1]); }); G.t(v[0], v[1], v[2]); G.t(v[0], v[2], v[3]); } };
    edge(P, shift(rim, -K.wall - 0.6), 0.45, 1); const s = [[-B.x, B.z], [-B.x, -B.z], [B.x, -B.z], [B.x, B.z]], t = s.map(([x, z]) => [x * 1.09, z * 1.09]); edge(s, t, 0.5, 1);
    drains();
  }
  // Ninety years of rain and shoes: paler where people from the doors walk, dark and brown in the hollows that drain last and round the drains. Leaves of the gums lie in the corners of the parapet.
  function stains(P, y) {
    const d = 0.5, m = 26, on = (i, j) => { const x = i * d, z = j * d; return i >= -m && j >= -m && [[0, 0], [d, 0], [d, d], [0, d]].every(([a, b]) => inside(P, x + a, z + b)) && (abs(x + d / 2) > B.x + 0.3 || abs(z + d / 2) > B.z + 0.3); }, L = new Map(), cell = []; for (let i = -m; i < m; i++) for (let j = -m; j < m; j++) if (on(i, j)) cell.push([i, j]);
    const has = new Set(cell.map(c => c.join())), at4 = (i, j) => [[i, j], [i - 1, j], [i, j - 1], [i - 1, j - 1]].every(c => has.has(c.join())), mix = (a, b, t) => [16, 8, 0].reduce((o, k) => o | Math.round((a >> k & 255) + ((b >> k & 255) - (a >> k & 255)) * t) << k, 0);
    const corner = (i, j) => { const key = i + ',' + j; if (L.has(key)) return L.get(key); const x = i * d, z = j * d; let col = TILE, rough = 0.8; if (at4(i, j)) { const k = [-1, 0, 1].every(a => [-1, 0, 1].every(b => at4(i + a, j + b))) ? 1 : 0.4; /* towards the walls the strips take over */ const n = noise(x * 0.42 + 31, z * 0.42 + 7), f = noise(x * 1.35 + 3, z * 1.35 + 50), wet = max(0, ...DRAINS.map(([a, b]) => 1 - Math.hypot(x - a, z - b) / 1.6)), dark = min(1, max(0, (n - 0.45) * 1.9) + max(0, f - 0.55) * 0.9 + wet * 0.8), pale = max(0, 0.42 - n) * 1.5 + max(0, 0.38 - f) * 0.7; col = mix(mix(TILE, 0x4d3a30, k * min(0.72, dark)), 0xb08a76, k * min(0.55, pale)); rough = 0.8 - 0.25 * wet; }
      G.use(col, { sty: S.tile, seed: 22, rough }); const v = G.v(x, y, z, 0, 1, 0, x, z); L.set(key, v); return v; };
    for (const [i, j] of cell) { const a = corner(i, j), b = corner(i, j + 1), c = corner(i + 1, j + 1), e = corner(i + 1, j); G.t(a, b, c); G.t(a, c, e); }
    const spots = [[-8.35, -8.35, 1.1, 90], [8.3, -8.3, 1.0, 70], [8.35, 7.9, 0.9, 50], [-8.3, 7.9, 1.0, 50], [6.6, -9.4, 0.7, 40], [-6.7, -9.4, 0.8, 50], [5.95, 0.4, 0.5, 30], [0.4, -6.1, 0.6, 30]]; at(q.fine); spots.forEach(([x, z, r, k], i) => strew(q.fine, k, (u, v) => { const a = u * 2 * PI, e = r * v * v, X = x + Math.cos(a) * e, Z = z + Math.sin(a) * e; return inside(P, X, Z) && (abs(X) > B.x + 0.05 || abs(Z) > B.z + 0.05) ? [X, y + 0.006, Z] : null; }, { seed: 60 + i, sty: S.metal, drift: 0.2 }));
  }
  // Four drains in the corners of the terrace: a round grate in a shallow dish.
  function drains() { for (const [x, z] of DRAINS) { G.use(0x3b3a38, { sty: S.metal, rough: 0.55, seed: 3 }); G.lathe(x, z, [[0.15, Y.roof], [0.15, Y.roof + 0.012], [0.125, Y.roof + 0.016]], 20); for (let i = 0; i < 9; i++) { const a = i / 9 * 2 * PI, b = a + 0.42, p = (r, w) => [x + r * Math.cos(w), Y.roof + 0.016, z + r * Math.sin(w)]; G.quad(...p(0.03, a), ...p(0.03, b), ...p(0.125, b), ...p(0.125, a)); G.quad(...p(0.125, a), ...p(0.125, b), ...p(0.03, b), ...p(0.03, a)); } } }
  // A round front: plinth, floor behind it, columns, the underside of the lintel with a ring round every column, three flat windows.
  function bow(r, i) {
    const m = near ? 32 : 8, R = K.R - 0.012, [[x0, z0], [x1, z1]] = K.glass, line = [[-x1, z1], [-x0, z0], [x0, z0], [x1, z1]], back = x => { const t = min(abs(x), x1); return (t < x0 ? z0 : z0 + (z1 - z0) * (t - x0) / (x1 - x0)) - 0.05; };
    concrete('wall', 33 + i); mould(G, round(R, -LEAN, LEAN, m), near ? [[0, Y.under], ...joint(Y.sill - 0.55, 0.004, 0.006), [0, Y.sill - 0.022], [-0.022, Y.sill]] : [[0, Y.under], [0, Y.sill]], { soft: 14 });
    for (const [A, y, up] of [[round(R - (near ? 0.022 : 0), -LEAN, LEAN, m), Y.sill, true], [round(K.R - 0.02, -LEAN - 0.4, LEAN + 0.4, m), Y.soffit, false]]) { concrete('wall', 36 + i, up ? {} : { ao: 0.7 }); for (let k = 0; k < m; k++) { const [a, b] = [A[k], A[k + 1]], za = back(a[0]), zb = back(b[0]); up ? G.quad8(a[0], y, a[1], b[0], y, b[1], b[0], y, zb, a[0], y, za, ...a, ...b, b[0], zb, a[0], za) : G.quad8(a[0], y, za, b[0], y, zb, b[0], y, b[1], a[0], y, a[1], a[0], za, b[0], zb, ...b, ...a); } }
    for (const s of [-1, 1]) K.columns.at.forEach((d, k) => { const [x, z] = polar(K.columns.R, s * d), c = K.columns; concrete('column', 40 + i * 4 + k * 2 + (s > 0)); near ? fluted(G, x, z, [[Y.sill - 0.004, c.r], [Y.soffit + 0.004, c.r]], c.flutes, 0.017, 6) : G.lathe(x, z, [[c.r - 0.01, Y.sill], [c.r - 0.01, Y.soffit]], 8); if (near) { concrete('wall', 36 + i, { ao: 0.75 }); G.lathe(x, z, [[c.r - 0.02, Y.soffit - 0.028], [0.47, Y.soffit - 0.028], [0.485, Y.soffit + 0.002]], 32); } });
    for (let k = 0; k < 3; k++) window3(q, r, line[k], line[k + 1], { doors: i === 1, ajar: near && i === 1 && k === 0, seed: 50 + i * 3 + k });
    if (near && i !== 1) rails(r);
  }
  // Where the plinth is low people could climb in: west and east a railing stands between the columns.
  function rails(r) { const W = q.thin, C = K.columns.at, stops = [-C[1], -C[0], C[0], C[1]], p = (d, y) => { at(G, r); const [x, z] = polar(K.columns.R + 0.1, d); return G.place(x, y, z); }; W.use(0x77756f, 0.9); for (let k = 0; k < 3; k++) { const a = stops[k] + 1.9, b = stops[k + 1] - 1.9, n = 8; for (const [y, t] of [[Y.sill + 0.1, 0.012], [Y.sill + 0.86, 0.018]]) W.seg(...p(a, y), ...p(b, y), t); for (let j = 0; j <= n; j++) { const d = a + (b - a) * j / n, end = j % n === 0; W.seg(...p(d, Y.sill + (end ? 0 : 0.1)), ...p(d, Y.sill + 0.86), end ? 0.016 : 0.008); } } }
}
// Lamps that light the shaft at night: a housing the size of a shoe box in the inner corners at the foot, its glass turned up; two small cameras under the lintel.
export function housings(q) {
  const { fine: F, near } = q; if (!near) return; for (const r of SIDES) for (const s of [-1, 1]) { at(F, r); const x = s * (K.step + 0.3), z = K.half + 0.36, y = 91.17; F.use(0x26313d, { sty: S.metal, rough: 0.45, seed: 2 }); F.box(x - 0.18, y + 0.1, z - 0.13, x + 0.18, y + 0.42, z + 0.05, ''); F.use(0x9aa3a8, { sty: S.pane, rough: 0.12 }); F.quad(x - 0.155, y + 0.13, z + 0.054, x + 0.155, y + 0.13, z + 0.054, x + 0.155, y + 0.395, z + 0.054, x - 0.155, y + 0.395, z + 0.054); F.use(STEEL, { sty: S.metal, rough: 0.5 }); for (const e of [-0.2, 0.2]) F.box(x + e - 0.012, y - 0.06, z - 0.06, x + e + 0.012, y + 0.3, z - 0.02, 'b'); F.box(x - 0.21, y - 0.06, z - 0.09, x + 0.21, y - 0.045, z + 0.01, ''); }
  for (const [r, x] of [[SIDES[0], -K.step - 0.02], [SIDES[1], K.step + 0.02]]) { at(F, r); const s = Math.sign(x), z = (K.out + K.half) / 2 + 0.1; F.use(0xcfccc4, { sty: S.metal, rough: 0.5 }); F.box(min(x, x + s * 0.09), 95.62, z - 0.06, max(x, x + s * 0.09), 95.74, z + 0.06, ''); F.use(0x1b1c1e, { sty: S.pane, rough: 0.08 }); F.lathe(x + s * 0.07, z, [[0, 95.54], [0.035, 95.55], [0.055, 95.585], [0.06, 95.62]], 12, { smooth: true }); }
}
