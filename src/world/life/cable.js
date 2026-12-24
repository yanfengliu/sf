// The cable cars of the Powell–Hyde line between the Wharf and Broadway: each holds on to the rope in the slot of its track, stops at every cross street and waits for whoever is in front of it.
// Runs in fixed steps from clock 0, so that a moment looks the same again, and is drawn in between the steps. The riders stand in folk.js.
//   const C = new CableCars(sf, D, [{ number, north, s }], { ahead });   C.update(dt, clock);   C.cars → [{ number, on, run, v, matrix }]      ahead: see rolling.js
//   C.rails() → [x, z, dx, dz, speed, …] of those on the way, for everybody else's helper (near.worker.js)
import * as THREE from 'three';
import { corners, lean } from '../objects.js';

const TICK = 1 / 60, LEAD = 10, ROPE = 4.25 /* m/s: nine and a half miles an hour */, L = 8.4, W = 2.45, H = 3.4, FRONT = 2.585, BACK = 1.16 /* from the middle to its two trucks */, clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, hyp = Math.hypot;
const A = {}, B = {}, X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3();

class Track {
  constructor(l) { let d = 0; this.p = l.p; this.x = l.x; this.s = l.p.map((q, i) => d += i ? hyp(q[0] - l.p[i - 1][0], q[2] - l.p[i - 1][2]) : 0); this.len = d; this.north = l.p[0][2] > l.p.at(-1)[2]; }
  at(s, o) { s = clamp(s, 0, this.len); let a = 0, b = this.s.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (this.s[m] <= s) a = m; else b = m; } const t = (s - this.s[a]) / (this.s[b] - this.s[a] || 1), p = this.p[a], q = this.p[b]; o.x = lerp(p[0], q[0], t); o.y = lerp(p[1], q[1], t); o.z = lerp(p[2], q[2], t); return o; }
}

