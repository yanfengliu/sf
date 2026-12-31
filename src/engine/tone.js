import * as THREE from 'three';
import { Pass, linked, rt } from './common.js';
import { GBUF } from './renderer.js';

// The colour of the light in a picture, for an eye that gets used to it. In a room with lamps a white wall is white after a minute, and in the last light of the evening the same eye takes blue for white; a camera that only knows the hour turns the one orange and the other ultramarine.
// The picture knows more than a camera does: what colour each surface has. Whatever is left when that is divided out is the light itself, so a lawn is no green light and a petal no pink one. Sky, water, glass and metal do not count, leaves hardly, for light comes through them.
//   tone.measure(r, picture, now)  after a picture is finished. now: wait for the answer; otherwise it comes with one of the next pictures
//   tone.light                     { rg, bg, all }: logarithm (base 2) of red and blue against green, and how much of the picture had something to say
const SIDE = 64;
export class Tone {
  constructor(engine) {
    this.e = engine; this.light = { rg: 0, bg: 0, all: 0 }; this.to = rt(SIDE, SIDE, { mips: true }); this.one = rt(1, 1, { type: THREE.FloatType, filter: THREE.NearestFilter }); this.px = new Float32Array(4);
    this.pass = new Pass(GBUF + `in vec2 vUv; out vec4 o; uniform sampler2D tIn, tExp; uniform highp sampler2D tDepth; uniform vec2 uDz; void main() {
      o = vec4(0.0); ivec2 p = ivec2(vUv * vec2(textureSize(tG, 0))); float d = texelFetch(tDepth, p, 0).r; if (d <= 0.0) return; uvec4 q = texelFetch(tG, p, 0); int flag = int(q.x >> 24); if (flag == 2 || flag == 5 || (flag != 1 && gB(q).w > 0.5)) return;
      vec3 a = gA(q).rgb; a *= a; vec3 c = max(textureLod(tIn, vUv, 0.0).rgb, vec3(0.0)), e = c / max(a, vec3(1e-3)); vec2 m = vUv - vec2(0.5, 0.45); float Z = uDz.x / (d + uDz.y), mean = exp2(texelFetch(tExp, ivec2(0), 0).r);
      float w = exp(-dot(m, m) * 3.0) * exp(-Z / 600.0) /* far away it is the haze that has the colour */ * smoothstep(0.01, 0.05, min(a.r, min(a.g, a.b))) * smoothstep(0.02, 0.4, lum(c) / mean) * (flag == 1 ? 0.12 : 1.0); if (w <= 0.0) return;
      o = vec4(clamp(log2(max(e.r, 1e-7) / max(e.g, 1e-7)), -4.0, 4.0) * w, clamp(log2(max(e.b, 1e-7) / max(e.g, 1e-7)), -4.0, 4.0) * w, w, 1.0); }`, { ...engine.g, tDepth: engine.view.tDepth, uDz: engine.view.uDz, tIn: { value: null }, tExp: { value: null } }, { name: 'tone' });
    this.sum = new Pass(`out vec4 o; uniform sampler2D tIn; void main() { o = textureLod(tIn, vec2(0.5), ${Math.log2(SIDE)}.0); }`, { tIn: { value: this.to.texture } }, { name: 'tone-sum' });
  }
  ready() { return linked(this.e.r, this.pass, this.sum); }
  measure(r, picture, now) {
    if (!now && (this.busy || ++this.count % 6)) return; this.count = 0; const u = this.pass.uniforms; u.tIn.value = picture.texture; u.tExp.value = this.e.exp[this.e.eye].texture; this.pass.render(r, this.to); this.sum.render(r, this.one);
    const take = ([rg, bg, all]) => { this.light = { rg: rg / Math.max(all, 1e-6), bg: bg / Math.max(all, 1e-6), all }; }; if (now) { r.readRenderTargetPixels(this.one, 0, 0, 1, 1, this.px); take(this.px); return; }
    this.busy = true; r.readRenderTargetPixelsAsync(this.one, 0, 0, 1, 1, this.px).then(take, () => {}).finally(() => { this.busy = false; });
  }
  count = 0;
  dispose() { this.to.dispose(); this.one.dispose(); for (const p of [this.pass, this.sum]) { Pass.all.delete(p); p.material.dispose(); } }
}
