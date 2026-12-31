import * as THREE from 'three';
import { compiled } from '../../../engine/common.js';
import { gMaterial } from '../../../engine/materials.js';

// Planting squares: the hole in the sidewalk that a street tree grows from. A thin sheet lies on the concrete and shows, by tracing the view ray below it,
// a sunken bed of soil, bark mulch, pavers or weeds with crisp concrete sides. Trees come from trees.bin: kind[2] = width x 50, kind[3] = direction of the curb.
const N = 6; // cells along a side, enough to follow a sidewalk that bends at a driveway
// Tree number i, if it stands in a square: where, its axes along the kerb (c, q) and how large it is.
function squareOf(P, K, Q, B, i) {
  const s = K[i * 4 + 2] / 50, dir = K[i * 4 + 3], x = P[i * 2], z = P[i * 2 + 1]; if (!s || !dir || x < B[0] || x > B[2] || z < B[1] || z > B[3]) return null; const a = (dir - 1) / 254 * Math.PI, seed = Q[i] / 65536;
  return { x, z, a, c: Math.cos(a), q: Math.sin(a), seed, along: Math.min(1.5, Math.max(0.75, s)) * (1 + 0.35 * (seed * 7 % 1)), wide: Math.min(1.25, Math.max(0.7, s)) };
}
export function plantingSquares(engine, item, groundAt) {
  const P = item.data.at.array, K = item.data.kind.array, Q = item.data.seed.array, B = item.hero, pos = [], uv = [], dat = [], idx = []; let count = 0;
  for (let i = 0; i < item.data.seed.array.length; i++) {
    const p = squareOf(P, K, Q, B, i); if (!p) continue; const { x, z, a, c, q, seed, along, wide } = p, y0 = groundAt(x, z); if (y0 == null) continue;
    const base = pos.length / 3, hs = []; for (let j = 0; j <= N; j++) for (let k = 0; k <= N; k++) { const u = (k / N - 0.5) * along, v = (j / N - 0.5) * wide, px = x + c * u - q * v, pz = z + q * u + c * v; hs.push(groundAt(px, pz) ?? y0); pos.push(px, 0, pz); uv.push(u, v); dat.push(along / 2, wide / 2, seed, a); }
    if (Math.max(...hs) - Math.min(...hs) > 0.45 * Math.max(along, wide)) { pos.length = base * 3; uv.length = base * 2; dat.length = base * 4; continue; } hs.forEach((h, k) => { pos[(base + k) * 3 + 1] = h + 0.006; }); for (let j = 0; j < N; j++) for (let k = 0; k < N; k++) { const o = base + j * (N + 1) + k; idx.push(o, o + N + 1, o + 1, o + 1, o + N + 1, o + N + 2); } count++;
  }
  if (!count) return { count, meshes: [] }; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aD', new THREE.Float32BufferAttribute(dat, 4)); g.setIndex(idx); g.computeVertexNormals();
  const m = gMaterial({ name: 'tree-pit', vert: 'in vec3 position, normal; in vec2 uv; in vec4 aD; out vec2 vQ; flat out vec4 vD; void main() { vQ = uv; vD = aD; emit(position, position, normal); gl_Position = clipOf(position + (uCam - position) * min(0.04 / max(distance(uCam, position), 0.1), 0.5)); /* a little nearer to the eye than it lies, on the same line of sight: the concrete between two corners of the sheet bulges by a finger, and its slabs would stick out of the soil */ }', frag: /* glsl */`
    in vec2 vQ; flat in vec4 vD;
    // Roots of old trees run out from the trunk, wander and dive into the soil again: 1 on the back of one, 0 beside it.
    float roots(vec2 q) { float s = vD.z, old = fract(s * 29.0); if (old < 0.35) return 0.0; float r = length(q), a = atan(q.y, q.x) / 6.2831853 * 5.0 + s * 5.0 + 0.13 * sin(r * 6.0 + s * 40.0) + 0.05 * sin(r * 17.0 + s * 90.0), i = floor(a), n = mod(i, 5.0), f = a - i - 0.5 - 0.5 * (hash12(vec2(n + 1.0, s * 91.0)) - 0.5), end = (0.30 + 0.75 * hash12(vec2(n + 7.0, s * 57.0))) * (0.5 + 0.7 * old), w = (0.010 + 0.095 * exp(-r * 5.0) * old) * (0.7 + 0.6 * vnoise(q * 11.0 + s * 9.0)); float c = sat(abs(f) * 1.2566371 * r / w); return sqrt(1.0 - c * c) * smoothstep(end, end * 0.45, r); }
    // Soil surface in metres below the sidewalk: mounded at the trunk, sunk and uneven towards the edge.
    float bed(vec2 q) { float r = length(q); return max(0.001, mix(0.045 + 0.03 * vD.z, 0.004, exp(-r * r * 9.0)) - 0.016 * (vnoise(q * 7.0 + vD.z * 90.0) - 0.5) - 0.012 * (vnoise(q * 23.0 + vD.z * 40.0) - 0.5) - 0.042 * roots(q)); }
    void main() {
      vec3 N = normalize(vN); vec2 cs = vec2(cos(vD.w), sin(vD.w)), h = vD.xy, q = vQ; vec3 X = normalize(vec3(cs.x, 0.0, cs.y) - N * dot(N, vec3(cs.x, 0.0, cs.y))), Z = cross(X, N), V = normalize(vWorld - uCam); vec3 v = vec3(dot(V, X), dot(V, N), dot(V, Z)); float px = max(length(dFdx(vQ)), length(dFdy(vQ))), side = 0.0, d = 0.0;
      if (v.y > -0.02) discard; vec2 k = v.xz / -v.y; float edge = 0.0; vec2 rim = (h - abs(q)) / max(vec2(px), vec2(1e-4)); // k: sideways travel for every metre down
      { float t = 0.0; for (int i = 0; i < 7; i++) t = mix(t, bed(q + k * t), 0.8); vec2 e = (h - q * sign(k)) / (abs(k) + 1e-5); float w = min(e.x, e.y); if (w < t) { t = w; side = e.x < e.y ? 1.0 : 2.0; } d = t; }
      vec2 p = q + k * d; float kind = fract(vD.z * 13.0), fine = sat(1.4 - px * 260.0), mid = sat(1.5 - px * 60.0); vec3 c, n = N;
      if (side > 0.5) { c = vec3(0.30, 0.285, 0.26) * (0.72 + 0.3 * vnoise(vec2(p.x + p.y, d) * 60.0)) * mix(1.0, 0.55, sat(d * 14.0)); n = side < 1.5 ? -X * sign(k.x) : -Z * sign(k.y); }
      else {
        float a = vnoise(p * 9.0 + vD.z * 70.0), b = mix(0.5, vnoise(p * 46.0 + vD.z * 30.0), mid), g = mix(0.5, vnoise(p * 170.0), fine), e = 0.012; c = mix(vec3(0.075, 0.058, 0.042), vec3(0.17, 0.142, 0.108), sat(a * 0.7 + b * 0.5 - 0.1)) * (0.72 + 0.56 * g);
        if (kind < 0.34) { vec2 r = p * 34.0, id = floor(r); float chip = hash12(id + 7.0); vec2 f = fract(r) - 0.5; float an = chip * 6.28; f = vec2(f.x * cos(an) - f.y * sin(an), f.x * sin(an) + f.y * cos(an)); float in_ = smoothstep(0.42, 0.3, abs(f.x)) * smoothstep(0.24, 0.14, abs(f.y)) * mid; c = mix(c, mix(vec3(0.13, 0.075, 0.045), vec3(0.24, 0.165, 0.11), chip), in_ * 0.85); } // bark mulch
        vec2 lq = p * 15.0 + vD.z * 91.0, li = floor(lq), lf = fract(lq) - 0.5; float l1 = hash12(li + 3.0), l2 = hash12(li + 41.0) * 6.2831853, l3 = hash12(li + 17.0); lf = mat2(cos(l2), -sin(l2), sin(l2), cos(l2)) * (lf - 0.12 * (vec2(l3, fract(l3 * 17.0)) - 0.5)); float dry = step(l1, 0.75 * smoothstep(0.30, 0.80, vnoise(p * 3.1 + vD.z * 20.0) + 0.22 * length(p / h))) * smoothstep(0.02, -0.02, abs(lf.y) - 0.21 * (1.0 - 5.6 * lf.x * lf.x)) * smoothstep(0.42, 0.40, abs(lf.x)); // fallen leaves collect at the edges
        c = mix(c, mix(vec3(0.085, 0.052, 0.030), vec3(0.27, 0.185, 0.085), l3 * l3) * (0.7 + 0.6 * g) * (1.0 - 0.4 * smoothstep(0.02, 0.0, abs(lf.y)) * mid), dry * 0.9 * mix(0.5, 1.0, mid));
        if (kind > 0.62) { float w = smoothstep(0.52, 0.66, vnoise(p * 5.3 + vD.z * 50.0) + 0.16 * (b - 0.5)) * smoothstep(0.12, 0.3, length(p)); c = mix(c, mix(vec3(0.052, 0.078, 0.026), vec3(0.115, 0.145, 0.055), g) * (0.6 + 0.7 * b), w * 0.9); } // weeds
        float wood = smoothstep(0.25, 0.55, roots(p)), h0 = bed(p); if (wood > 0.0) c = mix(c, mix(vec3(0.115, 0.092, 0.070), vec3(0.23, 0.195, 0.155), vnoise(vec2(atan(p.y, p.x) * 14.0, length(p) * 11.0) + vD.z * 60.0)) * (0.75 + 0.5 * g), wood); // their bark
        n = normalize(N + (X * (bed(p + vec2(e, 0)) - h0) + Z * (bed(p + vec2(0, e)) - h0)) / e * 1.4 + (vec3(g, 0.0, b) - 0.5) * 0.35 * fine);
      }
      vec3 L = vec3(dot(uSunDir, X), dot(uSunDir, N), dot(uSunDir, Z)); if (L.y > 0.0) { vec2 o = abs(p + L.xz / L.y * d) - h; float s = smoothstep(-0.004, 0.012, max(o.x, o.y)); c *= mix(1.0, 0.30, s * (side > 0.5 ? 0.6 : 1.0)); } // shade of the sidewalk's edge
      float lip = 1.0 - sat(min(rim.x, rim.y) * 0.5); c = mix(c, vec3(0.16, 0.15, 0.135), lip * 0.6);
      writeG(c, n, 0.95, 0.0, 0.0, 0.0, mix(1.0, 0.55, sat(d * 12.0)) * (side > 0.5 ? 0.8 : 1.0));
    }` });
  const o = new THREE.Mesh(g, m.main); o.frustumCulled = false; o.matrixAutoUpdate = false; engine.opaque.add(o); return { count, meshes: [o] };
}

