// Draws the petals that have come loose (./fall.js): thin, a little hollow, with veins that run out from the foot like a fan. The sun shines through them; those that have lain for some minutes turn brown from the edge.
//   const d = await openFallen(engine)
//   d.draw([{ trip, fade, now, was }])       now and was: { C, A } this moment and one picture ago
import * as THREE from 'three';
import { FLAG, gMaterial } from '../../../../engine/materials.js';
import { compiled } from '../../../../engine/common.js';
import { BLOOM } from '../veg.js';
import { Flock, body, placed } from './flock.js';

const ACROSS = 8, ALONG = 9;
const VERT = /* glsl */`
in vec4 aP, iC, iY, iZ, iT, jC, jY, jZ; uniform mat4 uClip, uNow, uWas; uniform vec3 uAt; out vec4 vP; out vec3 vThere; flat out vec4 vT, vB;
// Half the width at v: narrow at the foot, broadest above the middle, blunt or with a small point
float half_(float v, float k) { return 0.56 * pow(max(sin(3.14159265 * pow(v, 1.0 + 0.35 * k)), 0.0), 0.62) * (0.62 + 0.38 * smoothstep(0.0, 0.35, v)); }
vec3 spot(vec2 q, float k) { float w = half_(q.y, k), x = q.x * w; return vec3(x, 0.34 * x * x + 0.16 * (q.y - 0.5) * (q.y - 0.5) + 0.022 * sin(q.y * 11.0 + k * 40.0) * q.x * q.x * sign(q.x), 0.5 - q.y); }
void main() {
  float k = iT.w; vec2 q = aP.xy; vec3 p0 = spot(q, k), e1 = spot(q + vec2(0.05, 0.0), k) - spot(q - vec2(0.05, 0.0), k), v = vec3(0.0); float a = clamp(q.y, 0.06, 0.94); vec3 e2 = spot(vec2(q.x, a + 0.05), k) - spot(vec2(q.x, a - 0.05), k); if (length(e1) < 1e-4) e1 = vec3(1.0, 0.0, 0.0); vec3 n = normalize(cross(e1, e2)); if (n.y < 0.0) n = -n;
  vec3 X = cross(iY.xyz, iZ.xyz), W = cross(jY.xyz, jZ.xyz), p = iC.xyz + (X * p0.x + iY.xyz * p0.y + iZ.xyz * p0.z) * iC.w, was = jC.xyz + (W * p0.x + jY.xyz * p0.y + jZ.xyz * p0.z) * iC.w;
  vP = vec4(q, p0.x, half_(q.y, k)); vT = iT; vB = vec4(iY.w, iZ.w, jC.w, jY.w); vThere = p;
#ifdef SHADOW
  p -= toLight(uAt + p) * 0.001; /* a little below itself, or it would lie in its own shade */
#else
  vWorld = uAt + p; vN = X * n.x + iY.xyz * n.y + iZ.xyz * n.z; vCur = uNow * vec4(p, 1.0); vPrv = uWas * vec4(was, 1.0);
#endif
  gl_Position = uClip * vec4(p, 1.0);
}`;
const FRAG = /* glsl */`
in vec4 vP; in vec3 vThere; flat in vec4 vT, vB; uniform vec3 uEye; ${BLOOM}
float dn(float f) { return fract(52.9829189 * fract(dot(gl_FragCoord.xy + 5.588238 * f, vec2(0.06711056, 0.00583715)))); }
float h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float soft(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
void main() {
  if (dn(uFrameNo) >= vB.x) discard; vec3 V = normalize(uEye - vThere), N = normalize(vN); if (dot(N, V) < 0.0) N = -N; float k = vT.w, px = length(fwidth(vP.xy)), near = 1.0 - smoothstep(0.03, 0.12, px);
  // a fan of nine veins, and the wide net between them
  float a = vP.z / max(0.10 + 0.62 * vP.y, 0.05) * 7.0 + 0.6 * (soft(vP.xy * 3.0 + k * 50.0) - 0.5), f = abs(fract(a) - 0.5), vein = smoothstep(0.36, 0.49, f) * smoothstep(1.0, 0.75, vP.y) * near, edge = 1.0 - abs(vP.x), rim = 1.0 - min(edge * vP.w * 2.0, min(vP.y, 1.0 - vP.y) * 1.6);
  vec3 c = bloom(ofHead(vT.rgb, vB.z, 1.0), vB.w, k, 0.5 * rim) * (0.90 + 0.16 * soft(vP.xy * vec2(2.0, 3.0) + k * 90.0)); c = mix(c, c * c * 0.9 + c * 0.25, 0.35 * vein); c = mix(c, vec3(0.72, 0.74, 0.50), 0.30 * smoothstep(0.24, 0.0, vP.y));
  float dry = smoothstep(0.85, 1.25, vB.y * 1.15 + 0.42 * rim + 0.30 * (soft(vP.xy * 6.0 + k * 30.0) - 0.5)); c = mix(c, mix(vec3(0.250, 0.150, 0.075), vec3(0.120, 0.070, 0.040), soft(vP.xy * 9.0 + k * 10.0)), 0.85 * dry);
  float sun = dot(N, uSunDir); if (sun < 0.0) { // the sun is on the other side: it comes through, deeper in colour
    vec3 M = -N; float d = dot(M, -V), nl = -sun; if (d < 0.33) M = normalize(M + V * d) * 0.944 - V * 0.33; float m = dot(M, uSunDir); if (m < 0.2) { M = normalize(M + uSunDir * (0.2 - m)); m = max(dot(M, uSunDir), 0.12); }
    writeG(min(mix(c * c * 1.10 + c * 0.10, c * 0.10, 0.7 * dry) * (1.0 - 0.35 * vein) * (0.15 + 0.85 * nl) / m, vec3(0.93)), M, 0.7, 0.0, ${FLAG.SHADED}.0, 1.0, 1.0); return; }
  float back = dot(N, V); if (back < 0.12) N = normalize(N + V * (0.12 - back)); writeG(c, N, 0.62, 0.0, ${FLAG.SHADED}.0, 1.0, 0.95);
}`;
const SHADE = /* glsl */`flat in vec4 vB; uniform float uFrameNo; out vec4 o; void main() { float h = hash12(gl_FragCoord.xy + 13.7 * mod(uFrameNo, 61.0)); if (h >= vB.x || h < 0.25) discard; o = vec4(1.0); }`; // a quarter of the sun goes through
class Fallen {
  async open(engine) {
    const P = [], I = [], w = ACROSS + 1; for (let j = 0; j <= ALONG; j++) for (let i = 0; i <= ACROSS; i++) P.push(i / ACROSS * 2 - 1, (1 - Math.cos(j / ALONG * Math.PI)) / 2, 0, 0); for (let j = 0; j < ALONG; j++) for (let i = 0; i < ACROSS; i++) { const a = j * w + i; I.push(a, a + 1, a + w + 1, a, a + w + 1, a + w); }
    const uniforms = placed(), { main: mat, shadow: shade } = gMaterial({ name: 'petal-loose', vert: VERT, frag: FRAG, shadowFrag: SHADE, uniforms, side: THREE.DoubleSide }), ready = compiled(engine.r, mat, shade);
    this.all = await new Flock(engine, { name: 'petal-loose', most: 64, rows: ['iC', 'iY', 'iZ', 'iT', 'jC', 'jY', 'jZ'], mat, shade, uniforms }).open({ attributes: { aP: [Float32Array.from(P), 4] }, index: Uint16Array.from(I) }); await ready; return this;
  }
  draw(list, t = 0) { this.all.draw(list, (D, i, b, O) => { const { trip: T } = b; body(D, i, b.now, O, T.size, b.fade, Math.min(1, Math.max(0, (t - T.begin) / T.long))); D[i + 12] = T.tint[0]; D[i + 13] = T.tint[1]; D[i + 14] = T.tint[2]; D[i + 15] = T.seed; body(D, i + 16, b.was, O, T.phase, T.age, 0); }); }
  casts(near) { this.all.casts(near); }
  hide() { this.all.hide(); }
}
export const openFallen = engine => new Fallen().open(engine);
