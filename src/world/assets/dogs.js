// Dogs. Twelve kinds as they are walked in San Francisco, each grown from its anatomy (dogs/shape.js), moved by its feet (dogs/moves.js) and covered with hair (dogs/look.js), hundreds of them in two draw calls.
//   const D = new Dogs(engine, engine.opaque); await D.ready;       the shapes are built by helpers, the page only hands them on
//   each frame, before the picture:  D.begin(); D.put({ id, kind, coat, size, x, y, z, dir, move, phase, … }); D.end();
//     id     a number that stays the same for a dog: whoever is put twice in a row under one id has moved
//     kind   number in DOGS or its id      coat   number, below DOGS[kind].coats      size   factor for its height, about 0.92 … 1.08
//     x y z  the ground below it           dir    ahead = (sin dir, cos dir) in (x, z)      pitch   slope of the ground ahead in radians, above 0 uphill
//     move   'walk' or its number in MOVES (moves.js)       phase   0 … 1 of its loop. The feet stand still when it grows by  metres / stride(kind, size, move)
//     from, was, blend     the movement it comes from, its phase, and how much of that is left (1 … 0)
//     look   -1 … 1 turns the head to the right … left      tail   0 … 1 how much it wags       pant   0 … 1 mouth open, tongue out
//     collar 0 … 7 a collar, 8 … 15 a harness, -1 nothing. Colours: red, navy, black, leather, teal, orange, pink, olive      fade   0 … 1 how much of it is there
import * as THREE from 'three';
import { gMaterial } from '../../engine/materials.js';
import { EXT, Group, aim, dataTexture, release, sees } from '../../engine/batch.js';
import { compiled } from '../../engine/common.js';
import { DOGS, KINDS } from './dogs/kinds.js';
import { FIRST, FRAMES, M, MOVES, PER, WIDTH, strideOf } from './dogs/moves.js';
import { COAT, FRAG, SHADE, TEXELS, VERT } from './dogs/look.js';
export { DOGS, MOVES };

const LEVELS = [0, 3.2, 8, 24, 70, 330], STEPS = LEVELS.length - 1, FADE = 0.16, SHELLS = [[18, 9], [6, 3], [1, 0], [0, 0], [0, 0]] /* layers of long and of short hair at each level */, SHADE_FAR = 90, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const kindOf = k => typeof k === 'string' ? DOGS.findIndex(d => d.id === k) : k, moveOf = m => typeof m === 'string' ? M[m] : m ?? 0, rings = []; // where the leash is fixed, for every picture of every movement
// How many metres a dog covers in one cycle of a movement; 0 for those on the spot.
export const stride = (kind, size, move) => strideOf(KINDS[kindOf(kind)], moveOf(move)) * (size ?? 1);
// The ring on the back of the collar (or harness): out = [left, up, ahead] in metres from the ground below the dog. Until the shapes are there it is a guess.
export function collarAt(kind, size, move, phase, out = [0, 0, 0]) { const k = kindOf(kind), m = moveOf(move), A = rings[k], s = size ?? 1; if (!A) { const K = KINDS[k]; out[0] = 0; out[1] = K.high * s * (m === M.lie ? 0.55 : 0.95); out[2] = K.high * s * 0.45 * K.len; return out; } const n = FRAMES[m], p = (phase - Math.floor(phase)) * n, i = Math.floor(p) % n, f = p - Math.floor(p), a = (FIRST[m] + i) * 3, b = (FIRST[m] + (i + 1) % n) * 3; for (let c = 0; c < 3; c++) out[c] = (A[a + c] + (A[b + c] - A[a + c]) * f) * s; return out; }