// Roots lift the pavement. Round the square of every third old tree cracks run through the concrete, the slab on one side of a crack stands a finger or two higher, and here and there the city has filled the step with asphalt. A thin sheet round the square, of which only that is drawn.
const M = 7, OUT = 0.75; // cells along a side of the sheet; metres it reaches over the square
export function* broken(item, groundAt) {
  const { at, kind, seed: seeds } = item.data, P = at.array, K = kind.array, Q = seeds.array, B = item.hero, pos = [], uv = [], dat = [], idx = []; let count = 0, done = 0;
  for (let i = 0; i < Q.length; i++) {
    const p = squareOf(P, K, Q, B, i); if (!p || p.seed * 29 % 1 < 0.35 || p.seed * 53 % 1 > 0.45) continue; if (++done % 8 === 0) yield;
    const { x, z, c, q, along, wide, seed, a } = p, w = along / 2 + OUT, d = wide / 2 + OUT, H = [], base = pos.length / 3, y0 = groundAt(x, z), gu = ((groundAt(x + c * 0.4, z + q * 0.4) ?? y0) - (groundAt(x - c * 0.4, z - q * 0.4) ?? y0)) / 0.8, gv = ((groundAt(x - q * 0.3, z + c * 0.3) ?? y0) - (groundAt(x + q * 0.3, z - c * 0.3) ?? y0)) / 0.6; if (y0 == null) continue;
    for (let j = 0; j <= M; j++) for (let k = 0; k <= M; k++) { const u = (k / M * 2 - 1) * w, v = (j / M * 2 - 1) * d, h = groundAt(x + c * u - q * v, z + q * u + c * v); H.push(h != null && Math.abs(h - y0 - gu * u - gv * v) < 0.035 ? h : null); pos.push(x + c * u - q * v, (h ?? y0) + 0.004, z + q * u + c * v); uv.push(u, v); dat.push(along / 2, wide / 2, seed, a); } // off the plane of the sidewalk lies the kerb, a step or somebody's garden
    let any = false; for (let j = 0; j < M; j++) for (let k = 0; k < M; k++) { const o = j * (M + 1) + k; if ([o, o + 1, o + M + 1, o + M + 2].some(n => H[n] == null)) continue; const b = base + o; idx.push(b, b + M + 1, b + 1, b + 1, b + M + 1, b + M + 2); any = true; } if (any) count++; else { pos.length = base * 3; uv.length = base * 2; dat.length = base * 4; }
  }
  return { count, pos, uv, dat, idx };
}
// It comes once the first picture stands (closeUp in trees.js). soft: somebody is looking around already, so it is done in small pieces.
export async function brokenPavement(engine, item, groundAt, soft = true) {
  const work = broken(item, groundAt); let step = work.next(); while (!step.done) { if (soft) await new Promise(ok => setTimeout(ok, 8)); step = work.next(); } const { count, pos, uv, dat, idx } = step.value;
  if (!count) return { count, meshes: [] }; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aD', new THREE.Float32BufferAttribute(dat, 4)); g.setIndex(idx); g.computeVertexNormals();
  const m = gMaterial({ name: 'tree-crack', vert: 'in vec3 position, normal; in vec2 uv; in vec4 aD; out vec2 vQ; flat out vec4 vD; void main() { vQ = uv; vD = aD; emit(position, position, normal); }', frag: /* glsl */`
    in vec2 vQ; flat in vec4 vD; float dn(float f) { return fract(52.9829189 * fract(dot(gl_FragCoord.xy + 5.588238 * f, vec2(0.06711056, 0.00583715)))); }
    void main() {
      vec2 q = vQ, e2 = abs(q) - vD.xy; float s = vD.z, e = max(e2.x, e2.y), px = max(length(dFdx(q)), length(dFdy(q))), n = dn(uFrameNo); if (e < 0.0) discard;
      float r = length(q), a = atan(q.y, q.x), best = 1e9, k = 0.0, end = 1.0;
      for (int i = 0; i < 4; i++) { // each crack starts at the square and wanders off
        float f = float(i), u = hash12(vec2(f + 3.0, s * 77.0)), l = 0.20 + 0.52 * hash12(vec2(f + 11.0, s * 41.0)), way = (f + 0.15 + 0.7 * u) * 1.5707963 + 0.75 * (vnoise(vec2(r * 2.1 + f * 9.0, s * 50.0)) - 0.5) + 0.20 * (vnoise(vec2(r * 11.0 + f * 5.0, s * 20.0)) - 0.5) + 0.05 * (vnoise(vec2(r * 47.0 + f * 7.0, s * 30.0)) - 0.5), d = (mod(a - way + 3.1415927, 6.2831853) - 3.1415927) * r;
        if (e < l && abs(d) < abs(best)) { best = d; k = f; end = 1.0 - e / l; } }
      if (best > 1e8) discard; float h1 = hash12(vec2(k + 21.0, s * 13.0)), h2 = hash12(vec2(k + 31.0, s * 19.0)), up = h1 < 0.5 ? -1.0 : 1.0, d = best * up, lift = 0.026 * end * (0.4 + h2) * step(0.3, h2), gap = (0.0025 + 0.004 * h1) * (0.4 + 0.8 * end) * (0.6 + 0.8 * vnoise(q * 40.0)); // d: from the crack towards the lower side
      vec3 N = normalize(vN), c, m = N; vec2 cs = vec2(cos(vD.w), sin(vD.w)), t = normalize(q), low = vec2(-t.y, t.x) * up; vec3 X = normalize(vec3(cs.x, 0.0, cs.y) - N * dot(N, vec3(cs.x, 0.0, cs.y))), Z = cross(X, N), L = normalize(X * low.x + Z * low.y); float grit = vnoise(q * 160.0), ao = 1.0, face = lift * 0.7, tar = step(h2, 0.72) * step(0.45, h2) * (0.05 + 0.13 * vnoise(q * 6.0 + s * 9.0)) * smoothstep(0.0, 0.35, end);
      if (d < 0.0) { if (d < -max(gap, px) || n > gap / px) discard; c = vec3(0.045, 0.040, 0.034); ao = 0.5; } // the gap
      else if (tar > 0.0 && d < tar * (0.8 + 0.4 * grit)) { c = vec3(0.060, 0.059, 0.058) * (0.7 + 0.7 * grit); m = normalize(N + L * 0.22 * smoothstep(0.02, 0.0, lift - 0.02) + (vec3(grit, 0.0, vnoise(q * 170.0 + 9.0)) - 0.5) * 0.3); }
      else if (d < face) { if (face < px && n > face / px) discard; c = vec3(0.27, 0.255, 0.23) * (0.65 + 0.5 * grit); m = normalize(L + N * 0.25); ao = 0.7; } // the edge of the higher slab
      else { float dark = 0.022 * step(0.004, lift); if (d > face + dark || n > 0.55 * (1.0 - (d - face) / max(dark, 1e-4))) discard; c = vec3(0.10, 0.092, 0.080); ao = 0.7; } // dirt that has gathered before it
      writeG(c, m, 0.92, 0.0, 0.0, 0.0, ao);
    }` });
  const o = new THREE.Mesh(g, m.main); Object.assign(o, { name: 'tree-crack', frustumCulled: false, matrixAutoUpdate: false }); await compiled(engine.r, m.main); engine.opaque.add(o); return { count, meshes: [o] };
}
