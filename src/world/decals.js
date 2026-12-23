import * as THREE from 'three';
// One shared atlas for lettering and small graphics: street signs, licence plates, cable car numbers.
// decal('stop', 256, 256, (ctx, w, h) => {...}) draws once and returns the rectangle to pass to Mesher.use({ decal }).
const S = 4096, PAD = 8; let cv, cx, tex, x = PAD, y = PAD, row = 0; const seen = new Map();
export function decal(key, w, h, draw) {
  const old = seen.get(key); if (old) return old; if (!cv) { cv = document.createElement('canvas'); cv.width = cv.height = S; cx = cv.getContext('2d'); cx.clearRect(0, 0, S, S); }
  if (x + w + PAD > S) { x = PAD; y += row + PAD * 2; row = 0; } if (y + h + PAD > S) throw new Error('decal atlas is full at ' + key);
  cx.save(); cx.translate(x, y); cx.beginPath(); cx.rect(0, 0, w, h); cx.clip(); draw(cx, w, h); cx.restore();
  const d = { u0: x / S, u1: (x + w) / S, v0: 1 - (y + h) / S, v1: 1 - y / S, layer: 0 }; seen.set(key, d); x += w + PAD * 2; row = Math.max(row, h); if (tex) tex.needsUpdate = true; return d;
}
export function decalTexture() { if (!cv) { cv = document.createElement('canvas'); cv.width = cv.height = S; cx = cv.getContext('2d'); } if (!tex) { tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 16; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; } return tex; }
