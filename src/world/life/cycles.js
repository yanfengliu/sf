// Draws the bicycles that people ride. Motion and drawing are those of the buses (fleet.js); here is what is different on two wheels: a bicycle leans, its cranks go round with the legs, and it has no doors but moving parts.
//   const C = new Cycles(engine, { ground });   C.F = the far bodies (distant.js); otherwise as Fleet
// Rider and bicycle belong together. The bodies tell each bicycle who sits on it (b.rider, a slot of theirs) and read from it b.crank (the right crank from upright, forwards), b.halts (one foot on the ground) and b.rest (how far the bicycle alone leans
// to that foot; the rider stays upright). Both go by the same rules for saddle, pedals and stops: mount(), tread(), halting() of assets/folk/poses.js. Without its rider a bicycle is not shown.
import { DIPPED, TAIL } from '../../engine/beams.js';
import { halting, mount, tread } from '../assets/folk/poses.js';
import { Fleet, turned, within } from './fleet.js';
import { M } from './styles.js';

const TURN = Math.PI * 2, G = 9.81, STEER = 0.16 /* the hands of the riders stay on a bar that turns by no more than this */, CHANGE = 0.7 /* seconds from the saddle to the ground and back, as in distant.js */, LED = [1.0, 1.0, 0.98], RED = [4.35, 0.10, 0.015], clamp = (v, a, b) => v < a ? a : v > b ? b : v, smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// Bar, fork and front wheel turn by a about the axis u through p, whatever stands at x, y, z besides turns by roll about its own axle.
const B = new Float64Array(12); function bent(a, [, u, w], p, x, y, z, roll) {
  const c = Math.cos(a), s = Math.sin(a), t = 1 - c, cr = Math.cos(roll), sr = Math.sin(roll), m = [c, -w * s, u * s, w * s, c + u * u * t, u * w * t, -u * s, u * w * t, c + w * w * t], d = [x - p[0], y - p[1], z - p[2]]; for (let i = 0; i < 3; i++) { const q = m[i * 3], e = m[i * 3 + 1], f = m[i * 3 + 2]; B[i * 4] = q; B[i * 4 + 1] = e * cr + f * sr; B[i * 4 + 2] = f * cr - e * sr; B[i * 4 + 3] = q * d[0] + e * d[1] + f * d[2] + p[i]; } return B;
}

