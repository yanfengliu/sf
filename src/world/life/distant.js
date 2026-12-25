// Draws everybody who is not close by: the bodies of the crowd (assets/folk) in movements worked out once, thousands of people in a handful of draw calls.
// The helper (near.worker.js) sends pieces of motion a few seconds ahead: from here to there in this time, walking or standing in one of the ways of MOVES (styles.js). Each frame finds everybody's place on their piece.
//   const F = new Distant(engine, crowd, { ground });   ground(x, z): height
//   F.come(slot, body, tall, clock, id, uniform)   who they are decides the colours of their clothes (clothes.js); F.day: another day, other clothes
//     F.piece(slot, move, x0, y0, z0, t0, x1, y1, z1, t1, dir)   F.go(slot, clock)     times on the clock of the page
//   F.fleet = B                           the buses (fleet.js): whoever sits or stands in one is moved with it; places are inside the bus then (the last number of a piece)
//   F.cars = C                            the cars (rolling.js), for those who sit in them (cabs.js)
//   F.held[slot] = 0 … 1                  how far a body of the crowd itself has taken over
import * as THREE from 'three';
import { gMaterial, FLAG } from '../../engine/materials.js';
import { DRAW_ID, EXT, Group, aim, dataTexture, sees } from '../../engine/batch.js';
import { KIND } from '../assets/folk/cast.js';
import { POINTS } from '../assets/folk/deform.js';
import { COUNT } from '../assets/folk/rig.js';
import { Build, ROW } from '../assets/folk/pose.js';
import { Route, Walker, rnd } from '../assets/folk/walk.js';
import { Reel } from '../assets/folk/reel.js';
import { POSES } from '../assets/folk/poses.js';
import { MOVES, M, SEAT, down, seated } from './styles.js';
import { Clothes, DYE } from './clothes.js';
import { CARS } from './cabs.js';

// For each movement: how many pictures of it, over how many seconds (0: one round of two steps), and the clip of the crowd that shows it.
const FRAMES = [16, 8, 12, 8, 6, 8, 8, 8, 6, 4, 5, 4, 5, 8, 5, 4, 5, 5, 5, 4, 7, 4, 5, 8, 5], LAST = [0, 11, 9, 9, 10, 7, 9, 8, 9, 9, 10, 9, 11, 9, 9, 10, 8, 9, 10, 9, 11, 8, 9, 9, 11], CLIP = [null, 'look', 'talk', 'listen', 'phone', 'photo', 'call', 'drink', 'idle', 'sit', 'sitphone', 'rest', 'watch', 'sittalk', 'sitlisten', 'read', 'nod', 'hold', 'grass', 'legs', 'picnic', 'squat', 'kneel', POSES.drive.made ? 'drive' : 'type', 'watch'], FIRST = FRAMES.reduce((o, n) => [...o, o.at(-1) + n], [0]), PER = FIRST.at(-1);
// In a car: the floor is higher and everybody leans back. Until the crowd has a pose for the wheel both hands lie where its rim is, as on a keyboard.
const LEAN = 0.19, FOOT = 0.3, ON = { [M.drive]: POSES.drive.made ? { wheel: [0.38, 0.53, 0.365] } : { table: 0.58, reach: 0.53, laid: true, back: 0.24 }, [M.aboard]: { posture: 'lap', back: 0.24 } };
const RING = 16, W = 13, WIDE = 4096, LEVELS = [0, 13, 36, 95, 1100], FADE = 0.14, SOFT = 0.35, SLOW = 0.9 /* seconds of a change of posture, and of sitting down or getting up */, SHADE_FAR = 170, wrap = a => { a %= 6.283185307179586; return a > Math.PI ? a - 6.283185307179586 : a < -Math.PI ? a + 6.283185307179586 : a; }, clamp = (v, a, b) => v < a ? a : v > b ? b : v;

