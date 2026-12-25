// The e-scooter from 90 metres on, in one piece. Neck, hood, mudguard and head keep the outlines of the near model.
import { Buf, face, outline, pipe, shift, tube } from './tools.js';
import { C } from './look.js';
import { hoop } from './far.js';
import { FRONT, REAR } from './cast.js';
import { beam, both, loft } from './moulded.js';
import { BACK, HINGE, NECK, Z0, hoodLine, neckRing, on, top } from './scoot.js';
import { mudguard } from './scoot.bar.js';
import { CASE, DEEP, HAND, HOLDER, LEVER, LID, MID, OUT, RISE, RX, SWEEP } from './scoot.head.js';
const { PI, abs, cos, sin } = Math, c = cos(13.3 * PI / 180), d = sin(13.3 * PI / 180);

const quad = (o, P, N) => { const id = P.map(p => o.v(...p, ...N)); face(o, id[0], id[1], id[2]); face(o, id[0], id[2], id[3]); };
const disc = (o, x, [y, z], r, k) => { const id = Array.from({ length: k }, (_, i) => o.v(x, y + r * cos(i / k * 2 * PI), z + r * sin(i / k * 2 * PI), Math.sign(x) || 1, 0, 0)); for (let i = 1; i < k - 1; i++) face(o, id[0], id[i], id[i + 1]); };

