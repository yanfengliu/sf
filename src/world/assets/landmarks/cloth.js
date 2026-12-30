// A two-dimensional net, in metres relative to the top eyelet.
// One column is sewn to the rope. Everything else moves under gravity,
// air pressure and tension. The renderer interpolates between fixed steps.
export const ACROSS = 10, DOWN = 6, COLS = ACROSS + 1, POINTS = COLS * (DOWN + 1), RATE = 60;
const stride = COLS * 3;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

// Neighbour indices and rest lengths are identical along a row of masts.
// Share that immutable part. Bound the cache across streamed districts.
const templates = new Map();
function net(width, height) {
  const key = width + '/' + height;
  if (templates.has(key)) return templates.get(key);
  const list = [], dx = width / ACROSS, dy = height / DOWN;
  for (let row = 0; row <= DOWN; row++) for (let i = 1; i <= ACROSS; i++) {
    const j = i * 3 + row * stride;
    const link = (o, d, k, fixed) => list.push(j, j + o, d, fixed ? k : .5 * k, fixed ? 0 : .5 * k);
    link(-3, dx, 1.25, i === 1);
    if (i > 1) list.push(j, j - i * 3, i * dx, -1, 0);
    if (row && i > 1) list.push(j, j - i * 3 - row * stride, Math.hypot(i * dx, row * dy), -1, 0);
    if (row) link(-stride, dy, 1.15, false);
    if (row) link(-stride - 3, Math.hypot(dx, dy), .60, i === 1);
    if (row < DOWN) link(stride - 3, Math.hypot(dx, dy), .60, i === 1);
    if (i > 1) link(-6, 2 * dx, .07, i === 2);
    if (row > 1) link(-2 * stride, 2 * dy, .07, false);
  }
  if (templates.size === 32) templates.delete(templates.keys().next().value);
  const links = new Float32Array(list);
  templates.set(key, links);
  return links;
}

// Contact is relative to the rope, independent of wind direction.
// On a reversal the fly can wrap round the pole instead of teleporting through it.
function contact(p, k, axis, gap) {
  const d = p[k] * axis[0] + p[k + 1] * axis[1] + p[k + 2] * axis[2];
  const x = p[k] - d * axis[0], y = p[k + 1] - d * axis[1], z = p[k + 2] - d * axis[2];
  const r = x * x + y * y + z * z;
  if (r >= gap * gap) return;
  const t = gap / Math.sqrt(Math.max(1e-12, r)) - 1;
  p[k] += x * t; p[k + 1] += y * t; p[k + 2] += z * t;
}

export class Cloth {
  constructor(width, height, seed, wx, wz, strength, axis = [0, -1, 0]) {
    const p = this.p = new Float32Array(POINTS * 3);
    this.width = width; this.height = height; this.seed = seed;
    const dx = width / ACROSS, dy = height / DOWN;
    this.axis = axis;
    // Bend a flat sheet along a diagonal without stretching its cut.
    // Even in a dead calm it starts folded, not doubled onto the rope.
    const angle = clamp(2.85 - 2.22 * strength, .25, 2.85) * (Math.sin(seed) < 0 ? -1 : 1);
    const arc = .46 * width, r = arc / angle;
    for (let row = 0; row <= DOWN; row++) for (let i = 0; i <= ACROSS; i++) {
      const j = i * 3 + row * stride, u = i * dx, v = row * dy;
      const d = Math.max(0, (u - v) * Math.SQRT1_2), a = Math.min(d, arc) / r, tail = Math.max(0, d - arc);
      const fold = (r * Math.sin(a) + tail * Math.cos(a) - d) * Math.SQRT1_2;
      const side = r * (1 - Math.cos(a)) + tail * Math.sin(a);
      p[j] = wx * (u + fold) - wz * side;
      p[j + 1] = -v + fold;
      p[j + 2] = wz * (u + fold) + wx * side;
      // Tip the starting mesh with its staff. Subsequent motion and
      // gravity are in world space, even on a diagonal balcony pole.
      if (axis[1] === 1) {
        p[j + 1] *= -1; p[j + 2] *= -1;
      } else if (axis[1] !== -1) {
        const dot = p[j] * axis[0] + p[j + 2] * axis[2];
        const shift = p[j + 1] + dot / (1 - axis[1]);
        p[j] -= axis[0] * shift; p[j + 1] = -p[j + 1] * axis[1] + dot; p[j + 2] -= axis[2] * shift;
      }
    }
    this.links = net(width, height);
    finish(p, dx, dy, axis);
    this.old = p.slice();
    this.next = p.slice();
    this.from = p.slice();
    this.to = p.slice();
    this.shown = p.slice();
    this.offset = seed - Math.floor(seed);
  }
  // A fractional clock staggers the steps of neighbouring flags at
  // high refresh rates. Evaluate a gust at the time of each step.
  advance(time, wx, wz, strength, windAt, x, z) {
    const tick = time * RATE + this.offset, end = Math.floor(tick);
    if (this.tick === undefined || this.tick > end) this.tick = end;
    for (let k = Math.max(this.tick + 1, end - 3); k <= end; k++) {
      const t = (k - this.offset) / RATE;
      this.step(t, wx, wz, strength * windAt(x, z, t, wx, wz));
    }
    this.tick = end;
    const { from, to, shown } = this;
    for (let i = 0; i < shown.length; i++) shown[i] = from[i] + (to[i] - from[i]) * (tick - end);
    return shown;
  }

