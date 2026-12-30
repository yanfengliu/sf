// The walker's eye stays in charge of doors, stairs and exits. Put the
// display camera on a separate, retractable arm for an over-the-shoulder view.
import * as THREE from 'three';
import { Driver } from '../world/assets/folk/stride.js';
const { clamp, smoothstep } = THREE.MathUtils;
const ease = (dt, tau) => 1 - Math.exp(-dt / tau);
const radius = .14;

// An arm that just grazes a doorway can lose two metres in a frame.
// Leave room to pull in. At distance q along a display arm of length t,
// require an extra margin (t - q) * soften before the nearby side of a
// wall or door. The tip keeps the same clearance as the hard test.
const armBox = new Float64Array(9);
// Shared by successive casts. Each segment can be listed in several
// grid cells, and the second cast must see the walls afresh.
let checked = new Uint32Array(0), visit = 0;
function shortening(t, soft, gapFloor) {
  // Coordinates are reversed for axes pointing away from the arm.
  // On each axis: a - soft*(t-q) <= v*q <= b + soft*(t-q).
  // Find the first t where the three intervals can share a q in [0,t].
  // Keep a shoulder-width lane usable beside a parallel wall.
  const gap = Math.max(armBox[0], -armBox[1], armBox[3], -armBox[4], armBox[6], -armBox[7]);
  soft = Math.min(soft, Math.max(1, soft / .92) * Math.max(gapFloor, gap * 1.8));
  let first = 0;
  for (let j = 0; j < 9; j += 3) {
    const a = armBox[j], b = armBox[j + 1], v = armBox[j + 2];
    if (v <= soft) first = Math.max(first, a / soft);
    first = Math.max(first, -b / soft);
    if (v <= soft) continue;
    first = Math.max(first, a / v);
    for (let k = 0; k < 9; k += 3) if (j !== k) {
      const w = armBox[k + 2];
      first = Math.max(first, ((w + soft) * a - (v - soft) * armBox[k + 1]) / ((v + w) * soft));
      if (w < soft) first = Math.max(first, ((soft - w) * a + (v - soft) * armBox[k]) / ((v - w) * soft));
    }
  }
  return Math.min(t, first);
}

// Intersect the arm with the padded box around one vertical segment.
// t is measured along the arm. A short end wall counts even at a grazing angle.
export function cut(t, x, y, z, dx, dy, dz, a, b, c, d, bottom, top, r = radius, soft = 0, gapFloor = .24) {
  const pad = r + soft * t;
  if (Math.max(y, y + dy * t) < bottom - pad || Math.min(y, y + dy * t) > top + pad ||
      Math.min(x, x + dx * t) > Math.max(a, c) + 2 * pad || Math.max(x, x + dx * t) < Math.min(a, c) - 2 * pad ||
      Math.min(z, z + dz * t) > Math.max(b, d) + 2 * pad || Math.max(z, z + dz * t) < Math.min(b, d) - 2 * pad) return t;
  const length = Math.hypot(c - a, d - b), u = length ? (c - a) / length : 1, v = length ? (d - b) / length : 0;
  const px = x - a, pz = z - b;
  let lo = 0, hi = t;
  for (let axis = 0; axis < 3; axis++) {
    const p = axis === 0 ? px * u + pz * v : axis === 1 ? pz * u - px * v : y;
    const k = axis === 0 ? dx * u + dz * v : axis === 1 ? dz * u - dx * v : dy;
    const left = (axis === 2 ? bottom : 0) - r - p, right = (axis === 0 ? length : axis === 2 ? top : 0) + r - p;
    if (soft) {
      armBox[axis * 3] = k < 0 ? -right : left;
      armBox[axis * 3 + 1] = k < 0 ? -left : right;
      armBox[axis * 3 + 2] = Math.abs(k);
      continue;
    }
    if (Math.abs(k) < 1e-8) { if (left > 0 || right < 0) return t; }
    else if (k > 0) { lo = Math.max(lo, left / k); hi = Math.min(hi, right / k); }
    else { lo = Math.max(lo, right / k); hi = Math.min(hi, left / k); }
    if (hi < lo) return t;
  }
  return soft ? shortening(t, soft, gapFloor) : lo;
}

