// Draws what runs on the streets by the timetable: buses, streetcars and light rail with everything they have inside, doors that open, wheels that turn, the sign with line and direction, lamps. One small group of draw calls for each model.
// The helper (lines.js in near.worker.js) says where the axles are and how far the doors stand open, like for the cars (rolling.js). A jointed bus is towed: its second body hangs on the joint and ends at the third axle; the bellows between them are pleats set one by one along the bend.
//   const B = new Fleet(engine, { ground });              ground(x, z): height of the road
// Trucks with a model of their own come the same way (driving.js, MADE): { model, paint, truck: true, title }; their lamps burn from dusk on.
//   B.take(m, t0), B.away(clock), B.update(dt, clock)      as in rolling.js; m.buses says what each new one is: [{ model, sign, number, paint, part, title }] (lines.js)
//   await B.settle()                                       for stills: every model is built, everybody stands there wholly
//   B.find(point) → card, B.ahead(…) as in rolling.js      B.get(slot) → the bus: M rows of the matrices of its bodies, door 0 to 1      B.card(bus) → the card without a point
// cycles.js draws bicycles with it: levels, mid (height of the middle), poise() before a body is placed and fit() for its pieces are there to be changed.
//   B.place(bus, clock, o)                                 where it is at that clock, for a camera that follows it: o.x, o.y, o.z the road under its middle, o.dx, o.dz where it faces; false when it is not there
import { CopyData, Group, aim, merge, release, sees } from '../../engine/batch.js';
import { BACK, DIPPED, HEAD, ROUND, TAIL } from '../../engine/beams.js';
import { assetMaterial, glassMaterial } from '../assets.js';
import { cableCarModel } from '../assets/cablecar.js';
import { LEVELS, prepareVehicles, vehicleParts } from '../assets/vehicles.js';
import { headsigns } from '../headsigns.js';
import { corners, lean } from '../objects.js';
import { STATE } from './driving.js';
import { FACTS, NUMBERS } from './models.js';
import { besidePlatform } from './rails.js';

const HALF = 2048, RING = 20, W = 16, FADE = 0.12, SOFT = 0.35, SHADE = 260, TURNS = 400, TURN = Math.PI * 2, hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v, smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }; // TURNS: states taken in per frame
const LOW = 19000, LED = [1.07, 0.99, 0.92], WARM = [1.82, 0.83, 0.25], RED = [4.35, 0.10, 0.015], AMBER = [2.35, 0.72, 0.03]; // candelas of a headlamp; colours for a brightness of one
// The cable cars of Powell Street come as two models, one for close by and one for everywhere else.
const POWELL = [60, 61, 62, LEVELS[3]], powell = m => (_, { lod }) => lod ? { sections: [{ body: m.light.solid, glass: m.light.glass }], leaves: [] } : { sections: [{ body: m.solid, glass: m.glass }], wheel: { body: m.wheels.geo }, leaves: [] };

// ---- matrices as three rows of four, the way they lie in the copies
function frame(M, o, ax, ay, az, bx, by, bz, g, tilt) { // z runs from the front guide a to the rear one b, x to the right of the driver, y = 0 on the road; g: where a lies on that axis
  let zx = bx - ax, zy = by - ay, zz = bz - az, l = Math.sqrt(zx * zx + zy * zy + zz * zz) || 1; zx /= l; zy /= l; zz /= l; l = hyp(zz, zx) || 1; let xx = zz / l, xy = 0, xz = -zx / l, yx = zy * xz, yy = zz * xx - zx * xz, yz = -zy * xx; if (tilt) { const c = Math.cos(tilt), s = Math.sin(tilt), ux = xx * c + yx * s, uy = yy * s, uz = xz * c + yz * s; yx = yx * c - xx * s; yy = yy * c; yz = yz * c - xz * s; xx = ux; xy = uy; xz = uz; }
  M[o] = xx; M[o + 1] = yx; M[o + 2] = zx; M[o + 3] = ax - zx * g; M[o + 4] = xy; M[o + 5] = yy; M[o + 6] = zy; M[o + 7] = ay - zy * g; M[o + 8] = xz; M[o + 9] = yz; M[o + 10] = zz; M[o + 11] = az - zz * g;
}
export function within(M, o, a, L) { for (let i = 0; i < 3; i++) { const p = M[a + i * 4], q = M[a + i * 4 + 1], r = M[a + i * 4 + 2]; for (let j = 0; j < 4; j++) M[o + i * 4 + j] = p * L[j] + q * L[4 + j] + r * L[8 + j]; M[o + i * 4 + 3] += M[a + i * 4 + 3]; } }
const L = new Float64Array(12); export const turned = (yaw, x, y, z, roll = 0) => { const c = Math.cos(yaw), s = Math.sin(yaw), cr = Math.cos(roll), sr = Math.sin(roll); L[0] = c; L[1] = s * sr; L[2] = s * cr; L[3] = x; L[4] = 0; L[5] = cr; L[6] = -sr; L[7] = y; L[8] = -s; L[9] = c * sr; L[10] = c * cr; L[11] = z; return L; };

