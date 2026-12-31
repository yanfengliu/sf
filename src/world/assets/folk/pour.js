// Coffee from a kettle with a long spout: where the kettle is at any second of the city's clock. For the hand that holds it (act/cook.js) and for whoever draws kettle, water and steam.
//   pourAt(clock, seed) -> { handle: { at: [x, y, z], turn: [x, y, z, w] }, tip: [x, y, z], flow, t, round }
//     handle.at   middle of the grip of the kettle's handle          handle.turn  how the kettle is turned, a quaternion
//     tip         the mouth of the spout                             flow         0 nothing runs … 1 the full stream
//     t, round    seconds since this pour began, 0 to PERIOD, and which pour it is
// All places are in the frame of whoever pours: origin between the feet, +x to their right, -z ahead, floor at y = 0, counter 0.91 high (docs/work/showcase.md).
// The kettle has a frame of its own: origin in the middle of the grip, y up while it stands, spout towards -z, +x to the right of the spout. A point p of it lies at handle.at + handle.turn · p.
// It is a pure function of the clock, smooth down to the acceleration, also from one pour to the next. So water that left the spout `age` seconds ago left it at pourAt(clock - age, seed).tip.
// seed shifts the pour: by 3.7 s for every whole number, as with everything people do (act/solve.js), and it need not be whole. A pour begins where clock + 3.7 · seed is a multiple of PERIOD.
const { sin, cos, hypot, asin, atan2, floor, PI } = Math;
export const PERIOD = 12;
// Where things stand: the spout's mouth while it pours, the middle of the filter's rim, the hand round the handle in the middle of the long pour, the other hand flat on the counter, the counter.
export const POUR = { tip: [.05, 1.20, -.40], filter: [.02, 1.12, -.42], hand: [.26, 1.21, -.30], other: [-.22, .93, -.34], counter: .91, circle: .0075 };
// The kettle, in its own frame: the mouth of the spout, and how far below the middle of the grip its bottom is. TILT: how far it leans in the middle of the long pour.
const TILT = .35, d = [0, 1, 2].map(c => POUR.tip[c] - POUR.hand[c]), far = hypot(...d), up = TILT + asin(d[1] / far), YAW = atan2(-d[0], -d[2]);
export const KETTLE = { tip: [0, far * sin(up), -far * cos(up)], bottom: -.104 };
// Where it stands between two pours, to the right of the filter: middle of the grip, and how far the spout points to the left of ahead.
export const STAND = { at: [.372, POUR.counter - KETTLE.bottom, -.306], yaw: .86 };
// Seconds into a pour. hold: the hand closes and takes the weight. first, long: water runs between these two moments, in short to swell the coffee, then in earnest. down: the bottom touches the counter.
export const TIMES = { hold: .35, first: [2.95, 4.35], long: [6.0, 10.45], down: 11.85 };

const S = (t, a, b) => { const u = t <= a ? 0 : t >= b ? 1 : (t - a) / (b - a); return u * u * u * (u * (u * 6 - 15) + 10); }; // from rest to rest without a jerk
const run = (t, a, e) => { const u = (t - a) / e; return u <= 0 ? 0 : u >= 1 ? e * (u - .5) : e * u ** 4 * (u * (u - 3) + 2.5); }; // the way of something that starts at a and has its full speed, 1, after e
const over = (t, a, b, e) => run(t, a, e) - run(t, b - e, e); // starts at a, stands still again at b
const some = (n, seed, k) => { const v = sin(n * 12.9898 + seed * 78.233 + k * 37.719) * 43758.5453; return (v - floor(v)) * 2 - 1; };
const turned = (yaw, tilt, roll) => { const a = sin(yaw / 2), b = cos(yaw / 2), c = -sin(tilt / 2), e = cos(tilt / 2), f = sin(roll / 2), g = cos(roll / 2), x = b * c, y = a * e, z = -a * c, w = b * e; return [x * g + y * f, y * g - x * f, z * g + w * f, w * g - z * f]; }; // about y to the left, then the spout down, then about the spout's own line
const moved = ([x, y, z, w], [a, b, c]) => { const p = 2 * (y * c - z * b), q = 2 * (z * a - x * c), r = 2 * (x * b - y * a); return [a + w * p + y * r - z * q, b + w * q + z * p - x * r, c + w * r + x * q - y * p]; };
const FROM = moved(turned(STAND.yaw, 0, 0), KETTLE.tip).map((v, c) => v + STAND.at[c]); // the mouth of the spout while the kettle stands

export function pourAt(clock, seed = 0) {
  const now = clock + seed * 3.7, round = floor(now / PERIOD), t = now - round * PERIOD, v = k => some(round, seed, k), late = .10 * v(1), more = .12 * v(2); // no two pours alike, but each begins and ends in the same place
  // Up first, then across, so that the spout comes over the rim from above; back the same way.
  const a1 = S(t, .7, 2.35 + late), a2 = S(t, 10.55, 11.6), rise = S(t, TIMES.hold, 1.95) - S(t, 10.8, TIMES.down), across = a1 - a2, along = S(t, .85, 2.5 + late) - S(t, 10.5, 11.5), yaw = STAND.yaw + (YAW - STAND.yaw) * (S(t, .8, 2.5) - S(t, 10.5, 11.6));
  // open: 1 while it leans far enough to run. edge: how far it has to lean for that, more and more as it empties.
  const open = S(t, 2.2 + late, 3.25 + late) - S(t, 4.05 + more, 4.75 + more) + S(t, 5.45 + late, 6.35 + late) - S(t, 10.2, 10.85), edge = .272 + .010 * S(t, 3, 4.4) + .118 * over(t, 6, 10.6, 1) / 3.6;
  const back = .165 * (S(t, 1.5, 2.7) - S(t, 10.4, 11.3)), full = .037 + .006 * sin(t * 1.9 + 2 * v(3)) * S(t, 6.4, 7.4) * (1 - S(t, 9.2, 10.2)), tilt = back + (edge + full - back) * open, x = (tilt - edge) / .043, flow = x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
  // Slowly round, a circle of 1.5 cm. Between the two waterings the hand waits, the lip a little raised.
  const angle = 2.4 + v(4) + 2 * PI / (2.35 + .15 * v(5)) * (over(t, 2.7, 4.9, .7) + over(t, 5.6, 10.8, .9)), wide = POUR.circle * (1 + .10 * sin(t * 1.3 + v(6))) * (S(t, 2.4, 3.2) - .55 * (S(t, 4.4, 5.1) - S(t, 5.5, 6.2)) - S(t, 10.4, 11.1)), lip = .020 * (1 - open) ** 2 * (S(t, 1.2, 2.4) - S(t, 10.4, 11.2)), P = POUR.tip;
  const tip = [FROM[0] + (P[0] - FROM[0]) * across + wide * cos(angle), FROM[1] + (P[1] - FROM[1]) * rise + lip, FROM[2] + (P[2] - FROM[2]) * along + wide * sin(angle)];
  const turn = turned(yaw, tilt, .045 * (S(t, .4, 1.3) - S(t, 1.5, 2.6)) + .03 * (S(t, 10.7, 11.2) - S(t, 11.25, 11.8))), k = moved(turn, KETTLE.tip);
  return { handle: { at: [tip[0] - k[0], tip[1] - k[1], tip[2] - k[2]], turn }, tip, flow, t, round };
}