// ---- all shapes, built once by a few helpers
let made = null; export const build = () => made ??= new Promise((ok, no) => {
  const n = KINDS.length, crew = clamp((navigator.hardwareConcurrency || 4) - 2, 1, 4), got = [], t0 = performance.now(); let left = n;
  for (let c = 0; c < crew; c++) { const w = new Worker(new URL('./dogs/build.worker.js', import.meta.url), { type: 'module' }), kinds = Array.from({ length: n }, (_, i) => i).filter(i => i % crew === c); let mine = kinds.length; w.onerror = e => no(new Error('dogs: ' + e.message)); w.onmessage = ({ data }) => { got[data.k] = data; if (!--mine) w.terminate(); if (!--left) { console.log(`[sf] dogs: ${n} kinds in ${Math.round(performance.now() - t0)} ms, ${Math.round(got.reduce((s, d) => s + d.ms, 0))} ms of work`); ok(got); } }; w.postMessage({ kinds }); }
});
const colour = (h, o, i) => { const c = new THREE.Color(h); o[i] = c.r; o[i + 1] = c.g; o[i + 2] = c.b; };
// One row for each coat: colours and where they lie.
function coats() { const rows = KINDS.reduce((s, k) => s + k.coats.length, 0), A = new Float32Array(rows * COAT * 4), start = []; let r = 0; for (const K of KINDS) { start.push(r); for (const c of K.coats) { const o = r++ * COAT * 4; colour(c.a, A, o); A[o + 3] = c.how ?? 0; colour(c.b, A, o + 4); A[o + 7] = c.amp ?? 0; colour(c.c, A, o + 8); for (const [w, i] of [[c.B, 3], [c.C, 6]]) if (w) { w.forEach((v, j) => { A[o + i * 4 + j] = v; }); A[o + (i + 2) * 4 + 3] = 1; } colour(c.nose ?? '#1d1b1b', A, o + 36); colour(K.iris, A, o + 40); } } return { start, tex: dataTexture(A, COAT, rows, THREE.RGBAFormat, THREE.FloatType) }; }
// Noise for the hair: 64³ numbers, with smaller pictures for a distance.
function noise() { const n = 64 ** 3, a = new Uint8Array(n); let s = 0x2545F491; for (let i = 0; i < n; i++) { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; a[i] = s >>> 24; } const t = new THREE.Data3DTexture(a, 64, 64, 64); t.format = THREE.RedFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.unpackAlignment = 1; t.needsUpdate = true; return t; }