// The pleats of a jointed bus, on the smooth curve that leaves the wall of the first body and meets that of the second square: the same as pleatAt() in vehicles.js, written straight into the rows.
function pleats(M, p, f) {
  const A = i => M[i * 4 + 3] + M[i * 4 + 2] * f.from, B = i => M[12 + i * 4 + 3] + M[12 + i * 4 + 2] * f.to, a0 = A(0), a1 = A(1), a2 = A(2), b0 = B(0), b1 = B(1), b2 = B(2), l = Math.sqrt((b0 - a0) ** 2 + (b1 - a1) ** 2 + (b2 - a2) ** 2), u0 = M[2] * l, u1 = M[6] * l, u2 = M[10] * l, v0 = M[14] * l, v1 = M[18] * l, v2 = M[22] * l;
  for (let i = 0; i < f.n; i++, p += 12) { const t = (i + 0.5) / f.n, s = t * t, c = s * t, h0 = 2 * c - 3 * s + 1, h1 = c - 2 * s + t, h2 = 3 * s - 2 * c, h3 = c - s, d0 = 6 * (s - t), d1 = 3 * s - 4 * t + 1, d3 = 3 * s - 2 * t, x = h0 * a0 + h1 * u0 + h2 * b0 + h3 * v0, y = h0 * a1 + h1 * u1 + h2 * b1 + h3 * v1, z = h0 * a2 + h1 * u2 + h2 * b2 + h3 * v2; frame(M, p, x, y, z, x + d0 * (a0 - b0) + d1 * u0 + d3 * v0, y + d0 * (a1 - b1) + d1 * u1 + d3 * v1, z + d0 * (a2 - b2) + d1 * u2 + d3 * v2, 0, 0); }
}

export class Fleet {
  constructor(engine, { ground }) {
    Object.assign(this, { engine, ground, clock: 0, dt: 0, half: 0, kinds: new Map(), by: new Map(), shown: [], queue: [], at: 0, frame: 1, moves: true, ask: null, lit: false, signs: null, levels: LEVELS, mid: 1.6 }); this.data = new CopyData(512, true); this.own = { tCopy: this.data.uniform }; headsigns().then(s => { this.signs = s; }).catch(() => {}); (engine.sets ??= []).push(this);
  }

