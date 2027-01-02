// What the ordinary cars of the city are drawn with, parked and driving: paint, dust, tyres, panes, and the shade they throw on the road by standing so low over it.
// Two materials over the models of model.js. carMaterial() fills the G-buffer: paint under varnish (the light pass mirrors the street in it), dust where a street leaves it, no two cars alike. carPane() lies over the finished picture: glass that mirrors the houses opposite and lets one see the seats, and for every car one flat box round its wheels (floored()), in which the road is darkened.
// The staged cars of the films have their own, finer and dearer (shell.js).
import * as THREE from 'three';
import { gMaterial, FLAG } from '../../../engine/materials.js';
import { COMMON, SHLIGHT } from '../../../engine/common.js';
import { VIEW } from '../../../engine/renderer.js';
import { SKY_SAMPLE, AERIAL } from '../../../engine/sky.js';
import { EITHER } from '../../../engine/macro.js';
import { COPIES, EXT } from '../../../engine/batch.js';
import { KIND } from '../../kit.js';
import { decalTexture, drawing } from '../../decals.js';

export const FLOOR = 40, BEHIND = 1; // kinds of the glass pass: the box round the wheels; a pane as one sees it from inside (from outside it keeps GLASS, 2)

// The walls of four makes of tyre, each once round the wheel: a name nobody owns, the size, the small type, all of it twice.
const WALLS = [['VELORIA', 'TOURING A/S', '205/55R16 91V'], ['NORDELL', 'GRAND ROUTE', '225/50R17 94V'], ['TARAVEL', 'ECO 4', '195/65R15 91H'], ['CASTOVA', 'HIGHWAY H/T', '235/60R18 103H']]; let walls = null;
const wallTexture = () => walls ??= typeof document === 'undefined' ? new THREE.Texture() : drawing('car-tyres', 2048, 128, (c, w, h) => {
  c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; const put = (t, font, x, y, gap) => { c.font = font; let l = 0; for (const q of t) l += c.measureText(q).width + gap; x -= l / 2; for (const q of t) { const m = c.measureText(q).width; c.fillText(q, x + m / 2, y); x += m + gap; } };
  WALLS.forEach(([name, line, size], i) => { const y = i * 32 + 16.5; for (const s of [0, 0.5]) { put(name, 'italic 900 29px Arial, sans-serif', (s + 0.10) * w, y, 6); put(line, '700 15px Arial, sans-serif', (s + 0.222) * w, y - 6, 2); put('M+S  TUBELESS  RADIAL', '700 9px Arial, sans-serif', (s + 0.222) * w, y + 8, 1.5); put(size, '700 20px Arial, sans-serif', (s + 0.345) * w, y, 2.5); put('MAX LOAD 670 KG (1477 LBS)', '700 9px Arial, sans-serif', (s + 0.447) * w, y - 5, 1); put('MAX PRESS 350 KPA (51 PSI)', '700 9px Arial, sans-serif', (s + 0.447) * w, y + 7, 1); } });
}, { wrapS: THREE.RepeatWrapping });

