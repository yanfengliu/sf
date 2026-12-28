// The walker's eye stays in charge of doors, stairs and exits. Put the
// display camera on a separate, retractable arm for an over-the-shoulder view.
import * as THREE from 'three';
import { Driver } from '../world/assets/folk/stride.js';
const { clamp, smoothstep } = THREE.MathUtils;
const ease = (dt, tau) => 1 - Math.exp(-dt / tau);
const radius = .14;

// Intersect the arm with the padded box around one vertical segment.
// t is measured along the arm. A short end wall counts even at a grazing angle.
export function cut(t, x, y, z, dx, dy, dz, a, b, c, d, bottom, top, r = radius) {
  if (Math.max(y, y + dy * t) < bottom - r || Math.min(y, y + dy * t) > top + r ||
      Math.min(x, x + dx * t) > Math.max(a, c) + 2 * r || Math.max(x, x + dx * t) < Math.min(a, c) - 2 * r ||
      Math.min(z, z + dz * t) > Math.max(b, d) + 2 * r || Math.max(z, z + dz * t) < Math.min(b, d) - 2 * r) return t;
  const length = Math.hypot(c - a, d - b), u = length ? (c - a) / length : 1, v = length ? (d - b) / length : 0;
  const px = x - a, pz = z - b;
  let lo = 0, hi = t;
  for (let axis = 0; axis < 3; axis++) {
    const p = axis === 0 ? px * u + pz * v : axis === 1 ? pz * u - px * v : y;
    const k = axis === 0 ? dx * u + dz * v : axis === 1 ? dz * u - dx * v : dy;
    const left = (axis === 2 ? bottom : 0) - r - p, right = (axis === 0 ? length : axis === 2 ? top : 0) + r - p;
    if (Math.abs(k) < 1e-8) { if (left > 0 || right < 0) return t; }
    else if (k > 0) { lo = Math.max(lo, left / k); hi = Math.min(hi, right / k); }
    else { lo = Math.max(lo, right / k); hi = Math.min(hi, left / k); }
    if (hi < lo) return t;
  }
  return lo;
}

// The entrance strip in a floor plan ends at the pavement. A camera
// looking through the open doorway can still be on the street.
function passage(sf, h, x, z, u, v, feet) {
  for (const { h: owner, g } of sf.inside.walker.gates) {
    if (owner !== h || Math.abs(feet - g.y) > .26) continue;
    const a = x - g.at[0], b = z - g.at[1], [m, n] = g.n;
    const d = -(a * m + b * n), out = -(u * m + v * n);
    if (out <= 0 || d + out < -.18 || Math.abs(a * n - b * m) > g.w / 2 + .2) continue;
    if (d < .08 && !(sf.inside.hinges.front(h.i, g.door)?.open > .86)) continue;
    return g;
  }
}