  // ---- models: built by the helpers of the page when the first bus of that kind comes; until then it is not drawn, then it blends in
  kind(name) { let k = this.kinds.get(name); if (!k) { const no = NUMBERS[name]; this.kinds.set(name, k = { name, F: FACTS[name], at: no ? POWELL : this.levels, since: Infinity, ready: false, asked: null }); k.asked = (no ? cableCarModel(no).then(m => this.build(k, powell(m))) : prepareVehicles([name]).then(() => this.build(k))).catch(e => console.error('[sf] vehicle', name, e)); } return k; }
  build(k, parts = vehicleParts) {
    const { engine } = this, { F } = k, solid = [], glass = [], add = (l, g) => g ? (l.indexOf(g) + 1 || l.push(g)) - 1 : -1, P = LEVELS.map((_, lod) => parts(k.name, { lod })); k.levels = P.map(p => ({ body: p.sections.map(s => add(solid, s.body)), pane: p.sections.map(s => add(glass, s.glass)), wheel: add(solid, p.wheel?.body), leaf: p.leaves.map(l => add(solid, l?.body)), leafPane: p.leaves.map(l => add(glass, l?.glass)), pole: add(solid, p.pole?.body), fold: F.fold ? add(solid, p.fold?.body) : -1, foldPane: F.fold ? add(glass, p.fold?.glass) : -1 }));
    // Bodies first, then wheels, door leaves, poles and pleats: each is a copy of its own.
    k.sections = F.sections; k.wheels = F.sections.flatMap((s, i) => (s.wheels ?? []).map(w => ({ ...w, section: i }))); k.leaves = (F.doors ?? []).flatMap(d => (d.leaves ?? []).map(l => ({ ...l, section: d.section, side: d.side }))); k.both = k.leaves.some(l => l.side < 0); k.poles = F.poles ?? []; k.pleats = k.levels.some(l => l.fold >= 0) ? F.fold.n : 0; k.parts = k.sections.length + k.wheels.length + k.leaves.length + k.poles.length + k.pleats; k.fine = Math.max(-1, ...k.levels.map((l, i) => l.wheel >= 0 || l.pole >= 0 || l.fold >= 0 || l.leaf.some(q => q >= 0) ? i : -1)); k.length = F.length; k.radius = hyp(F.length / 2, F.height / 2) + (k.poles.length ? 1.6 : 0.3);
    const mat = assetMaterial({ instanced: true, moving: true }), S = merge(solid), G = glass.length ? merge(glass) : null, group = (scene, g, m, name) => new Group(engine, scene, g.geo, m, g, { uniforms: this.own, name }); k.bodies = group(engine.opaque, S, mat.main, 'fleet'); k.casts = engine.shadows.cams.map((_, i) => group(engine.casters, S, mat.shadow, 'fleet-shadow' + i)); for (const g of k.casts) g.moves = true; k.panes = G ? group(engine.forward, G, glassMaterial(engine, { instanced: true, moving: true }), 'glass') : null;
    k.bytes = [S, G].reduce((n, g) => n + (g ? Object.values(g.geo.attributes).reduce((m, a) => m + a.array.byteLength, g.geo.index.array.byteLength) : 0), 0); release(S.geo); if (G) release(G.geo); k.since = this.clock; k.ready = true;
  }