// ---------------------------------------------------------------- what stands on the road
const PLACE = /* glsl */`
#ifdef INSTANCED
  copyIn(); mat4 M = instanceMatrix; vec4 tint = iTint;
  #ifdef MOVING
  mat4 P = iPrev;
  #else
  mat4 P = M;
  #endif
#else
  mat4 M = modelMatrix, P = uPrevModel; vec4 tint = uTint;
#endif`;
const VERT = /* glsl */`
in vec3 position; in vec4 normal; in vec4 aCol; in vec4 aMat; in vec4 aUv;
#ifdef INSTANCED
${COPIES}
#else
uniform mat4 uPrevModel, modelViewMatrix; uniform vec4 uTint;
#endif
#ifndef SHADOW
out vec4 vCol; flat out vec3 vTint; flat out vec4 vMat; out vec4 vUv; out vec4 vObj; out vec3 vObjN; flat out vec4 vCar; flat out mat3 vTurn;
#endif
flat out float vFade;
void main() {
${PLACE}
  bool gone = false; vec3 place = position, facing = normal.xyz;
#if defined(INSTANCED) && !defined(MOVING)
  if (aUv.z > -0.9 && aUv.z < -0.6 && position.z < 0.0 && abs(position.x) > 0.3) { // Wheels of a parked car: on a hill they are turned so that it would roll against the curb, away from it if it points uphill and towards it if downhill; on the flat as they came to stand
    float climb = -M[2].y, u = hash12(floor(M[3].xz * 7.0) + 5.1) - 0.5, s = abs(climb) > 0.03 ? sign(climb) * (0.36 + 0.14 * u) : u * u * u * 2.6, R = 0.30 + (-aUv.z - 0.65) / 1.5; vec2 d = vec2(sign(position.x) * (0.105 * aUv.w + 0.05), 2.0 * R * aUv.y), t = vec2(cos(s), sin(s));
    place.xz += vec2(d.x * t.x + d.y * t.y, d.y * t.x - d.x * t.y) - d; facing.xz = vec2(facing.x * t.x + facing.z * t.y, facing.z * t.x - facing.x * t.y); }
#endif
  vFade = tint.a; vec3 w = (M * vec4(place, 1.0)).xyz, n = normalize(mat3(M) * facing);
#ifndef SHADOW
  vCol = aCol; vTint = tint.rgb; vMat = aMat; vUv = aUv; vObj = vec4(position, aUv.z > -0.9 && aUv.z < -0.6 && abs(position.x) < 0.3 ? 0.33 + (mat3(M) * position).y : position.y); vObjN = normal.xyz; vTurn = mat3(M); // the fourth number: how high over the road, for a wheel too that turns by itself
  #ifdef MOVING
  vec2 at = tint.rg * 91.7 + tint.b * 13.1; // a car on the move keeps its looks by its paint
  #else
  vec2 at = floor(M[3].xz * 7.0) + tint.rg * 91.7;
  #endif
  vCar = vec4(hash12(at), hash12(at + 3.7), hash12(at + 11.3), hash12(at + 23.9));
  if (int(aMat.z + 0.5) == ${KIND.INTERIOR} && aMat.w > 127.5) { float k = aMat.w - 128.0; gone = hash12(at + 31.7 + 5.3 * floor(k / 16.0)) > mod(k, 16.0) / 15.0; } // what people leave in their cars, in some of them (model.js)
  if (aUv.z > 0.25) { float k = floor(hash12(at) * 32.0); vUv.xy += vec2(mod(k, 8.0), -floor(k / 8.0)) * vec2(192.0, 96.0) / 4096.0; } // a licence plate: one of 32, eight in a row (parts.js)
#endif
  emit(w, (P * vec4(place, 1.0)).xyz, n); if (uMacro.w > 0.5) {
#ifdef INSTANCED
    gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (mat3(M) * place + relTo(M[3].xyz)) + uMacro.xyz, 1.0);
#else
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
#endif
  }
#ifdef SHADOW
  gone = int(aMat.z + 0.5) == ${KIND.INTERIOR} && aMat.w > 127.5;
#endif
  if (gone) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); // all corners in one place outside the picture
}`;
// Shared by both: how dirty a car is, and how wide a pixel may be for a detail of that size still to show.
const CARE = /* glsl */`
const vec3 DUST = vec3(0.235, 0.205, 0.165);
float seen(float size, float px) { return 1.0 - smoothstep(size * 0.3, size, px); }
// car: four numbers that belong to this car. Most are a few weeks from their last wash, some fresh from it, a few have stood under the same tree for months.
float dirtOf(vec4 car) { float u = car.y; return 0.10 + 0.55 * u * u + 0.55 * smoothstep(0.90, 1.0, u); }
`;
const FRAG = /* glsl */`
in vec4 vCol; flat in vec3 vTint; flat in vec4 vMat; in vec4 vUv; in vec4 vObj; in vec3 vObjN; flat in vec4 vCar; flat in mat3 vTurn; flat in float vFade; uniform sampler2D tDecal, tWall;
bool faded(float f) { float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy + 5.588238 * f, vec2(0.06711056, 0.00583715)))); return vFade > 0.0 ? n > vFade : n < -vFade; }
vec3 lin(vec3 c) { return c * (c * (c * 0.305306011 + 0.682171111) + 0.012522878); }
${CARE}
// How much dust lies on a place of the body, 0 to 1: what the wheels throw up on the lower third and the back, what falls on whatever faces up, washed into streaks by the last drizzle.
float filmOn(vec3 o, vec3 n, float dirt, float px, float id) {
  float a = vnoise3(o * 2.1 + id * 31.7), b = vnoise3(o * 9.0 + id * 17.0), low = smoothstep(0.95, 0.10, o.y + 0.30 * (a - 0.5)), back = smoothstep(0.30, 0.90, n.z), top = smoothstep(0.50, 0.95, n.y), side = 1.0 - top;
  float f = 0.05 + 0.62 * low * low + 0.34 * back * (0.5 + 0.5 * low) + 0.20 * top; f *= 0.55 + 0.45 * a + 0.35 * b;
  float u = abs(n.x) > abs(n.z) ? o.z : o.x, wind = u + 0.010 * vnoise(vec2(u * 7.0, o.y * 6.0 + id * 30.0)), run = vnoise(vec2(wind * 44.0 + id * 90.0, o.y * 2.3)) * vnoise(vec2(u * 5.0 + id * 60.0, o.y * 3.1)), thin = vnoise(vec2(wind * 150.0 + id * 40.0, o.y * 3.0)); f *= 1.0 - side * (0.50 * smoothstep(0.22, 0.75, run) * seen(0.018, px) + 0.16 * smoothstep(0.4, 0.9, thin) * seen(0.007, px)) * smoothstep(0.15, 0.6, o.y);
  if (px < 0.006) { vec2 g = top > 0.3 ? o.xz : vec2(u, o.y); f += 0.20 * smoothstep(0.80, 0.92, vnoise(g * 380.0 + id * 70.0)) * (0.3 + low) * seen(0.004, px); // specks
    if (top > 0.0 && px < 0.004) { vec2 q = g / 0.017 + id * 190.0, k = floor(q); float R = 0.13 + 0.27 * hash12(k + 5.0) * hash12(k + 9.0) + 0.05 * hash12(k + 3.0), r = length(q - k - mix(vec2(R + 0.05), vec2(0.95 - R), vec2(hash12(k + 1.0), hash12(k + 2.0)))), w = max(0.07, px / 0.017); f += 0.34 * top * step(hash12(k), 0.85 * smoothstep(0.30, 0.75, vnoise(g * 9.0 + id * 20.0))) * (smoothstep(w, 0.0, abs(r - R)) * 0.07 / w + 0.22 * smoothstep(R, R - w, r)) * seen(0.004, px); } } // dried drops: each leaves a round rim, 5 to 15 mm across; one in a cell at most
  return sat(f * dirt * 1.35); }
// What falls from trees and birds on whatever faces up, and what other cars and garage doors leave at the corners. rgb: its colour, a: how much of the place it covers; bump: how the sheet is bent, in the frame of the car.
vec4 marksOn(vec3 o, vec3 n, vec4 car, float px, out vec3 bump) {
  vec4 m = vec4(0.0); bump = vec3(0.0); float a = fract(car.y * 17.3 + car.z), b = fract(car.y * 41.7 + car.w), c = fract(car.z * 29.1 + car.w), d = fract(car.w * 53.3 + car.y);
  if (n.y > 0.35 && a < 0.28) { vec2 g = o.xz / 0.105, k = floor(g); float h = hash12(k + car.x * 91.0); float many = 0.05 + 0.5 * smoothstep(0.16, 0.0, abs(o.z + 0.9)) * step(o.y, 1.15); if (h < many) { float t = hash12(k + 7.1) * 6.2832, s = hash12(k + 3.3); vec2 q = (fract(g) - 0.5 - 0.22 * (vec2(s, fract(s * 7.0)) - 0.5)) * 0.105; q = mat2(cos(t), sin(t), -sin(t), cos(t)) * q; float w = 0.0075 + 0.006 * fract(s * 13.0), l = 0.020 + 0.016 * fract(s * 5.0), e = abs(q.x) - w * sqrt(max(0.0, 1.0 - q.y * q.y / (l * l))) * (1.0 - 0.35 * q.y / l); float in_ = (1.0 - smoothstep(-px, px, e)) * step(abs(q.y), l); vec3 tone = mix(vec3(0.17, 0.095, 0.035), vec3(0.26, 0.20, 0.055), fract(s * 23.0)); m = vec4(tone * (0.75 + 0.5 * smoothstep(0.0, 0.002, abs(q.x))), in_ * seen(0.03, px)); } } // dry leaves, most in the corner under the windscreen
  if (n.y > 0.25 && b < 0.24) { vec2 g = o.xz / 0.43 + car.zw * 7.0, k = floor(g); float h = hash12(k + 17.0); if (h < 0.22) { vec2 q = (fract(g) - 0.25 - 0.5 * vec2(hash12(k + 1.0), hash12(k + 2.0))) * 0.43; float R = 0.008 + 0.012 * fract(h * 37.0), w = 0.0055 * (vnoise(q * 105.0 + k) - 0.5) + 0.0018 * (vnoise(q * 420.0) - 0.5), r = min(length(q * vec2(1.0, 0.76)), length(q - R * vec2(1.15, 0.9)) + 0.62 * R) + w, in_ = 1.0 - smoothstep(R - px, R + px, r); if (in_ > m.a) m = vec4(mix(vec3(0.56, 0.56, 0.52) * (0.86 + 0.28 * vnoise(q * 300.0)), vec3(0.15, 0.145, 0.10), 0.85 * smoothstep(R * 0.55, R * 0.20, length(q + R * vec2(0.22, -0.15)) + w)), in_ * 0.92 * seen(0.03, px)); } } // birds: a blot with a drop beside it
  if (c < 0.16 && px < 0.006) { float y = o.y - (0.42 + 0.16 * d), z = abs(o.z) - 1.75; if (abs(y) < 0.10 && z > 0.0 && (o.x > 0.0) == (d > 0.4)) { float s = vnoise(vec2((o.z + o.x) * 5.0, o.y * 260.0 + car.x * 90.0)), t = vnoise(vec2((o.z - o.x) * 9.0, o.y * 90.0)), in_ = smoothstep(0.66, 0.74, s) * smoothstep(0.45, 0.60, t) * smoothstep(0.10, 0.04, abs(y)) * smoothstep(0.0, 0.25, z); if (in_ > m.a) m = vec4(vec3(0.48, 0.48, 0.47), in_ * 0.8); } } // somebody else's bumper
  if (d < 0.11 && abs(n.x) > 0.7) { vec2 q = vec2(o.z - (car.x - 0.5) * 2.2, o.y - 0.56 - 0.2 * car.y); if ((o.x > 0.0) == (c > 0.5)) { float r = 0.055 + 0.05 * car.z; bump = vec3(0.0, q.y, q.x) * exp(-dot(q, q) / (r * r)) * 1.5; } } // a dent of a door
  return m; }
// Varnish flows a little before it is dry: a skin like that of an orange, seven millimetres from hill to hill, and long soft waves of the sheet below.
float peel(vec3 p) { return vnoise3(p * 150.0) * 0.000016 + vnoise3(p * 62.0 + 9.0) * 0.00003; }
void main() {
  if (vFade < 0.999 && faded(uFrameNo)) discard;
  int kind = int(vMat.z + 0.5); float rough = vMat.x / 255.0, metal = vMat.y / 255.0, aux = vMat.w / 255.0, flag = 0.0, oaux = 0.0, ao = 1.0; vec3 N = normalize(vN), n = normalize(vObjN), o = vObj.xyz; float high = vObj.w; if (!gl_FrontFacing) { N = -N; n = -n; }
  vec3 c = lin(mix(vCol.rgb, vTint, vCol.a)); bool letter = vUv.z > -0.5; if (letter) { vec4 t = texture(tDecal, vUv.xy, uMipBias); c = mix(c, t.rgb, t.a); }
  float id = vCar.x, dirt = dirtOf(vCar), px = length(fwidth(o)), turn = max(length(dFdx(N)), length(dFdy(N))), edge = smoothstep(60.0, 160.0, turn / max(px, 1e-5)), up = sat(n.y), down = sat(-n.y);
  bool wheel = vUv.z > -0.9 && vUv.z < -0.6;
  // The car shades its own lower half: half of what a door sees is the road beside it, and close to the sill that lies in the dark.
  ao = (1.0 - 0.46 * smoothstep(0.80, 0.10, high) * sat(0.65 - n.y)) * (1.0 - 0.55 * smoothstep(0.2, 0.9, down) * smoothstep(0.55, 0.15, high));
  if (wheel) {
    // Places on a wheel: vUv.xy from its middle in halves of its radius, w across it, outwards positive.
    vec2 h = vUv.xy * 2.0; float r = length(h), a = atan(h.y, h.x), x = vUv.w, out_ = smoothstep(0.5, 0.95, abs(n.x)), n1 = vnoise(vec2(a * 5.0 + id * 40.0, r * 9.0)), n2 = vnoise(vec2(a * 46.0, r * 70.0 + id * 9.0));
    ao = (1.0 - (0.72 - 0.38 * out_) * smoothstep(0.22, 0.62, high)) * mix(0.35, 1.0, smoothstep(-0.9, 0.45, x)); // the upper half stands in the arch
    ao = mix(ao, 1.0, 0.35 * out_ * smoothstep(0.55, 0.25, high));
    if (kind == ${KIND.RUBBER} || (kind == ${KIND.PLAIN} && rough > 0.85)) {
      float k = sat((r - 0.67) / 0.33), ax = abs(x), d = 1.0, mm = px * 1000.0; c = vec3(0.050, 0.049, 0.047) * (0.85 + 0.3 * n1); rough = 0.80; metal = 0.0;
      if (r > 0.962 && ax < 0.93) { // tread: blocks with slanted cuts between four grooves
        float t = a * 13.5 + (ax > 0.56 ? 0.75 * sign(x) + 0.55 * x : ax > 0.19 ? 1.9 * x : 0.0), f = abs(fract(t) - 0.5), g = min(abs(ax - 0.19), abs(ax - 0.56)); d *= 1.0 - 0.7 * seen(0.003, px) * (1.0 - smoothstep(0.03, 0.07, f)) * step(0.19, ax); d *= 1.0 - 0.8 * seen(0.008, px) * (1.0 - smoothstep(0.035, 0.05, g)); c *= 0.85; }
      else { d *= 1.0 - 0.45 * seen(0.0025, px) * (1.0 - smoothstep(0.004, 0.012, min(abs(k - 0.20), abs(k - 0.80)))); d *= 1.0 - 0.35 * seen(0.003, px) * smoothstep(0.81, 0.83, k) * smoothstep(0.95, 0.93, k) * smoothstep(0.25, 0.45, abs(fract(a * 30.0) - 0.5));
        // Raised lettering, read clockwise from outside on both sides of the car
        if (px < 0.006 && k > 0.37 && k < 0.67) { float l = textureLod(tWall, vec2(-sign(n.x) * a / 6.2831853 + id * 7.0, 1.0 - (floor(fract(id * 13.0) * 4.0) + (0.67 - k) / 0.30) * 0.25), max(0.0, log2(px * 1160.0) - 0.4)).r; c *= 1.0 + 0.40 * l; rough = mix(rough, 0.58, l); } c *= 1.0 + 0.35 * smoothstep(0.55, 0.50, abs(k - 0.50)) * seen(0.01, px) - 0.25 * smoothstep(0.90, 0.99, k); }
      ao *= d; c *= mix(1.0, d, 0.65); float dust = sat((0.10 + 0.20 * n1 + 0.12 * n2 + 0.22 * smoothstep(0.80, 1.0, k) * (1.0 - step(0.962, r)) + 0.15 * smoothstep(0.16, 0.0, k)) * (0.45 + 0.8 * dirt)); c = mix(c, DUST * 0.75, dust * 0.34);
    } else { float brake = sat((0.25 + 0.5 * n1 + 0.35 * smoothstep(0.35, 0.60, r) * n2) * (0.5 + dirt)) * (1.0 - 0.6 * out_); // dust of the brakes: brown, in every corner that no brush reaches
      c = mix(c, vec3(0.060, 0.046, 0.034), 0.25 * brake + 0.45 * brake * (1.0 - out_)); rough = mix(max(rough, 0.30), 0.75, 0.6 * brake); c = mix(c, DUST, 0.10 * dirt); if (kind == ${KIND.PAINT}) { metal = max(metal, 0.45); flag = ${FLAG.PAINT}.0; oaux = 0.35 + 0.5 * brake; } }
  } else if (kind == ${KIND.PAINT}) {
    flag = ${FLAG.PAINT}.0; float film = filmOn(o, n, dirt, px, id), dull = 0.0;
    float open = 1.0; if (vCol.a > 0.5) { // the paint of the body: metallic or not, each car a shade of its own. Half a tint: the sheet turns into a gap or into the bowl of a handle
      open = sat((vCol.a - 0.5) * 2.0); vec3 own = lin(vTint);
      float hi = max(own.r, max(own.g, own.b)), lo = min(own.r, min(own.g, own.b)); bool white = lo > 0.50, flat_ = white ? vCar.w < 0.65 : vCar.w < (hi < 0.02 ? 0.45 : hi - lo > 0.12 ? 0.35 : 0.08);
      c *= 0.90 + 0.18 * vCar.z; metal = flat_ ? 0.0 : white ? 0.18 : 0.60; rough = flat_ ? 0.55 : 0.40;
      if (px < 0.0022 && !flat_) c *= 1.0 + 0.5 * seen(0.0020, px) * (hash12(floor(vec2(o.x + o.y * 0.37, o.z + o.y * 0.71) * 2600.0)) - 0.5); // flakes, from very near only
      // Old cars: the varnish on roof and hood has gone milky in the sun, in patches
      float old = smoothstep(0.14, 0.06, id) * smoothstep(0.45, 0.95, n.y), patch_ = smoothstep(0.35, 0.65, vnoise3(o * 3.7 + id * 90.0) + 0.25 * (vnoise3(o * 23.0) - 0.5)); dull = old * (0.35 + 0.6 * patch_); c = mix(c, mix(vec3(lum(c)), c, 0.5) * 0.85 + 0.10, 0.45 * old * patch_);
      if (px < 0.006) { vec3 q = o + id * 5.0; const float h = 0.0012; float p0 = peel(q); vec3 g = vec3(peel(q + vec3(h, 0, 0)), peel(q + vec3(0, h, 0)), peel(q + vec3(0, 0, h))) - p0; g /= h; g -= n * dot(g, n); N = normalize(N - vTurn * g * seen(0.006, px)); }
    } else { rough = max(rough, 0.25); film *= 0.8; }
    vec3 bent; vec4 mark = marksOn(o, n, vCar, px, bent); N = normalize(N + vTurn * bent); c = mix(c, mark.rgb, mark.a); film = max(film, mark.a); c = mix(c, DUST, film * 0.80 * (1.0 - mark.a)); metal *= 1.0 - film; rough = mix(rough, 0.8, film); dull = max(dull, film * 1.15);
    // A rolled edge mirrors the other side of its gap, not the sky; and where a pixel holds a whole bend, no single image
    ao *= (1.0 - 0.55 * edge) * (0.45 + 0.55 * open); c *= (1.0 - 0.60 * edge) * (0.65 + 0.35 * open); /* and lies in the shade of the panel beside it */ dull = max(dull, max(0.85 * edge, 1.0 - open)); dull = max(dull, 0.8 * smoothstep(0.35, 1.2, turn));
    oaux = -1.0 - sat(dull);
  } else if (kind == ${KIND.GLASS}) { flag = ${FLAG.GLASS}.0; rough = 0.05; c = mix(c, DUST, 0.10 * dirt); ao = 1.0; }
  else if (kind == ${KIND.LIGHT}) { oaux = aux * 24.0; rough = 0.3; }
  else if (kind == ${KIND.INTERIOR}) { c *= 0.55; ao = 0.44; /* panes and their dust let a good half of the sun through; the light of the sky in the cabin is counted in ao */ if (n.y > 0.5 && o.y > 1.15 && o.z < 0.6 && c.r > 0.13) c *= 0.05; } // the back of the roof lining, seen through the top of the windscreen: light in the grid of the shadow map there came out as a row of dots
  else if (kind == ${KIND.PLAIN} && aux > 0.7) { // coloured glass of lamps and reflectors: prisms on its inner side throw the light back
    bool flank = abs(n.x) > 0.7; float w = seen(0.0045, px), f = fract((flank ? o.z : o.x) / 0.0042), g = fract(o.y / 0.0084); vec3 t = flank ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0); N = normalize(N + vTurn * (t * (f < 0.5 ? 0.42 : -0.42) + vec3(0.0, g < 0.5 ? 0.16 : -0.16, 0.0)) * w); c *= mix(0.80, 0.42 + 0.95 * abs(f - 0.5) * 2.0, w); rough = mix(0.34, 0.16, w); }
  else if (metal > 0.6) { if (rough > 0.05) { c = mix(c, DUST, 0.25 * dirt * (0.4 + smoothstep(0.7, 0.1, o.y))); rough = sat(rough + 0.15 * dirt); } } // all but the glass of the mirrors
  else { float n1 = vnoise3(o * 5.0 + id * 11.0), film = filmOn(o, n, dirt, px, id); c *= 0.9 + 0.2 * n1; c = mix(c, vec3(0.040, 0.039, 0.038), (rough > 0.55 && metal < 0.1 && !letter && lum(c) < 0.05 ? 0.10 + 0.40 * vCar.w * (0.4 + 0.6 * up) : 0.0)); c = mix(c, DUST, film * (letter ? 0.35 : 0.24)); } // plastic greys in the sun
  if (oaux < -0.5) { float k = floor((-1.0 - oaux) * 31.0 + 0.5) * 128.0 + floor(clamp(high, 0.05, 1.98) * 64.0 + 0.5); oaux = k * k * (64.0 / (4095.0 * 4095.0)); } // both numbers in the twelve bits of aux, see the light pass: how dull the varnish is, how high over the road
  else if (flag == ${FLAG.PAINT}.0) { float k = floor(sat(oaux) * 31.0 + 0.5) * 128.0 + floor(clamp(high, 0.05, 1.98) * 64.0 + 0.5); oaux = k * k * (64.0 / (4095.0 * 4095.0)); }
  writeG(c, N, rough, metal, flag, oaux, ao);
}`;
const made = {};
export function carMaterial({ instanced = true, moving = false } = {}) {
  return made[`${instanced}${moving}`] ??= (() => {
    const m = gMaterial({ name: 'car' + (moving ? '-moving' : ''), vert: VERT, frag: FRAG, side: THREE.DoubleSide, defines: { ...(instanced ? { INSTANCED: 1 } : {}), ...(moving ? { MOVING: 1 } : {}) }, uniforms: { tDecal: { value: decalTexture() }, tWall: { value: wallTexture() }, uPrevModel: { value: new THREE.Matrix4() }, uTint: { value: new THREE.Vector4(1, 1, 1, 1) }, tCopy: { value: null }, tList: { value: null } } });
    if (instanced) for (const x of [m.main, m.shadow]) x.vertexShader = EXT + x.vertexShader; m.rigid = true; m.pane = carPane; return m;
  })();
}

