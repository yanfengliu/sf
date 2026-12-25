// Trucks and wheels of the railcars. A truck is drawn about its middle: rail tops at y = 0, front towards -z.
import { PI, sin, cos, add, span, lerp, round3, rivets, brick, bend, weave, abs, hose } from './shape.js';
import { LOOK as F } from './look.js';

// Wheel with a flange, its axle along x and its face towards +x; the tread touches the rail at x = 0. `face`: 'disc' flat steel (PCC), 'spoke' (Milan), 'web' dished (S200)
export function wheel(m, q, { r = 0.33, hub = 0.066, face = 'disc', w = 0.055, bolts = 6, paint = F.under, flange = 0.026, round = 24 } = {}) {
  const X = [1, 0, 0], O = [0, 0, 0], seg = q ? 12 : round, rim = r - 0.047;
  if (q > 1) { m.use(F.rim); round3(m, O, X, [[r, -0.06], [r, w], [r, w]], 10); m.use(paint); round3(m, O, X, [[r - 0.02, w], [0, w]], 10); return m; }
  if (q) { m.use(F.tyre); round3(m, O, X, [[r + flange, -0.062], [r + flange, -0.045], [r, -0.03], [r, w], [r, w], [rim, w]], seg); m.use(paint); round3(m, O, X, [[rim, w - 0.01], [0, w - 0.004]], seg); round3(m, O, [-1, 0, 0], [[r + flange, 0.062], [0, 0.05]], seg); return m; }
  m.use(F.tyre); round3(m, O, X, [[r + flange - 0.001, -0.066], [r + flange - 0.002, -0.05], [r + 0.003, -0.033], [r - 0.002, w - 0.006]], seg);
  m.use(F.rim); round3(m, O, X, [[r - 0.002, w - 0.006], [r - 0.008, w], [rim, w], [rim, w], [rim - 0.005, w - 0.014]], seg);
  m.use(paint); round3(m, O, [-1, 0, 0], [[r + flange - 0.004, 0.066], [rim - 0.03, 0.044], [0, 0.05]], 12);
  if (face === 'spoke') { // cast spokes between hub and rim, open between them
    round3(m, O, X, [[rim, w - 0.014], [rim - 0.028, w - 0.016]], seg); for (let i = 0; i < 9; i++) m.at({ r: [i * PI * 2 / 9, 0, 0] }, () => { const a = hub * 0.8, b = rim - 0.02; weave(m, [[-0.03, 0.016], [-0.012, 0.034], [0.012, 0.034], [0.03, 0.016]].map(([z, x]) => [[x + 0.012, a, z], [x, (a + b) / 2, z * 0.8], [x - 0.004, b, z * 1.15]]), { out: X }); });
  } else round3(m, O, X, face === 'web' ? [[rim - 0.005, w - 0.014], [rim - 0.03, w - 0.036], [hub + 0.05, w - 0.044], [hub + 0.012, w - 0.02], [hub, w - 0.012]] : [[rim - 0.005, w - 0.014], [hub, w - 0.007]], seg);
  m.use(F.rim); round3(m, O, X, [[hub, w - 0.007], [hub, w + 0.01], [hub, w + 0.01], [hub * 0.8, w + 0.017], [0, w + 0.017]], 10);
  if (bolts) rivets(m, Array.from({ length: bolts }, (_, i) => { const a = i / bolts * 2 * PI + 0.3, k = hub + 0.03; return [[w - 0.007, sin(a) * k, cos(a) * k], X]; }), 0.011, 0.012, 5); return m;
}
// Coil spring standing between two heights: a bellows of round turns
export const spring = (m, x, z, y0, y1, r = 0.075, turns = 4, seg = 10) => { const P = []; for (let i = 0; i < turns; i++) { const a = lerp(y0, y1, i / turns), b = lerp(y0, y1, (i + 1) / turns), c = (a + b) / 2, d = b - a; P.push([r - d * 0.45, a], [r, c]); } P.push([r - 0.02, y1]); m.at({ p: [x, 0, z] }, () => m.revolve(P, seg)); };
// Electromagnet that is pulled down onto the rail: shoes with two bolts each between shaped end pieces, hung on straps
export function magnet(m, q, { len = 1.108, shoes = 8, x = 0.735, y = 0.012 } = {}) {
  const a = (len - 0.292) / shoes, X = [1, 0, 0]; if (q) { m.use(F.shoe); m.box(0.115, 0.13, len, { at: [x, y + 0.065, 0] }); return; }
  m.use(F.gap); m.box(0.09, 0.12, len - 0.06, { at: [x, y + 0.062, 0] }); const R = [];
  for (let i = 0; i < shoes; i++) { const z = (i - (shoes - 1) / 2) * a, k = 1 + 0.05 * sin(i * 7.3); const slab = (w, y0, y1, d, cx, top) => { const e = cx + w / 2, i = cx - w / 2, z0 = z - d / 2, z1 = z + d / 2; m.quad([e, y0, z1], [e, y0, z0], [e, y1, z0], [e, y1, z1], X); m.quad([e, y0, z0], [i, y0, z0], [i, y1, z0], [e, y1, z0], [0, 0, -1]); m.quad([i, y0, z1], [e, y0, z1], [e, y1, z1], [i, y1, z1], [0, 0, 1]); if (top) m.quad([e, y1, z1], [e, y1, z0], [i, y1, z0], [i, y1, z1], [0, 1, 0]); }; // no faces that nobody can see
    m.use(F.shoe); slab(0.115, y + 0.045, y + 0.127, a - 0.011, x + 0.002 * k, true); m.use(F.tread); slab(0.098, y - 0.002, y + 0.042, a - 0.014, x); for (const d of [-0.026, 0.026]) R.push([[x + 0.0595, y + 0.106, z + d], X]); }
  for (const e of [-1, 1]) { const z = v => e * v, h = len / 2; m.use(F.shoe); brick(m, 0.12, 0.098, 0.14, { at: [x, y + 0.107, z(h - 0.082)], bevel: 0.008 }); weave(m, [[x - 0.05, 0.0], [x + 0.05, 0.0]].map(([u]) => [[u, y + 0.055, z(h - 0.15)], [u, y + 0.055, z(h)], [u, y + 0.028, z(h)], [u, y + 0.004, z(h - 0.035)], [u, y + 0.004, z(h - 0.15)]]), { out: [0, -1, 0] }); for (const s of [-1, 1]) { const p = [[x + s * 0.05, y + 0.058, z(h - 0.15)], [x + s * 0.05, y + 0.058, z(h)], [x + s * 0.05, y + 0.028, z(h)], [x + s * 0.05, y + 0.004, z(h - 0.035)], [x + s * 0.05, y + 0.004, z(h - 0.15)]], id = p.map(v => m.vert(v, [s, 0, 0])); for (let i = 1; i < 4; i++) if (s * e > 0) m.face(id[0], id[i], id[i + 1]); else m.face(id[0], id[i + 1], id[i]); } R.push([[x + 0.06, y + 0.106, z(h - 0.105)], X], [[x + 0.06, y + 0.106, z(h - 0.045)], X]); m.box(0.03, 0.03, 0.02, { at: [x, y + 0.1, z(h - 0.004)] }); m.box(0.09, 0.03, 0.245, { at: [x - 0.01, y + 0.155, z(0.325)] }); m.use(F.under); m.box(0.075, 0.04, 0.14, { at: [x - 0.02, y + 0.19, z(0.375)] }); for (const v of [0.335, 0.415]) m.rod([x - 0.03, y + 0.2, z(v)], [x - 0.06, y + 0.33, z(v)], 0.01, 5, { caps: false }); }
  m.use(F.rim); rivets(m, R, 0.0115, 0.007, 4); m.use(F.shoe); brick(m, 0.07, 0.034, 0.07, { at: [x, y + 0.158, 0], bevel: 0.008 }); m.tube([[x, y + 0.165, 0.02], [x - 0.01, y + 0.155, 0.12], [x - 0.02, y + 0.175, 0.2]], 0.008, 5);
}
// Truck of the PCC cars: frames inside the wheels, two motors lengthwise, a bolster on springs, a magnetic brake over each rail
export function truck(m, q, { base = 1.829, r = 0.33 } = {}) {
  const a = base / 2; m.use(F.under);
  if (q) { m.box(1.3, 0.16, 0.34, { at: [0, 0.47, 0] }); for (const z of [-a, a]) m.box(1.3, 0.13, 0.13, { at: [0, r, z] }); m.mirrorX(M => { M.use(F.under); M.box(0.1, 0.13, base, { at: [0.58, 0.33, 0] }); M.box(0.34, 0.32, 0.62, { at: [0.26, 0.36, 0] }); magnet(M, 1); }); return m; }
  for (const z of [-a, a]) { m.rod([-0.68, r, z], [0.68, r, z], 0.06, 10, { caps: false }); m.at({ p: [z < 0 ? 0.24 : -0.24, r, z] }, () => m.sphere(0.19, 9, 5)); }
  brick(m, 1.42, 0.13, 0.3, { at: [0, 0.505, 0], bevel: 0.025 }); m.rod([0, 0.5, 0], [0, 0.6, 0], 0.19, 14);
  for (const s of [-1, 1]) { const x = s * 0.24; m.use(F.under); m.at({ p: [x, 0.35, s * 0.62], r: [PI / 2 * -s, 0, 0] }, () => m.revolve([[0.06, -0.1], [0.12, 0], [0.165, 0.02], [0.17, 0.14], [0.17, 0.54], [0, 0.565]], 12)); m.use(F.rim); m.rod([x, 0.35, s * 0.84], [x, 0.35, s * 0.6], 0.035, 8); }
  m.mirrorX(M => {
    M.use(F.under); const P = [[0.44, -a - 0.12], [0.44, -a + 0.14], [0.375, -0.46], [0.375, 0.46], [0.44, a - 0.14], [0.44, a + 0.12]]; weave(M, [[0.045, 0.06], [0.045, -0.065], [-0.045, -0.065], [-0.045, 0.06]].flatMap(([x, y], i, A) => { const [u, v] = A[(i + 1) % 4]; return [P.map(([h, z]) => [0.585 + x, h + y, z]), P.map(([h, z]) => [0.585 + u, h + v, z])]; }).slice(0, 2), { out: [1, 0, 0] }); weave(M, [[-0.045, 0.06], [0.045, 0.06]].map(([x, y]) => P.map(([h, z]) => [0.585 + x, h + y, z])), { out: [0, 1, 0] }); weave(M, [[-0.045, -0.065], [0.045, -0.065]].map(([x, y]) => P.map(([h, z]) => [0.585 + x, h + y, z])), { out: [0, -1, 0] });
    M.box(0.07, 0.018, 1.0, { at: [0.6, 0.262, 0] }); for (const z of [-0.36, 0.36]) { hose(M, bend([[0.67, 0.2, z - 0.045], [0.67, 0.31, z - 0.045], [0.67, 0.31, z + 0.045], [0.67, 0.2, z + 0.045]], 0.018, 2), 0.011, 5); M.box(0.12, 0.05, 0.07, { at: [0.61, 0.32, z] }); }
    M.use(F.rust); spring(M, 0.665, 0.03, 0.352, 0.44, 0.088, 3, 12); M.use(F.under); M.at({ p: [0.665, 0.332, 0.03] }, () => M.cyl(0.1, 0.1, 0.02, 14)); M.use(F.rim); M.rod([0.66, 0.4, -0.2], [0.66, 0.4, -0.46], 0.02, 7); M.use(F.under); M.at({ p: [0.66, 0.4, -0.36], r: [PI / 2, 0, 0] }, () => M.cyl(0.036, 0.036, 0.18, 9)); magnet(M, 0);
  });
  return m;
}
void add; void span; void abs;