export class Dogs {
  constructor(engine, scene = engine.opaque, max = 256) {
    Object.assign(this, { engine, scene, max: Math.min(max, 1000), n: 0, moves: true, on: false, fresh: false, last: new Map(), next: new Map(), F: new Float32Array(max * TEXELS * 4), G: new Float32Array(max * TEXELS * 4), d: new Float32Array(max), s: new Float32Array(max), a: new Float32Array(max), see: new Uint8Array(max), k: new Uint8Array(max), rough: new Uint8Array(max) });
    this.ready = build().then(got => this.open(got));
  }
  // Everything is put together in small steps with a pause after each, and nothing is drawn before its program is ready.
  async open(got) {
    const { engine, max } = this, H = KINDS.length, W = WIDTH * 4 * PER, poses = new Float32Array(W * H), bind = new Float32Array(160 * H), all = got.flatMap(d => d.levels), start = new Uint32Array(all.length), count = new Uint32Array(all.length), geo = new THREE.BufferGeometry(), rest = () => new Promise(ok => setTimeout(ok)); let nv = 0, ni = 0, v = 0; for (const [i, l] of all.entries()) { start[i] = ni; ni += count[i] = l.index.length; nv += l.position.length / 3; }
    const index = new Uint32Array(ni), at = [['position', 3], ['aN', 4], ['aB', 4], ['aW', 4], ['aM', 4], ['aC', 4], ['aE', 4], ['aD', 4]].map(([k, n]) => { const a = new THREE.BufferAttribute(new all[0][k].constructor(nv * n), n, k !== 'position' && k !== 'aB'); if (k === 'aB') a.gpuType = THREE.IntType; geo.setAttribute(k, a); return [k, n, a.array]; }); geo.setIndex(new THREE.BufferAttribute(index, 1)); await rest();
    for (const [i, l] of all.entries()) { for (const [k, n, A] of at) A.set(l[k], v * n); const src = l.index; for (let j = 0, o = start[i]; j < src.length; j++) index[o + j] = src[j] + v; v += l.position.length / 3; if (i % STEPS === STEPS - 1) { const d = got[(i / STEPS) | 0]; poses.set(d.poses, d.k * W); bind.set(d.bind, d.k * 160); rings[d.k] = d.rings; await rest(); } }
    release(geo); const C = coats(), u = value => ({ value }), tex = noise(); await rest(); this.rows = C.start; this.tDog = dataTexture(this.F, TEXELS, max, THREE.RGBAFormat, THREE.FloatType);
    const mat = this.mat = gMaterial({ name: 'dogs', vert: VERT, frag: FRAG, shadowFrag: SHADE, uniforms: { tList: u(null), tDog: u(this.tDog), tPose: u(dataTexture(poses, WIDTH, PER * H, THREE.RGBAFormat, THREE.FloatType)), tBind: u(dataTexture(bind, 40, H, THREE.RGBAFormat, THREE.FloatType)), tCoat: u(C.tex), tFur: u(tex) } }); for (const m of [mat.main, mat.shadow]) m.vertexShader = EXT + m.vertexShader; await compiled(engine.r, mat.main, mat.shadow);
    const group = (scene, m, name) => new Group(engine, scene, geo, m, { start, count }, { name }); this.view = group(this.scene, mat.main, 'dogs'); this.casts = engine.shadows.cams.map((_, i) => group(engine.casters, mat.shadow, 'dogs-shadow' + i)); for (const g of [this.view, ...this.casts]) g.moves = true; (engine.sets ??= []).push(this); this.on = true; return this;
  }
  begin() { this.n = 0; [this.F, this.G] = [this.G, this.F]; const t = this.last; this.last = this.next; this.next = t; t.clear(); }
  put(o) {
    if (this.n >= this.max || !this.on) return; const { F, G } = this, i = this.n, q = i * TEXELS * 4, k = kindOf(o.kind), K = KINDS[k]; if (!K) return; const size = o.size ?? 1, m = moveOf(o.move), base = k * PER, n = FRAMES[m], p = (o.phase - Math.floor(o.phase)) * n || 0, r = Math.floor(p) % n, blend = o.blend > 0 && o.from != null ? Math.min(1, o.blend) : 0;
    F[q] = o.x; F[q + 1] = o.y; F[q + 2] = o.z; F[q + 3] = o.dir; F[q + 8] = base + FIRST[m] + r; F[q + 9] = base + FIRST[m] + (r + 1) % n; F[q + 10] = p - Math.floor(p); F[q + 11] = size; if (blend) { const m2 = moveOf(o.from), n2 = FRAMES[m2], w = o.was ?? 0, p2 = (w - Math.floor(w)) * n2 || 0, r2 = Math.floor(p2) % n2; F[q + 12] = base + FIRST[m2] + r2; F[q + 13] = base + FIRST[m2] + (r2 + 1) % n2; F[q + 14] = p2 - Math.floor(p2); } else F[q + 12] = F[q + 13] = F[q + 14] = 0; F[q + 15] = blend;
    F[q + 19] = o.pitch ?? 0; F[q + 24] = o.look ?? 0; F[q + 26] = o.pant ?? 0; F[q + 28] = o.tail ?? 0; F[q + 31] = o.id * 0.6180339887 % 1; F[q + 32] = k; F[q + 33] = this.rows[k] + (o.coat ?? 0) % K.coats.length; F[q + 34] = o.collar ?? 0; F[q + 35] = 0;
    const j = this.last.get(o.id), same = j !== undefined && Math.hypot(G[j] - o.x, G[j + 1] - o.y, G[j + 2] - o.z) < 1.5, S = same ? G : F, s = same ? j : q; this.next.set(o.id, q); for (let c = 0; c < 4; c++) F[q + 4 + c] = S[s + c]; F[q + 16] = S[s + 8]; F[q + 17] = S[s + 9]; F[q + 18] = S[s + 10]; for (let c = 0; c < 4; c++) F[q + 20 + c] = S[s + 12 + c]; F[q + 25] = S[s + 24]; F[q + 29] = S[s + 28]; F[q + 30] = S[s + 19]; this.a[i] = o.fade ?? 1; this.k[i] = k; this.n++;
  }
  end() { this.fresh = true; }
  // ---- once a frame, after the camera is set
  flush() {
    if (!this.n) return; const { F, n, k, d, s, see, engine } = this, cam = engine.camera, e = cam.position, zoom = 2.1445 / cam.projectionMatrix.elements[5]; if (!this.fresh) for (let i = 0; i < n; i++) { const q = i * TEXELS * 4; F.copyWithin(q + 4, q, q + 4); F.copyWithin(q + 16, q + 8, q + 11); F.copyWithin(q + 20, q + 12, q + 16); F[q + 25] = F[q + 24]; F[q + 29] = F[q + 28]; F[q + 30] = F[q + 19]; } /* nobody has said anything new: they stand still */ this.fresh = false; aim(cam);
    for (let i = 0; i < n; i++) { const q = i * TEXELS * 4, high = KINDS[k[i]].high * F[q + 11], x = F[q], y = F[q + 1] + high * 0.6, z = F[q + 2], w = Math.hypot(x - e.x, y - e.y, z - e.z); d[i] = w; s[i] = w * zoom * 0.55 / (0.25 * 0.55 + 0.75 * high); see[i] = sees(x, y, z, high * 1.6) >= 0 ? 1 : 0; } this.tDog.image.data = F; this.tDog.needsUpdate = true;
  }
  lay(G, i, l, fade) { const k = this.k[i], K = KINDS[k], N = SHELLS[l][Math.max(K.fur.ruff, K.fur.feather) > 2.4 ? 0 : 1]; for (let h = N; h >= 0; h--) G.put(k * STEPS + l, i | h << 10 | (l === 4 ? 30 : l === 3 ? 31 : N) << 15, fade); } // the outermost hair first: what lies under it need not be worked out
  main() { const { view: G, see, s, a } = this; if (!this.on) return; G.begin(); for (let i = 0; i < this.n; i++) { if (!see[i] || a[i] <= 0.003 || s[i] > LEVELS[STEPS]) continue; const w = s[i]; let l = 0; while (w > LEVELS[l + 1]) l++; const t = (LEVELS[l + 1] - w) / (LEVELS[l + 1] * FADE); if (a[i] < 1) this.lay(G, i, t < 0.5 && l < STEPS - 1 ? l + 1 : l, a[i]); else if (t < 1) { this.lay(G, i, l, Math.max(0.001, t)); if (l < STEPS - 1) this.lay(G, i, l + 1, -Math.max(0.001, t)); } else this.lay(G, i, l, 1); } G.end(); }
  shadow(cam) { if (!this.on) return; const g = this.engine.shadows.cams.indexOf(cam); for (const c of this.casts) c.visible = false; const G = this.casts[g], w = cam.right - cam.left; if (!G || w >= 700 || !this.n) return; const { F, k, a, d } = this; aim(cam); G.begin(); for (let i = 0; i < this.n; i++) { const q = i * TEXELS * 4, high = KINDS[k[i]].high; if (a[i] < 0.01 || d[i] > SHADE_FAR || sees(F[q], F[q + 1] + high * 0.6, F[q + 2], high * 1.6) < 0) continue; const l = w < 30 && d[i] < 5 ? 1 : w < 100 && d[i] < 12 ? 2 : d[i] < 40 ? 3 : 4; G.put(k[i] * STEPS + l, i | (l === 4 ? 30 : l === 3 ? 31 : 0) << 15, Math.min(1, a[i], (SHADE_FAR - d[i]) / 20)); } G.end(); }
  movers(f) { const F = this.F; for (let i = 0; i < this.n; i++) if (this.d[i] < SHADE_FAR) { const q = i * TEXELS * 4; f(F[q], F[q + 1] + 0.3, F[q + 2], 0.7); } }
}