const VERT = /* glsl */`precision highp int; precision highp usampler2D; in uvec4 aI; in vec2 aUv; uniform highp sampler2D tMen, tAtlas, tWho, tDye;${POINTS}${DRAW_ID}
out vec2 vUv; flat out ivec2 vK; flat out float vFade; out float vThin;
#ifndef SHADOW
out vec3 vC, vT; out vec4 vM; out float vUp; flat out int vDye;
#endif
void main() {
  uint e = listed(); int k = int(e & 0xFFFFFu), who = int(drawn() >> 20); ivec2 q = ivec2((k & 1023) * 4, k >> 10); vec4 a = texelFetch(tMen, q, 0), o = texelFetch(tMen, q + ivec2(1, 0), 0), c = texelFetch(tMen, q + ivec2(2, 0), 0), d = texelFetch(tMen, q + ivec2(3, 0), 0);
  ivec2 s = spot(int(texelFetch(tWho, ivec2(0, who), 0).x + 0.5) + int(aI.x)); vec4 P = texelFetch(tPt, s, 0); uvec4 b = texelFetch(tBw, s, 0); vec4 r0, r1, r2, u0, u1, u2; int cx = int(c.x + 0.5), cy1 = int(c.y + 0.5); skin(tAtlas, cx & 16383, b, r0, r1, r2); if (c.z > 0.01) { skin(tAtlas, cy1 & 16383, b, u0, u1, u2); r0 = mix(r0, u0, c.z); r1 = mix(r1, u1, c.z); r2 = mix(r2, u2, c.z); } if (d.y > 0.01) { skin(tAtlas, int(d.x), b, u0, u1, u2); r0 = mix(r0, u0, d.y); r1 = mix(r1, u1, d.y); r2 = mix(r2, u2, d.y); }
  vec4 p = vec4(P.xyz, 1.0); vec3 m = vec3(dot(r0, p), dot(r1, p), dot(r2, p)) * c.w, n = unoct(P.w); n = vec3(dot(r0.xyz, n), dot(r1.xyz, n), dot(r2.xyz, n)); float cy = cos(a.w), sy = sin(a.w), cq = cos(o.w), sq = sin(o.w); mat3 Y = mat3(cy, 0.0, -sy, 0.0, 1.0, 0.0, sy, 0.0, cy);
  vK = ivec2(int(aI.z), who); vUv = aUv; vFade = fadeOf(e); vThin = float(b.w >> 8 & 255u);
#ifndef SHADOW
  vDye = cx >> 14 | cy1 >> 14 << 8; vUp = P.y - texelFetch(tDye, ivec2(0, who + 1), 0).w + (abs(P.x) > 0.24 ? 1.0 : 0.0); vC = vec3(0.0); vT = vec3(0.0); vM = vec4(0.0); if (vK.x == ${KIND.FACE} || vK.x == ${KIND.CARD}) { vec3 t = octDec(vec2(b.w >> 16 & 255u, b.w >> 24) / 255.0 * 2.0 - 1.0); t = Y * normalize(vec3(dot(r0.xyz, t), dot(r1.xyz, t), dot(r2.xyz, t))); vT = t; vM = vec4(t.xy * t.xy, t.xx * t.yz); vC.z = t.y * t.z; }
#endif
  vec3 m1 = Y * m, m0 = vec3(cq * m.x + sq * m.z, m.y, -sq * m.x + cq * m.z); n = Y * n; if (d.z != 0.0 || d.w != 0.0) { vec3 w = vec3(d.w, 0.0, -d.z); float s1 = 1.0 / (1.0 + sqrt(max(0.0, 1.0 - d.z * d.z - d.w * d.w))); vec3 t1 = cross(w, m1), t0 = cross(w, m0), tn = cross(w, n); m1 += t1 + cross(w, t1) * s1; m0 += t0 + cross(w, t0) * s1; n += tn + cross(w, tn) * s1; } // leaning with the floor of a bus on a hill
  emit(a.xyz + m1, o.xyz + m0, n);
}`;
// The same picture as the crowd's own for people farther than its close-up treatment, so that nobody changes when they are handed over.
const FRAG = /* glsl */`precision highp int; in vec2 vUv; in vec3 vC, vT; in vec4 vM; in float vThin, vUp; flat in int vDye; flat in ivec2 vK; flat in float vFade; uniform highp sampler2DArray tSC, tSN; uniform highp sampler2D tWho, tDye; uniform float uFew;${DYE}
void hair(vec3 c, vec3 mean, vec3 N, float thin, vec2 r) {
  float sleek = sat((texelFetch(tWho, ivec2(4, vK.y), 0).w - 0.32) / 0.32), lift = lum(c) / max(lum(mean), 1e-4); vec3 X = normalize(abs(N.y) < 0.9 ? vec3(N.z, 0.0, -N.x) : vec3(0.0, -N.z, N.y)), Y = cross(N, X); mat3 M = mat3(vM.x, vM.z, vM.w, vM.z, vM.y, vC.z, vM.w, vC.z, 1.0 - vM.x - vM.y); vec3 MX = M * X, MY = M * Y; float an = 0.5 * atan(2.0 * dot(X, MY), dot(X, MX) - dot(Y, MY) + 1e-6); if (dot(X * cos(an) + Y * sin(an), vT) < 0.0) an += PI; an /= 2.0 * PI; float sf = sat(0.5 + (lift - 1.0) * 0.9 * (1.3 - sleek));
  writeX(c, N, mix(0.50, 0.30, sleek), ${FLAG.HAIR}.0, uint(floor(fract(an + 1.0) * 255.0 + r.x)) & 255u | uint(thin * 15.0 + 0.5) << 8 | uint(clamp(sat(lift * 0.5) * 15.0 + r.y, 0.0, 15.0)) << 12 | uint(sf * 255.0) << 16, 1.0); }
void main() {
  if (abs(vFade) < 0.999) { float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy + 5.588238 * uFrameNo, vec2(0.06711056, 0.00583715)))); if (vFade > 0.0 ? n > vFade : n < -vFade) discard; }
  int kind = vK.x; float who = float(vK.y), nz = ign(gl_FragCoord.xy, uFrameNo); vec2 rn = vec2(nz, fract(nz * 7.31 + 0.37)), d1 = dFdx(vUv), d2 = dFdy(vUv), gx = d1 * exp2(uMipBias), gy = d2 * exp2(uMipBias); vec3 p1 = dFdx(vWorld), p2 = dFdy(vWorld), Ng = normalize(vN);
  if (kind == ${KIND.CARD} || kind == ${KIND.GLASS}) { vec4 h = textureGrad(tSC, vec3(vUv, uFew + who), gx, gy); if (h.a < 0.20 + 0.55 * nz) discard; if (kind == ${KIND.GLASS}) { writeG(h.rgb, Ng, 0.08, 0.0, 0.0, 0.0, 1.0); return; } hair(h.rgb, textureLod(tSC, vec3(vUv, uFew + who), 4.5).rgb, Ng, 1.0, rn); return; }
  if (!gl_FrontFacing) Ng = -Ng; float side = kind == ${KIND.CLOTH} ? 0.0 : 1.0; vec3 L = vec3(vUv, who * 2.0 + side), c = textureGrad(tSC, L, gx, gy).rgb; vec2 t = textureGrad(tSN, L, gx, gy).rg * 2.0 - 1.0, g = textureGrad(tSN, L + vec3(0.0, 0.0, uFew), gx, gy).rg; t.y = -t.y;
  vec3 q1 = cross(p2, Ng), q2 = cross(Ng, p1), T = q1 * d1.x + q2 * d2.x, Bt = q1 * d1.y + q2 * d2.y; float k = inversesqrt(max(dot(T, T), dot(Bt, Bt)) + 1e-20); vec3 N = normalize(T * k * t.x + Bt * k * t.y + Ng * sqrt(max(0.05, 1.0 - dot(t, t))));
  if (kind == ${KIND.MOUTH}) { writeG(c * 0.8, N, 0.30, 0.0, 0.0, 0.0, 0.45); return; }
  if (g.g > 0.30 + 0.40 * nz) { writeX(c, N, side > 0.5 ? mix(0.60, 0.36, sat(g.r * 2.2)) : mix(0.66, 0.50, sat(g.r * 1.6)), ${FLAG.SKIN}.0, pack8(Ng, rn) | uint(clamp(log2(5.0) / 0.45 + rn.x, 0.0, 15.0)) << 16 | uint(clamp((vThin / 6.0 - 1.6) / 1.7 + rn.y, 0.0, 15.0)) << 20, 1.0); return; }
  if (kind == ${KIND.FACE} && texelFetch(tWho, ivec2(0, vK.y), 0).z < 0.5) { hair(c, textureLod(tSC, L, 4.5).rgb, Ng, 0.0, rn); return; }
  vec3 m0 = textureLod(tSC, L, 5.0).rgb; if (side < 0.5 && vDye > 0) c = dyed(c, m0, vK.y, vDye, vUp); float y0 = lum(m0); m0 = 0.019 * exp(-y0 / 0.035) * mix(vec3(1.0), m0 / max(y0, 0.003), 0.6); c = c * (1.0 + 0.65 * lum(m0) / max(y0, 0.006)) + 0.35 * m0; writeG(c, N, mix(0.90, 0.40, sat(g.r * 1.6)), 0.0, ${FLAG.CLOTH}.0, 0.0, 1.0);
}`;
const SHADE = /* glsl */`precision highp int; in vec2 vUv; flat in ivec2 vK; flat in float vFade; uniform highp sampler2DArray tSC; uniform float uFew; out vec4 o; void main() { if (vK.x == ${KIND.CARD} && texture(tSC, vec3(vUv, uFew + float(vK.y))).a < 0.5) discard; o = vec4(1.0); }`;

