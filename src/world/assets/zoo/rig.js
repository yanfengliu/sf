// The bones of an animal in motion: joints turned one after the other, legs that reach for the place where their foot stands, a neck that brings the mouth to where it wants to be. No three.js.
// All in the frame of the standing animal (metres; x left, y up, z ahead). A bone that is not turned lies as it was grown.
import { about, add, clamp, cross, dot, mul, smooth, sub, turn, unit } from './form.js';

const { sqrt, acos, atan2, hypot, min, max, sin, cos, PI } = Math, X = a => about(1, 0, 0, a), Y = a => about(0, 1, 0, a), Z = a => about(0, 0, 1, a);
export class Rig {
  constructor(d) { this.names = d.names; this.pose = d.pose; this.n = d.names.length; this.at = Object.fromEntries(d.names.map((n, i) => [n, i])); this.up = d.up; this.rest = Array.from({ length: this.n }, (_, i) => [d.rest[i * 3], d.rest[i * 3 + 1], d.rest[i * 3 + 2]]); this.q = this.rest.map(() => [0, 0, 0, 1]); this.R = this.rest.map(() => [0, 0, 0, 1]); this.P = this.rest.map(p => p.slice()); this.done = new Uint8Array(this.n); this.off = new Map(); this.root = [0, 0, 0]; this.tongue = d.head?.tongue ?? null; }
  clear() { for (let i = 0; i < this.n; i++) { this.q[i] = [0, 0, 0, 1]; this.done[i] = 0; } this.off.clear(); this.root = [0, 0, 0]; return this; }
  // The same turns with the trunk so much higher
  again(dy) { this.root[1] += dy; this.done.fill(0); return this; }
  // Turns a bone about its joint, on top of what it is turned already
  turn(name, x = 0, y = 0, z = 0) { const i = this.at[name]; if (i === undefined) return this; let q = this.q[i]; if (y) q = mul(q, Y(y)); if (x) q = mul(q, X(x)); if (z) q = mul(q, Z(z)); this.q[i] = q; return this; }
  // Moves a joint out of its place, in the frame of the bone it hangs on (a tongue that comes out)
  shift(name, v) { const i = this.at[name]; if (i !== undefined) this.off.set(i, v); return this; }
  // Where a bone is, from its parents
  place(i) { if (this.done[i]) return; const u = this.up[i]; if (u < 0) { this.R[i] = this.q[i]; this.P[i] = add(this.rest[i], this.root); } else { this.place(u); this.R[i] = mul(this.R[u], this.q[i]); const o = this.off.get(i), v = sub(this.rest[i], this.rest[u]); this.P[i] = add(this.P[u], turn(this.R[u], o ? add(v, o) : v)); } this.done[i] = 1; }
  joint(name) { const i = this.at[name]; this.place(i); return this.P[i]; }
  // Says outright how a bone lies (in the frame of the animal), its joint being where its parent puts it
  set(name, R) { const i = this.at[name], u = this.up[i]; this.place(u); this.P[i] = add(this.P[u], turn(this.R[u], sub(this.rest[i], this.rest[u]))); this.R[i] = R; this.done[i] = 1; }
  // Where a place of the standing animal is now if it goes with this bone
  carry(name, p) { const i = this.at[name]; this.place(i); return add(this.P[i], turn(this.R[i], sub(p, this.rest[i]))); }
  // For the card: eight numbers a bone
  write(out, o = 0) { for (let i = 0; i < this.n; i++, o += 8) { this.place(i); const r = this.R[i], t = sub(this.P[i], turn(r, this.rest[i])), [x, y, z] = t; out[o] = r[0]; out[o + 1] = r[1]; out[o + 2] = r[2]; out[o + 3] = r[3]; out[o + 4] = 0.5 * (x * r[3] + y * r[2] - z * r[1]); out[o + 5] = 0.5 * (y * r[3] + z * r[0] - x * r[2]); out[o + 6] = 0.5 * (z * r[3] + x * r[1] - y * r[0]); out[o + 7] = -0.5 * (x * r[0] + y * r[1] + z * r[2]); } return out; }

