import * as THREE from 'three';
import { Flight, Follow } from './follow.js';
import { Zoom } from './zoom.js';

// Getting around with mouse and keyboard, on foot or in the air.
// Mouse: left click selects, middle-drag pans, right-drag turns the view, the wheel goes toward the cursor or up and away from it (zoom.js). Keys: WASD or arrows, Shift to go faster, Q and E for down and up.
// Speed follows height above the ground, so the city slides by at the same comfortable rate at every altitude.
export const EYE = 1.68;
const WALK = 2.1, RUN = 5.6, CLICK = 4, MAX_PITCH = 1.54;
const { clamp } = THREE.MathUtils;
const ease = (dt, tau) => 1 - Math.exp(-dt / tau); // share of the remaining way covered in dt; the same path at any frame rate
// Critically damped spring: no jolt at a curb, no bounce after it.
const spring = (o, k, target, dt, w) => { const x = o[k] - target, v = o[k + 'V'] || 0, e = Math.exp(-w * dt), t = (v + w * x) * dt; o[k + 'V'] = (v - w * t) * e; o[k] = target + (x + t) * e; };
const soft = t => t * t * t * (t * (t * 6 - 15) + 10);
const UP = new THREE.Vector3(0, 1, 0), _e = new THREE.Euler(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _d = new THREE.Vector3(), _z = new THREE.Vector3(), _move = new THREE.Vector3();

export class Controls {
  constructor(sf, el, views = []) {
    Object.assign(this, { sf, el, views, cam: sf.engine.camera, keys: new Set(), mode: 'fly', drag: null, press: null, trip: null, used: false, touches: new Map(), drift: new THREE.Vector3() });
    this.vel = new THREE.Vector3(); this.lead = new THREE.Vector3(); this.zooming = new Zoom(sf); this.follow = new Follow(sf, this); this.slide = new THREE.Vector3(); this.spin = new THREE.Vector2(); this.turn = 0; this.lift = 0; this.fov = this.cam.fov;
    this.reach = { d: 60, at: new THREE.Vector3(), t: 0 }; this.pointer = [innerWidth / 2, innerHeight / 2]; this.sync(); this.listen();
  }

  listen() {
    const el = this.el, on = (t, n, f, o) => t.addEventListener(n, f, o);
    on(window, 'keydown', ev => {
      if (ev.target.closest?.('input, select, textarea') || ev.ctrlKey || ev.metaKey || ev.altKey) return;
      if (/^(Arrow|Space|Page)/.test(ev.code)) ev.preventDefault();
      this.keys.add(ev.code); if (ev.repeat) return; const n = /^(?:Digit|Numpad)([1-9])$/.exec(ev.code);
      if (ev.code === 'KeyC' && this.mode === 'walk') {
        this.firstPerson = !this.firstPerson;
        this.perspective();
        this.sf.onMode?.('walk');
        return;
      }
      if (ev.code === 'KeyF') { if (!this.sf.exit?.leave({ fly: true })) this.setMode(this.mode === 'fly' ? 'walk' : 'fly'); } else if (n && this.views[n[1] - 1]) this.flyTo(this.views[n[1] - 1]); else if (/^(Key[WASDQEC]|Arrow|Space|Page)/.test(ev.code)) { if (!/^Arrow[LR]/.test(ev.code)) this.follow.stop(); this.interrupt(); }
      this.touch();
    });
    on(window, 'keyup', ev => this.keys.delete(ev.code)); on(window, 'blur', () => this.keys.clear()); on(document, 'visibilitychange', () => this.keys.clear());
    on(el, 'contextmenu', ev => ev.preventDefault()); on(el, 'mousedown', ev => { if (ev.button === 1) ev.preventDefault(); }); on(el, 'auxclick', ev => ev.preventDefault());
    // The buttons held decide what a drag does, so going from one to the other without letting go works too. The left button never moves the camera.
    const doing = ev => ev.pointerType === 'touch' ? (this.touches.size > 1 ? 'pan' : 'turn') : ev.buttons & 2 ? 'turn' : ev.buttons & 4 ? 'pan' : null;
    on(el, 'pointerdown', ev => {
      el.focus({ preventScroll: true }); this.touch(); this.pointer = [ev.clientX, ev.clientY]; try { el.setPointerCapture(ev.pointerId); } catch { /* the pointer may be gone already */ }
      if (ev.pointerType === 'touch') { this.touches.set(ev.pointerId, [ev.clientX, ev.clientY]); if (this.touches.size === 2) { this.let(ev); this.pinch = this.spread(); } }
      this.press = this.touches.size < 2 && (ev.button === 0 || ev.pointerType === 'touch') ? { x: ev.clientX, y: ev.clientY, t: ev.timeStamp, far: 0 } : null; this.take(doing(ev), ...this.middle(ev));
    });
    on(el, 'pointermove', ev => {
      if (ev.pointerType === 'touch') { if (!this.touches.has(ev.pointerId)) return; this.touches.set(ev.pointerId, [ev.clientX, ev.clientY]); }
      const [x, y] = this.pointer = this.middle(ev), q = this.press; if (q) q.far = Math.max(q.far, Math.hypot(x - q.x, y - q.y)); const kind = doing(ev);
      if (kind !== (this.drag?.kind ?? null)) { this.let(ev); this.take(kind, x, y); } const h = this.drag; if (!h) return; const dx = x - h.x, dy = y - h.y; h.x = x; h.y = y; if (!dx && !dy && this.touches.size < 2) return; if ((h.moved += Math.hypot(dx, dy)) < 2) return; this.interrupt(); if (h.kind === 'pan' && this.touches.size < 2 && this.follow.on) { this.follow.stop(); h.to = null; this.grab(x, y); }
      if (h.kind === 'turn') { const k = (ev.pointerType === 'touch' ? 0.0050 : 0.0032) * this.zoom(); this.aim(dx * k, dy * k); h.log.push([ev.timeStamp, dx * k, dy * k]); } else { if (!this.follow.on) { this.haul(x, y); h.log.push([ev.timeStamp, h.to.x, h.to.y, h.to.z]); } if (this.touches.size === 2) { const w = this.spread(); this.zoomBy(Math.log(this.pinch / w)); this.pinch = w; } }
      if (h.log.length > 16) h.log.shift();
    });
    const up = ev => {
      this.touches.delete(ev.pointerId); const q = this.press; this.press = null; this.let(ev); if (ev.type === 'pointerup' && q && q.far < CLICK && ev.timeStamp - q.t < 700) this.sf.onClick?.(q.x, q.y);
    };
    on(el, 'pointerup', up); on(el, 'pointercancel', up); on(el, 'lostpointercapture', ev => { if (this.drag || this.press) up(ev); });
    on(el, 'wheel', ev => {
      ev.preventDefault(); this.touch(); this.interrupt(); const n = clamp(ev.deltaY * (ev.deltaMode === 1 ? 33 : ev.deltaMode === 2 ? 300 : 1), -300, 300) / 100; if (this.shoulder) { this.shoulder.zoom(n * .15); return; } if (this.mode === 'walk') { this.fov = clamp(this.fov * Math.exp(n * 0.09), 16, 72); return; }
      this.zoomBy((ev.ctrlKey && Math.abs(ev.deltaY) < 50 ? 1.2 : 0.2) * n * (ev.shiftKey ? 2 : 1)); // a notch changes the distance to what is under the cursor by a fifth; two fingers on a touchpad arrive as small steps with Ctrl
    }, { passive: false });
  }
  // n: change of the distance as a logarithm, positive away from the goal. A path holds until the cursor points at something else or the camera is moved in another way.
  zoomBy(n) {
    if (this.shoulder) { this.shoulder.zoom(n); return; }
    if (this.follow.on) { this.follow.zoom(n); return; } const Z = this.zooming, [x, y] = this.spot(); if (Z.path && !Z.off && (n > 0 || Math.hypot(x - Z.mouse[0], y - Z.mouse[1]) < 7)) { Z.turn(n); return; }
    const lay = (rest, v) => { Z.lay(this.cam.position, this.ray(x, y), this.reachNow(), this.cam.getWorldDirection(new THREE.Vector3())); Z.mouse = [x, y]; Z.off = false; Z.v = v; Z.turn(rest); };
    const rest = Z.path ? Z.goal - Z.l : 0, was = Z.path?.d; lay((Math.sign(rest) === Math.sign(n) ? rest : 0) + n, Math.sign(Z.v) === Math.sign(n) ? Z.v * (was ? Math.min(1, was / this.reachNow()) : 1) : 0); const mine = Z.path;
    // The distance known at once may belong to where the cursor was a moment ago; a fresh reading arrives a frame or two later.
    this.look(x, y).then(() => { if (Z.path !== mine || Z.off || Math.abs(Z.l) > 0.5) return; const d = this.reachNow(), k = mine.d / d; if (Math.abs(Math.log(k)) > 0.12) lay(Z.goal - Z.l, Z.v * k); });
  }
  touch() { if (!this.used) { this.used = true; this.sf.onUse?.(); } }
  zoom() { return Math.tan(this.cam.fov * Math.PI / 360) / Math.tan(25 * Math.PI / 180); }
  aim(x, y) { if (this.follow.on) { this.follow.aim(x, y); return; } this.zooming.off = true; this.tyaw -= x; this.tpitch = clamp(this.tpitch - y, -MAX_PITCH, MAX_PITCH); }
  spread() { const [a, b] = [...this.touches.values()]; return Math.max(20, Math.hypot(a[0] - b[0], a[1] - b[1])); }
  middle(ev) { const t = [...this.touches.values()]; return t.length > 1 ? [(t[0][0] + t[1][0]) / 2, (t[0][1] + t[1][1]) / 2] : [ev.clientX, ev.clientY]; }

  // ---- dragging
  take(kind, x, y) { this.drag = kind ? { kind, x, y, moved: 0, log: [] } : null; this.el.style.cursor = kind === 'pan' ? 'grabbing' : kind ? 'move' : ''; if (!kind) return; this.spin.set(0, 0); this.drift.set(0, 0, 0); if (kind === 'pan') { this.grab(x, y); this.look(x, y).then(() => { if (this.drag?.kind === 'pan') this.grab(this.drag.x, this.drag.y); }); } }
  // Hold the point under the cursor. While held it stays under the cursor: the camera slides level with the ground when looking down on the city, and upright when looking along a street.
  grab(x, y) {
    const h = this.drag, r = this.ray(x, y), p = h.to || this.cam.position, w = this.mode === 'walk' ? 1 : THREE.MathUtils.smoothstep(-r.y, 0.14, 0.4); h.d = clamp(this.reachNow(), 1.5, Math.max(25, this.height * 8)); h.base = p.clone(); h.to = p.clone(); h.at = p.clone().addScaledVector(r, h.d);
    h.n = this.cam.getWorldDirection(new THREE.Vector3()).multiplyScalar(1 - w).addScaledVector(UP, -w).normalize(); if (this.mode === 'walk' && r.y > -0.2) h.n = this.cam.getWorldDirection(new THREE.Vector3()).setY(0).normalize();
  }
  haul(x, y) { const h = this.drag, r = this.ray(x, y), k = r.dot(h.n), D = _d.subVectors(h.at, h.base).dot(h.n), s = k > 0.02 ? Math.min(D / k, h.d * 5) : h.d * 5; h.to.copy(h.at).addScaledVector(r, -s); }
  // Letting go while the mouse still moves lets the camera coast to a stop.
  let(ev) {
    const h = this.drag; this.drag = null; this.el.style.cursor = ''; if (!h || ev.type === 'pointercancel') return; const L = h.log.filter(p => ev.timeStamp - p[0] < 70); if (L.length < 2) return; const t = Math.max(16, ev.timeStamp - L[0][0]) / 1000;
    if (h.kind === 'turn') this.spin.set(clamp(L.reduce((s, p) => s + p[1], 0) / t, -2.6, 2.6), clamp(L.reduce((s, p) => s + p[2], 0) / t, -1.6, 1.6)); else { const e = L.at(-1), a = L[0]; this.drift.set(e[1] - a[1], e[2] - a[2], e[3] - a[3]).divideScalar(t); const top = this.pace(1) * 2; if (this.drift.length() > top) this.drift.setLength(top); this.slide.copy(h.to).sub(this.cam.position); }
  }

  // ---- what is under the cursor, and how far
  spot() { return this.pointer; }
  ray(x, y) { return new THREE.Vector3(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2, 0.5).unproject(this.sf.engine.camera).sub(this.sf.engine.camera.position).normalize(); }
  async look(x, y) { const at = this.cam.position.clone(), d = await this.sf.engine.pick(x / innerWidth, 1 - y / innerHeight); if (d === undefined) return; this.reach = { d: d > 0 ? d : Math.max(40, this.height * 3), at, t: performance.now() }; }
  reachNow() { return Math.max(0.6, this.reach.d - this.cam.position.distanceTo(this.reach.at) * Math.sign(_d.subVectors(this.cam.position, this.reach.at).dot(this.ray(...this.spot())) || 1)); }

  // ---- modes and trips
  // On foot the navigation eye stays with the feet. Only the display
  // eye moves around them. Picking always uses the actual picture.
  perspective() {
    const want = this.mode === 'walk' && !this.firstPerson;
    if (!want) {
      if (this.shoulder) {
        const real = this.sf.engine.camera;
        if (this.mode === 'walk') {
          real.position.copy(this.cam.position); real.quaternion.copy(this.cam.quaternion);
          real.fov = this.cam.fov; this.fov = 54;
        }
        this.shoulder.stop(this);
        this.shoulder = null;
      }
    } else if (!this.shoulder) {
      if (!this.arm) {
        this.loading ??= import('./shoulder.js').then(({ Shoulder }) => {
          this.arm = new Shoulder();
          this.perspective();
        }).catch(e => { this.loading = null; console.error('[sf] walking view', e); });
      } else {
        this.shoulder = this.arm;
        this.arm.start(this);
      }
    }
  }
  setMode(m) {
    if (m === this.mode) return; this.follow.stop(); this.interrupt(); this.mode = m; const p = this.cam.position;
    if (m === 'walk') { this.foot = this.sf.groundAt(p.x, p.z, this.sf.dress?.landmarks?.works?.nearDeck?.(p.x, p.z) ? p.y : 1e9); this.footV = 0; this.drop = { from: Math.max(0, p.y - this.foot - EYE), t: 0, T: clamp(0.35 + 0.16 * Math.sqrt(Math.max(0, p.y - this.foot - EYE)), 0.35, 2.4) }; this.zooming.drop(); this.fov = Math.max(this.fov, 50); } else this.drop = null;
    this.perspective(); this.sf.onMode?.(m);
  }
  // Glide to a viewpoint: over the roofs on long trips, turning on the way, arriving at rest. then: called on arrival.
  flyTo(v, then) {
    this.sf.exit?.out(v); this.follow.stop(); this.free(); const y = v.y ?? this.sf.groundAt(v.at[0], v.at[1]) + (v.h ?? 1.7), b = new THREE.Vector3(v.at[0], y, v.at[1]), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(b, new THREE.Vector3(...v.look), UP));
    this.trip = { b, q, fov: v.fov || 50, then, way: new Flight(this.sf, this.cam, b) }; this.sf.onTrip?.(v);
  }
  // Something else moves the camera from now on.
  free() { if (this.mode === 'walk') { this.mode = 'fly'; this.drop = null; this.perspective(); this.sf.onMode?.('fly'); } this.trip = null; for (const v of [this.vel, this.lead, this.slide, this.spin, this.drift]) v.set(0, 0, 0); this.turn = 0; this.zooming.drop(); this.fov = 50; }
  interrupt() { if (!this.trip) return; const T = this.trip; this.trip = null; this.sync(); this.fov = T.fov; this.vel.copy(T.v || _a.set(0, 0, 0)); this.lead.copy(this.vel); }
  sync() {
    if (this.shoulder) {
      this.shoulder.stop(this);
      this.shoulder.start(this);
    }
    _e.setFromQuaternion(this.cam.quaternion, 'YXZ'); this.yaw = this.tyaw = _e.y; this.pitch = this.tpitch = _e.x; this.roll = _e.z; /* stopped in the middle of a turn */ this.vel.set(0, 0, 0); this.lead.set(0, 0, 0); this.zooming.drop(); this.slide.set(0, 0, 0); this.spin.set(0, 0); this.drift.set(0, 0, 0); this.turn = 0; this.fov = this.cam.fov; const p = this.cam.position; this.foot = this.sf.groundAt(p.x, p.z, this.sf.dress?.landmarks?.works?.nearDeck?.(p.x, p.z) ? p.y : 1e9); this.footV = 0; this.height = Math.max(0.5, p.y - this.foot); }

  // Metres per second. In the air: a slow drift at street level, growing in step with height.
  pace(fast) {
    if (this.mode === 'walk' && !(this.drop?.from > 4)) {
      if (this.shoulder?.driver?.steps > 0) return fast ? 1.65 : 1.2;
      return fast ? RUN : WALK;
    }
    return Math.min(1200, (2.6 + 0.55 * Math.max(0, this.height - 2)) * (fast ? 3 : 1));
  }

  update(dt) {
    dt = clamp(dt, 0, 0.05); const c = this.cam, p = c.position, k = (a, b, c) => this.keys.has(a) || b && this.keys.has(b) || c && this.keys.has(c) ? 1 : 0; if (!dt) return;
    if (this.trip) { const T = this.trip; _a.copy(p); const there = T.way.go(dt, c, T.b, T.q, T.fov); T.v = _b.subVectors(p, _a).divideScalar(dt).clone(); if (there) { this.trip = null; this.sync(); T.then?.(); } return; }
    // Integrate steering and acceleration in short equal intervals.
    // At 60, 120 and 240 Hz these are the same steps. Sample input,
    // resolve obstacles and draw the world once per displayed frame.
    const steps = Math.max(1, Math.round(dt * 240)), step = dt / steps;
    const steer = (k('ArrowLeft') - k('ArrowRight')) * 1.35, steerBy = ease(step, .09);
    const walk = this.mode === 'walk', f = k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown'), s = k('KeyD') - k('KeyA');
    const u = walk ? 0 : k('KeyE', 'Space', 'PageUp') - k('KeyQ', 'KeyC', 'PageDown'), fast = k('ShiftLeft', 'ShiftRight');
    const look = ease(step, .022), accel = ease(step, walk ? .045 : .065);
    const pace = Math.log(this.pace(fast)), adjust = ease(step, .16);
    const delta = _move.set(0, 0, 0);
    let logSpeed = Math.log(this.speed || 2);
    for (let i = 0; i < steps; i++) {
      this.turn += (steer - this.turn) * steerBy;
      if (this.follow.on) {
        if (Math.abs(this.turn) > 1e-3) this.follow.aim(-this.turn * step, 0);
      } else this.tyaw += this.turn * step;
      if (this.spin.lengthSq() > 1e-6) {
        this.aim(this.spin.x * step, this.spin.y * step);
        this.spin.multiplyScalar(Math.exp(-step / .1));
      }
      if (this.follow.on) continue;
      this.yaw += (this.tyaw - this.yaw) * look; this.pitch += (this.tpitch - this.pitch) * look;
      const sn = Math.sin(this.yaw), cs = Math.cos(this.yaw), want = _a.set(-sn, 0, -cs);
      if (!walk) want.multiplyScalar(Math.cos(this.pitch)).setY(Math.sin(this.pitch));
      want.multiplyScalar(f).addScaledVector(_b.set(cs, 0, -sn), s); want.y += u;
      if (want.lengthSq() > 1) want.normalize();
      logSpeed += (pace - logSpeed) * adjust;
      this.speed = Math.exp(logSpeed);
      this.lead.lerp(want.multiplyScalar(this.speed), accel);
      this.vel.lerp(this.lead, accel);
      if (!f && !s && !u && this.vel.lengthSq() < 1e-6) this.vel.set(0, 0, 0);
      delta.addScaledVector(this.vel, step);
    }
    if (this.follow.on) return; // follow.js places the camera once everybody has moved
    this.roll = Math.abs(this.roll) > 1e-5 ? this.roll * Math.exp(-dt / .12) : 0;
    c.quaternion.setFromEuler(_e.set(this.pitch, this.yaw, this.roll, 'YXZ'));
    c.fov += (this.fov - c.fov) * ease(dt, .09);
    const from = _b.copy(p); p.add(delta); const h = this.drag;
    if (h?.kind === 'pan') {
      h.at.add(delta); h.base.add(delta); h.to.add(delta);
      p.lerp(h.to, ease(dt, .028));
    } else if (this.drift.lengthSq() > 1e-6) {
      const t = ease(dt, .16);
      p.addScaledVector(this.drift, .16 * t);
      this.drift.multiplyScalar(1 - t);
    }
    if (this.slide.lengthSq() > 1e-8) { const e = ease(dt, 0.035); p.addScaledVector(this.slide, e); this.slide.multiplyScalar(1 - e); }
    const Z = this.zooming, own = this.vel.lengthSq() > 1e-5 || h || this.drift.lengthSq() > 1e-4; if (own || this.spin.lengthSq() > 1e-6 || Math.abs(this.turn) > 1e-3) Z.off = true; { const tip = Z.update(dt, _z); p.add(_z); if (tip) { this.tpitch = clamp(this.tpitch + tip, -MAX_PITCH, MAX_PITCH); this.pitch = clamp(this.pitch + tip, -MAX_PITCH, MAX_PITCH); c.quaternion.setFromEuler(_e.set(this.pitch, this.yaw, this.roll, 'YXZ')); } }

    // Walls push you along them. On foot, ledges too high to step onto do the same.
    const floorFrom = walk && this.sf.dress?.landmarks?.works?.nearDeck?.(p.x, p.z) ? p.y : 1e9;
    if (walk) { const mx = p.x - from.x, mz = p.z - from.z, L = Math.hypot(mx, mz); if (L > 1e-5) { const ax = p.x + mx / L * 0.3, az = p.z + mz / L * 0.3, h = this.sf.groundAt(ax, az, floorFrom); if (h - this.foot > 0.55) { const gx = this.sf.groundAt(ax + 0.25, az, floorFrom) - this.sf.groundAt(ax - 0.25, az, floorFrom), gz = this.sf.groundAt(ax, az + 0.25, floorFrom) - this.sf.groundAt(ax, az - 0.25, floorFrom), l = Math.hypot(gx, gz) || 1, up = (mx * gx + mz * gz) / l; if (up > 0) { p.x -= gx / l * up; p.z -= gz / l * up; if (this.sf.groundAt(p.x, p.z, floorFrom) - this.foot > 0.55) { p.x = from.x; p.z = from.z; } } } } }
    const court = walk && !this.sf.inside?.walker?.h && this.sf.sheets?.fences?.block(from, p, this.foot);
    const hit = (walk || own) && this.sf.solids?.push(p, walk ? 0.38 : 0.6, dt) || court; if (hit) // the wheel's path keeps clear of walls by itself
      { const into = this.vel.x * hit[0] + this.vel.z * hit[1]; if (into < 0) { this.vel.x -= into * hit[0]; this.vel.z -= into * hit[1]; } }

    if (walk) this.sf.ponds?.waters.push(p, 0.45, dt);
    const g = this.sf.groundAt(p.x, p.z, walk ? floorFrom : p.y); this.height *= Math.exp((Math.log(Math.max(0.5, p.y - g)) - Math.log(this.height)) * ease(dt, 0.22));
    if (walk) { spring(this, 'foot', g, dt, 17); let lift = 0; if (this.drop) { const D = this.drop; D.t += dt; lift = D.from * (1 - soft(Math.min(1, D.t / D.T))); if (D.t >= D.T) this.drop = null; } p.y = this.foot + EYE + lift; }
    else { const low = Math.max(g, 0.95) + 1.1; if (p.y < low) { p.y += (low - p.y) * ease(dt, 0.05); if (this.vel.y < 0) this.vel.y *= Math.exp(-dt / 0.05); } }
    const now = performance.now(); if (now - this.reach.t > 160 && !walk && !h) { this.reach.t = now; this.look(...this.spot()); }
  }
}