export class Distant {
  constructor(engine, crowd, { ground = () => 0 } = {}) {
    const A = crowd.A, P = this.people = A.people, n = P.length; Object.assign(this, { engine, crowd, ground, top: 0, room: 0, n: 0, clock: 0, dt: 0, frame: 1, count: 0, fleet: null, cars: null, high: A.items.map(q => q.H), bus: [], sits: false, day: 0 }); this.need(512); const W = this.clothes = new Clothes(A.items.map(q => q.id), A.items.map(q => q.H)); this.tDye = dataTexture(W.data, W.wide, W.high, THREE.RGBAFormat, THREE.FloatType);
    this.atlas = new Uint16Array(COUNT * 12 * PER * n); this.tAtlas = dataTexture(this.atlas, COUNT * 3, PER * n, THREE.RGBAFormat, THREE.HalfFloatType); this.ready = new Uint8Array(n * MOVES.length); this.stride = new Float32Array(n).fill(1.3); this.work = this.poses(); this.men = new Float32Array(WIDE * 4); this.tMen = dataTexture(this.men, WIDE, 1, THREE.RGBAFormat, THREE.FloatType);
    const S = crowd.draw.shared, u = v => ({ value: v }), mat = this.mat = gMaterial({ name: 'residents', vert: VERT, frag: FRAG, shadowFrag: SHADE, side: THREE.DoubleSide, uniforms: { tList: u(null), tMen: u(this.tMen), tAtlas: u(this.tAtlas), tPt: S.tPt, tBw: S.tBw, tWho: S.tWho, tDye: u(this.tDye), tSC: S.tSC, tSN: S.tSN, uFew: S.uFew } }); for (const m of [mat.main, mat.shadow]) m.vertexShader = EXT + m.vertexShader;
    const bytes = A.geo.index.elementSize ?? A.geo.index.array.BYTES_PER_ELEMENT, start = [], count = [], table = []; P.forEach(p => { for (let l = 1; l < 5; l++) { start.push(p.lods[l].start / bytes); count.push(p.lods[l].count); table.push(p.k); } }); const group = (scene, m, name) => new Group(engine, scene, A.geo, m, { start, count }, { name, table });
    this.view = group(engine.opaque, mat.main, 'residents'); this.casts = engine.shadows.cams.map((_, i) => group(engine.casters, mat.shadow, 'residents-shadow' + i)); for (const g of [this.view, ...this.casts]) g.moves = true; (engine.sets ??= []).push(this);
  }
  need(n) { // room for that many slots
    if (n <= this.room) return; const m = this.room = Math.max(n, this.room * 2), more = (k, T, s = 1, v = 0) => { const a = new T(m * s).fill(v); if (this[k]) a.set(this[k]); this[k] = a; }; more('Q', Float64Array, RING * W); for (const k of ['on', 'head', 'many', 'body', 'mv']) more(k, Uint8Array); for (const k of ['in', 'riding']) more(k, Int32Array); for (const k of ['soft', 'tilt', 'tall', 'x', 'y', 'z', 'yaw', 'held', 'step', 'ex', 'ez']) more(k, Float32Array); for (const k of ['a0', 'oldT', 'end']) more(k, Float64Array); for (const k of ['row', 'old', 'last', 'who', 'see', 'dye']) more(k, Int32Array); more('a1', Float64Array, 1, Infinity); more('far', Float32Array); more('dist', Float32Array); more('alpha', Float32Array);
  }
  // body: number in crowd.A.people. tall: factor for its height.
  come(s, body, tall, clock, id = s, uniform = false) { this.need(s + 1); this.dye[s] = this.clothes.pick(body, id, this.day, uniform); this.top = Math.max(this.top, s + 1); this.on[s] = 1; this.head[s] = this.many[s] = 0; this.body[s] = body; this.tall[s] = tall; this.a0[s] = clock; this.a1[s] = Infinity; this.held[s] = 0; this.last[s] = 0; this.mv[s] = 255; this.step[s] = (s * 0.618) % 1; this.end[s] = this.ex[s] = NaN; this.in[s] = this.riding[s] = 0; this.bus[s] = null; }
  go(s, clock) { if (this.on[s]) this.a1[s] = clock; }
  // car: 0 on the ground, else which bus and which of its bodies (styles.js, PIECE); below 0 for those who sit in the open: minus the height of the seat in centimetres, or -1000 - 1000 * how steeply the ground rises ahead of them. A piece that begins before the last one ends is a change of plan: what was to come after that moment does not happen.
  piece(s, move, x0, y0, z0, t0, x1, y1, z1, t1, dir, car = 0) {
    if (!this.on[s]) return; const Q = this.Q; let c = this.many[s]; if (move >= M.sit && !this.sits) { this.sits = true; this.crowd.more(); } while (c > 0) { const i = (s * RING + (this.head[s] + c - 1) % RING) * W; if (Q[i + 1] <= t0 + 0.002) break; if (c > 1 && Q[i] >= t0) { c--; continue; } const u = clamp((t0 - Q[i]) / (Q[i + 1] - Q[i]), 0, 1); for (let j = 2; j < 5; j++) Q[i + j + 3] = Q[i + j] + (Q[i + j + 3] - Q[i + j]) * u; Q[i + 11] = Q[i + 10] + (Q[i + 11] - Q[i + 10]) * u; this.step[s] = Q[i + 11] % 1; Q[i + 1] = Math.max(Q[i], t0); break; } if (c === RING) { this.head[s] = (this.head[s] + 1) % RING; c--; } const o = (s * RING + (this.head[s] + c) % RING) * W, p0 = this.step[s], p1 = move === M.walk ? p0 + Math.hypot(x1 - x0, z1 - z0) / (this.stride[this.body[s]] * this.tall[s]) : p0; this.step[s] = p1 % 1; this.many[s] = c + 1;
    Q[o] = t0; Q[o + 1] = t1; Q[o + 2] = x0; Q[o + 3] = y0; Q[o + 4] = z0; Q[o + 5] = x1; Q[o + 6] = y1; Q[o + 7] = z1; Q[o + 8] = dir; Q[o + 9] = move; Q[o + 10] = p0; Q[o + 11] = p1; Q[o + 12] = this.in[s] = car; this.end[s] = y1; this.ex[s] = x1; this.ez[s] = z1;
  }
  clear() { this.on.fill(0); this.top = 0; }

