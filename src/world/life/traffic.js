// Everything that drives. Each lane is a line with road heights; drivers keep a safe gap, stop at stop lines and take turns at crossings.
// Runs in fixed steps from clock 0, so a given moment always looks the same, and is drawn in between steps so motion stays smooth at any frame rate.
import * as THREE from 'three';
import { LodSet, assetMaterial } from '../assets.js';
import { carParts, carSizes, wheelMatrix } from '../assets/cars.js';
import { CAR, corners, paintOf, pose, lean } from '../objects.js';

const TICK = 1 / 60, clamp = THREE.MathUtils.clamp, lerp = (a, b, t) => a + (b - a) * t, turn = a => Math.atan2(Math.sin(a), Math.cos(a)), hyp = Math.hypot;
const rng = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

class Lane {
  constructor(o) {
    Object.assign(this, o); let d = 0; this.s = o.p.map((q, i) => d += i ? hyp(q[0] - o.p[i - 1][0], q[2] - o.p[i - 1][2]) : 0); this.len = d; this.q = []; const a = o.p[0], b = o.p.at(-1); this.ns = Math.abs(b[2] - a[2]) > Math.abs(b[0] - a[0]);
    // how fast one drives here: slower on steep or bent stretches, a crawl on the crooked block
    this.v = o.p.map((q, i) => { const a = o.p[Math.max(0, i - 2)], c = o.p[Math.min(o.p.length - 1, i + 2)], g = Math.abs(c[1] - a[1]) / (hyp(c[0] - a[0], c[2] - a[2]) || 1), t0 = Math.atan2(q[0] - a[0], q[2] - a[2]), t1 = Math.atan2(c[0] - q[0], c[2] - q[2]), k = Math.abs(turn(t1 - t0)) / 4; const top = o.kind === 'main' ? 12.5 : 9.5; return Math.min(top, top * (1 - 1.5 * Math.max(0, g - 0.06)), Math.sqrt(1.1 / Math.max(k, 1e-3))); });
    if (o.kind === 'crooked') o.p.forEach((q, i) => { if (q[0] > 1 && q[0] < 124) this.v[i] = Math.min(this.v[i], 2.35); });
  }
  at(s, o) { s = clamp(s, 0, this.len); let a = 0, b = this.s.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (this.s[m] <= s) a = m; else b = m; } const t = (s - this.s[a]) / (this.s[b] - this.s[a] || 1), p = this.p[a], q = this.p[b]; o.x = lerp(p[0], q[0], t); o.y = lerp(p[1], q[1], t); o.z = lerp(p[2], q[2], t); o.v = lerp(this.v[a], this.v[b], t); return o; }
}
const A = {}, B = {};

