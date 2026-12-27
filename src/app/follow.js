import * as THREE from 'three';
import { through } from './finders.js';

// The camera goes along with somebody: behind a walker, a car, a bus. Right-drag looks at them from another side, the wheel goes nearer or farther; moving the camera in any other way lets go.
//   const F = new Follow(sf, controls)      F.start({ sort: 'person' | 'vehicle', L, H, now })      L, H: length and height of a vehicle
//                                           now(o): fills o.x, o.y, o.z (ground under them) and o.dx, o.dz (where they face), false when they cannot be seen just now
//   F.stop()                                F.on, F.lost (seconds since they were last seen)
//   F.place(dt)                             every frame, after everybody has moved and before the picture, so that nobody trembles in front of the camera
const { clamp } = THREE.MathUtils, TAU = Math.PI * 2, wrap = a => a - TAU * Math.round(a / TAU), ease = (dt, tau) => 1 - Math.exp(-dt / tau), soft = t => t * t * t * (t * (t * 6 - 15) + 10), step = (a, b, t) => soft(clamp((t - a) / (b - a), 0, 1));
// look: height of the point the camera looks at; dist, pitch: where it begins; turn: how fast it swings round behind them; give: how closely it keeps up with a change of pace; ahead: metres in front of them that the camera looks at
const PERSON = { look: 1.36, dist: 4.8, pitch: 0.15, near: 1.3, far: 220, turn: 1.25, give: 7, ahead: 0 }, vehicle = (L, H) => ({ look: H * 0.55, dist: Math.max(4.5 + L * 1.12, H * 2.1) /* a sailing boat is taller than long */, pitch: 0.26, near: L * 0.9, far: 500, turn: L < 7 ? 2.4 : 1.9, give: 5, ahead: L * 0.25 });
// Critically damped, towards zero: the target may move as it likes, only its changes of speed are softened.
const settle = (o, k, dt, w) => { const v = o[k + 'V'], x = o[k], t = (v + w * x) * dt, e = Math.exp(-w * dt); o[k + 'V'] = (v - w * t) * e; o[k] = (x + t) * e; }, REST = { x: 0, y: 0, z: 0, xV: 0, yV: 0, zV: 0 };
const _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _m = new THREE.Quaternion(), _e = new THREE.Euler();

export class Follow {
  constructor(sf, controls) { Object.assign(this, { sf, c: controls, who: null, on: false, lost: 0, room: 1, lift: 0 }); this.t = { x: 0, y: 0, z: 0, dx: 0, dz: -1 }; this.o = { ...REST }; }
  start(who) {
    const S = who.sort === 'person' ? PERSON : vehicle(who.L, who.H), t = this.t; if (!who.now(t)) return false; this.sf.exit?.out({ at: [t.x, t.z], y: t.y }); /* out of the house first */ const again = this.on && this.who.sort === who.sort && who.sort === 'person'; this.S = S; this.who = who; this.on = true; this.lost = 0; this.was = { ...t }; this.v = null; Object.assign(this.o, REST); this.goal = undefined;
    if (!again) { this.heading = Math.atan2(-t.dx, -t.dz); this.off = this.yaw = 0; this.pitch = this.pitchTo = -S.pitch; this.dist = this.distTo = S.dist; this.lift = 0; this.room = 1; }
    this.c.free(); this.way = new Flight(this.sf, this.sf.engine.camera, { x: t.x, y: t.y + 3, z: t.z }); return true;
  }
  stop() { if (!this.on) return; this.on = false; this.who = null; this.way = null; this.c.sync(); this.sf.panel?.let(); }
  aim(x, y) { this.off = wrap(this.off - x); this.pitchTo = clamp(this.pitchTo - y, -1.45, 0.32); }
  zoom(n) { this.distTo = clamp(this.distTo * Math.exp(n), this.S.near, this.S.far); }
  place(dt) {
    if (!this.on) return; const { t, was, S, o, sf } = this, cam = sf.engine.camera; dt = clamp(dt, 0, 0.1); if (!dt) return;
    if (this.who.now(t)) {
      this.lost = 0; const d = Math.hypot(t.x - was.x, t.z - was.z), vx = (t.x - was.x) / dt, vy = (t.y - was.y) / dt, vz = (t.z - was.z) / dt;
      if (d > 6 + 45 * dt) { this.v = null; Object.assign(o, REST); this.way = new Flight(sf, cam, { x: t.x, y: t.y + 3, z: t.z }); } else { if (this.v) { o.xV -= vx - this.v[0]; o.zV -= vz - this.v[2]; o.yV -= vy - this.v[1]; } this.v = [vx, vy, vz]; if (d / dt > 0.3) this.goal = Math.atan2(-vx, -vz); }
      Object.assign(was, t);
    } else { this.lost += dt; if (this.v) { o.xV += this.v[0]; o.yV += this.v[1]; o.zV += this.v[2]; this.v = null; } }
    settle(o, 'x', dt, S.give); settle(o, 'z', dt, S.give); settle(o, 'y', dt, S.give * 0.7); this.heading += wrap((this.goal ?? this.heading) - this.heading) * ease(dt, 1 / S.turn); this.yaw += wrap(this.off - this.yaw) * ease(dt, 0.03); this.pitch += (this.pitchTo - this.pitch) * ease(dt, 0.03); this.dist *= Math.exp(Math.log(this.distTo / this.dist) * ease(dt, 0.09));
    // Behind them, as far as walls, hills and crowns of trees allow.
    const x = was.x + o.x, z = was.z + o.z, g0 = was.y + o.y, y = g0 + S.look, a = this.heading + this.yaw, bx = Math.sin(a), bz = Math.cos(a), cp = Math.cos(this.pitch), sp = Math.sin(-this.pitch), far = this.dist, hill = sf.groundAt(x + bx * cp * far, z + bz * cp * far, y + sp * far + 2) - g0; this.lift += ((hill > 0 ? hill : hill * 0.6) * clamp(1 - far / 90, 0, 1) - this.lift) * ease(dt, 0.35);
    const vx = bx * cp * far, vy = sp * far + this.lift, vz = bz * cp * far, k = this.clear(x, y, z, vx, vy, vz); this.room += (k - this.room) * ease(dt, k < this.room ? 0.07 : 0.7); const r = this.room; _p.set(x + vx * r, y + vy * r, z + vz * r); const low = sf.groundAt(_p.x, _p.z, _p.y + 1); if (_p.y < low + 0.42) _p.y = low + 0.42;
    // Looking at them, or a little past them while the panel covers one side of the picture.
    const lx = x - bx * S.ahead - _p.x, ly = y - _p.y, lz = z - bz * S.ahead - _p.z, fov = this.c.fov, side = Math.atan((sf.panel?.wide() ?? 0) / innerWidth * Math.tan(fov * Math.PI / 360) * cam.aspect), dip = Math.atan((sf.panel?.low() ?? 0) / innerHeight * Math.tan(fov * Math.PI / 360)); this.side = (this.side ?? side) + (side - (this.side ?? side)) * ease(dt, 0.2); this.dip = (this.dip ?? dip) + (dip - (this.dip ?? dip)) * ease(dt, 0.2); _q.setFromEuler(_e.set(Math.atan2(ly, Math.hypot(lx, lz)) - this.dip, Math.atan2(-lx, -lz) - this.side, 0, 'YXZ'));
    if (this.way) { if (this.way.go(dt, cam, _p, _q, fov)) this.way = null; } else { cam.position.copy(_p); cam.quaternion.copy(_q); cam.fov += (fov - cam.fov) * ease(dt, 0.09); } cam.updateMatrixWorld(); this.c.height = Math.max(0.5, cam.position.y - low);
  }
  // Which share of the way from them to the camera is free.
  clear(x, y, z, vx, vy, vz) {
    const S = this.sf.solids, L = Math.hypot(vx, vy, vz), n = Math.min(90, Math.ceil(L / 0.35)); let out = false, free = 1; for (let i = 1; i <= n; i++) { const u = i / n, px = x + vx * u, py = y + vy * u, pz = z + vz * u, h = S?.inside(px, pz), hit = h && h.top > py - 0.3; if (!hit) out = true; if (hit && (out || u * L > 3.5) || py < this.sf.groundAt(px, pz, py + 1) + 0.2) return Math.max(0.12, (u * L - 0.45) / L); }
    if (L > 2) for (const [a, b] of through(this.sf.dress?.trees?.forest, [x, y, z], [x + vx, y + vy, z + vz])) if (a > 0.05 && a < free && b > 0.92) free = a; /* only a crown that the camera itself would sit in matters */ return free < 1 ? Math.max(0.12, free - 0.3 / L) : 1;
  }
}