// ---------------------------------------------------------------- what lies over the picture
// Glass, and the box round the wheels. In the box the picture is only darkened: for the spot of road behind each pixel it is worked out how much of the sky the car takes away from it, under the floor, beside the sills and in the wedge where each tyre meets the road. What the sun shines on stays as it is.
const PANE_VERT = /* glsl */`precision highp float; in vec3 position; in vec4 normal; in vec4 aCol; in vec4 aMat; in vec4 aUv; uniform mat4 projectionMatrix, viewMatrix, modelMatrix, modelViewMatrix; uniform vec4 uMacro; uniform vec3 uCam, uCamLo;
#ifdef INSTANCED
${COPIES}
#endif
out vec3 vW; out vec3 vN; out vec3 vObj; out vec3 vRay; out vec2 vPane; flat out vec3 vEye; flat out vec4 vC; flat out vec4 vD; flat out vec4 vCar; flat out float vFade; flat out float vKind;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main() {
#ifdef INSTANCED
  copyIn(); mat4 M = instanceMatrix; vFade = abs(iTint.a); vec3 tint = iTint.rgb;
#else
  mat4 M = modelMatrix; vFade = 1.0; vec3 tint = vec3(1.0);
#endif
#ifdef MOVING
  vec2 at = tint.rg * 91.7 + tint.b * 13.1;
#else
  vec2 at = floor(M[3].xz * 7.0) + tint.rg * 91.7;
#endif
  vCar = vec4(hash(at), hash(at + 3.7), hash(at + 11.3), hash(at + 23.9));
  vec4 w = M * vec4(position, 1.0); vW = w.xyz; vN = mat3(M) * normal.xyz; vObj = position; vC = aCol; vD = aUv; vPane = vec2(aUv.y * 0.5, aUv.w * 2.0); vKind = aMat.z; vec3 from = (M[3].xyz - uCam) - uCamLo; vRay = mat3(M) * position + from; vEye = -(transpose(mat3(M)) * from); vRay = transpose(mat3(M)) * vRay; gl_Position = projectionMatrix * viewMatrix * w; if (uMacro.w > 0.5) {
#ifdef INSTANCED
    gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (mat3(M) * position + from), 1.0);
#else
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
#endif
  } }`;
