import * as THREE from 'three';
import { Pass, rt } from '../engine/common.js';
import { gMaterial, frame, FLAG } from '../engine/materials.js';
import { FREE_HOLE, freeHoles } from './freeways/hole.js';
import { work } from './load.js'; import { LACE } from './lace.js';

// The bay. Four square tiles of waves, from 20 m seas down to 6 cm ripples, are worked out afresh every frame as sums of sines that fit their tile a whole
// number of times. The surface is an ordinary mesh in the geometry buffer; what light does on it is in engine/sea.js.
// Strength of each tile depends on how far the wind has blown over open water, so the harbours and the lee of the piers stay calm.
export const SEA = 0.95;
export const WIND = [0.93, -0.367]; // where the usual westerly blows to; the yachts use the same
const PEAK = 9.5, LEVEL = 0.0046; // wavelength of the biggest waves in metres (8.5 m/s over 6.5 km of water), slope variance per e-fold of wavelength above it
const TILES = [{ size: 331, px: 512, n: 80, long: 21, short: 4.6, chop: 1.15, spread: [0.42, 0.62], turns: 2 }, { size: 47, px: 256, n: 64, long: 4.6, short: 1.15, chop: 1.05, spread: [0.62, 0.9], turns: 2 }, { size: 9.7, px: 256, n: 56, long: 1.15, short: 0.27, chop: 0.9, spread: [0.9, 1.25], turns: 1 }, { size: 2.3, px: 256, n: 48, long: 0.27, short: 0.062, chop: 0.6, spread: [1.2, 1.7], turns: 1 }];
const ROW = 80, MAXW = 16, S = TILES.map(T => T.size.toFixed(1)), W = `vec2(${WIND[0]}, ${WIND[1]})`;