  // ---- what the helper says
  get(slot) { return this.by.get(slot + this.half * HALF); }
  away(clock) { for (const b of this.by.values()) if (b.a1 === Infinity) b.a1 = clock; this.queue.length = 0; this.at = 0; }
  begin(clock) { this.away(clock); this.half ^= 1; const lo = this.half * HALF; for (const s of [...this.by.keys()]) if (s >= lo && s < lo + HALF) this.by.delete(s); }
  take(m, t0) { if (m.fresh) this.begin(this.clock); this.queue.push([m, t0]); }
  digest(most) {
    while (this.queue.length && most > 0) {
      const [m, t0] = this.queue[0], base = this.half * HALF; if (!this.at) { let i = 0; for (let j = 0; j < m.come.length; j += 5) if (m.come[j + 1] < 0) this.come(base + m.come[j], m.buses[i++], m.come[j + 3], m.come[j + 4] - m.zero + t0); }
      if (!this.at) for (const [slot, key, q, t] of m.signs ?? []) { const b = this.by.get(base + slot); if (b) { if (t) { b.old = b.q.part; b.from = t - m.zero + t0; } b.q = q; b.key = key; b.sign = undefined; } }
      const end = Math.min(m.n, this.at + most); for (let i = this.at; i < end; i++) { const b = this.by.get(base + m.states[i * STATE]); if (b) this.state(b, m.states, i * STATE, t0); } most -= end - this.at; this.at = end; if (end < m.n) return; for (let i = 0; i < m.go.length; i += 2) { const b = this.by.get(base + m.go[i]); if (b) b.a1 = Math.max(b.a0, m.go[i + 1] - m.zero + t0); } this.queue.shift(); this.at = 0;
    }
  }
  come(s, q, key, t) { this.by.set(s, { s, slot: s - this.half * HALF, key, q, k: this.kind(q.model), a0: t, a1: Infinity, h: 0, n: 0, t: new Float64Array(RING), Q: new Float32Array(RING * W), last: 0, M: null, was: null, V: new Float32Array(6), v: 0, x: 0, y: 0, z: 0, door: 0, flags: 0, alpha: 0, far: 0, dist: 0, copy: 0, see: false, near: false }); }
  // Fifteen numbers a state: front axle x z, rear axle x z, third axle x z, heights of the three, tilt of the first and of the second body, metres driven, steering, flags, doors.
  state(b, A, o, t0) {
    const T = A[o + 1] + t0, fx = A[o + 2], fz = A[o + 3], rx = A[o + 4], rz = A[o + 5], tx = A[o + 11], tz = A[o + 12], { F } = b.k, two = tx === tx; b.deck = A[o + 6] === A[o + 6]; let yf = A[o + 6], yr = A[o + 7], y3 = A[o + 14], tilt = 0, lean2 = 0;
    if (yf !== yf || yr !== yr || two && y3 !== y3) { // on the ground: the height under each wheel close by, one for each axle farther away. An axle that is on a deck already knows its own
      const c = this.engine.camera.position, G = this.ground, close = hyp(fx - c.x, fz - c.z) < 300, w = F.width * 0.42, axle = (x, z, dx, dz, y) => { if (y === y) return [y, 0]; if (close) { const l = hyp(dx, dz) || 1, nx = -dz / l * w, nz = dx / l * w, p = G(x + nx, z + nz), q = G(x - nx, z - nz); if (Math.abs(p - q) < 0.7) return [(p + q) / 2, q - p]; } return [G(x, z), 0]; }, [a, u] = axle(fx, fz, rx - fx, rz - fz, yf), [p, v] = axle(rx, rz, rx - fx, rz - fz, yr); yf = a; yr = p; if (Math.abs(yf - yr) > 0.45 * F.length) yr = yf; tilt = Math.atan((u + v) / (4 * w)); if (two) { const [q, r] = axle(tx, tz, tx - rx, tz - rz, y3); y3 = q; lean2 = Math.atan(r / (2 * w)); } }
    if (b.n === RING) { b.h = (b.h + 1) % RING; b.n--; } const i = (b.h + b.n) % RING, j = i * W, Q = b.Q; b.t[i] = T; Q[j] = fx; Q[j + 1] = fz; Q[j + 2] = rx; Q[j + 3] = rz; Q[j + 4] = two ? tx : 0; Q[j + 5] = two ? tz : 0; Q[j + 6] = yf; Q[j + 7] = yr; Q[j + 8] = y3; Q[j + 9] = tilt; Q[j + 10] = lean2; Q[j + 11] = A[o + 8]; Q[j + 12] = -A[o + 9]; Q[j + 13] = A[o + 13]; Q[j + 14] = A[o + 10];
    if (b.n) { const p = (b.h + b.n - 1) % RING, dt = T - b.t[p]; if (dt > 0.01) for (let k = 0; k < 6; k++) b.V[k] = (Q[j + k] - Q[p * W + k]) / dt; } b.n++;
  }