const PANE_FRAG = /* glsl */`in vec3 vW; in vec3 vN; in vec3 vObj; in vec3 vRay; in vec2 vPane; flat in vec3 vEye; flat in vec4 vC; flat in vec4 vD; flat in vec4 vCar; flat in float vFade; flat in float vKind; out vec4 o; uniform sampler2D tEnv; uniform vec3 uGroundCol; uniform vec4 uMacro; uniform mat3 uRay;
${CARE}
// Share of the sky that a spot of the road still sees, e metres outside the car's outline (inside: negative), p in the frame of the car
float roomFor(vec3 p, vec2 half_, float floor_, vec4 wheels) {
  // A floor at that height and walls of a metre above it, each way by itself: half of what lies between the two edges, as sines. Outside the outline the far edge is the top of the wall.
  vec2 a = abs(p.xz), b = half_ - vec2(0.22 * smoothstep(half_.y - 0.7, half_.y, a.y), 0.16 * smoothstep(half_.x - 0.5, half_.x, a.x)), i = b - a, j = b + a, e = max(-i, 0.0), h = vec2(floor_) + e.yx, w = mix(vec2(1.05), h, step(0.0, i)); // the corners are round
  vec2 s = 0.5 * (i / sqrt(i * i + w * w) + j / sqrt(j * j + h * h)); float v = 1.0 - sat(s.x) * sat(s.y) * smoothstep(1.25, 0.45, length(e));
  for (int k = 0; k < 2; k++) { vec2 d = vec2(max(abs(a.x - wheels.z) - wheels.w, 0.0), max(abs(p.z - wheels[k]) - 0.055, 0.0)); float u = length(d * vec2(1.25, 0.80)); v *= (1.0 - 0.93 * exp(-u * u / 0.0042)) * (1.0 - 0.38 * exp(-u / 0.16)); }
  return 0.05 + 0.95 * v; } // never all dark: the road outside throws light under the car
void main() {
  float d = texelFetch(tDepth, ivec2(gl_FragCoord.xy), 0).r, ns = ign(gl_FragCoord.xy, uFrame); vec3 L = uSun;
  if (vKind > ${FLOOR - 0.5}) { // the far sides of the box, so that every pixel is asked once, from inside it too
    if (gl_FrontFacing || d <= 0.0) discard; float s = linZ(d) * gl_FragCoord.w; vec3 p = vEye + vRay * s; vec2 half_ = vec2(vD.x, vC.x) * 4.0; if (any(greaterThan(abs(p.xz), half_ + 1.3)) || p.y > 0.34 || p.y < -0.45) discard;
    float v = mix(1.0, roomFor(p, half_, vC.y, vec4(vD.yz * 4.0, vC.z * 2.0, vC.w * 0.5)), (1.0 - smoothstep(0.03, 0.34, p.y)) * smoothstep(-0.45, -0.20, p.y)); if (v > 0.985) discard;
    vec3 q = uCam + (vW - uCam) * s; float sky = lum(uSH[0]) * 0.886 * 0.75, lit = L.y > 0.0 && p.y < 0.2 ? lum(uSunCol) * L.y * sunShadow(q + vec3(0.0, 0.02, 0.0), vec3(0.0, 1.0, 0.0), L, ns) : 0.0;
    o = vec4(0.0, 0.0, 0.0, mix(1.0, (lit + sky * v) / (lit + sky), vFade)); return; }
  if (d > gl_FragCoord.z * 1.0002) discard; vec3 v = uMacro.w > 0.5 ? uRay * vec3(gl_FragCoord.xy, 1.0) / gl_FragCoord.w : vW - uCam, wp = vW; float dist = length(v); vec3 dir = v / dist, V = -dir, N = normalize(vN), n = N; bool within = dot(N, V) < 0.0; if (within != (vKind < ${BEHIND}.5)) discard; if (within) N = -N;
  float nv = sat(dot(N, V)), f1 = 0.04 + 0.96 * pow(1.0 - nv, 5.0), F = 2.0 * f1 / (1.0 + f1), dirt = dirtOf(vCar), dark = smoothstep(0.55, 0.30, vC.g); // both faces of the sheet
  vec3 R = reflect(dir, N), c, day = uSunCol * max(L.y, 0.0), sky = uSH[0] * 0.886; const float rough = 0.03; const bool leaf = false; float vis = 1.0; vec3 bounce = vec3(0.0), E = vec3(0.0); vec4 canyon = vec4(0.0);
  if (within) { c = (day * 0.02 + sky * 0.05) * 0.35 / PI; F *= 0.8; } // from inside it mirrors the cabin
  else {
    @AMBIENT@
    R.y = max(R.y, -0.98); vec4 rf = mirror(wp, N, R, 170.0, ns); /* this line, letter for letter, is what engine/rays/glass.js looks for: in a recording it sends a ray */ vec3 q = normalize(vec3(R.x, max(R.y, 0.0) * 0.9 + 0.02, R.z)); c = textureLod(tEnv, vec2(atan(q.z, q.x) / (2.0 * PI), asin(clamp(q.y, -1.0, 1.0)) / PI + 0.5), 0.5).rgb;
    float opp = canyon.w > 0.0 ? smoothstep(canyon.w * 1.25 + 0.02, canyon.w * 0.55, max(R.y, 0.0) / max(length(R.xz), 1e-3)) : 0.0; c = mix(c, canyon.rgb, opp * 0.85);
    float below = smoothstep(0.03, -0.03, R.y); if (below > 0.0 && rf.a < 1.0) { float t = max(vObj.y, 0.1) / max(-R.y, 0.015); vec3 g = wp + R * min(t, 40.0) + vec3(0.0, 0.04, 0.0); float lit = L.y > 0.0 ? sunShadow(g, vec3(0.0, 1.0, 0.0), L, ns) : 0.0; c = mix(c, (day * lit + sky * mix(0.2, 0.8, smoothstep(0.1, 1.5, t * length(R.xz)))) * 0.09 / PI, below); } // the road, with the shade that lies on it
    c = mix(c, rf.rgb, rf.a); }
  // What is on a pane. vPane: how far from its edge, how high above its foot, both in metres; vD.x: which one.
  float px = length(fwidth(vObj)), stuck = 0.0, wiped = 0.0, shut = 0.0; vec3 what = vec3(0.0); int who = vD.z > -0.5 ? int(floor(vD.x * 8.0 + 0.5)) : 0; if (who == 0 && vObj.z > 0.0) F *= 0.55; // tail lamps are red all through: only their outer face mirrors the sky
  if (who < 0) { float x = vObj.x, e = vPane.x, b = vPane.y; bool front = who == -1;
    if (front) for (int k = 0; k < 2; k++) { vec2 q = vec2(x - (k == 0 ? -0.62 : -0.02), b + 0.02); float r = length(q), a = atan(q.y, q.x); wiped = max(wiped, smoothstep(0.10, 0.12, r) * smoothstep(0.64, 0.625, r) * smoothstep(0.05, 0.10, a) * smoothstep(1.95, 1.88, a)); } // where the wipers go
    if (px < 0.004) { vec2 g = vec2(x, b) / 0.0042; g.x += 0.5 * mod(floor(g.y), 2.0); float s = length(fract(g) - 0.5), size = 0.52 * sat((0.056 - e) / 0.024); shut = max(shut, smoothstep(size + px / 0.0042, size, s) * step(0.02, size) * step(e, 0.056)); } // the black edge ends in dots
    else shut = max(shut, 0.6 * sat((0.056 - e) / 0.024) * step(e, 0.056));
    if (front) shut = max(shut, 0.45 * smoothstep(0.17, 0.05, e) * step(0.35, b) * step(0.25, fract(vCar.z * 7.0))); // a darker band along the top
    else if (px < 0.012) { float f = abs(fract(b / 0.029) - 0.5) * 0.029, line = sat((0.0009 + px * 0.5 - (0.0145 - f)) / max(px, 1e-4)) * min(1.0, 0.0018 / px) * step(0.055, e); shut = max(shut, 0.75 * line); what += vec3(0.20, 0.105, 0.060) * line; } // the wires that warm it
#ifndef MOVING
    if (front && fract(vCar.y * 23.0) < 0.09 && !within) { float f = fract(x / 0.15), in_ = smoothstep(0.030, 0.034, e) * smoothstep(0.03, 0.05, b) * (1.0 - 0.9 * smoothstep(0.0, 0.006, 0.055 - length(vec2(x, b - 0.66)))); shut = max(shut, in_); what = mix(what, vec3(0.50, 0.51, 0.53) * (f < 0.5 ? 0.95 : 0.62) * (0.9 + 0.2 * vnoise(vec2(x * 30.0, b * 24.0))), in_); }
#endif
    vec2 q = front ? vec2(x - 0.15, b - 0.60) : vec2(x + 0.40 + 0.05 * vCar.z, b - 0.105); bool has = front ? vCar.z < 0.35 : vCar.w < 0.45; // a box for the bridge toll behind the mirror; a permit in the corner of the rear window
    vec2 half_ = front ? vec2(0.045, 0.028) : vec2(0.045, 0.030); float in_ = smoothstep(px, -px, max(abs(q.x) - half_.x, abs(q.y) - half_.y)); if (has && in_ > 0.0 && e > 0.03) { stuck = in_; float u = fract(vCar.w * 31.0); vec3 col = front ? vec3(0.62) : mix(vec3(0.66, 0.66, 0.62), u < 0.35 ? vec3(0.05, 0.12, 0.34) : u < 0.7 ? vec3(0.42, 0.05, 0.05) : vec3(0.06, 0.24, 0.12), step(0.010, q.y)); if (!front) col *= 1.0 - 0.75 * step(q.y, 0.006) * step(-0.022, q.y) * step(abs(q.x), 0.036) * step(0.45, vnoise(vec2(q.x * 420.0, floor((q.y + 0.022) / 0.0095) * 7.0 + u * 90.0))) * seen(0.004, px); what = mix(what, col, in_); } }
  float film = (dirt * (0.030 + 0.05 * vnoise3(vObj * 7.0 + vCar.x * 50.0) + 0.05 * smoothstep(0.3, 0.9, n.y)) + 0.05 * dirt * smoothstep(0.10, 0.02, vPane.x) * step(float(who), -0.5)) * (1.0 - 0.75 * wiped) * (who == -2 ? 1.5 : 1.0), sh = L.y > -0.01 ? sunOn(v, vW, n, L, ns) : 0.0, nl = sat(dot(n, L)); // dust shows where the sun falls on it
  c = c * F + film * (1.0 - F) * 0.45 * (uSunCol * sh * (nl + 0.25 * sat(-dot(n, L))) + sky * 0.6) / PI + (within ? vec3(0.0) : uSunCol * sh * min(pow(sat(dot(R, L)), 9000.0) * 260.0, 260.0) * F);
  shut = max(shut, stuck); c += what * (1.0 - F) * (uSunCol * sh * (nl + (within ? 0.3 : 0.0)) + sky * 0.8) / PI;
  float T = mix(0.80, 0.20, dark) * (1.0 - F) * (1.0 - film) * (1.0 - shut); vec3 ins, tr; aerial(uCam, dir, dist, ins, tr); o = vec4(max(c, vec3(0.0)) * tr * vFade, mix(1.0, T, vFade)); }`;
