// The dogs of the residents: beside their people on a leash, or running about where dogs may be let off it. What they look like and how they move their legs is in ../assets/dogs.js; here is what they do.
//   const P = new Pack(engine, folk, foot);      folk: whoever draws the people (../life/distant.js), foot(x, z): the height of the ground
//   P.take(list, spots)                          who has a dog along just now, from the helper (walkies.js): [slot, whose, how] …; how: 0 on the leash, 1 let off it; spots: slot → [x, z] …, where a free dog can run without anything in its way
//   P.at(x, z, r)                                the nearest dog: { slot, name, kind } for a click
// A dog is not planned ahead like its owner. It wants to be somewhere, and gets there with the legs, the weight and the leash it has.
import * as THREE from 'three';
import { gMaterial } from '../../engine/materials.js'; import { DRAW_ID, EXT, Group, dataTexture, sees, aim } from '../../engine/batch.js'; import { roll } from '../../life/rand.js'; import { Dogs, DOGS, collarAt, stride } from '../assets/dogs.js';

const { sin, cos, atan2, hypot, min, max, abs, sqrt, PI, exp, floor } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v, wrap = a => { a %= 2 * PI; return a > PI ? a - 2 * PI : a < -PI ? a + 2 * PI : a; }, lerp = (a, b, t) => a + (b - a) * t;
const LEASH = 1.7, SEEN = 330 /* metres at which a dog is too small to see */, FADE = 0.12, NEAR = 90, SOFT = 0.6, WIDE = 512, STEP = 4;
// How often one meets which: small and mixed dogs in flats, labradors and doodles everywhere.
const OFTEN = { labrador: 13, golden: 7, doodle: 12, shepherd: 6, husky: 5, pit: 11, collie: 8, corgi: 6, frenchie: 10, dachshund: 6, chihuahua: 13, terrier: 9 }, GAIT = { walk: 0.42, trot: 2.4 }; // v² / (g · height) up to which a dog walks, and trots
const wave = (seed, t, p) => 0.6 * sin(t / p * 2 * PI + seed * 17) + 0.4 * sin(t / p * 3.3 + seed * 41); // slow, never quite the same

// ---- the leash: a thin line from the hand to the collar that hangs a little
const VERT = /* glsl */`precision highp int; in vec3 position; uniform highp sampler2D tAt; uniform float uPixel; uniform vec3 cameraPosition;${DRAW_ID}
flat out float vFade; flat out vec3 vC;
vec3 hang(vec3 a, vec3 b, float s, float t) { vec3 p = mix(a, b, t); p.y -= s * 4.0 * t * (1.0 - t); return p; }
void main() {
  uint e = listed(); int k = int(e & 0xFFFFFu); ivec2 q = ivec2((k & ${WIDE / STEP - 1}) * ${STEP}, k / ${WIDE / STEP}); vec4 a = texelFetch(tAt, q, 0), b = texelFetch(tAt, q + ivec2(1, 0), 0), c = texelFetch(tAt, q + ivec2(2, 0), 0), d = texelFetch(tAt, q + ivec2(3, 0), 0);
  float t = position.x, h = 0.02; vec3 p = hang(a.xyz, b.xyz, a.w, t), o = hang(c.xyz, d.xyz, a.w, t), T = normalize(hang(a.xyz, b.xyz, a.w, t + h) - hang(a.xyz, b.xyz, a.w, t - h)), U = normalize(cross(T, abs(T.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0))), V = cross(T, U);
  float dist = length(p - cameraPosition), thin = max(0.005, dist * uPixel * 0.7); vec3 n = U * cos(position.y) + V * sin(position.y); vFade = fadeOf(e) * min(1.0, 0.005 / thin * 1.6); uint w = floatBitsToUint(b.w); vC = vec3(float(w & 255u), float((w >> 8) & 255u), float((w >> 16) & 255u)) / 255.0; vC *= vC;
  emit(p + n * thin, o + n * thin, n);
}`;
const FRAG = /* glsl */`flat in float vFade; flat in vec3 vC;
void main() { float n = ign(gl_FragCoord.xy, uFrameNo); if (n > abs(vFade)) discard; writeG(vC, normalize(vN), 0.6, 0.0, 0.0, 0.0, 1.0); }`;
const DYE = [0x8c1f1f, 0x1d2f66, 0x161616, 0x2f6b3c, 0xa85a1a, 0x5a2a6e, 0x3a3a3e, 0x0f6f78];

