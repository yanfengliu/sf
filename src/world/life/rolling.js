// Draws everybody who drives near the camera: bodies with real glass and turning wheels close by, whole cars farther away, all in a handful of draw calls.
// The helper (driving.js in near.worker.js) says where the axles of each car are, ten times a second and about a second ahead. Each frame finds the place in between and sets the car on the road.
//   const C = new Rolling(engine, { ground });      after prepareCars(). ground(x, z): height of the road
//   C.away(clock)                                   another hour or day: all go
//   C.take(m, t0)                                   what the helper sends: { fresh, models, zero, come, go, states, n }; its times count from t0 on the clock of the page. fresh: another place or hour, the numbers begin anew
//   C.update(dt, clock)                             once a frame, before the picture
//   C.all, C.view(c, a, out)                        what drives now, for the headlights (things/headlights.js)
//   C.get(slot) → the car a number of the helper means: M the rows of its matrix, before those of the frame before, roof: how high there is room above the road, for whoever sits in it (distant.js)
//   C.find(point)                                   the card of the car at a point of the picture
import * as THREE from 'three';
import { CopyData, Group, aim, merge, release, sees } from '../../engine/batch.js';
import { carModels, carNames, carParts, onRoad } from '../assets/cars.js';
import { carMaterial, carPane } from '../assets/cars/live.js';
import { CAR, corners, lean, paintOf } from '../objects.js';
import { STATE } from './driving.js';
import { AS } from './cabs.js';

const HALF = 2048, RING = 20, W = 10, FAR = [22, 70, 250, 1150], FADE = 0.12, SOFT = 0.35, SHADE = 220, RADIUS = 3.1, TURNS = 400, hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v; // TURNS: states taken in per frame
const CABS = [['Yellow', [0.78, 0.50, 0.03]], ['Yellow', [0.78, 0.50, 0.03]], ['Red', [0.52, 0.045, 0.04]], ['White', [0.84, 0.84, 0.83]], ['Green', [0.10, 0.30, 0.16]]], big = s => s[0].toUpperCase() + s.slice(1);

export class Rolling {
  constructor(engine, { ground }) {
    Object.assign(this, { engine, ground, clock: 0, dt: 0, half: 0, live: [], queue: [], at: 0, all: [], a: 1, frame: 1, moves: true, ask: null }); const n = HALF * 2; this.Q = new Float32Array(n * RING * W); this.t = new Float64Array(n * RING); this.a0 = new Float64Array(n); this.a1 = new Float64Array(n); this.on = new Uint8Array(n); this.head = new Uint8Array(n); this.many = new Uint8Array(n); this.kind = new Uint8Array(n); this.last = new Int32Array(n); this.M = new Float32Array(n * 12); this.P = new Float32Array(n * 12); this.was = new Float32Array(n * 2); this.item = new Array(n).fill(null); this.speed = new Float32Array(n * 4);
    // the models: levels 0 and 1 in pieces with wheels that turn, 2 and 3 whole
    const solid = [], glass = [], id = (l, g) => { let i = l.indexOf(g); if (i < 0) { i = l.length; l.push(g); } return i; }; this.models = carNames.map(name => { const P = [0, 1].map(lod => carParts(name, { lod })), [w] = carModels({ only: [name] }), front = P[0].wheels.find(q => q.front).z, rear = P[0].wheels.find(q => !q.front).z; return { name, L: w.length, W: w.width, H: w.height, R: P[0].radius, wheels: P[0].wheels, front, rear, body: [P[0].body, P[1].body, w.lods[2].geo, w.lods[3].geo].map(g => id(solid, g)), pane: [onRoad(name, 0, P[0].glass), onRoad(name, 1), w.lods[2].glass, null].map(g => g ? id(glass, g) : -1), wheel: P.map(p => id(solid, p.wheel)) }; });
    this.data = new CopyData(1024, true); this.own = { tCopy: this.data.uniform }; const mat = carMaterial({ moving: true }), S = merge(solid), G = merge(glass), group = (scene, g, m, name) => new Group(engine, scene, g.geo, m, g, { uniforms: this.own, name });
    this.bodies = group(engine.opaque, S, mat.main, 'rolling'); this.casts = engine.shadows.cams.map((_, i) => group(engine.casters, S, mat.shadow, 'rolling-shadow' + i)); for (const g of this.casts) g.moves = true; this.panes = group(engine.forward, G, carPane(engine, { moving: true }), 'glass'); release(S.geo); release(G.geo);
    this.far = FAR; this.n = 0; this.d = { s: new Int32Array(n), copy: new Int32Array(n), far: new Float32Array(n), dist: new Float32Array(n), alpha: new Float32Array(n), see: new Uint8Array(n), near: new Uint8Array(n) }; (engine.sets ??= []).push(this);
  }

