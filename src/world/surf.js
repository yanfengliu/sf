import * as THREE from 'three';
import { gMaterial, FLAG } from '../engine/materials.js';
import { compiled } from '../engine/common.js'; import { CHOP, RUFFLE, SEA } from './water.js';

// Breaking waves on the ocean's beach, and the water that runs up the sand and back.
// A crest starts far out, gets slower and steeper as the sea gets shallower, breaks where it is higher than about four fifths of the depth, on the sandbar or nearer in, and runs on as a wall of foam. Every stretch of every wave comes a little
// earlier, later, higher or lower than the next one. All of it is a function of time and place: nothing is stored.
// The mesh hangs on the crests instead of on fixed places, so that a face keeps its shape at any distance: across the shore (columns) the wash on the sand, then for each of nine waves the trough before it, its face and its back;
// along the shore (rows) a point every metre and a half near the camera, wider and wider further off. d: metres out from the waterline, s: metres along it, from north to south (tools/bake/surf.mjs).
const WAVES = 9, HALF = 260, OUT = 340, PERIOD = 11.5;
const SURF = /* glsl */`
uniform highp sampler2D tRow; uniform vec4 uSurf, uAlong; // uSurf: seconds until wave number z reaches the sand, now (x) and a frame ago (y), height of the waves here against the open ocean (w); uAlong: place of the camera along the beach, spacing there, length, metres between two rows of the table
const float TW = ${PERIOD.toFixed(2)}, BED = 0.014, SHAL = 0.5, RG = 3.1321, OUT = ${OUT.toFixed(1)}; // the sea gets deeper by 1.4 m in a hundred; what the waves do near the sand allows for half a metre more
float depthAt(float d) { return SHAL + BED * max(d, 0.0); }
float trip(float d) { return 2.0 / (BED * RG) * (sqrt(depthAt(d)) - sqrt(SHAL)); } // seconds a crest needs from here to the sand
float spot(float r) { float q = max(r, 0.0) * BED * RG * 0.5 + sqrt(SHAL); return (q * q - SHAL) / BED; } // where a crest is so many seconds before it gets there
float ends(float s) { return smoothstep(0.0, 150.0, min(s, uAlong.z - s)); } // the surf dies away towards the rocks at both ends
float late(float n, float s) { return 3.6 * (hash12(vec2(n, 1.7)) - 0.5) + 4.6 * (vnoise(vec2(s / 260.0, n * 7.31)) - 0.5) + 1.7 * (vnoise(vec2(s / 71.0 + 9.0, n * 3.17)) - 0.5) + 7.0 * (vnoise(vec2(s / 1700.0, 3.3)) - 0.5); }
float tall(float n, float s) { return 1.4 * (0.50 + 0.80 * vnoise(vec2(n * 0.31, 5.5))) * (0.34 + 1.05 * vnoise(vec2(s / 150.0 + n * 3.7, n * 5.1)) + 0.34 * vnoise(vec2(s / 41.0 + n * 1.9, n * 2.3))) * ends(s) * uSurf.w; } // height out at sea; sets of higher waves come every minute or two
float swell(float a, float d) { return a * sqrt(sqrt(4.7 / depthAt(d))); }
float over(float a, float d) { float o = (d - 232.0) / 30.0; return swell(a, d) / (0.78 * (depthAt(d) - 1.45 * exp(-o * o))); } // more than 1: too high for the depth. The bar lies 232 m out.
float broke(float a, float d) { return smoothstep(0.98, 1.22, over(a, d)); }
// Foam: what a crest leaves behind, so many seconds after it went by, and what never quite goes away between the breakers
float trail(float age) { return step(0.001, age) * (0.40 * exp(-age / 1.4) + 0.40 * exp(-age / 15.0)); }
float rest(float d, float s) { return ends(s) * smoothstep(190.0, 20.0, d) * (0.08 + 0.85 * vnoise(vec2(s / 47.0, d / 21.0 + 3.0)) * vnoise(vec2(s / 13.0, d / 9.0))); }
struct Wave { float r, a, c, H, b; vec2 L; }; // seconds until it is there, height at sea, place of the crest, height now, how far broken, length of its face and of its back
Wave waveOf(float n, float s, float base) {
  Wave w; w.r = base + (n - uSurf.z) * TW + late(n, s); w.a = tall(n, s); w.c = spot(w.r); float h = depthAt(w.c), S = swell(w.a, w.c), o = over(w.a, w.c); w.b = smoothstep(0.98, 1.22, o); w.H = min(S, mix(S, 0.52 * h + 0.05, w.b)) * smoothstep(OUT, OUT - 70.0, w.c) * smoothstep(-1.3, 0.0, w.r) + 1e-3;
  float L = clamp(h * sqrt(h / (0.75 * w.H)), 1.5, 10.0), q = smoothstep(0.62, 1.0, o); w.L = vec2(mix(L * (1.0 - 0.62 * q), 0.34 + 0.5 * w.H, w.b), mix(L * (1.0 + 0.4 * q), 3.0 + 4.0 * w.H, w.b)); return w; }
float hump(float u) { float k = exp(-abs(u)); k = 2.0 * k / (1.0 + k * k); return k * k; }
float rise(float d, Wave w) { float x = d - w.c; return w.H * hump(x / (x > 0.0 ? w.L.y : w.L.x)); }
// The wash of one wave: how far up it is now, how far it has wetted the sand, seconds since it came, how wet that sand still is
vec4 wash(float n, float s, float base) { float t = -(base + (n - uSurf.z) * TW + late(n, s)); if (t < 0.0) return vec4(0.0, 0.0, 99.0, 0.0); float R = (6.5 + 8.0 * tall(n, s)) * (0.80 + 0.34 * vnoise(vec2(s / 12.0, n * 9.1)) + 0.13 * vnoise(vec2(s / 2.7, n * 5.3 + 7.0))), f = t < 4.6 ? sin(1.5708 * t / 4.6) : t < 14.0 ? pow(cos(1.5708 * (t - 4.6) / 9.4), 2.0) : 0.0; return vec4(R * f, t < 4.6 ? R * f : R, t, 1.0 - smoothstep(7.0, 24.0, t)); }
`;

