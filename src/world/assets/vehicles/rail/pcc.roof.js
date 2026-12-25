// What stands on the roof of the PCC car: two walkways of tarred planks on wooden feet, the bases of both trolley poles, hook stands on glazed insulators, the shroud of the ventilators, the front pole hooked down and its rope.
// Lengths from the line scan of car 1058, positions across the roof from car 1053.
import { PI, cos, sin, abs, lerp, add, span, table, bend, weave, round3, unit, rivets, brick, hose } from './shape.js';
import { LOOK as F } from './look.js';

const PLANK = { color: '#24272a', kind: 'PLAIN', rough: 0.8 }, FOOT = { color: '#6d5a30', kind: 'PLAIN', rough: 0.9 }, GLAZE = { color: '#7c1f19', kind: 'PLAIN', rough: 0.18 }, OCHRE = { color: '#8f7330', kind: 'PAINT' }, SPRING = { color: '#3a2a20', kind: 'PLAIN', rough: 0.7, metal: 0.2 }, POLE = { color: '#1d2022', kind: 'PLAIN', rough: 0.45, metal: 0.3 }, WHITE = { color: '#b9b9b2', kind: 'PLAIN', rough: 0.5 }, BARE = { color: '#7a6443', kind: 'PLAIN', rough: 0.55, metal: 0.5 }, MESH = { color: '#4b4a44', kind: 'PLAIN', rough: 0.8, metal: 0.2 }, ROPE = { color: '#c9c5b6', kind: 'PLAIN', rough: 0.95 };

// The trolley pole: pivot at the origin, running along +z. Cradle and springs, white and black tube, the shoe in its harp.
export const POLELEN = 4.4;
export function pole(m, q, { rope = null, sleeve = false } = {}) {
  const n = q ? 4 : 8; m.use(WHITE); m.rod([0, 0, 0.5], [0, 0, 1.3], 0.0195, n); m.use(POLE); m.rod([0, 0, 1.3], [0, 0, 3.63], 0.0185, n, { r2: 0.0145 }); m.use(BARE); m.rod([0, 0, 3.63], [0, 0, 4.1], 0.0145, n, { r2: 0.0125 }); if (sleeve && !q) { m.use(F.dull); m.rod([0, 0, 1.64], [0, 0, 2.08], 0.027, 8, { caps: true }); }
  m.use(SPRING); if (q) { m.box(0.17, 0.08, 0.5, { at: [0, 0.02, 0.24] }); m.box(0.05, 0.09, 0.2, { at: [0, 0.02, 4.24] }); if (rope && q < 2) { m.use(ROPE); m.tube(rope, 0.006, 3); } return m; }
  for (const x of [-0.075, 0.075]) { const k = 9, P = [[0.012, 0]]; for (let i = 0; i <= k; i++) { const z = 0.07 + i * 0.043; P.push([i % 2 ? 0.046 : 0.037, z]); } P.push([0.012, 0.5]); round3(m, [x, 0.062, 0], [0, 0, 1], [...P].reverse(), 6); m.use(F.iron); m.rod([x, 0.062, -0.02], [x, 0.05, 0.58], 0.009, 5, { caps: true }); m.use(SPRING); }
  m.use(F.iron); for (const x of [-0.03, 0.03]) m.box(0.012, 0.05, 0.56, { at: [x, -0.004, 0.27] }); m.box(0.2, 0.03, 0.03, { at: [0, 0.052, 0.56] }); brick(m, 0.07, 0.075, 0.07, { at: [0, 0.01, 0.55], bevel: 0.012 }); m.box(0.075, 0.06, 0.05, { at: [0, 0, 0.36] }); m.rod([-0.1, 0.02, 0], [0.1, 0.02, 0], 0.024, 8, { caps: true });
  // harp and shoe
  m.use(F.iron); m.rod([0, 0, 4.08], [0, 0.01, 4.2], 0.02, 6, { r2: 0.026, caps: true }); for (const x of [-0.022, 0.022]) { m.tube([[x * 0.6, 0.0, 4.17], [x, 0.035, 4.23], [x, 0.075, 4.31]], 0.011, 5); hose(m, [[x * 0.6, -0.01, 4.18], [x, -0.055, 4.27], [x, 0.0, 4.36], [x, 0.06, 4.35]], 0.009, 5); } m.use(BARE); brick(m, 0.034, 0.05, 0.16, { at: [0, 0.088, 4.31], bevel: 0.01 }); m.use(F.steel); m.rod([0, -0.07, 4.28], [0, -0.1, 4.28], 0.01, 5);
  if (rope) { m.use(ROPE); m.tube(rope, 0.0045, 3); } return m;
}

