import * as THREE from 'three';
import { Pass, rt } from './common.js';
import { Lens, pieces } from './lens.js';
import { Smear } from './smear.js';
// Adds up several moments to one picture, as film does while the shutter is open: whatever moves leaves its real trace, and moments seen from different points of a wide lens give real depth of field.
//   engine.shutter = new Shutter(16);      16 calls of engine.render() now make one picture; the canvas changes with the last of them
//   engine.shutter.open(n, dt, share)      before the first moment of a picture: how many moments, how long one picture lasts (for the eye that gets used to the light), and during what share of it the shutter is open (0.5: 180 degrees). The moments are taken to lie evenly in that time; between them everything is drawn out along its way (smear.js), so a quick pass leaves no separate ghosts. share 0: every moment stays as it is
//   engine.shutter.lens = { wide, focus }  how wide the lens is open and where it is sharp, in metres: lamps out of focus become discs and not a handful of dots, see lens.js. The camera then has to look through engine.shutter.pieces(n), one after the other. null: moments are added as they are
//   engine.shutter = null                  and dispose() it
// While it is set, render() hands every moment to add() and goes on to brightness, glare and development only with the last one. The light is averaged before it becomes a picture, so a lamp in motion draws a bright line.
// Leaves, hair and whatever is just appearing are drawn as dots, a different set of them in every frame (ign() in common.js), and a few frames later the eye sees half a leaf. A film picture has just its n moments for that: so the sets are chosen for them, and n moments show n even steps of it. As the frames come by themselves, 8 of them fall into five steps, and a grid of dots remains. -> the frame number for moment i of this picture; close to whole numbers, for whoever counts with them
const TURN = 5.588238 * (0.06711056 + 0.00583715) * 53, common = (a, b) => (b ? common(b, a % b) : a);
export function beat(i, n, picture) { let k = Math.max(1, Math.round(n * 0.618034)); while (common(k, n) > 1) k++; const from = picture % Math.max(1, Math.floor(64 / n)) * n, d = ((i * k % n) / n - TURN * i) % 1; return from + i + (d < -0.5 ? d + 1 : d > 0.5 ? d - 1 : d) / TURN; }
export class Shutter {
  constructor(n = 1) { this.lens = null; this.n = n; this.i = 0; this.frame = 0; this.dt = 1 / 60; this.share = 0.5; this.shift = 1; this.pMean = new Pass('in vec2 vUv; out vec4 o; uniform sampler2D tSum, tNew; uniform vec2 uK; void main() { vec3 c = min(max(textureLod(tNew, vUv, 0.0).rgb, vec3(0.0)), vec3(6.0e4)); if (uK.x < 1.0) c = mix(textureLod(tSum, vUv, 0.0).rgb * uK.y, c, uK.x); o = vec4(c, 1.0); }', { tSum: { value: null }, tNew: { value: null }, uK: { value: new THREE.Vector2(1, 1) } }, { name: 'shutter' }); }
  // Many moments smooth out edges and noise by themselves; with few of them each still leans on those before it.
  get raw() { return this.n >= 8; }
  get beat() { return beat(this.i, this.n, this.frame); }
  open(n = this.n, dt = this.dt, share = this.share) { this.n = Math.max(1, n); this.i = 0; this.dt = dt; this.share = share; }
  // Where to look through the lens, for each of n moments: [{ t, x, y }]
  pieces(n = this.n) { return this.cut?.length === n ? this.cut : this.cut = pieces(n); }
  // Builds the shaders for a wide lens and for quick passes beforehand, while nobody looks.
  ready(engine) { return Promise.all([(this.glass ??= new Lens(engine)).ready(), engine.g && (this.smear ??= new Smear(engine)).ready()]); }
  // shift: how much brighter the numbers of this moment are than those of the one before (the engine changes its unit when the light changes). -> the finished picture, or null while more moments are missing
  add(r, now, shift = 1, engine = null) {
    const i = this.i++, wide = this.lens && this.cut?.length === this.n && engine ? this.lens : null, piece = wide && this.cut[i], lens = this.raw ? wide : null; let raw = engine?.hdr;
    if (this.n > 1 && this.share > 0 && engine?.g) {
      const S = this.smear ??= new Smear(engine), step = this.share / this.n, p = this.from; // step: from one moment to the next, in pictures. The first moment has more behind it: the time while the shutter was closed
      S.look(r, now.width, now.height, i ? 1 : step / (1 - this.share + step), piece && p && !engine.first ? { x: piece.x - p.x, y: piece.y - p.y } : null, wide, this.n / 3); /* the camera goes round the opening of the lens, however few moments there are: that is no movement */ if (lens) raw = S.twin(r, raw); now = S.draw(r, now);
    } this.from = piece;
    if (lens) now = (this.glass ??= new Lens(engine)).draw(r, now, raw, lens, piece); this.shift = i ? this.shift * shift : shift; if (this.n < 2) { this.i = 0; this.frame++; return now; }
    if (!this.sum || this.sum[0].width !== now.width || this.sum[0].height !== now.height) { for (const t of this.sum ?? []) t.dispose(); this.sum = [0, 1].map(() => rt(now.width, now.height, { type: THREE.FloatType })); }
    const u = this.pMean.uniforms; u.tNew.value = now.texture; u.tSum.value = this.sum[(i + 1) & 1].texture; u.uK.value.set(1 / (i + 1), shift); this.pMean.render(r, this.sum[i & 1]); if (this.i < this.n) return null; this.i = 0; this.frame++; return this.sum[i & 1];
  }
  free() { for (const t of this.sum ?? []) t.dispose(); this.sum = null; this.glass?.free(); this.smear?.free(); }
  dispose() { this.free(); this.glass?.dispose(); this.smear?.dispose(); this.glass = this.smear = null; Pass.all?.delete?.(this.pMean); }
}
