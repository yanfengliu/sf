// Hot water out of a kettle into a large teapot, one calm stream: where the kettle is at any second of the city's clock. For the hand that holds it (steep.js) and for whoever draws kettle, water, steam and the pot that fills.
//   teaAt(clock, when) -> { handle: { at: [x, y, z], turn: [x, y, z, w] }, bar, up, tip: [x, y, z], flow, level, t }
//     when        [from, to]: the water runs between these two seconds of the clock in one piece, before it and after it the kettle stands (a film). null: everyday life, one pot after the other, PERIOD seconds each
//     handle.at   middle of the grip of the kettle's handle          handle.turn  how the kettle is turned, a quaternion
//     bar, up     along the grip towards the thumb of the right hand, and out of the grip towards the palm that lies on it
//     tip         the mouth of the spout                             flow         0 nothing runs … 1 the full stream
//     level       0 when the water begins to run … 1 when it ends; in everyday life back to 0 while the kettle stands          t  seconds into the round
// All places are in the frame of whoever pours, as in ../pour.js: origin between the feet, +x to their right, -z ahead, floor at y = 0, the table TABLE high.
// The kettle has a frame of its own: origin in the middle of the grip, y up while it stands, spout towards -z, +x to the right of the spout. A point p of it lies at handle.at + handle.turn · p.
// A pure function of the clock, smooth down to the acceleration: water that left the spout `age` seconds ago left it at teaAt(clock - age, when).tip.
const { sin, cos, floor, PI, min, max } = Math;
export const TABLE = .91, PERIOD = 36, SLOPE = 24 * PI / 180; // SLOPE: the grip lies on the back shoulder of the handle and rises towards the spout, so that it is nearly level while water runs
// The pot: its axis, the rim, half the width of its mouth, half that of its belly. The lid lies beside it: the middle of its knob where the fingers go round it, how thick and how high the knob is, and half the lid's width.
export const POT = { x: 0, z: -.42, rim: TABLE + .145, mouth: .046, belly: .094 }, LID = { at: [-.20, TABLE + .040, -.33], knob: .011, high: .025, wide: .055 };
// The kettle in its own frame: the mouth of the spout, how far the body's axis lies off the grip, its bottom, its shoulder, half its width, and the grip: radius and free length.
export const KETTLE = { tip: [0, -.086, -.187], axis: -.020, bottom: -.200, shoulder: -.084, wide: .096, grip: { r: .0125, long: .110 } };
// Where the mouth of the spout is while it pours and how far the spout points to the left of ahead; where the kettle stands the rest of the time; when what happens in a round.
export const OVER = { tip: [.063, 1.112, -.394], yaw: 68 * PI / 180 }, STAND = { at: [.34, TABLE - KETTLE.bottom, -.30], yaw: 50 * PI / 180 }, TIMES = { hold: .35, run: [3, 20], down: 22.2 };
const S = (t, a, b) => { const u = t <= a ? 0 : t >= b ? 1 : (t - a) / (b - a); return u * u * u * (u * (u * 6 - 15) + 10); };
const turned = (yaw, tilt, roll) => { const a = sin(yaw / 2), b = cos(yaw / 2), c = -sin(tilt / 2), e = cos(tilt / 2), f = sin(roll / 2), g = cos(roll / 2), x = b * c, y = a * e, z = -a * c, w = b * e; return [x * g + y * f, y * g - x * f, z * g + w * f, w * g - z * f]; }; // about y to the left, then the spout down, then about the spout's own line
export const moved = ([x, y, z, w], [a, b, c]) => { const p = 2 * (y * c - z * b), q = 2 * (z * a - x * c), r = 2 * (x * b - y * a); return [a + w * p + y * r - z * q, b + w * q + z * p - x * r, c + w * r + x * q - y * p]; };
const FROM = moved(turned(STAND.yaw, 0, 0), KETTLE.tip).map((v, c) => v + STAND.at[c]), [RUN, END] = TIMES.run, LONG = END - RUN, BAR = [0, sin(SLOPE), -cos(SLOPE)], UP = [0, cos(SLOPE), sin(SLOPE)];
// Seconds into the round: in a film the time in which the water runs is stretched to fit, everything else keeps its own pace.
const roundAt = (clock, when) => { if (!when) return clock - floor(clock / PERIOD) * PERIOD; const [a, b] = when; return max(0, min(PERIOD - 1e-6, clock < a ? RUN + clock - a : clock < b ? RUN + (clock - a) * LONG / (b - a) : END + clock - b)); };
// Share of the water that has run out, even but for half a second at either end.
const SWELL = .5, ran = t => { const into = x => x <= 0 ? 0 : x >= 1 ? x - .5 : x * x * x * (1 - x / 2), u = (t - RUN) / SWELL, v = (END - t) / SWELL; return t <= RUN ? 0 : t >= END ? 1 : v < 1 ? 1 - SWELL * into(v) / (LONG - SWELL) : SWELL * into(u) / (LONG - SWELL); };
export function teaAt(clock, when = null) {
  const t = roundAt(clock, when), w = clock % 4096, rise = S(t, TIMES.hold, 2.1) - S(t, 20.9, TIMES.down), across = S(t, .8, 2.6) - S(t, 20.4, 21.9), yaw = STAND.yaw + (OVER.yaw - STAND.yaw) * across;
  // Leaning: as far as the water needs to reach the spout (edge, more and more as the kettle empties) and a little beyond, by a hand that is never quite still.
  const open = S(t, RUN - .9, RUN + .45) - S(t, END - .35, END + .75), edge = .40 + .28 * ran(t), full = .050 + .004 * sin(w * .83 + 1) + .003 * sin(w * 1.37), carried = .13 * (S(t, 1.2, 2.3) - S(t, 20.9, 21.8)), tilt = carried + (edge + full - carried) * open, x = (tilt - edge) / .046, flow = x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
  const live = across * rise, sway = [.0026 * sin(w * 1.13 + .4) + .0017 * sin(w * 2.31), .0024 * sin(w * .91 + 2.1) + .0012 * sin(w * 1.97 + 1), .0022 * sin(w * 1.27 + 4) + .0015 * sin(w * 2.63 + 2)], tip = [0, 1, 2].map(c => FROM[c] + (OVER.tip[c] - FROM[c]) * (c === 1 ? rise : across) + sway[c] * live);
  const turn = turned(yaw + .012 * sin(w * .71) * live, tilt, .010 * sin(w * .97 + 1.3) * live), k = moved(turn, KETTLE.tip);
  return { handle: { at: [tip[0] - k[0], tip[1] - k[1], tip[2] - k[2]], turn }, bar: moved(turn, BAR), up: moved(turn, UP), tip, flow, t, level: when ? ran(t) : ran(t) * (1 - S(t, 24, 35)) };
}
// The same record while the kettle stands and nobody is there.
export const REST = (() => { const turn = turned(STAND.yaw, 0, 0); return { handle: { at: [...STAND.at], turn }, bar: moved(turn, BAR), up: moved(turn, UP), tip: [...FROM], flow: 0, t: 0, level: 0 }; })();