const LAY = /* glsl */`
// The big tile is laid twice, shifted, and blended by a slow noise so that it never visibly repeats.
const vec2 SHIFT = vec2(0.371, 0.618);
vec2 lay(vec2 p) { float m = smoothstep(0.32, 0.68, vnoise(p * 0.0043 + 7.3)); vec2 w = vec2(1.0 - m, m); return w / length(w); }
`;
// How high the sea stands here, for the points of a mesh that lie further apart the further away they are. m: strength of the two large tiles, r: distance from the camera. The surf (surf.js) joins on with the same function.
export const CHOP = /* glsl */`uniform sampler2D tS0, tS1; ${LAY}
float chop(vec2 p, float r, vec2 m) { if (r > 2600.0) return 0.0; float gap = r * 0.032; vec2 w = lay(p); float l = max(0.0, log2(gap / ${(TILES[0].size / TILES[0].px).toFixed(4)})); return smoothstep(2600.0, 1500.0, r) * ((textureLod(tS0, p / ${S[0]}, l).a * w.x + textureLod(tS0, p / ${S[0]} + SHIFT, l).a * w.y) * m.x + textureLod(tS1, p / ${S[1]}, max(0.0, log2(gap / ${(TILES[1].size / TILES[1].px).toFixed(4)}))).a * m.y); }
`;
// For the pixels: what the wind has raised, and foam.
export const RUFFLE = /* glsl */`uniform sampler2D tS0, tS1, tS2, tS3; uniform vec2 uGust; const vec2 W = ${W}; ${LAY}
// Gusts darken and roughen long patches; between them the water lies smoother and lighter. Both drift with the wind.
float gusty(vec2 p, inout vec4 m) { vec2 q = vec2(dot(p, W), dot(p, vec2(-W.y, W.x))) - uGust; float g0 = vnoise(q * vec2(0.0011, 0.0034)), g1 = vnoise(q * vec2(0.0052, 0.0170) + 31.0), g2 = vnoise(q * vec2(0.021, 0.060) + 77.0), gust = g0 * 0.5 + g1 * 0.32 + g2 * 0.18, lane = smoothstep(0.50, 0.86, vnoise(q * vec2(0.0017, 0.0105) + 13.0) * 0.72 + g1 * 0.28);
  m *= vec4(0.86 + 0.3 * gust, 0.62 + 0.76 * gust, 0.42 + 1.16 * gust, 0.40 + 1.2 * gust); m.yzw *= 1.0 - lane * vec3(0.20, 0.36, 0.40); return gust; }
// Slope (xy), and the spread of slopes that this pixel cannot show (z)
vec3 ruffle(vec2 p, vec2 w, float dist, vec4 m) {
  vec4 a = texture(tS0, p / ${S[0]}) * w.x + texture(tS0, p / ${S[0]} + SHIFT) * w.y, b = texture(tS1, p / ${S[1]}), c = texture(tS2, p / ${S[2]}), d = texture(tS3, p / ${S[3]}); a.z = texture(tS0, p / ${S[0]}).z * w.x * w.x + texture(tS0, p / ${S[0]} + SHIFT).z * w.y * w.y;
  vec2 s = a.xy * m.x + b.xy * m.y + c.xy * m.z + d.xy * m.w; float v = max(a.z - dot(a.xy, a.xy), 0.0) * m.x * m.x + max(b.z - dot(b.xy, b.xy), 0.0) * m.y * m.y + max(c.z - dot(c.xy, c.xy), 0.0) * m.z * m.z + max(d.z - dot(d.xy, d.xy), 0.0) * m.w * m.w;
  float near = smoothstep(26.0, 5.0, dist); if (near > 0.0) { vec4 r = texture(tS3, mat2(0.809, 0.588, -0.588, 0.809) * p / 0.53); s += r.xy * 0.62 * m.w * near; } return vec3(s, v + 0.0004 + 0.011 * m.w * m.w * (1.0 - 0.5 * near)); }
// Crests that the wind breaks far from any shore
uniform sampler2D tFoam; float horses(vec2 p, vec2 w, float gust) { return (texture(tFoam, p / ${S[0]}).r * w.x * step(w.y, w.x) + texture(tFoam, p / ${S[0]} + SHIFT).r * w.y * step(w.x, w.y)) * smoothstep(0.50, 0.74, gust); }
// The colour that comes back up out of deep water. The bay is shallow and carries the rivers' mud: a pale grey green, clearer and bluer only out in the Golden Gate, where the ocean comes in. Measured in five photographs.
vec3 deep(vec2 p) { float mud = vnoise(p * 0.00062 + 3.0) * 0.6 + vnoise(p * 0.0021 + 8.0) * 0.4, sea = smoothstep(-2600.0, -8400.0, p.x); return mix(mix(vec3(0.038, 0.068, 0.062), vec3(0.066, 0.092, 0.074), mud), mix(vec3(0.014, 0.040, 0.044), vec3(0.026, 0.056, 0.052), mud), sea); }
// Foam is a net of threads around holes (lace.js), not a stripe of white. f: how much there is; far: how little of the net this pixel can show. Two nets lie on each other, a small and a large one; thin foam lets the water through.
uniform sampler2D tLace; float foamy(vec2 p, float f, float far) { f = smoothstep(0.22, 1.10, f); if (f < 0.004) return 0.0; float avg = 0.5 * f + (f < 0.35 ? f * f * f * (4.08 - 5.83 * f) : 0.5 * f - 0.0875); if (far > 0.99) return avg; // the share the net covers, times how white it is there on average
  vec2 q = p / ${LACE.toFixed(1)}; q += (vec2(vnoise(p * 0.21), vnoise(p * 0.21 + 40.0)) - 0.5) * 0.55; float m = min(texture(tLace, q).r, texture(tLace, mat2(0.31, 0.27, -0.27, 0.31) * q + 0.37).r * 0.9 + 0.1), over = f - m * (2.0 - m), w = mix(0.06, 0.6, far);
  if (far < 0.25) { vec2 b = texture(tLace, q * 2.9).rg; over += ((b.x - 0.5) * 0.20 + (b.y - 0.45) * 0.34) * (1.0 - far * 4.0) * smoothstep(-0.25, 0.0, over) * smoothstep(0.75, 0.2, over); } // up close the threads are rafts of bubbles with ragged edges
  float c = smoothstep(-0.2 * w, w, over) * (0.45 + 0.55 * smoothstep(0.0, 0.40, over)); return mix(c, avg, far); }
`;
// Where the surf is drawn, this water stays away. tRow: a line for each beach, place of the waterline and the way out to sea every few metres along it (surf.js). uShore, two for each beach: z of its two ends, rows, metres between two rows; x of its two ends.
// The row a place belongs to is found by stepping along the beach: from a first guess on the straight line between its ends six times nearer.
// All beaches' waterlines in one picture, a line for each
const shoreRows = rows => { const W = Math.max(...rows.map(r => r[2])), T = new Float32Array(W * BEACHES * 4); for (const [i, d, n] of rows) T.set(d.subarray(0, n * 4), W * 4 * i); const t = new THREE.DataTexture(T, W, BEACHES, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t; };
const BEACHES = 2, OFFSHORE = /* glsl */`uniform highp sampler2D tRow; uniform vec4 uShore[${BEACHES * 2}]; float offshore(vec2 p) {
  for (int b = 0; b < ${BEACHES}; b++) { vec4 S = uShore[b * 2]; float f = (p.y - S.x) / (S.y - S.x); if (S.z < 2.0 || p.y < S.x - 360.0 || p.y > S.y + 360.0 || abs(p.x - mix(uShore[b * 2 + 1].x, uShore[b * 2 + 1].y, f)) > 1500.0) continue;
    float k = clamp(f, 0.0, 1.0) * (S.z - 1.0); vec4 r; for (int j = 0; j < 7; j++) { k = clamp(k, 0.0, S.z - 1.001); int i = int(k); r = mix(texelFetch(tRow, ivec2(i, b), 0), texelFetch(tRow, ivec2(i + 1, b), 0), k - float(i)); r.zw = normalize(r.zw); if (j < 6) k += dot(p - r.xy, vec2(r.w, -r.z)) / S.w; }
    if (abs(dot(p - r.xy, vec2(r.w, -r.z))) > 1.5) continue; return dot(p - r.xy, r.zw); } // beyond its ends a beach has no surf
  return 1e4; }
`;

// Shared by the vertex and the pixel stage. tLee: r how much open water lies upwind (log scale), g distance to the natural shore.
const FORCE = /* glsl */`
uniform sampler2D tLee, tLeeN; uniform vec4 uLee, uLeeN;
vec3 leeAt(vec2 p) { vec2 u = (p - uLee.xy) / uLee.zw, v = (p - uLeeN.xy) / uLeeN.zw; vec2 e = min(u, 1.0 - u) * uLee.zw / 200.0, f = min(v, 1.0 - v) * uLeeN.zw / 16.0; vec3 c = vec3(mix(vec2(1.0), textureLod(tLee, u, 0.0).rg, sat(min(e.x, e.y))), 1.0); float k = sat(min(f.x, f.y)); if (k > 0.0) { vec3 q = textureLod(tLeeN, v, 0.0).rgb; c = vec3(mix(c.x, q.x, k), c.y, mix(1.0, q.z, k)); } return c; }
vec4 strengthOf(float v) { return vec4(smoothstep(0.60, 0.95, v), smoothstep(0.30, 0.72, v), 0.10 + 0.90 * smoothstep(0.12, 0.55, v), 0.20 + 0.80 * smoothstep(0.08, 0.50, v)); }
`;

const kit = () => { let s = 9187; return () => (s = (s * 48271) % 2147483647) / 2147483647; };
// Wave vectors, amplitudes and speeds of one tile.
function waves(T, rnd) {
  const out = [], kp = 2 * Math.PI / PEAK, a = Math.log(2 * Math.PI / T.long), b = Math.log(2 * Math.PI / T.short), used = new Set(), unit = 2 * Math.PI / T.size, w0 = Math.atan2(WIND[1], WIND[0]); let golden = rnd();
  for (let i = 0; i < T.n; i++) {
    const f = (i + rnd()) / T.n, k = Math.exp(a + (b - a) * f), dl = (b - a) / T.n; golden = (golden + 0.618034) % 1; const u = Math.min(0.985, Math.max(0.015, golden)), p = u < 0.5 ? u : 1 - u, t = Math.sqrt(-2 * Math.log(p)), z = (t - (2.30753 + 0.27061 * t) / (1 + t * (0.99229 + 0.04481 * t))) * (u < 0.5 ? -1 : 1), ang = w0 + z * (T.spread[0] + (T.spread[1] - T.spread[0]) * f);
    let m = Math.round(k * Math.cos(ang) / unit), n = Math.round(k * Math.sin(ang) / unit); while (used.has(m + ',' + n) || (!m && !n)) { m += rnd() < 0.5 ? 1 : -1; if (rnd() < 0.5) n += 1; } used.add(m + ',' + n);
    const kx = m * unit, kz = n * unit, kk = Math.hypot(kx, kz), young = Math.exp(-1.25 * (kp / kk) ** 2) * 3 ** Math.exp(-((Math.sqrt(kk / kp) - 1) ** 2) / 0.02), B = LEVEL * young; out.push({ kx, kz, a: Math.sqrt(2 * B * dl) / kk, w: Math.sqrt(9.81 * kk * (1 + (kk / 370) ** 2)), p: rnd() * Math.PI * 2 });
  }
  if (T.long > 20) for (const [m, n, h] of [[5, -3, 0.035], [7, -1, 0.03], [6, -5, 0.028]]) { const kx = m * unit, kz = n * unit, k = Math.hypot(kx, kz); out[out.length - 1 - m % 3] = { kx, kz, a: h, w: Math.sqrt(9.81 * k), p: m }; } // what is left of the ocean swell
  return out;
}

export class Water {
  beaches = [];
  // From now on the surf of beach number i is drawn, and this water stays away from there.
  beach(i, surf) { const { at, n, step, u } = surf, S = this.u.uShore.value, l = (n - 1) * 4; this.beaches.push(surf); (this.rows ??= []).push([i, u.tRow.value.image.data, n]); S[i * 2].set(at[1], at[l + 1], n, step); S[i * 2 + 1].set(at[0], at[l], 0, 0); this.u.tRow.value = shoreRows(this.rows); }
  constructor(engine) {
    this.e = engine; const rnd = kit(); this.sets = TILES.map(T => waves(T, rnd));
    this.out = TILES.map(T => { const t = rt(T.px, T.px, { mips: true, wrap: THREE.RepeatWrapping, count: 2 }); for (const x of t.textures) { x.anisotropy = 16; x.generateMipmaps = true; x.minFilter = THREE.LinearMipmapLinearFilter; } return t; });
    // One program for all four tiles. The wave counts are uniforms so the driver need not unroll the long sums.
    this.pTile = TILES.map(T => new Pass(/* glsl */`
      in vec2 vUv; layout(location = 0) out vec4 o0; layout(location = 1) out vec4 o1; uniform vec4 uWave[${ROW}]; uniform int uCount, uTurns; uniform float uSize, uChop;
      // Crests are sharper than troughs because the water also moves back and forth: find which bit of water stands here now, then take height and slope there.
      void main() { vec2 x = vUv * uSize, q = x; for (int j = 0; j < uTurns; j++) { vec2 D = vec2(0.0); for (int i = 0; i < uCount; i++) { vec4 w = uWave[i]; D -= normalize(w.xy) * w.z * sin(dot(w.xy, q) + w.w); } q = x - D * uChop; }
        float h = 0.0; vec2 g = vec2(0.0); vec3 J = vec3(0.0); for (int i = 0; i < uCount; i++) { vec4 w = uWave[i]; float p = dot(w.xy, q) + w.w, c = cos(p), s = sin(p); h += w.z * c; g -= w.xy * w.z * s; J -= vec3(w.x * w.x, w.y * w.y, w.x * w.y) / length(w.xy) * w.z * c; }
        J *= uChop; float a = 1.0 + J.x, b = 1.0 + J.y, d = max(a * b - J.z * J.z, 0.22); vec2 s = vec2(b * g.x - J.z * g.y, a * g.y - J.z * g.x) / d; s *= min(1.0, 0.85 / max(length(s), 1e-4)); o0 = vec4(s, dot(s, s), h); o1 = vec4(h, d, 0.0, 1.0); }`, { uWave: new Float32Array(ROW * 4), uCount: T.n, uTurns: T.turns, uSize: T.size, uChop: T.chop }, { name: 'waves' }));
    this.foam = [0, 1].map(() => { const t = rt(512, 512, { mips: true, wrap: THREE.RepeatWrapping }); t.texture.anisotropy = 16; return t; }); this.flip = 0;
    // Whitecaps: thrown up where the surface folds, then fading over some seconds.
    this.pFoam = new Pass(/* glsl */`in vec2 vUv; out vec4 o; uniform sampler2D tW, tOld; uniform vec2 uKeep; void main() { vec2 px = 1.0 / vec2(textureSize(tOld, 0)), a = vec2(${(-WIND[1]).toFixed(3)}, ${WIND[0]}) * px * 1.3, b = vec2(${WIND[0]}, ${WIND[1]}) * px; float d = textureLod(tW, vUv, 0.0).g, u = uKeep.y * 7.0, v = uKeep.y * 1.6; // foam spreads along the crest that made it, hardly at all with the wind
      float f = textureLod(tOld, vUv, 0.0).r * (1.0 - 2.0 * (u + v)) + u * (textureLod(tOld, vUv + a, 0.0).r + textureLod(tOld, vUv - a, 0.0).r) + v * (textureLod(tOld, vUv + b, 0.0).r + textureLod(tOld, vUv - b, 0.0).r); o = vec4(max(f * uKeep.x, smoothstep(0.852, 0.79, d)), 0.0, 0.0, 1.0); }`, { tW: { value: this.out[0].textures[1] }, tOld: { value: null }, uKeep: { value: new THREE.Vector2(1, 0) } }, { name: 'whitecaps' });
    const one = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); one.needsUpdate = true;
    const u = this.u = { ...freeHoles, tRow: { value: one }, uShore: { value: Array.from({ length: BEACHES * 2 }, () => new THREE.Vector4(0, 1, 0, 1)) }, uField: { value: new THREE.Vector4(1e7, 1e7, -1e7, -1e7) } /* x0, z0, x1, z1: where the breaking sea of ground/breakers is drawn instead of this water */, tS0: { value: this.out[0].textures[0] }, tS1: { value: this.out[1].textures[0] }, tS2: { value: this.out[2].textures[0] }, tS3: { value: this.out[3].textures[0] }, tFoam: { value: null }, tLace: { value: one }, tLee: { value: one }, tLeeN: { value: one }, uLee: { value: new THREE.Vector4(-1e6, -1e6, 1, 1) }, uLeeN: { value: new THREE.Vector4(-1e6, -1e6, 1, 1) }, uWkA: { value: Array.from({ length: MAXW }, () => new THREE.Vector4()) }, uWkB: { value: Array.from({ length: MAXW }, () => new THREE.Vector4(0, 1, 1, 0)) }, uWkN: { value: 0 }, uGust: { value: new THREE.Vector2() }, uCalm: { value: 1 } };
    (engine.baking ??= []).push(work('lace', 512).then(a => { const t = new THREE.DataTexture(a, 512, 512, THREE.RGFormat, THREE.UnsignedByteType); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true; u.tLace.value = t; }));
    this.mat = gMaterial({ name: 'water', uniforms: u, side: THREE.DoubleSide, vert: /* glsl */`
      in vec3 position; ${CHOP}${FORCE}
      void main() { float r = length(position.xz); vec2 p = position.xz + uCam.xz; float h = r < 2600.0 ? chop(p, r, strengthOf(leeAt(p).x).xy) : 0.0;
        float far = max(r - 8000.0, 0.0); vec3 q = vec3(p.x, ${SEA} + h - far * far / 1.46e7, p.y); emit(q, q, vec3(0.0, 1.0, 0.0)); }`, frag: /* glsl */`
      uniform vec4 uWkA[${MAXW}], uWkB[${MAXW}]; uniform int uWkN; ${RUFFLE}${FORCE}${OFFSHORE}
      // Behind each boat: a foaming strip that turns into a smooth pale lane, and the two arms of the bow wave.
      void wakes(vec2 p, inout vec2 s, inout float calm, inout float foam, inout float milk) {
        for (int i = 0; i < uWkN; i++) { vec4 a = uWkA[i], b = uWkB[i]; vec2 d = p - a.xy; float U = b.x, L = b.y, B = b.z, x = L * 0.5 - dot(d, a.zw), len = U * 110.0; if (x < 0.0 || x > len || U < 0.4) continue; float y = dot(d, vec2(-a.w, a.z)) - 0.5 * b.w * (x - L * 0.5) * (x - L * 0.5), ay = abs(y), tn = 0.34 * clamp(9.0 / U, 0.42, 1.0); if (ay > x * tn + B * 2.0 + 14.0) continue;
          float end = smoothstep(len, len * 0.45, x), big = sat(B * U / 60.0), e = ay - x * tn - B * 0.28, w = 0.7 + 0.12 * B + 0.022 * x, g = exp(-e * e / (w * w)), l = clamp(0.2 * U * U, 2.2, 13.0); vec2 n = normalize(vec2(tn, 1.0)); vec2 out2 = n.x * a.zw + n.y * sign(y) * vec2(-a.w, a.z);
          s += out2 * g * sin(e * 6.2832 / l) * (0.10 + 0.30 * big) * end / pow(1.0 + x / (5.0 * L), 0.5); foam += g * exp(-x / (L * (0.8 + 2.2 * big))) * sat(U / 5.0 - 0.25) * 0.8;
          float xs = x - L * 0.96; if (xs > 0.0) { float age = xs / U, wt = B * 0.42 * (1.0 + 0.20 * sqrt(xs / L)), pr = smoothstep(wt, wt * 0.62, ay), rim = exp(-pow((ay - wt * 0.72) / (wt * 0.24), 2.0)); float k = sat(U / 4.0 - 0.2); foam += (pr * (1.1 * exp(-age / 1.6) + 0.62 * exp(-age / 9.0)) + 0.42 * rim * exp(-age / 22.0)) * k; milk += pr * exp(-age / 42.0) * k; calm = max(calm, pr * exp(-age / 75.0) * 0.75 * k); }
          else foam += exp(-pow((ay - B * 0.5) / (0.25 + 0.05 * B), 2.0)) * sat(U / 6.0) * 0.5; } }
      ${FREE_HOLE}uniform vec4 uField; void main() {
        if (freeHole(vWorld.xz)) discard; // cuts of the streetcars that go below the sea
        if (vWorld.x > uField.x && vWorld.z > uField.y && vWorld.x < uField.z && vWorld.z < uField.w) discard;
        vec2 p = vWorld.xz; { float o = offshore(p); if (o > -260.0 && o < 336.0) discard; } float dist = length(vWorld - uCam); vec3 lee = leeAt(p); vec4 m = strengthOf(lee.x); float gust = gusty(p, m);
        vec2 s = vec2(0.0); float calm = 0.0, foam = 0.0, milk = 0.0; wakes(p, s, calm, foam, milk); m.yzw *= 1.0 - calm;
        vec2 w = lay(p); vec3 r = ruffle(p, w, dist, m); s += r.xy; float v = r.z;
        // Foam from breaking crests, only where the wind has room to work.
        foam += horses(p, w, gust) * m.x * 1.2;
        float shore = lee.y * 60.0, beach = smoothstep(1.5, 0.1, lee.z * 2.0); 
        // At the beach small waves run up and leave a scalloped line; lee.z is the depth of water over the sand.
        float depth = lee.z * 2.0, wash = 0.5 + 0.5 * sin(uTime * 0.9 + vnoise(p * 0.045) * 9.0); foam += smoothstep(0.24, 0.02, depth + 0.10 * vnoise(p * 0.35 + 3.0) - 0.07 * wash) * (0.45 + 0.75 * wash) + 0.55 * smoothstep(0.05, 0.0, abs(depth - 0.34 - 0.18 * vnoise(p * 0.11 + 9.0) + 0.12 * wash)); foam = foamy(p, foam, smoothstep(0.10, 0.75, max(length(dFdx(p)), length(dFdy(p)) * 0.35)));
        // Silt gives the bay its green. Paler inshore, clearer in the strong currents of the channel.
        vec3 body = mix(deep(p), vec3(0.085, 0.105, 0.075), beach * 0.8) + vec3(0.030, 0.055, 0.052) * sat(milk);
        s *= min(1.0, 0.95 / max(length(s), 1e-4)); writeG(body, normalize(vec3(-s.x, 1.0, -s.y)), sqrt(v * 0.5) * 2.0, 0.0, ${FLAG.WATER}.0, sat(foam) * 0.96, 1.0); }` });
    // Rings from the eye to seventy kilometres, then a few wide ones as far as the horizon of somebody who flies ten kilometres high (the last sky is where they end: horizonDip in ../engine/sky.js).
    const NEAR = 340, R = NEAR + 14, G = 288, pos = new Float32Array((R * G + 1) * 3), idx = new Uint32Array(((R - 1) * G * 2 + G) * 3); let n = 0; for (let i = 0; i < R; i++) { const r = 0.5 * Math.pow(70000 / 0.5, Math.min(i / (NEAR - 1), 1)) * 1.15 ** Math.max(i - NEAR + 1, 0); for (let j = 0; j < G; j++) { const a = (j + (i & 1) * 0.5) / G * Math.PI * 2, o = (i * G + j) * 3; pos[o] = Math.cos(a) * r; pos[o + 2] = Math.sin(a) * r; } }
    for (let i = 0; i < R - 1; i++) for (let j = 0; j < G; j++) { const a = i * G + j, b = i * G + (j + 1) % G, c = a + G, d = b + G; if (i & 1) { idx[n++] = a; idx[n++] = b; idx[n++] = d; idx[n++] = a; idx[n++] = d; idx[n++] = c; } else { idx[n++] = a; idx[n++] = b; idx[n++] = c; idx[n++] = b; idx[n++] = d; idx[n++] = c; } } for (let j = 0; j < G; j++) { idx[n++] = R * G; idx[n++] = j; idx[n++] = (j + 1) % G; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setIndex(new THREE.BufferAttribute(idx, 1)); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); this.mesh = new THREE.Mesh(geo, this.mat.main); this.mesh.name = 'water'; this.mesh.frustumCulled = false; engine.water.add(this.mesh); engine.sea = this;
  }
  // Called once a frame before anything is drawn.
  update(time) {
    const r = this.e.r;
    for (let i = 0; i < TILES.length; i++) {
      const tile = this.pTile[i], P = tile.uniforms.uWave.value; let o = 0;
      for (const w of this.sets[i]) { P[o++] = w.kx; P[o++] = w.kz; P[o++] = w.a; P[o++] = (w.p - w.w * time) % (Math.PI * 2); }
      tile.render(r, this.out[i]);
    }
    const dt = this.last === undefined ? 0 : Math.min(0.2, Math.max(0, time - this.last)); this.last = time; const f = this.pFoam.uniforms, a = this.foam[this.flip], b = this.foam[this.flip ^= 1]; f.tOld.value = a.texture; f.uKeep.value.set(Math.exp(-dt / 2.2), Math.min(dt, 0.025)); this.pFoam.render(r, b); this.u.tFoam.value = b.texture; this.u.uGust.value.set(time * 4.5, 0); for (const l of this.beaches) l.update(time);
  }
  // Boats under way: position, course and speed now, and how much the course has bent. There is room for 16: the nearest, counted in their own lengths, so that a ferry leaves its wake four times as far away as a yacht.
  wakes(boats, clock) {
    if (boats.length > MAXW) { const c = this.e.camera.position, near = b => Math.hypot(b.x - c.x, b.z - c.z) / b.wake.length; boats = boats.map(b => [near(b), b]).sort((p, q) => p[0] - q[0]).map(p => p[1]); } const past = this.past ??= {}; let n = 0; for (const b of boats) { if (n >= MAXW || b.speed < 0.4) continue; b.state ? Object.assign(past, b.state(clock - 9)) : 0; const turn = Math.atan2(past.ux * b.uz - past.uz * b.ux, past.ux * b.ux + past.uz * b.uz), run = Math.max(4, b.speed * 9); this.u.uWkA.value[n].set(b.x, b.z, b.ux, b.uz); this.u.uWkB.value[n].set(b.speed, b.wake.length, b.wake.beam, -turn / run); n++; } this.u.uWkN.value = n;
  }
  // How far the wind has come over open water, for a grid of places. dry(x, z): land, pier or hull. outer: the same map for a wider area, used where the wind enters.
  shelter([x0, z0, x1, z1], res, dry, outer = null) {
    const W = Math.round((x1 - x0) / res), H = Math.round((z1 - z0) / res), D = new Uint8Array(W * H), sum = new Float32Array(W * H), far = 8000; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) D[j * W + i] = dry(x0 + (i + 0.5) * res, z0 + (j + 0.5) * res) ? 1 : 0; const base = Math.atan2(-WIND[1], -WIND[0]); let ws = 0;
    for (const off of [-0.7, -0.35, 0, 0.35, 0.7]) { const w = Math.cos(off) ** 2, dx = Math.cos(base + off), dz = Math.sin(base + off), F = new Float32Array(W * H), wide = Math.abs(dx) >= Math.abs(dz), A = wide ? W : H, B = wide ? H : W, da = wide ? dx : dz, db = wide ? dz : dx, step = res / Math.abs(da), sl = db / Math.abs(da), sg = da > 0 ? 1 : -1; ws += w; // march away from where the wind comes from, one column at a time
      for (let s = 0; s < A; s++) { const a = sg > 0 ? A - 1 - s : s, pa = a + sg; for (let b = 0; b < B; b++) { const o = wide ? b * W + a : a * W + b; if (D[o]) { F[o] = 0; continue; } const pb = b + sl; let v; if (pa < 0 || pa >= A || pb < 0 || pb > B - 1) v = outer ? outer(x0 + ((wide ? pa : pb) + 0.5) * res, z0 + ((wide ? pb : pa) + 0.5) * res) : far; else { const b0 = Math.min(B - 2, Math.floor(pb)), f = pb - b0, i0 = wide ? b0 * W + pa : pa * W + b0, i1 = i0 + (wide ? W : 1); v = F[i0] * (1 - f) + F[i1] * f; } F[o] = Math.min(far, v + step); } } for (let i = 0; i < sum.length; i++) sum[i] += F[i] * w; }
    for (let i = 0; i < sum.length; i++) sum[i] /= ws; return { W, H, D, F: sum, box: [x0, z0, x1, z1], res };
  }
  // Check the downloaded pair and the two maps made by a preparation visit.
  // A failed read can leave a full-sized map where even the piers are open water.
  shelterIssue(maps) {
    if (!Array.isArray(maps) || maps.length !== 2) return 'the map of the harbour is missing';
    for (let i = 0; i < 2; i++) {
      const { W, H, box, res, data, name } = maps[i] ?? {}, a = data?.a?.array, area = i ? 'harbour' : 'shore';
      if (name && name !== area || !Number.isInteger(W) || !Number.isInteger(H) || W < 1 || H < 1 || !(a instanceof Uint8Array) || a.length !== W * H * 4 ||
          !Number.isFinite(res) || res <= 0 || !Array.isArray(box) || box.length !== 4 || !box.every(Number.isFinite) || W !== Math.round((box[2] - box[0]) / res) || H !== Math.round((box[3] - box[1]) / res)) return 'incomplete map of the ' + area;
      // Look at opposite corners first. There is usually no need to visit the rest.
      const end = a.length - 4;
      let dry = !a[end], wet = !!a[end], relief = !i || a[end + 2] !== a[2];
      for (let k = 0; k < end && !(wet && dry && relief); k += 4) { if (a[k]) wet = true; else dry = true; if (a[k + 2] !== a[2]) relief = true; }
      if (!dry || !wet) return 'the ' + area + ' survey has no ' + (wet ? 'land' : 'water');
      if (!relief) return 'the harbour survey has constant water depth';
    }
    return null;
  }
  // Two maps: the city's north shore at 10 m from the terrain, and the harbour at 2 m from the picture taken from above, piers and ships included. They come finished from public/world/lee.bin (tools/prepare.mjs).
  setShelter(maps) { maps.forEach((m, i) => { const t = new THREE.DataTexture(m.data.a.array, m.W, m.H, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; this.u[i ? 'tLeeN' : 'tLee'].value = t; this.u[i ? 'uLeeN' : 'uLee'].value.set(m.box[0], m.box[1], m.W * m.res, m.H * m.res); }); }
  survey(groundAt, bounce) {
    const code = f => Math.min(255, Math.round(Math.log2(1 + f / 8) / 10 * 255)), tex = (m, shore, bed) => { const d = new Uint8Array(m.W * m.H * 4); for (let i = 0; i < m.W * m.H; i++) { d[i * 4] = code(m.F[i]); d[i * 4 + 1] = shore ? Math.min(255, shore[i] / 60 * 255) : 255; d[i * 4 + 2] = bed ? Math.max(0, Math.min(255, (SEA - bed[i]) / 2 * 255)) : 255; d[i * 4 + 3] = 255; } return { W: m.W, H: m.H, box: m.box.map(v => +v), res: m.res, data: { a: { array: d } } }; };
    const wide = this.shelter([-9000, -3590, 5600, 600], 10, (x, z) => groundAt(x, z) > SEA + 0.35), { W, H, D } = wide, s = new Float32Array(W * H); for (let i = 0; i < s.length; i++) s[i] = D[i] ? 0 : 1e4; // distance to the shore, two sweeps
    for (let j = 1; j < H; j++) for (let i = 1; i < W - 1; i++) { const o = j * W + i; s[o] = Math.min(s[o], s[o - 1] + 10, s[o - W] + 10, s[o - W - 1] + 14.1, s[o - W + 1] + 14.1); } for (let j = H - 2; j >= 0; j--) for (let i = W - 2; i > 0; i--) { const o = j * W + i; s[o] = Math.min(s[o], s[o + 1] + 10, s[o + W] + 10, s[o + W + 1] + 14.1, s[o + W - 1] + 14.1); }
    const out = [tex(wide, s)]; if (!bounce?.ready || bounce.top.texture.format !== THREE.RGBAFormat) return out;
    // The height picture is RGBA16F. Three reads its half-float words into Uint16Array.
    const [bx0, bz0, bx1, bz1] = bounce.box, [tw, th] = bounce.size, rows = Math.ceil(th * 480 / (bz1 - bz0)), a = new Uint16Array(tw * rows * 4);
    this.e.r.readRenderTargetPixels(bounce.top, 0, th - rows, tw, rows, a);
    if (!a[3]) return out; // Every height has alpha one. If the read failed, use the wide map alone.
    const top = (x, z, k) => { const i = Math.floor((x - bx0) / (bx1 - bx0) * tw), j = Math.floor((bz1 - z) / (bz1 - bz0) * th) - (th - rows); return i < 0 || j < 0 || i >= tw || j >= rows ? -9 : THREE.DataUtils.fromHalfFloat(a[(j * tw + i) * 4 + k]); };
    const at = (x, z) => { const i = Math.min(W - 1, Math.max(0, Math.floor((x + 9000) / 10))), j = Math.min(H - 1, Math.max(0, Math.floor((z + 3590) / 10))); return wide.F[j * W + i]; }, fine = this.shelter([bx0, bz0, bx1, bz0 + 470], 2, (x, z) => top(x, z, 0) > SEA + 0.7, at), bed = new Float32Array(fine.W * fine.H); for (let j = 0; j < fine.H; j++) for (let i = 0; i < fine.W; i++) { let y = 0; for (const [u, v] of [[0.3, 0.3], [1.7, 0.3], [0.3, 1.7], [1.7, 1.7]]) { const h = top(bx0 + i * 2 + u, bz0 + j * 2 + v, 2); y += h < -30 ? -9 : Math.min(h, 2); } bed[j * fine.W + i] = y / 4; } return [...out, tex(fine, null, bed)];
  }
}
export const buildWater = engine => new Water(engine);
