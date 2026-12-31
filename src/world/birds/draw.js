// Draws birds: hundreds in two grouped calls, one for feathers and one for all that is bare. Built by helpers after the page stands; nothing is drawn before its shaders are ready.
//   const D = new Drawn(engine); await D.open();
//   const a = D.add({ kind, seed });  a.set({ … as in index.js … });  a.place('eye');  a.remove();
// A bird's joints are worked out when somebody asks for them (place) or when it may be seen, never twice for the same state.
// Levels: 0 every feather, eyes and scales (up to 3 m on a lens of 50 degrees), 1 fewer and larger feathers, 2 one skin for the body and single quills, 3 the same in a few dozen triangles, 4 a handful. Neighbouring levels dissolve into each other in the picture; the shadow maps change at once.
import * as THREE from 'three';
import { GVERT, frame, gMaterial } from '../../engine/materials.js';
import { EXT, Group, aim, dataTexture, release, sees } from '../../engine/batch.js';
import { compiled, tNoise } from '../../engine/common.js';
import { KINDS, kindOf } from './kinds.js';
import { EYES, Pose, TEXELS, rigOf, solve, spot } from './rig.js';
import { LAST, blinks, breathes, chance, poised, pose, pupils, third } from './moves.js';
import { ROW } from './shape.js';
import { Homes } from './home.js';
import { FINE_FRAG, HEAD, KIND, OVER_FRAG, PER, SOLID_FRAG, SOLID_SHADE, SOLID_VERT, VANE_FRAG, VANE_SHADE, VANE_VERT, WIDTH } from './look.js';

export const LEVELS = [0, 3, 9, 30, 95, 520]; const STEPS = LEVELS.length - 1, BARES = STEPS + 1 /* meshes of bare parts for each kind: one for each level and the two eyeballs alone */, NEAR = 0.8 /* nearer than that on a lens of 50 degrees what is bare is drawn with every wrinkle, and the eyes once more after the light; the shaders for it are built when the first bird comes within twice that, or when somebody waits for fine() */, FADE = 0.16, SHADE_FAR = 110, VANES = [0, 1, 2, 3, 3] /* which feathers go with which level */, clamp = (v, a, b) => v < a ? a : v > b ? b : v, ease = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }, { hypot, floor, max, min, ceil, round } = Math, MM = 0.001, D = Math.PI / 180;

// ---- the shapes, built once by a helper
let made = null; export const build = () => { if (!made) { made = grow(); made.catch(() => { made = null; }); /* whoever asks after a failure tries again */ } return made; };
const grow = () => new Promise((ok, no) => {
  const crew_ = [], n = KINDS.length, got = [], t0 = performance.now(), crew = clamp((navigator.hardwareConcurrency || 4) - 2, 1, 4); let left = n;
  for (let c = 0; c < min(crew, n); c++) { const w = new Worker(new URL('./build.worker.js', import.meta.url), { type: 'module' }), kinds = Array.from({ length: n }, (_, i) => i).filter(i => i % crew === c); let mine = kinds.length; crew_.push(w); w.onerror = e => { for (const o of crew_) o.terminate(); no(new Error('birds: ' + e.message)); }; w.onmessage = ({ data }) => { got[data.kind] = data; if (!--mine) w.terminate(); if (!--left) { console.log(`[sf] birds: ${n} kinds in ${round(performance.now() - t0)} ms, ${round(got.reduce((s, d) => s + d.ms, 0))} ms of work`); ok(got); } }; w.postMessage({ kinds }); }
});
// Where each part of a list begins in one common buffer. n: how many corners a part has.
const lay = list => { const start = new Uint32Array(list.length), count = new Uint32Array(list.length); let nv = 0, ni = 0; list.forEach((l, i) => { start[i] = ni; ni += count[i] = l.i.length; nv += l.n; }); return { start, count, nv, ni }; };
// All bare meshes of all kinds and levels in one set of arrays: places, normals, bones, colours, two free numbers, triangles.
export function solids(got) {
  const all = got.flatMap(g => g.bare.map(m => ({ i: m.i, n: m.p.length / 3, m }))), l = lay(all), o = { ...l, p: new Float32Array(l.nv * 3), N: new Int16Array(l.nv * 2), B: new Uint8Array(l.nv * 4), C: new Uint8Array(l.nv * 4), U: new Uint16Array(l.nv * 2), J: new Uint32Array(l.ni) }; let v = 0;
  all.forEach(({ m, n }, k) => { o.p.set(m.p, v * 3); o.N.set(m.n, v * 2); o.B.set(m.b, v * 4); o.C.set(m.c, v * 4); o.U.set(m.u, v * 2); const s = l.start[k]; for (let j = 0; j < m.i.length; j++) o.J[s + j] = m.i[j] + v; v += n; }); return o;
}
// What the shaders need to know about a kind (look.js, K): its eye, the bones of its leg, its toes.
function kindRow(k, body) {
  const K = KINDS[k], R = rigOf(k), o = new Float32Array(KIND * 4), E = body.eye; o.set(E.E, 0); o[3] = K.head.eyeball ?? 1; o.set(E.A, 4); o.set(E.U, 8); o.set(E.H, 12); o[16] = R.leg[1]; o[17] = R.leg[2]; o[19] = max(...R.quills.map(q => q.long));
  K.foot.toes.forEach(([x, z, yaw, long, r, claw], i) => { o.set([x * MM, z * MM, yaw * D, r * MM], 20 + i * 4); o.set([long * MM, claw * MM, (K.foot.hook ?? 6.8) * MM, 0], 36 + i * 4); }); const W = R.wrap, two = v => [v[0], v[1] - v[0]]; o.set([R.folded[0], R.folded[1], W.hang, K.sleek[0], W.from, W.to, ...two(W.side), ...two(W.round), ...two(W.top), ...W.front], 52); o[39] = K.sleek[1]; o[43] = K.sleek[2] * MM;
  const L = K.look, tex = (i, c, w = 0) => o.set([...c, w], i * 4); tex(17, L.through, L.shafts ?? 0); tex(18, L.tips, L.inner[0]); tex(19, L.inside, L.inner[1]); tex(20, L.outer ?? [1, 1, 1], L.outer ? 0.6 : 0); tex(21, L.tail ?? [1, 1, 1], L.tail ? 0.5 : 0); tex(22, L.below, L.own); o.set([L.edges ?? 0, L.rims ?? 0, L.bloom ?? 0, K.big ?? 1], 92); tex(24, L.iris[0]); tex(25, L.iris[1]); tex(26, L.pale ?? [0, 0, 0]); if (L.young) { tex(27, L.young.quill, L.young.from); tex(28, L.young.horn); } return o;
}