export class Pack {
  constructor(engine, folk, foot) {
    Object.assign(this, { engine, folk, foot, dogs: new Map(), spots: new Map(), moves: true, clock: 0, dt: 0, n: 0, frame: 0 }); this.D = new Dogs(engine, engine.opaque, 256); this.kinds = DOGS.map((d, i) => [OFTEN[d.id] ?? 5, i]); this.all = this.kinds.reduce((a, k) => a + k[0], 0);
    const P = [], I = [], S = 14, R = 5; for (let i = 0; i <= S; i++) for (let k = 0; k < R; k++) P.push(i / S, k / R * 2 * PI, 0); for (let i = 0; i < S; i++) for (let k = 0; k < R; k++) { const a = i * R + k, b = i * R + (k + 1) % R; I.push(a, a + R, b, b, a + R, b + R); } const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setIndex(I);
    this.data = new Float32Array(WIDE * 4 * 2); this.bits = new Uint32Array(this.data.buffer); const mat = gMaterial({ name: 'leash', vert: VERT, frag: FRAG, uniforms: { tList: { value: null }, tAt: { value: dataTexture(this.data, WIDE, 2, THREE.RGBAFormat, THREE.FloatType) }, uPixel: { value: 0.001 } } }); this.mat = mat; mat.main.vertexShader = EXT + mat.main.vertexShader; this.lines = new Group(engine, engine.opaque, geo, mat.main, { start: [0], count: [I.length] }, { name: 'leashes' }); this.lines.moves = true; (engine.sets ??= []).push(this);
  }
  get max() { return WIDE / STEP * 2; }

  // ---- whose dog is which: the same for a household for ever
  make(slot, whose, how) {
    const u = n => roll(23, n, whose), F = this.folk; let v = u('kind') * this.all, kind = 0; for (const [w, i] of this.kinds) { if ((v -= w) < 0) { kind = i; break; } } const K = DOGS[kind], size = 0.93 + 0.14 * u('size'), h = K.height * size;
    return { slot, whose, how, id: whose & 0xffffff, kind, coat: floor(u('coat') * (K.coats?.length ?? K.coats ?? 1)), size, h, K, dye: DYE[floor(u('dye') * DYE.length)], collar: floor(u('dye') * DYE.length), side: u('side') < 0.62 ? 1 : -1, pull: u('pull') ** 1.3, nosy: u('nosy'), calm: u('calm'), t: 0, x: NaN, z: NaN, y: 0, dir: F.yaw[slot], v: 0, pitch: 0, move: 'stand', phase: u('phase'), was: 'stand', from: 0, change: -9, soft: 0.25, until: 0, mind: '', goal: null, ox: NaN, oz: NaN, vx: 0, vz: 0, look: 0, tail: 0.4, pant: 0.2, a0: -9, a1: Infinity, n: 0, last: -9, on: true };
  }
  dice(d, w) { return roll(29, w, d.whose, ++d.n); }
  take(list, spots) {
    const now = new Set(); for (let i = 0; i < list.length; i += 3) { const slot = list[i], whose = list[i + 1], how = list[i + 2]; now.add(slot); let d = this.dogs.get(slot); if (d && d.whose !== whose) d = null; if (!d) this.dogs.set(slot, d = this.make(slot, whose, how)); if (d.how !== how) { d.how = how; d.until = 0; d.mind = ''; d.goal = null; } d.a1 = Infinity; }
    for (const [s, p] of spots ?? []) this.spots.set(s, p); for (const [s, d] of this.dogs) if (!now.has(s) && d.a1 === Infinity) d.a1 = this.clock;
  }
  clear() { this.dogs.clear(); this.spots.clear(); }

