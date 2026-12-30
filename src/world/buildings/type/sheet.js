import * as THREE from 'three'; import T from './metrics.js';
import { spend } from '../../../engine/batch.js';
// The drawn letters as a texture. Red: distance from the edge of the letter, for crisp shapes close up; green: how much of the texel it covers, averaged by the mipmaps for signs far away. Only the distance is stored (tools/bake/houses/type.mjs), the cover follows from it here.
let tex = null, done = null; export const letters = () => { if (!tex) { tex = Object.assign(new THREE.DataTexture(new Uint8Array([0, 0]), 1, 1, THREE.RGFormat, THREE.UnsignedByteType), { colorSpace: THREE.NoColorSpace, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 8, needsUpdate: true }); done = open(); } return tex; };
// Resolves when the letters are there; still captures and the first picture wait for it.
export const lettersReady = () => (letters(), done);
async function open() {
  try {
    const r = await fetch('/world/letters.avif'); if (!r.ok) throw new Error('letters.avif is missing: node tools/bake/houses/type.mjs');
    const b = await createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), w = b.width, h = b.height;
    let x;
    try {
      if (w !== T.W || h !== T.H) throw new Error('letters.avif and type/metrics.js are of different age: run tools/bake/houses/type.mjs');
      x = new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true });
      x.drawImage(b, 0, 0);
    } finally { b.close(); }
    const p = new Uint32Array(x.getImageData(0, 0, w, h).data.buffer), o = new Uint8Array(w * h * 2), cover = Uint8Array.from({ length: 256 }, (_, v) => Math.round(255 * Math.max(0, Math.min(1, (v - 128) / 127 * T.spread + 0.5)))); for (let i = 0; i < p.length; i++) { const v = p[i] & 255; o[i * 2] = v; o[i * 2 + 1] = cover[v]; }
    // The tiny placeholder may already be on the card. Only the final sheet can drop its pixels after upload.
    tex.dispose(); tex.image = { data: o, width: w, height: h }; spend(tex); tex.needsUpdate = true;
  } catch (e) { console.error('[sf] lettering:', e.message); }
}
// For shaders: how much of the pixel the letter at texel t covers. ft: texels per pixel, bold: how far the edge moves outward, in texels.
export const TYPE_GLSL = /* glsl */`uniform sampler2D tType; const vec2 TYPE_SIZE = vec2(${T.W}.0, ${T.H}.0);
vec2 typeAt(vec2 t, float ft, float bold) { vec2 s = textureLod(tType, t / TYPE_SIZE, max(0.0, log2(ft))).rg; float e = (textureLod(tType, t / TYPE_SIZE, max(0.0, log2(ft) - 0.5)).r * 255.0 - 128.0) / 127.0 * ${T.spread}.0 + bold; return vec2(mix(sat(e / max(ft, 0.35) + 0.5), sat(s.g * (1.0 + bold * 0.5)), smoothstep(1.6, 3.2, ft)), e); }
`;