export function carPane(engine, { instanced = true, moving = false } = {}) {
  const k = `${instanced}${moving}`, all = engine.carPanes ??= {}; if (all[k]) return all[k]; const H = engine.hooks, near = 'NEARBY';
  return all[k] = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, name: 'car glass', side: THREE.DoubleSide, transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor, blendEquation: THREE.AddEquation, defines: { ...(instanced ? { INSTANCED: 1 } : {}), ...(moving ? { MOVING: 1 } : {}) },
    uniforms: { ...engine.view, ...engine.skyU, ...engine.sky.haze, ...engine.shadows.uniforms, ...engine.ambient, ...H.uniforms, ...engine.nearby, tEnv: { value: engine.sky.env.texture }, uPrevModel: { value: new THREE.Matrix4() }, uTint: { value: new THREE.Vector4(1, 1, 1, 1) }, tCopy: { value: null }, tList: { value: null } },
    vertexShader: (instanced ? EXT : '') + PANE_VERT, fragmentShader: `#ifdef ${near}\n#define STACKED // sixteen pictures are all a shader may ask, see bounce.js\n#endif\n#define SUN_FIND 6\n#define SUN_TAPS 8\n` + COMMON + VIEW + SKY_SAMPLE + AERIAL + EITHER + SHLIGHT + `\n#ifdef RAYED // rays bring three pictures of their own and see the houses themselves: what none of them finds is sky\nvec4 mirror(vec3 p, vec3 n, vec3 d, float far, float ns) { return vec4(0.0); }\n#else\n${H.lightDefs}\n#endif\n` + PANE_FRAG.replace('@AMBIENT@', () => `\n#ifndef RAYED\n${H.lightAmbient}\n#endif\n`),
    onBeforeCompile: s => { if (s.fragmentShader.includes(' struck(')) s.fragmentShader = '#define RAYED\n' + s.fragmentShader; } }); // engine/rays/glass.js has changed the text
}