// ---- one bird
class Bird {
  constructor(D, { kind = 'parrot', seed = 1, size, red, morph } = {}) { this.D = D; this.kind = kindOf(kind); this.R = rigOf(this.kind); this.seed = seed | 0; const c = i => chance(this.seed, 77, i); this.size = size ?? 0.94 + 0.12 * c(1); const y = KINDS[this.kind].young ?? 0; const m = c(4); this.morph = morph ?? (!KINDS[this.kind].morphs || red !== undefined ? 0 : m < 0.07 ? 1 : m < 0.10 ? 2 : m < 0.19 ? 3 : 0) /* a flock of pigeons has red, white and pied ones */; this.red = red ?? (KINDS[this.kind].morphs ? c(2) : c(2) < y ? 0.80 + 0.20 * c(3) /* a young one */ : 0.30 + 0.45 * c(2)); this.s = { move: 'sit', fade: 0 /* nobody sees it before somebody has said where it is */ }; this.at = [0, 0, 0]; this.now = new Float32Array(TEXELS * 4); this.shown = null; this.stale = true; this.told = false; this.far = 0; }
  // Everything about this moment at once: what is left out takes its ordinary value, so that a moment never depends on the one before.
  set(s) { this.s = s; this.at[0] = s.at[0]; this.at[1] = s.at[1]; this.at[2] = s.at[2]; this.stale = true; this.told = true; return this; }
  // Only on along its way, in the same attitude: for one so far off that its joints need not be worked out for every picture
  drift(at) { this.at[0] = at[0]; this.at[1] = at[1]; this.at[2] = at[2]; return this; }
  solve() {
    if (!this.stale) return; const { s, R, now } = this, b = this.bird ??= {}, P = this.D.pose, seed = s.seed ?? this.seed, t = s.t ?? (s.beat ?? 0) * (LAST[s.move] ?? 1) /* its own seconds: for blinks, pupils and trembling quills */; b.at = this.at; b.ahead = s.ahead ?? [0, 0, 1]; b.up = s.up ?? [0, 1, 0]; b.size = this.size; b.perch = s.perch; b.along = s.along; s.seed = seed; if (s.hang > 0) poised(b, s); pose(R, b, s, P); solve(R, b, P, now);
    const e = blinks(t + seed * 1.7, seed); now[1] = s.lid ?? (s.move === 'sleep' ? 1 : e[0]); now[2] = s.third ?? (s.lid != null ? third(s.lid) : e[1]); now[3] = s.pupil != null ? clamp(s.pupil + breathes(t, seed), 0, 1) : pupils(t + seed * 2.3, seed); now[EYES * 4 + 4] = (s.t != null ? s.t * 8 : (s.beat ?? 0) * 3.7) % 64; this.stale = false;
  }
  // Where a part of it is in the world, as just set: { at, ahead, up }
  place(part) { this.solve(); return spot(this.R, this.bird, this.now, part); }
  get fade() { return this.s.fade ?? 1; }
  remove() { this.D.drop(this); }
}