  // ---- the legs: a gait for the speed, and as many strides as the way needs
  go(d, move, soft = 0.22) { if (d.move === move) return; d.was = d.move; d.from = d.phase; d.move = move; d.change = this.clock; d.soft = soft; if (move === 'sit' || move === 'lie' || d.was === 'sit' || d.was === 'lie') d.soft = max(soft, 0.55); if (!/walk|trot|run|nose/.test(move)) d.phase = 0; }
  legs(d, dt, nose = false) {
    const f = d.v * d.v / (9.81 * d.h), was = d.move; let m = was; if (d.v < 0.07) { if (/walk|trot|run|nose/.test(was)) this.go(d, 'stand', 0.2); } else { const up = was === 'run' ? 2 : was === 'trot' ? 1 : 0, a = GAIT.walk * (up > 0 ? 0.8 : 1.15), b = GAIT.trot * (up > 1 ? 0.75 : 1.15); m = f < a ? nose ? 'nose' : 'walk' : f < b ? 'trot' : 'run'; this.go(d, m); }
    const k = q => /walk|trot|run|nose/.test(q) ? d.v / stride(d.kind, d.size, q) : 1 / 4.5; d.phase = (d.phase + k(d.move) * dt) % 1; d.from = (d.from + k(d.was) * dt) % 1;
  }
  // The way past whatever stands in it: a tree, a bench, a wall.
  round(d, a, far) { if (!d.how || !d.near || far < 0.9 || !this.folk.free) return a; const r = min(far, 0.7 + 0.28 * d.v), open = b => { const x = d.x + sin(b) * r, z = d.z + cos(b) * r; const y = this.foot(x, z); return abs(y - d.y) < 0.7 && this.folk.free(x, z, y); }; if (open(a)) return a; for (const o of [0.45, -0.45, 0.9, -0.9, 1.5, -1.5]) if (open(a + o * d.side)) return a + o * d.side; return a + PI; }
  // Towards a point, at a speed: a dog turns with its spine and has to slow down for a sharp bend.
  run(d, X, Z, want, dt, { still = 0.1 } = {}) {
    const dx = X - d.x, dz = Z - d.z, far = hypot(dx, dz), a = this.round(d, far > 0.03 ? atan2(dx, dz) : d.dir, far), off = wrap(a - d.dir), v0 = far < still ? 0 : want * clamp(1.15 - abs(off) / 1.9, 0.12, 1), most = d.how ? 6 : 4.5; d.v += clamp(v0 - d.v, -7 * dt, most * dt); if (d.v < 0) d.v = 0;
    const turn = d.v < 0.4 ? 4.2 : min(5, 9 / d.v); if (far >= still) d.dir = wrap(d.dir + clamp(off, -turn * dt, turn * dt)); d.x += sin(d.dir) * d.v * dt; d.z += cos(d.dir) * d.v * dt; return far;
  }

