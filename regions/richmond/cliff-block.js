import { STY } from '../../src/world/assets/landmarks/styles.js';
import { dentils, letters, line, mould, pane, pierce } from '../../src/world/assets/landmarks/kit.js';
import { BLOCK, C, CH, LONG, SHORT, Y, flip } from './cliff-plan.js';

// The Cliff House, its old block of 1909, as it was restored in 2004: three storeys towards the sea, one towards the street; niches between pilasters, sash windows, two string courses, a cornice with dentils, the letters on the roof.
const { PI } = Math, SIDE = { s: g => CH(g, 0, 14, 0), e: g => CH(g, 14, 0, PI / 2), n: g => CH(g, 0, -12, PI), w: g => CH(g, -7.15, 0, -PI / 2) }; // x runs along the wall from left to right, z out of it
const DOORS = [3, 7], KEY = 5; // bays with doors to the terrace, the bay with the door to the south deck

// What stands in every bay: [middle, upper storey, middle storey, lowest storey]: w window, b blank panel, d door
const BAYS = {
  w: LONG.map((v, i) => [v, 'w', DOORS.includes(i) ? 'd' : 'w', i > 8 ? 'w' : '']), s: SHORT.map((u, i) => [u, i < 6 ? 'w' : 'b', i < KEY ? 'w' : i === KEY ? 'd' : i < 8 ? 'b' : '', ['w', 'b', 'w', 'p'][i] ?? '']),
  e: LONG.map((v, i) => [-v, i > 8 ? 'w' : 'b', '', '']).reverse(), n: [],
}, SPAN = { w: [-12, 14], s: [-7.15, 14], e: [-14, 12], n: [-14, 7.15] };

function front(G, F, side) {
  const [x0, x1] = SPAN[side], bays = BAYS[side], wall = () => G.use(C.wall, { sty: STY.paint, rough: 0.82 }); let seed = side.charCodeAt(0) * 7; SIDE[side](G); if (F) SIDE[side](F);
  const sash = back => (g, o, z) => { pane(STY.chSash, C.trim, { seed: seed++ & 255, rough: 0.7 })(g, o, z); back?.(g, o, z); wall(); };
  const ledge = (o, z, w, t) => { if (!F) return; F.use(C.trim, { sty: STY.paint, rough: 0.8 }); F.box(o.x - o.w / 2 - w, o.sill - t, z, o.x + o.w / 2 + w, o.sill, z + 0.07, 'k'); };
  const bars = (o, z) => { if (!F) return; F.use(C.trim, { sty: STY.paint, rough: 0.7 }); const l = o.x - o.w / 2, r = o.x + o.w / 2, m = o.sill + (o.spring - o.sill) * 0.47; F.box(l, o.sill, z, l + 0.06, o.spring, z + 0.05, 'k'); F.box(r - 0.06, o.sill, z, r, o.spring, z + 0.05, 'k'); F.box(l + 0.06, o.spring - 0.06, z, r - 0.06, o.spring, z + 0.05, 'k'); F.box(l + 0.06, o.sill, z, r - 0.06, o.sill + 0.08, z + 0.05, 'k'); F.box(l + 0.06, m - 0.03, z, r - 0.06, m + 0.03, z + 0.07, 'k'); };
  const surround = o => { if (!F) return; F.use(C.trim, { sty: STY.paint, rough: 0.8 }); const l = o.x - o.w / 2, r = o.x + o.w / 2; F.box(l - 0.11, o.sill, 0, l, o.spring + 0.11, 0.045, 'k'); F.box(r, o.sill, 0, r + 0.11, o.spring + 0.11, 0.045, 'k'); F.box(l, o.spring, 0, r, o.spring + 0.11, 0.045, 'k'); ledge(o, 0, 0.14, 0.1); };
  // upper storey: niches between pilasters
  const niche = (x, kind) => ({ x, w: 1.64, sill: Y.niche[0], spring: Y.niche[1], depth: 0.14, back: (g, o, z) => {
    g.use(C.panel, { sty: STY.paint, rough: 0.84 }); const l = o.x - 0.82, r = o.x + 0.82, w = { x: o.x, w: 1.28, sill: Y.up[0], spring: Y.up[1], depth: 0.13, back: sash((a, q, zz) => bars(q, zz)) }; pierce(g, l, r, o.sill, o.spring, z, kind === 'w' ? [w] : []); if (kind === 'w') ledge(w, z, 0.05, 0.09); wall();
    if (F) { F.use(C.trim, { sty: STY.paint, rough: 0.8 }); for (const [a, b, c, d] of [[l, o.sill, l + 0.055, o.spring], [r - 0.055, o.sill, r, o.spring], [l + 0.055, o.spring - 0.055, r - 0.055, o.spring], [l + 0.055, o.sill, r - 0.055, o.sill + 0.055]]) F.box(a, b, z, c, d, z + 0.06, 'k'); } } });
  wall(); pierce(G, x0, x1, side === 'e' ? 24.4 : 25.6, Y.cornice + 0.1, 0, bays.filter(b => b[1]).map(b => niche(b[0], b[1]))); if (side === 'e') return;
  // middle storey
  const blank = (x, w, a, b) => ({ x, w, sill: a, spring: b, depth: 0.09, back: (g, o, z) => { g.use(C.panel, { sty: STY.paint, rough: 0.84 }); g.quad(o.x - w / 2, a, z, o.x + w / 2, a, z, o.x + w / 2, b, z, o.x - w / 2, b, z); wall(); } });
  const mid = ([x, , k]) => { if (k === 'b') return blank(x, 1.36, ...Y.mid); const o = { x, w: k === 'd' ? 1.2 : 1.36, sill: k === 'd' ? 21.34 : Y.mid[0], spring: Y.mid[1], depth: 0.16, back: sash((g, q, z) => bars(q, z)) }; surround(o); return o; };
  wall(); pierce(G, x0, x1, 21.3, 25.6, 0, bays.filter(b => b[2]).map(mid));
  const low = ([x, , , k]) => { if (k === 'b') return blank(x, 1.32, ...Y.low); if (k === 'p') return blank(x, 0.98, 17.66, 19.9); const o = { x, w: 1.32, sill: Y.low[0], spring: Y.low[1], depth: 0.14, back: sash((g, q, z) => bars(q, z)) }; surround(o); return o; };
  wall(); pierce(G, x0, x1, Y.foot, 21.3, 0, bays.filter(b => b[3]).map(low));
}

