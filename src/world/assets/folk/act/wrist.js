// What wrists and forearms can do, and where the elbow goes so that they have to do little.
// In the captured clips a hand stays within 40 degrees of its forearm most of the time and within 60 always: back 60, towards the palm 50, towards the thumb 25, towards the little finger 40; the forearm turns 85 degrees
// either way from thumb up. People reach that by swinging the elbow about the line from shoulder to hand and by taking a thing at another angle, not by bending the wrist further.
//   swing(...)     the elbow of an arm whose shoulder, wrist and hand are known: turns the direction e in which it would hang to where the strain is least, softly, so that nothing ever pops
//   relax(...)     while an act is planned: turns a hand on what it holds, as far as the act allows, until an arm can do it
import * as K from '../pose.js';
const { hypot, sqrt, acos, atan2, sin, cos, exp, max, abs, PI } = Math, clamp = (x, a, b) => x < a ? a : x > b ? b : x, PHI = [], CO = [], SI = [], COST = new Float64Array(13), OVER = new Float64Array(13), ELBOWS = new Float64Array(39); for (let j = -6; j <= 6; j++) { PHI.push(j * PI / 13); CO.push(cos(j * PI / 13)); SI.push(sin(j * PI / 13)); }
// 1 is as much as one would do for long. f: direction of the forearm, u: square to it, towards the upper arm, h: the axis of the elbow, all unit vectors; F, S, N: the hand (fingers, thumb side, palm).
export const strain = (fx, fy, fz, ux, uy, uz, F, S, N, right) => {
  const fF = fx * F[0] + fy * F[1] + fz * F[2], b = acos(clamp(fF, -1, 1)), k = b < .02 ? 1 : b / max(.12, sin(b)), flex = -(fx * N[0] + fy * N[1] + fz * N[2]) * k, dev = -(fx * S[0] + fy * S[1] + fz * S[2]) * k, hx = fy * uz - fz * uy, hy = fz * ux - fx * uz, hz = fx * uy - fy * ux, t = atan2((S[0] * hx + S[1] * hy + S[2] * hz) * (right ? -1 : 1), S[0] * ux + S[1] * uy + S[2] * uz) / 1.48, a = flex / (flex > 0 ? .90 : 1.0), d = dev / (dev > 0 ? .42 : .62), o = b > 1.5 ? (b - 1.5) * 4 : 0; return a * a + d * d + t * t * t * t + o * o; // o: folded right back a hand would otherwise count as straight
};
export const out = { cost: 0, phi: 0 }; export { COST, OVER, ELBOWS }; // of the last swing(): for turns of j * 14 degrees from where the elbow would hang (j = -6…6) what that costs, how far the elbow is past the table's edge, and where it is, seen from the shoulder