export class CableCars {
  constructor(sf, D, list, { ahead = null } = {}) {
    Object.assign(this, { sf, ahead, nodes: D.nodes, t: 0, lit: new Map() }); const T = D.lanes.filter(l => l.kind === 'track').map(l => new Track(l)); this.north = T.find(l => l.north); this.south = T.find(l => !l.north);
    this.cars = list.map((o, i) => ({ number: o.number, matrix: new THREE.Matrix4(), seed: (i * 0.618 + 0.3) % 1, first: { track: o.north ? this.north : this.south, s: o.s } })); this.rewind(0); this.update(0, sf.clock);
  }
  // Everything back to where it starts, then a short run-up. The same moment always gives the same scene.
  rewind(clock) { this.t = Math.max(0, clock - LEAD); for (const c of this.cars) { Object.assign(c, c.first, { v: 3, a: 0, run: 0, k: 0, on: true, rest: 0, back: 0, block: null }); c.next = this.stop(c); c.was = { on: true, run: 0 }; } }
  // They stop at every cross street: just before it going north, in the level middle of it going uphill to the south.
  stop(c) { for (const x of c.track.x) { const s = c.track.north ? x.line - 5.2 : (x.from + x.to) / 2 + 1.5; if (s > c.s + 3) return s; } return Infinity; }
  // The light drawn over the crossing, as long as there is time to get across. Without a light the cable car has the right of way.
  go(c, x, t) {
    if (x.rule !== 'light') return true; const P = this.sf.dress?.things?.signals?.plan; if (!P) return true; const key = x.n * 2 + (c.track.north ? 1 : 0); let q = this.lit.get(key);
    if (q === undefined) { const [px, pz] = this.nodes[x.n], a = c.track.at(x.line - 4, A), ax = a.x, az = a.z, b = c.track.at(x.line, A), l = hyp(b.x - ax, b.z - az) || 1; let low = 32; q = null; P.list.forEach((n, no) => { const d = hyp(n.x - px, n.z - pz); if (d < low) { low = d; q = { no, street: Math.abs((b.x - ax) * n.d[0] + (b.z - az) * n.d[1]) / l > 0.7 ? 0 : 1 }; } }); this.lit.set(key, q); }
    if (!q) return true; const s = P.state(q.no, q.street, t); return s.car === 'green' && s.left > 3;
  }
  tick(live) {
    const dt = TICK, t = this.t += dt; for (const c of this.cars) {
      const T = c.track; c.was = { on: c.on, run: c.run }; if (!c.on) { if (t > c.back && !this.cars.some(o => o !== c && o.on && o.track === T && o.s < L * 2 + 9)) Object.assign(c, { on: true, s: 1 + L / 2, v: 3, k: 0, was: { on: false, run: c.run } }, { next: this.stop({ track: T, s: 1 + L / 2 }) }); continue; }
      const nose = c.s + L / 2; let a = 1.5 * (1 - (c.v / ROPE) ** 4); const hold = (g, dv, s0) => { const want = s0 + Math.max(0, c.v * 1.25 + c.v * dv / (2 * Math.sqrt(1.5 * 2.2))); a = Math.min(a, 1.5 * (1 - (c.v / ROPE) ** 4 - (want / Math.max(0.12, g)) ** 2)); };
      for (const o of this.cars) if (o !== c && o.on && o.track === T && o.s > c.s) hold(o.s - L / 2 - nose, c.v - o.v, 1.8);
      if (live && this.ahead) { if (!(c.look > t - 0.1 && c.look <= t)) { c.look = t; const f = T.at(nose, A), fx = f.x, fz = f.z, g = T.at(nose + 2, A), l = hyp(g.x - fx, g.z - fz) || 1; c.block = this.ahead(fx, fz, (g.x - fx) / l, (g.z - fz) / l, 16, W / 2); } if (c.block) hold(c.block.gap, c.v - c.block.v, 1.6); } // a car in front of it
      while (T.x[c.k] && c.s - L / 2 > T.x[c.k].to) c.k++; const x = T.x[c.k]; if (x) { const d = x.line - nose; if (d > -0.4 && d < 40 && !this.go(c, x, t)) hold(d, c.v, 0.5); }
      const d = c.next - c.s; if (d < 30) { if (c.rest > 0) { c.rest -= dt; a = -3; if (c.rest <= 0) c.next = this.stop({ track: T, s: c.next }); } else if (d < 0.35 && c.v < 0.35) c.rest = 7 + 4 * c.seed; else hold(d + 0.1, c.v, 0.12); }
      c.a = clamp(a, -4.5, 1.6); c.v = Math.max(0, c.v + c.a * dt); c.s += c.v * dt; c.run += c.v * dt;
      if (c.s > T.len - L / 2 - 1 || T.north && T.at(c.s, A).z < -600) { c.on = false; c.back = t + 25; c.track = T.north ? this.south : this.north; c.k = 0; c.block = null; } // out of sight to the turntable and back
    }
  }
  update(dt, clock) {
    const far = clock < this.t - TICK * 2 || clock > this.t + 3; if (far) this.rewind(clock); while (this.t < clock) this.tick(!far); const a = clamp(1 - (this.t - clock) / TICK, 0, 1);
    for (const c of this.cars) { if (!c.on) { c.matrix.elements[13] = -500; continue; } const s = c.s - (c.was.on ? (c.run - c.was.run) * (1 - a) : 0), f = c.track.at(s + FRONT, A), r = c.track.at(s - BACK, B), t = FRONT / (FRONT + BACK); Z.set(r.x - f.x, r.y - f.y, r.z - f.z).normalize(); X.set(0, 1, 0).cross(Z).normalize(); Y.crossVectors(Z, X); c.matrix.makeBasis(X, Y, Z).setPosition(lerp(f.x, r.x, t), lerp(f.y, r.y, t) + 0.012, lerp(f.z, r.z, t)); }
  }
  rails() { const o = []; for (const c of this.cars) if (c.on) { const e = c.matrix.elements, l = hyp(e[8], e[10]) || 1; o.push(e[12], e[14], -e[8] / l, -e[10] / l, c.v); } return o; }
  find = p => {
    let b = null; for (const c of this.cars) { if (!c.on) continue; const e = c.matrix.elements, u = p.x - e[12], v = p.y - e[13], w = p.z - e[14], x = u * e[0] + v * e[1] + w * e[2], y = u * e[4] + v * e[5] + w * e[6], z = u * e[8] + v * e[9] + w * e[10]; if (Math.abs(x) < W / 2 + 0.2 && Math.abs(z) < L / 2 + 0.2 && y > -0.9 && y < H + 0.6) { b = c; break; } } if (!b) return null;
    const it = { near: 0.1, title: `Cable car ${b.number}`, text: 'Powell–Hyde line', follow: o => { if (!b.on) return false; const e = b.matrix.elements, yaw = Math.atan2(e[8], e[10]), pitch = Math.asin(clamp(-e[9], -1, 1)), lift = L / 2 * Math.abs(e[9]); o.ring = { p: corners(e[12], e[14], yaw, W, L, 0.08), grow: [0, 0, 0, 0] }; o.y0 = e[13] + 0.05; o.slope = [...lean(yaw, pitch, 0), e[12], e[14]]; o.y1 = e[13] + H + lift + 0.1; o.top = [e[12], e[13] + H + lift + 0.4, e[14]]; } }; it.follow(it); return it;
  };
}
