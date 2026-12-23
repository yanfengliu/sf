// Alcatraz from the 1 m survey: heights, an adaptive mesh over them, and a picture of normals with a wide concavity term. Pure number work for a helper.
import * as THREE from 'three';
import { ISLAND } from './data.js';
import { flat } from '../../flat.js';

const { n: N, x0: X0, z0: Z0 } = ISLAND, RING = []; for (const r of [2, 5]) for (let i = 0; i < 6; i++) RING.push([Math.round(r * Math.cos(i * Math.PI / 3 + r)), Math.round(r * Math.sin(i * Math.PI / 3 + r))]);
export async function survey() {
  const raw = await fetch(new URL('./alcatraz.bin', import.meta.url)).then(r => new Response(r.body.pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()), b = new Uint8Array(raw), M = N * N, q = new Uint16Array(M), H = new Float32Array(M), T = N - 1;
  for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) { const z = b[k] | (b[M + k] << 8), d = (z >> 1) ^ -(z & 1); let p; if (i && j) { const a = q[k - 1], c = q[k - N], e = q[k - N - 1], g = a + c - e, lo = a < c ? a : c, hi = a < c ? c : a; p = g < lo ? lo : g > hi ? hi : g; } else p = i ? q[k - 1] : j ? q[k - N] : 0; q[k] = p + d; H[k] = q[k] * ISLAND.step + ISLAND.base; }
  const bits = b.subarray(2 * M), on = k => bits[k >> 3] & (1 << (k & 7)), id = new Int32Array(M).fill(-1), P = [], I = []; const vert = (x, y) => { const k = y * N + x; let i = id[k]; if (i < 0) { i = id[k] = P.length / 3; P.push(X0 + x, H[k], Z0 + y); } return i; };
  const walk = (ax, ay, bx, by, cx, cy) => { const mx = (ax + bx) >> 1, my = (ay + by) >> 1; if (Math.abs(ax - cx) + Math.abs(ay - cy) > 1 && on(my * N + mx)) { walk(cx, cy, ax, ay, mx, my); walk(bx, by, cx, cy, mx, my); } else if (Math.max(H[ay * N + ax], H[by * N + bx], H[cy * N + cx]) > -1.2) I.push(vert(ax, ay), vert(bx, by), vert(cx, cy)); }; walk(0, 0, T, T, T, 0); walk(T, T, 0, 0, 0, T);
  { const a = I[0] * 3, b2 = I[1] * 3, c = I[2] * 3, ny = (P[b2 + 2] - P[a + 2]) * (P[c] - P[a]) - (P[b2] - P[a]) * (P[c + 2] - P[a + 2]); if (ny < 0) for (let i = 0; i < I.length; i += 3) { const s = I[i]; I[i] = I[i + 1]; I[i + 1] = s; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setIndex(new THREE.BufferAttribute(P.length / 3 < 65536 ? Uint16Array.from(I) : Uint32Array.from(I), 1));
  const px = new Uint8Array(M * 4);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i, l = H[j * N + Math.max(0, i - 1)], r = H[j * N + Math.min(T, i + 1)], u = H[Math.max(0, j - 1) * N + i], d = H[Math.min(T, j + 1) * N + i], nx = (l - r) / 2, nz = (u - d) / 2, s = 1 / Math.hypot(nx, 1, nz); let m = 0; for (const [a, c] of RING) { const y = Math.max(0, Math.min(T, j + c)), x = Math.max(0, Math.min(T, i + a)); m += Math.max(0, H[y * N + x] - H[k] - 0.4) / Math.hypot(a, c); } px[k * 4] = Math.round((nx * s * 0.5 + 0.5) * 255); px[k * 4 + 1] = Math.round((nz * s * 0.5 + 0.5) * 255); px[k * 4 + 2] = Math.round(255 * Math.max(0.35, 1 - m * 0.095)); px[k * 4 + 3] = 255; }
  return { H, mesh: flat(g), px };
}