  // ---- what the helper says
  away(clock) { for (const s of this.live) if (this.a1[s] === Infinity) this.a1[s] = clock; this.queue.length = 0; this.at = 0; }
  begin(clock) { this.away(clock); this.half ^= 1; const lo = this.half * HALF; this.live = this.live.filter(s => { if (s < lo || s >= lo + HALF) return true; this.on[s] = 0; this.item[s] = null; return false; }); }
  take(m, t0) { if (m.models) this.names = m.models; if (m.fresh) this.begin(this.clock); this.queue.push([m, t0]); }
  // A bite a frame: heights of the road cost time, and the news is a second early.
  digest(most) {
    while (this.queue.length && most > 0) {
      const [m, t0] = this.queue[0], base = this.half * HALF; if (!this.at) for (let i = 0; i < m.come.length; i += 5) if (m.come[i + 1] >= 0) this.come(base + m.come[i], this.names[m.come[i + 1]], m.come[i + 2], m.come[i + 3], m.come[i + 4] - m.zero + t0);
      const end = Math.min(m.n, this.at + most); for (let i = this.at; i < end; i++) this.state(base, m.states, i * STATE, t0); most -= end - this.at; this.at = end; if (end < m.n) return; for (let i = 0; i < m.go.length; i += 2) { const s = base + m.go[i]; if (this.on[s]) this.a1[s] = Math.max(this.a0[s], m.go[i + 1] - m.zero + t0); } this.queue.shift(); this.at = 0;
    }
  }
  come(s, name, paint, key, t) {
    if (s >= HALF * 2) return; const u = paint / 256, as = AS[name] ?? name, cab = name === 'taxi' ? CABS[paint % CABS.length] : null, p = cab ? null : paintOf(as === 'van' && u < 0.86 ? 0.05 : u); if (!this.on[s]) this.live.push(s); this.on[s] = 1; this.head[s] = this.many[s] = 0; this.kind[s] = carNames.indexOf(as); this.a0[s] = t; this.a1[s] = Infinity; this.last[s] = 0;
    this.item[s] = { s, name: as, key, slot: s - this.half * HALF, title: cab ? `${cab[0]} taxi` : `${big(p.name)} ${name === as ? CAR[as] : 'van'}`, tint: cab ? cab[1] : p.tint, cable: false, on: true, was: { on: true }, v: 0, a: 0, seed: (key * 0.61803) % 1, M: this.M.subarray(s * 12, s * 12 + 12), before: this.P.subarray(s * 12, s * 12 + 12), last: 0, alpha: 0, roof: this.models[this.kind[s]].H - 0.13 };
  }
  state(base, A, o, t0) {
    const s = base + A[o]; if (s >= HALF * 2 || !this.on[s]) return; const { Q, t } = this, fx = A[o + 2], fz = A[o + 3], rx = A[o + 4], rz = A[o + 5]; let yf = A[o + 6], yr = A[o + 7], tilt = 0; const T = A[o + 1] + t0, m = this.models[this.kind[s]]; this.item[s].deck = yf === yf;
    if (yf !== yf) { // on the ground: the height under each wheel close by, one for each axle farther away
      const c = this.engine.camera.position, G = this.ground; if (hyp(fx - c.x, fz - c.z) < 260) { const l = hyp(rx - fx, rz - fz) || 1, w = m.W * 0.42, nx = -(rz - fz) / l * w, nz = (rx - fx) / l * w, a = G(fx + nx, fz + nz), b = G(fx - nx, fz - nz), p = G(rx + nx, rz + nz), q = G(rx - nx, rz - nz); if (Math.abs(a - b) < 0.6 && Math.abs(p - q) < 0.6) { yf = (a + b) / 2; yr = (p + q) / 2; tilt = Math.atan((b + q - a - p) / (4 * w)); } } if (yf !== yf) { yf = G(fx, fz); yr = G(rx, rz); if (Math.abs(yf - yr) > 0.45 * m.L) yr = yf; } }
    let c = this.many[s]; if (c === RING) { this.head[s] = (this.head[s] + 1) % RING; c--; } const k = s * RING + (this.head[s] + c) % RING, j = k * W; this.many[s] = c + 1; t[k] = T; Q[j] = fx; Q[j + 1] = fz; Q[j + 2] = rx; Q[j + 3] = rz; Q[j + 4] = yf; Q[j + 5] = yr; Q[j + 6] = tilt; Q[j + 7] = A[o + 8]; Q[j + 8] = -A[o + 9]; Q[j + 9] = A[o + 10];
    if (c) { const i = s * RING + (this.head[s] + c - 1) % RING, h = i * W, dt = T - t[i]; if (dt > 0.01) { const V = this.speed, v = s * 4; V[v] = (fx - Q[h]) / dt; V[v + 1] = (fz - Q[h + 1]) / dt; V[v + 2] = (rx - Q[h + 2]) / dt; V[v + 3] = (rz - Q[h + 3]) / dt; } }
  }

