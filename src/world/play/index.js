// What moves and stands on playgrounds and courts, as the page draws it: the seats of the swings, the balls, baskets and goals, the equipment of the playgrounds.
//   const P = new Play(engine, foot);   F.play = P      foot(x, z): the height of the ground
//   P.ride(n, what, clock, dt, t0, t1, o)               where swing n is just now, asked by whoever draws the one who sits on it (../life/distant.js)
//   P.take(numbers, shift)                              what the balls are going to do, from the helper (courts.js); shift: its seconds to those of the page
//   P.away()                                            all balls are gone: the clock was turned
import * as THREE from 'three';
import { gMaterial } from '../../engine/materials.js';
import { DRAW_ID, EXT, Group, aim, dataTexture, sees } from '../../engine/batch.js';
import { PARTS } from './kit.js'; import { TINTS } from './kits.js'; import { grounds } from './places.js'; import { SIZE, SPORT } from './courts.js';
import { PUSHED, PUSHER, swung, wide } from './swing.js';

const WIDE = 1024, STEP = 8 /* texels of one copy */, ROW = WIDE / STEP, BALLS = 256, SWINGS = 1024, FAR = 260, FADE = 0.16, SHADE = 120, NEAR = 46, SEEN = 460, REACH = [95, 280, 260, 100, 130, 260, 120, 110] /* metres at which a ball is lost to the eye */, G = 9.81, O = {};
const VERT = /* glsl */`precision highp int; in vec3 position, normal; in vec4 aC; in vec2 aK; uniform highp sampler2D tAt;${DRAW_ID}
flat out float vFade; out vec4 vC; out vec3 vL, vLN; flat out int vSort;
vec3 turned(vec3 p, float c, float s) { return vec3(p.x, p.y * c + p.z * s, p.z * c - p.y * s); }
void main() {
  uint e = listed(); int k = int(e & 0xFFFFFu); ivec2 q = ivec2((k & ${ROW - 1}) * ${STEP}, k / ${ROW}); vec4 a = texelFetch(tAt, q, 0), b = texelFetch(tAt, q + ivec2(1, 0), 0), o = texelFetch(tAt, q + ivec2(2, 0), 0), t1 = texelFetch(tAt, q + ivec2(3, 0), 0), t2 = texelFetch(tAt, q + ivec2(4, 0), 0);
  vec3 p = position * b.w; p.y -= aK.x * b.z; float cy = cos(a.w), sy = sin(a.w); mat3 Y = mat3(cy, 0.0, -sy, 0.0, 1.0, 0.0, sy, 0.0, cy); vFade = fadeOf(e); vC = vec4(aK.y == 1.0 ? t1.rgb : aK.y == 2.0 ? t2.rgb : aC.rgb, aC.a); vL = position; vLN = normal; vSort = int(aK.y + 0.5);
  emit(a.xyz + Y * turned(p, cos(b.x), sin(b.x)), o.xyz + Y * turned(p, cos(b.y), sin(b.y)), Y * turned(normal, cos(b.x), sin(b.x)));
}`;
const NET = /* glsl */`
float strands(vec2 q, float w) { vec2 f = max(fwidth(q), vec2(1e-5)), d = abs(fract(q + 0.5) - 0.5), a = clamp((w + f * 0.5 - d) / f, 0.0, 1.0) * min(vec2(1.0), 2.0 * w / f + 0.02); vec2 far = vec2(2.0 * w); a = mix(a, far, smoothstep(vec2(0.35), vec2(0.8), f)); return 1.0 - (1.0 - a.x) * (1.0 - a.y); }
float net() { if (vSort == 5) { vec3 n = abs(vLN); vec2 q = n.x > n.y && n.x > n.z ? vL.zy : n.y > n.z ? vL.xz : vL.xy; return strands(q / 0.12, 0.028); } float a = atan(vL.x, vL.z) * 1.9098593, h = vL.y / 0.075; return strands(vec2(a + h * 0.5, a - h * 0.5), 0.045); }`;
const FRAG = /* glsl */`flat in float vFade; in vec4 vC; in vec3 vL, vLN; flat in int vSort;${NET}
void main() { float n = ign(gl_FragCoord.xy, uFrameNo); if (abs(vFade) < 0.999 && (vFade > 0.0 ? n > vFade : n < -vFade)) discard; if ((vSort == 5 || vSort == 6) && fract(52.9829189 * fract(dot(gl_FragCoord.yx, vec2(0.06711056, 0.00583715))) + uFrameNo * 151.23784) > net()) discard; /* dots of their own for the mesh of a net, in the same even steps from one moment of a film picture to the next, see beat() in shutter.js */ vec3 c = vC.rgb, l = vL;
  if (vSort == 3) { l = normalize(l); float w = max(0.022, fwidth(l.x) + fwidth(l.y)), d = min(min(abs(l.x), abs(l.y)), min(abs(length(l.xy - vec2(0.0, 1.55)) - 1.18), abs(length(l.xy + vec2(0.0, 1.55)) - 1.18))); c = mix(vec3(0.015), c, smoothstep(w * 0.6, w, d)); } // a basketball
  else if (vSort == 4) { l = normalize(l); float m = 0.0; const float P = 0.5257311, Q = 0.8506508; vec3 a = abs(l); m = max(max(dot(a, vec3(0.0, P, Q)), dot(a, vec3(P, Q, 0.0))), dot(a, vec3(Q, 0.0, P))); c = mix(c, vec3(0.012), smoothstep(0.925, 0.935, m)); } // a soccer ball: twelve black patches
  else if (vSort == 7) { l = normalize(l); vec3 a = abs(l), q = a.x > a.y && a.x > a.z ? l.yzx : a.y > a.z ? l.zxy : l; float s = a.x > a.y && a.x > a.z ? 0.0 : a.y > a.z ? 1.0 : 2.0; c = s == 0.0 ? vec3(0.80, 0.58, 0.05) : s == 1.0 ? vec3(0.03, 0.10, 0.42) : c; float w = max(0.02, fwidth(q.x)), e = abs(q.x / max(0.3, abs(q.z))); c = mix(c * 0.45, c, smoothstep(w * 0.4, w, abs(e - 0.33))); } // a volleyball: three colours, strips
  writeG(c, normalize(gl_FrontFacing ? vN : -vN), vC.a, 0.0, 0.0, 0.0, 1.0); }`;