  // ---- once a frame
  update(dt, clock) { this.dt = dt; this.clock = clock; this.digest(TURNS); const B = this.engine.beams; if (B && !this.lit) { this.lit = true; B.sources.push(this.lamps); } }
  async settle() { this.digest(Infinity); await Promise.all([...this.kinds.values()].map(k => k.asked)); for (const [s, b] of [...this.by]) if (b.a1 < Infinity) this.by.delete(s); else b.a0 = -9; for (const k of this.kinds.values()) if (k.ready) k.since = -9; }
  // Where every part of every bus is now. Called by the engine once the camera is set.
  flush() {
    const cam = this.engine.camera, e = cam.position, zoom = 2.1445 / cam.projectionMatrix.elements[5], C = this.clock, frameNo = ++this.frame, shown = this.shown; let need = 0; for (const b of this.by.values()) if (b.k.ready) need += b.k.parts; if (need * 32 > this.data.a.length) { this.data.uniform.value.dispose(); this.data = new CopyData(Math.ceil(need * 1.5), true); this.own.tCopy.value = this.data.uniform.value; } aim(cam); shown.length = 0; const D = this.data.a, I = this.I ??= new Float64Array(W); let copy = 0;
    for (const [s, b] of this.by) {
      if (C > b.a1 + SOFT) { this.by.delete(s); continue; } while (b.n > 1 && b.t[(b.h + 1) % RING] <= C) { b.h = (b.h + 1) % RING; b.n--; } const { k } = b; if (!b.n || !k.ready) continue; const i = b.h, o = i * W, Q = b.Q; for (let j = 0; j < 15; j++) I[j] = Q[o + j];
      if (b.n > 1) { const j = (i + 1) % RING, p = j * W, dt = b.t[j] - b.t[i] || 1, u = clamp((C - b.t[i]) / dt, 0, 1); b.v = (Q[p + 11] - Q[o + 11]) / dt; for (let m = 0; m < 14; m++) I[m] += (Q[p + m] - I[m]) * u; } else if (C > b.t[i]) { const g = Math.min(0.4, C - b.t[i]); for (let m = 0; m < 6; m++) I[m] += b.V[m] * g; I[11] += b.v * g; } // the helper is late: straight on for a moment
      b.flags = I[14]; b.door = I[13]; this.poise(b, I); const M0 = b.M ??= new Float32Array(k.parts * 12), M = b.was ??= new Float32Array(k.parts * 12); b.M = M; b.was = M0; // the matrices of the last frame become those of the one before
      const S = k.sections, a = S[0], n = S.length; frame(M, 0, I[0], I[6], I[1], I[2], I[7], I[3], a.guides[0], I[9]); if (n > 1) { const q = (a.behind ?? 0) + (S[1].gap ?? 0), l = hyp(I[2] - I[0], I[3] - I[1]) || 1, jx = I[2] + (I[2] - I[0]) / l * q, jz = I[3] + (I[3] - I[1]) / l * q, jy = I[7] + (I[7] - I[6]) / l * q; frame(M, 12, jx, jy, jz, I[4], I[8], I[5], S[1].guides[0], I[10]); }
      const last = (n - 1) * 12, z0 = a.ends[0], z1 = S[n - 1].ends[1], nx = M[3] + M[2] * z0, ny = M[7] + M[6] * z0 + this.mid, nz = M[11] + M[10] * z0, ex = M[last + 3] + M[last + 2] * z1 - nx, ey = M[last + 7] + M[last + 6] * z1 + this.mid - ny, ez = M[last + 11] + M[last + 10] * z1 - nz, u = clamp(((e.x - nx) * ex + (e.y - ny) * ey + (e.z - nz) * ez) / (ex * ex + ey * ey + ez * ez || 1), 0, 1); b.x = nx + ex / 2; b.y = ny + ey / 2 - this.mid; b.z = nz + ez / 2;
      b.dist = hyp(nx + ex * u - e.x, ny + ey * u - e.y, nz + ez * u - e.z); b.far = b.dist * zoom; b.see = sees(b.x, b.y + this.mid, b.z, k.radius) >= 0; const fresh = b.last !== frameNo - 1 || this.dt === 0 || M0[2] * M[2] + M0[10] * M[10] < 0; /* the last: what was behind is in front now, nothing has moved */ b.last = frameNo; if (b.far > k.at[3] || !b.see && b.dist > SHADE) { b.last = 0; continue; }
      b.alpha = Math.min(clamp((C - Math.max(b.a0, k.since)) / SOFT, 0, 1), b.a1 < 1e300 ? clamp(1 - (C - b.a1) / SOFT, 0, 1) : 1); if (b.deck) b.alpha *= this.engine.decks ?? 1; /* the freeways may arrive after the first picture, and nobody drives on air */ b.near = k.fine >= 0 && b.far < k.at[k.fine]; b.copy = copy; let parts = n;
      if (b.near) { this.fit(b, M, I); parts = k.parts; }
      const before = fresh || b.near && !b.wasNear ? M : M0; b.before = fresh ? M : M0; const tint = k.F.sign ? null : k.F.paint?.[(b.q.paint ?? b.q.number) % k.F.paint.length] ?? null; b.wasNear = b.near; for (let p = 0; p < parts; p++) { const d = (copy + p) * 32, f = p * 12; for (let j = 0; j < 12; j++) { D[d + j] = M[f + j]; D[d + 16 + j] = before[f + j]; } const body = p < n, leaf = p >= n + k.wheels.length && p < n + k.wheels.length + k.leaves.length; if (body && k.F.sign) { D[d + 12] = b.sign ??= this.signs?.of(b.q.sign) ?? 0; D[d + 13] = b.q.number; D[d + 14] = 0; } else if (tint && (body || leaf)) { D[d + 12] = tint[0]; D[d + 13] = tint[1]; D[d + 14] = tint[2]; } else D[d + 12] = D[d + 13] = D[d + 14] = 1; D[d + 15] = 1; } copy += parts; shown.push(b);
    }
    if (copy) { const tex = this.data.uniform.value, row = 4096 * 4; tex.clearUpdateRanges(); for (let a = 0; a < copy * 32; a += row) tex.addUpdateRange(a, Math.min(row, copy * 32 - a)); tex.needsUpdate = true; }
  }
  // Tilt and steering of a vehicle, before its bodies are placed: here they stay as the ground and the driver make them.
  poise() {}
  // Wheels, door leaves, poles and pleats, behind the bodies in M.
  fit(b, M, I) {
    const { k } = b; let p = k.sections.length * 12; for (const w of k.wheels) { within(M, p, w.section * 12, turned((w.side < 0 ? Math.PI : 0) + (w.front ? I[12] : 0), w.x, w.y, w.z, -I[11] / k.F.radius * w.side % TURN)); p += 12; }
    const wide = smooth(0, 1, b.door), left = b.flags & 8 ? -1 : 1, high = b.flags & 16; for (const { shut: q, open: r, section, side, step } of k.leaves) { const v = k.both && side !== left || step && high || !besidePlatform(b.flags, section) ? 0 : wide; within(M, p, section * 12, turned(q[3] + (r[3] - q[3]) * v, q[0] + (r[0] - q[0]) * v, q[1] + (r[1] - q[1]) * v, q[2] + (r[2] - q[2]) * v)); p += 12; }
    for (const q of k.poles) { within(M, p, q.section * 12, turned(q.yaw ?? 0, ...q.at, q.pitch)); p += 12; } if (k.pleats) pleats(M, p, k.F.fold);
  }
  put(b, l, fade, G, P) {
    const { k, copy } = b, q = k.levels[l], n = k.sections.length, g = fade < 0 ? 1 + fade : fade; for (let i = 0; i < n; i++) { G.put(q.body[i], copy + i, fade); if (P && q.pane[i] >= 0) P.put(q.pane[i], copy + i, g); } if (!b.near) return; let c = copy + n; if (q.wheel >= 0) for (let i = 0; i < k.wheels.length; i++) G.put(q.wheel, c + i, fade); c += k.wheels.length;
    for (let i = 0; i < k.leaves.length; i++) { const m = k.leaves[i].leaf; if (q.leaf[m] >= 0) G.put(q.leaf[m], c + i, fade); if (P && q.leafPane[m] >= 0) P.put(q.leafPane[m], c + i, g); } c += k.leaves.length; if (q.pole >= 0) for (let i = 0; i < k.poles.length; i++) G.put(q.pole, c + i, fade); c += k.poles.length; if (q.fold >= 0) for (let i = 0; i < k.pleats; i++) G.put(q.fold, c + i, fade); if (P && q.foldPane >= 0) for (let i = 0; i < k.pleats; i++) P.put(q.foldPane, c + i, g);
  }
  main() {
    for (const k of this.kinds.values()) if (k.ready) { k.bodies.begin(); k.panes?.begin(); } for (const b of this.shown) { if (!b.see || b.alpha <= 0.001) continue; const { bodies: G, panes: P, at } = b.k, f = b.far; let l = 0; while (l < 3 && f > at[l]) l++; if (b.alpha < 1) { this.put(b, l, b.alpha, G, P); continue; } const t = (at[l] - f) / (at[l] * FADE); if (t < 1) { const q = Math.max(0.001, t); this.put(b, l, q, G, P); if (l < 3) this.put(b, l + 1, -q, G, P); } else this.put(b, l, 1, G, P); } for (const k of this.kinds.values()) if (k.ready) { k.bodies.end(); k.panes?.end(); }
  }
  shadow(cam, eye, what) {
    const { cams, size } = this.engine.shadows, c = cams.indexOf(cam); for (const k of this.kinds.values()) if (k.ready) for (const g of k.casts) g.visible = false; if (c < 0 || what === 'still') return; const wide = cam.right - cam.left; aim(cam); for (const k of this.kinds.values()) if (k.ready) k.casts[c].begin();
    for (const b of this.shown) { if (b.alpha < 0.5 || b.k.radius < wide / size * 1.2 || sees(b.x, b.y + this.mid, b.z, b.k.radius) < 0) continue; const far = hyp(b.x - eye.x, b.y - eye.y, b.z - eye.z) * 2, { at } = b.k, l = far < at[0] ? 0 : far < at[1] ? 1 : far < at[2] ? 2 : 3; this.put(b, l, 1, b.k.casts[c], null); } for (const k of this.kinds.values()) if (k.ready) k.casts[c].end();
  }
  movers(f) { for (const b of this.shown) if (b.dist < SHADE) f(b.x, b.y + this.mid, b.z, b.k.radius); }

