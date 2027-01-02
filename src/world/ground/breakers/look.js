// The breaking sea before rocks and walls: how a patch of it bends (vertex) and what one sees on it (fragment). What the waves do is in swell.js.
// Where no swell gets to, and at the borders of its box, this is exactly the sea of water.js, so that one runs into the other unseen.
import * as THREE from 'three';
import { gMaterial, FLAG } from '../../../engine/materials.js';
import { CHOP, RUFFLE, SEA } from '../../water.js';
import { SWELL } from './swell.js';
import { STEEP, TILE } from './foam.js';

const SHARED = /* glsl */`
uniform sampler2D tSkin, tLee; uniform vec4 uLee; uniform int uThree;
/* as in water.js: how far the wind has come over open water, and what that makes of the four tiles of waves */
vec4 force(vec2 p) { float v = textureLod(tLee, (p - uLee.xy) / uLee.zw, 0.0).r; return vec4(smoothstep(0.60, 0.95, v), smoothstep(0.30, 0.72, v), 0.10 + 0.90 * smoothstep(0.12, 0.55, v), 0.20 + 0.80 * smoothstep(0.08, 0.50, v)); }
/* how much of a crest is a tumbling heap of foam at a place */
float roller(Wave w) { return w.b * smoothstep(-1.7, -0.8, w.d / w.L.x) * smoothstep(1.2 + 1.9 * w.H, 0.15, w.d); }
/* the heap rolls: its skin runs forward over the top and down the face. Where a place of it lies on the tile */
vec2 rolled(Wave w, float s, float now, float n) { return vec2(s + n * 1.37, w.d * 1.15 + now * 1.55 + 0.5 * w.k.w) / ${TILE.toFixed(1)}; }
`;
const VERT = at => /* glsl */`
in vec3 position; in vec4 aBox; uniform vec4 uEye; out vec4 vF, vP; out vec4 vForce; out float vSteep; ${CHOP}${SWELL(at)}${SHARED}
/* height over the calm sea, and metres the water is thrown forward */
vec2 top(vec2 p, vec4 f, float steep, float now, float cell) {
  float s = p.y - BOX.y, N = floor((now - f.x) / PER), y = 0.0, go = 0.0, lod = max(log2(cell * 256.0), 0.0), A = 1.5 * f.z * uBeat.z;
  for (int j = 0; j < uThree; j++) { float n = N + 1.0 - float(j); Wave w = waveAt(n, f, s, now); w.L = max(w.L, vec2(0.9, 1.5) * cell); float u = w.d / (w.d < 0.0 ? w.L.x : w.L.y), h = hump(u), r = roller(w), q = (w.d + 3.0 * w.L.x) / (2.2 * w.L.x);
    y += w.H * (h - 0.13 * exp(-q * q)); go += w.H * h * h * h * (0.30 * (1.0 - w.b) + 4.6 * w.b * (1.0 - w.b) * w.k.z);
    if (r > 0.01) { vec2 t = rolled(w, s, now, n); y += r * w.H * (1.15 * (textureLod(tSkin, t * 0.31, lod).r - 0.45) + 0.40 * (textureLod(tSkin, t * 1.3, lod).r - 0.45) + 0.55 * (vnoise(vec2(s * 0.37 + n * 5.0, now * 0.9 + w.d * 0.2)) - 0.5)); }
    y += A * w.k.y * (steep * 1.15 * pile(w.t) * exp(-max(f.w, 0.0) / 3.2) + (1.0 - steep) * 0.40 * climb(w.t) * exp(-max(f.w, 0.0) / 8.0)); }
  return vec2(f.y > 0.0 ? max(y, 0.20 * smoothstep(0.0, 0.5, f.y) - f.y) : y, go); } /* a film stays on what the calm sea covers */
void main() {
  float c = aBox.z; vec2 p = aBox.xy + position.xy * c;
  for (int i = 0; i < uThree; i++) { float m = smoothstep(0.62, 0.95, distance(vec3(p.x, ${SEA}, p.y), uEye.xyz) / (uEye.w * c)); if (m <= 0.0) break; c *= 2.0; vec2 o = p - BOX.xy; p -= (o - floor(o / c + 1e-3) * c) * m; } /* the corners slide onto the next coarser grid before that takes over */
  float e = max(0.5 * c, 0.10); vec4 f = field(p), fx = field(p + vec2(e, 0.0)), fz = field(p + vec2(0.0, e)); vec2 g = vec2(fx.x - f.x, fz.x - f.x) / e, dir = g / max(length(g), 1e-4); float steep = textureLod(tShore, (p - BOX.xy) * BOX.zw, 0.0).r;
  vec2 a = top(p, f, steep, uBeat.x, c), b = top(p + vec2(e, 0.0), fx, steep, uBeat.x, c), d = top(p + vec2(0.0, e), fz, steep, uBeat.x, c), o = top(p, f, steep, uBeat.y, c);
  vForce = force(p); float calm = mix(0.4, 1.0, smoothstep(1.5, 9.0, f.y)), r = chop(p, distance(p, uCam.xz), vForce.xy) * mix(1.0, calm, f.z);
  vec3 P = vec3(p.x + dir.x * a.y, ${SEA} + r + a.x, p.y + dir.y * a.y), X = vec3(e + dir.x * (b.y - a.y), b.x - a.x, dir.y * (b.y - a.y)), Z = vec3(dir.x * (d.y - a.y), d.x - a.x, e + dir.y * (d.y - a.y));
  vF = f; vP = vec4(p, dir); vSteep = steep; emit(P, vec3(p.x + dir.x * o.y, ${SEA} + r + o.x, p.y + dir.y * o.y), normalize(cross(Z, X)));
}`;
const FRAG = at => /* glsl */`
in vec4 vF, vP; in vec4 vForce; in float vSteep; ${RUFFLE}${SWELL(at)}${SHARED}
/* old foam: a net of bubbles round open water. How far a place lies from the seam between two bubbles; much: how much foam is left, from a closed sheet with holes down to single torn rings */
float seam(vec2 p) { vec2 i = floor(p), f = p - i; float a = 9.0, b = 9.0; for (int n = 0; n < uThree * 3; n++) { vec2 o = vec2(n % 3 - 1, n / 3 - 1), r = o + 0.12 + 0.76 * hash22(i + o + 91.0) - f; float l = dot(r, r); if (l < a) { b = a; a = l; } else if (l < b) b = l; } return sqrt(b) - sqrt(a); }
float net(vec2 p, float much, float far) { vec2 q = p + 0.35 * (vec2(vnoise(p * 1.1), vnoise(p * 1.1 + 40.0)) - 0.5) + 0.10 * (vec2(vnoise(p * 4.3), vnoise(p * 4.3 + 17.0)) - 0.5); float whole = smoothstep(0.10, 0.50, much + 0.75 * (vnoise(p * 0.33 + 8.0) - 0.5) + 0.35 * (vnoise(p * 1.7 + 3.0) - 0.5)); if (whole < 0.01) return 0.0; float w = (0.03 + 0.42 * much * much) * (0.45 + 1.1 * vnoise(p * 2.3 + 11.0)), e = 0.02 + 0.5 * far, a = smoothstep(w + e, w * 0.45, seam(q * 0.95)), b = smoothstep(w * 1.25 + e, w * 0.5, seam(q * 2.7 + 5.0)) * smoothstep(0.16, 0.50, much + 0.5 * (vnoise(p * 0.9 + 21.0) - 0.5)); return mix(max(a, 0.85 * b), 0.55 * much, far) * whole * (0.80 + 0.35 * vnoise(p * 9.0)); }
void main() {
  vec2 p = vP.xy, in_ = (p - BOX.xy) * BOX.zw; if (min(in_.x, in_.y) < 0.0 || max(in_.x, in_.y) > 1.0) discard;
  vec4 f = vF; float s = p.y - BOX.y, now = uBeat.x, dist = length(vWorld - uCam), far = smoothstep(0.10, 0.75, max(length(dFdx(p)), length(dFdy(p)) * 0.35)), N = floor((now - f.x) / PER), thick = vWorld.y - ${SEA} + f.y, A = 1.5 * f.z * uBeat.z; vec2 dir = vP.zw / max(length(vP.zw), 1e-3);
  if (thick < -0.9) discard;
  float lace = 0.0, dense = 0.0, milk = 0.0, keep = 1.0, glass = 0.0; vec2 lean = vec2(0.0), side = vec2(-dir.y, dir.x);
  for (int j = 0; j < uThree; j++) { float n = N + 1.0 - float(j); Wave w = waveAt(n, f, s, now); if (w.t < -4.0) continue; float a = max(w.t, 0.0), on = step(0.0, w.t), much = A * w.k.y, r = roller(w);
    /* what a crest leaves behind: first a sheet of foam, then a net that tears; where it hits rock the sheet spreads from there */
    float left = w.b * on * (0.58 * exp(-a / 1.5) + 0.40 * exp(-a / 5.5) + 0.20 * exp(-a / 18.0)) * (0.40 + 0.70 * vnoise(vec2(s / 11.0 + 5.1 * n, f.x * 0.9 + 2.3 * n)) + 0.50 * vnoise(vec2(s / 3.1 + 2.1 * n, f.x * 1.9 + 4.3 * n))), reach = 1.0 + 7.0 * (1.0 - exp(-a / 2.0)), hit = vSteep * much * smoothstep(0.0, 0.2, w.t) * exp(-max(f.w, 0.0) / reach) * (1.5 * exp(-a / 2.0) + 0.40 * exp(-a / 6.0));
    float film = (1.0 - vSteep) * much * on * smoothstep(6.0, 0.0, f.w) * (0.9 * exp(-a / 3.0) + 0.3 * exp(-a / 9.0));
    vec2 ride = dir * (w.c * 0.42 * (1.0 - exp(-a / 1.2)) * w.b - 0.28 * a), q = p - ride + 29.0 * vec2(hash12(vec2(n, 3.0)), hash12(vec2(n, 8.0))); q += 0.5 * (vec2(vnoise(q * 0.45 + 0.21 * a), vnoise(q * 0.45 + 30.0 - 0.17 * a)) - 0.5);
    float all = (left + hit + film) * keep; if (all > 0.05) { float old = smoothstep(0.8, 3.0, a), fresh = old < 1.0 ? foamy(q, min(all, 1.05), far) : 0.0, torn = old > 0.0 ? net(q, min(all, 1.0), far) : 0.0; lace = max(lace, mix(fresh, torn, old) * (0.66 + 0.34 * exp(-a / 5.0))); } milk += (left + hit) * keep * exp(-a / 7.0);
    /* the heap itself, and the sheet right behind it: bubbles on bubbles */
    float sheet = max(r, sat(1.5 * (left + hit + film) - 0.55) * keep); if (sheet > 0.01) { vec2 t = r > 0.02 ? rolled(w, s, now, n) : q / ${TILE.toFixed(1)}; vec4 u = texture(tSkin, t * 0.31), v = texture(tSkin, mat2(0.86, 0.51, -0.51, 0.86) * t * 1.1 + 0.37); float h = 0.62 * u.r + 0.38 * v.r, tear = 0.55 * u.a + 0.45 * v.a, c = smoothstep(0.0, mix(0.20, 0.42, far), sheet * 1.72 - 0.55 * mix(tear, 0.5, far) - 0.62 * mix(1.0 - v.r, 0.5, far)); c *= mix(0.58 + 0.46 * smoothstep(0.12, 0.70, h), 0.88, far);
      if (c > dense) { dense = c; vec2 g = ((u.gb - 0.5) * 0.9 + (v.gb - 0.5) * 0.55) * ${(2 * STEEP).toFixed(1)}; lean = (side * g.x - dir * g.y) * smoothstep(0.1, 0.6, c); } }
    glass = max(glass, (1.0 - w.b) * smoothstep(0.55, 1.0, hump(w.d / (w.d < 0.0 ? w.L.x : 0.35 * w.L.y))) * smoothstep(0.30, 0.62, w.H / max(f.y, 0.5))); keep *= 1.0 - 0.92 * w.b * smoothstep(-0.25, 0.35, w.t); }
  vec4 m = vForce; float gust = gusty(p, m); m *= mix(vec4(1.0), mix(vec4(0.20, 0.50, 0.80, 0.85), vec4(1.0), smoothstep(2.0, 10.0, f.y)), f.z); vec2 w = lay(p); vec3 r = ruffle(p, w, dist, m); float foam = max(lace, dense); foam = max(foam, foamy(p, horses(p, w, gust) * m.x * 1.2, far));
  /* along the rock it never stops, and the edge of the sheet on the sand is a string of bubbles */
  float ring = vSteep * f.z * smoothstep(2.6, 0.2, f.w + 1.6 * (vnoise(p * 0.55) - 0.5)); foam = max(foam, foamy(p + 0.3 * vec2(vnoise(p * 0.6 + uTime * 0.31), vnoise(p * 0.6 + 40.0 - uTime * 0.27)), ring * 0.75, far)); float lip = (1.0 - vSteep) * smoothstep(0.075, 0.02, thick + 0.03 * (vnoise(p * 5.0) - 0.5)) * step(-0.1, thick) * f.z * step(f.y, 0.35); foam = max(foam, 0.85 * lip);
  vec3 U = normalize(vN); U.y = max(U.y, 0.16); vec2 slope = -U.xz / U.y + r.xy * (1.0 - 0.8 * sat(dense)) - lean; slope *= min(1.0, 2.6 / max(length(slope), 1e-4));
  /* sand and bubbles in it near the shore; a thin sheet shows the sand; light comes through a crest that has not broken, for whoever looks against the sun */
  vec3 view = normalize(vWorld - uCam), body = mix(deep(p), vec3(0.052, 0.086, 0.064), f.z * smoothstep(9.0, 2.0, f.y) * 0.85); body += vec3(0.060, 0.098, 0.086) * sat(milk) * f.z; body = mix(vec3(0.118, 0.096, 0.068), body, smoothstep(0.0, 0.7, thick)); float through = sat(0.55 + 0.9 * dot(normalize(view.xz + 1e-5), normalize(uSunDir.xz + 1e-5))); body += vec3(0.034, 0.110, 0.076) * glass * through * smoothstep(0.55, 0.15, abs(view.y));
  writeG(body, normalize(vec3(-slope.x, 1.0, -slope.y)), sqrt(r.z * 0.5) * 2.0, 0.0, ${FLAG.WATER}.0, sat(foam) * 0.96, 1.0);
}`;
export const breakerMaterial = (at, uniforms) => gMaterial({ name: 'breakers ' + at.name, uniforms: { ...uniforms, uThree: { value: 3 } }, side: THREE.DoubleSide, vert: VERT(at), frag: FRAG(at) });