  // A leg of three long bones down to the joint above the foot. names: [first, second, its helper, third]; end: where that joint (name `foot`) shall be; bend: how far the lower of the two joints is bent (rad), or bent => that; fold: -1 when the upper joint closes by bringing the lower bone forwards (fore legs), 1 backwards (hind legs)
  leg([A, B, H, C], foot, end, fold, bend) {
    const r = n => this.rest[this.at[n]], a = sub(r(B), r(A)), b = sub(r(C), r(B)), c = sub(r(foot), r(C)), from = this.joint(A), t = sub(end, from), vx = a[0] + b[0] + c[0], flat = v => atan2(v[2], -v[1]); let phi = 0, psi = 0, w; const la = hypot(a[1], a[2]), D = sqrt(max(1e-6, dot(t, t) - vx * vx));
    for (let k = 0; k < (typeof bend === 'function' ? 5 : 1); k++) { psi = typeof bend === 'function' ? bend(phi) : bend; w = add(b, turn(X(psi), c)); const lw = hypot(w[1], w[2]), ang = acos(clamp((D * D - la * la - lw * lw) / (2 * la * lw), -1, 1)); /* seen from the side, the lower part stands at this angle to the upper one */ const now = flat(w) - flat(a), want = -fold * ang; phi = -(want - now); phi = atan2(sin(phi), cos(phi)); }
    w = add(b, turn(X(psi), c)); const v = add(a, turn(X(phi), w)), rr = hypot(v[1], v[2]), z = clamp(t[2], -rr * 0.999, rr * 0.999), y = -sqrt(max(0, rr * rr - z * z)), alpha = atan2(z, y) - atan2(v[2], v[1]), beta = atan2(t[1], t[0]) - atan2(y, v[0]), R = mul(Z(beta), X(alpha)); this.set(A, R); const RB = mul(R, X(phi)); this.set(B, RB); this.set(H, mul(RB, X(psi / 2))); const RC = mul(RB, X(psi)), i = this.at[C]; this.P[i] = add(this.joint(B), turn(RB, b)); this.R[i] = RC; this.done[i] = 1; return { phi, psi, lack: hypot(...t) - hypot(vx, rr) };
  }
  // The foot: lies as `hoof` says with its joint at `at`; the bone above it reaches to the joint over it, turned by `past`. Returns where that joint is
  foot(past, hoof, at, Rh, Rp) { const i = this.at[past], j = this.at[hoof], top = add(at, turn(Rp, sub(this.rest[j], this.rest[i])), -1); this.R[i] = Rp; this.P[i] = top; this.done[i] = 1; this.R[j] = Rh; this.P[j] = at; this.done[j] = 1; return top; }

  // The neck: two halves that bend at its middle, rounded over all its bones, so that the skull joint comes to `to`. names from the trunk to the skull; rise: how steep it was grown; over: 1 bends upwards, -1 downwards
  neck(names, to, rise, { over = 1, roll = 0 } = {}) {
    const n = names.length, from = this.joint(names[0]), P = names.map(k => this.rest[this.at[k]]), L = P.slice(1).map((p, i) => hypot(...sub(p, P[i]))), all = L.reduce((a, b) => a + b, 0), mid = all * 0.5; let goal = to.slice(), R;
    for (let k = 0; k < 4; k++) { const d = sub(goal, from), yaw = atan2(d[0], hypot(d[2], 0.12)), far = hypot(d[0], d[2]) * (d[2] < 0 ? -1 : 1), D = clamp(hypot(far, d[1]), all * 0.35, all * 0.9985), e = atan2(d[1], far), bend = acos(clamp(D / (2 * mid), -1, 1)) * over, lo = e + bend, hi = e - bend; R = []; let at = from, s = 0; for (let i = 0; i < n - 1; i++) { const m = (s + L[i] / 2) / all, w = smooth(0.18, 0.82, m), el = rise + (lo + (hi - lo) * w - rise) * (i ? i > 1 ? 1 : 0.84 : 0.52) /* the foot of the neck turns little by little, so that the nape does not break at the withers */, ya = yaw * smooth(-0.35, 0.45, m); R.push(mul(Y(ya), mul(X(rise - el), Z(roll * m)))); at = add(at, turn(R[i], sub(P[i + 1], P[i]))); s += L[i]; } goal = add(goal, sub(to, at), 0.9); }
    for (let i = 0; i < n - 1; i++) this.set(names[i], R[i]); return this;
  }
}
// How a bone lies that looks along `ahead` with `up` above, seen from one that was grown looking along z
export const facing = (ahead, up = [0, 1, 0]) => { const z = unit(ahead), x = unit(cross(up, z)), y = cross(z, x), m = x[0] + y[1] + z[2]; if (m > 0) { const s = sqrt(m + 1) * 2; return [(y[2] - z[1]) / s, (z[0] - x[2]) / s, (x[1] - y[0]) / s, s / 4]; } const s = sqrt(max(1e-9, 1 - x[0] + y[1] - z[2])) * 2; return [(y[0] + x[1]) / s, s / 4, (z[1] + y[2]) / s, (z[0] - x[2]) / s]; };
export const turns = { X, Y, Z };
void min; void PI;
