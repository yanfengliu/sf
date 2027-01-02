// The swell of the Pacific where it breaks on rocks and walls (place.js: which shores). The sea of water.js stays away from there and this one is drawn instead: patches of 32 x 32 cells, fine near the eye and coarser further off, each corner lifted by the waves (swell.js, look.js), and the spray they throw up (spray.js).
// Beaches have their own surf (surf.js). Everything is a function of time and place.
import * as THREE from 'three';
import { aim, sees, spend } from '../../../engine/batch.js';
import { compiled } from '../../../engine/common.js';
import { frame } from '../../../engine/materials.js';
import { load } from '../../load.js';
import { SHORES, STEP } from './place.js';
import { ROWS, SEA, clockOf, crestOf, crestTable } from './swell.js';
import { foamNet, foamSkin } from './foam.js';
import { breakerMaterial } from './look.js';
import { Spray } from './spray.js';

const CELLS = 32, FINE = 0.125, LEVELS = 6, MOST = 3000, SHARP = 150; // cells along a patch, metres of the smallest, sizes, patches at most; how many cells away a cell of its size may be seen
const { min, max, hypot, ceil, floor } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v;

class Breakers {
  constructor(engine, at) { this.e = engine; this.at = at; this.up = 0; this.shift = 0; this.whole = false; }
  gap(eye) { const { x0, z0, w, h } = this.at.box; return hypot(max(x0 - eye.x, 0, eye.x - x0 - w), max(z0 - eye.z, 0, eye.z - z0 - h)); }
  open() {
    return this.ready ??= load(this.at.file).then(async ([d]) => {
      const e = this.e, { W, H } = d, n = W * H, { when, depth, reach, rock, steep } = d.data, T = new Float32Array(n * 4), S = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { T[i * 4] = when.array[i] * d.unit.when; T[i * 4 + 1] = depth.array[i] * d.unit.depth + d.low; T[i * 4 + 2] = reach.array[i] / 255; T[i * 4 + 3] = rock.array[i] * d.unit.rock; S[i * 4] = steep.array[i]; S[i * 4 + 3] = 255; }
      this.W = W; this.H = H; this.T = T; this.S = S; const soft = t => Object.assign(t, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, needsUpdate: true }), skin = foamSkin(e.r), net = foamNet(e.r), sea = e.sea.u;
      this.beat = { value: new THREE.Vector4() }; this.eye = { value: new THREE.Vector4() }; const u = { tWhen: { value: soft(new THREE.DataTexture(T, W, H, THREE.RGBAFormat, THREE.FloatType)) }, tShore: { value: soft(new THREE.DataTexture(S, W, H, THREE.RGBAFormat, THREE.UnsignedByteType)) }, tCrest: { value: crestTable(this.at) }, tSkin: { value: skin.texture }, tNet: { value: net.texture }, uBeat: this.beat, uEye: this.eye, tS0: sea.tS0, tS1: sea.tS1, tS2: sea.tS2, tS3: sea.tS3, tFoam: sea.tFoam, tLace: sea.tLace, uGust: sea.uGust, tLee: sea.tLee, uLee: sea.uLee };
      const mat = breakerMaterial(this.at, u), spray = this.spray = new Spray(e, this, u); await compiled(e.r, skin.pass, net.pass, mat.main, ...spray.materials); skin.draw(); net.draw(); this.build(mat.main); spray.build(); this.field = new THREE.Vector4(this.at.box.x0 + 2, this.at.box.z0 + 2, this.at.box.x0 + this.at.box.w - 2, this.at.box.z0 + this.at.box.h - 2); (e.sets ??= []).push(this); return this;
    }).catch(err => { console.error('[sf] the breaking sea:', err); return null; });
  }
  build(mat) {
    const I = new Uint16Array(CELLS * CELLS * 6), P = new Float32Array((CELLS + 1) ** 2 * 3); let e = 0; for (let j = 0; j <= CELLS; j++) for (let i = 0; i <= CELLS; i++) P.set([i, j, 0], (j * (CELLS + 1) + i) * 3); for (let j = 0; j < CELLS; j++) for (let i = 0; i < CELLS; i++) { const p = j * (CELLS + 1) + i, d = p + CELLS + 1; I.set([p, d, d + 1, p, d + 1, p + 1], e); e += 6; }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); this.list = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4); this.list.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aBox', this.list); g.instanceCount = 0; this.mesh = new THREE.Mesh(g, mat); this.mesh.name = 'breakers ' + this.at.name; this.mesh.frustumCulled = false; this.mesh.visible = false; this.e.water.add(this.mesh);
    // For each square of the plan, at every size: the deepest water in it. Where there is only high ground nothing needs to be drawn
    const { w, h } = this.at.box, s = FINE * CELLS; this.deep = []; let a = ceil(w / s), b = ceil(h / s), D = new Float32Array(a * b); const k = s / STEP; for (let z = 0; z < b; z++) for (let x = 0; x < a; x++) { let m = -99; for (let q = -1; q <= k; q++) for (let p = -1; p <= k; p++) { const i = clamp(x * k + p, 0, this.W - 1), j = clamp(z * k + q, 0, this.H - 1); m = max(m, this.T[(j * this.W + i) * 4 + 1]); } D[z * a + x] = m; } this.deep.push({ a, b, D });
    for (let l = 1; l < LEVELS; l++) { const c = this.deep[l - 1], na = ceil(c.a / 2), nb = ceil(c.b / 2), N = new Float32Array(na * nb).fill(-99); for (let z = 0; z < c.b; z++) for (let x = 0; x < c.a; x++) { const o = (z >> 1) * na + (x >> 1); N[o] = max(N[o], c.D[z * c.a + x]); } this.deep.push({ a: na, b: nb, D: N }); }
  }
  // What the tables say about a place: seconds, depth, share of the swell, metres to dry ground (as field() in swell.js, but straight between the numbers)
  look(x, z) { const { x0, z0 } = this.at.box, u = clamp((x - x0) / STEP - 0.5, 0, this.W - 1.001), v = clamp((z - z0) / STEP - 0.5, 0, this.H - 1.001), i = floor(u), k = floor(v), f = u - i, g = v - k, o = (k * this.W + i) * 4, r = [0, 0, 0, 0]; for (let c = 0; c < 4; c++) r[c] = (this.T[o + c] * (1 - f) + this.T[o + 4 + c] * f) * (1 - g) + (this.T[o + this.W * 4 + c] * (1 - f) + this.T[o + this.W * 4 + 4 + c] * f) * g; return r; }
  // A film: a high wave breaks at the sea wall at this second of the city's clock (uTime). Without a second it runs as it does by itself.
  strike(second = null, place = this.at.target) {
    this.wish = [second, place]; if (!this.T) return this.open().then(b => b && this.strike(second, place)); if (second === null) { this.shift = 0; return this; } const near = this.spray.list.reduce((b, p) => { const d = hypot(p.x - place[0], p.z - place[1]); return d < b[0] ? [d, p] : b; }, [1e9])[1] ?? { x: place[0], z: place[1], T: this.look(...place)[0] }, s = near.z - this.at.box.z0, t = near.T; let best = 0, top = -1; for (let n = 2; n < ROWS - 2; n++) { const q = crestOf(n, s)[1] + 0.35 * crestOf(n - 1, s)[1] + 0.2 * crestOf(n + 1, s)[1]; if (q > top) { top = q; best = n; } }
    this.shift = best * this.at.period + crestOf(best, s)[0] + t - second + 0.05; /* the first clots are in the air at that moment */ return this; }
  main(cam) {
    const now = frame.uTime.value, then = frame.uPrevTime.value, B = this.beat.value; this.up = this.whole ? 1 : min(1, this.up + clamp(now - (this.was ?? now), 0, 0.1) / 3); this.was = now; B.set(clockOf(this.at, now, this.shift), 0, this.up * this.up * (3 - 2 * this.up), 0); B.y = B.x - clamp(now - then, 0, 0.5);
    const { x0, z0, w, h } = this.at.box; aim(cam); const on = !this.off && sees(x0 + w / 2, SEA, z0 + h / 2, hypot(w, h) / 2 + 12) >= 0; this.mesh.visible = on; this.spray.show(on); this.e.sea.u.uField?.value.copy(this.off ? NONE : this.field); if (!on) return;
    const eye = cam.position, zoom = clamp(Math.tan(25 * Math.PI / 180) / Math.tan(cam.fov * Math.PI / 360), 1, 4), K = SHARP * (this.e.finer ?? 1) * zoom, A = this.list.array; this.eye.value.set(eye.x, eye.y, eye.z, K); let n = 0;
    const visit = (l, x, z) => { const { a, b, D } = this.deep[l]; if (x >= a || z >= b || D[z * a + x] < -3.5 || n >= MOST) return; const c = FINE * 2 ** l, s = c * CELLS, X = x0 + x * s, Z = z0 + z * s; if (sees(X + s / 2, SEA + 1, Z + s / 2, hypot(s * 0.7072, 3.5)) < 0) return;
      if (l) { const dx = max(X - eye.x, 0, eye.x - X - s), dz = max(Z - eye.z, 0, eye.z - Z - s), dy = max(eye.y - SEA - 3, 0), r = K * c / 2; if (dx * dx + dy * dy + dz * dz < r * r) { for (let k = 0; k < 4; k++) visit(l - 1, x * 2 + (k & 1), z * 2 + (k >> 1)); return; } } A[n * 4] = X; A[n * 4 + 1] = Z; A[n * 4 + 2] = c; A[n++ * 4 + 3] = l; };
    const { a, b } = this.deep[LEVELS - 1]; for (let z = 0; z < b; z++) for (let x = 0; x < a; x++) visit(LEVELS - 1, x, z); this.mesh.geometry.instanceCount = n; this.list.clearUpdateRanges(); this.list.addUpdateRange(0, n * 4); this.list.needsUpdate = true; this.patches = n;
  }
  shadow() {}
}
const NONE = new THREE.Vector4(1e7, 1e7, -1e7, -1e7), NEAR = 2600; // metres from which a shore is fetched
// All shores, asked like one.
export class AllBreakers {
  constructor(engine) { this.all = SHORES.map(at => new Breakers(engine, at)); }
  update(eye) { for (const b of this.all) if (!b.ready && b.gap(eye) < NEAR) b.open(); }
  settle(eye) { return Promise.all(this.all.filter(b => b.gap(eye) < NEAR).map(async b => { if (await b.open()) b.whole = true; })); }
  strike(second, shore = 'lands') { const b = this.all.find(b => b.at.name === shore); return b.strike(second); }
}
