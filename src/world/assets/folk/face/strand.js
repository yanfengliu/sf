// Single hairs of a face near the lens: lashes, brows, the edge of the hair, down. Each is a ribbon that always shows its broad side, rooted in a triangle of the body's own net, so it goes with every look, smile and blink. Shaders only; index.js feeds them, lashes.js and the others say where hairs grow.
// A hair in numbers (pack): the three points of its triangle and its place in it, the way it leaves the skin and how far that turns until its tip, both in the axes of the triangle, length, width, colour.
import { FLAG } from '../../../../engine/materials.js';
import { TABLE as T } from '../../../interiors/cell.js';
import { SLOTS } from '../deform.js';
import { PLACE, UNIFORMS, ROOM, HALF } from './look.js';
export const RINGS = 6;
export const STRAND_VERT = PLACE + /* glsl */`in vec3 position; in uvec4 aI; in vec4 aD, aB, aC, aK, aP; uniform float uPx, uNear; out vec4 vHair; out vec3 vT; flat out vec3 vCol; flat out vec4 vKind; flat out vec3 vP, vQ; // uPx: size of a dot at one metre. aK: light from behind, how glossy, how far out of the others it stands, a number of its own. aP, aC.a, aK.x: how much light from the six sides gets to its root, as for the skin there (shade.js)
void main() {
  ivec2 s0 = near(int(aI.x)), s1 = near(int(aI.y)), s2 = near(int(aI.z)); float b = float(aI.w & 255u) / 255.0, c = float(aI.w >> 8) / 255.0, a = 1.0 - b - c, s = position.y; vec3 P0 = texelFetch(tPos, s0, 0).xyz, P1 = texelFetch(tPos, s1, 0).xyz, P2 = texelFetch(tPos, s2, 0).xyz, n0 = texelFetch(tNrm, s0, 0).xyz, n1 = texelFetch(tNrm, s1, 0).xyz, n2 = texelFetch(tNrm, s2, 0).xyz, g1 = P1 - P0, g2 = P2 - P0, g3 = P2 - P1;
  vec3 at = P0 * a + P1 * b + P2 * c - 0.5 * (a * b * (dot(g1, n0) * n0 - dot(g1, n1) * n1) + a * c * (dot(g2, n0) * n0 - dot(g2, n2) * n2) + b * c * (dot(g3, n1) * n1 - dot(g3, n2) * n2)); // on the rounded skin, not on the flat triangle
  vec3 was = texelFetch(tOld, s0, 0).xyz * a + texelFetch(tOld, s1, 0).xyz * b + texelFetch(tOld, s2, 0).xyz * c - (P0 * a + P1 * b + P2 * c), e1 = normalize(g1), n = normalize(cross(g1, g2)), e2 = cross(n, e1); mat3 F = mat3(e1, e2, n);
  vec3 d = F * aD.xyz, q = F * aB.xyz, T = normalize(d + q * s), w = at + aD.w * (d * s + q * (s * s * 0.5)); int S = int(uHead.x + 0.5); vec3 rel = w + relTo(uAnchor[S].xyz); float far = length(rel); vec3 E = -rel / max(far, 1e-3), side = normalize(cross(T, E) + 1e-6);
  // A hair thinner than a dot: rather fewer of them, each stronger, than all of them as a sprinkling of dots that never makes a line. Which ones stay is settled by a number of their own, and whoever comes nearer sees one after the other grow in.
  float least = far * uPx * 0.42, few = pow(min(1.0, aB.w * 0.5 / least), 0.72), stay = sat((few - fract(aK.w * 255.0 * 0.618034) * 0.86) / 0.14); if (stay <= 0.0) { gl_Position = vec4(0.0, 0.0, -9.0, 1.0); return; }
  float full = aB.w * 0.5 * pow(max(1.0 - s, 0.0), 0.6) * smoothstep(-0.30, 0.10, s), wide = max(full, least); rel += side * (position.x * wide) + E * (0.00012 + aK.z * 0.001); vHair = vec4(position.x, min(1.0, full / wide / few) * stay * uNear, s, aK.w); vT = T; vCol = aC.rgb * aC.rgb; vKind = aK; vP = vec3(aP.x, aP.z, aC.a); vQ = vec3(aP.y, aP.w, aK.x);
  vec3 N = normalize(n0 * a + n1 * b + n2 * c); emitRel(rel, was + w + side * (position.x * wide) + uAnchor[S + ${SLOTS}].xyz, N); }`;
export const STRAND_FRAG = /* glsl */`precision highp int; in vec4 vHair; in vec3 vT; flat in vec3 vCol; flat in vec4 vKind; flat in vec3 vP, vQ; ${UNIFORMS}${ROOM}
void main() {
  if (uHead.z < 0.999 && faded(uFrameNo)) discard; float r = fract(ign(gl_FragCoord.xy, uFrameNo) + vHair.w * 7.31); if (r > vHair.y) discard;
  vec3 N = normalize(vN), T = normalize(vT), V = -normalize(fromCam()), c = vCol * (1.0 - 0.30 * vHair.x * vHair.x) * mix(0.8, 1.1, vHair.z); float lay = mix(0.45, 1.0, vHair.z);
  if (uLit.w > 0.5) { vec3 o; if (uLit.w < 1.5) o = c * uLit.rgb * fall(N); else { o = c * around(N);
      for (int i = 0; i < ${T.LIGHTS + T.LAMPS}; i++) { bool win = i < ${T.LIGHTS}; vec3 E = lt(win ? ${HALF.WIN} + i : ${HALF.LAMP} + i - ${T.LIGHTS}).rgb; if (E.r + E.g + E.b < 1e-7) continue; vec3 L = lt(win ? ${HALF.WAY} + i : ${HALF.TO} + i - ${T.LIGHTS}).xyz; float v = smoothstep(0.1, 0.9, open(L)), tl = dot(T, L), sn = sqrt(max(0.0, 1.0 - tl * tl)), te = dot(T, V), sp = max(0.0, sn * sqrt(max(0.0, 1.0 - te * te)) - tl * te), wrap = sat(dot(N, L) * 0.6 + 0.4), back = pow(max(0.0, -dot(V, L)), 5.0); o += E * v * (c * sn * wrap + pow(sp, 50.0) * 0.10 * vKind.y * wrap + back * sqrt(c) * 0.5); } }
    given(o, c, max(o, vec3(1e-4)), N, 1.0, r); return; }
  vec3 X = normalize(abs(N.y) < 0.9 ? vec3(N.z, 0.0, -N.x) : vec3(0.0, -N.z, N.y)), Y = cross(N, X), t = T - N * dot(N, T); float an = atan(dot(t, Y), dot(t, X)) / (2.0 * PI), r2 = fract(r * 13.7 + 0.31);
  writeX(c, N, mix(0.5, 0.3, vKind.y), ${FLAG.HAIR}.0, uint(floor(fract(an + 1.0) * 255.0 + r2)) & 255u | 15u << 8 | uint(clamp(lay * 7.0 + r2, 0.0, 15.0)) << 12 | uint(lay * 255.0) << 16, 1.0); }`;