  // ---- once a frame, after the camera is set: where everybody is
  flush() {
    this.sample(2); const cam = this.engine.camera, e = cam.position, zoom = 2.1445 / cam.projectionMatrix.elements[5], C = this.clock, dt = this.dt, { Q, on, head, many, body, mv, tall, X = this.x, Y = this.y, Z = this.z, yaw, a0, a1, held, last, row, old, oldT, soft, tilt, who, see, far, dist, alpha, ready, riding, bus, fleet, dye } = this, K = MOVES.length, frame = ++this.frame, turn = 1 - Math.exp(-dt * 8); aim(cam); let n = 0, all = 0; if (this.men.length < this.top * 16) { this.men = new Float32Array(WIDE * 4 * Math.ceil(this.top / 1024 * 1.5)); this.tMen.dispose(); this.tMen = dataTexture(this.men, WIDE, this.men.length / WIDE / 4, THREE.RGBAFormat, THREE.FloatType); for (const m of [this.mat.main, this.mat.shadow]) m.uniforms.tMen.value = this.tMen; } const F = this.men;
    for (let s = 0; s < this.top; s++) {
      if (!on[s]) continue; if (C > a1[s] + SOFT) { on[s] = 0; continue; } let h = head[s], c = many[s], o = (s * RING + h) * W; while (c > 1 && Q[o + 1] <= C) { h = (h + 1) % RING; c--; o = (s * RING + h) * W; } head[s] = h; many[s] = c; if (!c) continue; all++;
      const t0 = Q[o], t1 = Q[o + 1], u = t1 > t0 ? clamp((C - t0) / (t1 - t0), 0, 1) : 1, go = u > 0 && u < 1 && dt > 0 ? Math.min(dt, C - t0) / (t1 - t0) : 0, dx = Q[o + 5] - Q[o + 2], dy = Q[o + 6] - Q[o + 3], dz = Q[o + 7] - Q[o + 4], car = Q[o + 12]; let x = Q[o + 2] + dx * u, y = Q[o + 3] + dy * u, z = Q[o + 4] + dz * u, x0 = x - dx * go, y0 = y - dy * go, z0 = z - dz * go, ahead = Q[o + 8], tx = 0, tz = 0, thin = 1, lie = 0;
      if (car < 0) { // on a bench: down onto it and up from it as smoothly as the pose changes. On a slope the legs lie along it
        let v = 1; const sits = seated(Q[o + 9]); if (dx || dz) { const w0 = Math.max(0, u - go), w = w0 * w0 * (3 - 2 * w0); v = u * u * (3 - 2 * u); x = Q[o + 2] + dx * v; y = Q[o + 3] + dy * v; z = Q[o + 4] + dz * v; x0 = Q[o + 2] + dx * w; y0 = Q[o + 3] + dy * w; z0 = Q[o + 4] + dz * w; } if (car > -400) { const low = (-car / 100 - SEAT * tall[s]) * (sits ? v : 1 - v); y += low; y0 += low; } else if (down(Q[o + 9])) { const g = -car / 1000 - 1; lie = -0.75 * g / Math.sqrt(1 + g * g); }
      } else if (car) { // inside a bus: from its frame to the world, now and in the frame before
        let b = bus[s]; if (!b || riding[s] !== car) { const v = car - 1 >> 2; b = bus[s] = (v < CARS ? fleet?.get(v) : this.cars?.get(v - CARS)) ?? null; riding[s] = b ? car : 0; } const M1 = b?.M; if (!M1 || !b.last) { last[s] = 0; continue; } const k = (car - 1 & 3) * 12, M0 = b.before ?? M1, low = seated(Q[o + 9]) ? SEAT * (tall[s] - 1) : 0, a = x, c1 = z, a2 = x0, c2 = z0; y -= low; y0 -= low; if (b.roof) { const more = Math.max(0, y + SEAT * tall[s] + 0.505 * this.high[body[s]] * tall[s] - b.roof); /* tall people sit lower */ y -= more; y0 -= more; } x = M1[k] * a + M1[k + 1] * y + M1[k + 2] * c1 + M1[k + 3]; z = M1[k + 8] * a + M1[k + 9] * y + M1[k + 10] * c1 + M1[k + 11]; y = M1[k + 4] * a + M1[k + 5] * y + M1[k + 6] * c1 + M1[k + 7];
        x0 = M0[k] * a2 + M0[k + 1] * y0 + M0[k + 2] * c2 + M0[k + 3]; z0 = M0[k + 8] * a2 + M0[k + 9] * y0 + M0[k + 10] * c2 + M0[k + 11]; y0 = M0[k + 4] * a2 + M0[k + 5] * y0 + M0[k + 6] * c2 + M0[k + 7]; ahead += Math.atan2(M1[k + 2], M1[k + 10]); tx = M1[k + 1]; tz = M1[k + 9]; thin = b.alpha; if (b.roof) { const w = Math.sin(LEAN), f = SEAT * tall[s] * w, sx = Math.sin(ahead), cx = Math.cos(ahead); tx -= sx * w; tz -= cx * w; x += sx * f; z += cx * f; x0 += sx * f; z0 += cx * f; }
      } else if (seated(Q[o + 9])) { const low = SEAT * (tall[s] - 1); y -= low; y0 -= low; }
      X[s] = x; Y[s] = y; Z[s] = z; const d = Math.hypot(x - e.x, y + 0.9 - e.y, z - e.z), fd = d * zoom; if (fd > LEVELS[4] || held[s] >= 1) continue; const v = sees(x, y + 0.9, z, 1.4) >= 0; if (!v && d > SHADE_FAR + 5) continue;
      const b = body[s]; let m = Q[o + 9]; if (!ready[b * K + m]) { if (m >= M.sit) { a0[s] = C; last[s] = 0; continue; } m = ready[b * K + M.idle] ? M.idle : M.walk; } if (!ready[b * K + m]) continue; const fresh = last[s] !== frame - 1, w0 = fresh ? ahead : yaw[s], w1 = fresh ? w0 : w0 + wrap(ahead - w0) * turn; yaw[s] = w1; if (mv[s] !== m) { const l = mv[s]; if (!fresh && l !== 255) { old[s] = row[s]; oldT[s] = C; soft[s] = seated(l) !== seated(m) || down(l) !== down(m) ? SLOW : SOFT; } else oldT[s] = -9; mv[s] = m; } if (car <= 0) { const l = tilt[s] = fresh ? lie : tilt[s] + (lie - tilt[s]) * turn * 0.5; if (Math.abs(l) > 0.002) { tx = Math.sin(w1) * l; tz = Math.cos(w1) * l; } } last[s] = frame;
      const base = b * PER + FIRST[m], N = FRAMES[m]; let r0, r1, f; if (m === M.walk) { const p = (Q[o + 9] === M.walk ? Q[o + 10] + (Q[o + 11] - Q[o + 10]) * u : 0) % 1 * N; r0 = Math.floor(p) % N; f = p - Math.floor(p); r1 = (r0 + 1) % N; } else { const p = C * (N - 1) / LAST[m] + s * 2.618, j = Math.floor(p), q = 2 * (N - 1), i = j % q, i1 = (j + 1) % q; f = p - j; r0 = i < N ? i : q - i; r1 = i1 < N ? i1 : q - i1; }
      row[s] = base + (f < 0.5 ? r0 : r1); const q = n * 16, k = C - oldT[s], g = k < soft[s] ? 1 - k / soft[s] : 0; F[q] = x; F[q + 1] = y; F[q + 2] = z; F[q + 3] = w1; F[q + 4] = x0; F[q + 5] = y0; F[q + 6] = z0; F[q + 7] = w0; F[q + 8] = base + r0 + (dye[s] & 255) * 16384; F[q + 9] = base + r1 + (dye[s] >> 8) * 16384; F[q + 10] = f; F[q + 11] = tall[s]; F[q + 12] = old[s]; F[q + 13] = g * g * (3 - 2 * g); F[q + 14] = tx; F[q + 15] = tz;
      who[n] = s; see[n] = v ? 1 : 0; far[n] = fd; dist[n] = d; alpha[n] = Math.min(thin, clamp((C - a0[s]) / SOFT, 0, 1), a1[s] < 1e300 ? clamp(1 - (C - a1[s]) / SOFT, 0, 1) : 1); n++;
    } this.n = n; this.count = all; if (n) { this.tMen.clearUpdateRanges(); for (let a = 0; a < n * 16; a += WIDE * 4) this.tMen.addUpdateRange(a, Math.min(WIDE * 4, n * 16 - a)); this.tMen.needsUpdate = true; }
  }
  main() {
    const { view: G, who, see, far, alpha, body, held } = this; G.begin(); for (let i = 0; i < this.n; i++) { if (!see[i]) continue; const s = who[i], d = far[i], a = alpha[i], b = body[s] * 4; if (a <= 0.001) continue; let l = 1; while (d > LEVELS[l]) l++; if (held[s] > 0) { G.put(b + l - 1, i, -held[s]); continue; } if (a < 1) { G.put(b + l - 1, i, a); continue; } const t = (LEVELS[l] - d) / (LEVELS[l] * FADE); if (t < 1) { G.put(b + l - 1, i, Math.max(0.001, t)); if (l < 4) G.put(b + l, i, -Math.max(0.001, t)); } else G.put(b + l - 1, i, 1); } G.end();
  }
  shadow(cam, eye) {
    const k = this.engine.shadows.cams.indexOf(cam); for (const g of this.casts) g.visible = false; const G = this.casts[k], w = cam.right - cam.left; if (!G || w >= 700) return; const { men: F, who, body, held, alpha } = this; aim(cam); G.begin(); for (let i = 0; i < this.n; i++) { const s = who[i], q = i * 16, x = F[q], y = F[q + 1], z = F[q + 2], d = Math.hypot(x - eye.x, y + 0.9 - eye.y, z - eye.z); if (d > SHADE_FAR || held[s] > 0.5 || alpha[i] < 0.5 || sees(x, y + 0.9, z, 1.4) < 0) continue; G.put(body[s] * 4 + (w < 30 && d < 14 ? 0 : w < 100 ? 1 : 2), i, 1); } G.end();
  }
  movers(f) { const F = this.men; for (let i = 0; i < this.n; i++) if (this.dist[i] < SHADE_FAR) f(F[i * 16], F[i * 16 + 1] + 0.9, F[i * 16 + 2], 1.1); }
  // The person whose body is at a point of the picture.
  at(p, reach = 0.6) { let best = -1, low = reach; for (let i = 0; i < this.n; i++) { const s = this.who[i]; if (this.riding[s] > CARS * 4) continue; /* then the car is meant */ const d = Math.hypot(p.x - this.x[s], p.z - this.z[s]); if (d < low && p.y > this.y[s] - 0.5 && p.y < this.y[s] + 2.1 && this.held[s] < 0.5) { low = d; best = s; } } return best; }

