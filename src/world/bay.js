import * as THREE from 'three';
import { gMaterial } from '../engine/materials.js';
import { Tiles, turns } from '../engine/batch.js';
import { trickle } from '../engine/trickle.js';
import { load } from './load.js';
import { CRAG, naip, NAIP, shoreHouses, cityMaterial } from './city.js';
import { SEA } from './water.js';

// The shores around the bay, from Mount Tamalpais to the Oakland hills: surveyed ground in one adaptive mesh, houses from their outlines, colour from aerial photos.
// Beyond 8 km everything sinks with the curve of the earth, by the same amount as the water in front of it (src/world/water.js).
const material = south => gMaterial({ name: 'bay', uniforms: { ...naip, ...south }, vert: /* glsl */`in vec4 pos; in vec4 nrm;
  void main() { vec3 p = vec3(pos.x * 8.0 - 32768.0, pos.y / 20.0, pos.z * 8.0 - 32768.0); float r = max(distance(p.xz, uCam.xz) - 8000.0, 0.0); p.y -= r * r / 1.46e7; emit(p, p, normalize(nrm.xyz)); }`, frag: /* glsl */`${NAIP} ${CRAG}
  uniform sampler2D tSouth; uniform float uSouth;
  void main() { vec2 wx = dFdx(vWorld.xz), wy = dFdy(vWorld.xz); vec3 n = normalize(vN), c = earthy(aerialPhotoG(vWorld.xz, wx, wy)), V = normalize(uCam - vWorld);
    // Towns: a pixel of the photo is the mean of roofs, streets and trees. From above they are told apart by their size; from across the water one looks at the crowns that stand before the houses, and little of the pale ground is seen.
    float l = lum(c), town = smoothstep(0.075, 0.13, l) * smoothstep(0.55, 0.20, abs(c.r - c.b) / max(l, 0.01)) * smoothstep(0.30, 0.12, 1.0 - n.y), px = max(length(wx), length(wy)), crowns = mix(0.34, 0.80, smoothstep(0.30, 0.02, V.y)); vec2 p = vWorld.xz;
    float a = vnoise(p / 23.0) * 0.6 + vnoise(p / 9.0 + 7.0) * 0.4, b = vnoise(p / 260.0 + 3.0), see = sat(1.5 - px / 14.0), leaf = mix(crowns, smoothstep(1.06 - crowns, 0.94 - crowns, a * 1.25 - 0.10), see) * (0.70 + 0.60 * b); vec3 roof = c * (0.80 + 0.55 * see * (vnoise(p / 14.0 + 40.0) - 0.5));
    c = mix(scrub(c, p, px), mix(roof, vec3(0.040, 0.050, 0.026), sat(leaf)), town);
    // Between the surveyed street and the distant hills, use the same
    // colours as the city and feather into the coarser survey at the rim.
    vec2 q = p - vec2(-7700.0, 11760.0);
    if (uSouth > 0.0 && q.x > 0.0 && q.x < 10400.0 && q.y >= 0.0 && q.y < 540.0) {
      const vec2 size = vec2(10400.0, -540.0);
      vec3 land = textureGrad(tSouth, q / size + vec2(0, 1), wx / size, wy / size).rgb;
      float k = smoothstep(0.0, 150.0, min(min(q.x, 10400.0 - q.x), 540.0 - q.y));
      // This strip already carries the yard colours and the street widths.
      vec3 detail = land * (1.0 + (vnoise(p * 1.2) - 0.5) * 0.22 * sat(1.0 - px));
      c = mix(c, detail, uSouth * k);
    }
    float wet = 1.0 - smoothstep(0.2, 1.5, vWorld.y - ${SEA.toFixed(2)}), steep = 1.0 - n.y; c = mix(c, vec3(0.10, 0.092, 0.078), wet * 0.75); c = mix(c, vec3(0.20, 0.17, 0.13) * (0.8 + 0.4 * vnoise(vWorld.xz * 0.09 + vWorld.y * 0.21)), sat(steep * 2.6 - 0.75) * 0.6); // tide line, and bare rock where the bluffs are too steep for the photo to show
    writeG(c, n, 0.95, 0.0, 0.0, 0.0, 1.0); }` });