  get(slot) { return this.item[slot + this.half * HALF]; }

  // ---- once a frame
  update(dt, clock) { this.dt = dt; this.clock = clock; this.digest(TURNS); }
  settle() { this.digest(Infinity); for (const s of this.live) if (this.a1[s] < Infinity) { this.on[s] = 0; this.item[s] = null; } else this.a0[s] = -9; this.live = this.live.filter(s => this.on[s]); }
  // Grow only for rows we send. Keep the rows already filled in this frame,
  // including their previous transforms, without advancing the frame twice.
  grow(need, left) {
    // One body and at most four wheels per remaining car. Even a sudden
    // close view of the whole queue needs only one allocation per frame.
    const old = this.data, next = new CopyData(need + 5 * left, true);
    next.a.set(old.a);
    old.uniform.value.dispose();
    this.own.tCopy.value = next.uniform.value;
    this.data = next;
    return next.a;
  }
  // Where everybody is now. Called by the engine once the camera is set.
  flush() {
    const { Q, t, on, head, many, a0, a1, last, M, P, was, live, d, speed: V } = this, cam = this.engine.camera, e = cam.position, zoom = 2.1445 / cam.projectionMatrix.elements[5], C = this.clock, frame = ++this.frame, all = this.all, more = this.engine.finer ?? 1, far1 = more > 1 ? Math.min(FAR[1] * more, 200) : FAR[1]; this.far = more > 1 ? [Math.min(FAR[0] * more, 150), far1, FAR[2], FAR[3]] : FAR; /* a film that is recorded has the near levels from farther away */ aim(cam); all.length = 0; let n = 0, k = 0, keep = 0, D = this.data.a;
    for (const s of live) {
      if (C > a1[s] + SOFT) { on[s] = 0; this.item[s].last = 0; this.item[s] = null; continue; } live[keep++] = s; let h = head[s], c = many[s], i = s * RING + h; while (c > 1 && t[s * RING + (h + 1) % RING] <= C) { h = (h + 1) % RING; c--; } head[s] = h; many[s] = c; if (!c) continue; i = s * RING + h; const o = i * W; let fx = Q[o], fz = Q[o + 1], rx = Q[o + 2], rz = Q[o + 3], yf = Q[o + 4], yr = Q[o + 5], tilt = Q[o + 6], run = Q[o + 7], steer = Q[o + 8]; const it = this.item[s];
      if (c > 1) { const j = s * RING + (h + 1) % RING, p = j * W, u = clamp((C - t[i]) / (t[j] - t[i] || 1), 0, 1); it.v = (Q[p + 7] - run) / (t[j] - t[i] || 1); fx += (Q[p] - fx) * u; fz += (Q[p + 1] - fz) * u; rx += (Q[p + 2] - rx) * u; rz += (Q[p + 3] - rz) * u; yf += (Q[p + 4] - yf) * u; yr += (Q[p + 5] - yr) * u; tilt += (Q[p + 6] - tilt) * u; run += (Q[p + 7] - run) * u; steer += (Q[p + 8] - steer) * u; }
      else if (C > t[i]) { const g = Math.min(0.4, C - t[i]), v = s * 4; fx += V[v] * g; fz += V[v + 1] * g; rx += V[v + 2] * g; rz += V[v + 3] * g; run += it.v * g; } // the helper is late: straight on for a moment
      it.a = Q[o + 9] & 1 ? -1 : 0; it.blink = Q[o + 9] >> 1; all.push(it);
      // The frame of the body: z from the front axle to the rear one, x to the right of the driver.
      const m = this.models[this.kind[s]]; let zx = rx - fx, zy = yr - yf, zz = rz - fz, l = Math.sqrt(zx * zx + zy * zy + zz * zz) || 1; zx /= l; zy /= l; zz /= l; l = hyp(zz, zx) || 1; let xx = zz / l, xy = 0, xz = -zx / l, yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx; if (tilt) { const cr = Math.cos(tilt), sr = Math.sin(tilt), ax = xx * cr + yx * sr, ay = xy * cr + yy * sr, az = xz * cr + yz * sr; yx = yx * cr - xx * sr; yy = yy * cr - xy * sr; yz = yz * cr - xz * sr; xx = ax; xy = ay; xz = az; }
      const px = fx - zx * m.front, py = yf - zy * m.front, pz = fz - zz * m.front, q = s * 12, fresh = last[s] !== frame - 1 || this.dt === 0; it.x = px; it.y = py; it.z = pz;
      const dist = hyp(px - e.x, py + 0.7 - e.y, pz - e.z), far = dist * zoom, see = sees(px, py + 0.7, pz, RADIUS) >= 0, gone = far > FAR[3] || !see && dist > SHADE; const b = k * 32;
      if (!gone) {
        const need = k + 1 + (far < far1 ? m.wheels.length : 0);
        if (need * 32 > D.length) D = this.grow(need, live.length - keep);
        D[b] = xx; D[b + 1] = yx; D[b + 2] = zx; D[b + 3] = px; D[b + 4] = xy; D[b + 5] = yy; D[b + 6] = zy; D[b + 7] = py; D[b + 8] = xz; D[b + 9] = yz; D[b + 10] = zz; D[b + 11] = pz; D[b + 12] = it.tint[0]; D[b + 13] = it.tint[1]; D[b + 14] = it.tint[2]; D[b + 15] = 1; for (let j = 0; j < 12; j++) D[b + 16 + j] = fresh ? D[b + j] : M[q + j];
      }
      if (!fresh) P.set(it.M, q); M[q] = xx; M[q + 1] = yx; M[q + 2] = zx; M[q + 3] = px; M[q + 4] = xy; M[q + 5] = yy; M[q + 6] = zy; M[q + 7] = py; M[q + 8] = xz; M[q + 9] = yz; M[q + 10] = zz; M[q + 11] = pz; if (fresh) P.set(it.M, q); it.last = frame; it.alpha = Math.min(clamp((C - a0[s]) / SOFT, 0, 1), a1[s] < 1e300 ? clamp(1 - (C - a1[s]) / SOFT, 0, 1) : 1); if (it.deck) it.alpha *= this.engine.decks ?? 1; /* the freeways may arrive after the first picture, and nobody drives on air */ const run0 = fresh ? run : was[s * 2], steer0 = fresh ? steer : was[s * 2 + 1]; was[s * 2] = run % (m.R * TURN); was[s * 2 + 1] = steer; last[s] = frame; if (gone) continue;
      d.s[n] = s; d.copy[n] = k++; d.far[n] = far; d.dist[n] = dist; d.see[n] = see ? 1 : 0; d.alpha[n] = it.alpha; if (d.near[n] = far < far1 ? 1 : 0) {
        wheels(D, b, m, run, steer, run0, steer0);
        k += m.wheels.length;
      } n++;
    }
    live.length = keep; this.n = n; if (k) { const tex = this.data.uniform.value, row = 4096 * 4; tex.clearUpdateRanges(); for (let a = 0; a < k * 32; a += row) tex.addUpdateRange(a, Math.min(row, k * 32 - a)); tex.needsUpdate = true; }
  }
  main() {
    const { bodies: G, panes: P, d, kind, models, far: FAR } = this; G.begin(); P.begin(); for (let i = 0; i < this.n; i++) {
      if (!d.see[i]) continue; const m = models[kind[d.s[i]]], k = d.copy[i], f = d.far[i], a = d.alpha[i]; if (a <= 0.001) continue; let l = 0; while (l < 3 && f > FAR[l]) l++;
      const near = d.near[i];
      if (a < 1) { paintCar(G, P, m, k, near, l, a); continue; }
      const t = (FAR[l] - f) / (FAR[l] * FADE), fade = t < 1 ? Math.max(0.001, t) : 1;
      paintCar(G, P, m, k, near, l, fade);
      if (l < 3 && t < 1) paintCar(G, P, m, k, near, l + 1, -fade);
    } G.end(); P.end();
  }
  shadow(cam, eye, what) {
    const { cams, size } = this.engine.shadows, c = cams.indexOf(cam); for (const g of this.casts) g.visible = false; const G = this.casts[c]; if (!G || what === 'still') return; const wide = cam.right - cam.left, { d, kind, models } = this; if (RADIUS < wide / size * 1.2) return; aim(cam); G.begin();
    for (let i = 0; i < this.n; i++) { const s = d.s[i], q = s * 12, x = this.M[q + 3], y = this.M[q + 7], z = this.M[q + 11]; if (d.alpha[i] < 0.5 || sees(x, y + 0.7, z, RADIUS) < 0) continue; const m = models[kind[s]], far = hyp(x - eye.x, y - eye.y, z - eye.z) * 2.5, l = far < FAR[0] ? 0 : far < FAR[1] ? 1 : far < FAR[2] ? 2 : 3; G.put(m.body[l], d.copy[i], 1); if (l < 2 && d.near[i]) for (let w = 1; w <= m.wheels.length; w++) G.put(m.wheel[l], d.copy[i] + w, 1); } G.end();
  }
  movers(f) { const { d, M } = this; for (let i = 0; i < this.n; i++) if (d.dist[i] < SHADE) { const q = d.s[i] * 12; f(M[q + 3], M[q + 7] + 0.7, M[q + 11], RADIUS); } }

