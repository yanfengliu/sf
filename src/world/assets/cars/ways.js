// Ways for a vehicle that a film puts into the city (staged.js): down the crooked block, and over the crest of Hyde Street. Each is a pure function of seconds:
//   const path = crooked(sf);      path(t) -> { at: [x, y, z], ahead, up, run, speed, bend, steer }      t = 0 where the way begins
//   path.when([x, z])              the second at which the middle of the vehicle is nearest to a place
//   path.seconds                   seconds it takes; before and after it goes straight on for a while
// bend: how sharply the way turns, 1/m, to the left if positive. steer: angle of the front wheels, positive to the left as in ../cars.js. run: metres driven.
// The street is a line of surveyed points. They are laid out evenly, smoothed and read as a spline, so that place, direction and curvature go on without a jolt even at a twentieth of the speed.
const { hypot, atan2, sin, cos, tan, atan, exp, floor, ceil, max, min, abs, PI } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v, STEP = 0.1; // metres from entry to entry of a table

// ---- tables
// Reads a table of evenly spaced numbers as a smooth curve: value and slope (per entry) at place u, straight on beyond the ends.
function read(T, u, o) {
  const n = T.length; if (u < 1) { read(T, 1, o); o[0] += (u - 1) * o[1]; return o; } if (u > n - 2) { const e = n - 2 - 1e-9; read(T, e, o); o[0] += (u - e) * o[1]; return o; }
  const i = min(n - 3, floor(u)), f = u - i, a = T[i - 1], b = T[i], c = T[i + 1], d = T[i + 2], f2 = f * f, f3 = f2 * f; o[0] = (a * (1 - 3 * f + 3 * f2 - f3) + b * (4 - 6 * f2 + 3 * f3) + c * (1 + 3 * f + 3 * f2 - 3 * f3) + d * f3) / 6; o[1] = (a * (-1 + 2 * f - f2) + b * (-4 * f + 3 * f2) + c * (1 + 2 * f - 3 * f2) + d * f2) / 2; return o;
}
// Smooths a table over so many metres. Its ends keep their direction.
function calm(T, metres) {
  const s = metres / STEP, r = ceil(s * 3.5), W = Array.from({ length: r + 1 }, (_, i) => exp(-i * i / 2 / s / s)), all = W[0] + 2 * W.slice(1).reduce((a, b) => a + b, 0), n = T.length, at = i => i < 0 ? 2 * T[0] - T[min(n - 1, -i)] : i >= n ? 2 * T[n - 1] - T[max(0, 2 * n - 2 - i)] : T[i];
  return Float64Array.from(T, (v, i) => { let q = v * W[0]; for (let k = 1; k <= r; k++) q += (at(i - k) + at(i + k)) * W[k]; return q / all; });
}
// A line of points [x, z], evenly laid out, with `more` metres straight on at both ends.
function even(P, more) {
  const a = P[0], b = P[min(4, P.length - 1)], c = P.at(-1), d = P[max(0, P.length - 5)], on = (p, q) => { const l = hypot(p[0] - q[0], p[1] - q[1]); return [p[0] + (p[0] - q[0]) / l * more, p[1] + (p[1] - q[1]) / l * more]; }, L = more ? [on(a, b), ...P, on(c, d)] : P, X = [], Z = []; let left = 0;
  for (let i = 1; i < L.length; i++) { const p = L[i - 1], q = L[i], l = hypot(q[0] - p[0], q[1] - p[1]); let s = left; for (; s < l; s += STEP) { X.push(p[0] + (q[0] - p[0]) * s / l); Z.push(p[1] + (q[1] - p[1]) * s / l); } left = s - l; } return [X, Z];
}