function house(sf, h, x, y, z, dx, dy, dz, feet) {
  const W = h.ways, A = W.wall, f = W.frame, [a, b] = W.toPlan(x, z);
  const u = dx * f[2] + dz * f[3], v = dx * f[4] + dz * f[5];
  const n = Math.ceil(Math.hypot(dx, dy, dz) / .16);
  let t = 1, last = -1;
  const gate = passage(sf, h, a, b, u, v, feet);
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
                    : edge > gate.w * .5 - radius || Y > gate.y + 1.89 || Y < gate.y + radius) {
          t = Math.max(0, (i - 1) / n);
          break;
        }
        through = true;
      }
    }
    if (!through) {
      const room = W.floor(X, Z, feet);
      if (!room || room.gate && i > 0 && !W.floor(a, b, feet)?.gate ||
          Y > room.over - radius || Y < room.y + radius) {
        t = Math.max(0, (i - 1) / n);
        break;
      }
    }
    const cell = W.cell(X, Z);
    if (cell === last || cell < 0) continue;
    last = cell;
    for (let j = W.start[cell]; j < W.start[cell + 1]; j++) {
      const item = W.item[j];
      if (item & 3) continue;
      const p = (item >> 2) * 6;
      t = cut(t, a, y - h.y, b, u, dy, v, A[p], A[p + 1], A[p + 2], A[p + 3], A[p + 4], A[p + 5]);
    }
  }
  // Hinges are world coordinates. A folded panel returns to its track
  // from the centre joint. Use the same angle as the door shader.
  const hinges = sf.inside.hinges;
  for (const room of h.rooms.values()) if (room.slot >= 0) for (const q of room.hung ?? []) {
    if (Math.abs(q.x - x) > 6 || Math.abs(q.z - z) > 6) continue;
    const moving = hinges.moved.get(h.i + ':' + q.door);
    const j = moving?.list.findIndex(leaf => leaf.mark === q.mark);
    const angle = moving?.turned[j] ?? hinges.front(h.i, q.door)?.inner?.[q.mark] ?? 0, C = Math.cos(angle), S = Math.sin(angle), m = q.fold ? .5 : 1;
    const ex = q.x + (q.vx * C - q.vz * S) * m, ez = q.z + (q.vx * S + q.vz * C) * m;
    t = cut(t, x, y, z, dx, dy, dz, q.x, q.z, ex, ez, q.y0, q.y1);
    if (q.fold) t = cut(t, x, y, z, dx, dy, dz, ex, ez, q.x + q.vx * C, q.z + q.vz * C, q.y0, q.y1);
  }
  return t;
}

function street(sf, x, y, z, dx, dy, dz) {
  let t = 1, last;
  const n = Math.ceil(Math.hypot(dx, dy, dz) / .28);
  for (let i = 0; i <= n && i / n <= t; i++) {
    const k = i / n, X = x + k * dx, Z = z + k * dz;
    if (sf.groundAt(X, Z, y) > y + k * dy - radius) { t = Math.max(0, (i - 1) / n); break; }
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
    const L = h && !onSill ? Math.min(this.distance, 2.35) : this.distance;
    const co = Math.cos(yaw), sn = Math.sin(yaw);
    const pitch = clamp(c.pitch, -1.19, .48), low = p.y - .56, cy = Math.cos(pitch);
    const side = h && walker.gates.length ? .17 : .31;
    let dx = L * sn * cy + co * side, dz = L * co * cy - sn * side, dy = -L * Math.sin(pitch);
    const arm = h ? house(sf, h, p.x, low, p.z, dx, dy, dz, walker.feet) : street(sf, p.x, low, p.z, dx, dy, dz);
    const length = L * arm;
    this.length = this.snap || length < this.length ? length : this.length + (length - this.length) * ease(dt, .13);
    this.snap = false;
    const close = 1 - smoothstep(this.length, .52, 1.85);
    const k = this.length / L;
    // As the wall approaches, rise above the near shoulder to keep
    // the way ahead in sight and leave room for the head.
    const ceiling = h ? h.y + walker.over - .18 : base + 4;
    const gate = onSill;
    let height = Math.min(ceiling, low + dy * k + close * (gate ? .74 : 1.06 + .21 * (1 - smoothstep(this.length, .1, .55))));
    if (h && close > 0 && k > 0) {
      // Check the final, higher sightline too. A door lintel or the
      // underside of a flight may be above the original arm.
      const t = house(sf, h, p.x, low, p.z, dx * k, height - low, dz * k, walker.feet);
      dx *= t; dz *= t;
      height = Math.min(height, low + Math.max((gate ? .74 : .88) * close, (height - low) * t), ceiling);
    }
    real.position.set(p.x + dx * k, height, p.z + dz * k);
    const lift = smoothstep(this.length, .04, .72);
    const tilt = pitch - (.57 + pitch * .44) * close;
    real.rotation.set(gate && this.length > .56 ? Math.max(-.34, tilt) : tilt * lift - 1.21 * (1 - lift), yaw, 0, 'YXZ');
    real.fov = c.cam.fov + 12 * close + 7 * (1 - lift);
  }
}
