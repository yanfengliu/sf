// Footprints for the person behind the controls. The city moves this
// person first, including stops at walls. Only then can we advance a stride.
import { Reel } from './reel.js';
import { planted, swinging, wrap, STANCE } from './walk.js';
import { GAITS } from './act/gait.js';

const { atan2, cos, exp, hypot, max, min, PI, sin } = Math;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x));
const smooth = x => x * x * (3 - 2 * x);
const STAIR_TURN = .7;
const mix = (x, y, t) => x + (y - x) * t;

// Estimate the blend and step length at footfall, independently
// of the fraction of the frame already spent on the next step.
const pace = v => smooth(clamp((v - 2.15) / 1.25));
const stride = (v, run) => mix(clamp(.36 + v * .22, .4, .79), clamp(v / 3.35, .72, 1.65), run);

// Turn at most twelve radians per second, then ease in exponentially.
function facingAt(angle, heading, dt) {
  // An exact reversal has two equally short arcs. Subtracting world
  // positions can pick a different side at each refresh rate.
  const turn = wrap(heading - angle), edge = 12 / 22;
  const d = Math.abs(turn) > PI - 1e-6 ? PI : turn;
  if (Math.abs(d) <= edge) return angle + d * (1 - exp(-dt * 22));
  const cap = (Math.abs(d) - edge) / 12;
  return angle + (cap >= dt ? Math.sign(d) * 12 * dt
    : d - Math.sign(d) * edge * exp((cap - dt) * 22));
}

function settle(a, o, u, height) {
  const t = smooth(clamp(u));
  // A foot moving to another tread has to go up before crossing
  // the riser, or cross it before dropping to a lower tread.
  const d = o.y - a.y;
  const v = height <= .1 ? t : d > .055 ? smooth(clamp((u - .32) / .68)) : d < -.055 ? smooth(clamp(u / .68)) : t;
  o.x = mix(a.x, o.x, v);
  o.z = mix(a.z, o.z, v);
  o.y = mix(a.y, o.y, t);
  for (const k of ['pitch', 'toe', 'nx', 'ny', 'nz']) o[k] = mix(a[k], o[k], v);
  o.yaw = a.yaw + wrap(o.yaw - a.yaw) * v;
  o.y += height * sin(PI * clamp(u));
}
// Keep the heel and the two joints of the forefoot clear of a riser
// when changing the landing in mid-air. Sample along the shoe on steps.
function clearStep(o, g, floor) {
  const cp = cos(o.pitch), sp = sin(o.pitch), ct = cos(o.toe), st = sin(o.toe);
  const u = sin(o.yaw), v = cos(o.yaw);
  const heel = -g.heel * cp + g.h * sp;
  const ball = g.ball * cp + (g.h - g.th) * sp + g.th * st;
  const y = g.ball * sp - (g.h - g.th) * cp - g.th * ct;
  const tip = ball + g.tip * ct;
  const front = floor(o.x + u * tip, o.z + v * tip) - y - g.tip * st;
  const mid = floor(o.x + u * ball, o.z + v * ball) - y;
  const back = floor(o.x + u * heel, o.z + v * heel) + g.heel * sp + g.h * cp;
  const lift = max(front, mid, back) - o.y;
  if (lift > 0 && lift < .4) o.y += lift + .002;
}
const print = side => ({ side, x: 0, y: 0, z: 0, nx: 0, ny: 1, nz: 0, stair: 0, g: 0, yaw: 0, rise: .36, lift: .03, strike: 0, off: 0, clearance: 0 });

