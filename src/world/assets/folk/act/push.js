// What walkers push. The thing rolls evenly with the walker's way, not with the body: trunk and shoulders rise, fall and sway behind it and the elbows give way. The hands are placed once (Load in carry.js) and stay on the grips.
//   handtruck: a hand truck of its own (goods.work.js), tilted until its grips are where they suit whoever pushes and until its wheels stand on the ground, uphill and downhill too.   on: { load: 'cartons' | 'cases' | 'none', tint, handle, reach }
// The lean comes from the balance: 20 to 40 N at the height of the hands move the weight of the body 3 to 5 cm ahead of the feet, that is a trunk leaning 5 to 8 degrees from the hips to the neck, against none in people who just walk (measured on these bodies: -4 to 3; my estimate; that low handles make people lean more than high ones is measured: https://content.iospress.com/articles/work/wor0581).
// A hand rests on a grip at some 65 degrees to the forearm (Ergonomics 2013, doi 10.1080/00140139.2013.765602): the hold 'hammer'.
import * as K from '../pose.js'; import { B } from '../rig.js'; import { S, things, spin } from './solve.js'; import { grip } from './grips.js'; import { drift } from './track.js'; import { TRUCK } from './goods.work.js'; import { Load, going, slower } from './carry.js';
const { sin, cos, acos, atan2, hypot, PI } = Math, D = PI / 180, NONE = Float64Array.of(0, 0, 0, 1), WALK = 3 * D, TRUNK = [B.spine, B.spine1, B.spine2, B.neck, B.head], WAY = new Float64Array(20), INV = new Float64Array(4), QF = new Float64Array(4), clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, up = (L, i, a) => spin(L, i, 1, 0, 0, a);
// How steep the way is where somebody walks: the same share of the last three footprints as their place has (walk.js).
const grade = s => { const [, a, b, c] = s.F, p = s.p; return (a.g ?? 0) * (1 - p) * (1 - p) * .5 + (b.g ?? 0) * (.5 + p - p * p) + (c.g ?? 0) * p * p * .5; };
class Push extends Load {
  // Each body stands differently in its rest shape (women's trunks lean back by 6 degrees in it, men's by 3): so the lean that is added makes up what is missing. A walking trunk leans 3 degrees farther than the rest shape.
  constructor(C, p, q) { super(C, p, q); const { R } = this, want = R(5, 8) * D, line = a => { this.lean = a; const { T } = this.probe(), h = B.pelvis * 3, n = B.neck * 3; return atan2(T[n + 2] - T[h + 2], T[n + 1] - T[h + 1]); }, a = line(0), e = line(.2); this.calm = R(.45, .62); this.lean = (want - a - (1 - this.calm) * WALK) * .2 / (e - a); slower(p, .93, .95, .004); }
  hold(L, more = 0) { const a = this.lean + more; up(L, B.spine, a * .42); up(L, B.spine1, a * .34); up(L, B.spine2, a * .24); up(L, B.neck, -a * .50); up(L, B.head, -a * .35); }
  // Trunk and neck sway less, standing hardly at all (the truck does not turn with them), the head goes on as it does. Counted as they stand in space: in some walks the hips tilt back by 12 degrees and the spine makes up for it.
  before(C, p, L, s, time) { const k = .85 + (this.calm - .85) * going(p, s); K.mul(WAY, 0, L, 0, L, TRUNK[0] * 4); for (let n = 1; n < 5; n++) K.mul(WAY, n * 4, WAY, n * 4 - 4, L, TRUNK[n] * 4); for (let n = 0; n < 4; n++) K.mix(WAY, n * 4, WAY, n * 4, NONE, 0, n < 3 ? k : k / 2); for (let n = 0; n < 5; n++) { const a = n ? WAY : L, i = n ? n * 4 - 4 : 0; INV[0] = -a[i]; INV[1] = -a[i + 1]; INV[2] = -a[i + 2]; INV[3] = a[i + 3]; K.mul(L, TRUNK[n] * 4, INV, 0, WAY, n * 4); }
    this.hold(L, clamp(grade(s), -.08, .25) * 20 * D); up(L, B.spine1, .8 * D * drift(this.s + 3, time * .35)); }
}
class HandTruck extends Push {
  constructor(C, p, q) {
    super(C, p, q); const { R, me } = this, { on } = me, b = p.b, h = b.H * R(.560, .590), z = b.limbs.A * R(.60, .68), load = R.chance(.68) ? 'cartons' : 'cases', frame = R.pick(1, 1, 1, 2, 3, 6, 10, 10), goods = R.pick(1, 2, 2, 3, 4, 10); this.h = on.handle ?? clamp(h, .84, 1.12); this.z = on.reach ?? z; this.load = on.load ?? load; this.tint = on.tint ?? frame; this.goods = goods; this.block = [[0, .205], [.30, .41], [.19, .19]];
    const F = this.tilt(0), pr = this.probe(), [at, Y, Z] = F, g = [0, 1].map(i => grip(b, i, 'hammer', TRUCK.r)); for (const i of [0, 1]) this.take(pr, i, F, g[i], at.map((x, c) => x + Y[c] * TRUCK.up - Z[c] * TRUCK.back + (c ? 0 : (i ? -1 : 1) * TRUCK.wide / 2)), [[Z, Y, 0]]);
  }
  // Its frame [axle, up along it, out of its front] on ground that rises by g for every metre: the grips keep their place, the wheels go where the ground is.
  tilt(g) { const { up: u, back: w, wheel } = TRUCK, a = u + g * w, e = g * u - w, t = atan2(e, a) + acos(clamp((this.h - wheel - g * this.z) / hypot(a, e), -1, 1)), c = cos(t), n = sin(t); return [[0, this.h - u * c + w * n, this.z + u * n + w * c], [0, c, -n], [0, n, c]]; }
  after(C, p, b, L, s) { S.reset(); const [at, Y, Z] = this.frame = this.tilt(clamp(grade(s), -.35, .35)); K.basis(QF, ...Y, ...Z); this.hands(p, b, L, at, QF); if (!this.me.on.laid) { S.put('truck', at, Y, Z, this.tint); if (this.load !== 'none') S.put(this.load, at, Y, Z, this.goods); } things(p, S); }
}
export const LOADS = { handtruck: (C, p, q) => new HandTruck(C, p, q) };