  // ---- on the leash
  // Whether a dog can be there: not in a wall, and no more above or below its owner than stairs can bring it. Without this the dog on the side of the house stood on its roof.
  fits(d, x, z, X, Z) { const F = this.folk, y = this.foot(X, Z); return abs(y - d.oy) < 0.25 + 0.85 * hypot(X - x, Z - z) && (!F.free || F.free(X, Z, y)); }
  // A place beside the owner (left, ahead); if there is a wall, on the other side; if there is one too, behind. Whoever has changed sides stays there for a while.
  beside(d, x, z, yaw, left, ahead) {
    const T = this.clock, c = cos(yaw), s = sin(yaw), at = (l, a) => [x + c * l + s * a, z - s * l + c * a], ok = (l, a) => { const g = at(l, a), o = at(l * 1.45, a); return this.fits(d, x, z, g[0], g[1]) && this.fits(d, x, z, o[0], o[1]); };
    if (T > (d.asked ?? -9)) { d.asked = T + (d.near ? 0.12 : 0.5); if (T > (d.moved ?? -9)) { const way = ok(left, ahead) ? 0 : ok(-left, ahead) ? 1 : 2; if (way !== d.way) { d.way = way; if (way) d.moved = T + 2.5; } } else if (d.way === 1 && !ok(-left, ahead)) d.way = 2; }
    return d.way === 1 ? at(-left, ahead) : d.way === 2 ? at(left * 0.25, -0.85) : at(left, ahead);
  }
  leash(d, dt, x, z, yaw) {
    const u = hypot(d.vx, d.vz), T = this.clock, c = cos(yaw), s = sin(yaw), place = (left, ahead) => [x + c * left + s * ahead, z - s * left + c * ahead];
    if (u > 0.35) { // on the way: at the side, a dog that pulls ahead of it, and now and then something that has to be smelled at
      if (d.mind === 'smell') { this.run(d, d.x, d.z, 0, dt); if (hypot(d.x - x, d.z - z) > LEASH * 0.86 || T > d.until) { d.mind = ''; d.until = T + 9 + 40 * this.dice(d, 'next smell') * (1.3 - d.nosy); } else { this.go(d, 'sniff', 0.3); this.beat(d, dt); return; } }
      else if (T > d.until) { if (d.until > 0 && u < 1.7 && hypot(d.x - x, d.z - z) < 1.15) { d.mind = 'smell'; d.until = T + 1.2 + 2.2 * this.dice(d, 'smells'); return; } d.until = T + 5 + 30 * this.dice(d, 'first smell'); }
      d.mind = d.mind === 'smell' ? 'smell' : 'walk'; const L = d.side * (0.50 + 0.12 * wave(d.pull, T, 11)), A = lerp(-0.1, 0.95, d.pull) + 0.22 * wave(d.nosy, T, 17); const g = this.beside(d, x, z, yaw, L, A);
      const ahead = (g[0] - d.x) * s + (g[1] - d.z) * c, e = hypot(g[0] - d.x, g[1] - d.z); this.run(d, g[0] + d.vx * 0.55, g[1] + d.vz * 0.55, clamp(u + 1.5 * clamp(ahead, -0.6, 1.6) + 0.3 * e, 0, max(3.4, d.K.speed.trot)), dt); this.legs(d, dt, d.nosy > 0.7 && wave(d.nosy + 0.3, T, 13) > 0.35);
    } else { // the owner stands: beside them, sitting down after a while, smelling round their feet, lying down in the end
      if (d.mind === 'walk' || d.mind === 'smell' || !d.mind) { d.mind = 'come'; d.until = T + 1.2 + 1.5 * d.calm; d.goal = null; } const near = hypot(d.x - x, d.z - z);
      if (T > d.until) { const q = this.dice(d, 'waits'), long = T - d.t; d.mind = d.mind === 'lie' && q < 0.75 ? 'lie' : long > 22 && q < 0.25 + 0.4 * d.calm ? 'lie' : q < 0.62 ? 'sit' : q < 0.8 ? 'stand' : 'around'; d.until = T + (d.mind === 'around' ? 3 + 4 * this.dice(d, 'a') : 5 + 11 * this.dice(d, 'b')); d.goal = d.mind === 'around' ? place(d.side * (0.55 + 0.5 * this.dice(d, 'c')), -0.3 + 1.2 * this.dice(d, 'd')) : null; }
      const g = d.goal && this.fits(d, x, z, d.goal[0], d.goal[1]) ? d.goal : this.beside(d, x, z, yaw, d.side * 0.46, 0.28); let e = hypot(g[0] - d.x, g[1] - d.z); if ((d.mind === 'come' || d.mind === 'around') && e > 0.16 || near > 1.3) { this.run(d, g[0], g[1], d.mind === 'around' ? 0.45 : clamp(1.4 * e, 0.4, 2), dt); this.legs(d, dt, d.mind === 'around'); }
      else { this.run(d, d.x, d.z, 0, dt); if (d.v > 0.07) this.legs(d, dt); else { this.go(d, d.mind === 'sit' || d.mind === 'lie' ? d.mind : d.mind === 'around' ? 'sniff' : 'stand', 0.4); this.beat(d, dt); const face = wrap(yaw - d.dir); if (d.mind === 'stand' && abs(face) > 1.2) d.dir = wrap(d.dir + Math.sign(face) * 1.4 * dt); } }
    }
    if (u > 0.35) d.t = T; // since when the owner stands
    // The leash holds: nobody gets farther than its length, and nobody stands in the other's legs.
    const ex = d.x - x, ez = d.z - z, e = hypot(ex, ez), room = 0.30 + 0.12 * d.h / 0.5; if (e > LEASH) { const k = min(e - LEASH, (3.2 + u) * dt); d.x -= ex / e * k; d.z -= ez / e * k; } else if (e < room && e > 1e-3) { const k = min(room - e, 0.9 * dt); d.x += ex / e * k; d.z += ez / e * k; }
    // Pressed against a wall it slides along it; the owner's own place is always free.
    if (d.near || T >= (d.probe ?? -9)) { d.probe = T + .18; const a = d.x - x, b = d.z - z, r = max(hypot(a, b), 1e-3), o = 1 + 0.2 / r; if (!this.fits(d, x, z, x + a * o, z + b * o)) for (let t = 0.92; ; t -= 0.08) if (t < 0.1 || this.fits(d, x, z, x + a * t * o, z + b * t * o)) { d.x = x + a * t; d.z = z + b * t; break; } }
  }
  beat(d, dt) { d.phase = (d.phase + dt / (d.move === 'sniff' ? 2.4 : d.move === 'bow' ? 1.8 : 4.5)) % 1; d.from = (d.from + dt / 4.5) % 1; }

