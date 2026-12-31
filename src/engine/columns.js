// What stands above the bay after dark, made ready to be mirrored in it (see `standing` in sea.js).
// Waves draw every lamp out into a column of light towards the viewer: faces of all tilts are there to show it, while sideways it hardly spreads. So a spot of water has to add up everything above it.
// This pass averages the last picture over blocks two pixels wide and eight high, so that not one lamp slips through between two samples.
//   stand: the light that comes from a block. Solid things count in full, in front of the sky only what outshines it.
// A lamp is drawn as a spot of light without a depth of its own; how far away it is stands in the fourth number of the last frame (light over distance). Its light is taken from that frame too: the kept picture has rounded off the peaks of small bright spots.
//   reach: how much of the block is solid; then, weighted by brightness, 64 over the distance, the weights, and the square of 64 over the distance. From these sea.js can tell a lamp on a bridge from a town far behind it, though both share a block.
import * as THREE from 'three';
import { Pass, rt } from './common.js';
import { VIEW, GBUF } from './renderer.js';

export class Columns {
  constructor(engine) {
    this.engine = engine; this.w = this.h = 0; this.fit = engine.pLight.uniforms.uFit; // the part of the target the picture fills
    this.pass = new Pass(VIEW + GBUF + /* glsl */`
      layout(location = 0) out vec4 o; layout(location = 1) out vec4 q; uniform sampler2D tPrev, tLast, tEnv; uniform mat4 uReproj; uniform float uShift; uniform vec3 uSun;
      void main() {
        ivec2 at = ivec2(gl_FragCoord.xy) * ivec2(2, 8), hi = ivec2(uRes) - 1; if (at.x > hi.x || at.y > hi.y) { o = q = vec4(0.0); return; } vec3 sum = vec3(0.0); vec4 far = vec4(0.0); float near;
        vec3 mid = normalize(rayAt((vec2(at) + vec2(1.0, 4.0)) / uRes)), sky = textureLod(tEnv, vec2(atan(mid.z, mid.x) / (2.0 * PI), asin(clamp(mid.y, -1.0, 1.0)) / PI + 0.5), 1.0).rgb * 2.0; bool bare = dot(mid, uSun) < 0.9997; vec3 sea = textureLod(tEnv, vec2(atan(mid.z, mid.x) / (2.0 * PI), 0.51), 1.0).rgb * 0.6; // sea: about what the water itself shows
        for (int j = 0; j < 4; j++) { ivec2 p = min(at + ivec2(j & 1, 2 * j + (j >> 1)), hi); vec2 uv = (vec2(at) + vec2(1.0, float(2 * j) + 1.0)) / uRes; float d = texelFetch(tDepth, p, 0).r;
          if (d > 0.0) { uvec4 g = texelFetch(tG, p, 0); vec2 h = uv - unpackHalf2x16(g.z); vec4 l = textureLod(tLast, h, 0.0); bool wet = (g.x >> 24) == 5u; if (wet && l.a <= 0.0) continue; // of the water itself nothing, but what hangs before it counts: the lamps of bridges and ships, seen from above
            vec3 own = wet ? sea : vec3(0.0), c = max((l.a > 0.0 ? l.rgb : textureLod(tPrev, h, 0.0).rgb) * uShift - own, vec3(0.0)); float w = min(lum(c), 20.0) + (wet ? 0.0 : 0.01); sum += c; near = 64.0 * min(max(1.0 / linZ(d), l.a / max(lum(max(l.rgb - own, vec3(0.0))), 1e-6)), 0.5); far += vec4(wet ? 0.0 : 1.0, w * near, w, w * near * near); }
          else if (bare) { vec4 q = uReproj * vec4(rayAt(uv - uProj.zw * 0.5), 0.0); vec2 h = q.xy / q.w * 0.5 + 0.5; vec4 l = textureLod(tLast, h, 0.0); vec3 c = max((l.a > 0.0 ? l.rgb : textureLod(tPrev, h, 0.0).rgb) * uShift - sky, vec3(0.0)); sum += c; if (l.a > 0.0) { float w = min(lum(c), 20.0); near = 64.0 * min(l.a / max(lum(l.rgb), 1e-6), 0.5); far += vec4(0.0, w * near, w, w * near * near); } } }
        o = vec4(min(sum * 0.25, vec3(6.0e3)), 1.0); q = far * 0.25;
      }`, { ...engine.view, ...engine.g, tPrev: { value: null }, tLast: { value: null }, tEnv: { value: engine.sky.env.texture }, uReproj: engine.pTAA.uniforms.uReproj, uShift: engine.shift, uSun: engine.skyU.uSun }, { name: 'columns' });
  }
  render(r, prev) {
    const e = this.engine, w = Math.ceil(e.w / 128) * 64, h = Math.ceil(e.h / 256) * 32; // sizes that halve evenly five times: with an odd number of rows the smaller copies leave whole rows out, and every lamp in them
    if (w !== this.w || h !== this.h) { this.out?.dispose(); this.out = rt(w, h, { mips: true, count: 2 }); for (const t of this.out.textures) t.anisotropy = 16; this.w = w; this.h = h; }
    this.fit.value.set(e.w / 2 / w, e.h / 8 / h); this.pass.uniforms.tPrev.value = prev; this.pass.uniforms.tLast.value = e.hdr.texture; this.pass.render(r, this.out);
  }
}