  // ---- lamps after dark: a bus drives with its headlamps on all day, a cable car lights its one and those of the cabin at dusk
  lamps = (B, dusk) => {
    const evening = smooth(0, 0.4, 2.5 - dusk);
    for (const b of this.shown) {
      const F = b.k.F, l = F.lamps, cabin = F.inside, on = b.alpha * (cabin || b.q.truck ? evening : 1), warns = b.q.truck && (b.flags >> 1 & 3) === 3 ? b.alpha * (1 - smooth(300, 420, b.far)) : 0; if (!l || on + warns <= 0) continue; const seen = on * (1 - smooth(820, 990, b.far)), near = on * (1 - smooth(105, 140, b.far)); if (seen + warns <= 0) continue; const { M } = b, o = (b.k.sections.length - 1) * 12, at = (o, x, y, z) => [M[o] * x + M[o + 1] * y + M[o + 2] * z + M[o + 3], M[o + 4] * x + M[o + 5] * y + M[o + 6] * z + M[o + 7], M[o + 8] * x + M[o + 9] * y + M[o + 10] * z + M[o + 11]], f = [-M[2], -M[6], -M[10]], r = [M[o + 2], M[o + 6], M[o + 10]], two = 1 - smooth(38, 52, b.far), brake = !cabin && b.flags & 1, blink = b.flags >> 1 & 3, tick = (this.clock * 1.4 + b.slot * 0.37) % 1 < 0.5;
      const part = b.from > this.clock ? b.old : b.q.part, lead = part !== 2, tail = part !== 1, low = cabin ? 9000 : LOW, tone = cabin ? WARM : LED, reach = cabin ? 48 : 62; // where two cars are coupled no lamps burn
      if (warns > 0) { if (tick) for (const s of [1, -1]) { const [x, y, z] = l.front[0], [u, v, w] = l.rear[1] ?? l.rear[0], q = warns * (90 + 500 * (1 - evening)); B.disc(...at(0, x * s, y - 0.13, z), ...f, TAIL, 0.045, q, AMBER); B.disc(...at(o, u * s, v, w), ...r, TAIL, 0.05, q, AMBER); } if (on <= 0) continue; } // both blinkers, by day too
      for (const s of [1, -1]) { if (lead) for (const [x, y, z, q] of l.front) { if (!x && s < 0) continue; const p = at(0, x * s, y, z); B.disc(...p, ...f, HEAD, q, low * seen, tone); if (near * two > 0) B.beam(...p, ...f, DIPPED, reach, low * near * two, tone); } if (tail) l.rear.forEach(([x, y, z, q], i) => { const p = at(o, x * s, y, z), turn = tick && i === 1 && blink === (s > 0 ? 2 : 1); B.disc(...p, ...r, TAIL, q * 0.8, seen * (turn ? 90 : 5 + (brake ? 60 : 0)), turn ? AMBER : RED); }); }
      if (lead && near * (1 - two) > 0) { const [, y, z] = l.front[0]; B.beam(...at(0, 0, y, z), ...f, DIPPED, reach, low * (l.front[0][0] ? 2 : 1) * near * (1 - two), tone); } if (cabin && near > 0) for (const [x, y, z, cd] of cabin) B.beam(...at(0, x, y, z), 0, -1, 0, ROUND, 5.2, cd * near, WARM); const glow = near * (1 - smooth(40, 70, b.far)); if (tail && glow > 0) { const [, y, z] = l.rear[0]; B.beam(...at(o, 0, y, z + 0.25), ...r, BACK, 5.5, glow * (6 + (brake ? 55 : 0)), RED); }
    }
  };