  // ---- for others
  // Place and turn of a car as the headlights want it. The matrix is there already, but they build their own from angles.
  view(c, a, o = {}) { const q = c.s * 12, M = this.M; o.x = M[q + 3]; o.y = M[q + 7]; o.z = M[q + 11]; o.yaw = Math.atan2(M[q + 2], M[q + 10]); o.pitch = Math.asin(clamp(-M[q + 6], -1, 1)); o.roll = Math.atan2(M[q + 4], M[q + 5]); return o; }
  // Metres from the nose of something at x, z, driving towards dx, dz, to the first car in its way, and how fast that one goes. For whatever keeps to its own track.
  ahead(x, z, dx, dz, reach, wide) { let best = null, low = reach; for (const s of this.live) { const it = this.item[s]; if (!it || it.x === undefined) continue; const u = it.x - x, w = it.z - z, along = u * dx + w * dz; if (along < 0 || along > reach + 4) continue; const m = this.models[this.kind[s]], q = s * 12, zx = this.M[q + 2], zz = this.M[q + 10], turn = Math.abs(zx * dx + zz * dz), half = m.L / 2 * turn + m.W / 2 * Math.sqrt(Math.max(0, 1 - turn * turn)), side = m.W / 2 * turn + m.L / 2 * Math.sqrt(Math.max(0, 1 - turn * turn)); if (Math.abs(-u * dz + w * dx) > wide + side) continue; if (along - half < low) { low = along - half; best = { gap: low, v: Math.max(0, it.v * -(zx * dx + zz * dz)) }; } } return best; }
  find = p => {
    let b = null; const V = {}; for (const i of this.d.s.subarray(0, this.n)) { const it = this.item[i]; if (!it) continue; const m = this.models[this.kind[i]], q = i * 12, M = this.M, u = p.x - M[q + 3], v = p.y - M[q + 7], w = p.z - M[q + 11], x = u * M[q] + v * M[q + 4] + w * M[q + 8], y = u * M[q + 1] + v * M[q + 5] + w * M[q + 9], z = u * M[q + 2] + v * M[q + 6] + w * M[q + 10]; if (Math.abs(x) < m.W / 2 + 0.2 && Math.abs(z) < m.L / 2 + 0.2 && y > -0.5 && y < m.H + 0.3) { b = it; break; } } if (!b) return null; const { L, W: wide, H } = this.models[this.kind[b.s]];
    const o = { near: 0.1, title: b.title, text: '…', car: b, asked: 0, follow: o => { if (this.item[b.s] !== b || this.a1[b.s] < this.clock) return false; if (this.ask && performance.now() - o.asked > 1000) { o.asked = performance.now(); this.ask(o); } const v = this.view(b, 1, V), lift = L / 2 * Math.abs(Math.sin(v.pitch)); o.ring = { p: corners(v.x, v.z, v.yaw, wide, L, 0.08), grow: [0, 0, 0, 0] }; o.y0 = v.y + 0.05; o.slope = [...lean(v.yaw, v.pitch, v.roll), v.x, v.z]; o.y1 = v.y + H + lift + 0.1; o.top = [v.x, v.y + H + lift + 0.4, v.z]; } }; o.follow(o); return o;
  };
}
// Send one level to the body, glass and wheel batches.
function paintCar(G, P, m, k, near, l, fade) {
  G.put(m.body[l], k, fade);
  if (m.pane[l] >= 0) P.put(m.pane[l], k, fade < 0 ? 1 + fade : fade);
  if (l < 2 && near) for (let w = 1; w <= m.wheels.length; w++) G.put(m.wheel[l], k + w, fade);
}