const SHADOW = /* glsl */`in vec3 vL, vLN; flat in int vSort; out vec4 o;${NET}
void main() { if ((vSort == 5 || vSort == 6) && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) > net()) discard; o = vec4(1.0); }`;

export class Play {
  constructor(engine, foot) {
    Object.assign(this, { engine, foot, swings: [], items: [], balls: new Map(), slots: Array.from({ length: BALLS }, (_, i) => BALLS - 1 - i), frame: 0, moves: true, clock: 0, dt: 0 });
    const P = [], N = [], C = [], K = [], I = [], start = [], count = []; this.part = {}; for (const [name, make] of PARTS) { const p = make(), v = P.length / 3; this.part[name] = start.length; start.push(I.length); count.push(p.I.length); for (const [a, b] of [[P, p.P], [N, p.N], [C, p.C], [K, p.K]]) for (const x of b) a.push(x); for (const i of p.I) I.push(i + v); }
    const geo = new THREE.BufferGeometry(); for (const [n, a, s] of [['position', P, 3], ['normal', N, 3], ['aC', C, 4], ['aK', K, 2]]) geo.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); geo.setIndex(new THREE.Uint32BufferAttribute(I, 1));
    this.tAt = { value: null }; this.set(null); const mat = this.mat = gMaterial({ name: 'play', vert: VERT, frag: FRAG, shadowFrag: SHADOW, side: THREE.DoubleSide, uniforms: { tList: { value: null }, tAt: this.tAt } }); for (const m of [mat.main, mat.shadow]) m.vertexShader = EXT + m.vertexShader; const group = (scene, m, name) => { const g = new Group(engine, scene, geo, m, { start, count }, { name }); g.moves = true; return g; };
    this.view = group(engine.opaque, mat.main, 'play'); this.casts = engine.shadows.cams.map((_, i) => group(engine.casters, mat.shadow, 'play-shadow' + i)); (engine.sets ??= []).push(this);
    fetch('/world/play.json').then(r => r.ok && !/html/.test(r.headers.get('content-type') || '') ? r.json() : null, () => null).then(b => b && this.set(b));
  }
  // Everything that stands somewhere: baskets, goals and the equipment of the bake.
  link(structures) {
    this.structures = structures;
    for (const [id, support] of this.supports) support.work = structures.find(w => w.id === id);
  }
  set(b) {
    const old = this.swings;
    this.swings = [];
    this.supports ??= new Map();
    for (const g of grounds(b?.grounds)) {
      // Baked frames are in this draw. A separate structure may
      // arrive before or after the playground inventory.
      const id = g.structure;
      if (id && !this.supports.has(id)) this.supports.set(id, { show: 0, work: this.structures?.find(w => w.id === id) });
      const support = this.supports.get(id);
      for (const s of g.swings) this.swings[s.n] = old[s.n] ?? { ...s, support, a: 0, a0: 0, p: 0, t0: 0, long: 0, big: 0, seen: -9 };
    }
    const items = this.items = [], stand = (part, x, y, z, dir, size = 1, one, two) => items.push({ part: this.part[part], far: this.part[part + '-far'], x, y, z, dir, size, one, two }), S = SPORT;
    for (const [s, x, z, t, L, W, y] of b?.courts ?? []) { const c = Math.cos(t), n = Math.sin(t); if (s === S.BASKETBALL || s === S.HALF) for (const e of s === S.HALF ? [-1] : [-1, 1]) { const k = Math.min(1, Math.max(0.7, W / 15.24)), u = e * (L / 2 - 1.575 * k); stand('hoop', x + u * c, y, z + u * n, Math.atan2(-e * c, -e * n)); } else if (s === S.SOCCER) for (const e of [-1, 1]) stand(W > 42 ? 'goal' : 'smallgoal', x + e * L / 2 * c, y, z + e * L / 2 * n, Math.atan2(-e * c, -e * n)); }
    for (const g of b?.grounds ?? []) for (const [part, x, y, z, dir, size] of g.kit) stand(part, x, y, z, dir, size, ...TINTS[g.tint % TINTS.length]); for (const s of b?.spots ?? []) for (const q of s[8] ?? []) stand(...q);
    for (const [x, y, z, dir, reach] of b?.goals ?? []) stand(reach < 1 ? 'compact' : 'upright', x, y, z, dir);
    const rows = Math.ceil((BALLS + SWINGS + items.length) / ROW), A = this.at = new Float32Array(WIDE * rows * 4), put = (i, x, y, z, dir, L, size, one, two) => A.set([x, y, z, dir, 0, 0, L, size, x, y, z, 0, ...lin(one), 0, ...lin(two), 0], i * STEP * 4); this.swings.forEach((s, i) => put(BALLS + i, s.x, s.y + s.L, s.z, s.dir, s.L, 1)); items.forEach((s, i) => put(BALLS + SWINGS + i, s.x, s.y, s.z, s.dir, 0, s.size, s.one, s.two)); this.tAt.value?.dispose(); this.tAt.value = dataTexture(A, WIDE, rows, THREE.RGBAFormat, THREE.FloatType);
  }
  ride(n, what, clock, dt, t0, t1, o) {
    const s = this.swings[n]; if (!s) return null; o.L = s.L; if (what === PUSHER) { swung(clock - s.t0, s.long || 1, s.L, s.big, o); o.a0 = o.a; return o; } if (s.t0 !== t0 || s.long !== t1 - t0) { s.t0 = t0; s.long = t1 - t0; s.big = wide(n, t0, what === PUSHED); }
    swung(clock - dt - t0, s.long, s.L, s.big, o); o.a0 = o.a; swung(clock - t0, s.long, s.L, s.big, o); s.a = o.a; s.a0 = o.a0; s.seen = this.frame; return o;
  }
  take(l, shift) {
    for (let i = 0; i < l.length; i += 11) { const id = l[i], how = l[i + 10], t0 = l[i + 5] + shift, t1 = l[i + 9] + shift; let b = this.balls.get(id); if (!b) { if (how === 3 || !this.slots.length) continue; this.balls.set(id, b = { slot: this.slots.pop(), kind: l[i + 1], q: [], x: NaN, y: 0, z: 0, a: 0, dir: 0 }); } const q = b.q; while (q.length && q[q.length - 1].t0 >= t0 - 1e-4) q.pop(); if (q.length && q[q.length - 1].t1 > t0) q[q.length - 1].t1 = t0; if (how === 3) { q.push({ t0, t1: t0, how }); continue; } const x0 = l[i + 2], z0 = l[i + 4], x1 = l[i + 6], z1 = l[i + 8]; q.push({ t0, t1, T: l[i + 9] - l[i + 5], x0, z0, x1, z1, y0: this.foot(x0, z0) + l[i + 3], y1: this.foot(x1, z1) + l[i + 7], how }); }
  }
  away() { for (const b of this.balls.values()) this.slots.push(b.slot); this.balls.clear(); }
  // Once a frame, after the people.
  flush() {
    const A = this.at, e = this.engine.camera.position, zoom = this.zoom = 2.1445 / this.engine.camera.projectionMatrix.elements[5], C = this.clock, see = this.see = [], P = this.part; let top = 0, any = false;
    for (const [id, b] of this.balls) { // where every ball is, along its flight
      while (b.q.length > 1 && b.q[1].t0 <= C) b.q.shift(); const q = b.q[0], gone = q && (q.how === 3 ? q.t0 <= C : C > q.t1 + 0.5); if (!q || gone && b.q.length < 2) { this.balls.delete(id); this.slots.push(b.slot); continue; } if (gone) { b.x = NaN; continue; } /* out of sight in a glove or under an arm, and it comes out again */ if (C < q.t0) continue; const T = q.T, u = Math.min(1, (C - q.t0) / T), x = q.x0 + (q.x1 - q.x0) * u, z = q.z0 + (q.z1 - q.z0) * u, y = q.y0 + (q.y1 - q.y0) * u + (q.how === 1 ? 0.5 * G * T * T * u * (1 - u) : 0), r = SIZE[b.kind], go = Math.hypot(x - b.x, z - b.z), o = b.slot * STEP * 4, first = b.x !== b.x || go > 3; if (go > 0.004 && q.how !== 2) b.dir = Math.atan2(q.x1 - q.x0, q.z1 - q.z0); const a0 = b.a; if (!first) b.a = (b.a - go / r * (q.how ? 0.35 : 1)) % 62.831853; A[o] = x; A[o + 1] = y; A[o + 2] = z; A[o + 3] = b.dir; A[o + 4] = b.a; A[o + 5] = first || Math.abs(b.a - a0) > 9 ? b.a : a0; A[o + 6] = 0; A[o + 7] = r; A[o + 8] = first ? x : b.x; A[o + 9] = first ? y : b.y; A[o + 10] = first ? z : b.z; b.x = x; b.y = y; b.z = z; top = Math.max(top, b.slot + 1); any = true;
      const d = Math.hypot(x - e.x, y - e.y, z - e.z), w = (REACH[b.kind] - d * zoom) / (REACH[b.kind] * 0.25); if (w > 0) see.push([P.tennis + b.kind, b.slot, Math.min(1, w), d, x, y, z, 0.3, true]);
    }
    // Chains, seats and supporting steel must fade together,
    // including while detail transfers between the two versions.
    for (const support of this.supports.values()) {
      const w = support.work;
      support.show = Math.min(1, (w?.far?.lines?.show ?? 0) + (w?.near?.lines?.show ?? 0));
    }
    let moved = false;
    this.swings.forEach((s, i) => {
      const on = s.seen === this.frame, a = on ? s.a : 0, a0 = on ? s.a0 : 0, o = (BALLS + i) * STEP * 4;
      if (A[o + 4] !== a || A[o + 5] !== a0) { A[o + 4] = a; A[o + 5] = a0; moved = true; }
      const d = Math.hypot(s.x - e.x, s.y - e.y, s.z - e.z);
      const w = Math.min(s.support?.show ?? 1, (FAR - d * zoom) / (FAR * FADE));
      if (w > 0) see.push([P.seat, BALLS + i, w, d, s.x, s.y + 1, s.z, 2.2, on]);
    });
    this.items.forEach((s, i) => {
      const d = Math.hypot(s.x - e.x, s.y - e.y, s.z - e.z), f = d * zoom, w = (SEEN - f) / (SEEN * FADE);
      if (w <= 0) return;
      const t = s.far === undefined ? 1 : (NEAR - f) / (NEAR * 0.2), k = BALLS + SWINGS + i;
      const tall = s.part === P.upright || s.part === P.compact, h = s.y + (tall ? 4.5 : 1.8), r = tall ? 6.1 : 4.5;
      if (t > 0) see.push([s.part, k, Math.min(1, w, Math.max(0.001, t)), d, s.x, h, s.z, r, false]);
      if (t < 1) see.push([s.far, k, t > 0 ? -Math.max(0.001, t) : Math.min(1, w), d, s.x, h, s.z, r, false]);
    });
    const T = this.tAt.value; if (any || moved) { const rows = (from, n) => { for (let r = 0; r < n; r++) T.addUpdateRange((from + r) * WIDE * 4, WIDE * 4); }; /* one range for each row: more than a row at once is refused */ T.clearUpdateRanges(); if (any) rows(0, Math.ceil(top / ROW)); if (moved) rows(BALLS / ROW, Math.ceil(this.swings.length / ROW)); T.needsUpdate = true; } this.frame++;
  }
  main() { const V = this.view; aim(this.engine.camera); V.begin(); for (const [part, k, w, , x, y, z, r] of this.see) if (sees(x, y, z, r) >= 0) V.put(part, k, w); V.end(); }
  shadow(cam) { const k = this.engine.shadows.cams.indexOf(cam); for (const g of this.casts) g.visible = false; const V = this.casts[k], w = cam.right - cam.left; if (!V || w > 330) return; aim(cam); V.begin(); for (const [part, i, a, d, x, y, z, r] of this.see) if (a > 0 && d < SHADE && sees(x, y, z, r) >= 0) V.put(part, i, 1); V.end(); }
  movers(f) { for (const [, , , d, x, y, z, r, on] of this.see) if (on && d < SHADE) f(x, y, z, r); }
}
function lin(c = 0x808080) { return [16, 8, 0].map(s => { const v = (c >> s & 255) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); } void O;