export class Drawn {
  constructor(engine, max = 400, sf = { engine }) { Object.assign(this, { engine, max, homes: new Homes(sf), list: [], on: false, moves: true, local: 0, pose: new Pose(), F: new Float32Array(max * WIDTH * 4), d: new Float32Array(max), s: new Float32Array(max), see: new Uint8Array(max), sights: null /* sight.js */ }); }
  add(o) { const b = new Bird(this, o); this.list.push(b); return b; }
  drop(b) { const i = this.list.indexOf(b); if (i >= 0) this.list.splice(i, 1); }
  // Put together in small steps with a pause after each.
  async open() {
    const { engine } = this, got = await build(), rest = () => new Promise(ok => setTimeout(ok)), n = KINDS.length, first = [0]; for (const g of got) first.push(first[first.length - 1] + g.count);
    // feathers: one table for all kinds, one list of corners
    const rows = ceil(first[n] / PER), T = new Float32Array(rows * PER * ROW * 4), nl = got[0].levels.length; got.forEach((g, k) => T.set(g.plumes, first[k] * ROW * 4)); const O = new Float32Array(rows * PER * 4).fill(-1); got.forEach((g, k) => { const o = g.over, f = first[k]; if (o) for (let i = 0; i < o.length; i++) O[f * 4 + i] = o[i] < 0 ? -1 : o[i] + f; }); await rest();
    const A = got.flatMap((g, k) => g.levels.map(l => ({ ...l, n: l.v.length / 2, k }))), a = lay(A), V = new Uint32Array(a.nv * 2), I = new Uint32Array(a.ni); let v = 0; A.forEach((l, i) => { const f = first[l.k]; for (let j = 0; j < l.v.length; j += 2) { V[v * 2 + j] = l.v[j] + f; V[v * 2 + j + 1] = l.v[j + 1]; } const o = a.start[i]; for (let j = 0; j < l.i.length; j++) I[o + j] = l.i[j] + v; v += l.n; }); await rest();
    const vanes = new THREE.BufferGeometry(), whole = (arr, size) => { const q = new THREE.BufferAttribute(arr, size); q.gpuType = THREE.IntType; return q; }; vanes.setAttribute('aV', whole(V, 2)); vanes.setIndex(new THREE.BufferAttribute(I, 1)); release(vanes);
    // what is bare
    const b = solids(got), { p, N, B, C, U, J } = b; await rest();
    const solid = new THREE.BufferGeometry(); solid.setAttribute('position', new THREE.BufferAttribute(p, 3)); solid.setAttribute('aN', new THREE.BufferAttribute(N, 2, true)); solid.setAttribute('aB', whole(B, 4)); solid.setAttribute('aC', new THREE.BufferAttribute(C, 4, true)); solid.setAttribute('aU', new THREE.BufferAttribute(U, 2, true)); solid.setIndex(new THREE.BufferAttribute(J, 1)); release(solid); this.size = { vanes: A.map(l => l.i.length / 3), bare: [...b.count].map(c => c / 3), feathers: first[n] };
    const kinds = new Float32Array(n * KIND * 4), u = value => ({ value }), RGBA = [THREE.RGBAFormat, THREE.FloatType]; got.forEach((g, k) => kinds.set(kindRow(k, g), k * KIND * 4)); this.tBird = dataTexture(this.F, WIDTH, this.max, ...RGBA); this.nl = nl;
    const S = engine.sky.u, U_ = this.u = { tList: u(null), tBird: u(this.tBird), tKind: u(dataTexture(kinds, KIND, n, ...RGBA)), tPlume: u(dataTexture(T, PER * ROW, rows, ...RGBA)), tOver: u(dataTexture(O, PER, rows, ...RGBA)) /* which feathers lie over which (shape.js, overs) */, uNow: u(new THREE.Matrix4()), uWas: u(new THREE.Matrix4()), uSunCol: S.uSunCol, uSH: engine.ambient.uSH, uGroundCol: engine.ambient.uGroundCol, tEnv: u(engine.sky.env.texture), tHome: u(this.homes.texture), tSeen: u(this.blank = this.black()), uSeenM: u(new THREE.Matrix3()), uNearMap: frame.uMacro, ...engine.shadows.uniforms, ...engine.nearby };
    const make = (name, vert, frag, shadowFrag) => { const m = gMaterial({ name, vert, frag, shadowFrag, uniforms: U_, side: THREE.DoubleSide }); for (const q of [m.main, m.shadow]) q.vertexShader = EXT + q.vertexShader; return m; }, mv = this.mv = make('birds', VANE_VERT, VANE_FRAG, VANE_SHADE), mb = this.mb = make('birds-bare', SOLID_VERT, SOLID_FRAG, SOLID_SHADE); await compiled(engine.r, mv.main, mv.shadow, mb.main, mb.shadow);
    const group = (scene, geo, m, parts, name) => { const g = new Group(engine, scene, geo, m, parts, { name }); g.moves = true; return g; }; this.view = [group(engine.opaque, vanes, mv.main, a, 'birds'), group(engine.opaque, solid, mb.main, b, 'birds-bare')]; this.casts = engine.shadows.cams.map((_, i) => [group(engine.casters, vanes, mv.shadow, a, 'birds-shadow' + i), group(engine.casters, solid, mb.shadow, b, 'birds-bare-shadow' + i)]); (engine.sets ??= []).push(this); this.on = true;
    this.build = async () => { const mf = make('birds-near', SOLID_VERT, FINE_FRAG, null).main, mo = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, name: 'birds-eyes', side: THREE.DoubleSide, transparent: true, depthWrite: false, depthTest: false, blending: THREE.NoBlending, defines: { NOISE: 1, OVER: 1 }, uniforms: { ...frame, ...U_, tDepth: engine.view.tDepth, tNoise }, vertexShader: EXT + GVERT + SOLID_VERT, fragmentShader: OVER_FRAG }); await compiled(engine.r, mf, mo); this.close = [group(engine.opaque, solid, mf, b, 'birds-near'), group(engine.forward, solid, mo, b, 'birds-eyes')]; this.close[1].renderOrder = -10; /* before panes, smoke and rain */ }; return this;
  }
  // The shaders for a look from less than an arm's length: resolves when they are there
  fine() { if (!this.building) { this.building = this.build(); this.building.catch(() => { this.building = null; }); } return Promise.all([this.building, this.homes.open()]); } // each of the two is made once; one that failed is tried again by the next who asks
  // Lets go of the pictures that eyes mirror (sight.js): about 100 MB of the card each
  forget() { this.sights?.dispose(); this.sights = null; if (this.u) this.u.tSeen.value = this.blank; }
  black() { const t = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); t.needsUpdate = true; return t; }
  // ---- once a picture, after the camera is set and before the shadow maps are drawn
  flush() {
    const { engine, list, F, d, s, see } = this, n = this.n = min(list.length, this.max); if (!this.on || !n) return; const cam = engine.camera, e = cam.position, zoom = 2.1445 / cam.projectionMatrix.elements[5], W = WIDTH * 4, T = TEXELS * 4; aim(cam); this.tBird.clearUpdateRanges(); const { sights } = this, blind = sights?.taking; /* the picture of what a bird sees is taken from inside its head */ let sight = null, best = 1e9; if (sights?.list.length && !blind) { for (let i = 0; i < n; i++) { const [x, y, z] = list[i].at, w = hypot(x - e.x, y - e.y, z - e.z), q = w < best && sights.near(list[i].at); if (q) { best = w; sight = q; } } if (sight) { this.u.tSeen.value = sight.tex; this.u.uSeenM.value.copy(sight.M); this.homes.six = sight.six.texture; } }
    const low = sight ? this.local * (1 - ease(0.004, 0.022, frame.uSunDir.value.y)) : 0; // before the sun is up the light of the place itself counts, after that the engine's with its sun and shadows
    // clip = matrix * place in the city = (matrix moved to the camera) * place from the camera: worked out here with twice as many digits as the shader has
    for (const [to, from] of [['uNow', 'uCurVP'], ['uWas', 'uPrevVP']]) { const m = this.u[to].value.elements, v = frame[from].value.elements; for (let i = 0; i < 12; i++) m[i] = v[i]; for (let i = 0; i < 4; i++) m[12 + i] = v[i] * e.x + v[4 + i] * e.y + v[8 + i] * e.z + v[12 + i]; }
    this.homes.begin(); for (let i = 0; i < n; i++) {
      const b = list[i], [x, y, z] = b.at, w = d[i] = hypot(x - e.x, y - e.y, z - e.z), long = KINDS[b.kind].long * MM * b.size, r = long * 1.1; if (blind && w < 0.8) { see[i] = 0; continue; } s[i] = w * zoom * 0.33 / long; see[i] = b.fade > 0.003 && s[i] < LEVELS[STEPS] ? sees(x, y, z, r) >= 0 ? 2 : w < SHADE_FAR ? 1 : 0 : 0; if (!see[i]) { b.shown = null; b.told = false; continue; }
      b.solve(); const q = i * W, was = b.shown, near = was && hypot(was[0] - x, was[1] - y, was[2] - z) < 14 /* further than that in one picture it did not fly but was put there */, p = near ? was : b.at; F[q] = x - e.x; F[q + 1] = y - e.y; F[q + 2] = z - e.z; F[q + 3] = b.size; F[q + 4] = p[0] - e.x; F[q + 5] = p[1] - e.y; F[q + 6] = p[2] - e.z; F[q + 7] = b.kind; F[q + 8] = chance(b.seed, 78); F[q + 9] = b.red; F[q + 10] = this.close && s[i] < NEAR && KINDS[b.kind].near ? 1 : 0; F[q + 11] = sight ? sights.share(sight, b.at) : 0; if (w < 12) this.homes.ask(b.at, F, q + 12, low > 0 ? low * sights.share(sight, b.at) : 0); else F[q + 12] = F[q + 13] = F[q + 14] = 0; F[q + 15] = b.morph; F.set(b.now, q + HEAD * 4); F.set(near ? b.old : b.now, q + HEAD * 4 + T); this.tBird.addUpdateRange(q, W);
      b.old ??= new Float32Array(T); b.old.set(b.now); b.shown = [x, y, z]; b.told = false;
    }
    this.tBird.needsUpdate = true; this.homes.end();
  }
  put(G, b, i, l, fade) { G[0].put(b.kind * this.nl + VANES[l], i, fade); G[1].put(b.kind * BARES + l, i, fade); }
  main() {
    if (!this.on) return; const { view: G, close: C, see, s, list } = this; for (const g of G) g.begin(); if (C) for (const g of C) g.begin();
    for (let i = 0; i < (this.n ?? 0); i++) {
      if (see[i] < 2) continue; const b = list[i], w = s[i], f = b.fade; const near = KINDS[b.kind].near; /* the finest shaders know the parrot only */ if (near && w < NEAR * 2 && !C && !this.building && (this.tries = (this.tries ?? 0) + 1) < 4) this.fine().catch(() => {}); if (near && C && w < NEAR) { G[0].put(b.kind * this.nl, i, f); C[0].put(b.kind * BARES, i, f); C[1].put(b.kind * BARES + STEPS, i, f); continue; }
      let l = 0; while (w > LEVELS[l + 1]) l++; const t = (LEVELS[l + 1] - w) / (LEVELS[l + 1] * FADE); if (f < 1) this.put(G, b, i, t < 0.5 && l < STEPS - 1 ? l + 1 : l, f); else if (t < 1) { this.put(G, b, i, l, max(0.001, t)); if (l < STEPS - 1) this.put(G, b, i, l + 1, -max(0.001, t)); } else this.put(G, b, i, l, 1);
    } for (const g of G) g.end(); if (C) for (const g of C) g.end();
  }
  shadow(cam) {
    if (!this.on) return; const S = this.engine.shadows, k = S.cams.indexOf(cam); for (const c of this.casts) for (const g of c) g.visible = false; const G = this.casts[k], w = cam.right - cam.left; if (!G || w >= 700 || !this.n) return; const { d, s, see, list } = this; aim(cam); for (const g of G) g.begin();
    for (let i = 0; i < this.n; i++) { if (!see[i]) continue; const b = list[i], [x, y, z] = b.at; if (d[i] > SHADE_FAR || sees(x, y, z, KINDS[b.kind].long * MM * b.size * 1.1) < 0) continue; const l = S.fine ? s[i] < LEVELS[1] ? 0 : 1 : w < 30 && s[i] < 5 ? 1 : w < 100 ? 2 : 3; this.put(G, b, i, l, min(1, b.fade, (SHADE_FAR - d[i]) / 20)); } for (const g of G) g.end();
  }
  movers(f) { for (let i = 0; i < (this.n ?? 0); i++) if (this.d[i] < SHADE_FAR) { const [x, y, z] = this.list[i].at; f(x, y, z, 1.2 * MM * KINDS[this.list[i].kind].long); } }
}
void floor;