const TURN = Math.PI * 2;
// Wheels on one side share a roll angle. Those on the other side turn
// the same amount backwards. Keep the previous pose for motion blur.
function wheels(D, b, m, run, steer, run0, steer0) {
  const r = (-run / m.R) % TURN, cr = Math.cos(r), sr = Math.sin(r);
  const r0 = (-run0 / m.R) % TURN, cr0 = Math.cos(r0), sr0 = Math.sin(r0);
  let o = b + 32;
  for (const w of m.wheels) {
    wheel(D, o, b, w, cr, sr * w.side, steer);
    wheel(D, o + 16, b + 16, w, cr0, sr0 * w.side, steer0);
    D[o + 12] = D[o + 13] = D[o + 14] = D[o + 15] = 1;
    o += 32;
  }
}

function wheel(D, o, b, w, cr, sr, steer) {
  const y = (w.side < 0 ? Math.PI : 0) + (w.front ? steer : 0);
  const c = Math.cos(y), s = Math.sin(y), xy = s * sr, xz = s * cr, zy = c * sr, zz = c * cr;
  for (let j = 0; j < 12; j += 4) {
    const a = D[b + j], e = D[b + j + 1], f = D[b + j + 2];
    // The final additions keep zero entries positive as in the other matrices.
    D[o + j] = a * c - f * s + 0;
    D[o + j + 1] = a * xy + e * cr + f * zy + 0;
    D[o + j + 2] = a * xz - e * sr + f * zz + 0;
    D[o + j + 3] = a * w.x + e * w.y + f * w.z + D[b + j + 3];
  }
}