// A table in the way: its top (for the middle of a forearm lying on it), a point of its edge and the direction from there inwards.
export const board = { on: false, top: 0, x: 0, z: 0, fx: 0, fz: 1 };
// l: the limb (lengths); a: shoulder, w: wrist, e: where the elbow hangs (changed in place); side: which way is outwards; share: how much of it to do (0: only what it costs); ease, keep: weight of the wrist, and of staying near e.
export function swing(l, a0, a1, a2, w0, w1, w2, e, F, S, N, right, s0, s2, share = 1, ease = 1, keep = .16) {
  const { L1, L2 } = l; let dx = w0 - a0, dy = w1 - a1, dz = w2 - a2; const d = hypot(dx, dy, dz) || 1e-6, D = clamp(d, l.least, (L1 + L2) * .999); dx /= d; dy /= d; dz /= d; let k = e[0] * dx + e[1] * dy + e[2] * dz, px = e[0] - dx * k, py = e[1] - dy * k, pz = e[2] - dz * k; k = hypot(px, py, pz); if (k < 1e-4) { px = dy; py = -dx; pz = 0; k = hypot(px, py) || 1; } px /= k; py /= k; pz /= k;
  const qx = dy * pz - dz * py, qy = dz * px - dx * pz, qz = dx * py - dy * px, ca = clamp((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1), m = L1 * ca, r = L1 * sqrt(1 - ca * ca), ref = py * r, wz = (w0 - board.x) * board.fx + (w2 - board.z) * board.fz; let least = 1e9;
  for (let j = 0; j < 13; j++) {
    const c = CO[j], s = SI[j], ox = px * c + qx * s, oy = py * c + qy * s, oz = pz * c + qz * s, ex = dx * m + ox * r, ey = dy * m + oy * r, ez = dz * m + oz * r; ELBOWS[j * 3] = ex; ELBOWS[j * 3 + 1] = ey; ELBOWS[j * 3 + 2] = ez; const fx = (dx * D - ex) / L2, fy = (dy * D - ey) / L2, fz = (dz * D - ez) / L2, n = ex * fx + ey * fy + ez * fz; let ux = fx * n - ex, uy = fy * n - ey, uz = fz * n - ez; const q = 1 / (hypot(ux, uy, uz) || 1); ux *= q; uy *= q; uz *= q;
    const up = max(0, oy * r - ref) / (2 * L1), x = ex * s0 + ez * s2, z = -(ex * s2 - ez * s0) * (right ? -1 : 1), across = max(0, -.03 - x) / .09 * clamp(1.3 - z / .16, .15, 1), back = max(0, -.62 * L1 - z) / .06; // the elbow must not go up without need, nor into the ribs, nor far behind
    let low = 0; OVER[j] = -1; if (board.on) { const zz = (a0 + ex - board.x) * board.fx + (a2 + ez - board.z) * board.fz, y = zz >= 0 ? a1 + ey : a1 + ey + (w1 - a1 - ey) * clamp(-zz / max(1e-3, wz - zz), 0, 1); low = max(0, board.top - y) / .022; OVER[j] = zz; }
    const cost = low * low + ease * strain(fx, fy, fz, ux, uy, uz, F, S, N, right) + ease * (3 * up * up + across * across + back * back) + keep * PHI[j] * PHI[j]; COST[j] = cost; if (cost < least) least = cost;
  }
  out.cost = least; if (share === 0) return e; let sum = 0, phi = 0; for (let j = 0; j < 13; j++) { const w = exp((least - COST[j]) / .10); sum += w; phi += w * PHI[j]; } phi = phi / sum * share; out.phi = phi; const c = cos(phi), s = sin(phi); e[0] = px * c + qx * s; e[1] = py * c + qy * s; e[2] = pz * c + qz * s; return e;
}
const V = new Float64Array(3), q0 = new Float64Array(4), q1 = new Float64Array(4), F = [0, 0, 0], S = [0, 0, 0], N = [0, 0, 0], E = [0, 0, 0], rot = (q, v, o) => { K.rot(q, 0, v[0], v[1], v[2], V); o[0] = V[0]; o[1] = V[1]; o[2] = V[2]; return o; };
// The direction in which the elbow of arm i hangs for a hand with fingers F: down, a little out and back, and behind the hand by `own`. In body space.
export const hang = (i, F, own, pole, o) => { const s = i ? -1 : 1; o[0] = s * .42 - F[0] * own + pole[0]; o[1] = -1 - F[1] * own + pole[1]; o[2] = -.30 - F[2] * own + pole[2]; return o; };
// Where turns of an arm about the line from shoulder to hand are counted from: the elbow of an arm that hangs down points back, and goes along when the arm is swung to where the hand is, d (unit vector, body space). Smooth everywhere but straight up.
export const zero = (x, y, z, o) => { const g = z / max(.02, 1 - y); o[0] = g * x; o[1] = g * (y - 1); o[2] = g * z - 1; return o; };
// Strain of an arm with its shoulder at a (body space) whose hand h has attitude q and holds something at `at`, `at3` from the wrist.
function cost(l, i, h, a, q, at, at3, own, pole) { rot(q, h.F, F); rot(q, h.S, S); rot(q, h.N, N); K.rot(q, 0, at3[0], at3[1], at3[2], V); hang(i, F, own, pole, E); swing(l, a[0], a[1], a[2], at[0] - V[0], at[1] - V[1], at[2] - V[2], E, F, S, N, i === 1, i ? -1 : 1, 0, 0); return out.cost; }
// loose: [[axis, most], …] in body space: about which axes through `pivot` the hand, with all it holds, may be turned, and how far. Changes q and at. Returns the strain that is left.
export function relax(l, i, h, a, q, at, at3, loose, { own = .8, pole = [0, 0, 0], pivot = null, price = .30, table = null } = {}) {
  board.on = !!table; if (table) { board.top = table[0]; board.z = table[1]; board.x = board.fx = 0; board.fz = 1; }
  const n = loose.length, th = loose.map(() => 0), c = pivot ?? at.slice(), rel = [at[0] - c[0], at[1] - c[1], at[2] - c[2]], base = q.slice(), p = [0, 0, 0], tryIt = () => { q1.set([0, 0, 0, 1]); let fee = 0; for (let j = 0; j < n; j++) { const [x, m] = loose[j]; K.about(q0, x[0], x[1], x[2], th[j]); K.mul(q1, 0, q0, 0, q1.slice(), 0); fee += (th[j] / m) ** 2; } K.mul(q, 0, q1, 0, base, 0); rot(q1, rel, p); at[0] = c[0] + p[0]; at[1] = c[1] + p[1]; at[2] = c[2] + p[2]; return cost(l, i, h, a, q, at, at3, own, pole) + price * fee; };
  let best = tryIt(); for (const step of [.5, .5, .25, .25, .12, .06]) for (let j = 0; j < n; j++) for (const s of [1, -1]) { const was = th[j], t = clamp(was + s * step * loose[j][1], -loose[j][1], loose[j][1]); if (t === was) continue; th[j] = t; const v = tryIt(); if (v < best - 1e-6) { best = v; break; } th[j] = was; } tryIt(); board.on = false; return out.cost;
}
void abs;