  // ---- the movements, worked out a few milliseconds at a time while the page is already running
  sample(ms) { if (!this.work) return; const t = performance.now(); while (performance.now() - t < ms) { const q = this.work.next(); if (q.value) break; if (q.done) { this.work = null; console.log(`[sf] residents: ${PER * this.people.length} poses ready`); break; } } }
  // For stills: every movement that is wanted is there.
  async whole() { if (this.sits) await this.crowd.more(); this.sample(1e9); }
  write(r, S) { const o = r * COUNT * 12, A = this.atlas; for (let i = 0; i < ROW; i++) A[o + i] = THREE.DataUtils.toHalfFloat(S[i]); this.tAtlas.addUpdateRange(o, ROW); this.tAtlas.needsUpdate = true; }
  *poses() {
    yield; const S = new Float32Array(ROW), C = this.crowd, K = MOVES.length; this.tAtlas.clearUpdateRanges(); for (const m of [M.walk, M.idle, M.look, M.phone, M.chat, M.listen, M.photo, M.call, M.drink, M.sit, M.sitphone, M.drive, M.aboard, M.hold, M.watch, M.rest, M.sittalk, M.sitlisten, M.read, M.nod, M.grass, M.legs, M.picnic, M.squat, M.kneel]) for (const v of this.people) {
      while (m >= M.sit && !(this.sits && C.acts)) yield true; // the poses on a seat are fetched once somebody sits down
      if (this.sent !== this.engine.frame) { this.sent = this.engine.frame; } const b = new Build(v.it, 1), it = v.it, seed = v.k * 7 + 3, p = { v, b, H: b.H, seed, row: 0, x: 0, y: 0, z: 0, yaw: 0, far: 1000, slot: -1, face: null, carry: null, look: null, out: clamp((it.girth - 0.175) * 2.4, 0, 0.16) }, base = v.k * PER + FIRST[m];
      if (m === M.walk) { // one round of two steps on level ground, taken out of a walk that has found its rhythm
        const road = [[0, 0, 0], [0, 0, 16]], routes = [new Route(road), new Route([...road].reverse())], h = p.H / 1.75, fem = it.sex === 'f', names = C.M.names(it.age > 60 ? /^walk_(slow|stroll)_0\d$/ : it.child ? /^walk_neutral(_0\d)?$/ : /^walk_(neutral(_0\d)?|stroll_0\d|slow_0\d|cool_0\d|self-assured)$/, it.sex), a = C.M.get(names[Math.floor(rnd(seed, 11) * names.length)]), a2 = C.M.get(names[Math.floor(rnd(seed, 16) * names.length)]); p.gait = [a, a2, 0.35 * rnd(seed, 17)]; const D = Math.PI / 180, speed = clamp(a.gait.len / a.gait.dur * 0.92 * 1.02, 0.95, 1.36) * (it.child ? 0.92 : 1);
        const w = p.w = new Walker(b, routes, { speed, width: (fem ? 0.07 : 0.10) * h + 0.03 * rnd(seed, 12) * h, toe: (fem ? 4 : 7) * D + 5 * rnd(seed, 13) * D, sway: 0, lean: 0, arms: 1, slump: 0, stride: 1, bent: 0, knee: 0, lane: 0, half: 0.3, pause: 0, stops: 0 }, seed); p.idle = new Reel(C.M, 'look', it.sex, seed, 5); w.start(3); const steps = []; let was = w.F[2]; for (let i = 0; i < 400 && steps.length < 4; i++) { w.move(1 / 30, null); if (w.F[2] !== was) { was = w.F[2]; steps.push({ F: [...w.F], len: w.len }); } }
        const use = steps.slice(-2), Q = {}; let z0 = 0; for (let i = 0; i < 16; i++) { const q = use[i >> 3], s = { F: q.F, p: (i & 7) / 8, len: q.len, v: speed }; C.walk(p, s, 100, S, 0); w.where(Q, s); if (!i) z0 = Q.z; for (let k = 0; k < COUNT; k++) S[k * 12 + 11] -= Q.z; this.write(base + i, S); } this.stride[v.k] = use[0].len + use[1].len; void z0;
      } else { const sits = seated(m), rides = m === M.drive || m === M.aboard, left = rnd(seed, 21) < 0.5; Object.assign(p, { clip: CLIP[m], phase: 0, y: sits ? SEAT : 0, sits, drop: rides ? FOOT : SEAT, on: ON[m], ground: null, pole: m === M.hold ? [left ? 0.26 : -0.26, 1.52, 0.30] : null, reel: down(m) || sits && m !== M.sit && m !== M.sitphone ? null : new Reel(C.M, CLIP[m], it.sex, seed + m) }); for (let i = 0; i < FRAMES[m]; i++) { C.still(p, 1 + i * LAST[m] / (FRAMES[m] - 1), S, 0); this.write(base + i, S); if (m >= M.sit) yield; } }
      this.ready[v.k * K + m] = 1; yield;
    }
  }
}
