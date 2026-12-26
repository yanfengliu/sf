import * as THREE from 'three';
import { Pass, rt } from './common.js';
// Adds up several moments to one picture, as film does while the shutter is open: whatever moves leaves its real trace, and moments seen from different points of a wide lens give real depth of field.
//   engine.shutter = new Shutter(16);      16 calls of engine.render() now make one picture; the canvas changes with the last of them
//   engine.shutter.open(n, dt)             before the first moment of a picture: how many moments, how long one picture lasts (for the eye that gets used to the light)
//   engine.shutter = null                  and dispose() it
// While it is set, render() hands every moment to add() and goes on to brightness, glare and development only with the last one. The light is averaged before it becomes a picture, so a lamp in motion draws a bright line.
export class Shutter {
  constructor(n = 1) { this.n = n; this.i = 0; this.frame = 0; this.dt = 1 / 60; this.shift = 1; this.pMean = new Pass('in vec2 vUv; out vec4 o; uniform sampler2D tSum, tNew; uniform vec2 uK; void main() { vec3 c = min(max(textureLod(tNew, vUv, 0.0).rgb, vec3(0.0)), vec3(6.0e4)); if (uK.x < 1.0) c = mix(textureLod(tSum, vUv, 0.0).rgb * uK.y, c, uK.x); o = vec4(c, 1.0); }', { tSum: { value: null }, tNew: { value: null }, uK: { value: new THREE.Vector2(1, 1) } }, { name: 'shutter' }); }
  // Many moments smooth out edges and noise by themselves; with few of them each still leans on those before it.
  get raw() { return this.n >= 8; }
  open(n = this.n, dt = this.dt) { this.n = Math.max(1, n); this.i = 0; this.dt = dt; }
  // shift: how much brighter the numbers of this moment are than those of the one before (the engine changes its unit when the light changes). -> the finished picture, or null while more moments are missing
  add(r, now, shift = 1) {
    const i = this.i++; this.shift = i ? this.shift * shift : shift; if (this.n < 2) { this.i = 0; this.frame++; return now; }
    if (!this.sum || this.sum[0].width !== now.width || this.sum[0].height !== now.height) { this.free(); this.sum = [0, 1].map(() => rt(now.width, now.height, { type: THREE.FloatType })); }
    const u = this.pMean.uniforms; u.tNew.value = now.texture; u.tSum.value = this.sum[(i + 1) & 1].texture; u.uK.value.set(1 / (i + 1), shift); this.pMean.render(r, this.sum[i & 1]); if (this.i < this.n) return null; this.i = 0; this.frame++; return this.sum[i & 1];
  }
  free() { for (const t of this.sum ?? []) t.dispose(); this.sum = null; }
  dispose() { this.free(); Pass.all?.delete?.(this.pMean); }
}