export class Cycles extends Fleet {
  constructor(engine, o) { super(engine, o); this.levels = [6, 34, 90, 520] /* the last: a little more than BIKES.reach of driving.js, so that they are there before they are drawn */; this.mid = 0.55; this.F = null; }
  // Who rides, and how the bicycle is set up for them. False as long as nobody who could be drawn sits on it.
  rider(b) {
    const { F } = this, s = b.rider ?? -1; if (!F || s < 0 || !F.on[s] || F.bus[s] !== b || !F.can(s, M.cycle) || !F.can(s, M.halt)) return false; const k = F.body[s]; if (b.who !== k) { const it = F.people[k].it; b.who = k; b.own = halting(F.people[k].k * 7 + 3); b.seat = mount(b.k.F.rider, F.high[k], it.sex).saddle[0]; b.crank ??= b.own.crank; } return true;
  }
  // Before the frame of the bicycle is set. I: [9] lean, [11] metres driven, [12] how far the bar is turned to the left, [14] flags
  poise(b, I) {
    const dt = this.dt, C = this.clock, v = Math.max(0, b.v), there = this.rider(b); if (!there) { b.a0 = C; b.hid = true; } else if (b.hid) { b.hid = false; if (!dt) b.a0 = -9; } const own = b.own ?? { side: 1, lean: 0.16, crank: 1.4 };
    if (b.crank === undefined) b.crank = own.crank; if (b.halts === undefined) { b.halts = v < 0.3; b.stand = b.halts ? 1 : 0; b.tip = 0; b.rate = 0; b.since = C - 9; } if ((b.halts ? v > 0.45 : v < 0.22) && C - b.since > 0.9) { b.halts = !b.halts; b.since = C; } b.stand = clamp(b.stand + (b.halts ? 1 : -1) * dt / CHANGE, 0, 1); b.rest = own.side * own.lean * smooth(0, 1, b.stand);
    const { guides } = b.k.sections[0], lean = clamp(Math.atan(v * v * Math.tan(I[12]) / (guides[1] - guides[0]) / G), -0.42, 0.42); b.tip += (lean - b.tip) * (dt ? 1 - Math.exp(-dt * 5) : 1); I[9] = b.tip + b.rest; I[12] = clamp(I[12], -STEER, STEER);
    // Legs push at about their own pace, in the gear that suits; they rest on level cranks while the bicycle rolls fast, downhill or up to a light, and every now and then
    const down = Math.atan2(I[6] - I[7], guides[1] - guides[0]) < -0.045, push = v > 0.5 && v < 7 && !down && !(b.flags & 1) && (C * 0.048 + b.slot * 0.37) % 1 < 0.84; b.rate += ((push ? v / clamp(v / 1.15, 2.2, 6) : 0) - b.rate) * (1 - Math.exp(-dt * 4)); let d = b.rate * TURN * dt;
    if (!push) { const on = ((own.crank - b.crank) % TURN + TURN) % TURN; if (on < 0.02 || on > TURN - 0.02) { d = on < 1 ? on : on - TURN; b.rate = 0; } else d = v < 1 && on > Math.PI ? -Math.min(TURN - on, 0.6 * TURN * dt) : Math.min(on, Math.max(b.rate, 0.6) * TURN * dt); } b.crank = (b.crank + d) % TURN;
  }
  // The pieces near by: both wheels, cranks, pedals, saddle, bar.
  fit(b, A, I) {
    const { k } = b, { F } = k, { cranks, pedal, saddle, bar } = F.loose, roll = -I[11] / F.radius % TURN, c = b.crank, seat = b.seat ?? 0.88, left = c + Math.PI, foot = a => [cranks.at[1] + pedal.reach * Math.cos(a), cranks.at[2] - pedal.reach * Math.sin(a)]; let p = 12; const put = L => { within(A, p, 0, L); p += 12; };
    for (const w of k.wheels) put(w.front ? bent(I[12], bar.axis, bar.at, w.x, w.y, w.z, roll) : turned(0, w.x, w.y, w.z, roll)); put(turned(0, ...cranks.at, cranks.drawn - c)); put(turned(0, pedal.x, ...foot(c), -tread(c))); put(turned(Math.PI, -pedal.x, ...foot(left), tread(left))); put(turned(0, 0, seat, saddle.z + (seat - saddle.y) * saddle.lean)); put(bent(I[12], bar.axis, bar.at, ...bar.at, 0));
  }
  // After dark: a small white lamp ahead and a red one behind, on every rented one and on four of five others.
  lamps = (L, dusk) => {
    const evening = smooth(0, 0.4, 2.5 - dusk); if (evening <= 0) return; for (const b of this.shown) {
      if (b.k.name !== 'ebike' && (b.slot * 0.618) % 1 > 0.8) continue; const { front: [[, y, z, r]], rear: [[, u, w, q]] } = b.k.F.lamps, A = b.M, on = b.alpha * evening * (1 - smooth(400, 510, b.far)), at = (y, z) => [A[1] * y + A[2] * z + A[3], A[5] * y + A[6] * z + A[7], A[9] * y + A[10] * z + A[11]], p = at(y, z), f = [-A[2], -A[6], -A[10]], near = on * (1 - smooth(60, 85, b.far)); if (on <= 0) continue;
      L.disc(...p, ...f, TAIL /* seen from all of the front, without the edge of a car's low beam */, r, 90 * on, LED); L.disc(...at(u, w), A[2], A[6], A[10], TAIL, q, 4 * on, RED); if (near > 0) L.beam(...p, ...f, DIPPED, 22, 700 * near, LED);
    }
  };
}
