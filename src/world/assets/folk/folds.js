// Folds in cloth. One tile holds four sets of soft ridges, running at right angles to 0, 45, 90 and 135 degrees. Layer 0: how steep the surface is along that direction,
// layer 1: its height. How strongly each set shows is decided per pixel from how much the cloth is squeezed along its direction.
import * as THREE from 'three';
export function folds(S = 256) {
  let q = 20260923; const R = () => { q = (Math.imul(q, 1664525) + 1013904223) | 0; return (q >>> 0) / 4294967296; }, out = new Uint8Array(S * S * 8), h = new Float32Array(S * S), g = new Float32Array(S * S);
  for (let d = 0; d < 4; d++) {
    h.fill(0); const a0 = d * Math.PI / 4, cut = .5 * S; // a stroke: a long ridge with a shallow valley on either side, slightly bent, fading out at both ends
    for (let i = 0; i < 150; i++) { const x0 = R() * S, y0 = R() * S, a = a0 + (R() - .5) * .55, c = Math.cos(a), s = Math.sin(a), w = S * (.022 + .034 * R() * R()), l = S * (.10 + .20 * R()), bend = (R() - .5) * 1.1 / l, k = (R() < .5 ? -1 : 1) * (.5 + R()) * w, e = Math.ceil(Math.min(cut, l * 2.1 + w * 3)); for (let y = -e; y <= e; y++) for (let x = -e; x <= e; x++) { const v = -x * s + y * c, m = v / l; if (m > 2 || m < -2) continue; const u = (x * c + y * s - bend * v * v) / w; if (u > 3.2 || u < -3.2) continue; h[((y0 + y) & (S - 1)) * S + ((x0 + x) & (S - 1))] += k * (1 - .9 * u * u) * Math.exp(-.5 * u * u - m * m); } }
    const c = Math.cos(a0), s = Math.sin(a0); let sq = 0, hq = 0; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const X = h[y * S + (x + 1 & S - 1)] - h[y * S + (x + S - 1 & S - 1)], Y = h[(y + 1 & S - 1) * S + x] - h[(y + S - 1 & S - 1) * S + x], v = (X * c + Y * s) / 2; g[y * S + x] = v; sq += v * v; hq += h[y * S + x] ** 2; }
    const ks = .7071 / Math.sqrt(sq / (S * S)), kh = .5 / Math.sqrt(hq / (S * S)), b = v => Math.max(0, Math.min(255, Math.round(127.5 + v * 127.5 / 2.6))); for (let i = 0; i < S * S; i++) { out[i * 4 + d] = b(g[i] * ks); out[(S * S + i) * 4 + d] = b(h[i] * kh); }
  }
  const t = new THREE.DataArrayTexture(out, S, S, 2); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