// Glazed insulator standing at a point
const pot = (m, x, y, z, q) => { m.use(GLAZE); round3(m, [x, y, z], [0, 1, 0], q ? [[0.05, 0.02], [0.06, 0.05], [0, 0.085]] : [[0.036, 0], [0.036, 0.028], [0.066, 0.046], [0.052, 0.07], [0, 0.08]], q ? 6 : 9); if (!q) { m.use(F.iron); m.box(0.03, 0.025, 0.03, { at: [x, y + 0.088, z] }); } };
const TOPS = 3.196;
function walkway(m, z0, z1, feet, q) {
  for (const s of [-1, 1]) { m.use(PLANK); brick(m, 0.186, 0.036, z1 - z0, { at: [s * 0.179, TOPS - 0.018, (z0 + z1) / 2], bevel: q ? 0 : 0.005 }); if (q) continue; for (const z of feet) { m.use(FOOT); m.box(0.17, 0.062, 0.062, { at: [s * 0.18, TOPS - 0.066, z] }); m.use(F.roof); m.box(0.2, 0.012, 0.13, { at: [s * 0.18, 3.103 - 0.008, z - 0.02] }); } m.use(F.dull); m.rod([s * 0.045, 3.148, z0 + 0.04], [s * 0.045, 3.148, z1 - 0.04], 0.013, 5); }
}
const ring = (m, x, z) => { m.use(F.yellow); m.tube(span(0, PI, 7).map(a => [x, TOPS - 0.004 + sin(a) * 0.062, z + cos(a) * 0.048]), 0.007, 5); };
// Two flat bars from the insulators up to the hook that holds the pole
function stand(m, z, top, q) {
  for (const s of [-1, 1]) { pot(m, s * 0.172, TOPS, z, q); m.use(WHITE); const P = [[s * 0.2, TOPS + 0.098, z], [s * 0.145, TOPS + 0.1, z], [s * 0.028, top - 0.05, z], [s * 0.026, top, z]]; if (q) m.rod(P[1], P[2], 0.014, 4); else m.tube(bend(P, 0.03, 2), 0.014, 5, { up: [0, 0, 1] }); }
  if (q) return; m.use(F.steel); hose(m, bend([[0.03, top - 0.04, z], [0.034, top + 0.03, z], [0, top + 0.055, z], [-0.036, top + 0.03, z], [-0.05, top + 0.05, z]], 0.02, 3), 0.009, 5); brick(m, 0.07, 0.03, 0.05, { at: [0, top - 0.045, z], bevel: 0.006 });
}

// Shroud over the ventilators: rounded nose, straight middle, a tail that runs down to the roof. a = 0 at the right foot … PI at the left one.
const HIGH = table([[-0.273, 0.03], [-0.258, 0.07], [-0.224, 0.16], [-0.175, 0.208], [-0.111, 0.25], [-0.043, 0.28], [0.045, 0.294], [0.1, 0.299], [1.57, 0.298], [2.1, 0.295], [2.6, 0.287], [2.79, 0.27], [2.99, 0.228], [3.14, 0.184], [3.28, 0.13], [3.353, 0.085]]), WIDE = table([[-0.273, 0.3], [-0.258, 0.39], [-0.224, 0.465], [-0.175, 0.52], [-0.111, 0.562], [-0.043, 0.592], [0.045, 0.612], [0.1, 0.618], [1.57, 0.618], [2.4, 0.61], [3.0, 0.57], [3.353, 0.5]]), pw = (v, p) => Math.sign(v) * abs(v) ** p, hood = (z, a) => [WIDE(z) * pw(cos(a), 0.52), 3.13 + HIGH(z) * pw(sin(a), 0.6), z];
function shroud(m, q) {
  const Z = q ? [-0.273, -0.2, -0.05, 0.1, 2.4, 3.0, 3.353] : [-0.273, -0.262, -0.24, -0.2, -0.15, -0.09, -0.02, 0.085, 0.8, 1.57, 2.2, 2.6, 2.8, 3.0, 3.16, 3.28, 3.353], A = q ? span(0, PI, 7) : [0, 0.12, 0.3, 0.5, 0.72, 0.95, 1.22, PI / 2].flatMap(a => (a < 1.5 ? [a] : [a])).concat([1.22, 0.95, 0.72, 0.5, 0.3, 0.12, 0].map(a => PI - a)); m.use(F.roof); weave(m, Z.map(z => A.map(a => hood(z, a))), { out: p => [p[0], p[1] - 3.1, 0] });
  for (const [z, s] of [[-0.273, -1], [3.353, 1]]) { const R = A.map(a => hood(z, a)); const o = m.vert([0, 3.13, z], [0, 0, s]), id = R.map(p => m.vert(p, [0, 0, s])); for (let i = 0; i < id.length - 1; i++) if (s > 0) m.face(o, id[i], id[i + 1]); else m.face(o, id[i + 1], id[i]); }
  // gratings: at the corners of the nose and on both sides farther back
  const grate = (z0, z1, a0, a1, k, w) => { m.use(MESH); const f = (z, a) => { const p = hood(z, a), n = unit([p[0], (p[1] - 3.13) * 1.6, z < 0 ? -0.35 * (0.05 - z) / 0.3 : 0]); return add(p, n, 0.004); }; weave(m, span(a0, a1, 3).map(a => span(z0, z1, k).map(z => f(z, w > 0 ? a : PI - a))), { out: p => [p[0], 0.4, 0] }); };
  for (const w of [1, -1]) { grate(-0.215, 0.03, 0.2, 0.86, q ? 2 : 5, w); grate(1.13, 1.505, 0.2, 0.86, 1, w); } if (q) return;
  m.use(OCHRE); for (const w of [1, -1]) m.box(0.03, 0.035, 1.47, { at: [w * 0.625, 3.112, 0.805] }); m.use(F.gap); for (const z of [0.085, 1.572]) { const P = A.map(a => hood(z, a)); for (let i = 0; i < P.length - 1; i++) { const n = unit([P[i][0] + P[i + 1][0], (P[i][1] + P[i + 1][1]) - 6.4, 0]); const p = add(P[i], n, 0.0015), r = add(P[i + 1], n, 0.0015); m.quad(add(p, [0, 0, 1], 0.002), add(p, [0, 0, 1], -0.002), add(r, [0, 0, 1], -0.002), add(r, [0, 0, 1], 0.002), n); } }
  m.use(F.steel); rivets(m, [0.1, 1.587].flatMap(z => [0.2, 0.45, 0.7, 1.0, 1.4].flatMap(a => [a, PI - a]).map(a => { const p = hood(z, a); return [p, unit([p[0], (p[1] - 3.2) * 2, 0])]; })), 0.008, 0.004, 4);
  m.use(F.roof); brick(m, 0.3, 0.012, 0.52, { at: [0, 3.428, 1.93], bevel: 0.004 }); m.use(F.iron); brick(m, 0.1, 0.05, 0.08, { at: [0, 3.45, 2.26], bevel: 0.01 }); m.rod([0.05, 3.46, 2.26], [0.12, 3.44, 2.36], 0.008, 4);
}