  step(t, wx, wz, strength) {
    const { width, seed, links: l, p, old, next: q } = this;
    // Incoming flow in metres per second. Lateral eddies travel down
    // the fabric and change sign across the trailing edge.
    const wind = Math.min(strength, 1.45);
    const speed = 7.6 * wind;
    const damping = .72 + .232 * clamp(strength / .42, 0, 1);
    const phase = t * (8.3 + 3.2 * Math.sin(seed)) * Math.sqrt(2.75 / width) + seed;
    const lean = .9 * Math.sin(t * 1.91 + seed) + .65 * Math.sin(t * 4.91 + 1.6 * seed);
    const lift = wind * (.65 * Math.sin(t * 3.7 + seed) + .58 * Math.sin(t * 2.53 + seed * 1.4));
    for (let row = 0; row <= DOWN; row++) {
      const v = row / DOWN;
      for (let i = 1; i <= ACROSS; i++) {
        const j = row * stride + i * 3, u = i / ACROSS;
        const a = j - 3, b = i === ACROSS ? j : j + 3, c = row ? j - stride : j, d = row === DOWN ? j : j + stride;
        const ax = p[b] - p[a], ay = p[b + 1] - p[a + 1], az = p[b + 2] - p[a + 2];
        const bx = p[d] - p[c], by = p[d + 1] - p[c + 1], bz = p[d + 2] - p[c + 2];
        const x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx;
        const wave = Math.sin(phase - 7 * u + 1.7 * v) + .48 * Math.sin(1.85 * phase - 12 * u - 3.8 * v);
        const side = wind * (lean + (1.42 + u * 1.13) * wave);
        const vx = p[j] - old[j], vy = p[j + 1] - old[j + 1], vz = p[j + 2] - old[j + 2];
        const rx = speed * wx - side * wz - vx * RATE;
        const ry = lift - vy * RATE;
        const rz = speed * wz + side * wx - vz * RATE;
        const n = 1 / Math.sqrt(Math.max(1e-9, x * x + y * y + z * z));
        const face = clamp(n * (rx * x + ry * y + rz * z), -10, 10);
        const pressure = 2.9 * n * face * Math.abs(face);
        const drag = .138 * Math.sqrt(rx * rx + ry * ry + rz * rz);
        q[j] = p[j] + damping * vx + (pressure * x + drag * rx) / (RATE * RATE);
        q[j + 1] = p[j + 1] + damping * vy + (pressure * y + drag * ry - 9.81) / (RATE * RATE);
        q[j + 2] = p[j + 2] + damping * vz + (pressure * z + drag * rz) / (RATE * RATE);
      }
    }
    // Project warp, weft, bias and bending limits. Alternate directions
    // to avoid pushing a diagonal ridge toward the last corner.
    for (let s = 0; s < 2; s++) {
      for (let k = s & 1 ? 0 : l.length - 5; k < l.length && k >= 0; k += s & 1 ? 5 : -5) {
        const a = l[k] | 0, b = l[k + 1] | 0;
        const x = q[a] - q[b], y = q[a + 1] - q[b + 1], z = q[a + 2] - q[b + 2];
        // A tether can go slack. It cannot pull the fabric past its cut length.
        const d = x * x + y * y + z * z, rest = l[k + 2];
        if (l[k + 3] < 0 && d <= rest * rest) continue;
        const t = (l[k + 3] < 0 ? -1 : 1) * (1 - rest / Math.sqrt(Math.max(d, 1e-12)));
        const r = l[k + 3] * t, f = l[k + 4] * t;
        q[a] -= x * r; q[a + 1] -= y * r; q[a + 2] -= z * r;
        q[b] += x * f; q[b + 1] += y * f; q[b + 2] += z * f;
      }
    }
    if (wind < .55) for (let j = 3; j < q.length; j += 3) {
      if (j % stride) contact(q, j, this.axis, width * .23 / ACROSS);
    }
    this.old = p; this.p = q; this.next = old;
    const swap = this.from; this.from = this.to; this.to = swap;
    this.to.set(q);
    finish(this.to, width / ACROSS, this.height / DOWN, this.axis);
  }
}

// Correct the last few millimetres on the visible net only. Feeding
// this projection back into the velocity would add energy each step.
function finish(p, dx, dy, axis) {
  for (let pass = 0; pass < 16; pass++) {
    let error = 0;
    for (let i = 1; i <= ACROSS; i++) {
      for (let j = 0; j <= DOWN; j++) {
        const k = 3 * i + j * stride;
        const x = p[k] - p[k - 3], y = p[k + 1] - p[k - 2], z = p[k + 2] - p[k - 1];
        const t = dx / Math.sqrt(Math.max(1e-12, x * x + y * y + z * z)) - 1;
        error = Math.max(error, Math.abs(t));
        p[k] += x * t; p[k + 1] += y * t; p[k + 2] += z * t;
        contact(p, k, axis, .10 * dx);
      }
      for (let j = 0; j < DOWN; j++) {
        const k = 3 * i + j * stride, m = k + stride;
        const x = p[k] - p[m], y = p[k + 1] - p[m + 1], z = p[k + 2] - p[m + 2];
        const t = .52 * (dy / Math.sqrt(Math.max(1e-12, x * x + y * y + z * z)) - 1);
        error = Math.max(error, 2 * Math.abs(t));
        p[k] += x * t; p[k + 1] += y * t; p[k + 2] += z * t;
        p[m] -= x * t; p[m + 1] -= y * t; p[m + 2] -= z * t;
      }
    }
    if (error < .032) break;
  }
}