// ---- a way by metres
// points: the middle of the lane. soft: metres over which its corners are rounded. more: metres of straight run-up and run-out. front, rear: where the two guides (axles or trucks) are, metres behind the middle of the vehicle. rail: both guides keep to the line, as on a track; otherwise the middle does and the rear follows as it does with a car.
// half: metres from the middle to a wheel, for the height under it. rest: metres over which bumps of the ground are smoothed, as tyres and springs do.
function lane(sf, points, { soft, more = 14, front, rear, rail = false, half, rest = 0.35, speed }) {
  let [X, Z] = even(points, more); X = calm(X, soft); Z = calm(Z, soft); [X, Z] = even(Array.from(X, (x, i) => [x, Z[i]]), 0); const n = X.length, a = [0, 0], b = [0, 0], G = (x, z) => sf.groundAt(x, z);
  const place = s => { read(X, s / STEP, a); read(Z, s / STEP, b); const l = hypot(a[1], b[1]) || 1; return [a[0], b[0], a[1] / l, b[1] / l]; };
  // Where the vehicle faces: yaw as an angle, forward = (sin, cos) of it. On rails it follows from the two guides, a car's body is pulled along behind its middle.
  const O = [], F = []; let yaw = null; for (let i = 0; i < n; i++) {
    const s = i * STEP; if (rail) { const p = place(s - front), q = place(s - rear), l = hypot(p[0] - q[0], p[1] - q[1]) || 1, u = (p[0] - q[0]) / l, v = (p[1] - q[1]) / l; O.push([p[0] + u * front, p[1] + v * front]); yaw = near(atan2(u, v), yaw); }
    else { const p = place(s), to = near(atan2(p[2], p[3]), yaw); O.push([p[0], p[1]]); if (yaw === null) yaw = to; else for (let k = 0; k < 4; k++) yaw += sin(near(atan2(p[2], p[3]), yaw) - yaw) / rear * STEP / 4; } F.push(yaw);
  }
  // Heights under the guides, over both wheels, and how far one side lies above the other
  const yF = [], yR = [], T = []; for (let i = 0; i < n; i++) { const [x, z] = O[i], u = sin(F[i]), v = cos(F[i]), axle = d => { const X = x - u * d, Z = z - v * d; return [G(X - v * half, Z + u * half), G(X + v * half, Z - u * half)]; }, [r0, l0] = axle(front), [r1, l1] = axle(rear); yF.push((r0 + l0) / 2); yR.push((r1 + l1) / 2); T.push(atan((l0 + l1 - r0 - r1) / (4 * half))); } // at the driver's right, at the left
  const t = { x: Float64Array.from(O, p => p[0]), z: Float64Array.from(O, p => p[1]), yaw: calm(F, 0.12), front: calm(yF, rest), rear: calm(yR, rest), tilt: calm(T, rest * 1.5) }, _ = [0, 0], get = (k, s) => { read(t[k], s / STEP, _); return _[0]; }, slope = (k, s) => { read(t[k], s / STEP, _); return _[1] / STEP; };
  // Seconds: how far it has come at even steps of time
  const H = 0.05, S = [more], V = s => speed(slope('yaw', s)); for (let s = more; s < n * STEP - more;) { const k1 = V(s), k2 = V(s + k1 * H / 2), k3 = V(s + k2 * H / 2), k4 = V(s + k3 * H); s += (k1 + 2 * k2 + 2 * k3 + k4) / 6 * H; S.push(s); }
  const first = V(more), last = V(S.at(-1)), end = (S.length - 1) * H, metres = t => { if (t <= 0) return more + t * first; if (t >= end) return S.at(-1) + (t - end) * last; const i = min(S.length - 2, floor(t / H)), f = t / H - i, p = S[i], q = S[i + 1], v = V(p) * H, w = V(q) * H, g = 1 - f; return p * (1 + 2 * f) * g * g + v * f * g * g + q * f * f * (3 - 2 * f) - w * f * f * g; };
  const path = t => {
    const s = metres(t), x = get('x', s), z = get('z', s), yaw = get('yaw', s), bend = slope('yaw', s), hf = get('front', s), hr = get('rear', s), tilt = get('tilt', s), rise = (hf - hr) / (rear - front), c = 1 / hypot(1, rise), u = sin(yaw), v = cos(yaw), y = hf + (hr - hf) * front / (front - rear); // height at the middle, on the line through both guides
    const ahead = [u * c, rise * c, v * c], side = [-v * cos(tilt), -sin(tilt), u * cos(tilt)], up = [side[1] * ahead[2] - side[2] * ahead[1], side[2] * ahead[0] - side[0] * ahead[2], side[0] * ahead[1] - side[1] * ahead[0]]; // side: to the driver's right
    const to = place(s), slip = rail ? 0 : sin(near(atan2(to[2], to[3]), yaw) - yaw); return { at: [x, y, z], ahead, up, run: s - more, speed: V(s), bend, steer: rail ? 0 : atan((rear - front) / rear * tan(Math.asin(clamp(slip, -0.9, 0.9)))) };
  };
  return Object.assign(path, { seconds: end, metres: s => { let lo = -more / first, hi = end + more / last; for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (metres(m) - more < s) lo = m; else hi = m; } return (lo + hi) / 2; }, when([x, z]) { let d = Infinity, at = 0; for (let i = 0; i < n; i++) { const q = hypot(t.x[i] - x, t.z[i] - z); if (q < d) { d = q; at = i * STEP - more; } } return this.metres(at); } });
}
const near = (a, b) => b === null ? a : a - 2 * PI * Math.round((a - b) / (2 * PI));

// ---- the ways
// Down the crooked block of Lombard Street, from the crossing with Hyde Street to that with Leavenworth: at 2.2 m/s round the eight bends, a little faster in between. size: the axles and the track of the car.
export function crooked(sf, { slow = 2.2, fast = 2.55, front = -1.26, rear = 1.34, half = 0.75 } = {}) { return lane(sf, sf.info.center.map(p => [p[0], p[2]]), { soft: 0.9, front, rear, half, speed: k => fast - (fast - slow) * soft(abs(k) / 0.09) }); }
// Along the tracks of Hyde Street over the crest at Lombard Street, towards the bay or (north: false) up from it. from, to: how far, by the z of the city. The cable runs at 4.25 m/s.
export function hyde(sf, { north = true, from = 60, to = -175, speed = 4.25 } = {}) { const M = sf.info.median.filter(p => p[2] > to && p[2] < from).map(p => [p[0], p[2]]); if (north) M.reverse(); const [a, b] = [M[0], M.at(-1)], l = hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l; return lane(sf, M.map(([x, z]) => [x + nx * sf.info.half, z + nz * sf.info.half]), { soft: 1.6, front: -2.585, rear: 1.16, rail: true, half: 0.53, rest: 0.6, speed: () => speed }); }
const soft = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
