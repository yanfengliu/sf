// The gripman's place in the open part of a Powell car: the grip lever with latch and pawl, the quadrant it is held in, the lever of the track brake, the red one for emergencies, the pedal. For a lens at a hand's breadth (../cars/close.js draws them).
//   stand(f, C)      what does not move goes into f, in the metres of the car
//   lever(C)         -> { shaft, latch, pawl }: Fine meshes in the lever's own frame: its bolt at the origin, y up the shaft, z towards the gripman
//   leverPose(at)    how the three are moved in that frame at a moment of leverAt(): { angle, latch: metres towards the shaft, pawl: metres up }
// The hands of the gripman are made for these measures: see HANDLE in lever.js. Nothing but the latch may be in front of the shaft between 0.83 and 0.92 m from its bolt.
import { PIVOT, LENGTH, HELD, PITCH, HANDLE } from './lever.js';
import { Fine, steps, move, turnX, turnY, turnZ, chain, disc, oblong, through } from '../cars/fine.js';
import { finishes, flat, screw, nut, rivet, H } from './pieces.js';

const { sin, cos, min, hypot, atan2, floor, PI } = Math;
export const TOOTH = 0.0055, RIM = 0.3125, FRONT = 0.036; // how deep the notches are, how far their ground is from the bolt, how far the pawl stands in front of the shaft
export const leverPose = q => ({ angle: q.angle, latch: q.squeeze * (HANDLE.gap[0] - HANDLE.gap[1]), pawl: q.pawl * TOOTH });
// How high the edge of a toothed plate is above the ground of its notches, 0 to 1, v notches along it: the same saw that lifts the pawl in leverAt().
const notch = v => { v -= floor(v); return v < 0.24 ? 0 : v < 0.90 ? (v - 0.24) / 0.66 : 1 - (v - 0.90) / 0.10; }, AHEAD = FRONT / (RIM + 0.0025);
export const saw = angle => notch((angle + AHEAD - HELD) / PITCH + 0.12);

// A forged bar along y that is flat below and round above. rows: [y, half its width along x, half its depth along z, 0 flat to 1 round]
function forged(f, rows, e = 0.0026) {
  const S = []; for (let q = 0; q < 4; q++) { for (let i = 0; i <= 4; i++) S.push({ q, i, r: (q * 90 + 45 + (i / 4 - 0.5) * 50) * PI / 180 }); for (const [k, u] of [[0, 0.12], [1, 0.5], [2, 0.88]]) S.push({ q, side: u, r: (q * 90 + 70 + (k + 1) * 10) * PI / 180 }); } S.push(S[0]);
  const corner = (q, i, x, z) => { const sx = q === 0 || q === 3 ? 1 : -1, sz = q < 2 ? 1 : -1, a = (q + i / 4) * H; return [sx * (x - e) + cos(a) * e, sz * (z - e) + sin(a) * e]; }, at = (s, [y, x, z, t]) => { let p; if (s.side === undefined) p = corner(s.q, s.i, x, z); else { const a = corner(s.q, 4, x, z), b = corner((s.q + 1) % 4, 0, x, z); p = [a[0] + (b[0] - a[0]) * s.side, a[1] + (b[1] - a[1]) * s.side]; } return [p[0] + (cos(s.r) * x - p[0]) * t, y, p[1] + (sin(s.r) * z - p[1]) * t]; };
  return f.sheet(S, rows, at, { ringU: true, flip: true, loc: (s, r, a, b) => [b, a, 0], wear: (s, [, , , t]) => s.side === undefined ? 0.9 - 0.5 * t : 0.10 + 0.25 * t });
}
// The round upper end that hands hold, with a ball on top: from y0 to the middle of the ball.
const grip = (y0, r, top, ball) => { const P = [[r + 0.0022, y0 - 0.006], [r + 0.0026, y0 - 0.0054], [r + 0.0026, y0 + 0.0044], [r + 0.0018, y0 + 0.0056], [r, y0 + 0.0062]]; for (let y = y0 + 0.03; y < top - ball - 0.034; y += 0.03) P.push([r, y]); P.push([r, top - ball - 0.0270], [r - 0.0008, top - ball - 0.0205], [r * 0.80, top - ball - 0.0125], [r * 0.74, top - ball - 0.0060], [r * 0.76, top - ball * 0.93 - 0.0010]); for (let i = 3; i <= 14; i++) { const a = -H + i / 14 * PI; P.push([cos(a) * ball, top + sin(a) * ball]); } const n = P.length; return { bar: P.slice(0, n - 12), ball: P.slice(n - 13) }; };
const boss = (f, x, r, w) => f.at(chain(move(x - w / 2, 0, 0), turnY(H)), () => f.slab(disc(r, 40), w, { r: 0.0018 })); // a round disc across the lever, w wide about x
const link = (f, a, b, r) => f.tube(steps(0, 1, 6).map(t => [0, a + (b - a) * t, 0]), r, { sides: 16, caps: 'round' });

