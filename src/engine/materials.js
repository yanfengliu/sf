import * as THREE from 'three';
import { COMMON, tNoise } from './common.js';
import { drafts } from './drafts.js';

// Uniforms every world material shares, updated once a frame.
// uSunDir: where the sun is, also below the horizon. uLightDir: what casts the shadows, the sun or at night the moon. uNight: 0 by day, 1 once the sun stands five degrees below the horizon. uDusk: height of the sun in degrees.
// uBeam: whence the light comes whose shadows are being drawn, a direction (w 0) or a place (w 1). Shaders that turn something towards the light when it casts its shadow ask toLight().
// uMacro, uCamLo: for a picture taken from very near (macro.js) corners are placed from the camera and no longer from the middle of the city, whose numbers step by 0.12 mm at x = 1230. uCamLo is what 32 bits leave out of uCam. uMacro.xyz: the camera of the picture as the camera that draws now sees it (zero, or a place in a shadow map); w: 1 to 2 while this is so; 0.25 while an ordinary picture is drawn, where only what comes through emitRel() is placed from the camera; 0 for any other camera. uRay: turns a pixel of that picture into the way from the camera to it, one metre deep. uFineAt: the ball for which such a picture has fine maps of the sun's shade; how much they count already is what uMacro.w has above 1.
// uGain: pictures of the night are kept brighter than they are (Sky.gain). Light from uSunCol, uSH, the sky and its pictures has it already, the light pass gives it to aux. Only what is drawn forward and shines by itself multiplies its light with it.
// uMoment: which moment of a film picture is drawn now, and how many it has (0, 1 in an ordinary one). Whoever draws a thin share of something bright as dots, say the light a clear pane mirrors, can so take whole moments, the same number for every pixel and the light in proportion, and nothing is left of the dots.
export const frame = {
  uTime: { value: 0 }, uPrevTime: { value: 0 }, uCam: { value: new THREE.Vector3() }, uCurVP: { value: new THREE.Matrix4() }, uPrevVP: { value: new THREE.Matrix4() },
  uWind: { value: new THREE.Vector4(0.86, 0.5, 1.0, 0) }, uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uLightDir: { value: new THREE.Vector3(0, 1, 0) }, uNight: { value: 0 }, uDusk: { value: 90 }, uGain: { value: 1 }, uBeam: { value: new THREE.Vector4(0, 1, 0, 0) }, uMipBias: { value: -0.5 }, uFrameNo: { value: 0 }, uMoment: { value: new THREE.Vector2(0, 1) }, uMacro: { value: new THREE.Vector4(0, 0, 0, 0) }, uCamLo: { value: new THREE.Vector3() }, uRay: { value: new THREE.Matrix3() }, uFineAt: { value: new THREE.Vector4(0, 0, 0, 0) },
};
export const FLAG = { DEFAULT: 0, FOLIAGE: 1, GLASS: 2, PAINT: 3, SKIN: 4, WATER: 5, SHADED: 6, HAIR: 7, EYE: 8, CLOTH: 9, ROOM: 10 }; // SHADED: aux is the share of sunlight that small ledges drawn on the surface let through. ROOM: inside a house, aux is all of its light but the sun's
export const GVERT = /* glsl */`${COMMON}
uniform mat4 projectionMatrix, viewMatrix, modelMatrix, uCurVP, uPrevVP; uniform vec3 uCam; uniform float uTime, uPrevTime; uniform vec4 uWind, uMacro; uniform vec3 uCamLo;
// Where a place of the city lies from the camera, with nothing lost but the rounding of the place itself. relTo(origin) + mat3(M) * position loses nothing at all; hand that to emitRel() instead of a place to emit().
vec3 relTo(vec3 p) { return (p - uCam) - uCamLo; }
vec4 clipOf(vec3 w) { return uMacro.w > 0.5 ? projectionMatrix * vec4(mat3(viewMatrix) * relTo(w) + uMacro.xyz, 1.0) : projectionMatrix * viewMatrix * vec4(w, 1.0); }
#ifndef SHADOW
out vec4 vCur, vPrv; out vec3 vWorld; out vec3 vN;
void emit(vec3 w, vec3 pw, vec3 n) { vWorld = w; vN = n; vCur = uCurVP * vec4(w, 1.0); vPrv = uPrevVP * vec4(pw, 1.0); gl_Position = clipOf(w); }
#else
uniform vec4 uBeam; vec3 toLight(vec3 p) { return uBeam.w > 0.5 ? normalize(uBeam.xyz - p) : uBeam.xyz; }
void emit(vec3 w, vec3 pw, vec3 n) { gl_Position = clipOf(w); }
#endif
// The same for a corner that is known from the camera (rel), exactly in every picture: at x = 1171 the numbers of the city step by 0.12 mm, and a skin that lies 0.09 mm over another one would show cracks. pw: where it was one picture ago, in the city.
void emitRel(vec3 rel, vec3 pw, vec3 n) { emit(uCam + (rel + uCamLo), pw, n); if (uMacro.w > 0.1) gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * rel + uMacro.xyz, 1.0); }
`;
export const GFRAG = /* glsl */`${COMMON}
// One packed output instead of three: the Windows driver layer compiles a shader with several outputs a second time at its first draw, while the page waits.
#ifdef CAPTURE
layout(location = 0) out vec4 oA; layout(location = 1) out vec4 oB; layout(location = 2) out vec4 oC;
#else
layout(location = 0) out highp uvec4 oG;
#endif
in vec4 vCur, vPrv; in vec3 vWorld; in vec3 vN; uniform vec3 uCam, uSunDir; uniform float uTime, uNight, uMipBias, uFrameNo; uniform vec4 uMacro, uFineAt; uniform mat3 uRay;
// How far the light pass finds the sun's shade of this spot in the fine maps, 0 to 1. Whoever brings a map of its own for far away, as the landmarks do, leaves the shade to them there.
float fineHere() { return uMacro.w > 1.0 ? (uMacro.w - 1.0) * (1.0 - smoothstep(0.7, 0.8, distance(vWorld, uFineAt.xyz) / uFineAt.w)) : 0.0; }
// Where this pixel lies from the camera. In a picture from very near the places of the city step by many pixels: materials that are looked at from there take slopes from this, dFdx(fromCam()) and perturb(N, fromCam(), uv, t), and not from vWorld. (Not done in perturb itself: it would change the last digit of ordinary pictures.)
vec3 fromCam() { return uMacro.w > 0.5 ? uRay * vec3(gl_FragCoord.xy, 1.0) / gl_FragCoord.w : vWorld - uCam; }
// albedo is linear. aux: foliage translucency, glass interior light, or emissive strength, depending on the flag.
void writeG(vec3 albedo, vec3 n, float rough, float metal, float flag, float aux, float ao) {
  vec2 v = (vCur.xy / vCur.w - vPrv.xy / vPrv.w) * 0.5;
#ifdef CAPTURE
  oA = vec4(sqrt(sat(albedo)), (flag * 16.0 + 0.5) / 255.0); oB = vec4(octEnc(n), rough, metal); oC = vec4(v, aux, ao);
#else
  vec2 dn = rough < 0.25 ? vec2(ign(gl_FragCoord.xy, uFrameNo), ign(gl_FragCoord.yx + 37.0, uFrameNo)) : vec2(0.5); // mirrors show the steps of a stored direction: spread them over time
  uvec3 a = uvec3(sqrt(clamp(albedo, 0.0, 1.0)) * 255.0 + 0.5); uvec2 e = uvec2(clamp(octEnc(n) * 0.5 + 0.5, 0.0, 1.0) * 4095.0 + dn); bool leaf = flag == 1.0;
  oG = uvec4(a.r | a.g << 8 | a.b << 16 | uint(flag + 0.5) << 24, e.x | e.y << 12 | uint(clamp(ao, 0.0, 1.0) * 255.0 + 0.5) << 24, packHalf2x16(v),
    uint(clamp(rough, 0.0, 1.0) * 255.0 + 0.5) | uint(leaf ? clamp(metal, 0.0, 63.98) * 64.0 : clamp(metal, 0.0, 1.0) * 4095.0 + 0.5) << 8 | uint(sqrt(clamp(aux, 0.0, 64.0) / 64.0) * 4095.0 + (flag == 0.0 && aux < 0.05 ? ign(gl_FragCoord.xy + 11.0, uFrameNo) : 0.5)) << 20); // the steps of a faint glow, spread over time as well
#endif
}
// Skin, hair and eyes need more than two numbers: 24 bits of their own in place of metal and aux.
void writeX(vec3 albedo, vec3 n, float rough, float flag, uint extra, float ao) {
#ifndef CAPTURE
  vec2 v = (vCur.xy / vCur.w - vPrv.xy / vPrv.w) * 0.5; uvec3 a = uvec3(sqrt(clamp(albedo, 0.0, 1.0)) * 255.0 + 0.5); uvec2 e = uvec2(clamp(octEnc(n) * 0.5 + 0.5, 0.0, 1.0) * 4095.0 + 0.5);
  oG = uvec4(a.r | a.g << 8 | a.b << 16 | uint(flag + 0.5) << 24, e.x | e.y << 12 | uint(clamp(ao, 0.0, 1.0) * 255.0 + 0.5) << 24, packHalf2x16(v), uint(clamp(rough, 0.0, 1.0) * 255.0 + 0.5) | extra << 8);
#endif
}
uint pack8(vec3 n, vec2 r) { uvec2 e = uvec2(min(clamp(octEnc(n) * 0.5 + 0.5, 0.0, 1.0) * 255.0 + r, 255.0)); return e.x | e.y << 8; } // a second normal in 16 bits, r: dither
vec3 perturb(vec3 N, vec3 p, vec2 uv, vec3 t) { vec3 dp1 = dFdx(p), dp2 = dFdy(p); vec2 d1 = dFdx(uv), d2 = dFdy(uv); vec3 q1 = cross(dp2, N), q2 = cross(N, dp1), T = q1 * d1.x + q2 * d2.x, B = q1 * d1.y + q2 * d2.y; float k = inversesqrt(max(dot(T, T), dot(B, B)) + 1e-20); return normalize(T * k * t.x + B * k * t.y + N * t.z); }
`;
// Build a matched pair: the G-buffer material and its depth-only twin for shadows. `vert` defines main() and calls emit().
export function gMaterial({ vert, frag, shadowFrag, uniforms = {}, defines = {}, side = THREE.FrontSide, shadowSide, name = 'g' }) {
  if (/\b(vnoise|fbm)\(/.test(vert + (frag ?? '') + (shadowFrag ?? ''))) { defines = { ...defines, NOISE: 1 }; uniforms = { ...uniforms, tNoise }; }
  const draft = /\bLITE\b/.test(frag ?? ''); if (draft) { uniforms = { ...uniforms, uFull: { value: 1 } }; frag = 'uniform float uFull;\n' + frag; }
  const u = { ...frame, ...uniforms }, base = { glslVersion: THREE.GLSL3, uniforms: u, side };
  const main = new THREE.RawShaderMaterial({ ...base, vertexShader: GVERT + vert, fragmentShader: GFRAG + frag, defines: { ...defines } }); main.name = name; if (draft) drafts.add(main);
  // Match the depth-only atlas at link time. The fallback sheet has a color attachment, so mask it when there is no output.
  const sh = new THREE.RawShaderMaterial({ ...base, colorWrite: !!shadowFrag, side: shadowSide ?? side, vertexShader: GVERT + vert, fragmentShader: COMMON + (shadowFrag || 'void main() { }'), defines: { ...defines, SHADOW: 1 } }); sh.name = name + '-shadow';
  return { main, shadow: sh };
}