export class Traffic {
  constructor(sf, engine, D, { cable = [] } = {}) {
    Object.assign(this, { sf, engine, t: 0, lead: 10 }); this.lanes = D.lanes.map(l => new Lane(l)); this.nodes = D.nodes.map((p, i) => ({ p, i, held: new Set() })); this.all = []; const R = rng(23), edge = q => q[0] < -405 || q[0] > 605 || q[2] < -640 || q[2] > 405;
    const names = carSizes.map(c => c.name), pick = () => { let u = R(); for (const c of carSizes) if ((u -= c.share) < 0) return c.name; return names[1]; };
    const put = (lane, s, o = {}) => { const name = o.name ?? pick(), size = carSizes.find(c => c.name === name), c = { lane, s, v: 3, L: size?.length ?? 8.4, W: size?.width ?? 2.45, H: size?.height ?? 3.4, wb: size?.wheelbase ?? 3.745, name, paint: name === 'van' ? paintOf(0.05) : paintOf(R()), pace: 0.88 + R() * 0.24, k: 0, wait: 0, go: false, on: true, run: 0, seed: R(), ...o }; while (lane.x[c.k] && lane.x[c.k].to < s - c.L / 2) c.k++; lane.q.push(c); this.all.push(c); return c; };
    for (const l of this.lanes) {
      if (!edge(l.p[0]) || !edge(l.p.at(-1))) continue; // a lane must begin and end out of sight
      if (l.kind === 'crooked') { const i = l.p.findIndex(q => q[0] > 2), s0 = l.s[i]; for (const d of [102, 83, 71, 49, 33, 20, 7]) put(l, s0 + d + R() * 3); for (let k = 0, s = s0 - 22; k < 5; k++, s -= 7.4) put(l, s); put(l, 60); put(l, l.len - 90); put(l, l.len - 260); continue; }
      const n = l.kind === 'main' ? 7 : l.kind === 'track' ? 4 : /Union|Leavenworth|Larkin|Jones|North/.test(l.name) ? 4 : 3; for (let i = 0; i < n; i++) put(l, (i + 0.25 + R() * 0.5) * l.len / n);
    }
    const track = this.lanes.filter(l => l.kind === 'track'), north = track.find(l => l.p[0][2] > l.p.at(-1)[2]), south = track.find(l => l !== north); this.track = [north, south];
    this.cable = cable.map(o => { const lane = o.north ? north : south; lane.q = lane.q.filter(c => { if (Math.abs(c.s - o.s) > 14) return true; this.all.splice(this.all.indexOf(c), 1); return false; }); const c = put(lane, o.s, { name: 'cable', cable: o.number, L: 8.4, W: 2.45, H: 3.4, wb: 3.745, pace: 1, rest: 0 }); c.next = this.stopAfter(c); return c; });
    for (const l of this.lanes) l.q.sort((a, b) => b.s - a.s);
    this.first = { lanes: this.lanes.map(l => [...l.q]), cars: this.all.map(({ lane, s, v, k, next, rest }) => ({ lane, s, v, k, next, rest })) }; this.models(engine); this.rewind(0);
  }
  // Everything back to where it starts, then a short run-up in which drivers find their gaps. The same moment always gives the same scene.
  rewind(clock) { this.t = Math.max(0, clock - this.lead); for (const n of this.nodes) n.held.clear(); this.lanes.forEach((l, i) => { l.q = [...this.first.lanes[i]]; }); this.all.forEach((c, i) => { Object.assign(c, this.first.cars[i], { wait: 0, go: false, on: true, run: 0, a: 0, rear: null, now: null, fresh: true }); this.settle(c); c.was = { ...c.now }; }); }
  // Cable cars stop at every cross street: just before it going north, in the level middle of it going uphill to the south.
  stopAfter(c) { const [north] = this.track, up = c.lane !== north; for (const x of c.lane.x) { const s = up ? (x.from + x.to) / 2 + 1.5 : x.line - 5.2; if (s > c.s + 3) return s; } return Infinity; }
  // ---- driving
  tick() {
    const dt = TICK, t = this.t += dt;
    for (const l of this.lanes) for (let i = 0; i < l.q.length; i++) {
      const c = l.q[i]; if (!c.on) { const last = l.q.at(-1) === c ? l.q.at(-2) : l.q.at(-1); if (t > c.back && (!last || last === c || !last.on || last.s - last.L / 2 > c.L + 9)) { c.on = true; c.s = 1 + c.L / 2; c.v = 5; c.k = 0; c.go = false; c.rear = null; if (c.cable) c.next = this.stopAfter(c); this.settle(c); c.was = { ...c.now }; l.q.splice(i, 1); l.q.push(c); } continue; }
      let lead = null; for (let j = i - 1; j >= 0 && !lead; j--) if (l.q[j].on) lead = l.q[j]; const nose = c.s + c.L / 2, v0 = c.cable ? 4.25 : l.at(c.s + 2, A).v * c.pace; let gap = lead ? lead.s - lead.L / 2 - nose : 1e4, closing = lead ? c.v - lead.v : 0, a = 1.5 * (1 - (c.v / v0) ** 4); const hold = (g, dv, s0 = 1.6) => { const want = s0 + Math.max(0, c.v * 1.25 + c.v * dv / (2 * Math.sqrt(1.5 * 2.2))); a = Math.min(a, 1.5 * (1 - (c.v / v0) ** 4 - (want / Math.max(0.12, g)) ** 2)); }; if (lead) hold(gap, closing, l.kind === 'crooked' ? 2.2 + c.seed * 3 : 1.8);
      const x = l.x[c.k]; if (x) {
        const node = this.nodes[x.n], d = x.line - nose; if (c.s - c.L / 2 > x.to) { node.held.delete(c); c.k++; c.go = false; c.wait = 0; }
        else if (!c.go) {
          const free = [...node.held].every(o => o.lane.name === l.name), out = !lead || lead.s - lead.L / 2 > x.to + c.L + 1.5 || lead.v > 2.5; let ok = false;
          if (x.rule === 'light') { const T = (t + x.n * 13) % 62, green = l.ns ? T < 26 : T > 31 && T < 57; ok = green && d < 40 && free; } else if (x.rule === 'stop' && !c.cable) { if (d < 1.4 && c.v < 0.3) c.wait += dt; ok = c.wait > 0.8 + c.seed * 0.9 && free; } else ok = d < 26 && free;
          if (ok && out) { c.go = true; node.held.add(c); } else if (d > -1.5) hold(d, c.v, 0.5);
        }
      }
      if (c.cable) { const d = c.next - c.s; if (d < 30) { if (c.rest > 0) { c.rest -= dt; a = -3; if (c.rest <= 0) c.next = this.stopAfter({ ...c, s: c.next }); } else if (d < 0.35 && c.v < 0.35) { c.rest = 7 + 4 * c.seed; } else hold(d + 0.1, c.v, 0.12); } }
      a = clamp(a, -4.5, 1.6); c.a = a; c.v = Math.max(0, c.v + a * dt); c.s += c.v * dt; c.run += c.v * dt;
      if (c.s > l.len - c.L / 2 - 1 || c.cable && l === this.track[0] && l.at(c.s, A).z < -600) { for (const n of this.nodes) n.held.delete(c); c.on = false; c.back = t + (c.cable ? 25 : 1 + c.seed * 9); if (c.cable) { const to = this.track[l === this.track[0] ? 1 : 0]; l.q.splice(i--, 1); to.q.push(c); c.lane = to; } else { l.q.splice(i--, 1); l.q.push(c); } }
    }
    for (const c of this.all) { c.was = c.now; this.settle(c, dt); }
  }
  // Where the body is: the front axle follows the lane and the rear axle is towed behind it, as on a real car.
  settle(c, dt = 0) {
    const l = c.lane, h = c.wb / 2, f = l.at(c.s + h, A), fx = f.x, fy = f.y, fz = f.z; if (!c.rear) { const r = l.at(c.s - h, B); c.rear = [r.x, r.z]; } let dx = fx - c.rear[0], dz = fz - c.rear[1], L = hyp(dx, dz) || 1; dx /= L; dz /= L; const rx = c.rear[0] = fx - dx * c.wb, rz = c.rear[1] = fz - dz * c.wb, ry = l.at(c.s - h, B).y, g = this.sf.grid, t = c.W * 0.42;
    let yf = fy, yr = ry, roll = 0; if (!c.cable) { const a = g.at(fx - dz * t, fz + dx * t), b = g.at(fx + dz * t, fz - dx * t), p = g.at(rx - dz * t, rz + dx * t), q = g.at(rx + dz * t, rz - dx * t); if (a != null && b != null && p != null && q != null && Math.abs(a - b) < 0.6 && Math.abs(p - q) < 0.6) { yf = (a + b) / 2; yr = (p + q) / 2; roll = Math.atan((a + p - b - q) / (4 * t)); } }
    const k = dt && c.now ? 1 - Math.exp(-dt / 0.09) : 1, o = c.now ?? {}, dive = c.cable ? 0 : clamp((c.a || 0) * 0.004, -0.012, 0.008), y = (yf + yr) / 2, pitch = Math.atan((yf - yr) / c.wb) + dive, yaw = Math.atan2(-dx, -dz), e = l.at(c.s + h + 0.6, B), steer = clamp(turn(Math.atan2(-(e.x - fx), -(e.z - fz)) - yaw), -0.62, 0.62);
    c.now = { x: (fx + rx) / 2, z: (fz + rz) / 2, y: lerp(o.y ?? y, y, k), pitch: lerp(o.pitch ?? pitch, pitch, k), roll: lerp(o.roll ?? roll, roll, k), yaw, steer: lerp(o.steer ?? steer, steer, dt ? 1 - Math.exp(-dt / 0.12) : 1), run: c.run, on: c.on };
  }
  // ---- drawing
  models(engine) {
    this.sets = []; const mat = assetMaterial({ instanced: true, moving: true }), by = new Map(); for (const c of this.all) if (!c.cable) { if (!by.has(c.name)) by.set(c.name, []); by.get(c.name).push(c); } const zero = new THREE.Matrix4().makeScale(0, 0, 0);
    for (const [name, cars] of by) { const L = [0, 1, 2].map(lod => carParts(name, { lod })), W = L[0].wheels, tint = [1, 1, 1]; this.sets.push({ cars, W, R: L[0].radius, body: new LodSet(engine, [[0, 20], [1, 70], [2, 1000]].map(([i, far]) => ({ geo: L[i].body, glass: i ? undefined : L[i].glass, mat, far })), cars.map(c => ({ m: zero, tint: c.paint.tint })), { moving: true, shadowBias: 2.5, radius: 2.9, center: [0, 0.7, 0] }), wheel: new LodSet(engine, [[0, 20], [1, 70], [2, 260]].map(([i, far]) => ({ geo: L[i].wheel, mat, far })), cars.flatMap(() => W.map(() => ({ m: zero, tint }))), { moving: true, shadowBias: 2.5, radius: 0.4 }) }); }
  }
  view(c, a, out = {}) { const p = c.was, q = c.now; out.x = lerp(p.x, q.x, a); out.y = lerp(p.y, q.y, a); out.z = lerp(p.z, q.z, a); out.yaw = p.yaw + turn(q.yaw - p.yaw) * a; out.pitch = lerp(p.pitch, q.pitch, a); out.roll = lerp(p.roll, q.roll, a); out.steer = lerp(p.steer, q.steer, a); out.run = lerp(p.run, q.run, a); return out; }
  update(dt, clock) {
    if (clock < this.t - TICK * 2 || clock > this.t + 3) this.rewind(clock); while (this.t < clock) this.tick(); const a = clamp(1 - (this.t - clock) / TICK, 0, 1), V = {}, zero = this.zero ??= new THREE.Matrix4().makeScale(0, 0, 0), w = new THREE.Matrix4(); this.a = a;
    for (const s of this.sets) { s.body.P.set(s.body.M); s.wheel.P.set(s.wheel.M); s.cars.forEach((c, i) => { if (!c.on || !c.was.on) { s.body.set(i, zero); s.W.forEach((_, k) => s.wheel.set(i * 4 + k, zero)); c.fresh = true; return; } const v = this.view(c, a, V), M = pose(v.x, v.y, v.z, v.yaw, v.pitch, v.roll); s.body.set(i, M); s.W.forEach((q, k) => s.wheel.set(i * 4 + k, wheelMatrix(M, q, s.R, v.run, v.steer, w))); if (c.fresh || dt === 0) { c.fresh = false; s.body.P.set(M.elements, i * 16); s.W.forEach((_, k) => s.wheel.P.copyWithin((i * 4 + k) * 16, 0, 0).set(s.wheel.M.subarray((i * 4 + k) * 16, (i * 4 + k) * 16 + 16), (i * 4 + k) * 16)); } }); }
  }
  // ---- picking
  find = p => { let b = null; for (const c of this.all) { if (!c.on) continue; const v = this.view(c, this.a ?? 1), cy = Math.cos(v.yaw), sy = Math.sin(v.yaw), dx = p.x - v.x, dz = p.z - v.z, u = dx * cy - dz * sy, w = dx * sy + dz * cy; if (Math.abs(u) < c.W / 2 + 0.2 && Math.abs(w) < c.L / 2 + 0.2 && p.y > v.y - 0.9 && p.y < v.y + c.H + 0.6) { b = c; break; } } if (!b) return null;
    const it = { near: 0.1, title: b.cable ? `Cable car ${b.cable}` : b.paint.name[0].toUpperCase() + b.paint.name.slice(1) + ' ' + CAR[b.name], text: b.cable ? 'Powell–Hyde line' : b.lane.name }; it.follow = o => { if (!b.on) return false; const v = this.view(b, this.a ?? 1), lift = b.L / 2 * Math.abs(Math.sin(v.pitch)); o.ring = { p: corners(v.x, v.z, v.yaw, b.W, b.L, 0.08), grow: [0, 0, 0, 0] }; o.y0 = v.y + 0.05; o.slope = [...lean(v.yaw, v.pitch, v.roll), v.x, v.z]; o.y1 = v.y + b.H + lift + 0.1; o.top = [v.x, v.y + b.H + lift + 0.4, v.z]; }; it.follow(it); return it; };
}