export function lever(C) {
  const shaft = new Fine(), latch = new Fine(), pawl = new Fine(), { bar, ball, from, latch: [l0, l1], gap: [g0] } = HANDLE;
  { const f = shaft; f.now = C.black; forged(f, [[-0.112, 0.008, 0.021, 0], [-0.10, 0.008, 0.025, 0], [-0.03, 0.008, 0.026, 0], [0.05, 0.008, 0.026, 0], [0.16, 0.008, 0.0255, 0], [0.28, 0.008, 0.025, 0], [0.40, 0.008, 0.0235, 0], [0.50, 0.008, 0.0220, 0], [0.530, 0.0085, 0.0215, 0.06], [0.550, 0.0100, 0.0205, 0.25], [0.568, 0.0128, 0.0188, 0.6], [0.584, 0.0153, 0.0173, 0.9], [from, bar, bar, 1], [from + 0.012, bar, bar, 1]]);
    const g = grip(from + 0.012, bar, LENGTH, ball); f.now = C.steel; f.lathe(g.bar, 40, { wear: j => j < 4 ? 0.2 : 0.8 }); f.now = C.brass; f.lathe(g.ball, 40, { wear: j => min(1, 0.35 + j * 0.06) });
    f.now = C.bronze; boss(f, 0, 0.034, 0.024); f.now = C.bar; f.at(move(0, -0.095, 0), () => boss(f, 0, 0.013, 0.036));
    // The box of the latch, clamped round the shaft, and the collar in which its upper end slides
    f.now = C.bronze; f.at(move(0, 0.776, -0.013), () => f.box(0.041, 0.046, 0.066, 0.005, { seg: 4, brim: 0.004 })); f.now = C.brass; for (const s of [-1, 1]) for (const [y, z] of [[0.763, -0.036], [0.789, -0.036], [0.776, 0.010]]) f.at(chain(move(s * 0.0205, y, z), turnY(s * H)), () => screw(f, 0.0042, { turn: 0.5 + y * 40 + z * 90 * s }));
    f.now = C.bronze; f.at(move(0, l1 + 0.008, 0), () => f.lathe([[bar - 0.0004, -0.0072], [bar + 0.0030, -0.0070], [bar + 0.0036, -0.0060], [bar + 0.0036, 0.0060], [bar + 0.0030, 0.0070], [bar - 0.0004, 0.0072]], 36, { wear: () => 0.5 })); f.at(move(0, l1 + 0.008, -0.031), () => f.box(0.0150, 0.0135, 0.026, 0.0032, { seg: 4 }));
    // Guides of the rod, half way down and right above the quadrant
    f.now = C.black; for (const [y, h] of [[0.470, 0.014], [0.374, 0.040]]) { f.at(move(0, y, -0.0075), () => f.box(0.0235, h, 0.064, 0.0026, { brim: 0.003 })); f.at(move(0, y - h / 2, -0.034), () => f.lathe([[0.0046, -0.0004], [0.0092, -0.0004], [0.0098, 0.0004], [0.0098, h - 0.0004], [0.0092, h + 0.0004], [0.0046, h + 0.0004]], 26, { wear: () => 0.7 })); }
    f.now = C.bar; for (const s of [-1, 1]) for (const [y, z] of [[0.384, 0.006], [0.364, 0.006], [0.470, 0.006]]) f.at(chain(move(s * 0.0117, y, z), turnY(s * H)), () => nut(f, 0.0056, { turn: y * 60 + s, thread: 0.5 })); }
  { const f = latch, way = through([[0, l0 - 0.0040, -0.010], [0, l0 - 0.0040, -g0 + 0.010], [0, l0 - 0.0005, -g0 + 0.0025], [0, l0 + 0.010, -g0], [0, (l0 + l1) / 2, -g0], [0, l1 - 0.006, -g0], [0, l1 + 0.0045, -g0 + 0.0025], [0, l1 + 0.0080, -g0 + 0.010], [0, l1 + 0.0080, -0.016]]); f.now = C.steel; f.tube(steps(0, 1, 60).map(t => way(t)), 0.006, { sides: 24, caps: 'flat', wear: 0.8 }); }
  { const f = pawl; f.now = C.steel; f.at(move(0, 0, -0.034), () => { link(f, 0.345, 0.765, 0.0040); f.now = C.bar; f.at(move(0, 0.596, 0), () => { for (const [y, h] of [[-0.021, 0.007], [-0.0125, 0.025], [0.0140, 0.007]]) f.at(chain(move(0, y, 0), turnX(-H)), () => f.slab(Array.from({ length: 6 }, (_, i) => [cos(i * PI / 3) * (h > 0.01 ? 0.0082 : 0.0076), sin(i * PI / 3) * (h > 0.01 ? 0.0082 : 0.0076)]), h, { r: 0.0006 })); }); }); // a turnbuckle to set its length
    f.now = C.bar; f.at(move(0, RIM + 0.0235, -FRONT), () => f.box(0.060, 0.013, 0.0185, 0.0022, { brim: 0.003 })); const foot = [[-0.0092, 0.0190], [-0.0092, 0.0095], [-0.0014, 0.0070], [-0.0011, 0.0003], [0.0011, 0.0003], [0.0072, 0.0063], [0.0088, 0.0100], [0.0088, 0.0190]]; for (const x of [-0.0205, 0.0205]) f.at([0, 0, -1, x + 0.0052, 0, 1, 0, RIM, 1, 0, 0, -FRONT], () => f.slab(foot, 0.0104, { r: 0.0005 })); }
  return { shaft, latch, pawl };
}