export class Driver {
  constructor(crowd) {
    const C = this.crowd = crowd, p = this.person = C.person({ variant: 'Male_Adult_02', seed: 27, tall: 1 });
    const M = C.M, sex = p.v.it.sex;
    const a = M.get(M.names(/^walk_neutral/, sex)[0]);
    p.gait = [a, a, 0];
    p.idle = new Reel(M, 'look', sex, p.seed, 5);
    p.w = this;
    // Trailing, planted and the next landing of each foot. An early
    // lift can put both feet in motion before the next footfall.
    this.F = [null, print(1), print(0), print(1), print(0)];
    this.active = false;
    this.L0 = .72;
    this.run = this.p = this.v = this.duck = 0;
    this.floor = (x, z) => {
      const walker = this.c.sf.inside?.walker, h = walker?.h;
      if (h) {
        const W = h.ways, [a, b] = W.toPlan(x, z);
        return h.y + (W.floor(a, b, walker.feet + .25)?.y ?? walker.feet);
      }
      return walker ? walker.floor(x, z, this.y + 1.3) : this.c.sf.groundAt(x, z, this.y + 1.3);
    };
    C.driver = this;
    if (!C.acts) C.more();
  }
  remove() {
    const C = this.crowd;
    if (C.draw.visitor) C.draw.visitor.w = -1;
    C.driver = null;
    C.remove(this.person);
  }
  share() { return this.run; }
  phase(s, trace) {
    const side = s.F[2].side, d = (1 + trace.mid[1 - side] - trace.mid[side]) % 1;
    return trace.mid[side] + (s.p - .5) * (s.p < .5 ? 1 - d : d);
  }
  where(o) { o.x = this.x; o.y = this.y; o.z = this.z; o.w = this.yaw; return o; }
  target(f, ahead, strength, angle = this.yaw, cx = this.x, cz = this.z, bearing = angle) {
    const side = f.side ? -1 : 1, width = side * mix(.106, .053, strength);
    const sn = sin(bearing), cs = cos(bearing);
    let x = cx + sn * ahead + cs * width;
    let z = cz + cs * ahead - sn * width;
    if (strength && f.locked && hypot(f.plannedX - x, f.plannedZ - z) < .11) {
      if (Math.abs(f.y - this.y) > .065) this.steps = .58;
      return f;
    }
    const floor = this.floor;
    let h = floor(x, z);
    f.locked = false;
    // Land with the toe clear of the next riser. Keep that tread when
    // the estimate of the next step changes by a few centimetres.
    const g = this.person.b.foot[f.side], toe = g.ball + g.tip + .008, heel = g.heel + .008;
    const forward = angle + side * .09, u = sin(forward), v = cos(forward);
    const front = floor(x + u * toe, z + v * toe), back = floor(x - u * heel, z - v * heel);
    const rise = front - back;
    if (Math.abs(rise) > .075 && Math.abs(rise) < .48 &&
        (Math.abs(floor(x + sn * .04, z + cs * .04) - h) < .005 || Math.abs(floor(x - sn * .04, z - cs * .04) - h) < .005)) this.steps = .58;
    if (this.steps > 0) {
      f.plannedX = x; f.plannedZ = z;
      // The toe may overhang on a descent. The heel may overhang
      // on an ascent. Neither may be buried inside the higher step.
      const dir = front > h + .05 ? -1 : back > h + .05 ? 1 : 0;
      if (dir) {
        let lo = 0, hi = dir < 0 ? toe : heel;
        for (let j = 0; j < 10; j++) {
          const d = (lo + hi) * .5, at = dir < 0 ? toe - d : d - heel;
          if (floor(x + at * u, z + at * v) > h + .05) lo = d;
          else hi = d;
        }
        x += dir * u * hi; z += dir * v * hi;
      }
      // A short turning step can put the new heel on the previous toe.
      // Separate parallel shoes sideways only on the same clear tread.
      const mate = f === this.F[3] ? this.F[2] : f === this.F[4] ? this.F[3] : null;
      if (strength && mate && Math.abs(h - mate.y) < .05 && Math.abs(wrap(forward - mate.yaw)) < .25) {
        const a = x - mate.x, b = z - mate.z, nu = sin(mate.yaw), nv = cos(mate.yaw);
        const gap = (a * nv - b * nu) * side, align = nu * sn + nv * cs;
        if (align > .75 && gap > -heel && gap < .1 && Math.abs(a * nu + b * nv) < heel + toe) {
          const d = side * min(.19, (.1 - gap) / align);
          const ax = x + d * cs, az = z - d * sn;
          if (Math.abs(floor(ax, az) - h) < .005 &&
              floor(ax + u * toe, az + v * toe) <= h + .05 && floor(ax - u * heel, az - v * heel) <= h + .05) {
            x = ax; z = az;
          }
        }
      }
      f.locked = !!strength;
    }
    f.x = x; f.z = z;
    const y = f.y = Math.abs(h - this.y) < .36 + Math.abs(ahead) * .4 ? h : this.y;
    const dx = floor(x + .07, z) - floor(x - .07, z), dz = floor(x, z + .07) - floor(x, z - .07);
    const mx = Math.abs(dx) < .073 ? dx / .14 : 0, mz = Math.abs(dz) < .073 ? dz / .14 : 0;
    f.ny = 1 / hypot(mx, 1, mz); f.nx = -mx * f.ny; f.nz = -mz * f.ny;
    f.g = angle === bearing ? sn * mx + cs * mz : sin(angle) * mx + cos(angle) * mz;
    const step = y - this.y - f.g * ahead;
    f.stair = step > .07 ? 1 : step < -.07 ? -1 : 0;
    f.yaw = forward;
    f.strike = strength * (f.stair ? .025 : mix(.27, .09, this.run));
    f.off = strength * mix(.86, 1.02, this.run);
    // An overhanging toe cannot support a full roll off the edge.
    if (this.steps && front < h - .05) f.off *= .6;
    f.lift = .025 + .09 * this.run + (f.stair ? .06 : 0);
    return f;
  }
  // Aim along the resolved path. While turning on stairs, rotate the
  // foot toward the predicted facing without changing its tread.
  predict(f, left) {
    if (!this.steps) return this.target(f, this.lead + left, 1);
    const turn = facingAt(this.yaw, this.heading, min(.29, STAIR_TURN * left / max(.6, this.speed)));
    return this.target(f, this.lead + left, 1, turn, this.x, this.z, this.heading);
  }
  move(c, y, dt) {
    this.c = c;

    const { x, z } = c.cam.position, p = this.person, C = this.crowd;
    const dx = x - this.x, dz = z - this.z, distance = hypot(dx, dz);
    const prevTread = this.tread, rise = y - this.y;
    let riser = -1;
    const reset = !Number.isFinite(distance) || distance > .24 + 7 * dt || Math.abs(rise) > .6;
    if (reset) {
      this.steps = this.lastRise = 0; this.since = Infinity;
      this.pivot = false;
      this.tread = .34;
    } else {
      this.since += distance;
      this.steps = max(0, this.steps - dt);
      if (this.active && this.steps > 0 && this.F[3].locked && Math.abs(this.F[3].y - y) > .06) this.steps = .58;
      if (Math.abs(rise) > max(.064, distance * .42)) {
        // Footfall can precede a riser in the same frame. Measure
        // the distance between the two edges to estimate tread depth.
        let lo = 0, hi = 1;
        const mid = (this.y + y) * .5;
        for (let k = 0; k < 5; k++) {
          const t = .5 * (lo + hi);
          if ((this.floor(this.x + t * dx, this.z + t * dz) - mid) * rise < 0) lo = t;
          else hi = t;
        }
        const rest = distance * (1 - hi), span = this.since - rest;
        // Retracing a step crosses the same edge twice.
        if (this.lastRise * rise > 0 && span > .225 && span < .46) this.tread = mix(this.tread, span, .48);
        this.lastRise = rise;
        this.since = rest; riser = distance - rest;
        this.steps = .58;
      }
      if (!this.steps) this.tread = .34;
    }
    this.x = p.x = x; this.y = p.y = y; this.z = p.z = z;
    this.duck = c.sf.inside?.walker?.duck ?? 0;
    const F = this.F;
    if (reset) {
      this.rise = y;
      this.yaw = c.yaw + PI;
      this.along = 1;
      for (let i = 1; i < 4; i++) this.target(F[i], 0, 0);
      this.v = this.run = this.p = 0;
      this.active = false;
      this.stop = this.resume = null;
      p.born = true;
      return;
    }
    if (!p.go && C.acts && C.M.names(/^run_neutral/, p.v.it.sex).length) GAITS.run(C, p, {});
    const speed = dt > 0 ? distance / dt : 0, rate = 1 - exp(-dt * 16);
    const entry = this.v, running = this.run, facing = this.yaw, along = this.along;
    this.v += (speed - this.v) * rate;
    this.rise += (y - this.rise) * (this.steps > 0 ? 1 - exp(-dt * 10) : 1);
    const run = pace((entry + this.v) / 2);
    this.run += (run - this.run) * rate;
    // Braking through zero on a U-turn can take less than a frame.
    // Keep the same step through tiny nonzero movement.
    if (speed > .045 || this.active && speed > 1e-5 && entry > .35) {
      const heading = atan2(dx, dz);
      this.yaw = facingAt(facing, heading, dt * (this.steps > 0 ? STAIR_TURN : 1));
      if (!this.active) {
        const ahead = this.floor(x + sin(heading) * .36, z + cos(heading) * .36);
        if (Math.abs(ahead - y) > .105 && Math.abs(ahead - y) < .45 &&
            Math.abs(this.floor(x + sin(heading) * .3, z + cos(heading) * .3) - ahead) < .005) this.steps = .58;
      }
      // A reversal on stairs needs a short recovery step. Otherwise
      // the planted leg has to stretch or both shoes leave the floor.
      if (!this.active || !this.steps || this.stop) this.pivot = false;
      else if (cos(heading - this.heading) < -.1 && cos(heading - facing) < -.1) this.pivot = true;
      const length = this.pivot ? .17 : this.steps ? this.tread : stride(this.v, this.run);
      if (this.pivot) this.length = min(this.length, length);
      if (this.stop) {
        this.resume = { time: 0, from: this.poseFeet.map(o => ({ ...o })) };
        this.active = false;
      }
      if (this.resume) {
        this.resume.time += dt;
        if (this.resume.time > .14) this.resume = null;
      }
      if (!this.active) {
        this.stop = null;
        F[4].locked = false;
        F[1].clearance = F[2].clearance = 0;
        this.active = true;
        this.p = .43;
        F[1].support = 1.43;
        F[2].support = 1.15;
        F[2].off = .72;
        this.length = this.steps > 0 ? this.tread : clamp(.48 + speed * .12, .5, .82);
      }
      // The stance already on the ground owns a fixed distance. Do not
      // stretch a walking step to sprint length while the sole is planted.
      const rest = (1 - this.p) * this.length;
      this.along += (clamp(cos(heading - mix(facing, this.yaw, .5))) - this.along) * rate;
      const lead = this.steps > 0 ? .06 : length * mix(.47, .2, this.run) * this.along;
      if (distance >= rest) {
        // A planned stair owns its tread. On the level, place the
        // shoe at the crossing itself, even during a long frame.
        const stair = this.steps > 0 || F[3].locked;
        const part = clamp(rest / distance);
        const landed = 1 - exp(-dt * 16 * part);
        const v = entry + (speed - entry) * landed;
        const blend = stair ? this.run : running + (pace((entry + v) / 2) - running) * landed;
        this.length = stair ? (rest < riser && !this.pivot ? prevTread : length) : stride(v, blend);
        this.pivot = false;
        this.p = (distance - rest) / this.length;
        const next = F[3];
        F[3] = F[4]; F[4] = F[1]; F[1] = F[2]; F[2] = next;
        F[4].locked = false;
        next.clearance = 0;
        next.support = mix(1.19, .46, blend);
        if (stair) {
          if (!next.locked) this.target(next, lead - length * this.p, 1);
        } else {
          const angle = facingAt(facing, heading, dt * part);
          const to = clamp(cos(heading - mix(facing, angle, .5)));
          const distanceAhead = this.length * mix(.47, .2, blend) * mix(along, to, landed);
          this.target(next, distanceAhead, 1, angle, x - (1 - part) * dx, z - (1 - part) * dz);
        }
      } else this.p += distance / this.length;
      // Release a planted foot early when a sharp reversal would
      // carry it beyond the leg's reach. Finish rolling on its toe.
      for (let j = 1; j <= 2; j++) {
        const f = F[j], age = this.p + 2 - j;
        if (age > f.support) continue;
        const ax = x - f.x, az = z - f.z, reach = hypot(ax, az);
        const turn = wrap(this.yaw - f.yaw);
        // Keep a forward-turned foot planted as the torso catches up.
        if (Math.abs(turn) > .78 && (!this.steps || turn * (this.yaw - facing) >= 0))
          f.support = min(f.support, age + .13);
        const extent = .33 + .21 * clamp(cos(f.yaw - heading));
        if (reach > extent - .17 && ax * dx + az * dz > 0) {
          const left = (extent - reach) / this.length;
          const end = age + max(this.steps ? .12 : 0, left);
          f.support = min(f.support, end);
        }
        if (this.steps && j === 2) f.support = max(f.support, 1);
      }
      this.lead = lead;
      this.nextLength = length;
      // Only redirect a locked landing near toe-off. Test the phase
      // at the start of the frame, before moving through that window.
      this.heading = heading; this.speed = speed;
      if (!F[3].locked || F[1].support >= 1 && this.p - distance / this.length < .3)
        this.predict(F[3], this.length * (1 - this.p));
    } else if (this.active) {
      // Finish the swing where we actually stopped. Settle one shoe
      // at a time, lifting it for the last short step into a resting pose.
      if (!this.stop) {
        if (!this.poseFeet) { this.active = false; return; }
        this.resume = null;
        this.stop = { time: 0, from: this.poseFeet.map(o => ({ ...o })) };
        for (let i = 1; i < 4; i++) this.target(F[i], 0, 0);
      }
      this.stop.time += dt;
      if (this.stop.time > .34) {
        this.stop = null;
        this.active = false;
        this.p = 0;
      }
    }
  }
  pose(c) {
    const { F, person: p, p: t } = this, b = p.b, run = this.run, A = F[2];
    const strength = this.active ? smooth(clamp(this.v / 1.0)) : 0;
    this.poseFeet ??= [{}, {}];
    for (let i = 0; i < 2; i++) {
      const f = i === A.side ? A : F[1], age = t + (i === A.side ? 0 : 1);
      const g = b.foot[i], o = c.foot[i], stay = f.support ?? 1.19;
      if (this.stop || !this.active) {
        planted(f, g, .2, o);
        if (this.stop) {
          const a = this.stop.from[i], u = clamp((this.stop.time - (i === A.side ? .16 : 0)) / .18);
          settle(a, o, u, this.steps > 0 ? .19 : .05);
        }
      } else if (age <= stay) planted(f, g, age * STANCE / max(.001, stay), o);
      else {
        const u = (age - stay) / (2 - stay);
        const next = f !== A ? F[3] : this.steps && F[4].locked ? F[4]
          : this.predict(F[4], this.nextLength + this.length * (1 - age));
        // A descending heel reaches the first drop before the body.
        const stair = this.steps || next.stair;
        if (stair && Math.abs(next.y - f.y) > .07) {
          next.stair = Math.sign(next.y - f.y);
          next.lift = .09;
        }
        swinging(f, next, g, u, o);
        const lift = sin(PI * u) ** 2;
        o.y += (.19 * run + (stair ? .025 : 0)) * lift;
        if (stair && next.y < f.y - .06) {
          // Carry the heel forward over the riser before descending.
          o.x += .065 * lift * sin(o.yaw);
          o.z += .065 * lift * cos(o.yaw);
          o.y += .062 * lift;
        }
        const d = hypot(o.x - this.x, o.z - this.z);
        const reach = .47 + .08 * run + max(0, o.y - this.y - .14) * .33;
        if (d > reach) {
          const q = (1 - reach / d) * smooth(clamp(u * 5)) * smooth(clamp(stair ? (.82 - u) * 4 : (1 - u) * 6));
          o.x = mix(o.x, this.x, q);
          o.z = mix(o.z, this.z, q);
        }
        // Retain the extra lift after a toe clears the riser, then
        // ease it away by touchdown instead of dropping in one frame.
        if (stair && !this.resume) {
          const y = o.y, fade = smooth(clamp((1 - u) * 1.7));
          clearStep(o, g, this.floor);
          const early = u < .2 ? (this.poseFeet[i].y ?? y) - y : 0;
          f.clearance = max(f.clearance, (o.y - y) / max(fade, .1), early);
          o.y = max(o.y, y + f.clearance * fade);
        }
      }
      if (this.resume) settle(this.resume.from[i], o, this.resume.time / .14, this.steps > 0 ? .19 : .055);
      if (this.steps && (this.resume || this.stop)) clearStep(o, g, this.floor);
      o.knee = 0;
      Object.assign(this.poseFeet[i], o);
    }
    const side = A.side ? -1 : 1, bob = cos(2 * PI * t);
    const sway = .024 * strength * side * sin(PI * t);
    c.x = this.x + sway * cos(this.yaw); c.z = this.z - sway * sin(this.yaw);
    const ground = this.rise;
    c.y = ground + b.ankle + b.L * .986 - this.duck - strength * (.023 + bob * .028) + run * (.028 - .05 * cos(2 * PI * (t - .25)));
  }
}
