// Small things of brass and iron that are screwed on: the latch between two sashes, the lifts of a sash, hooks for cups, towels and coats. Whoever stands at a window has them right before their eyes.
import { screw, strap, through, tube } from './forms.js';

const { PI, cos, sin } = Math;
// What only a lens close by can see is drawn only where one comes near (pen.fine): an ordinary window has a plain latch and two plain lifts, 72 corners in all.
// The latch of a sash window, on top of the lower sash. x, y, z: the middle of that rail's upper face; the room lies ahead of z. a: how far the lever is turned from shut
export function sashLock(pen, x, y, z, a = 0) {
  if (!pen.fine) return pen.box(x - 0.03, y, z - 0.01, x + 0.03, y + 0.012, z + 0.02, { r: 0.003 });
  pen.at({ p: [x, y, z] }, () => {
    pen.loft([{ y: 0, w: 0.0325, d: 0.0112, e: 3 }, { y: 0.0017, w: 0.0325, d: 0.0112, e: 3 }, { y: 0.0026, w: 0.0312, d: 0.0100, e: 3 }], { n: 40, cap: 'U' });
    pen.lathe(0, 0, [[0.0092, 0.0026], [0.0092, 0.0072], [0.0080, 0.0092], [0.0046, 0.0102], [0, 0.0104]], { n: 32 }); for (const e of [-1, 1]) pen.at({ p: [e * 0.0235, 0.0026, 0], tilt: -PI / 2 }, () => screw(pen, 0, 0, 0, 0.0031, 0.5 + e));
    pen.at({ yaw: a }, () => { // the snail that draws the sashes together, and the lever one turns it by
      const P = [], n = 26; for (let i = 0; i <= n; i++) { const t = i / n, q = -PI * 0.15 - PI * 1.05 * t, r = 0.0105 + 0.0052 * Math.sin(PI * Math.min(1, t * 1.15)); P.push([cos(q) * r, sin(q) * r]); } for (const [h, m] of [[0.0068, 1], [0.0030, -1]]) { const o = pen.v(0, h, 0, 0, m, 0), b = pen.n; for (const p of P) pen.v(p[0], h, p[1], 0, m, 0, p[0], p[1]); for (let i = 0; i < n; i++) pen.tri(o, b + i, b + i + 1); } { const b = pen.n; P.forEach(p => { const l = Math.hypot(...p); for (const h of [0.0030, 0.0068]) pen.v(p[0], h, p[1], p[0] / l, 0, p[1] / l, h, l); }); for (let i = 0; i < n; i++) pen.four(b + i * 2, b + i * 2 + 1, b + i * 2 + 3, b + i * 2 + 2); }
      const way = through([[0.004, 0.0085, 0.001], [0.013, 0.0092, 0.004], [0.024, 0.0098, 0.0072], [0.0335, 0.0118, 0.0088], [0.0385, 0.0140, 0.0092]], 6), k = way.length; strap(pen, way, [-0.3, 0, 1], way.map((_, i) => 0.0052 - 0.0022 * (i / (k - 1))), 0.0017, { n: 8, e: 3 }); pen.ball(0.0402, 0.0146, 0.0093, 0.0043, { n: 20 }); });
  });
}
// Its other half, on the upper sash: a plate with a bridge the snail slides under. z: the inner face of that rail
export function sashKeep(pen, x, y, z) { if (!pen.fine) return; pen.loft([{ y, w: 0.021, d: 0.0072, x, z: z - 0.009, e: 3 }, { y: y + 0.0022, w: 0.021, d: 0.0072, x, z: z - 0.009, e: 3 }, { y: y + 0.0028, w: 0.020, d: 0.0064, x, z: z - 0.009, e: 3 }], { n: 32, cap: 'U' }); strap(pen, through([[x - 0.0125, y + 0.002, z - 0.007], [x - 0.0115, y + 0.0068, z - 0.007], [x - 0.006, y + 0.0098, z - 0.007], [x + 0.006, y + 0.0098, z - 0.007], [x + 0.0115, y + 0.0068, z - 0.007], [x + 0.0125, y + 0.002, z - 0.007]], 6), [0, 0, 1], 0.0042, 0.0011, { n: 10, e: 3 }); }
// A lift: a plate on the lower rail with a lip that curls up for two fingers. x, y, z: middle of the plate, on the face of the rail
export function sashLift(pen, x, y, z) {
  if (!pen.fine) return pen.box(x - 0.025, y - 0.014, z, x + 0.025, y + 0.004, z + 0.015, { r: 0.003 }); const way = through([[0.0185, 0.0012], [0.004, 0.0012], [-0.009, 0.0014], [-0.0148, 0.0046], [-0.0165, 0.0105], [-0.0138, 0.0166], [-0.0072, 0.0196], [-0.0018, 0.0190]], 5), k = way.length;
  strap(pen, way.map(q => [x, y + q[0], z + q[1]]), [1, 0, 0], way.map((_, i) => { const t = i / (k - 1); return t < 0.45 ? 0.0225 : 0.0225 - 0.0062 * ((t - 0.45) / 0.55) ** 2; }), way.map((_, i) => (i < k - 2 ? 0.0012 : i < k - 1 ? 0.0011 : 0.0007)), { n: 12, e: 5 }); for (const e of [-1, 1]) screw(pen, x + e * 0.0135, y + 0.0095, z + 0.0023, 0.0033, 0.9 - e * 0.7);
}
// A hook screwed into a board from below, for a cup: a thread, a small collar, and the wire bent round to the front. x, y, z: where it enters the board. -> where a handle rests in it
export function cupHook(pen, x, y, z, yaw = 0, s = 1) { const r = 0.0082 * s; pen.at({ p: [x, y, z], yaw }, () => { pen.lathe(0, 0, [[0.0014, -0.004], [0.0014, -0.0028], [0.0040, -0.0022], [0.0040, -0.0008], [0.0030, 0]], { n: 14 }); const P = [[0, 0.001, 0], [0, -0.009 * s, 0]]; for (let i = 0; i <= 10; i++) { const a = PI * 0.62 + i / 10 * PI * 1.42; P.push([0, -0.0205 * s + cos(a + PI) * -r, sin(a + PI) * -r + r * 0.05]); } tube(pen, through(P.map(p => [p[0], p[1], p[2]]), pen.fine ? 3 : 1), 0.00135 * s, 8); }); return [x, y - 0.0205 * s - r + 0.0014 * s, z]; }
// A hook of cast iron on a wall or a rail: a plate, an arm that swings up to a knob, and below it a shorter one. x, y, z: middle of the plate. big: for coats
export function wallHook(pen, x, y, z, { s = 1, big = false } = {}) {
  if (pen.lod > 1) return; pen.at({ p: [x, y, z], scale: s }, () => { const m = pen.fine ? 5 : 2, plate = through([[0, 0.030, 0.0018], [0, 0.010, 0.0018], [0, -0.012, 0.0018], [0, -0.030, 0.0018]], m); strap(pen, plate, [1, 0, 0], plate.map((_, i) => 0.0034 + 0.0066 * sin(PI * (0.06 + 0.88 * i / (plate.length - 1)))), 0.0018, { n: 12, e: 3 });
    if (!pen.lod) { screw(pen, 0, 0.0215, 0.0036, 0.0030, 0.3); screw(pen, 0, -0.0235, 0.0036, 0.0030, 1.4); }
    const arm = through(big ? [[0, 0.008, 0.002], [0, 0.004, 0.020], [0, 0.016, 0.044], [0, 0.040, 0.060], [0, 0.058, 0.066]] : [[0, 0.004, 0.002], [0, -0.004, 0.016], [0, 0.004, 0.030], [0, 0.020, 0.036]], m), k = arm.length; tube(pen, arm, arm.map((_, i) => 0.0042 - 0.0012 * i / k), 10); const e = arm.at(-1); pen.ball(e[0], e[1] + 0.003, e[2], big ? 0.0078 : 0.0058, { n: 16 });
    if (big) { const low = through([[0, -0.012, 0.002], [0, -0.022, 0.016], [0, -0.020, 0.032], [0, -0.006, 0.040]], m); tube(pen, low, low.map((_, i) => 0.0040 - 0.0012 * i / low.length), 10); const q = low.at(-1); pen.ball(q[0], q[1] + 0.002, q[2], 0.0060, { n: 14 }); } });
}