export function gear(m, q) {
  walkway(m, -5.145, -1.327, [-5.046, -4.331, -3.606, -2.89, -2.165, -1.44], q); walkway(m, 3.36, 5.084, [3.535, 4.26, 4.995], q); shroud(m, q);
  stand(m, -4.85, 3.475, q); stand(m, 4.8, 3.5, q); if (!q) { ring(m, -0.2, -4.164); ring(m, 0.2, 4.09); m.use(F.dull); m.rod([0, 3.15, -1.36], [0, 3.15, -0.25], 0.014, 5); m.rod([0, 3.15, -0.8], [0, 3.15, -0.72], 0.02, 6, { caps: true }); }
  // base of the front pole on four insulators
  for (const z of [-3.287, -2.7]) for (const x of [-0.165, 0.165]) if (!q) pot(m, x, TOPS, z, q); m.use(PLANK); brick(m, 0.42, 0.06, 0.53, { at: [0, 3.298, -3.0], bevel: q ? 0 : 0.006 }); m.use(F.iron); const base = (y, z) => { m.cyl(0.1, 0.09, 0.03, q ? 6 : 14, { at: [0, y, z] }); if (q) return; for (const x of [-0.05, 0.05]) brick(m, 0.022, 0.1, 0.09, { at: [x, y + 0.075, z], bevel: 0.008 }); brick(m, 0.3, 0.022, 0.05, { at: [0, y + 0.02, z + 0.02], bevel: 0.005 }); };
  base(3.328, -2.97); if (!q) { m.use(F.dull); m.tube(bend([[0.12, 3.29, -2.78], [0.14, 3.21, -2.76], [0.1, 3.16, -2.7]], 0.03, 2), 0.014, 5); } m.use(F.iron); base(3.418, 2.72);
  // the front pole lies in its hook, its rope is tied down at the front
  m.at({ p: [0, 3.44, -2.97], r: [-0.0145, PI, 0] }, () => pole(m, q, { sleeve: true })); if (!q) { m.use(ROPE); m.tube([[0, 3.41, -7.25], [-0.45, 2.93, -7.08], [-0.95, 2.36, -6.85]], 0.0045, 3); m.tube([[-0.95, 2.36, -6.85], [-0.985, 1.64, -6.86]], 0.0045, 3); m.tube([[-0.985, 1.64, -6.86], [-0.6, 1.52, -7.12], [-0.1, 1.5, -7.235]], 0.0045, 3); m.use(F.steel); for (const y of [2.36, 1.64]) brick(m, 0.03, 0.05, 0.03, { at: [y > 2 ? -0.952 : -0.985, y, y > 2 ? -6.84 : -6.85], bevel: 0.004 }); }
  return m;
}
export const PIVOT = [0, 3.52, 2.72];
// The rope of the raised pole hangs from the shoe to the cover of the bell at the back; these are its points in the frame of the pole when that stands as in the facts
export const ROPEUP = [[0, -0.02, 4.2], [0.016, -1.93, 3.5], [0.03, -3.83, 2.7]];
void lerp;