  // ---- off the leash: runs, chases, smells, and comes back to be told how good it is
  free(d, dt, x, z) {
    const T = this.clock, S = this.spots.get(d.slot); if (!S?.length) return this.leash(d, dt, x, z, this.folk.yaw[d.slot]); const spot = far => { let best = null, low = Infinity; for (let i = 0; i < 5; i++) { const k = floor(this.dice(d, 'spot') * S.length / 2) * 2, e = abs(hypot(S[k] - d.x, S[k + 1] - d.z) - far); if (e < low) { low = e; best = [S[k], S[k + 1]]; } } return best; };
    if (T > d.until || !d.mind || /walk|come|smell|sit|lie|around/.test(d.mind) && d.mind !== 'smell') {
      const q = this.dice(d, 'what now'); let mate = null; for (const o of this.dogs.values()) if (o !== d && o.how && o.on && hypot(o.x - d.x, o.z - d.z) < 14 && (!mate || this.dice(d, 'mate') < 0.4)) mate = o;
      if (mate && q < 0.18 && hypot(mate.x - d.x, mate.z - d.z) < 3.5) { d.mind = 'bow'; d.until = T + 1.1 + this.dice(d, 'bows'); d.mate = mate; } else if (mate && q < 0.52 && d.calm < 0.8) { d.mind = 'chase'; d.mate = mate; d.until = T + 3 + 6 * this.dice(d, 'chases'); if (!/chase|flee/.test(mate.mind)) { mate.mind = 'flee'; mate.until = d.until; mate.goal = null; } }
      else if (q < 0.66) { d.mind = 'dash'; d.goal = spot(9 + 7 * this.dice(d, 'far')); d.until = T + 9; } else if (q < 0.86) { d.mind = 'stroll'; d.goal = spot(4); d.until = T + 11; } else { d.mind = 'home'; d.until = T + 8; }
    }
    const top = d.K.speed.run * (0.62 + 0.25 * d.pull) * (1.05 - 0.3 * d.calm);
    if (d.mind === 'smell' || d.mind === 'bow' || d.mind === 'praise') { this.run(d, d.x, d.z, 0, dt); if (d.mind === 'bow' && d.mate) d.dir = wrap(d.dir + clamp(wrap(atan2(d.mate.x - d.x, d.mate.z - d.z) - d.dir), -3 * dt, 3 * dt)); if (d.v > 0.07) this.legs(d, dt); else { this.go(d, d.mind === 'smell' ? 'sniff' : d.mind === 'bow' ? 'bow' : d.calm > 0.45 ? 'sit' : 'stand', 0.3); this.beat(d, dt); } return; }
    if (d.mind === 'chase' && d.mate) { const m = d.mate, e = hypot(m.x - d.x, m.z - d.z); this.run(d, m.x - sin(m.dir) * 0.7, m.z - cos(m.dir) * 0.7, clamp(m.v + (e - 1.3) * 1.6, 0.5, top), dt); return this.legs(d, dt); }
    if (d.mind === 'flee') { if (!d.goal || hypot(d.goal[0] - d.x, d.goal[1] - d.z) < 2.2) d.goal = spot(10); this.run(d, ...d.goal, top * 0.92, dt); return this.legs(d, dt); }
    const g = d.mind === 'home' ? [x + 0.75 * sin(this.folk.yaw[d.slot]), z + 0.75 * cos(this.folk.yaw[d.slot])] : d.goal ?? [d.x, d.z], e = hypot(g[0] - d.x, g[1] - d.z); this.run(d, ...g, d.mind === 'stroll' ? 0.9 : min(d.mind === 'home' ? d.K.speed.trot * 1.1 : top, sqrt(2 * 3.5 * max(0, e - 0.2)) + 0.3), dt, { still: 0.3 }); this.legs(d, dt, d.mind === 'stroll' && d.nosy > 0.3);
    if (e < 0.45) { d.mind = d.mind === 'home' ? 'praise' : 'smell'; d.until = T + 1.5 + 5 * this.dice(d, 'stays'); }
  }

