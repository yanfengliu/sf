import * as THREE from 'three';
import { STY } from './styles.js';
import { structure } from './material.js';
export { numbers } from './clock.numbers.js';

// Clock hands that follow the time of the city. They cost one small buffer, rewritten once a minute.
export function clock(ctx, name, faces, col = 0x23231f, feature = 0) {
  const n = faces.length * 4, P = new Float32Array(n * 6 * 3), N = new Int8Array(n * 6 * 4), U = new Float32Array(n * 6 * 2), C = new Uint8Array(n * 6 * 4), S = new Uint8Array(n * 6 * 4), I = new Uint16Array(n * 12), g = new THREE.BufferGeometry(); for (let i = 0; i < n; i++) I.set([0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5].map(k => k + i * 6), i * 12);
  for (let i = 0; i < n * 6; i++) { C.set([col >> 16, (col >> 8) & 255, col & 255, 120], i * 4); S.set([STY.dark, 0, 0, 0], i * 4); } g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setAttribute('aCol', new THREE.BufferAttribute(C, 4, true)); g.setAttribute('aTag', new THREE.BufferAttribute(S, 4)); g.setIndex(new THREE.BufferAttribute(I, 1)); let last = -1;
  const set = t => { let k = 0; for (const q of faces) { const c = Math.cos(q.r ?? 0), s = Math.sin(q.r ?? 0), w = (x, z) => [q.o[0] + q.x1[0] * x + q.z1[0] * z, q.o[2] + q.x1[2] * x + q.z1[2] * z], put = (x, y, d) => { const X = q.x + x, Z = q.z + d, p = w(X * c + Z * s, -X * s + Z * c); P[k * 3] = p[0]; P[k * 3 + 1] = q.o[1] + q.y + y; P[k * 3 + 2] = p[1]; N.set([Math.round((q.x1[0] * s + q.z1[0] * c) * 127), 0, Math.round((q.x1[2] * s + q.z1[2] * c) * 127), 127], k * 4); k++; };
      for (const [a, L, wd, d] of [[t / 12 * Math.PI * 2, q.hour, q.w * 1.35, 0], [(t % 1) * Math.PI * 2, q.minute, q.w, 0.05]]) for (const [l, tail] of [[L, 0], [-L * 0.24, 1]]) { const sa = Math.sin(a), ca = Math.cos(a), at = (r, e) => put(r * sa + e * ca, r * ca - e * sa, d), sg = tail ? -1 : 1; for (const [r, e] of [[0, -wd * 0.5 * sg], [0, wd * 0.5 * sg], [l * 0.62, wd * (tail ? 0.5 : 0.62) * sg], [l * (tail ? 1 : 0.9), wd * (tail ? 0.45 : 0.26) * sg], [l, tail ? -wd * 0.45 * sg : 0], [l * 0.62, -wd * (tail ? 0.5 : 0.62) * sg]]) at(r, e); } } };
  set(10.4); g.computeBoundingSphere(); g.boundingSphere.radius += 2; const m = ctx.put(name, g, { shadow: false, mat: structure(), feature }); ctx.e.sets.push({ main() { const t = Math.floor((globalThis.sf?.time ?? 10.4) * 60) / 60; if (t === last) return; last = t; set(t % 12); g.attributes.position.needsUpdate = true; }, shadow() {} }); return m;
}
