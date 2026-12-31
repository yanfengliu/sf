// The tower over the gallery: square base, shaft of 24 flutes, crown of eight open bays with the visitors' floor above them, the lantern. Numbers: plan.js.
import { ngon } from '../mesh.js';
import { mould } from '../kit.js';
import { CON, DOOR, S } from './look.js';
import { B, C, Y, polar } from './plan.js';
import { at, fluted, gap, holes, scallops } from './forms.js';
const { PI, sin, cos, tan, sqrt, asin, atan2, abs, max, floor } = Math, RAD = PI / 180, STEP = PI / 4, FLAT = 0xaaa598, eight = r => ngon(0, 0, r / cos(PI / 8), 8, PI / 8);
const use = (G, sty, seed, k = CON, more) => G.use(k, { sty: S[sty], seed, rough: 0.92, ...more });

// Free walls round an eight-sided foot; behind the corners one looks down into wells. East and west a door to the terrace.
export function base({ body: G, near }) {
  const t = B.thick, y0 = Y.roof - 0.08, y1 = Y.base, e = near ? 0.022 : 0, sq = [[-B.x, B.z], [B.x, B.z], [B.x, -B.z], [-B.x, -B.z]], prof = near ? [[0, y0], [0, y1 - e], [-e, y1], [-t + e, y1 - 0.008], [-t, y1 - e], [-t, B.well - 0.05]] : [[0, y0], [0, y1], [-t, y1], [-t, B.well - 0.05]];
  at(G); use(G, 'base', 61); mould(G, sq, prof.slice(near ? 1 : 0), { closed: true });
  if (near) for (const [r, w, z, door] of [[0, B.x, B.z], [PI / 2, B.z, B.x, 1], [PI, B.x, B.z], [-PI / 2, B.z, B.x, 1]]) { at(G, r); use(G, 'base', 61); const h = B.door.half, top = Y.roof + B.door.high; if (!door) { G.wall(-w, z, w, z, y0, y1 - e); continue; }
    gap(G, -w, w, y0, y1 - e, z, [-h, h, Y.roof + 0.1, top], 0.3); G.box(-h - 0.06, y0, z, h + 0.06, Y.roof + 0.1, z + 0.05, 'k'); G.use(DOOR, { sty: S.metal, rough: 0.5, seed: 62 }); gap(G, -h, h, Y.roof + 0.1, top, z - 0.2, [-h + 0.05, h - 0.05, Y.roof + 0.1, top - 0.05], 0.03, { sill: false }); G.quad(-h, Y.roof + 0.1, z - 0.23, h, Y.roof + 0.1, z - 0.23, h, top, z - 0.23, -h, top, z - 0.23, 0, 0, 1, 2); G.use(0x9b968a, { sty: S.metal, rough: 0.35 }); G.box(h - 0.15, Y.roof + 1.02, z - 0.23, h - 0.12, Y.roof + 1.2, z - 0.17, 'k'); }
  // the foot: slanting faces, its top, the floors of the wells
  at(G); use(G, 'base', 63); const w = B.eight * tan(PI / 8), x = B.x - 0.1, z = B.z - 0.1, O = [[-w, z], [w, z], [x, w], [x, -w], [w, -z], [-w, -z], [-x, -w], [-x, w]]; for (let i = 1; i < 8; i += 2) G.wall(...O[i], ...O[(i + 1) % 8], B.well - 0.05, y1 - 0.004); G.cap2(O, y1 - 0.004); use(G, 'base', 64, 0x969185, { ao: 0.7 }); G.cap2(sq.map(([a, b]) => [a * 0.96, b * 0.96]), B.well);
  use(G, 'base', 65); const o = B.plinth, i = B.shaft[0] - B.deep - 0.05; G.lathe(0, 0, near ? [[o, y1 - 0.05], [o, Y.plinth - 0.03], [o - 0.03, Y.plinth], [i, Y.plinth + 0.01]] : [[o, y1 - 0.05], [o, Y.plinth], [i, Y.plinth]], near ? 96 : 32);
}
// Every flute is a strip of its own, so that the ridges stay sharp; at the top they run out under a plain ring.
export function shaft({ high: G, near }) {
  const N = B.flutes, s = near ? 10 : 3, [r0, r1] = B.shaft, e = r1 + 0.03, wide = 2 * PI * 5.2 / N, r = y => r0 + (r1 - r0) * (y - Y.plinth) / (Y.flutes - Y.plinth), cuts = near ? [Y.plinth, 110, 119, Y.flutes] : [Y.plinth, Y.flutes]; at(G); use(G, 'shaft', 71);
  const put = (cuts, more) => fluted(G, 0, 0, cuts.map(y => [y, r(y)]), N, B.deep, s, { wide, ...more }), flute = d => ((floor(d / (360 / N)) % N) + N) % N, cut = near ? [...new Set(B.slits.map(([d]) => flute(d)))] : [], h = 0.5;
  put(cuts, { only: Array.from({ length: N }, (_, i) => i).filter(i => !cut.includes(i)) }); for (const i of cut) { const own = B.slits.filter(([d]) => flute(d) === i).map(q => q[1]); put([...cuts, ...own.flatMap(y => [y - h, y + h])].sort((p, q) => p - q), { only: [i], skip: (k, y) => (k === 4 || k === 5) && own.some(m => abs(y - m) < h) }); }
  for (const [d, y] of near ? B.slits : []) { at(G, d * RAD); const z = r(y) - B.deep * 0.96, w = 0.075, m = 0.1 * wide; use(G, 'shaft', 73); gap(G, -m, m, y - h, y + h, z, [-w, w, y - h + 0.02, y + h - 0.02], 0.26); G.use(0x26282a, { sty: S.pane, rough: 0.12, ao: 0.5 }); G.quad(-w, y - h, z - 0.22, w, y - h, z - 0.22, w, y + h, z - 0.22, -w, y + h, z - 0.22); }
  at(G); if (near) scallops(G, Y.flutes, r1, B.deep, N, s, e, false); use(G, 'shaft', 72);
  G.lathe(0, 0, near ? [[e, Y.flutes], [e, Y.collar - 0.035], [e - 0.03, Y.collar], [4.95, Y.collar + 0.012], [4.93, Y.foot - 0.1], [4.86, Y.foot - 0.05], [4.2, Y.foot - 0.05]] : [[e, Y.flutes], [e, Y.collar], [4.94, Y.collar], [4.94, Y.foot - 0.06], [4.2, Y.foot - 0.06]], near ? 96 : 32);
}
export function crown({ top: G, near }) {
  const seg = near ? 18 : 6, yb = Y.foot - 0.12, mid = 136.6, half = C.half, d = C.bay - C.back, hp = C.pier * tan(PI / 8 - atan2(half, C.bay)), arch = { x: 0, w: C.arch * 2, sill: Y.foot - 0.05, spring: Y.arch - C.arch, rise: C.arch }, tiny = [-1, 0, 1].map(k => ({ x: k * C.slits.step, w: C.slits.half * 2, sill: Y.slit, spring: Y.slitTop - C.slits.half, rise: C.slits.half })), e = near ? 0.025 : 0;
  for (let k = 0; k < 8; k++) { at(G, k * STEP); use(G, 'crown', 81 + k); holes(G, -half, half, yb, mid, C.bay, [arch], d, seg); holes(G, -half, half, mid, Y.rim, C.bay, tiny, d, near ? 10 : 4); // a bay from outside
    use(G, 'crown', 81 + k, CON, { ao: 0.8 }); holes(G, -half - 0.6, half + 0.6, yb, mid, C.back, [arch], 0, seg, true); holes(G, -half - 0.6, half + 0.6, mid, Y.rim - 0.3, C.back, tiny, 0, near ? 10 : 4, true); // and from inside
    use(G, 'crown', 81 + k); const zi = C.back + 0.12; G.quad(-half, Y.rim, C.bay, half, Y.rim, C.bay, half, Y.rim, zi, -half, Y.rim, zi, -half, 0, half, 0.4); G.quad(half, Y.ledge - 0.05, zi, -half, Y.ledge - 0.05, zi, -half, Y.rim, zi, half, Y.rim, zi);
    // the pier to its right, a hand in front of the bays
    at(G, (k + 0.5) * STEP); use(G, 'crown', 91 + k); const z = C.pier, zb = 4.1; mould(G, [[-hp, zb], [-hp, z - e], [-hp + e, z], [hp - e, z], [hp, z - e], [hp, zb]], [[0, yb], [0, Y.rim - e], [-e, Y.rim + 0.004]]); G.quad(-hp + e, Y.rim + 0.004, z - e, hp - e, Y.rim + 0.004, z - e, hp - e, Y.rim + 0.004, zb, -hp + e, Y.rim + 0.004, zb, -hp, 0, hp, 0.7); G.quad(hp, Y.ledge - 0.05, zb, -hp, Y.ledge - 0.05, zb, -hp, Y.rim + 0.004, zb, hp, Y.rim + 0.004, zb);
    lantern(G, k, near); }
  // the floor behind the arches, the visitors' floor and its underside, the ring under the lantern
  at(G); use(G, 'crown', 99, FLAT); G.cap2(eight(C.back), Y.walk); G.cap2(eight(C.back), Y.deck); use(G, 'crown', 98, FLAT, { ao: 0.55 }); G.cap2(eight(C.back), Y.deck - 0.35, false); use(G, 'crown', 97); const m = near ? 64 : 24, r = 3.36; G.lathe(0, 0, [[C.back + 0.3, Y.ledge], [r, Y.ledge], [r, Y.ledge - 0.3]], m); use(G, 'crown', 97, FLAT, { ao: 0.6 }); G.lathe(0, 0, [[r, Y.ledge - 0.3], [C.back + 0.3, Y.ledge - 0.3]], m);
  // the core with a round window towards every bay
  use(G, 'crown', 96, 0xb5b0a4, { ao: 0.72 }); G.lathe(0, 0, [[C.core, Y.walk - 0.05], [C.core, Y.deck - 0.3]], near ? 64 : 24); for (let k = 0; k < 8; k++) { at(G, k * STEP); eye(G, near); balustrade(G, k, near); }
}
function balustrade(G, k, near) {
  const h = C.arch, z = C.rail - 0.13, y0 = Y.foot - 0.06, yr = Y.rail - 0.16; use(G, 'crown', 100 + k); if (!near) { G.use(CON, { sty: S.balusters, seed: 5 }); G.wall(-h, z + 0.1, h, z + 0.1, y0, yr, 0, 0, C.balusters, 1); use(G, 'crown', 100 + k); return void G.box(-h, yr, z - 0.12, h, Y.rail, z + 0.13, 'lr'); }
  G.box(-h, yr, z - 0.12, h, Y.rail - 0.015, z + 0.13, 'lr'); G.quad(-h, Y.rail - 0.015, z + 0.13, h, Y.rail - 0.015, z + 0.13, h, Y.rail, z + 0.115, -h, Y.rail, z + 0.115); G.box(-h, Y.rail - 0.02, z - 0.105, h, Y.rail, z + 0.115, 'lrbf'); G.box(-h, y0, z - 0.12, h, y0 + 0.09, z + 0.13, 'lrb');
  for (let i = 0; i < C.balusters; i++) { const x = (i + 0.5) / C.balusters * 2 * h - h, b = y0 + 0.09, l = yr - b; G.lathe(x, z, [[0.064, b], [0.064, b + l * 0.09], [0.04, b + l * 0.14], [0.068, b + l * 0.36], [0.052, b + l * 0.58], [0.034, b + l * 0.84], [0.06, b + l * 0.9], [0.06, yr]], 10, { smooth: true }); }
}
// A round window in the wall of the core: ring, reveal, a dark pane with a cross of steel.
function eye(G, near) {
  const n = near ? 32 : 12, r = C.core, { y, r: q } = C.eye, wall = x => sqrt(max(0, r * r - x * x)), c = i => [cos(i / n * 2 * PI), sin(i / n * 2 * PI)], z = near ? wall(q) - 0.1 : r + 0.012; G.use(0x23272a, { sty: S.pane, rough: 0.12, seed: 9, ao: 0.7 }); if (!near) { const o = G.v(0, y, z, 0, 0, 1, 0.5, 0.5); for (let i = 0; i <= n; i++) { const [a, b] = c(i); G.v(q * a, y + q * b, z - 0.05 * abs(a) * q, 0, 0, 1, 0.5, 0.5); if (i) G.t(o, o + i, o + i + 1); } return; }
  const disc = G.v(0, y, r + 0.004, 0, 0, 1, 0.5, 0.5); for (let i = 0; i <= n; i++) { const [a, b] = c(i); G.v(q * a, y + q * b, wall(q * a) + 0.004, 0, 0, 1, 0.5, 0.5); if (i) G.t(disc, disc + i, disc + i + 1); }
  use(G, 'crown', 95, 0xb5b0a4, { ao: 0.85 }); for (let i = 0; i < n; i++) { const ring = [[q, 0.0], [q, 0.07], [q + 0.015, 0.085], [q + 0.1, 0.075], [q + 0.115, 0]]; for (let j = 0; j + 1 < ring.length; j++) { const p = (k, [R, o]) => { const [a, b] = c(k); return [R * a, y + R * b, wall(R * a) + o]; }, A = p(i, ring[j]), D = p(i + 1, ring[j]), E = p(i + 1, ring[j + 1]), F = p(i, ring[j + 1]); G.quad(...A, ...F, ...E, ...D, 0, 0, 0.1, 0.1); } } G.use(0x6b6459, { sty: S.metal, rough: 0.5, ao: 0.8 }); G.box(-q, y - 0.018, r - 0.03, q, y + 0.018, r + 0.03, 'k'); G.box(-0.018, y - q, r - 0.03, 0.018, y + q, r + 0.032, 'k');
}
// An eighth of the lantern: a round wall with an arch that widens outwards and reaches down to the ring, and the rib to its right.
function lantern(G, k, near) {
  const L = C.ring, n = near ? 20 : 6, y0 = Y.ledge - 0.02, y1 = Y.top, e = near ? 0.03 : 0, h = 0.64, z = L.rib; at(G, k * STEP); use(G, 'crown', 111 + k);
  const edge = (R, w, spring, rise) => { const m = near ? 16 : 5, a = asin(w / R) / RAD, l = [[-a, y0]]; for (let i = 0; i <= m; i++) { const t = PI * (1 - i / m); l.push([asin(cos(t) * w / R) / RAD, spring + sin(t) * rise]); } l.push([a, y0]); return l; }, O = edge(L.out, L.half, L.spring, L.crown - L.spring), I = edge(L.in, L.inner, 141.3, 0.7);
  const strip = (R, a, ya, b, yb, s) => { const v = [[a, ya], [b, yb], [b, y1 - e], [a, y1 - e]], i = G.n; if (s < 0) v.reverse(); for (const [d, y] of v) { const [x, w] = polar(R, d), [nx, nz] = polar(s, d); G.v(x, y, w, nx, 0, nz, d * RAD * R, y); } G.t(i, i + 1, i + 2); G.t(i, i + 2, i + 3); };
  for (const [R, E, s] of [[L.out, O, 1], [L.in, I, -1]]) { if (s < 0) use(G, 'crown', 111 + k, CON, { ao: 0.85 }); const a = E[0][0], m = near ? 3 : 1; for (let i = 0; i < m; i++) for (const [f, t] of [[-22.5, a], [-a, 22.5]]) strip(R, f + (t - f) * i / m, y0, f + (t - f) * (i + 1) / m, y0, s); for (let i = 1; i + 2 < E.length; i++) strip(R, ...E[i], ...E[i + 1], s); }
  use(G, 'crown', 111 + k); for (let i = 0; i + 1 < O.length; i++) { const p = polar(L.out, O[i][0]), q = polar(L.out, O[i + 1][0]), a = polar(L.in, I[i][0]), b = polar(L.in, I[i + 1][0]); G.quad(a[0], I[i][1], a[1], b[0], I[i + 1][1], b[1], q[0], O[i + 1][1], q[1], p[0], O[i][1], p[1], 0, O[i][1], 0.8, O[i + 1][1] + 0.01); }
  const m = near ? 8 : 3; for (let i = 0; i < m; i++) { const a = -22.5 + 45 * i / m, b = a + 45 / m, f = (R, y, Q, w) => { const p = polar(R, a), q = polar(R, b), c = polar(Q, b), d = polar(Q, a); G.quad(p[0], y, p[1], q[0], y, q[1], c[0], w, c[1], d[0], w, d[1], a * RAD * R, y, b * RAD * R, y + 0.1); }; if (e) f(L.out, y1 - e, L.out - e, y1); f(L.out - e, y1, L.in + e, y1); if (e) f(L.in + e, y1, L.in, y1 - e); }
  at(G, (k + 0.5) * STEP); use(G, 'crown', 121 + k); mould(G, [[-h, L.out - 0.15], [-h, z - e], [-h + e, z], [h - e, z], [h, z - e], [h, L.out - 0.15]], [[0, y0], [0, Y.rib - e], [-e, Y.rib]]); G.quad(-h + e, Y.rib, z - e, h - e, Y.rib, z - e, h - e, Y.rib + 0.03, L.out - 0.15, -h + e, Y.rib + 0.03, L.out - 0.15, -h, 0, h, 0.3);
}
