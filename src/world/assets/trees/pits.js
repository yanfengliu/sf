import * as THREE from 'three';
import { gMaterial } from '../../../engine/materials.js';

// Planting squares: the hole in the sidewalk that a street tree grows from. A thin sheet lies on the concrete and shows, by tracing the view ray below it,
// a sunken bed of soil, bark mulch, pavers or weeds with crisp concrete sides. Trees come from trees.bin: kind[2] = width x 50, kind[3] = direction of the curb.
const N = 4; // cells along a side, enough to follow a sidewalk that bends at a driveway
export function plantingSquares(engine, item, groundAt) {
  const P = item.data.at.array, K = item.data.kind.array, Q = item.data.seed.array, B = item.hero, pos = [], uv = [], dat = [], idx = []; let count = 0;
  for (let i = 0; i < item.data.seed.array.length; i++) {
    const s = K[i * 4 + 2] / 50, dir = K[i * 4 + 3]; if (!s || !dir) continue; const x = P[i * 2], z = P[i * 2 + 1]; if (x < B[0] || x > B[2] || z < B[1] || z > B[3]) continue; const a = (dir - 1) / 254 * Math.PI, c = Math.cos(a), q = Math.sin(a), seed = Q[i] / 65536, along = Math.min(1.5, Math.max(0.75, s)) * (1 + 0.35 * (seed * 7 % 1)), wide = Math.min(1.25, Math.max(0.7, s)), y0 = groundAt(x, z); if (y0 == null) continue;
    const base = pos.length / 3, hs = []; for (let j = 0; j <= N; j++) for (let k = 0; k <= N; k++) { const u = (k / N - 0.5) * along, v = (j / N - 0.5) * wide, px = x + c * u - q * v, pz = z + q * u + c * v; hs.push(groundAt(px, pz) ?? y0); pos.push(px, 0, pz); uv.push(u, v); dat.push(along / 2, wide / 2, seed, a); }
    if (Math.max(...hs) - Math.min(...hs) > 0.45 * Math.max(along, wide)) { pos.length = base * 3; uv.length = base * 2; dat.length = base * 4; continue; } hs.forEach((h, k) => { pos[(base + k) * 3 + 1] = h + 0.006; }); for (let j = 0; j < N; j++) for (let k = 0; k < N; k++) { const o = base + j * (N + 1) + k; idx.push(o, o + N + 1, o + 1, o + 1, o + N + 1, o + N + 2); } count++;
  }
  if (!count) return { count, meshes: [] }; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aD', new THREE.Float32BufferAttribute(dat, 4)); g.setIndex(idx); g.computeVertexNormals();
  const m = gMaterial({ name: 'tree-pit', vert: 'in vec3 position, normal; in vec2 uv; in vec4 aD; out vec2 vQ; flat out vec4 vD; void main() { vQ = uv; vD = aD; emit(position, position, normal); }', frag: /* glsl */`
    in vec2 vQ; flat in vec4 vD;
    // Soil surface in metres below the sidewalk: mounded at the trunk, sunk and uneven towards the edge.
    float bed(vec2 q) { float r = length(q); return mix(0.045 + 0.03 * vD.z, 0.004, exp(-r * r * 9.0)) - 0.016 * (vnoise(q * 7.0 + vD.z * 90.0) - 0.5) - 0.012 * (vnoise(q * 23.0 + vD.z * 40.0) - 0.5); }
    void main() {
      vec3 N = normalize(vN); vec2 cs = vec2(cos(vD.w), sin(vD.w)), h = vD.xy, q = vQ; vec3 X = normalize(vec3(cs.x, 0.0, cs.y) - N * dot(N, vec3(cs.x, 0.0, cs.y))), Z = cross(X, N), V = normalize(vWorld - uCam); vec3 v = vec3(dot(V, X), dot(V, N), dot(V, Z)); float px = max(length(dFdx(vQ)), length(dFdy(vQ))), side = 0.0, d = 0.0;
      if (v.y > -0.02) discard; vec2 k = v.xz / -v.y; float edge = 0.0; vec2 rim = (h - abs(q)) / max(vec2(px), vec2(1e-4)); // k: sideways travel for every metre down
      { float t = 0.0; for (int i = 0; i < 7; i++) t = mix(t, bed(q + k * t), 0.8); vec2 e = (h - q * sign(k)) / (abs(k) + 1e-5); float w = min(e.x, e.y); if (w < t) { t = w; side = e.x < e.y ? 1.0 : 2.0; } d = t; }
      vec2 p = q + k * d; float kind = fract(vD.z * 13.0), fine = sat(1.4 - px * 260.0), mid = sat(1.5 - px * 60.0); vec3 c, n = N;
      if (side > 0.5) { c = vec3(0.30, 0.285, 0.26) * (0.72 + 0.3 * vnoise(vec2(p.x + p.y, d) * 60.0)) * mix(1.0, 0.55, sat(d * 14.0)); n = side < 1.5 ? -X * sign(k.x) : -Z * sign(k.y); }
      else {
        float a = vnoise(p * 9.0 + vD.z * 70.0), b = mix(0.5, vnoise(p * 46.0 + vD.z * 30.0), mid), g = mix(0.5, vnoise(p * 170.0), fine), e = 0.012; c = mix(vec3(0.075, 0.058, 0.042), vec3(0.17, 0.142, 0.108), sat(a * 0.7 + b * 0.5 - 0.1)) * (0.72 + 0.56 * g);
        if (kind < 0.34) { vec2 r = p * 34.0, id = floor(r); float chip = hash12(id + 7.0); vec2 f = fract(r) - 0.5; float an = chip * 6.28; f = vec2(f.x * cos(an) - f.y * sin(an), f.x * sin(an) + f.y * cos(an)); float in_ = smoothstep(0.42, 0.3, abs(f.x)) * smoothstep(0.24, 0.14, abs(f.y)) * mid; c = mix(c, mix(vec3(0.13, 0.075, 0.045), vec3(0.24, 0.165, 0.11), chip), in_ * 0.85); } // bark mulch
        float leaf = vnoise(p * 21.0 + 31.0 + vD.z * 11.0), dry = smoothstep(0.70, 0.76, leaf) * smoothstep(0.35, 0.75, vnoise(p * 3.1 + vD.z * 20.0) + 0.22 * length(p / h)); c = mix(c, mix(vec3(0.23, 0.15, 0.075), vec3(0.30, 0.235, 0.12), hash12(floor(p * 21.0))), dry * 0.8 * mix(0.5, 1.0, mid)); // fallen leaves collect at the edges
        if (kind > 0.62) { float w = smoothstep(0.52, 0.66, vnoise(p * 5.3 + vD.z * 50.0) + 0.16 * (b - 0.5)) * smoothstep(0.12, 0.3, length(p)); c = mix(c, mix(vec3(0.052, 0.078, 0.026), vec3(0.115, 0.145, 0.055), g) * (0.6 + 0.7 * b), w * 0.9); } // weeds
        float h0 = bed(p); n = normalize(N + (X * (bed(p + vec2(e, 0)) - h0) + Z * (bed(p + vec2(0, e)) - h0)) / e * 1.4 + (vec3(g, 0.0, b) - 0.5) * 0.35 * fine);
      }
      vec3 L = vec3(dot(uSunDir, X), dot(uSunDir, N), dot(uSunDir, Z)); if (L.y > 0.0) { vec2 o = abs(p + L.xz / L.y * d) - h; float s = smoothstep(-0.004, 0.012, max(o.x, o.y)); c *= mix(1.0, 0.30, s * (side > 0.5 ? 0.6 : 1.0)); } // shade of the sidewalk's edge
      float lip = 1.0 - sat(min(rim.x, rim.y) * 0.5); c = mix(c, vec3(0.16, 0.15, 0.135), lip * 0.6);
      writeG(c, n, 0.95, 0.0, 0.0, 0.0, mix(1.0, 0.55, sat(d * 12.0)) * (side > 0.5 ? 0.8 : 1.0));
    }` });
  const o = new THREE.Mesh(g, m.main); o.frustumCulled = false; o.matrixAutoUpdate = false; engine.opaque.add(o); return { count, meshes: [o] };
}