  // Distant.flush emits one row per drawn slot in increasing slot order.
  // Restrict the search to this frame, before the rows for held objects.
  ownerRow(slot) {
    const { who, n } = this.folk;
    let lo = 0, hi = n;
    while (lo < hi) {
      const i = (lo + hi) >>> 1, s = who[i];
      if (s === slot) return i;
      if (s < slot) lo = i + 1;
      else hi = i;
    }
    return -1;
  }

  // ---- once a frame, after the people: where every dog is
  flush() {
    const F = this.folk, C = this.clock = F.clock, dt = clamp(F.dt, 0, 0.1), cam = this.engine.camera, e = cam.position, D = this.D, frame = ++this.frame; if (!this.dogs.size) { if (this.n) { this.n = 0; D.begin(); D.end(); this.lines.begin(); this.lines.end(); } return; } aim(cam); D.begin(); this.lines.begin(); this.mat.main.uniforms.uPixel.value = 2 * Math.tan(cam.fov * PI / 360) / max(1, this.engine.size?.[1] ?? innerHeight); let n = 0, m = 0;
    for (const [slot, d] of this.dogs) {
      const on = F.on[slot] && F.x[slot] === F.x[slot]; if (!on || C > d.a1 + SOFT) { if (!on || d.a1 < Infinity) { this.dogs.delete(slot); this.spots.delete(slot); } continue; } const x = F.x[slot], z = F.z[slot], yaw = F.yaw[slot], far = hypot(x - e.x, z - e.z); d.oy = F.y?.[slot] ?? this.foot(x, z); if (far > SEEN + 20) { d.x = d.shownX = NaN; continue; }
      // When approaching a visible lead, start from the last drawn
      // position. Do not add its interpolation interval a second time.
      if (d.back && far <= 130) {
        d.x = d.shownX; d.z = d.shownZ; d.dir = d.shownDir; d.phase = d.shownPhase;
        d.back = false; d.late = 0;
      }
      if (d.x !== d.x || hypot(d.x - x, d.z - z) > (d.how ? 60 : 7)) { /* they have only just come, or the clock was turned */ d.asked = d.moved = d.probe = -9; d.late = 0; d.back = false; [d.x, d.z] = this.beside(d, x, z, yaw, d.side * 0.5, 0.3); d.dir = yaw; d.v = 0; d.vx = d.vz = 0; d.ox = x; d.oz = z; d.y = this.foot(d.x, d.z); d.pitch = 0; d.last = -9; d.t = C; d.mind = ''; }
      if (dt > 0) { const k = 1 - exp(-dt * 6), vx = (x - d.ox) / dt, vz = (z - d.oz) / dt; if (hypot(vx, vz) < 9) { d.vx += (vx - d.vx) * k; d.vz += (vz - d.vz) * k; } d.ox = x; d.oz = z; let left = d.late = (d.late ?? 0) + dt;
        // Far dogs steer at 30 Hz. Alternate the slots to spread the work.
        const phase = (slot & 1) * .5 + 1e-7;
        if (far > 130 && floor(C * 30 + phase) === floor((C - dt) * 30 + phase)) left = 0;
        else {
          d.late = 0;
          d.back = far > 130;
          if (d.back) {
            d.bx = d.x; d.bz = d.z; d.bdir = d.dir; d.beat = d.phase; d.action = d.move;
          }
        }
        for (; left > 1e-5; left -= 0.034) { const h = min(left, 0.034); d.how ? this.free(d, h, x, z) : this.leash(d, h, x, z, yaw); } const w = 1 - exp(-dt * 3), busy = d.move === 'run' ? 1 : d.move === 'trot' ? 0.6 : 0.3; d.pant += (busy - d.pant) * dt * 0.15; const l = d.move === 'sit' || d.move === 'stand' ? 0.8 * clamp(wrap(atan2(x - d.x, z - d.z) - d.dir) / 1.2, -1, 1) * (wave(d.calm, C, 9) > 0 ? 1 : 0) + 0.5 * wave(d.nosy, C, 7) : 0.25 * wave(d.nosy, C, 5); d.look += (clamp(l, -1, 1) - d.look) * w; const t = /praise|bow|home/.test(d.mind) ? 1 : d.move === 'sniff' ? 0.5 : 0.25 + 0.3 * d.calm; d.tail += (t - d.tail) * w; }
      // Keep the body and feet moving between steering decisions. Dogs
      // this far away are too small to show individual collars or leads.
      const u = d.back ? min(1, d.late * 30) : 1;
      const ux = d.back ? lerp(d.bx, d.x, u) : d.x, uz = d.back ? lerp(d.bz, d.z, u) : d.z;
      d.shownX = ux; d.shownZ = uz;
      d.shownDir = d.back ? d.bdir + wrap(d.dir - d.bdir) * u : d.dir;
      d.shownPhase = d.back && d.move === d.action ? lerp(d.beat, d.phase + (d.phase < d.beat ? 1 : 0), u) % 1 : d.phase;
      const h = 0.36 * (d.K.length ?? d.h) * d.size, near = d.near = far < NEAR, y = this.foot(ux, uz); if (near) { const a = this.foot(d.x + sin(d.dir) * h, d.z + cos(d.dir) * h), b = this.foot(d.x - sin(d.dir) * h, d.z - cos(d.dir) * h), s = abs(a - b) < 0.6 ? atan2(a - b, 2 * h) : 0; d.pitch += (s - d.pitch) * (dt ? 1 - exp(-dt * 9) : 0); d.y += ((abs(a - b) < 0.6 ? (a + b) / 2 : y) - d.y) * (dt ? 1 - exp(-dt * 14) : 0); } else { d.y = y; d.pitch = 0; } d.on = true;
      const own = clamp((C - F.a0[slot]) / SOFT, 0, 1) * (F.a1[slot] < 1e300 ? clamp(1 - (C - F.a1[slot]) / SOFT, 0, 1) : 1), fade = min(own, d.a1 < Infinity ? clamp(1 - (C - d.a1) / SOFT, 0, 1) : 1, clamp((SEEN - far) / (SEEN * FADE), 0, 1)); if (fade <= 0 || n >= 256 || sees(ux, d.y + 0.4, uz, 1.2) < 0 && far > 60) continue; n++;
      const w = clamp((C - d.change) / d.soft, 0, 1), b = w * w * (3 - 2 * w); D.put({ id: d.id * 8 + (slot & 7), kind: d.kind, coat: d.coat, size: d.size, x: ux, y: d.y, z: uz, dir: d.shownDir, pitch: d.pitch, move: d.move, phase: d.shownPhase, from: d.was, was: d.from, blend: 1 - b /* what is left of the movement before: its name is `from` there, its phase `was` */, look: d.look, tail: d.tail, pant: d.pant, collar: d.collar, fade });
      // the leash, from the hand that holds it; let off, it hangs round the owner's neck and is not drawn
      const i = d.how || far > 130 || m >= this.max ? -1 : this.ownerRow(slot);
      if (i < 0) { d.last = -9; continue; } const H = F.fist?.(i, d.side > 0 ? 0 : 1, HAND); if (!H) { d.last = -9; continue; } const q = collarAt(d.kind, d.size, d.move, d.phase, NECK); if (b < 1 && d.was != null) { const o = collarAt(d.kind, d.size, d.was, d.from, ONCE); for (let c = 0; c < 3; c++) q[c] += (o[c] - q[c]) * (1 - b); } const cd = cos(d.dir), sd = sin(d.dir), cp = cos(d.pitch), sp = sin(d.pitch), up = q[1] * cp + q[2] * sp, on2 = q[2] * cp - q[1] * sp, X = d.x + cd * q[0] + sd * on2, Y = d.y + up, Z = d.z - sd * q[0] + cd * on2, long = hypot(X - H[0], Y - H[1], Z - H[2]), slack = max(0, LEASH - 0.1 - long), j = m * STEP * 4, A = this.data, L = d.line ??= new Float64Array(6), old = d.last === frame - 1;
      const sag = min(0.62 * sqrt(slack * max(0.2, long)), max(0.02, min(H[1], Y) - d.y + 0.30 * abs(H[1] - Y) - 0.02)); A.set([H[0], H[1], H[2], sag, X, Y, Z, 0], j); this.bits[j + 7] = (d.dye >> 16 & 255) | (d.dye & 0xff00) | (d.dye & 255) << 16; A.set(old ? [L[0], L[1], L[2], 0, L[3], L[4], L[5], 0] : [H[0], H[1], H[2], 0, X, Y, Z, 0], j + 8); L.set([H[0], H[1], H[2], X, Y, Z]); d.last = frame; this.lines.put(0, m, fade * clamp((130 - far) / 25, 0, 1)); m++;
    }
    D.end(); this.lines.end(); if (m) this.mat.main.uniforms.tAt.value.needsUpdate = true; this.n = n;
  }
  main() { } shadow() { } movers() { } // dogs and leashes stand in the picture themselves
  at(x, z, r = 0.8, y = NaN) { let best = null, low = r; for (const d of this.dogs.values()) { const e = hypot(d.shownX - x, d.shownZ - z); if (e < low && !(abs(d.y + 0.4 - y) > 0.9)) { low = e; best = d; } } return best && { slot: best.slot, kind: best.K.name, whose: best.whose }; }
}
const HAND = [0, 0, 0], NECK = [0, 0, 0], ONCE = [0, 0, 0];