// ---- the test page: /stage.html?asset=dogs
export async function stage(sf, engine) {
  const D = sf.dogs = new Dogs(engine, engine.opaque, 256); await D.ready; const S = sf.show = { list: [], run: 1, set(o) { this.list = Array.isArray(o) ? o : [o]; } };
  // Row by row: every kind, side by side along x, all facing +x (dir a quarter turn), so that they are seen from the side.
  const row = S.row = (move = 'stand', o = {}) => KINDS.map((K, i) => ({ id: i, kind: i, coat: 0, x: (i % 4 - 1.5) * 1.35, z: -Math.floor(i / 4) * 1.5, y: 0, dir: Math.PI / 2, move, phase: 0.1 * i, collar: i % 8, ...o })); S.set(row());
  S.speed = (o) => DOGS[kindOf(o.kind)].speed[o.move] ?? (o.move === 'nose' ? 0.7 : 0); const LAST = { stand: 6, sniff: 3.5, sit: 5, lie: 6, bow: 1.6, drink: 2.4 };
  sf.tick = dt => { D.begin(); for (const o of S.list) { const v = S.speed(o) * (o.fast ?? 1), l = stride(o.kind, o.size, o.move); if (S.run && !o.held) { o.phase += v ? v * dt / l : dt / LAST[o.move]; if (v && o.goes) { o.x += Math.sin(o.dir) * v * dt; o.z += Math.cos(o.dir) * v * dt; } } D.put(o); } D.end(); };
  sf.kinds = k => KINDS[kindOf(k)].high; sf.views = { row: { at: [0, 5.2], h: 1.3, look: [0, 0.2, -1], fov: 44 }, front: { at: [0, 5.2], h: 1.3, look: [0, 0.2, -1], fov: 44 } };
}