export class Surf {
  constructor(engine, water, ocean, place = 0) {
    this.e = engine; const n = this.n = ocean.n, at = ocean.data.at.array, bed = ocean.data.bed.array, T = new Float32Array(n * 2 * 4); T.set(at.subarray(0, n * 4), 0); T.set(bed.subarray(0, n * 4), n * 4); this.high = ocean.high ?? 1;
    const row = new THREE.DataTexture(T, n, 2, THREE.RGBAFormat, THREE.FloatType); row.needsUpdate = true; this.at = at; this.step = ocean.step; this.long = (n - 1) * ocean.step;
    // Give both beaches one program. A uniform loop bound keeps the driver from expanding the full wave calculation four times.
    const u = this.u = { tRow: { value: row }, uLastRow: { value: n - 1 }, uSamples: { value: 4 }, uSurf: { value: new THREE.Vector4() }, uAlong: { value: new THREE.Vector4(0, 1.4, this.long, ocean.step) }, tS0: water.u.tS0, tS1: water.u.tS1, tS2: water.u.tS2, tS3: water.u.tS3, tFoam: water.u.tFoam, tLace: water.u.tLace, uGust: water.u.uGust };
    // Columns: which wave (-1: the wash), which part of it, where in that part. The fourth number: this row or the next.
    const cols = [0, 0.16, 0.32, 0.48, 0.62, 0.74, 0.84, 0.91, 0.96, 1].map(v => [-1, 0, v]).concat([0.02, 0.25, 0.5, 0.75, 1].map(v => [-1, 1, v])).reverse();
    cols.push([0, 0, -1]); /* the waterline once more, from the sea's side */ for (let k = 0; k < WAVES; k++) { for (const v of [0, 0.5, 0.86]) cols.push([k, 0, v]); for (const v of [2.6, 1.9, 1.4, 1.0, 0.68, 0.4, 0.18, 0]) cols.push([k, 1, v]); for (const v of [0.1, 0.28, 0.6, 1.05, 1.7]) cols.push([k, 2, v]); for (const v of [0.45, 1]) cols.push([k, 3, v]); }
    const C = cols.length, pos = new Float32Array(C * 2 * 4), idx = []; cols.forEach((c, i) => { pos.set([...c, 0], i * 8); pos.set([...c, 1], i * 8 + 4); if (i) idx.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2 - 1, i * 2, i * 2 + 1); });
    const mat = this.mat = gMaterial({ name: 'surf', uniforms: u, side: THREE.DoubleSide, vert: /* glsl */`
      in vec4 aC; uniform float uLastRow; uniform int uSamples; out vec4 vA, vB; out float vE; ${CHOP}${SURF}
      // Point of one column at place s: metres out from the waterline and height over the calm sea. A, B: what the pixels want to know
      vec2 point(vec3 C, float s, float base, vec4 bed, out vec4 A, out vec4 B, out float E) {
        A = B = vec4(0.0); E = 0.0; float foot = 0.0, came = 0.0; if (C.x < 0.0 || C.z < 0.0) for (int j = -2; j < 3; j++) { Wave w = waveOf(uSurf.z + float(j), s, base); foot += rise(0.0, w); came = max(came, trail(-w.r)); } // at the waterline itself: height of the sea, foam
        if (C.x < 0.0) {
          vec4 e = vec4(0.0, 0.0, 99.0, 0.0); float S = 0.0, g = 0.0; for (int j = -2; j < 2; j++) { vec4 q = wash(uSurf.z + float(j), s, base); if (q.x > e.x) e = q; float v = q.y * q.w; if (v > g) { g = v; S = q.y; } } e.x += 0.5; S = max(S, e.x + 0.1); E = e.x;
          float up = C.y < 0.5 ? C.z * e.x : mix(e.x, S, C.z), y = up < 7.0 ? bed.x * up / 7.0 : up < 14.0 ? mix(bed.x, bed.y, (up - 7.0) / 7.0) : up < 22.0 ? mix(bed.y, bed.z, (up - 14.0) / 8.0) : mix(bed.z, bed.w, (up - 22.0) / 10.0), film = max(e.x - up, 0.0) * 0.021;
          A = vec4(-up, s, came, 0.0); B = vec4(e.x, e.z, film, C.y < 0.5 ? 1.0 : 1.0 - C.z); return vec2(-up, y + 0.03 + film + foot * exp(-up * 0.5) * step(C.y, 0.5) * (1.0 - max(C.z, 0.0))); }
        float n = uSurf.z + C.x; Wave p = waveOf(n - 1.0, s, base), w = waveOf(n, s, base), q = waveOf(n + 1.0, s, base); float inner = spot(0.5 * (p.r + w.r)), outer = spot(0.5 * (w.r + q.r)), d, lip = 0.0, kp = 1.0, kq = 1.0;
        if (C.y < 0.5) { d = mix(inner, max(inner, w.c - 2.6 * w.L.x), C.z); if (C.z == 0.0) kq = 0.0; } else if (C.y < 1.5) { d = max(inner, w.c - C.z * w.L.x); lip = smoothstep(1.3, 0.3, C.z) * (0.6 + 0.4 * smoothstep(0.0, 0.3, C.z)); }
        else if (C.y < 2.5) { d = min(outer, w.c + C.z * w.L.y); lip = 0.35 * smoothstep(0.4, 0.05, C.z); } else { d = mix(min(outer, w.c + 1.7 * w.L.y), outer, C.z); if (C.z == 1.0) kp = 0.0; }
        float y = rise(d, w) + rise(d, p) * kp + rise(d, q) * kq, x = d - w.c, plunge = 4.0 * w.b * (1.0 - w.b) * smoothstep(0.35, 0.8, vnoise(vec2(s / 23.0, n * 2.9))); bool own = C.y > 1.5 || w.r < 0.0; // foam behind a crest is that wave's, before it the one's before
        for (int j = -2; j < 2; j++) E = max(E, wash(uSurf.z + float(j), s, base).x); E += 0.5; float edge = 0.03 + 0.021 * E; if (C.z < 0.0) { A = vec4(0.0, s, x, w.b * smoothstep(-1.7, -0.6, w.r)); B = own ? vec4(w.a, w.r, w.H, w.L.x) : vec4(p.a, p.r, w.H, w.L.x); return vec2(0.0, foot + edge); } y += edge * exp(-d / 14.0); y *= mix(1.0, 0.86 + 0.28 * vnoise(vec2(s * 0.9, n * 11.0 + base * 0.7)), w.b * hump(x / 2.5)); // the top of the foam is ragged
        d = clamp(d - lip * plunge * 0.55 * w.H, 0.0, OUT); A = vec4(d, s, x, w.b * smoothstep(-1.7, -0.6, w.r)); B = own ? vec4(w.a, w.r, w.H, w.L.x) : vec4(p.a, p.r, w.H, w.L.x); return vec2(d, y - 0.10 * w.H * smoothstep(0.0, 30.0, d)); }
      // Place of a row, and how far the rows lie apart there (gap). Each stands on a whole multiple of a power of two, so that they stay where they are while the camera moves along the beach.
      float along(float j, out float gap) { float k = abs(j), o = k, g = 1.0; if (k > 48.0) { g = pow(1.018, min(k, 208.0) - 48.0); o = 48.0 + (g - 1.0) / 0.018; if (k > 208.0) { float m = pow(1.06, k - 208.0); o += g * (m - 1.0) / 0.06; g *= m; } } gap = uAlong.y * exp2(ceil(log2(g) - 0.01)); return clamp(floor((uAlong.x + sign(j) * o * uAlong.y) / gap + 0.5) * gap, 0.0, uAlong.z); }
      void shore(float s, out vec4 at, out vec4 bed) { float i = min(s / uAlong.w, uLastRow - 0.001), f = fract(i); int k = int(i); at = mix(texelFetch(tRow, ivec2(k, 0), 0), texelFetch(tRow, ivec2(k + 1, 0), 0), f); at.zw = normalize(at.zw); bed = mix(texelFetch(tRow, ivec2(k, 1), 0), texelFetch(tRow, ivec2(k + 1, 1), 0), f); }
      vec3 world(vec4 at, vec2 q) { return vec3(at.x + at.z * q.x, ${SEA} + q.y, at.y + at.w * q.x); }
      void main() {
        float gap, s = along(float(gl_InstanceID) + aC.w - ${HALF.toFixed(1)}, gap), ds = max(gap * 0.5, 0.7); if (s + ds > uAlong.z) ds = -ds;
        // On a short beach distant rows can be wider than its full length. Sample the other end if neither step fits.
        if (s + ds < 0.0) ds = s > 0.0 ? -s : uAlong.z;
        vec4 at, bed, at2, bed2, a2, b2; shore(s, at, bed); shore(s + ds, at2, bed2); float e2;
        vec3 C = aC.xyz; bool face = C.x >= 0.0 && C.y == 1.0; float e = face ? (C.z > 0.05 ? -0.05 : 0.05) : C.z > 0.95 && C.y != 2.0 ? -0.03 : 0.03; C.z = max(C.z, 0.0) + e;
        // Evaluate the same crest here, along the shore and across it for its normal, then at the previous time for its motion.
        // Only the face of a wave and the leading edge of its wash move with the water.
        bool moving = face || C.x < 0.0 && aC.y == 0.0 && aC.z == 1.0;
        vec2 q = vec2(0.0), b = q, c = q, d = q;
        for (int k = 0; k < uSamples; k++) {
          if (k == 3 && !moving) break;
          vec2 t = point(k == 2 ? C : aC.xyz, k == 1 ? s + ds : s, k == 3 ? uSurf.y : uSurf.x, k == 1 ? bed2 : bed, a2, b2, e2);
          if (k == 0) { q = d = t; vA = a2; vB = b2; vE = e2; }
          else if (k == 1) b = t;
          else if (k == 2) c = t;
          else d = t;
        }
        vec3 w = world(at, q), U = (world(at2, b) - w) * sign(ds), V = (world(at, c) - w) * sign(e) * (C.x < 0.0 || face ? -1.0 : 1.0);
        vec3 N = dot(V, V) > 1e-8 ? normalize(cross(V, U)) : vec3(0.0, 1.0, 0.0); if (N.y < 0.0 && !face) N = -N;
        vec3 pw = world(at, d);
        if (vA.x > 0.0) { float c = chop(w.xz, length(w.xz - uCam.xz), vec2(1.0)) * smoothstep(8.0, 200.0, vA.x); w.y += c; pw.y += c; } emit(w, pw, N);
        if (vA.x <= 0.0) gl_Position = projectionMatrix * viewMatrix * vec4(mix(w, uCam, max(min(0.22 / max(length(w - uCam), 0.5), 0.3), min(0.16 / max(uCam.y - w.y, 0.5), 0.2))), 1.0); // the film lies a finger's breadth over sand whose facets are a hand high: along the line of sight it comes forward until it wins, also when seen from afar and low
      }`, frag: /* glsl */`
      in vec4 vA, vB; in float vE; ${RUFFLE}${SURF}
      void main() {
        vec2 p = vWorld.xz; float dist = length(vWorld - uCam), d = vA.x, far = smoothstep(0.10, 0.75, max(length(dFdx(p)), length(dFdy(p)) * 0.35)); vec3 N = normalize(vN); const vec3 SAND = vec3(0.112, 0.092, 0.066), MUD = vec3(0.150, 0.146, 0.108); float patchy = 0.72 + 0.5 * vnoise(vec2(vA.y / 9.0, d / 26.0 + 11.0));
        vec2 q = vec2(vA.y * 0.80, (d + vE * exp(-max(d + vE, 0.0) / 42.0)) * 1.10 + 0.12 * uTime); // threads of foam ride up the beach with the water and back, torn longer the further it runs
        if (d <= 0.0) { float up = -d, deep = vB.x - up - (0.42 * vnoise(vec2(vA.y * 1.9, vB.x * 0.6)) + 0.16 * vnoise(vec2(vA.y * 6.3, vB.x * 1.7))) * smoothstep(0.0, 1.5, vB.x), w = vB.w, t = vB.y;
          if (deep <= 0.0) { if (ign(gl_FragCoord.xy, uFrameNo) > w * 1.5) discard; writeG(SAND, N, mix(0.34, 0.03, sat(w * 1.6)), 1.0, ${FLAG.WATER}.0, 0.0, 1.0); return; } // sand the water has just left: a mirror until it dries
          // Up the beach runs a lip of foam; behind it the water is clear, with threads of foam that tear as it goes back.
          float young = smoothstep(9.0, 3.0, t), lip = max(smoothstep(0.16, 0.05, deep) * (0.35 + 0.65 * young), exp(-deep / (0.5 + 1.1 * vnoise(p * 0.7))) * young), old = 0.55 * exp(-t / 5.0) + 0.24, line = smoothstep(0.35, 0.0, abs(deep - 1.6 - 2.2 * vnoise(p * 0.21 + 5.0))) * 0.3, foam = max(smoothstep(0.13, 0.05, deep) * 0.9 * young, foamy(q, max(mix(min((vA.z + rest(0.0, vA.y)) * patchy, 0.92), old + line, smoothstep(0.0, 7.0, up)), lip), far) * mix(0.60 + 0.33 * exp(-t / 6.0), 0.62 + 0.30 * young, smoothstep(0.0, 4.0, up)));
          vec3 r = ruffle(p, lay(p), dist, vec4(0.0, 0.04, 0.10, 0.30)); writeG(mix(SAND, MUD, max(1.0 - exp(-max(vB.z, 0.0) * 5.0), smoothstep(5.0, 0.0, up))), normalize(N + vec3(-r.x, 0.0, -r.y)), sqrt(r.z * mix(0.5, 0.12, smoothstep(0.0, 5.0, up))) * 2.0, 0.0, ${FLAG.WATER}.0, sat(foam) * 0.96, 1.0); return; }
        // Foam: the roller, lumpy and tumbling down its face, and the net behind it
        float x = vA.z, b = vA.w, age = max(trip(d) - vB.y, 0.0), roller = b * smoothstep(-3.4, -1.7, x / max(vB.w, 0.2)) * smoothstep(1.2 + 1.3 * vB.z, 0.1, x), lump = vnoise(vec2(vA.y * 1.3, x * 1.9 + uTime * 1.7)) * 0.5 + vnoise(vec2(vA.y * 3.7, x * 4.6 - uTime * 2.3)) * 0.3 + vnoise(vec2(vA.y * 9.1, x * 9.7 + uTime * 3.1)) * 0.2, big = vnoise(vec2(vA.y * 0.45, x * 0.8 + uTime * 0.9)) * 0.6 + vnoise(vec2(vA.y * 0.17, x * 0.4 + 7.0)) * 0.4;
        if (far < 0.5 && roller > 0.01) { vec2 g = vec2(vA.y * 0.36 + 0.10 * big, x * 0.27 + uTime * 0.31); vec2 h = texture(tLace, g).rg, k = texture(tLace, g * 3.1 + vec2(0.0, uTime * 0.23)).rg; lump = mix(lump, 0.30 + 0.45 * lump + 0.42 * (1.0 - h.x) * (0.55 + 0.45 * lump) + 0.24 * (k.y - 0.4) - 0.16 * k.x, 1.0 - 2.0 * far); } // up close: clots, holes and spray instead of cotton wool
        float net = foamy(q, min((trail(age) * broke(vB.x, d) + rest(d, vA.y)) * patchy, 0.92), far), foam = max(net * (0.60 + 0.33 * exp(-age / 6.0)), smoothstep(0.16, 0.60, roller * (0.55 + 0.9 * lump)) * mix(0.42 + 0.75 * lump, 0.80, far) * (0.56 + 0.75 * big) * (0.50 + 0.50 * smoothstep(-3.0, -0.8, x / max(vB.w, 0.2))));
        vec4 m = vec4(1.0); float gust = gusty(p, m), sea = max(smoothstep(150.0, 325.0, d), 1.0 - ends(vA.y)); m = mix(vec4(0.0, 0.04, 0.10, 0.30), m * mix(vec4(0.12, 0.45, 0.75, 0.8), vec4(1.0), smoothstep(20.0, 260.0, d)), smoothstep(0.0, 26.0, d)); vec2 w = lay(p); vec3 r = ruffle(p, w, dist, m); foam += horses(p, w, gust) * 1.2 * sea;
        N.xz += (vec2(vnoise(vec2(vA.y * 1.7, x * 2.1 + uTime)), vnoise(vec2(vA.y * 1.7 + 50.0, x * 2.1 + uTime))) + 0.5 * vec2(vnoise(vec2(vA.y * 6.1, x * 6.7 + uTime * 2.0)), vnoise(vec2(vA.y * 6.1 + 50.0, x * 6.7 + uTime * 2.0))) - 0.75) * 1.1 * roller; vec2 s = -N.xz / max(N.y, 0.25) + r.xy; s *= min(1.0, 2.4 / max(length(s), 1e-4));
        // Sand in the water near the beach; light that comes through a thin crest, for whoever stands before it
        vec3 body = mix(mix(MUD, vec3(0.032, 0.060, 0.051), sqrt(smoothstep(0.0, 190.0, d))), deep(p), sea) + vec3(0.008, 0.030, 0.022) * sat((vWorld.y - ${SEA}) / max(vB.z, 0.4) * 1.3 - 0.45) * smoothstep(0.35, 0.08, abs(uCam.y - vWorld.y) / max(dist, 1.0)) * (1.0 - b);
        writeG(body, normalize(vec3(-s.x, 1.0, -s.y)), sqrt(r.z * 0.5) * 2.0, 0.0, ${FLAG.WATER}.0, sat(foam) * 0.96, 1.0); }` });
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('aC', new THREE.BufferAttribute(pos, 4)); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(C * 2 * 3), 3)); g.setIndex(idx); g.instanceCount = HALF * 2; { const a = [at[0], at[1]], b = [at[n * 4 - 4], at[n * 4 - 3]], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; let r = 0; for (let i = 0; i < n; i++) r = Math.max(r, Math.hypot(at[i * 4] - m[0], at[i * 4 + 1] - m[1])); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(m[0], SEA, m[1]), r + OUT + 30); }
    this.mesh = new THREE.Mesh(g, mat.main); this.mesh.name = 'surf';
    // Until its shader is built the plain sea reaches up to the beach; then it makes room for the waves.
    this.open = () => compiled(engine.r, mat.main).then(() => { water.beach(place, this); engine.water.add(this.mesh); });
  }
  // Called once a frame, before anything is drawn.
  update(time) {
    const { x, z } = this.e.camera.position, A = this.at, last = this.last ?? time; this.last = time; const n = Math.floor(time / PERIOD), base = n * PERIOD; this.u.uSurf.value.set(base - time, base - last, n % 4096, this.high);
    // the nearest place on the beach
    const i = Math.min(this.n - 1, Math.max(0, Math.round((z - A[1]) / (A[(this.n - 1) * 4 + 1] - A[1]) * (this.n - 1)))); let best = 1e9, k = i; for (let j = Math.max(0, i - 60); j <= Math.min(this.n - 1, i + 60); j++) { const d = Math.hypot(x - A[j * 4], z - A[j * 4 + 1]); if (d < best) { best = d; k = j; } }
    const gap = 1.4 * 2 ** Math.min(4, Math.max(0, Math.floor(Math.log2(best / 110)))); this.u.uAlong.value.x = Math.round(k * this.step / gap) * gap; this.u.uAlong.value.y = gap; this.mesh.visible = best < 16000;
  }
}