// The entrance strip in a floor plan ends at the pavement. A camera
// looking through the open doorway can still be on the street.
function passage(sf, h, x, z, u, v, feet) {
  for (const { h: owner, g: door } of sf.inside.walker.gates) {
    const g = door.mouth ?? door;
    if (owner !== h || Math.abs(feet - g.y) > (door.mouth ? 1.15 : .26)) continue;
    const a = x - g.at[0], b = z - g.at[1], [m, n] = g.n;
    const d = -(a * m + b * n), out = -(u * m + v * n);
    if (out <= 0 || d + out < -.18 || Math.abs(a * n - b * m) > g.w / 2 + .2) continue;
    if (!door.mouth && d < .08 && !(sf.inside.hinges.front(h.i, g.door)?.open > .86)) continue;
    return g;
  }
}

function house(sf, h, x, y, z, dx, dy, dz, feet, soften) {
  const W = h.ways, A = W.wall, f = W.frame, [a, b] = W.toPlan(x, z);
  const u = dx * f[2] + dz * f[3], v = dx * f[4] + dz * f[5];
  const reach = Math.hypot(dx, dy, dz), n = Math.ceil(reach / .16);
  soften ??= Math.min(1.26, .52 * reach);
  // A terrace has room to move the arm past the posts. Start at a
  // narrow clearance and widen it after entering the covered hall.
  for (const g of W.gates) if (g.mouth) {
    const d = (a - g.at[0]) * g.n[0] + (b - g.at[1]) * g.n[1];
    soften = Math.min(soften, .14 + 1.26 * smoothstep(d, .7, 2.8));
  }
  let t = 1, last = -1;
  if (checked.length < A.length / 6) checked = new Uint32Array(A.length / 6);
  if (++visit === 0xffffffff) { checked.fill(0); visit = 1; }
  const width = W.grid[2], rows = W.grid[3];
  const gate = passage(sf, h, a, b, u, v, feet);
  if (gate) {
    // The same arm is outdoors just before the porch takes over.
    // Ease in the extra turn clearance inside the mouth of the recess.
    const out = (gate.at[0] - a) * gate.n[0] + (gate.at[1] - b) * gate.n[1];
    soften *= 1 - (gate.over ? smoothstep(out, -.85, 0) : smoothstep(out, 0, gate.reach + .38));
  }
  for (let i = 0; i <= n && i / n <= t; i++) {
    const k = i / n, X = a + k * u, Z = b + k * v, Y = y - h.y + k * dy;
    let through = false;
    if (gate) {
      const ex = X - gate.at[0], ez = Z - gate.at[1], [m, l] = gate.n;
      const d = -ex * m - ez * l;
      if (d > -.18) {
        const outside = d > gate.reach + radius;
        const edge = Math.abs(ex * l - ez * m);
        if (outside ? sf.groundAt(x + k * dx, z + k * dz, y) > h.y + Y - radius
                    : edge > gate.w * .5 - radius || Y > (gate.over ? gate.over - radius : gate.y + 1.89) || Y < gate.y + radius) {
          t = Math.max(0, (i - 1) / n);
          break;
        }
        through = true;
      }
    }
    if (!through) {
      const room = W.floor(X, Z, feet);
      if (room && !room.gate && (room.room < 0 || sf.inside.walker.room < 0) && Math.abs(room.y - feet) > .02) {
        // A step above walking reach drops out of the floor query.
        // Shorten the arm before it reaches that discontinuity.
        const lift = room.y - feet;
        if (lift > .03) t = Math.min(t, k + Math.max(0, .42 - lift) / (1.15 * reach * smoothstep(lift, .03, .2)));
        // Reserve headroom as the arm nears the underside of the flight.
        const gap = room.over - radius - Y;
        if (gap > 0 && dy > 0) t = Math.min(t, k + gap / (dy + .95 * reach * smoothstep(Math.abs(lift), .02, .15)));
      }
      if (!room || room.gate && i > 0 && !W.floor(a, b, feet)?.gate ||
          Y > room.over - radius || Y < room.y + radius) {
        t = Math.max(0, (i - 1) / n);
        break;
      }
    }
    const cell = W.cell(X, Z);
    if (cell === last || cell < 0) continue;
    last = cell;
    // The walking grid includes walls within .4 m of each one-metre
    // cell. The soft part of the boom reaches 1.4 m. Include neighbours
    // while it could cross the cell edge, before that wall becomes hard.
    const col = cell % width, row = (cell - col) / width;
    const pad = radius + soften * (t - k) > .4 ? 1 : 0;
    const top = Math.min(row + pad, rows - 1), right = Math.min(col + pad, width - 1);
    for (let r = Math.max(0, row - pad); r <= top; r++) {
      for (let c = Math.max(0, col - pad); c <= right; c++) {
        const near = r * width + c;
        for (let j = W.start[near]; j < W.start[near + 1]; j++) {
          const item = W.item[j], wall = item >> 2;
          if (item & 3 || checked[wall] === visit) continue;
          checked[wall] = visit;
          const p = wall * 6;
          t = cut(t, a, y - h.y, b, u, dy, v, A[p], A[p + 1], A[p + 2], A[p + 3], A[p + 4], A[p + 5], radius, soften);
        }
      }
    }
  }
  // Hinges are world coordinates. A folded panel returns to its track
  // from the centre joint. Use the same angle as the door shader.
  // A leaf can sweep across a stationary player's shoulder. Keep
  // the wider part of the taper close to both halves of the door,
  // even at rest, so the arm needn't jump when the door starts.
  const hinges = sf.inside.hinges, doorSpread = .77;
  for (const room of h.rooms.values()) if (room.slot >= 0) for (const q of room.hung ?? []) {
    if (Math.abs(q.x - x) > 6 || Math.abs(q.z - z) > 6) continue;
    const moving = hinges.moved.get(h.i + ':' + q.door);
    const j = moving?.list.findIndex(leaf => leaf.mark === q.mark);
    const angle = moving?.turned[j] ?? hinges.front(h.i, q.door)?.inner?.[q.mark] ?? 0, C = Math.cos(angle), S = Math.sin(angle), m = q.fold ? .5 : 1;
    const ex = q.x + (q.vx * C - q.vz * S) * m, ez = q.z + (q.vx * S + q.vz * C) * m;
    t = cut(t, x, y, z, dx, dy, dz, q.x, q.z, ex, ez, q.y0, q.y1, radius, soften, doorSpread);
    if (q.fold) t = cut(t, x, y, z, dx, dy, dz, ex, ez, q.x + q.vx * C, q.z + q.vz * C, q.y0, q.y1, radius, soften, doorSpread);
  }
  return t;
}