  // ---- for others
  ahead(x, z, dx, dz, reach, wide) { let best = null, low = reach; for (const b of this.by.values()) { if (!b.M || !b.k.ready) continue; b.k.sections.forEach((s, i) => { const o = i * 12, M = b.M, zx = M[o + 2], zz = M[o + 10], c = (s.ends[0] + s.ends[1]) / 2, half0 = (s.ends[1] - s.ends[0]) / 2, u = M[o + 3] + zx * c - x, w = M[o + 11] + zz * c - z, along = u * dx + w * dz; if (along < 0 || along > reach + 12) return; const turn = Math.abs(zx * dx + zz * dz), k = Math.sqrt(Math.max(0, 1 - turn * turn)), half = half0 * turn + b.k.F.width / 2 * k, side = b.k.F.width / 2 * turn + half0 * k; if (Math.abs(-u * dz + w * dx) > wide + side || along - half >= low) return; low = along - half; best = { gap: low, v: Math.max(0, b.v * -(zx * dx + zz * dz)) }; }); } return best; }
  find = p => {
    for (const b of this.shown) {
      const { F, sections } = b.k, i = sections.findIndex((s, i) => { const M = b.M, o = i * 12, u = p.x - M[o + 3], v = p.y - M[o + 7], w = p.z - M[o + 11], x = u * M[o] + v * M[o + 4] + w * M[o + 8], y = u * M[o + 1] + v * M[o + 5] + w * M[o + 9], z = u * M[o + 2] + v * M[o + 6] + w * M[o + 10]; return Math.abs(x) < F.width / 2 + 0.3 && z > s.ends[0] - 0.3 && z < s.ends[1] + 0.3 && y > -0.4 && y < F.height + 0.3; }); if (i >= 0) return this.card(b, i);
    } return null;
  };
  card(b, i = 0) {
      const { F, sections } = b.k; if (!b.M) return null; const s = sections[i], o = i * 12, m = (s.ends[0] + s.ends[1]) / 2, l = s.ends[1] - s.ends[0], it = { near: 0.1, title: b.q.title, text: '…', bus: b, asked: 0, follow: q => { if (this.by.get(b.s) !== b || b.a1 < this.clock) return false; if (this.ask && performance.now() - q.asked > 1000) { q.asked = performance.now(); this.ask(q); } const M = b.M, x = M[o + 3] + M[o + 2] * m, y = M[o + 7] + M[o + 6] * m, z = M[o + 11] + M[o + 10] * m, yaw = Math.atan2(M[o + 2], M[o + 10]), pitch = Math.asin(clamp(-M[o + 6], -1, 1)), roll = Math.atan2(M[o + 4], M[o + 5]), lift = l / 2 * Math.abs(Math.sin(pitch)); q.ring = { p: corners(x, z, yaw, F.width, l, 0.1), grow: [0, 0, 0, 0] }; q.y0 = y + 0.05; q.slope = [...lean(yaw, pitch, roll), x, z]; q.y1 = y + F.height + lift + 0.1; q.top = [x, y + F.height + lift + 0.4, z]; } }; it.follow(it); return it;
  }
  // The buses themselves are only moved when the picture is drawn, after the camera has been set: a camera that took their last place would tremble behind them.
  place(b, clock, o) {
    if (this.by.get(b.s) !== b || !b.n || clock > b.a1 || !b.k.F) return false; const { Q, t, k: { F } } = b; let h = b.h, n = b.n; while (n > 1 && t[(h + 1) % RING] <= clock) { h = (h + 1) % RING; n--; } const i = h * W, j = (h + 1) % RING * W, two = n > 1, u = two ? clamp((clock - t[h]) / (t[(h + 1) % RING] - t[h] || 1), 0, 1) : 0, g = two ? 0 : clamp(clock - t[h], 0, 0.4), at = m => Q[i + m] + (two ? (Q[j + m] - Q[i + m]) * u : m < 4 ? b.V[m] * g : 0);
    const fx = at(0), fz = at(1), rx = at(2), rz = at(3), a = at(6), c = at(7), s = F.sections[0], v = (s.ends[0] + F.length / 2 - s.guides[0]) / (s.guides[1] - s.guides[0]), l = hyp(rx - fx, rz - fz) || 1; o.x = fx + (rx - fx) * v; o.z = fz + (rz - fz) * v; o.y = a + (c - a) * v; o.dx = (fx - rx) / l; o.dz = (fz - rz) / l; return true;
  }
}