// A toothed plate standing on the floor: a bow round the bolt between two legs. x: its right side, thick: to the left of that. ends: how far its bow goes from upright, to the front and to the back. off: where its notches begin, in notches. low: the height of its feet, feet: where they are along z.
function quadrant(f, { x, y, z, thick, ground, deep = TOOTH, wide = 0.048, ends: [a0, a1], off = 0, pitch = PITCH, low, feet }) {
  const on = (a, r) => [sin(a) * r, cos(a) * r], top = ground + deep, P = [[feet[1] + 0.018, low], on(a1 + 0.03, top)], T = []; // seen from the left of the car, its back to the right
  for (let v = floor(a0 / pitch - off); (v + off) * pitch < a1; v++) for (const u of [0.02, 0.24, 0.90, 0.985]) T.push(v + u); for (const v of T.reverse()) { const a = (v + off) * pitch; if (a > a0 + 0.02 && a < a1 - 0.02) P.push(on(a, ground + deep * notch(v))); }
  P.push(on(a0 - 0.03, top), [feet[0] - 0.018, low], [feet[0] + 0.020, low]); const n = 26; for (let i = 0; i <= n; i++) P.push(on(a0 + 0.10 + (a1 - a0 - 0.20) * i / n, top - wide)); P.push([feet[1] - 0.020, low]);
  f.at([0, 0, -1, x, 0, 1, 0, y, 1, 0, 0, z], () => f.slab(P, thick, { r: 0.0007, seg: 2 }));
}
// A cheek on either side of a lever's foot, up from the floor. half: how far from the middle of the lever, thick: outwards from there
const cheeks = (f, x, z, half, thick, r, wide, low) => { const P = [[wide, low], [r * 1.02, -r * 0.12]]; for (let i = 0; i <= 16; i++) { const a = PI * i / 16; P.push([cos(a) * r, sin(a) * r]); } P.push([-r * 1.02, -r * 0.12], [-wide, low]); for (const s of [-1, 1]) f.at([0, 0, -1, s > 0 ? x + half + thick : x - half, 0, 1, 0, PIVOT[1], 1, 0, 0, z], () => f.slab(P, thick, { r: 0.0012 })); };

