// What all surfaces near the lens share (brick.js and its neighbours): how they stand before the house's own picture of the same wall, where they give way to it, what years have left on them, and the light that lit windows throw on whatever lies beside them.
import * as THREE from 'three';
import { FLAG } from '../../../engine/materials.js';
import { LIGHTS } from '../lights.js';

export const PANES = 6; // lit windows that count at once
// Shared by all programs here, set once a picture (../walls.js). uReach: metres from the lens where the house's own picture of a wall has taken over again. uKeen: how wide a pixel counts: 1, and less in a recording, where every picture is the mean of many that are a fraction of a pixel apart, so that finer things survive. uWinA: a corner of a pane and how far it has come into play; uWinB: along the pane, and its height; uWinC: its light.
export const own = { uReach: { value: 14 }, uKeen: { value: 1 }, uWinN: { value: 0 }, uWinA: { value: Array.from({ length: PANES }, () => new THREE.Vector4()) }, uWinB: { value: Array.from({ length: PANES }, () => new THREE.Vector4()) }, uWinC: { value: Array.from({ length: PANES }, () => new THREE.Vector4()) }, uRake: { value: new THREE.Vector4(0, 0, 0, 0) }, uBorn: { value: 1 } };

// aT: along the wall, w: which way the third axis turns. aR: where this stretch of wall begins and ends, how far (metres) it has to stand before what the house itself draws there, and for the sides of something round, whose corners look apart, how steep the look on them is taken to be at least.
// It lies exactly on the wall, for else it would shift against the frames of the windows when one walks by. Only its depth says that it is nearer, just as if the whole plane had been moved: that is one factor for all of the plane.
export const TOUCH_VERT = /* glsl */`
in vec3 position; in vec4 aN, aT, aCol, aTint, aUv, aR, aSd;
#ifndef SHADOW
flat out vec4 vS, vR; flat out vec3 vTan, vBin; flat out vec2 vW; out vec3 vCol, vTint; out vec4 vUv; out float vAo;
#endif
void main() {
  vec3 n = normalize(aN.xyz);
#ifndef SHADOW
  vS = aSd; vR = aR; vTan = normalize(aT.xyz); vBin = cross(n, vTan) * sign(aT.w); vW = vec2(aCol.a, aTint.a); vCol = aCol.rgb; vTint = aTint.rgb * 2.0; vUv = aUv; vAo = aN.w;
#endif
  emit(position, position, n); vec3 to = relTo(position); float off = max(-dot(n, to), aR.w * length(to)); gl_Position.z *= off > aR.z * 1.5 ? off / (off - aR.z) : 3.0;
}`;
export const TOUCH_FRAG = /* glsl */`
flat in vec4 vS, vR; flat in vec3 vTan, vBin; flat in vec2 vW; in vec3 vCol, vTint; in vec4 vUv; in float vAo;
uniform float uReach, uKeen, uBorn; uniform int uWinN; uniform vec4 uWinA[${PANES}], uWinB[${PANES}], uWinC[${PANES}], uRake;
${LIGHTS}
vec3 lin(vec3 c) { return c * (c * (c * 0.305306011 + 0.682171111) + 0.012522878); }
float h1(float n) { return fract(sin(n * 91.3458) * 47453.5453); }
// Noise with its slope: value, along x, along y.
vec3 slope(vec2 p) { vec2 i = floor(p), f = p - i, u = f * f * (3.0 - 2.0 * f), d = 6.0 * f * (1.0 - f); vec4 c = texelFetch(tNoise, ivec2(i) & 255, 0); vec2 m = mix(c.xz, c.yw, u.x); return vec3(mix(m.x, m.y, u.y), d.x * mix(c.y - c.x, c.w - c.z, u.y), d.y * (m.y - m.x)); }
// Share of a pixel w wide that lies in a..b of a pattern repeating every P. Far away it settles at the pattern's true average.
float rowOf(float x, float P, float a, float b, float w) { vec2 X = vec2(x - 0.5 * w, x + 0.5 * w), f = floor(X / P), I = f * (b - a) + clamp(X - f * P, a, b); return (I.y - I.x) / max(w, 1e-5); }
// What rain and years leave on a wall, the same sum as in ../material.js: h: metres above the ground and below the top.
vec3 aged(vec3 c, vec2 p, vec2 h, float seed) {
  float w1 = vnoise(vec2(p.x * 2.7 + seed * 31.0, p.y * 0.17)), w2 = vnoise(vec2(p.x * 5.5 + seed * 70.0, p.y * 0.35)), w3 = vnoise(vec2(p.x * 1.3 - seed * 20.0, 3.0)), w4 = vnoise(vec2(p.x * 2.0, seed * 9.0)), worn = h1(seed * 57.0 + 0.3), run = w2 * w3; worn *= worn;
  if (abs(h.x) + abs(h.y) < 0.001) return c;
  return c * (1.0 + 0.34 * worn * (w1 - 0.5)) * mix(vec3(1.0), vec3(0.80, 0.78, 0.74), sat(run * 1.7 - 0.2) * exp(-max(h.y, 0.0) * 0.55) * (0.5 + 0.7 * worn)) * mix(vec3(1.0), vec3(0.74, 0.71, 0.66), sat(1.0 - h.x / (0.35 + 0.5 * w4)) * 0.55);
}
// The light of lit windows on a spot w (from the camera): for each of them the sum over the edges of its pane, exact for a pane that shines the same on all sides. The result needs no normal yet: its direction is where the light comes from, and N dot it is how much of it a surface takes.
vec3 edge(vec3 a, vec3 b) { float x = dot(a, b), y = abs(x), v = (0.8543985 + (0.4965155 + 0.0145206 * y) * y) / (3.4175940 + (4.1616724 + y) * y); return cross(a, b) * (x > 0.0 ? v : 0.5 * inversesqrt(max(1.0 - x * x, 1e-7)) - v); }
// On the face of the wall itself (N looks the way the window does) no pane can shine, it lies behind the edge of the opening. What one sees there in life comes from curtains, frames and the sill: a little light that rakes along the wall, strongest at the edge and gone after half a metre.
void windows(vec3 w, vec3 N, out vec3 from, out vec3 tone) {
  from = tone = vec3(0.0); for (int i = 0; i < uWinN; i++) {
    vec3 a = uWinA[i].xyz - w, r = uWinB[i].xyz, f; float W = length(r.xz), H = uWinB[i].w; vec3 t = r / W, o = vec3(t.z, 0.0, -t.x);
    if (dot(N, o) > 0.9) { float x = dot(a, t), y = a.y, z = -dot(a, o), dx = max(x, 0.0) + min(x + W, 0.0), dy = max(y, 0.0) + min(y + H, 0.0), l = length(vec2(dx, dy)); f = normalize(t * dx + vec3(0.0, dy, 0.0) + N * (0.03 + 0.42 * l)) * (0.05 * exp(-l / 0.55) + 0.26 * exp(-max(l - 0.05, 0.0) / 0.13)) * smoothstep(-0.05, 0.02, z) * smoothstep(0.8, 0.5, z); }
    else { vec3 b = a + r, u = vec3(0.0, H, 0.0), c = b + u, d = a + u; a = normalize(a); b = normalize(b); c = normalize(c); d = normalize(d); f = edge(a, b) + edge(b, c) + edge(c, d) + edge(d, a); }
    f *= uWinA[i].w; from += f * lum(uWinC[i].rgb); tone += uWinC[i].rgb * length(f); }
  tone /= max(lum(tone), 1e-9);
}
// Light that a surface gives back besides that of sun, sky and lamps, k times its colour: what goes beyond one number goes into its colour, as far as it is the stronger one.
void glow(inout vec3 c, inout float flag, inout float aux, vec3 k) { float m = most(k); if (m < 1e-5) return; c *= mix(vec3(1.0), k / m, m / (m + skyWall() + 0.002)); flag = 0.0; aux = m; }
const float SHADED = ${FLAG.SHADED}.0;
`;