// The glass of a model with the box round its wheels in front of it. o: its entry in specs.js. Who draws this needs carPane(), for any other glass the box would be a pane too.
const boxed = new Map();
export function floored(o, glass, key = '') {
  const k = o.name + key; if (boxed.has(k)) return boxed.get(k); const G = glass?.attributes, a = o.W / 2 + 1.25, b = o.L / 2 + 1.25, y0 = -0.45, y1 = 0.34, n = G ? G.position.count : 0, all = 8 + 2 * n, out = new THREE.BufferGeometry(), P = new Float32Array(all * 3), N = new Int16Array(all * 4), C = new Uint8Array(all * 4), A = new Uint8Array(all * 4), U = new Int16Array(all * 4), q = v => Math.round(v / 4 * 32767), t = o.tyre;
  for (let i = 0; i < 8; i++) { P.set([i & 1 ? a : -a, i & 2 ? y1 : y0, i & 4 ? b : -b], i * 3); N[i * 4 + 1] = 32767; C.set([(o.L / 2 - 0.10) / 4 * 255, 0.19 * 255, (o.W / 2 - t.w / 2 - 0.02) / 2 * 255, t.w / 2 / 0.5 * 255].map(Math.round), i * 4); A.set([0, 0, FLOOR, 0], i * 4); U.set([q(o.W / 2 - 0.05), q(o.fa - o.L / 2), q(o.fa + o.wb - o.L / 2), q(t.R)], i * 4); }
  // Every pane twice: first all as they look from inside (kind BEHIND), then as they look from outside. So what lies behind is always drawn first, and the sky in the near pane is not dimmed by the far one.
  if (G) for (const s of [8, 8 + n]) { P.set(G.position.array, s * 3); N.set(G.normal.array, s * 4); C.set(G.aCol.array, s * 4); A.set(G.aMat.array, s * 4); U.set(G.aUv.array, s * 4); if (s === 8) for (let i = s; i < s + n; i++) A[i * 4 + 2] = BEHIND; } const box = [0, 2, 1, 1, 2, 3, 4, 5, 6, 5, 7, 6, 0, 1, 4, 1, 5, 4, 2, 6, 3, 3, 6, 7, 0, 4, 2, 2, 4, 6, 1, 3, 5, 3, 7, 5], I = glass?.index.array ?? [];
  out.setAttribute('position', new THREE.BufferAttribute(P, 3)); out.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); out.setAttribute('aCol', new THREE.BufferAttribute(C, 4, true)); out.setAttribute('aMat', new THREE.BufferAttribute(A, 4, false)); out.setAttribute('aUv', new THREE.BufferAttribute(U, 4, true)); const J = new Uint16Array(box.length + 2 * I.length); J.set(box); for (let i = 0; i < I.length; i++) { J[box.length + i] = I[i] + 8; J[box.length + I.length + i] = I[i] + 8 + n; } out.setIndex(new THREE.BufferAttribute(J, 1)); out.computeBoundingSphere(); out.computeBoundingBox(); boxed.set(k, out); return out;
}