function street(sf, x, y, z, dx, dy, dz, arm) {
  let t = 1, last, rise = 0, weight = 0;
  const n = Math.ceil(Math.hypot(dx, dy, dz) / .28);
  for (let i = 0; i <= n && i / n <= t; i++) {
    const k = i / n, X = x + k * dx, Z = z + k * dz;
    const ground = sf.groundAt(X, Z, y);
    const gap = y + k * dy - radius - ground;
    // Fit one grade to the arm samples, through the walker's feet.
    // The pivot sits 1.12 m above them (eye height less .56).
    if (k) { rise += k * (ground + 1.12 - y); weight += k * k; }
    if (gap < 0) { t = Math.max(0, (i - 1) / n); break; }
    // Shorten before a hill reaches the arm, preserving the tip radius.
    if (gap < .75 * (t - k)) t = k + gap / .75;
    const list = sf.solids?.near(X, Z);
    if (!list || list === last) continue;
    last = list;
    for (const o of list) {
      if (o.b[0] > Math.max(x, x + dx) + .3 || o.b[1] > Math.max(z, z + dz) + .3 ||
          o.b[2] < Math.min(x, x + dx) - .3 || o.b[3] < Math.min(z, z + dz) - .3) continue;
      let a = o.p.at(-1);
      for (const b of o.p) {
        t = cut(t, x, y, z, dx, dy, dz, a[0], a[1], b[0], b[1], o.base ?? -1e6, o.top);
        a = b;
      }
    }
  }
  arm.grade = weight ? rise / weight : 0;
  return t;
}