export function scootFar(lod) {
  const b = new Buf(512, 2048), t = new Buf(512, 2048), two = lod === 2;
  // wheels: the big one with hub and five spokes; of the small one only the lower half is seen
  const F = [FRONT.R, 0]; hoop(b, F, FRONT.R, two ? 0.0855 : 0.0700, 0.0262, two ? 14 : 8, two ? { rim: C.black, rb: 0.1060 } : {}); b.use(C.matt);
  if (two) {
    for (const x of [-0.033, 0.033]) disc(b, x, F, 0.0490, 7); b.use(C.black); for (let k = 0; k < 5; k++) { const a = k / 5 * 2 * PI + 0.35, s = sin(a), q = cos(a); quad(b, [[0.040, 0.0100], [0.090, 0.0085], [0.090, -0.0085], [0.040, -0.0100]].map(([r, w]) => [0, F[0] + s * r + q * w, q * r - s * w]), [1, 0, 0]); }
    hoop(b, BACK, REAR.R, 0.0860, 0.0270, 10); b.use(C.matt); for (const x of [-0.024, 0.024]) disc(b, x, BACK, 0.0870, 7);
  } else { b.use(C.wall); disc(b, 0, BACK, REAR.R, 7); }
  // neck with the battery in its back
  b.use(C.body); const rows = (two ? [0, 5, 8, 12] : [0, 5, 12]).map(i => neckRing(NECK[i], false)); loft(b, two ? rows : rows.map(R => [0, 2, 5, 7].map(i => R[i]))); if (two) { b.use(C.dark); quad(b, [[0.004, -0.039], [0.314, -0.034], [0.314, 0.034], [0.004, 0.039]].map(([a, x]) => on(a, 0.004, x)), [0, 0.486, 0.874]); }
  b.use(C.cell); loft(b, (two ? [[0.004, 0.017], [0.222, 0.0530], [0.262, 0.014]] : [[0.004, 0.020], [0.240, 0.0480]]).map(([a, h]) => [[0.0285, 0], [0.0260, h], [-0.0260, h], [-0.0285, 0]].map(([x, q]) => on(a, q, x))), { caps: [false, true] });
  // deck: white edges, the mat between them, sides; arms to the rear axle
  const Z = two ? [[0.4270, 0.1275], [0.4900, 0.1040], [0.8740, 0.0935]] : [[0.4270, 0.1150], [0.8740, 0.0935]];
  for (let i = 0; i < Z.length - 1; i++) { const [[z, lo], [w, un]] = [Z[i], Z[i + 1]], flat = (m, x, X) => { b.use(m); quad(b, [[x, top(z), z], [X, top(z), z], [X, top(w), w], [x, top(w), w]], [0, 1, 0]); }; flat(C.mat, -0.0630, 0.0630); both(g => { flat(C.body, g * 0.0630, g * 0.0780); quad(b, [[g * 0.0780, top(z), z], [g * 0.0780, lo, z], [g * 0.0780, un, w], [g * 0.0780, top(w), w]], [g, 0, 0]); }); quad(b, [[-0.0780, lo, z], [0.0780, lo, z], [0.0780, un, w], [-0.0780, un, w]], [0, -1, 0]); }
  b.use(C.body); both(g => { const P = two ? [[0.8730, 0.0940], [0.9950, 0.1115], [1.0640, 0.1220], [1.1080, 0.1460], [1.0880, 0.1665], [1.0100, 0.1600], [0.8730, top(0.873)]] : [[0.8730, 0.0940], [1.1080, 0.1400], [1.0880, 0.1665], [0.8730, top(0.873)]], id = P.map(([z, y]) => b.v(g * 0.0805, y, z, g, 0, 0)); for (let i = 1; i < P.length - 1; i++) face(b, id[0], id[i], id[i + 1]); });
  b.use(C.shell); loft(b, (two ? [0, 3, 6, 9, 14, 20] : [0, 6, 14, 20]).map(j => { const h = hoodLine(j, false), k = two ? [0, 1, 3] : [0, 3]; return [...k.map(i => h[i]), ...k.slice().reverse().map(i => [-h[i][0], h[i][1], h[i][2]])]; }));
  b.use(C.tailF); quad(b, [[-0.0170, 0.2160, 1.1580], [0.0170, 0.2160, 1.1580], [0.0170, 0.2780, 1.1540], [-0.0170, 0.2780, 1.1540]], [0, 0.07, 0.99]);
  if (two) { b.use(C.black); both(g => tube(b, [[g * 0.0400, HINGE[0], HINGE[1] - Z0], [g * 0.0660, HINGE[0] - 0.0800, HINGE[1] - Z0 - 0.0330], [g * 0.1030, HINGE[0] - 0.1060, HINGE[1] - Z0 - 0.0420]], 0.0068, 3, null, { caps: false })); }
  // what turns, upright as in scoot.bar.js: head tube, crown, legs, mudguard, stem with the strip of its number, head, grips and levers
  t.use(C.body); pipe(t, [[0, 0.2300, 0.0010, 0.0325, 0.0325], [0, 0.4470, 0.0040, 0.0325, 0.0325]], two ? 7 : 4, { caps: false });
  if (two) { const H = [[0, -0.0570, 0.2075, 0.2260], [0.0600, -0.0350, 0.1860, 0.2150], [0.0895, -0.0220, 0.1790, 0.2110], [0.0880, -0.0070, 0.1790, 0.2180], [0.0600, 0.0130, 0.1860, 0.2370], [0, 0.0350, 0.2075, 0.2420]], L = [...H, ...H.slice(1, -1).reverse().map(([x, ...r]) => [-x, ...r])]; loft(t, [L.map(([x, z, y]) => [x, y, z]), L.map(([x, z, , y]) => [x, y, z])], { caps: [false, true] }); }
  else quad(t, [[-0.0880, 0.1790, -0.0250], [0.0880, 0.1790, -0.0250], [0.0600, 0.2350, -0.0250], [-0.0600, 0.2350, -0.0250]], [0, 0.4, -0.9]);
  both(g => pipe(t, [[g * 0.0665, two ? 0.1850 : 0.2000, -0.0165, 0.0180, 0.0195], [g * 0.0665, -0.0290, -0.0190, 0.0172, 0.0190]], two ? 5 : 3, { caps: false })); mudguard(t, lod);
  t.use(C.coat); pipe(t, [[0, 0.4470, MID(0.447), RX, DEEP(0.447)], [0, 1.0000, MID(1), RX, DEEP(1)]], two ? 7 : 4, { caps: false }); if (two) { t.use(C.band); both(g => quad(t, [[0.0190, 0.6000], [0.0330, 0.6000], [0.0330, 0.8500], [0.0190, 0.8500]].map(([x, y]) => [g * x, y, MID(y) - (x > 0.02 ? 0.0165 : 0.0325)]), [g * 0.75, 0, -0.66])); }
  t.use(C.coat); beam(t, (two ? [-0.1331, -0.0600, 0, 0.0600, 0.1331] : [-0.1331, 0, 0.1331]).map(x => { const X = abs(x); return X ? [x, RISE(X), SWEEP(X), 0.0215, 0.0240] : [0, 0.9985, two ? -0.0700 : -0.0500, 0.0295, two ? 0.0290 : 0.0480]; }), two ? 6 : 4, 2.3, [false, false]);
  if (two) { const E = outline(CASE, 0, 1), I = outline(CASE, 0.0095, 1), ring = (P, y) => P.map(([x, z]) => [x, LID(z) + y, z]); loft(t, [E.map(([x, z]) => [x, 0.9966, z]), ring(E, 0), ring(I, 0)]); t.use(C.screen); const id = ring(I, 0).map(p => t.v(...p, 0, 1, -0.06)); for (let i = 1; i < id.length - 1; i++) face(t, id[0], id[i], id[i + 1]); }
  both(g => {
    const at = (q, r) => [g * (HAND[0] + OUT[0] * q), HAND[1] + OUT[1] * q, HAND[2] + OUT[2] * q, r, r]; t.use(C.grip); pipe(t, two ? [at(-0.0080, 0.0238), at(0.0600, 0.0225), at(0.1791, 0.0178)] : [at(-0.0080, 0.0225), at(0.1791, 0.0190)], two ? 5 : 3, { caps: false }); if (!two) return;
    t.use(C.black); const L = [HOLDER[1], LEVER[3], LEVER[7], LEVER[13]]; for (let i = 0; i < 3; i++) quad(t, [[L[i], 1], [L[i], -1], [L[i + 1], -1], [L[i + 1], 1]].map(([p, u]) => [g * p[0], p[1] + p[3] * u, p[2]]), [g * -0.3, 0, -0.95]);
  });
  t.use(C.beamF); quad(t, [[-0.0210, 0.9750, -0.1010], [0.0210, 0.9750, -0.1010], [0.0210, 0.9990, -0.1040], [-0.0210, 0.9990, -0.1040]], [0, 0, -1]);
  b.add(t, [1, 0, 0, 0, 0, c, -d, 0.159, 0, d, c, 0.0197]); return shift(b, 0, 0, Z0);
}