export function stand(f, C) {
  const [, py, pz] = PIVOT, FLOOR = 0.735, low = FLOOR + 0.0075 - py;
  // The quadrant of the grip: two plates with the lever between them, bolted together at their ends
  f.now = C.worn; for (const x of [-0.0205, 0.0205]) quadrant(f, { x: x + 0.0045, y: py, z: pz, thick: 0.009, ground: RIM, ends: [-0.60, 0.64], off: (HELD - AHEAD) / PITCH - 0.12, low, feet: [-0.186, 0.196] });
  for (const [z, y] of [[-0.183, 0.205], [0.192, 0.200], [-0.189, 0.045], [0.200, 0.040]]) { f.now = C.bar; f.at(chain(move(-0.032, py + y, pz + z), turnZ(-H)), () => f.lathe([[0.0062, 0], [0.0062, 0.064]], 20)); for (const s of [-1, 1]) f.at(chain(move(s * 0.0250, py + y, pz + z), turnY(s * H)), () => nut(f, 0.0095, { turn: y * 17 + s, thread: 0.7 })); }
  for (const z of [-0.186, 0.196]) { f.now = C.black; f.at(move(0, FLOOR + 0.0045, pz + z), () => f.box(0.128, 0.009, 0.052, 0.0022, { brim: 0.004 })); for (const s of [-1, 1]) { f.now = C.black; f.at(move(s * 0.0295, FLOOR + 0.028, pz + z), () => f.box(0.008, 0.050, 0.050, 0.0018, { brim: 0.004 })); f.now = C.bar; for (const k of [-1, 1]) f.at(chain(move(s * 0.050, FLOOR + 0.009, pz + z + k * 0.014), turnX(-H)), () => nut(f, 0.0078, { turn: k + s * 0.3, thread: 0.5 })); } }
  // What the lever turns on: the cheeks and the bolt through both
  f.now = C.black; cheeks(f, 0, pz, 0.0135, 0.012, 0.030, 0.055, FLOOR + 0.004 - py); f.now = C.steel; f.at(chain(move(-0.036, py, pz), turnZ(-H)), () => f.lathe([[0.0118, 0], [0.0118, 0.072]], 28)); f.now = C.bar; for (const s of [-1, 1]) f.at(chain(move(s * 0.0255, py, pz), turnY(s * H)), () => nut(f, 0.0150, { turn: 0.4 * s, thread: 0.5, h: 0.62 }));

  // Another lever of the same make: its bolt at (x, height of the pivot, z), leaning by `lean` to the back, `len` long to the middle of its ball, round over its last part
  const other = ({ x, z, lean, len, fin, ball, round, r = 0.0145, w = 0.021, latched }) => { f.at(chain(move(x, py, z), turnX(lean)), () => { f.now = fin; const k = len - round; forged(f, [[-0.050, 0.007, w, 0], [0.03, 0.007, w + 0.001, 0], [k * 0.5, 0.007, w, 0], [k - 0.10, 0.007, w - 0.002, 0], [k - 0.055, 0.0085, w - 0.003, 0.15], [k - 0.030, 0.0118, (w + r) / 2, 0.6], [k - 0.012, r - 0.0004, r + 0.0004, 0.95], [k, r, r, 1], [k + 0.010, r, r, 1]]);
      const g = grip(k + 0.010, r, len, ball); f.now = latched ? C.steel : fin; f.lathe(g.bar, 36, { wear: j => j < 4 ? 0.2 : 0.75 }); f.now = latched ? C.brass : fin; f.lathe(g.ball, 36, { wear: j => min(1, 0.4 + j * 0.05) }); f.now = C.bronze; boss(f, 0, 0.024, 0.020);
      if (latched) { const y0 = k + 0.055, y1 = len - 0.050, way = through([[0, y0 - 0.004, -0.010], [0, y0 - 0.004, -0.022], [0, y0 + 0.008, -0.030], [0, (y0 + y1) / 2, -0.031], [0, y1 - 0.006, -0.032], [0, y1 + 0.006, -0.024], [0, y1 + 0.006, -0.012]]); f.now = C.steel; f.tube(steps(0, 1, 44).map(t => way(t)), 0.0052, { sides: 20, caps: 'flat', wear: 0.7 }); f.at(move(0, 0, -0.029), () => link(f, 0.300, y0 - 0.012, 0.0035)); f.now = C.bronze; f.at(move(0, y0 - 0.016, -0.010), () => f.box(0.034, 0.036, 0.052, 0.004, { seg: 4, brim: 0.003 })); f.now = C.black; f.at(move(0, 0.330, -0.008), () => f.box(0.022, 0.034, 0.054, 0.0024, { brim: 0.003 })); f.now = C.bar; f.at(move(0.009, 0.293, -0.029), () => f.box(0.030, 0.020, 0.013, 0.0018, { brim: 0.002 })); } });
    f.now = C.black; cheeks(f, x, z, 0.0112, 0.009, 0.022, 0.040, FLOOR + 0.001 - py); f.now = C.bar; for (const s of [-1, 1]) f.at(chain(move(x + s * 0.0202, py, z), turnY(s * H)), () => nut(f, 0.0110, { turn: s, thread: 0.8 })); };
  other({ x: 0.15, z: pz - 0.36, lean: atan2(0.14, 0.805), len: hypot(0.14, 0.805), fin: C.black, ball: 0.0185, round: 0.235, latched: true }); other({ x: -0.13, z: pz - 0.40, lean: atan2(-0.07, 0.485), len: hypot(0.07, 0.485), fin: C.red, ball: 0.0165, round: 0.115, r: 0.0125, w: 0.0165 });
  f.now = C.worn; quadrant(f, { x: 0.186, y: py, z: pz - 0.36, thick: 0.008, ground: 0.2745, deep: 0.0045, wide: 0.040, ends: [-0.42, 0.52], pitch: 0.034, low, feet: [-0.112, 0.138] });
  for (const z of [-0.112, 0.138]) { f.now = C.black; f.at(move(0.206, FLOOR + 0.0045, pz - 0.36 + z), () => f.box(0.056, 0.009, 0.046, 0.002, { brim: 0.004 })); f.at(move(0.1905, FLOOR + 0.026, pz - 0.36 + z), () => f.box(0.008, 0.044, 0.044, 0.0018, { brim: 0.004 })); f.now = C.bar; f.at(chain(move(0.216, FLOOR + 0.009, pz - 0.36 + z), turnX(-H)), () => nut(f, 0.0072, { turn: z * 9 })); f.at(chain(move(0.1945, FLOOR + 0.032, pz - 0.36 + z), turnY(H)), () => nut(f, 0.0072, { turn: z * 5 })); }

  // The pedal of the wheel brakes: a ribbed iron tread on an arm that comes out of the floor
  { const arm = through([[0.02, 0.700, pz - 0.405], [0.02, 0.760, pz - 0.398], [0.02, 0.815, pz - 0.372], [0.02, 0.846, pz - 0.340]]); f.now = C.black; flat(f, steps(0, 1, 14).map(t => arm(t)), 0.012, 0.034, [0, 0, 1]); }
  f.at(chain(move(0.02, 0.853, pz - 0.345), turnX(0.62)), () => { f.now = C.grey; f.at(turnX(-H), () => f.slab(oblong(0.104, 0.160, 0.016, 8), 0.010, { r: 0.0024 })); for (let i = 0; i < 8; i++) f.at(move(0, 0.0112, -0.0665 + i * 0.019), () => f.box(0.086, 0.0060, 0.0072, 0.0026, { seg: 3 })); f.now = C.bar; for (const s of [-1, 1]) f.at(chain(move(s * 0.020, 0.0100, 0.004), turnX(-H)), () => rivet(f, 0.0062)); });
  return f;
}
export { finishes };