export class Bay {
  // what the `bay` job of load.worker.js returns
  constructor(engine, { ground: g, houses, peninsula }) {
    this.engine = engine;
    this.peninsula = peninsula;
    this.ground = g; const geo = new THREE.BufferGeometry(); geo.setAttribute('pos', new THREE.BufferAttribute(g.pos, 4)); geo.setAttribute('nrm', new THREE.BufferAttribute(g.nrm, 4, true)); geo.setIndex(new THREE.BufferAttribute(g.index, 1));
    this.edge = { tSouth: { value: null }, uSouth: { value: 0 } };
    this.tiles = new Tiles(engine, material(this.edge), { geo, start: g.start, count: g.count }, g.ball, { name: 'bay' }); shoreHouses(engine, houses); this.cells = null;
  }
  // The hills behind Daly City are never in the opening view on Hyde.
  // Fetch the outlines with the southern houses and stream their buffers.
  horizon(eye, settle = false) {
    if (this.arrived && this.edge.uSouth.value < 1) this.edge.uSouth.value = settle ? 1 : Math.min(1, (performance.now() - this.arrived) / 950);
    if (!this.peninsula || this.pending && (!settle || !this.sending) || eye.z < 3600 && eye.y <= 150) return;
    const upload = trickle(this.engine);
    if (!this.pending) this.pending = this.buildHorizon(upload).catch(e => {
      console.error('[sf] houses beyond the city', e);
    });
    if (settle) return this.finishHorizon(upload);
  }
  async finishHorizon(upload) {
    // In a still view there may be no frames to advance the upload.
    while (this.sending) { upload.flush(); await new Promise(ok => setTimeout(ok, 4)); }
    await this.pending;
    if (this.arrived) this.edge.uSouth.value = 1;
  }
  async buildHorizon(upload) {
    this.sending = true;
    try {
      const h = await load('peninsula.bin', 'peninsula');
      if (h.cover) {
        const photo = new THREE.Texture(h.cover);
        photo.flipY = false;
        photo.colorSpace = THREE.SRGBColorSpace;
        photo.anisotropy = 4;
        photo.needsUpdate = true;
        this.edge.tSouth.value = photo;
        this.arrived = performance.now();
      }
      const [p, points] = upload.buffer(h.P, { size: 4 });
      const [t, tags] = upload.buffer(h.T, { size: 4 });
      const [i, indices] = upload.buffer(h.I, { index: true });
      await Promise.all([points, tags, indices]);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('aPos', p); geo.setAttribute('aTag', t); geo.setIndex(i);
      const tiles = this.hills = new Tiles(this.engine, cityMaterial(), { geo, start: h.start, count: h.count }, h.ball,
        { name: 'peninsula', blend: true, show: new Uint8Array(h.start.length) });
      await turns(this.engine).hurry(tiles.soft);
      for (let k = 0; k < tiles.n; k++) tiles.turn(k, true);
    } finally { this.sending = false; }
  }
  // Ground height, from the drawn triangles themselves. Null over the city and over water.
  at(x, z) {
    const P = this.ground.pos, I = this.ground.index; // cells of 256 m
    if (!this.cells) { const n = 256, c = this.cells = Array.from({ length: n * n }, () => null); for (let t = 0; t < I.length; t += 3) { const a = I[t] * 4, b = I[t + 1] * 4, d = I[t + 2] * 4, x0 = Math.min(P[a], P[b], P[d]) >> 5, x1 = Math.max(P[a], P[b], P[d]) >> 5, z0 = Math.min(P[a + 2], P[b + 2], P[d + 2]) >> 5, z1 = Math.max(P[a + 2], P[b + 2], P[d + 2]) >> 5; for (let j = z0; j <= Math.min(255, z1); j++) for (let i = x0; i <= Math.min(255, x1); i++) (c[j * n + i] ??= []).push(t); } }
    const u = (x + 32768) / 8, v = (z + 32768) / 8, list = u < 0 || v < 0 ? null : this.cells[Math.floor(v / 32) * 256 + Math.floor(u / 32)]; if (!list) return null; let best = null;
    for (const t of list) { const a = I[t] * 4, b = I[t + 1] * 4, d = I[t + 2] * 4, ax = P[a], az = P[a + 2], ux = P[b] - ax, uz = P[b + 2] - az, vx = P[d] - ax, vz = P[d + 2] - az, q = ux * vz - vx * uz; if (!q) continue; const px = u - ax, pz = v - az, s = (px * vz - vx * pz) / q, w = (ux * pz - px * uz) / q; if (s < -1e-6 || w < -1e-6 || s + w > 1.000001) continue; const y = (P[a + 1] + (P[b + 1] - P[a + 1]) * s + (P[d + 1] - P[a + 1]) * w) / 20; if (best == null || y > best) best = y; }
    return best;
  }
}
