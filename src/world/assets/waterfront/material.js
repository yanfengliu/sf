// Surface shader for the waterfront. Every repeating detail (planks, ribs, windows, bricks) is a bar pattern integrated over the pixel, so it
// turns into its own average with distance instead of shimmering.
import * as THREE from 'three';
import { FLAG } from '../../../engine/materials.js';
import { LodSet, copied } from '../../assets.js'; import { COPIES } from '../../../engine/batch.js';
import { decalTexture } from '../../decals.js';
import { K, WINS, WIN_ID, SEA } from './geo.js'; import { LAMP_HOME, LAMP_OFFICE, LIGHTS } from '../../buildings/lights.js';

// A moored hull rocks a little: small roll and pitch about its own axes, plus heave.
export const SWAY = /* glsl */`
vec3 swayed(vec3 p, vec3 o, vec3 rt, vec3 bk, float t) { float h = dot(o.xz, vec2(0.71, 0.43)), a = 0.017 * sin(t * 1.55 + h) + 0.009 * sin(t * 2.45 + h * 1.7), b = 0.005 * sin(t * 1.9 + h * 2.3); vec3 q = cross(bk * a + rt * b, p - o); q.y += 0.035 * sin(t * 1.1 + h * 0.6); return p + q; }
`;
// Below the high-water mark everything goes dark and green, with a pale crust of barnacles above it.
export const TIDE = /* glsl */`
void tide(inout vec3 c, inout float r, float y, float n) { float h = y + (n - 0.5) * 0.35; c *= mix(1.0, 0.62, smoothstep(2.9, 2.0, h)); c = mix(c, vec3(0.16, 0.15, 0.12), 0.45 * smoothstep(2.25, 1.95, h) * smoothstep(1.35, 1.7, h)); c = mix(c, vec3(0.022, 0.027, 0.017), 0.92 * smoothstep(1.85, 1.35, h)); r = mix(r, 0.45, smoothstep(1.7, 1.2, h)); }
`;
const VERT = /* glsl */`
in vec3 position; in vec4 normal; in vec4 aCol; in vec4 aMat; in vec2 aUv; ${SWAY}
#ifdef INSTANCED
${COPIES}
#endif
#ifndef SHADOW
out vec4 vCol; out vec4 vTint; flat out vec4 vMat; out vec2 vUv; out vec3 vObj; flat out float vSeed; flat out float vFlip;
#endif
flat out float vFade;
void main() {
#ifdef INSTANCED
  copyIn(); mat4 M = instanceMatrix; vec4 tint = iTint; vec3 w = (M * vec4(position, 1.0)).xyz, pw = w, n = normalize(mat3(M) * normal.xyz);
  #ifdef MOVING
  pw = (iPrev * vec4(position, 1.0)).xyz;
  #else
  vec3 rt = normalize(M[0].xyz), bk = normalize(M[2].xyz); pw = swayed(w, M[3].xyz, rt, bk, uPrevTime); w = swayed(w, M[3].xyz, rt, bk, uTime);
  #endif
#else
  vec4 tint = vec4(1.0); vec3 w = position, pw = w, n = normal.xyz;
#endif
  vFade = tint.a;
#ifndef SHADOW
  vCol = aCol; vTint = tint; vMat = aMat; vUv = aUv; vObj = position; vSeed = 0.0; vFlip = 1.0;
  #ifdef INSTANCED
  vSeed = hash12(floor(tint.rg * 511.0) + tint.b * 77.0); vFlip = determinant(mat3(M)) < 0.0 ? -1.0 : 1.0;
  #endif
#endif
  emit(w, pw, n);
}`;
const names = Object.keys(WINS), f = x => Number(x).toFixed(3), N = names.length;
const TABLE = `const vec4 WA[${N}] = vec4[${N}](${names.map(k => `vec4(${WINS[k].slice(0, 4).map(f)})`).join(',')}); const vec4 WB[${N}] = vec4[${N}](${names.map(k => `vec4(${WINS[k].slice(4, 8).map(f)})`).join(',')}); const vec2 WC[${N}] = vec2[${N}](${names.map(k => `vec2(${WINS[k].slice(8, 10).map(f)})`).join(',')});`;
const is = k => `kind == ${K[k]}`;
const FRAG = /* glsl */`
in vec4 vCol; in vec4 vTint; flat in vec4 vMat; in vec2 vUv; in vec3 vObj; flat in float vSeed; flat in float vFlip; flat in float vFade; uniform sampler2D tDecal; uniform vec3 uSunCol; uniform float uGain; uniform vec4 uProj; uniform vec2 uRes; ${TABLE}
bool faded(float f) { float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy + 5.588238 * f, vec2(0.06711056, 0.00583715)))); return vFade > 0.0 ? n > vFade : n < -vFade; }
vec3 lin(vec3 c) { return c * (c * (c * 0.305306011 + 0.682171111) + 0.012522878); }
// Share of a pixel f wide that is covered by bars [0, w) repeating every p.
float bars(float x, float p, float w, float f) { x /= p; f = max(f / p, 1e-4); float d = w / p, a = x - 0.5 * f, b = x + 0.5 * f; return sat((floor(b) * d + min(fract(b), d) - floor(a) * d - min(fract(a), d)) / f); }
float mid(float x, float p, float w, float f) { return bars(x - 0.5 * (p - w), p, w, f); }
${TIDE}
${LIGHTS}
// After dark: which panes have a lamp on behind them, by the rules of the houses (buildings/lights.js), here with whole numbers taken from the place of a window or a shop. The lamps that a shop throws on the quay count the same way (things/night/wharf.mjs).
float chance(int s, int k) { return float((((s * 167 + k * 59 + 13) & 255) * 181 + 77) & 255) / 255.0; }
int seedAt(vec2 p, int k) { ivec2 r = ivec2(floor(p * 0.03)); return (r.x * 73 + r.y * 151 + k * 37 + 11) & 255; }
void shine(inout vec3 c, inout float glow, inout float flag, vec3 l, float g) { float m = most(l); if (m * g > 0.0) { c = mix(c, l / m, g); glow = m * g; flag = 0.0; } } // l: what comes out of the room, g: how much of the point is glass
void main() {
  if (vFade < 0.999 && faded(uFrameNo)) discard;
  int kind = int(vMat.z + 0.5); float ppm = 0.5 * uRes.y * uProj.y / length(vWorld - uCam); if (kind > 31) { if (float(kind >> 5) * 0.12 * ppm < 2.2) discard; kind &= 31; } // slivers give way to lines
  float rough = vMat.x / 255.0, metal = vMat.y / 255.0, aux = vMat.w / 255.0, flag = 0.0, oaux = 0.0, ao = 1.0; vec3 Nn = normalize(vN); if (gl_FrontFacing != (vFlip > 0.0)) Nn = -Nn; vec3 N = Nn;
  float ta = vCol.a; if (ta > 0.3 && ta < 0.7) ta = step(0.8, vSeed); vec3 c = lin(mix(vCol.rgb, vTint.rgb, ta)); vec2 uv = vUv, fw = max(fwidth(vUv), vec2(1e-4)); vec3 q = vObj + vSeed * 31.7; float px = max(length(fwidth(vObj)), 1e-4), big = vnoise3(q * 0.23), n1 = vnoise3(q * 1.7), fine = sat(1.6 - px * 9.0), n2 = fine > 0.0 ? mix(0.5, vnoise3(q * 14.0), fine) : 0.5; float up = sat(N.y), wall = 1.0 - smoothstep(0.35, 0.75, abs(N.y));
  if (${is('HULL')}) { // painted boat side: v is height above the water. aux is wear.
    float y = uv.y, st = vnoise(vec2(uv.x * 3.1 + vSeed * 40.0, y * 0.28 + 3.0)), g = smoothstep(0.75, 0.05, y); c *= 0.94 + 0.12 * n1; c = mix(c, vec3(0.13, 0.115, 0.075), g * (0.16 + 0.4 * n1) * (0.35 + 0.65 * aux)); c = mix(c, vec3(0.23, 0.10, 0.045), aux * 0.7 * smoothstep(0.60, 0.86, st) * (0.4 + 0.6 * n2)); c *= 1.0 - 0.12 * aux * smoothstep(0.4, 0.8, vnoise(vec2(uv.x * 1.1, y * 0.5 + 9.0)));
    rough = sat(rough + 0.25 * aux * n1); }
  else if (${is('DECK')}) { float p = mix(0.10, 0.36, aux), id = floor(uv.y / p), k = sat(1.5 - fw.y / p * 1.6), gap = bars(uv.y, p, p * 0.07 + 0.004, fw.y); float t = hash12(vec2(id, 3.0) + vSeed); c *= mix(1.0, 0.74 + 0.5 * t, k) * (0.8 + 0.4 * n1) * (0.9 + 0.2 * n2); c = mix(c, c * 0.22, gap); c = mix(c, vec3(0.05, 0.045, 0.04), 0.35 * smoothstep(0.62, 0.8, big)); rough = 0.88; }
  else if (${is('CONC')}) { c *= (0.78 + 0.30 * big) * (0.90 + 0.2 * n1) * (0.92 + 0.16 * n2); if (up > 0.6) { float j = max(bars(uv.x, 3.6, 0.03, fw.x), bars(uv.y, 3.6, 0.03, fw.y)); c *= 1.0 - 0.4 * j; c = mix(c, c * 0.6, 0.6 * smoothstep(0.6, 0.78, vnoise(vObj.xz * 0.45 + 7.0))); } else { float s = vnoise(vec2((vObj.x + vObj.z) * 2.3, vObj.y * 0.22)); c *= 1.0 - 0.38 * smoothstep(0.45, 0.85, s) * wall; c = mix(c, vec3(0.20, 0.11, 0.055), 0.30 * smoothstep(0.74, 0.92, vnoise(vec2((vObj.x - vObj.z) * 3.7, vObj.y * 0.3 + 5.0))) * wall); } if (aux > 0.0 && up > 0.6) { vec3 V = normalize(uCam - vWorld); N = normalize(mix(N, normalize(vec3(V.x, 0.12, V.z)), 1.0 - smoothstep(1.2, 3.5, aux * 25.5 * V.y * ppm))); } rough = 0.92; tide(c, rough, vObj.y, n1); } // a deck seen edge-on is lit like its side
  else if (${is('PILE')}) { c *= 0.72 + 0.4 * n1 + 0.2 * (n2 - 0.5); c *= 0.8 + 0.4 * vnoise(vec2(uv.x * 9.0 + vObj.x, uv.y * 0.6)); rough = 0.9; tide(c, rough, vObj.y, n1); }
  else if (${is('CORR')}) { float p = 0.21, k = sat(1.4 - fw.x / p * 2.2); if (k > 0.0) N = normalize(mix(N, perturb(N, vWorld, uv, normalize(vec3(sin(uv.x / p * 6.2832) * 0.85, 0.0, 1.0))), k)); c *= 0.86 + 0.24 * n1; float s = vnoise(vec2(uv.x * 1.9, uv.y * 0.25)); c = mix(c, vec3(0.20, 0.085, 0.035), aux * smoothstep(0.52, 0.85, s * 0.7 + big * 0.45)); c *= 1.0 - 0.25 * bars(uv.y, 2.44, 0.05, fw.y); rough = mix(0.45, 0.8, aux); }
  else if (${is('ROOF')}) { float seam = bars(uv.x, 1.0, 0.05, fw.x), pat = step(0.86, hash12(floor(uv / vec2(5.0, 3.0)))) * sat(1.5 - fw.x * 0.5); c *= (0.80 + 0.34 * big) * (0.90 + 0.2 * n1); c = mix(c, c * 0.72, seam * 0.5); c = mix(c, c * 1.22, pat); c = mix(c, vec3(0.055, 0.05, 0.045), 0.55 * smoothstep(0.58, 0.8, vnoise(vObj.xz * 0.21 + 3.0)) * aux); rough = 0.93; }
  else if (${is('SHINGLE')}) { float r = floor(uv.y / 0.14), k = sat(1.5 - fw.y / 0.14 * 1.4), t = hash12(vec2(floor(uv.x / 0.3 + 0.5 * mod(r, 2.0)), r)); c *= mix(1.0, 0.72 + 0.5 * t, k) * (0.8 + 0.4 * big); c *= 1.0 - 0.45 * bars(uv.y, 0.14, 0.018, fw.y); rough = 0.93; }
  else if (${is('TILE')}) { float p = 0.24, k = sat(1.4 - fw.x / p * 2.0); if (k > 0.0) N = normalize(mix(N, perturb(N, vWorld, uv, normalize(vec3(sin(uv.x / p * 6.2832) * 1.1, 0.0, 1.0))), k)); float t = hash12(floor(vec2(uv.x / p, uv.y / 0.38))); c *= mix(1.0, 0.66 + 0.62 * t, sat(1.5 - fw.y * 3.0)) * (0.82 + 0.34 * n1); c *= 1.0 - 0.5 * bars(uv.y, 0.38, 0.03, fw.y); rough = 0.82; }
  else if (${is('BRICK')} || ${is('SIDING')} || ${is('WIN')} || ${is('PLAIN')}) {
    int w = int(vMat.w + 0.5); vec4 A = WA[w], B = WB[w]; vec2 C = WC[w]; float fin = ${is('WIN')} ? C.x : ${is('SIDING')} ? 1.0 : ${is('BRICK')} ? 2.0 : 0.0; c *= (0.95 + 0.07 * n1) * (0.95 + 0.08 * big); vec3 base = c; float s = vnoise(vec2((vObj.x + vObj.z) * 1.7, vObj.y * 0.25)); c *= 1.0 - 0.11 * smoothstep(0.5, 0.95, s) * wall;
    if (fin == 1.0) c *= 1.0 - 0.42 * bars(uv.y, 0.17, 0.022, fw.y); else if (fin == 2.0) { float r = floor(uv.y / 0.075), k = sat(1.5 - fw.y / 0.075); float m = max(bars(uv.y, 0.075, 0.011, fw.y), bars(uv.x + 0.105 * mod(r, 2.0), 0.21, 0.011, fw.x) * k + 0.05 * (1.0 - k)); c *= mix(1.0, 0.84 + 0.32 * hash12(vec2(floor(uv.x / 0.21 + 0.5 * mod(r, 2.0)), r)), k); c = mix(c, vec3(0.30, 0.27, 0.23), m * 0.6); } else if (fin == 3.0) c *= 1.0 - 0.18 * bars(uv.x, 0.2, 0.08, fw.x);
    if (${is('WIN')}) { vec2 cell = floor(vec2(uv.x / A.x, uv.y / A.y)); float y0 = uv.y - B.x + 0.5 * (A.y - A.w); // centre the opening in its cell
      float win = mid(uv.x, A.x, A.z, fw.x) * mid(y0, A.y, A.w, fw.y), all = mid(uv.x, A.x, A.z + 2.0 * B.y, fw.x) * mid(y0, A.y, A.w + 2.0 * B.y, fw.y); float gx = uv.x - 0.5 * (A.x - A.z), gy = uv.y - B.x, mu = B.z > 1.0 ? bars(gx + B.y * 0.25, A.z / B.z, B.y * 0.5, fw.x) : 0.0, mv = B.w > 1.0 ? bars(gy + B.y * 0.25, A.w / B.w, B.y * 0.5, fw.y) : 0.0, bar = 1.0 - (1.0 - mu) * (1.0 - mv), k = sat(1.6 - max(fw.x, fw.y) * 1.2), h = hash12(cell + floor(vObj.xz * 0.02)); vec3 gl = mix(vec3(0.034, 0.041, 0.047), vec3(0.17, 0.155, 0.125), k * step(0.72, h) * 0.8 + 0.12); if (C.y > 0.5 && C.y < 1.5) { // shop front: painted base, transom, goods in the lower half of the glass
        float v = gy / A.w, e = max(fw.y / A.w, 0.004), sh = hash12(floor(vObj.xz * 0.03) + 5.0); bar = 1.0 - (1.0 - bar) * (1.0 - bars(gy - A.w * 0.74, 50.0, 0.08, fw.y)); float goods = smoothstep(0.35, 0.75, vnoise(vec2(uv.x * 2.7 + h * 20.0, gy * 2.4))) * smoothstep(0.66, 0.42, v) * k; gl = mix(vec3(0.045, 0.043, 0.04), mix(vec3(0.24, 0.14, 0.075), vec3(0.11, 0.15, 0.17), h), goods * 0.8); gl += vec3(0.22, 0.19, 0.14) * k * step(0.82, vnoise(vec2(uv.x * 5.0, 3.0))) * smoothstep(0.03, 0.0, abs(v - 0.86));
        vec3 acc = sh < 0.25 ? vec3(0.045, 0.105, 0.08) : sh < 0.5 ? vec3(0.04, 0.07, 0.14) : sh < 0.75 ? vec3(0.17, 0.04, 0.032) : base * 0.55; float low = 1.0 - smoothstep(0.17 - e, 0.17 + e, v); gl = mix(gl, acc, low); if (v < 0.17) bar = max(bar, 0.6); }
      if (C.y > 1.5) { gl = vec3(0.028, 0.027, 0.025) * (0.6 + 0.8 * n1) + vec3(0.09) * k * step(0.5, h) * smoothstep(0.5, 0.0, abs(gy - 0.45)) * smoothstep(0.35, 0.6, vnoise(vec2(uv.x * 0.55, h * 9.0))); bar = 0.0; }
      vec3 fr = mix(base * 1.2, vec3(0.62, 0.60, 0.55), 0.45); c = mix(c, fr, sat(all - win)); c = mix(c, mix(gl, fr, bar), win); c *= 1.0 - 0.35 * mid(uv.x, A.x, A.z + 0.2, fw.x) * bars(uv.y - B.x + B.y + 0.10, A.y, 0.10, fw.y); float g = win * (1.0 - bar); if (C.y > 1.5) rough = 0.9; else if (g > 0.75) { flag = ${FLAG.GLASS}.0; rough = 0.05; } else rough = mix(0.8, 0.25, g);
      if (uNight > 0.0 && g > 0.0) { // three windows are one shop, four one restaurant. In a garage the lamps burn all night; who works in a shed or a museum has mostly gone home
        bool shop = w == ${WIN_ID.shop}, sells = shop || w == ${WIN_ID.ribbon}, park = C.y > 1.5, work = w == ${WIN_ID.shed} || w >= ${WIN_ID.ferry} && w <= ${WIN_ID.port} || w >= ${WIN_ID.lounge}; float v = sat(gy / A.w), one = A.x * (shop ? 3.0 : sells ? 4.0 : 1.0), i = floor(uv.x / one), see = sat(1.6 - 1.2 * max(fw.x / one, fw.y / A.y));
        int s = seedAt(vObj.xz + vec2(Nn.z, -Nn.x) * ((i + 0.5) * one - uv.x), int(i) + (sells ? 0 : 5 * int(cell.y))); float many = park ? 1.0 : sells ? shopsLit() : work ? officeLit(false) : homesLit(), on = step(uSunDir.y, 0.004 - 0.012 * chance(s, 8)) * mix(many, sells ? max(step(chance(s, 6), many), 0.07 * step(chance(s, 9), 0.5)) : step(chance(s, 7), many), see);
        vec3 l = park ? vec3(1.12, 0.975, 0.78) * ${LAMP_OFFICE} * uNight * (0.12 + 2.5 * see * mid(uv.x, A.x, 1.2, fw.x) * (1.0 - smoothstep(0.02, 0.03 + fw.y / A.w, abs(v - 0.84)))) : sells ? mix(SHOPLAMP * 0.8, shopLampOf(chance(s, 5)), see) * shopLamps() * (shop ? 1.0 : 0.45) : mix(OFFICELAMP, lampOf(chance(s, 5)), see) * uNight * ${LAMP_HOME}; // a garage: its ceiling and the tubes under it
        shine(c, oaux, flag, l * on * (park ? vec3(1.0) : shop ? mix(vec3(0.36, 0.35, 0.33), max(gl * 1.7, vec3(0.05)), 0.75 * smoothstep(0.66, 0.42, v)) * (0.7 + 0.5 * v) : mix(vec3(0.34, 0.33, 0.31), gl * 2.0, 0.4) * (0.6 + 0.6 * v)), g * (shop ? smoothstep(0.15, 0.19, v) : 1.0)); } }
    else rough = sat(rough + 0.1 * (n1 - 0.5)); }
  else if (${is('DOOR')}) { c *= (0.86 + 0.2 * n1) * (1.0 - 0.32 * bars(uv.y, 0.12, 0.03, fw.y)); c = mix(c, vec3(0.10, 0.08, 0.06), 0.35 * smoothstep(0.55, 0.85, vnoise(vec2(uv.x * 1.3, uv.y * 0.5 + 2.0)))); rough = 0.6; }
  else if (${is('GLASS')}) { float k = aux > 0.0 ? smoothstep(0.7, 2.6, aux * 4.0 * ppm) : 1.0; c = mix(vec3(0.17), c * (0.8 + 0.4 * n1), k); flag = k > 0.5 ? ${FLAG.GLASS}.0 : 0.0; rough = mix(0.5, 0.05, k); // aux: height of the pane in 4 m; tiny ones turn grey
    if (uNight > 0.0) { // whoever sails has the lamps on in the saloons, and none in the wheelhouse above, or nobody could see out of it; at the berths one boat in ten is lived in; on old ships and under skylights a lamp is left on here and there
      #ifdef MOVING
      float on = step(vObj.y, 7.7);
      #elif defined(INSTANCED)
      float on = step(vSeed, 0.1) * 0.5;
      #else
      float on = step(chance(seedAt(vObj.xz * 4.0, 3), 7), 0.25) * 0.4;
      #endif
      shine(c, oaux, flag, OFFICELAMP * uNight * ${LAMP_OFFICE} * 0.8 * on, 1.0); } }
  else if (${is('SAIL')}) { // cross-cut cloth: panel seams, a little creasing, and sun glowing through from behind
    float seam = bars(uv.y, 0.95, 0.03, fw.y); c *= (0.965 + 0.05 * vnoise(vec2(uv.x * 1.2, uv.y * 0.35))) * (1.0 - 0.20 * seam) * (1.0 - 0.04 * mod(floor(uv.y / 0.95), 2.0)); vec3 V = normalize(uCam - vWorld); if (dot(N, V) < 0.0) N = -N; float thru = max(-dot(N, uSunDir), 0.0); oaux = thru * lum(uSunCol) / uGain * 0.42 / PI; rough = 0.7; }
  else if (${is('SAND')}) { c *= (0.86 + 0.22 * big) * (0.93 + 0.14 * n1) * (0.95 + 0.1 * n2); float wet = smoothstep(1.75, 1.25, vObj.y + 0.3 * (big - 0.5)); c *= 1.0 - 0.52 * wet; rough = mix(0.95, 0.35, wet); }
  else if (${is('PAVE')}) { float j = max(bars(uv.x, 4.5, 0.03, fw.x), bars(uv.y, 4.5, 0.03, fw.y)); c *= (0.76 + 0.34 * big) * (0.88 + 0.24 * n1) * (0.93 + 0.14 * n2) * (1.0 - 0.35 * j * aux); c *= 1.0 - 0.13 * smoothstep(0.5, 0.85, vnoise(vObj.xz * 0.8)) - 0.1 * smoothstep(0.55, 0.9, vnoise(vObj.xz * 0.21 + 7.0)); rough = 0.93; }
  else if (${is('LIGHT')}) { oaux = aux * mix(0.96, 2.6, uNight); rough = 0.3; }
  else if (${is('METAL')}) { c *= 0.86 + 0.26 * n1; c = mix(c, vec3(0.19, 0.08, 0.035), aux * smoothstep(0.55, 0.85, n1 * 0.6 + big * 0.55)); rough = sat(rough + 0.2 * (n1 - 0.5)); }
  else if (${is('BOX')}) { float p = 0.28, k = sat(1.4 - fw.x / p * 2.0); if (k > 0.0) N = normalize(mix(N, perturb(N, vWorld, uv, normalize(vec3(clamp(sin(uv.x / p * 6.2832) * 1.6, -1.0, 1.0) * 0.7, 0.0, 1.0))), k * wall)); c *= (0.84 + 0.26 * n1); c = mix(c, vec3(0.17, 0.07, 0.03), aux * smoothstep(0.66, 0.85, vnoise(vec2(uv.x * 2.0, uv.y * 0.5)) * 0.8 + big * 0.3)); rough = 0.55; }
  else if (${is('CLOTH')}) { c *= 0.88 + 0.2 * n1; float th = max(-dot(N, uSunDir), 0.0); oaux = th * lum(uSunCol) / uGain * 0.12 / PI; rough = 0.9; }
  else if (${is('POTS')}) { float a = bars(uv.x, 1.05, 0.10, fw.x), b = bars(uv.y, 0.42, 0.06, fw.y), m = 1.0 - (1.0 - a) * (1.0 - b), net = 0.5 * (bars(uv.x, 0.11, 0.03, fw.x) + bars(uv.y, 0.11, 0.03, fw.y)), t = hash12(floor(vec2(uv.x / 1.05, uv.y / 0.42)) + vSeed); vec3 k = mix(vec3(0.035, 0.03, 0.025), c * (0.6 + 0.8 * t), 0.35 * net + 0.12); c = mix(k, mix(c * 1.25, vec3(0.05), 0.4), m); rough = 0.85; ao = 0.8; }
  else if (${is('GRASS')}) { c *= (0.7 + 0.5 * big) * (0.8 + 0.4 * n1) * (0.85 + 0.3 * n2); rough = 0.95; }
  else if (${is('STACK')}) { // stowed containers: one cell each, dissolving into the mean colour far away
    vec2 sz = vec2(aux > 0.5 ? 2.5 : 12.4, 2.62), id = floor(uv / sz); float t = hash12(id + floor(vObj.xz * 0.05 + 0.5) * 7.0), k = sat(2.0 - fw.y); const vec3 P[8] = vec3[8](vec3(.30,.055,.035), vec3(.045,.10,.22), vec3(.36,.35,.32), vec3(.33,.12,.03), vec3(.05,.15,.10), vec3(.12,.13,.14), vec3(.20,.05,.06), vec3(.10,.22,.30)); c = mix(vec3(.17,.12,.12), P[int(t * 7.99)] * (0.8 + 0.4 * n1), k); float e = max(bars(uv.x + 0.06, sz.x, 0.12, fw.x), bars(uv.y + 0.06, 2.62, 0.12, fw.y)); c *= 1.0 - 0.65 * e; rough = 0.6; }
  else if (${is('DECAL')}) { vec4 t = texture(tDecal, uv, uMipBias); if (t.a < 0.02) discard; c = mix(c, t.rgb, t.a); }
  writeG(c, N, rough, metal, flag, oaux, ao);
}`;
const SFRAG = /* glsl */`flat in float vFade; out vec4 o; void main() { o = vec4(1.0); }`;
const cache = new Map();
export function harbour(engine, { instanced = false, moving = false } = {}) {
  const k = `${instanced}${moving}`; let m = cache.get(k); if (!m) cache.set(k, m = copied({ name: 'waterfront' + (instanced ? '-inst' : ''), vert: VERT, frag: FRAG, shadowFrag: SFRAG, side: THREE.DoubleSide, defines: { ...(instanced ? { INSTANCED: 1 } : {}), ...(moving ? { MOVING: 1 } : {}) }, uniforms: { tDecal: { value: decalTexture() }, uSunCol: engine.skyU.uSunCol, uProj: engine.view.uProj, uRes: engine.view.uRes } }, instanced)); return m;
}
// Fixed geometry in world coordinates.
export function fixed(engine, geo, { shadow = true } = {}) { const m = harbour(engine), out = []; for (const [s, mat] of [[engine.opaque, m.main], [engine.casters, m.shadow]]) { if (s === engine.casters && !shadow) continue; const o = new THREE.Mesh(geo, mat); o.matrixAutoUpdate = false; s.add(o); out.push(o); } return out; }
// Levels of detail that follow how large things look, so a long lens still gets the detailed model.
export class ZoomLod extends LodSet {
  constructor(engine, lods, instances, opt = {}) { const mat = harbour(engine, { instanced: true, moving: !!opt.moving }); super(engine, lods.map(l => ({ ...l, mat })), instances, { zoom: 40, ...opt }); if (this.P) this.P.set(this.M); }
}
export const SEA_Y = SEA;