export class Shoulder {
  constructor() {
    this.distance = 3.25;
    this.eye = new THREE.PerspectiveCamera();
  }
  zoom(n) { this.distance = clamp(this.distance * Math.exp(n), 1.75, 6); }
  start(c) {
    const real = c.sf.engine.camera;
    c.cam = this.eye.copy(real);
    this.length = 0;
    this.rise = 0;
    this.snap = true;
    c.tpitch = clamp(c.pitch, -.5, -.13);
    c.fov = 58;
  }
  stop(c) {
    this.driver?.remove();
    this.driver = null;
    c.sf.engine.walker = null;
    c.cam = c.sf.engine.camera;
  }
  place(c, dt) {
    const sf = c.sf, real = sf.engine.camera, p = c.cam.position, yaw = c.yaw;
    const walker = sf.inside?.walker, h = walker?.h;
    const ready = sf.dress?.people;
    const high = c.drop && p.y > c.foot + 2.15;
    real.position.copy(p); real.quaternion.copy(c.cam.quaternion); real.fov = c.cam.fov;
    if (high || !ready) { this.driver?.remove(); this.driver = null; sf.engine.walker = null; return; }
    if (!this.driver) this.driver = new Driver(ready);
    sf.engine.walker = p;
    const base = h ? h.y + walker.feet : walker ? walker.floor(p.x, p.z, p.y) : sf.groundAt(p.x, p.z, p.y);
    this.driver.move(c, base, dt);
    // The same exposure and colour temperature as the room in this view.
    const lit = ready.draw.visitor, eye = h && sf.inside.eye;
    if (eye) {
      const k = 3.6 * 2 ** (eye.adapted ?? eye.key[0]) / (sf.engine.sky.gain ?? 1);
      const [r, g, b] = eye.wb;
      lit.set(k / Math.max(.04, r * r), k / Math.max(.04, g * g), k / Math.max(.04, b * b), this.driver.person.row);
    } else lit.w = -1;
    const onSill = h && walker.room === -1 && h.ways.floor(walker.x, walker.z, walker.feet)?.gate;
    const target = h && !onSill ? Math.min(this.distance, 2.35) : this.distance;
    const L = this.boom = this.snap || !this.boom ? target : this.boom + (target - this.boom) * ease(dt, .16);
    const co = Math.cos(yaw), sn = Math.sin(yaw);
    const pitch = clamp(c.pitch, -1.19, .48), cy = Math.cos(pitch);
    // A stepped entrance still belongs to the hall. The walker's
    // eye rises a whole tread at once. Move the arm pivot smoothly
    // across it without delaying turns or collision checks.
    const steps = h && h.ways.steps[walker.room]?.step;
    let low = p.y - .56;
    if (steps && steps === this.steps && !this.snap) {
      const rate = Math.max(dt * 1.85, Math.abs(low - this.level) - .18);
      low = clamp(low, this.level - rate, this.level + rate);
    }
    this.level = low;
    const toward = h && walker.gates.length ? .17 : .31;
    const side = this.side = this.snap || this.side === undefined ? toward : this.side + (toward - this.side) * ease(dt, .12);
    let dx = L * sn * cy + co * side, dz = L * co * cy - sn * side, dy = -L * Math.sin(pitch);
    const arm = h ? house(sf, h, p.x, low, p.z, dx, dy, dz, walker.feet) : street(sf, p.x, low, p.z, dx, dy, dz, this);
    const length = L * arm;
    if (this.snap || length <= this.length) {
      this.length = length;
      this.extend = 0;
    } else {
      // A doorpost or lintel can uncover the full street in a single
      // frame. Pull back gradually without delaying collision response.
      const open = length - this.length;
      const speed = Math.min(open / .1, 2.45 + 3 * smoothstep(this.length, 1.5, 2.2));
      const gain = (speed - this.extend) * ease(dt, .055);
      this.length += Math.min(open, speed * dt - gain * .055);
      this.extend += gain;
    }
    const close = 1 - smoothstep(this.length, .52, 1.85);
    const k = this.length / L;
    dx *= k; dz *= k;
    // As the wall approaches, rise above the near shoulder to keep
    // the way ahead in sight and leave room for the head.
    // Use the same clearance over the walker and at the lens. Crossing
    // a low door frame otherwise jumps between two ceiling heights.
    const ceiling = h ? h.y + walker.over - radius : base + 4;
    const gate = onSill;
    // On a short arm a single tread can move the head from one
    // edge of the frame to the other. Keep the lens above it while
    // the eye eases onto the landing, even when leaving sideways.
    const tight = steps && !gate ? 1 - smoothstep(this.length, .5, 1.05) : 0;
    const pivot = low + tight * clamp(base + 1.12 - low, 0, .071);
    let height = Math.min(ceiling, pivot + dy * k + close * (gate ? .74 : 1.06 + .21 * (1 - smoothstep(this.length, .1, .55))));
    if (h && close > 0 && k > 0) {
      // Check the final, higher sightline too. A door lintel or the
      // underside of a flight may be above the original arm.
      // Offset the final arm towards the free shoulder. Taper it again
      // when the camera is almost overhead.
      const out = gate ? 0 : (.29 + .24 * smoothstep(this.length, .48, .94)) * close * (1 - k);
      dx += out * co; dz -= out * sn;
      const t = house(sf, h, p.x, low, p.z, dx, height - low, dz, walker.feet, .55 * smoothstep(close, 0, .35));
      dx *= t; dz *= t;
      // A return above shoulder height can catch the raised arm a
      // second time. Use its remaining reach to keep the crown in view.
      const rise = Math.max(close, 1 - smoothstep(dx * sn + dz * co, .54, 1.34));
      height = Math.min(height, pivot + Math.max((gate ? .74 : .88) * rise, (height - pivot) * t), ceiling);
      // The short view rises above the shoulder. Under a pitched ceiling
      // the shortened arm can end lower than the eye's own headroom.
      if (t < 1 && !gate) {
        const W = h.ways, [a, b] = W.toPlan(p.x + dx, p.z + dz);
        const local = W.floor(a, b, walker.feet);
        if (local && !local.gate) {
          height = Math.min(height, h.y + local.over - radius);
          // When climbing, the tip can already be under the landing
          // behind us. Follow the grade partway down towards that lip.
          if (walker.room < 0 && local.y < walker.feet) {
            height = Math.min(height, base + 2.02 + .65 * Math.max(-.6, local.y - walker.feet));
          }
        }
      }
    }
    // Facing downhill puts the lens uphill, close to the ground and
    // sometimes level with a handrail. Lift the lens and keep its aim
    // on the same part of the body. Smooth individual risers.
    const uphill = h ? 0 : this.grade * k;
    const room = Math.max(0, low + uphill + .45 - height);
    const want = Math.min(1.25, room) * smoothstep(uphill, .1, .55) * smoothstep(this.length, 1.1, 2.4);
    const mid = .5 * (want + (this.request ?? want));
    this.rise = this.snap || h ? want : this.rise + (mid - this.rise) * ease(dt, .12);
    this.request = want;
    // When the lens clears the underside of a flight, it can suddenly
    // gain much more headroom than was available one step earlier.
    // Track the feet and recover the extra height at walking speed.
    const onFlight = h && walker.room < 0 && !gate;
    const flight = onFlight && Math.abs(walker.feet - this.prevY) > 1e-5;
    // A flight can end in several level steps while the lens still
    // sits under the return. Keep easing up onto the landing.
    let recover = false;
    if (h && !this.snap && this.headroom !== undefined && (onFlight || this.flight)) {
      const cap = base + this.headroom + dt * 1.35;
      recover = height > cap;
      if (recover) height = cap;
    }
    this.flight = onFlight || recover;
    // Leave room for a tread above the head only on the way up.
    let upstairs = false;
    if (steps) {
      const { at, side, up, u, sill, len } = steps;
      const along = side ? (at - walker.x * 1000) * side : walker.z * 1000 - at;
      const across = (side ? walker.z : walker.x) * 1000;
      upstairs = steps === this.steps && (along - this.run) * up > 0 &&
        along >= 0 && along <= len && across >= u[0] && across <= u[1] &&
        walker.feet < sill + Math.max(up, 0) - 1e-4;
      this.run = along;
    }
    // Drawing the boom in above a descending tread can otherwise
    // lift the camera just as the player steps down.
    if (steps && this.steps === steps && !this.snap && this.headroom !== undefined &&
        walker.feet <= this.prevY + 1e-5 && this.length < 1) {
      const last = h.y + this.prevY + this.headroom;
      height = Math.min(height, last + 1.35 * dt - .25 * (this.prevY - walker.feet));
    }
    this.steps = steps;
    this.prevY = walker?.feet;
    this.headroom = h ? height - base : undefined;
    const before = height;
    height = Math.min(ceiling, height + this.rise);
    real.position.set(p.x + dx, height, p.z + dz);
    const lift = smoothstep(this.length, .04, .72);
    const tilt = pitch - (.57 + pitch * .44) * close;
    // When a wall pushes the camera above the player, keep the way
    // ahead visible above the near shoulder.
    const forward = h ? .36 * (1 - smoothstep(Math.hypot(dx, dz), .3, 1.35)) : 0;
    // Pull the view down as the arm folds, before the player reaches
    // the edge. A second collision can shorten the final offset again.
    const depth = dx * sn + dz * co;
    const wanted = gate && this.length > .56 ? Math.max(-.34, tilt) : tilt * lift - 1.21 * (1 - lift) + forward;
    const offset = Math.min(wanted, -1.08 + 1.58 * smoothstep(depth, .05, 1.38)) - pitch;
    const extra = 12 * close + 7 * (1 - lift);
    // Smooth the correction alone. Looking up or down still takes effect now.
    const blend = ease(dt, .075);
    this.tilt = this.snap ? offset : this.tilt + (offset - this.tilt) * blend;
    this.extra = this.snap ? extra : this.extra + (extra - this.extra) * blend;
    real.fov = c.cam.fov + this.extra;
    // In a corner the arm can be nearly vertical before the smoothed
    // tilt catches up. Leave the upper body inside the view, including
    // the first frame of a quick turn and the shortest zoom.
    const aim = Math.atan2(base + 1.36 - height, depth);
    const margin = Math.atan(.9 * Math.tan(real.fov * Math.PI / 360));
    const correction = height === before ? 0 : Math.atan2(before - low, depth) - Math.atan2(height - low, depth);
    // On an indoor step the body can rise before the view catches up.
    // Keep the head in frame as well, within the available chest margin.
    const crown = h ? Math.atan2(base + 1.79 - height, depth) : aim;
    const lowest = Math.min(aim + margin, Math.max(aim, crown) - margin);
    // Limit automatic changes of pitch as the boom draws in.
    // Keep mouse movement immediate and give framing priority.
    let adjust = this.tilt + correction;
    if (h && !this.snap && this.adjust !== undefined) {
      // Start following the body down before a moving panel turns
      // the last few centimetres of the arm vertical in one frame.
      const reserve = margin * (.99 - (upstairs ? .24 : .65) * close);
      // Under the return of a stair the lens can also be pushed
      // down. Leave headroom before the next riser lifts the player.
      if (flight) adjust = Math.max(adjust, crown - margin + close * .12 - pitch);
      // The lintel may hold the lens down for the next tread.
      if (upstairs) {
        const next = base + 1.79 + Math.abs(steps.up) / steps.n;
        adjust = Math.max(adjust, Math.atan2(next - height, depth) - margin - pitch);
      }
      adjust = Math.min(adjust, aim + reserve - pitch);
      adjust = clamp(adjust, this.adjust - 5.4 * dt, this.adjust + 5.4 * dt);
    }
    const look = clamp(pitch + adjust, lowest, aim + margin);
    this.adjust = h ? look - pitch : undefined;
    real.rotation.set(look, yaw, 0, 'YXZ');
    this.snap = false;
  }
}
