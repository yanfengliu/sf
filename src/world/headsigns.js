// The signs of buses and trains: which lamps of a sign glow for every line and direction. Written by tools/bake/things/headsigns.mjs.
//   const signs = await headsigns();        signs.of('muni 30 1') → the number that goes into tint[0] of the vehicle (0: a dark sign)
// A surface of kind SCREEN (kit.js) shows them: uv runs over the pane from its lower left to its upper right corner. aux 0: the front sign, 160 x 16 lamps. aux 1: the number alone, 48 x 16, for the back.
import * as THREE from 'three';
import { load } from './load.js';
import { LUX } from '../engine/sky.js';
const blank = new THREE.DataTexture(new Uint8Array([0]), 1, 1, THREE.RedFormat); blank.needsUpdate = true;
export const LED = { value: blank };
export const LED_GLSL = /* glsl */`uniform sampler2D tLed;
// → share of the pixel that glows, and how brightly (it dims at night)
vec3 signLamps(vec2 uv, int n, float part) {
  bool back = part > 0.5; vec2 size = back ? vec2(48.0, 16.0) : vec2(160.0, 16.0), g = vec2(uv.x, 1.0 - uv.y) * size, dx = dFdx(g), dy = dFdy(g); float w = max(length(dx), length(dy)); ivec2 S = textureSize(tLed, 0); vec2 o = vec2(float(n % 8) * 160.0, float(n / 8) * 32.0 + (back ? 16.0 : 0.0));
  if (S.x < 8 || g.x < 0.0 || g.y < 0.0 || g.x >= size.x || g.y >= size.y) return vec3(0.0);
  float lamp = texelFetch(tLed, ivec2(o + g), 0).r, near = lamp * smoothstep(0.46, 0.46 - max(0.10, w), length(fract(g) - 0.5)); // each lamp is a dot …
  vec2 q = clamp(g, vec2(0.5 * max(w, 1.0)), size - 0.5 * max(w, 1.0)); float far = textureLod(tLed, (o + q) / vec2(S), clamp(log2(max(w, 1.0)), 0.0, 4.0)).r * 0.62; // … and from afar the letters are strokes
  return vec3(mix(near, far, smoothstep(0.30, 0.75, w)), mix(${(9000 * LUX).toFixed(3)}, ${(200 * LUX).toFixed(4)}, uNight), 0.0);
}`;
let asked = null;
export const headsigns = () => asked ??= load('headsigns.bin').then(([it]) => {
  const { w, h } = it, B = it.data.bits.array, px = new Uint8Array(w * h); for (let i = 0; i < px.length; i++) px[i] = B[i >> 3] >> (i & 7) & 1 ? 255 : 0;
  const t = new THREE.DataTexture(px, w, h, THREE.RedFormat); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true; LED.value = t; const at = new Map(it.ids.map((id, i) => [id, i])); return { ids: it.ids, of: id => at.get(id) ?? 0 };
});