const RIM = [[0, Y.cornice], [0.05, 30.64], [0.05, 30.88], [0.1, 30.9], [0.1, 31.07], [0.22, 31.1], [0.32, 31.22], [0.52, 31.33], [0.58, 31.38], [0.58, 31.5], [0.2, 31.62], [0, 31.68], [0, 32.3]];
export function block(ctx, near) {
  const G = ctx.geo(), F = near ? ctx.geo() : null, D = near ? ctx.geo() : null; for (const s of ['s', 'e', 'n', 'w']) front(G, F, s);
  CH(G); G.use(C.trim, { sty: STY.paint, rough: 0.8 }); mould(G, BLOCK, RIM, { closed: true });
  // string courses; the lower one stops at the doors
  const S2 = [[0, 25.08], [0.08, 25.13], [0.08, 25.3], [0.34, 25.42], [0.48, 25.48], [0.48, 25.6], [0.28, 25.7], [0, 25.95]], S1 = [[0, 21.28], [0.08, 21.31], [0.08, 21.38], [0.4, 21.46], [0.46, 21.5], [0.46, 21.6], [0.26, 21.7], [0, 21.88]], pick = S => near ? S : S.filter((_, i) => [0, 1, 4, 5, 7].includes(i));
  mould(G, [[-4.6, -12], [-7.15, -12], [-7.15, 14], [14, 14], [14, -12], [9.9, -12]], pick(S2), { caps: true }); const [a, b] = DOORS.map(i => LONG[i]), k = SHORT[KEY]; for (const L of [[[-4.6, -12], [-7.15, -12], [-7.15, a - 0.74]], [[-7.15, a + 0.74], [-7.15, b - 0.74]], [[-7.15, b + 0.74], [-7.15, 14], [k - 0.74, 14]], [[k + 0.74, 14], [14, 14]]]) mould(G, L, pick(S1), { caps: true });
  // roof
  G.use(C.coping, { sty: STY.metal, rough: 0.6 }); mould(G, BLOCK, [[0, 32.28], [0.05, 32.3], [0.05, 32.45], [-0.27, 32.47], [-0.27, 32.36]], { closed: true }); const In = [[-6.9, 13.75], [13.75, 13.75], [13.75, -11.75], [-6.9, -11.75]]; G.use(C.wall, { sty: STY.paint, rough: 0.85 }); line(G, flip(In), 31.0, 32.4, true);
  G.use(C.roof, { sty: STY.roof, rough: 0.95 }); const [p, q, r, s] = In; G.quad(p[0], Y.roof, p[1], q[0], 31.75, q[1], r[0], 31.75, r[1], s[0], Y.roof, s[1], ...p, ...r);
  for (const [u, v, rr, h] of [[3.9, -4, 0.68, 1.35], [3.9, 1.7, 0.68, 1.35], [8.2, -1.5, 0.82, 1.3], [10.6, -3.4, 0.76, 1], [8.2, -3.5, 0.56, 1], [9.8, -1.7, 0.5, 1], [10.8, -0.8, 0.45, 0.85], [6.5, 5, 0.38, 0.7]]) { const y = Y.roof + (u + 7) * 0.0215, n = near ? 12 : 6; G.use(0xa3a49d, { sty: STY.metal, rough: 0.55 }); if (near) { G.lathe(u, v, [[rr * 0.62, y - 0.1], [rr * 0.62, y + h * 0.5]], n); G.lathe(u, v, [[rr, y + h * 0.46], [rr, y + h * 0.56], [rr * 0.7, y + h * 0.9], [0, y + h]], n, { smooth: true }); G.lathe(u, v, [[rr * 0.62, y + h * 0.48], [rr, y + h * 0.46]], n); } else G.lathe(u, v, [[rr * 0.8, y - 0.1], [rr * 0.9, y + h * 0.5], [0, y + h]], n); }
  G.use(0xb9b6ab, { sty: STY.paint, rough: 0.8 }); G.box(9.6, 31.5, -10.9, 11.6, 32.55, -9);
  // the letters, facing the street
  const L = ctx.geo(), text = (y, z, h, o) => { CH(L, 13.05, 0, PI / 2); letters(L, 'CLIFF HOUSE', 0.15, y, z, h, { wide: 10.7 / 9.6, ...o }); }; L.use(C.edge, { sty: STY.smooth, rough: 0.6 }); text(32.77, 0, 1.17, { t: 0.21, d: near ? 0.2 : 0.1, back: true }); if (near) { L.use(C.letter, { sty: STY.paint, rough: 0.7, ex: 62 }); text(32.795, 0.008, 1.12, { t: 0.165, d: 0 }); }
  ctx.put('block', G); ctx.put('letters', L, near ? {} : {});
  if (!near) return;
  // dentils, in the two pieces one can see at a time
  D.use(C.trim, { sty: STY.paint, rough: 0.8 }); CH(D); const O = [[-7.25, 14.1], [14.1, 14.1], [14.1, -12.1], [-7.25, -12.1]]; dentils(D, [O[3], O[0], O[1], O[2], O[3]], 30.92, 0.09, 0.13, 0.075, 0.08); ctx.put('sashes and sills', F, { feature: 0.055 }); ctx.put('dentils', D, { feature: 0.09 });
  const W = ctx.thin(), w = (u, y, v) => CH.w(u, y, v); W.use(C.edge); W.path([w(12.94, 32.74, -5.5), w(12.94, 32.74, 5.2)], 0.035); for (let i = 0; i < 12; i++) { const v = -5.3 + i * 0.945; W.seg(...w(12.94, 31.7, v), ...w(12.94, 33.6, v), 0.024); W.seg(...w(12.0, 31.7, v), ...w(12.92, 33.1, v), 0.018); }
  W.use(0xb9bab4); W.seg(...w(-3.9, 31.3, 12.2), ...w(-3.9, 34.4, 12.2), 0.045); W.seg(...w(-3.9, 34.4, 12.2), ...w(-3.4, 34.4, 12.2), 0.03); W.seg(...w(-5, 31.3, 12.9), ...w(-5, 33.8, 12.9), 0.03); ctx.wires('posts of the letters, masts', W, { round: true });
  const K = ctx.geo(); CH(K, -3.4, 12.2); K.use(0xe2e0d8, { sty: STY.smooth, rough: 0.4 }); K.lathe(0, 0, [[0, 33.95], [0.1, 34.02], [0.13, 34.15], [0.13, 34.4], [0, 34.44]], 10, { smooth: true }); ctx.put('camera on its mast', K, { feature: 0.12 });
}
