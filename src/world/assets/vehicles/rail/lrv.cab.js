// The operator's cab of the LRV4 as it shows through the glass: rear wall with door and black cabinet, seat, desk, monitors on arms, sun blind, box with the number of the run, trim along the side windows. It stays dark at night.
import { K, Y, cab, glass, winTop, winLow, flank } from './lrv.shape.js';
import { PI, span, lerp, weave, round3, brick, surf, roundPoly, bend, max } from './shape.js';
import { C } from './lrv.look.js';
const F0 = 0.95, BACK = -2.47;
export function cabin(m, q) {
  const Z = [0, 0, -1], sheetz = (x0, x1, y0, y1, z = BACK) => m.quad([x1, y0, z], [x0, y0, z], [x0, y1, z], [x1, y1, z], Z);
  m.use(C.wall); sheetz(0.4, 1.24, F0, 2.95); sheetz(-0.42, 0.0, F0, 2.95); sheetz(-1.24, -0.86, F0, 2.95); m.use(C.black); sheetz(0.0, 0.4, F0, 2.95); sheetz(-0.86, -0.42, F0, 2.95, BACK - 0.02); m.use(C.floor); m.quad([-1.2, F0, BACK], [1.2, F0, BACK], [0.76, F0, -3.45], [-0.76, F0, -3.45], [0, 1, 0]);
  m.use(C.ceiling); m.quad([1.25, 2.86, BACK], [-1.25, 2.86, BACK], [-0.86, 2.72, -3.36], [0.86, 2.72, -3.36], [0, -1, 0]);
  // desk: a slanted top under the windscreen that turns down in front of the operator
  const front = x => glass(x, 1.5)[2] + 0.05, X = q ? [0.7, 0, -0.7] : [0.7, 0.36, 0, -0.36, -0.7]; m.use(C.desk); weave(m, X.map(x => [[x, 1.44, front(x)], [x * 1.04, 1.5, front(x) + 0.2], [x * 1.1, 1.47, -3.06], [x * 1.12, 1.36, -3.0], [x * 1.12, F0, -3.02]]), { out: [0, 1, 0.4] });
  m.mirrorX((m, s) => { m.use(C.wall); const R = q ? [0.1, 0.95] : [0.08, 0.4, 0.7, 0.98]; weave(m, [R.map(t => { const p = flank(t, winLow(t) - 0.03); return [p[0] - 0.07, p[1] + 0.03, p[2]]; }), R.map(t => { const p = flank(t, 1.0); return [p[0] - 0.09, F0, p[2]]; })], { out: [-1, 0, 0] }); // side walls below the windows
    m.use(C.trim); weave(m, [[-2.6, -2.5], [-2.73, -2.62]].map(([a, b]) => [1.44, 2.1, 2.8].map((y, i) => { const z = lerp(a - 0.05, a + 0.045, i / 2); return [cab(z, y)[0] - 0.05, y, z]; })).concat([[1.44, 2.1, 2.8].map((y, i) => { const z = lerp(-2.76, -2.66, i / 2); return [cab(z, y)[0] - 0.16, y, z]; })]), { out: [0.8, 0, -0.6] }); void s; });
  if (q) { m.use(C.seat); m.box(0.46, 0.75, 0.12, { at: [0, 1.75, -2.72] }); m.use(C.blind); m.quad([0.62, 2.38, -3.36], [-0.62, 2.38, -3.36], [-0.62, 2.64, -3.3], [0.62, 2.64, -3.3], Z); return m; }
  m.use(C.steel); for (const x of [-0.53, -0.71]) m.box(0.025, 1.75, 0.02, { at: [x, 1.98, BACK - 0.03] }); m.use(C.steel); m.box(0.02, 1.9, 0.02, { at: [0.0, 1.95, BACK - 0.012] });
  // seat with headrest
  m.use(C.seat); brick(m, 0.48, 0.13, 0.46, { at: [0, 1.36, -2.86], bevel: 0.04 }); brick(m, 0.46, 0.56, 0.12, { at: [0, 1.69, -2.63], bevel: 0.045 }); brick(m, 0.3, 0.17, 0.09, { at: [0, 2.06, -2.62], bevel: 0.035 }); m.use(C.dark); m.cyl(0.05, 0.07, 0.36, 7, { at: [0, F0, -2.84], caps: false }); for (const s of [-1, 1]) m.box(0.06, 0.05, 0.3, { at: [s * 0.28, 1.58, -2.82] });
  // blind with its roller, camera dome, black panel round the lamps of the desk, levers
  m.use(C.blind); for (const [d, s] of [[0, 1], [0.004, -1]]) { const a = [0.62, 2.37, -3.375 + d], b = [-0.62, 2.37, -3.375 + d], c = [-0.62, 2.62, -3.33 + d], e = [0.62, 2.62, -3.33 + d]; if (s > 0) m.quad(a, b, c, e, Z); else m.quad(b, a, e, c, [0, 0, 1]); } m.rod([-0.64, 2.36, -3.375], [0.64, 2.36, -3.375], 0.012, 5); m.rod([-0.66, 2.635, -3.32], [0.66, 2.635, -3.32], 0.028, 7); m.use(C.trim); round3(m, [0, 2.63, -3.42], [0, -1, 0], [[0.05, 0], [0.048, 0.014], [0.034, 0.018]], 9); m.use(C.black); round3(m, [0, 2.616, -3.42], [0, -1, 0], [[0.034, 0], [0.024, 0.02], [0, 0.03]], 8);
  m.use(C.dark); m.at({ p: [-0.12, 1.545, -3.2], r: [-0.5, 0, 0] }, () => { m.box(0.5, 0.02, 0.2); m.use(C.steel); for (let i = 0; i < 4; i++) m.box(0.03, 0.012, 0.03, { at: [-0.18 + i * 0.12, 0.014, 0.02] }); }); m.use(C.dark); m.rod([-0.42, 1.48, -3.12], [-0.42, 1.62, -3.1], 0.014, 5); m.at({ p: [-0.42, 1.62, -3.1] }, () => m.sphere(0.028, 6, 4)); m.tube(bend([[-0.3, 1.5, -3.3], [-0.31, 1.85, -3.26], [-0.28, 2.04, -3.16]], 0.1, 2), 0.006, 4);
  for (const [x, y, z, w, h, a] of [[0.5, 2.23, -3.02, 0.2, 0.3, 0.5], [0.5, 1.83, -3.1, 0.13, 0.22, 0.5], [-0.6, 1.76, -3.12, 0.16, 0.2, -0.45]]) m.at({ p: [x, y, z], r: [0, a, 0] }, () => { m.use(C.dark); brick(m, w, h, 0.04, { bevel: 0.01 }); m.rod([0, -h / 2, 0], [0, -h / 2 - 0.12, 0.02], 0.012, 5); });
  // number of the run behind the glass, lamps like those of the sign
  m.use(C.dark); brick(m, 0.3, 0.19, 0.08, { at: [0.412, 1.56, -3.572], bevel: 0.012 }); m.use({ color: '#ffac33', rough: 0.35, kind: 'SCREEN', aux: 1 }); surf(m, (x, y) => [x, y, -3.6135], [0.53, 0.29], [1.52, 1.605]);
  m.use(C.sun); m.tri([0.735, 1.92, -3.5], [0.66, 1.92, -3.5], [0.6975, 1.985, -3.485], Z); return m;
}
export const PARTS = { cabin: (m, q) => cabin(m, q) };
void K; void Y; void PI; void span; void winTop; void roundPoly; void max;
