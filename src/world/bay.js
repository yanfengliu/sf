import * as THREE from 'three';
import { gMaterial } from '../engine/materials.js';
import { Tiles } from '../engine/batch.js';
import { naip, NAIP, buildCity } from './city.js';
import { SEA } from './water.js';

// The shores around the bay, from Mount Tamalpais to the Oakland hills: surveyed ground in one adaptive mesh, houses from their outlines, colour from aerial photos.
// Beyond 8 km everything sinks with the curve of the earth, by the same amount as the water in front of it (src/world/water.js).
const material = () => gMaterial({ name: 'bay', uniforms: { ...naip }, vert: /* glsl */`in vec4 pos; in vec4 nrm;
  void main() { vec3 p = vec3(pos.x * 8.0 - 32768.0, pos.y / 20.0, pos.z * 8.0 - 32768.0); float r = max(distance(p.xz, uCam.xz) - 8000.0, 0.0); p.y -= r * r / 1.46e7; emit(p, p, normalize(nrm.xyz)); }`, frag: /* glsl */`${NAIP}
  void main() { vec3 n = normalize(vN), c = aerialPhotoG(vWorld.xz, dFdx(vWorld.xz), dFdy(vWorld.xz));
    float wet = 1.0 - smoothstep(0.2, 1.5, vWorld.y - ${SEA.toFixed(2)}), steep = 1.0 - n.y; c = mix(c, vec3(0.10, 0.092, 0.078), wet * 0.75); c = mix(c, vec3(0.20, 0.17, 0.13) * (0.8 + 0.4 * vnoise(vWorld.xz * 0.09 + vWorld.y * 0.21)), sat(steep * 2.6 - 0.75) * 0.6); // tide line, and bare rock where the bluffs are too steep for the photo to show
    writeG(c, n, 0.95, 0.0, 0.0, 0.0, 1.0); }` });

export class Bay {
  constructor(engine, items) {
    const g = this.ground = items.find(i => i.name === 'ground'), geo = new THREE.BufferGeometry(); geo.setAttribute('pos', new THREE.BufferAttribute(g.data.pos.array, 4)); geo.setAttribute('nrm', new THREE.BufferAttribute(g.data.nrm.array, 4, true)); geo.setIndex(new THREE.BufferAttribute(g.data.index.array, 1));
    this.tiles = new Tiles(engine, material(), { geo, start: Uint32Array.from(g.start), count: Uint32Array.from(g.count) }, Float32Array.from(g.ball), { name: 'bay' }); buildCity(engine, items.filter(i => i.name === 'houses')); this.cells = null;
  }
  // Ground height, from the drawn triangles themselves. Null over the city and over water.
  at(x, z) {
    const P = this.ground.data.pos.array, I = this.ground.data.index.array, K = 256; // cells of 256 m
    if (!this.cells) { const n = 256, c = this.cells = Array.from({ length: n * n }, () => null); for (let t = 0; t < I.length; t += 3) { const a = I[t] * 4, b = I[t + 1] * 4, d = I[t + 2] * 4, x0 = Math.min(P[a], P[b], P[d]) >> 5, x1 = Math.max(P[a], P[b], P[d]) >> 5, z0 = Math.min(P[a + 2], P[b + 2], P[d + 2]) >> 5, z1 = Math.max(P[a + 2], P[b + 2], P[d + 2]) >> 5; for (let j = z0; j <= Math.min(255, z1); j++) for (let i = x0; i <= Math.min(255, x1); i++) (c[j * n + i] ??= []).push(t); } }
    const u = (x + 32768) / 8, v = (z + 32768) / 8, list = u < 0 || v < 0 ? null : this.cells[Math.floor(v / 32) * 256 + Math.floor(u / 32)]; void K; if (!list) return null; let best = null;
    for (const t of list) { const a = I[t] * 4, b = I[t + 1] * 4, d = I[t + 2] * 4, ax = P[a], az = P[a + 2], ux = P[b] - ax, uz = P[b + 2] - az, vx = P[d] - ax, vz = P[d + 2] - az, q = ux * vz - vx * uz; if (!q) continue; const px = u - ax, pz = v - az, s = (px * vz - vx * pz) / q, w = (ux * pz - px * uz) / q; if (s < -1e-6 || w < -1e-6 || s + w > 1.000001) continue; const y = (P[a + 1] + (P[b + 1] - P[a + 1]) * s + (P[d + 1] - P[a + 1]) * w) / 20; if (best == null || y > best) best = y; }
    return best;
  }
}