// The way of the camera to a place and an attitude that may themselves still move: straight and level when it is near, over the roofs when it is far.
const RISE = [0, 0.4], FALL = [0.56, 1], ALONG = [0.13, 0.9];
export class Flight {
  constructor(sf, cam, b) {
    const a = this.a = cam.position.clone(), L = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz); this.q = cam.quaternion.clone(); this.fov = cam.fov; this.t = 0; this.T = clamp(0.9 + 0.6 * Math.log1p(L / 10), 0.9, 6.5); this.up = l > 25 ? over(sf, a, b) : 0;
    this.mid = l > 220 ? new THREE.Quaternion().setFromEuler(_e.set(-clamp(Math.atan2(this.up, l * 0.6), 0.22, 0.8), Math.atan2(-dx, -dz), 0, 'YXZ')) : null; // on a long way it looks ahead and down on what it flies over
  }
  // On by dt towards place b, attitude q and angle of view fov. True when it has arrived.
  go(dt, cam, b, q, fov) {
    this.t += dt; const u = Math.min(1, this.t / this.T), s = this.up ? step(...ALONG, u) : soft(u); cam.position.lerpVectors(this.a, b, s); if (this.up) cam.position.y += this.up * step(...RISE, u) * (1 - step(...FALL, u));
    if (this.mid) cam.quaternion.slerpQuaternions(_m.slerpQuaternions(this.q, this.mid, step(0, 0.5, u)), q, step(0.42, 1, u)); else cam.quaternion.slerpQuaternions(this.q, q, soft(Math.min(1, u * 1.06))); cam.fov = this.fov + (fov - this.fov) * s; return u >= 1;
  }
}
// How far that way has to rise above the straight line so that it stays clear of roofs and hills.
export function over(sf, a, b) {
  const L = Math.hypot(b.x - a.x, b.z - a.z), n = clamp(Math.ceil(L / 6), 60, 600); let up = Math.min(520, 4 + L * 0.13);
  for (let i = 1; i < n; i++) { const u = 0.1 + 0.84 * i / n, s = step(...ALONG, u), k = step(...RISE, u) * (1 - step(...FALL, u)); if (k < 0.04) continue; const x = a.x + (b.x - a.x) * s, z = a.z + (b.z - a.z) * s, top = Math.max(sf.solids?.inside(x, z)?.top ?? -1e9, sf.coarse?.(x, z) ?? sf.groundAt(x, z)) + 5; up = Math.max(up, Math.min(900, (top - a.y - (b.y - a.y) * s) / k)); } return up;
}
