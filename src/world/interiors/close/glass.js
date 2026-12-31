// The jug under the filter: clear glass, seen through after everything solid stands. What it lets through and what it mirrors (near.js); its far side is drawn first.
import { COMMON, GAIN } from '../../../engine/common.js';
import { VIEW } from '../../../engine/renderer.js';
import { NEAR, PROBED, num } from './near.js';
import { JUG } from './set.js';

export const VERT = /* glsl */`precision highp float;
in vec3 position; in vec4 aN, aK; in vec2 aUv; uniform mat4 uClip; uniform mat3 uTurn; uniform vec3 uAt; out vec3 vP, vM, vWorld; out vec2 vT; flat out int vSort;
void main() { vP = position; vM = aN.xyz; vT = aUv; vSort = int(aK.y + 0.5); vWorld = uTurn * position + uAt; gl_Position = uClip * vec4(position, 1.0); }`;
// VIEW brings the depth of what is already drawn. A pixel gives its own light and the share of what lies behind it.
export const FRAG = () => COMMON + GAIN + VIEW + NEAR + /* glsl */`
in vec3 vP, vM, vWorld; in vec2 vT; flat in int vSort; out vec4 o; uniform float uFade, uBack; const float LEVEL = ${num(JUG.coffee)};
${PROBED}
void main() {
  if (texelFetch(tDepth, ivec2(gl_FragCoord.xy), 0).r > gl_FragCoord.z * 1.00002) discard; vec3 p = vP, N = normalize(vM), V = normalize(uEye - p); if (dot(N, V) < 0.0) N = -N; float c = max(dot(N, V), 0.02), s = (1.0 - c * c) / 2.31, q = sqrt(1.0 - s), a = (c - 1.52 * q) / (c + 1.52 * q), b = (q - 1.52 * c) / (q + 1.52 * c), F = 0.5 * (a * a + b * b) * (vSort == 1 && p.y < LEVEL ? 0.12 : 1.0) /* coffee against the glass: hardly a mirror */, ns = ign(gl_FragCoord.xy, uFrame);
  float wall = vSort == 2 ? 0.008 * c : min(0.0017 / q, 0.02) + 0.010 * pow(1.0 - c, 4.0), bend = pow(1.0 - c, 5.0); vec3 T = exp(-wall * vec3(9.0, 3.5, 6.0)) * (1.0 - F), L = around(p + N * 1e-4, reflect(-V, N), 0.006) * F; vec3 side = around(p, normalize(-V - N * 0.85), 0.10); // at its rim the glass shows what stands beside it
  L += side * T * bend * 0.75; T *= 1.0 - bend * 0.9; if (uLightDir.y > -0.01) { float g = glint(N, V, uSunL, 0.05); if (g > 0.01) L += uSunCol * min(sunShadow(vWorld, uTurn * N, uLightDir, ns) * g * (0.04 + 0.96 * pow(1.0 - sat(dot(V, normalize(V + uSunL))), 5.0)), 60.0); }
  o = vec4(max(L, vec3(0.0)) * uGain * uFade, mix(1.0, dot(T, vec3(0.3, 0.45, 0.25)), uFade)); }`;
