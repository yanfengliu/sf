// How the top of the parrots' poplar moves (../roost.js), for its wood (bare.js) and its leaves (poplarleaf.js): it leans with the tree, every branch has its own swing, and thin twigs tremble.
export const BOUGHS_AT_MOST = 8;
export const SWAY = /* glsl */`
uniform mat4 uClip; uniform vec3 uLean[2], uOwn[${BOUGHS_AT_MOST * 2}]; uniform vec2 uGusts; uniform float uFoot, uFade; flat out float vFade;
#ifndef SHADOW
uniform mat4 uNow, uWas;
#endif
vec3 twigs(float ph, float t, float g) { float a = ph * 6.2831853; vec3 dir = vec3(uWind.x, 0.0, uWind.y), side = vec3(-uWind.y, 0.0, uWind.x); return (dir * (0.3 + 0.4 * sin(t * 4.9 + a) + 0.2 * sin(t * 9.1 + a * 2.3)) + side * (0.4 * sin(t * 5.7 + a * 1.7) + 0.2 * sin(t * 11.3 + a)) + vec3(0.0, 0.35 * sin(t * 6.3 + a * 1.3), 0.0)) * g * 0.007; }
// w: share of the branch's own bend, of its twig's, phase of the twig, number of the branch. i: 0 now, 1 one picture ago
vec3 swing(vec3 p, vec4 w, int i, float t) { float h = max(0.0, p.y + uFoot); return uLean[i] * (0.0010 * h * h / (1.0 + 0.09 * h)) + uOwn[int(w.w + 0.5) + i * ${BOUGHS_AT_MOST}] * w.x + twigs(w.z, t, i == 0 ? uGusts.x : uGusts.y) * w.y; }
void stand(vec3 now, vec3 was, vec3 n) {
  vFade = uFade; gl_Position = uClip * vec4(now, 1.0);
#ifndef SHADOW
  vWorld = now; vN = n; vCur = uNow * vec4(now, 1.0); vPrv = uWas * vec4(was, 1.0);
#endif
}
`;
