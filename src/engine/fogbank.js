// The fog of San Francisco: a low layer of cloud, some two hundred metres thick, that lies over the ocean, comes through the Golden Gate as a tongue and dries up over the land.
// ../../tools/bake/fog.mjs has worked out how long the way from the open ocean is to every spot; here the hour says how far the fog has got. So the front needs no drawing: it flows round the headlands by itself, and moves with the clock.
// One pass at half the resolution walks along every line of sight that touches the layer and gathers light, a second one lays the result over the picture, minding the edges of whatever stands in front. Whoever looks elsewhere pays for a single look-up.
import * as THREE from 'three';
import { Pass, SHLIGHT, compiled, rt } from './common.js';
import { VIEW } from './renderer.js';
import { AERIAL, LUX, SKY_SAMPLE } from './sky.js';
import { frame } from './materials.js';
import { FIELD, fogU } from './fogfield.js';
import { AROUND, GRID } from './lamps.table.js';

const TOP = 330, STEPS = 44, REACH = [[0, 2900], [4, 3100], [7, 2500], [10, 1900], [12, 1450], [14.5, 1200], [16.5, 1500], [18, 2100], [20.5, 2700], [24, 2900]]; // metres of way behind the open ocean by the hour of a June day
const CLOUD = /* glsl */`
// How thick the fog is at a place, 0 to 1.45: soft above, torn into wisps at the front.
float puffs(vec3 p, float t) { vec2 q = p.xz + p.y * vec2(1.3, 0.7) + uMove.zw * 1.7; return mix(fogNoise(q, 340.0, t), fogNoise(q.yx + uMove.xy * 0.6, 97.0, t), 0.3); }
float fogThick(vec3 p, float t) { vec3 l = fogLayer(p.xz, t); if (l.z <= 0.0 || p.y > l.x + 8.0) return 0.0;
  float c = puffs(p, t), edge = fogEdge(l.z); return smoothstep(0.0, 34.0 + 26.0 * (1.0 - edge), l.x - (c - 0.35) * mix(62.0, 44.0, edge) - p.y) * smoothstep(-16.0, 16.0, p.y - l.y) * edge * (0.55 + 0.9 * c); }
`;
// When the sun is low or gone, the fog shows the sky above it, and that has two colours then: what slopes towards the sunset turns orange and pink, what faces away or lies between the crests takes the blue of the other half and of the zenith. Thin crests let the glow behind them through. And what lies far off drowns in the glow of the horizon.
const DUSK = SHLIGHT + /* glsl */`
uniform vec3 uSunDir; // where the sun stands, also below the horizon. The last glow comes from there until it has faded out, and not from uSun: once the sun is four degrees down that is the moon, somewhere else altogether
// The lamps of the city come on while the sky still has plenty of light: here it is night only once the sun stands ten degrees below the horizon.
float fogNight() { return smoothstep(0.095, 0.17, -uSunDir.y); }
float duskOf(float night) { return (1.0 - smoothstep(0.02, 0.16, uSunDir.y)) * (1.0 - night); }
// N: how the surface slopes. high: 1 on a crest, 0 deep between them. tau: how much fog lies between here and the glow. zenith, glow: how bright the sky is overhead and low over the place where the sun is
vec3 duskGlow(vec2 sun) { return skyRadiance(normalize(vec3(sun.x, 0.04, sun.y))); }
vec3 duskZenith() { vec3 c = skyRadiance(vec3(0.0, 1.0, 0.0)); return mix(vec3(lum(c)), c, 0.7); } // light that has bounced about in a cloud has lost some of its blue
vec3 duskLight(vec3 N, float high, float tau, vec2 sun, vec3 zenith, vec3 glow) { return glow * high * high * (0.26 * sat(dot(N, normalize(vec3(sun.x, 0.2, sun.y)))) + 0.16 * exp(-0.55 * tau)) + 1.35 * (mix(0.85 * zenith, skyIrr(N), 0.2 + 0.8 * high) + skyIrr(vec3(sun.x, 0.0, sun.y)) * (0.9 * exp(-0.55 * tau) + 0.35 / (1.0 + 0.6 * tau)) * mix(0.25, 1.0, high)); }
// At night the lamps of the streets and of the bridge stand in the fog and make it shine from inside, in soft patches. uStreet: how much of what falls on a square metre down there comes out above, 0 by day
uniform sampler2D tAround; uniform float uStreet;
vec3 fromBelow(vec3 p) { vec2 u = (p.xz - vec2(${GRID.x0}.0, ${GRID.z0}.0)) / ${(AROUND.n * AROUND.cell).toFixed(1)}; if (uStreet <= 0.0 || min(u.x, u.y) < 0.0 || max(u.x, u.y) > 1.0) return vec3(0.0); vec3 c = textureLod(tAround, u, 0.0).rgb; return c * c * uStreet * exp(-max(p.y - 30.0, 0.0) / 110.0); }
vec3 drown(vec3 c, vec3 dir, float at, float dusk, float tr) { return mix(c, skyRadiance(normalize(vec3(dir.x, max(dir.y, 0.006), dir.z))) * (1.0 - tr), dusk * (1.0 - exp(-pow(at / 34000.0, 3.0)))); }
`;
const MARCH = VIEW + SKY_SAMPLE + AERIAL + FIELD + CLOUD + DUSK + /* glsl */`
in vec2 vUv; layout(location = 0) out vec4 o; layout(location = 1) out vec4 o1; // the light of the fog and what gets through it; how far away it is and how deep
void main() {
  o1 = vec4(1e5, 1.0, 0.0, 0.0); ivec2 full = ivec2(gl_FragCoord.xy) * 2; float d = texelFetch(tDepth, min(full, textureSize(tDepth, 0) - 1), 0).r; vec2 uv = (vec2(full) + 0.5) / uRes; vec3 ray = rayAt(uv); float rl = length(ray), far = d <= 0.0 ? 60000.0 : min(linZ(d) * rl, 60000.0); vec3 dir = ray / rl; o = vec4(0.0, 0.0, 0.0, 1.0);
  // the stretch of the line of sight between the sea and the highest fog
  float t = 0.0, end = far; if (uCam.y > ${TOP}.0) { if (dir.y >= -1e-4) return; t = (${TOP}.0 - uCam.y) / dir.y; } else if (dir.y > 1e-4) end = min(end, (${TOP}.0 - uCam.y) / dir.y); if (t >= end) return;
  float tr = 1.0, at = 0.0, sq = 0.0, sum = 0.0, n = ign(gl_FragCoord.xy, uFrame);
  for (int i = 0; i < ${STEPS}; i++) {
    vec3 p = uCam + dir * t; vec2 w = fogWay(p.xz); float dt, more = max(float(i) - 14.0, 0.0); more = 1.0 + more * more / 120.0; // whoever has come far in small steps takes longer ones: a line of sight that grazes the front would otherwise end over it, and there were dark slots in the bank, with bright islands over them
    if (w.y > 260.0) dt = w.y - 200.0; else {
      vec3 l = fogLayer(p.xz, t); float gap = p.y - l.x - 26.0;
      if (gap > 0.0) dt = max(max(14.0, 0.012 * t) * more, 0.75 * gap / (abs(dir.y) + 0.10)); else {
        /* thin fog in long steps, dense fog in short ones */ dt = (24.0 + 0.012 * t) * more; float q = fogThick(uCam + dir * (t + dt * n), t); dt = clamp(0.42 / max(q * uFog.z, 1e-5), dt, max(dt, min(110.0 + 0.012 * t, 30.0 / max(abs(dir.y), 0.02)))); if (q > 0.0) { float a = (1.0 - exp(-q * uFog.z * min(dt, end - t))); sum += tr * a; float m = t + dt * n; at += tr * a * m; sq += tr * a * m * m; tr *= 1.0 - a; if (tr < 0.015) { tr = 0.0; break; } }
      }
    }
    t += dt; if (t > end) break;
  }
  if (sum < 0.002) return; at /= sum; o1.rg = vec2(at, max(1.8 * sqrt(max(sq / sum - at * at, 0.0)), 6.0)); vec3 P = uCam + dir * at, L = uSun; vec2 g = normalize(L.xz + 1e-5), last = normalize(uSunDir.xz + 1e-5); float e = 110.0;
  // lit like a white, slightly rough blanket: by its slope, by what of it rises towards the sun, darker the deeper one looks into it
  vec3 l0 = fogLayer(P.xz, at); vec3 F = vec3(P.x, l0.x, P.z); float n0 = puffs(F, at), hx = fogLayer(P.xz + vec2(e, 0.0), at).x - l0.x + (puffs(F + vec3(14.0, 0.0, 0.0), at) - n0) * 105.0, hz = fogLayer(P.xz + vec2(0.0, e), at).x - l0.x + (puffs(F + vec3(0.0, 0.0, 14.0), at) - n0) * 105.0, hs = fogLayer(P.xz + g * 260.0, at).x, low = max(l0.x - P.y, 0.0);
  vec3 N = normalize(vec3(-hx, e * 0.5, -hz)); float up = max(L.y, 0.02), lit = sat((dot(N, L) + 0.18) / 1.18) * exp(-max(hs - P.y - 260.0 * up / max(length(L.xz), 0.05), 0.0) / 60.0) * exp(-low / 95.0), c = dot(dir, L);
  vec3 sky = uHazeAmb / 0.19; sky = mix(vec3(lum(sky)), sky, 0.5) /* light that has bounced about inside a cloud has lost the blue of the sky */; float night = fogNight(); sky *= mix(vec3(1.0), vec3(0.27, 0.225, 0.18), night); /* at night only the city below lights it */ vec3 amb = sky * mix(0.42, 0.95, exp(-low / 120.0)); float dusk = duskOf(night); if (dusk > 0.0) { float hd = dot(g, last) > 0.9999 ? hs : fogLayer(P.xz + last * 260.0, at).x; amb = mix(amb, duskLight(N, exp(-low / 60.0), uFog.z * max(hd - P.y + 40.0, 0.0) * 2.0, last, duskZenith(), duskGlow(last)), dusk); }
  vec3 rad = uSunCol * (0.215 * lit + 0.035 * pow(sat(c), 6.0) * (0.3 + tr)) + amb + fromBelow(P);
  vec3 ins, ta; aerial(uCam, dir, at, ins, ta); o = vec4((rad * ta + ins) * (1.0 - tr), tr); if (dusk > 0.0) o.rgb = drown(o.rgb, dir, at, dusk, tr);
}`;
// The same bank through a long lens, which lays half a kilometre of it across the whole picture. There steps of two hundred metres would tear it to shreds, and one sees what it is made of: heads of 160, 60, 20 and 8 metres that rise and roll on each other, solid, with creases between them.
// Each place on the way through it asks how much of the sun still reaches it, through the heads near it and past the crests farther on. So with the sun behind the bank its body is dim, its thin upper rim glows, and the disc shines through that rim, weaker and redder.
const LENS = VIEW + SKY_SAMPLE + AERIAL + FIELD + DUSK + /* glsl */`
uniform float uTime, uAir; uniform highp sampler3D tHeads; uniform vec4 uLens; // how far the long lens has taken over (0 to 1), width of a pixel one metre away, metres by which the smooth layer lies lower than for others, how much the sun tears the front
in vec2 vUv; layout(location = 0) out vec4 o; layout(location = 1) out vec4 o1;
const mat2 TURN = mat2(0.8, 0.6, -0.6, 0.8);
float head(vec3 p, float size, float t) { return textureLod(tHeads, p / size, log2(max(t * uLens.y * 64.0 / size, 1.0))).r - 0.5; }
// Metres that the heads stand out of the smooth layer: the two large sizes, the two small ones. They drift with the wind and rise, so they swell and sink.
float swell(vec3 p, float t) { p.xz += uMove.zw * 1.3; p.y = p.y * 1.25 - (uTime + uAir) * 1.1; return 36.0 * head(p, 620.0, t) + 16.0 * head(vec3(TURN * p.xz, p.y + 40.0).xzy, 230.0, t); }
float knobs(vec3 p, float t) { p.xz = TURN * (p.zx + uMove.wz * 1.3); p.y = p.y * 1.25 - (uTime + uAir) * 0.7; return exp2(-max(t - 9000.0, 0.0) / 7000.0) /* a dozen kilometres off a thousand of them stand behind each other: only their mist is left */ * (7.0 * head(p, 83.0, t) + 2.8 * head(vec3(TURN * p.xz, p.y).xzy, 31.0, t)); }
float sink(float t) { float d = max(t - 8000.0, 0.0); return d * d / 1.46e7; } // the earth is round: so much lower lies the sea there
// When the sun of noon eats the front away it does not fade as a whole, or half transparent boards would stand on the water: its surface sinks, until only the highest heads are left, apart from each other and still dense.
float front(float deep) { return mix(fogEdge(deep), smoothstep(40.0, 240.0, deep), uLens.w); }
vec3 layer(float way, vec2 p, float t) { vec3 l = fogLayerOf(way, p, t * 0.5, t); l.x -= uLens.z + uLens.w * 78.0 * (1.0 - smoothstep(60.0, 760.0, l.z)); return l; }
// deep: how far below its surface, in metres. How thick it is there, 0 to 1
float body(float deep, float y, vec3 l, float t) { return smoothstep(0.0, 8.0 + 0.0007 * t, deep) * smoothstep(-16.0, 16.0, y - l.y) * front(l.z); }
void main() {
  o1 = vec4(1e5, 1.0, 0.0, 0.0); ivec2 full = ivec2(gl_FragCoord.xy) * 2; float d = texelFetch(tDepth, min(full, textureSize(tDepth, 0) - 1), 0).r; vec2 uv = (vec2(full) + 0.5) / uRes; vec3 ray = rayAt(uv); float rl = length(ray), far = d <= 0.0 ? 60000.0 : min(linZ(d) * rl, 60000.0); vec3 dir = ray / rl; o = vec4(0.0, 0.0, 0.0, 1.0);
  float t = 0.0, end = far; if (uCam.y > ${TOP}.0) { if (dir.y >= -1e-4) return; t = (${TOP}.0 - uCam.y) / dir.y; } else if (dir.y > 1e-4) end = min(end, (${TOP}.0 - uCam.y) / dir.y + 2000.0); if (t >= end) return;
  float thick = uFog.z * mix(1.0, 2.8, uLens.x), n = fract(ign(gl_FragCoord.xy, 0.0) + 0.618034 * uFrame), loose = 0.7 + 0.3 * fract(ign(gl_FragCoord.yx + 37.0, 0.0) + 0.754878 * uFrame) /* no two lines of sight take the same steps, or the steps show as thin lines along every crest */, tr = 1.0, at = 0.0, sq = 0.0, sum = 0.0; vec3 L = uSun, D = uSunDir, rad = vec3(0.0); float night = fogNight(); D.y = max(D.y, 0.06 * smoothstep(0.002, -0.010, D.y) * (1.0 - night)); /* once the sun is down the light comes from the glow above the horizon */ bool moon = dot(uSun, uSunDir) < 0.999; if (!moon) L = D;
  float a0 = degrees(length(dir - L)), fwd = 3.2 * exp(-a0 / 0.5) + 0.9 * exp(-a0 / 2.0) + 0.2 * exp(-a0 / 7.0) + 0.04; // what the droplets throw forward, close round the sun most of all
  vec3 sky = uHazeAmb / 0.19; sky = mix(vec3(lum(sky)), sky, 0.5); sky *= mix(vec3(1.0), vec3(0.27, 0.225, 0.18), night); float dusk = duskOf(night); vec2 last = D.xz / max(length(D.xz), 0.02); vec3 zenith = duskZenith(), glow = duskGlow(last); int ways = moon && dusk > 0.0 ? 2 : 1;
  for (int i = 0; i < 520; i++) {
    float more = float(i) / 170.0, dt; more = 1.0 + more * more; /* whoever has come far in small steps takes longer ones: every line of sight gets to its end */ vec3 p = uCam + dir * t; p.y += sink(t); vec2 w = fogWay(p.xz);
    if (w.y > 260.0) dt = (w.y - 200.0) * loose; else {
      vec3 l = layer(w.x, p.xz, t); float over = p.y - l.x - 28.0;
      if (over > 0.0) dt = max(16.0 + 0.002 * t, 0.8 * over / (abs(dir.y) + 0.25)) * loose; else if (l.z < 30.0) dt = (45.0 - 0.5 * l.z) * loose; else if (p.y < l.y - 18.0) dt = max(16.0 + 0.002 * t, (l.y - 16.0 - p.y) / (abs(dir.y) + 0.06)) * loose; /* under it */ else {
        over = p.y - l.x - swell(p, t) - 5.0; if (over > 0.0) dt = max(6.0 + 0.0008 * t, over / 0.6) * more * loose; else {
          dt = (8.0 + 0.001 * t) * more * loose; float m = t + dt * n; vec3 q = uCam + dir * m; q.y += sink(m); float h = swell(q, t) + knobs(q, t), deep = l.x + h - q.y, c = body(deep, q.y, l, t);
          if (c > 0.0) {
            float a = 1.0 - exp(-c * thick * min(dt, end - t)), b = tr * a; sum += b; at += b * m; sq += b * m * m;
            // the sun: through what lies near, and past the crests on its way. When the moon has taken over but the sky still glows, both ways count: glowing is the one to the last glow
            float tau, glowing = 0.0, steep; for (int k = 0; k < ways; k++) { vec3 L = k == 0 && dusk > 0.0 ? D : L; float flat_ = max(length(L.xz), 0.02), rise = L.y / flat_, s = 0.0, ds = 12.0; tau = 0.0; steep = smoothstep(0.25, 0.45, L.y); vec3 lu = l; if (steep < 1.0) { for (int j = 0; j < 5; j++) { vec3 u = q + L * (s + ds * n); if (j > 2) lu = layer(fogWay(u.xz).x, u.xz, t); tau += body(lu.x + swell(u, t) + (j < 2 ? knobs(u, t) : 0.0) - u.y, u.y, lu, t) * thick * ds; s += ds; ds *= 2.1; }
            for (int j = 0; j < 4; j++) { s *= 1.9; float y = q.y + rise * s; if (y > 300.0 || tau > 14.0) break; vec2 u = q.xz + L.xz / flat_ * s; lu = layer(fogWay(u).x, u, t); tau += 6.0 * smoothstep(-6.0, 24.0, lu.x - y) * front(lu.z); } }
            if (steep > 0.0) { /* from high up it comes straight down through the layer: how much of that lies above is known without looking for it, and nothing flickers */ vec3 u = q + L * max(deep, 0.0) / L.y; tau = mix(tau, thick * front(l.z) * 0.5 * (max(deep, 0.0) + max(layer(fogWay(u.xz).x, u.xz, t).x + swell(u, t) + knobs(u, t) - q.y, 0.0)) / L.y, steep); } if (k == 0) glowing = tau; }
            float high = smoothstep(-26.0, 14.0, q.y - l.x); // the crests see more of the sky than what lies between them
            vec3 amb = sky * mix(0.36, 0.95, high); if (dusk > 0.0) { float e = 12.0 + 0.002 * t; vec3 x = q + vec3(e, 0.0, 0.0), z = q + vec3(0.0, 0.0, e); amb = mix(amb, duskLight(normalize(vec3(h - swell(x, t) - knobs(x, t), e * 0.6, h - swell(z, t) - knobs(z, t))), high, glowing, last, zenith, glow), dusk); }
            rad += b * (uSunCol * (fwd * exp(-tau) + ((0.05 + 0.07 * steep) * exp(-0.07 * tau) + (0.27 - 0.07 * steep) * exp(-0.5 * tau)) * mix(0.55, 1.0, high)) + amb * (0.7 + 0.3 * exp(-max(deep, 0.0) / 14.0)) + fromBelow(q));
            tr *= 1.0 - a; if (tr < 0.012) { tr = 0.0; break; } dt = clamp(0.5 / max(c * thick, 1e-4), dt * 0.6, dt);
          }
        }
      }
    }
    t += dt; if (t > end) break;
  }
  if (sum < 0.002) return; at /= sum; o1.rg = vec2(at, max(1.8 * sqrt(max(sq / sum - at * at, 0.0)), 6.0)); vec3 ins, ta; aerial(uCam, dir, at, ins, ta); o = vec4(rad / sum * ta * (1.0 - tr) + ins * (1.0 - tr), tr); if (dusk > 0.0) o.rgb = drown(o.rgb, dir, at, dusk, tr);
}`;
const OVER = VIEW + /* glsl */`
in vec2 vUv; uniform sampler2D tFog; out vec4 o;
float zAt(ivec2 q) { float d = texelFetch(tDepth, min(q, textureSize(tDepth, 0) - 1), 0).r; return d <= 0.0 ? 60000.0 : min(linZ(d), 60000.0); }
void main() {
  ivec2 me = ivec2(gl_FragCoord.xy), m = textureSize(tFog, 0) - 1; vec2 f = vec2(me) * 0.5; ivec2 b = ivec2(floor(f)); vec2 w = f - vec2(b); float Z = zAt(me); vec4 s = vec4(0.0); float sum = 0.0;
  for (int k = 0; k < 4; k++) { ivec2 q = b + ivec2(k & 1, k >> 1); float a = ((k & 1) == 0 ? 1.0 - w.x : w.x) * (k < 2 ? 1.0 - w.y : w.y); float apart = abs(zAt(q * 2) - Z) / Z; a = (a + 0.002) / (0.0004 + apart * apart); /* one part in a hundred from the wrong side of an edge would already draw a bright line where the sun stands behind the fog */ s += texelFetch(tFog, clamp(q, ivec2(0), m), 0) * a; sum += a; }
  o = s / sum; if (o.a > 0.9995) discard;
}`;

// Both pictures below as numbers of 16 bits: with 8 the smooth layer would be a flight of steps, seen from so low.
const fine = v => Uint16Array.from(v, THREE.DataUtils.toHalfFloat);
// A picture of clouds without seams, 256 x 256.
function drift(exact) {
  const N = 256, v = new Float32Array(N * N); let seed = 7; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647; let amp = 1;
  for (let c = 4; c <= 128; c *= 2) {
    const g = Float32Array.from({ length: c * c }, R), s = N / c, q = (p, r) => g[(r % c) * c + p % c];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const fx = x / s, fy = y / s, i = Math.floor(fx), k = Math.floor(fy), u = fx - i, w = fy - k, a = u * u * (3 - 2 * u), b = w * w * (3 - 2 * w); v[y * N + x] += amp * ((q(i, k) * (1 - a) + q(i + 1, k) * a) * (1 - b) + (q(i, k + 1) * (1 - a) + q(i + 1, k + 1) * a) * b); }
    amp *= 0.52;
  }
  let lo = 1e9, hi = -1e9; for (const q of v) { lo = Math.min(lo, q); hi = Math.max(hi, q); }
  const t = new THREE.DataTexture(exact ? fine(v.map(q => (q - lo) / (hi - lo))) : Uint8Array.from(v, q => (q - lo) / (hi - lo) * 255), N, N, THREE.RedFormat, exact ? THREE.HalfFloatType : THREE.UnsignedByteType); return Object.assign(t, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, unpackAlignment: 1, needsUpdate: true });
}

// Rounded heads with creases between them, 64 x 64 x 64, without seams: how near the nearest of 4 x 4 x 4 scattered points is.
function heads() {
  const N = 64, C = 4, S = N / C, P = []; let seed = 11; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647; for (let i = 0; i < C ** 3; i++) P.push([0.12 + 0.76 * R(), 0.12 + 0.76 * R(), 0.12 + 0.76 * R(), 0.75 + 0.5 * R()]); const v = new Float32Array(N ** 3), of = (i, j, k) => P[((k + C) % C * C + (j + C) % C) * C + (i + C) % C];
  for (let z = 0, o = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, o++) { const X = (x + 0.5) / S, Y = (y + 0.5) / S, Z = (z + 0.5) / S, a = Math.floor(X), b = Math.floor(Y), c = Math.floor(Z); let best = 9; for (let k = -1; k < 2; k++) for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const p = of(a + i, b + j, c + k), dx = a + i + p[0] - X, dy = b + j + p[1] - Y, dz = c + k + p[2] - Z, d = (dx * dx + dy * dy + dz * dz) * p[3]; if (d < best) best = d; } v[o] = Math.max(0, 1 - best * 1.05); }
  const mid = v.reduce((a, b) => a + b) / v.length - 0.5; return Object.assign(new THREE.Data3DTexture(fine(v.map(q => q - mid)), N, N, N), { format: THREE.RedFormat, type: THREE.HalfFloatType, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, wrapR: THREE.RepeatWrapping, magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, unpackAlignment: 1, needsUpdate: true });
}

// How far the long lens has taken over, by the height of the picture: not at all at 14 degrees and more, for on foot one can zoom in to 16 (src/app/controls.js), and all of it at 8.
// film: nobody waits for its pictures, so it begins at 28 degrees there and has taken over at 16.
export const longLens = (degrees, film = false) => { const k = Math.tan(degrees * Math.PI / 360) / Math.tan(Math.PI / 18); return 1 - (film ? THREE.MathUtils.smoothstep(k, 0.80, 1.42) : THREE.MathUtils.smoothstep(k, 0.40, 0.70)); };
export class FogBank {
  constructor(engine, field) {
    this.e = engine; const { W, H, x0, z0, res } = this.field = field; this.way = field.data.way.array; this.bytes = new Uint8Array(W * H * 2);
    this.map = Object.assign(new THREE.DataTexture(this.bytes, W, H, THREE.RGFormat), { magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, unpackAlignment: 1 });
    this.u = fogU; fogU.tWay.value = this.map; fogU.tDrift.value = drift(); fogU.uWay.value.set(x0, z0, 1 / (W * res), 1 / (H * res));
    this.march = new Pass(MARCH, { ...engine.view, ...engine.skyU, ...engine.sky.haze, ...this.u, uSH: engine.ambient.uSH, uSunDir: frame.uSunDir, tAround: { value: null }, uStreet: { value: 0 } }, { name: 'fog bank' });
    this.over = new Pass(OVER, { ...engine.view, tFog: { value: null } }, { name: 'fog bank over', blending: THREE.CustomBlending }); Object.assign(this.over.material, { blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
    this.at = null;
  }
  // Where fog can be at all with the front at this place: the distance to it lets the lines of sight leap over everything else.
  let(reach) {
    this.u.uFog.value.x = reach; /* the front itself moves without steps, there is room for that around the places below */ if (this.at !== null && Math.abs(this.at - reach) < 40) return; this.at = reach; const { W, H, res } = this.field, N = W * H, d = new Float32Array(N), most = (reach + 560) / 50; for (let i = 0; i < N; i++) d[i] = this.way[i] <= most ? 0 : 1e6;
    const go = (i, j, l) => { if (d[j] + l < d[i]) d[i] = d[j] + l; }, S = Math.SQRT2;
    for (let k = 0; k < H; k++) for (let i = 0; i < W; i++) { const o = k * W + i; if (i) go(o, o - 1, 1); if (k) { go(o, o - W, 1); if (i) go(o, o - W - 1, S); if (i < W - 1) go(o, o - W + 1, S); } }
    for (let k = H - 1; k >= 0; k--) for (let i = W - 1; i >= 0; i--) { const o = k * W + i; if (i < W - 1) go(o, o + 1, 1); if (k < H - 1) { go(o, o + W, 1); if (i) go(o, o + W - 1, S); if (i < W - 1) go(o, o + W + 1, S); } }
    for (let i = 0; i < N; i++) { this.bytes[i * 2] = this.way[i]; this.bytes[i * 2 + 1] = Math.min(255, Math.max(0, (d[i] - 1.5) * res * 0.92 / 50)); } this.map.needsUpdate = true;
  }
  clock(hour) { const i = Math.max(1, REACH.findIndex(q => q[0] >= hour)), [h0, a] = REACH[i - 1], [h1, b] = REACH[i]; this.let(a + (b - a) * (hour - h0) / (h1 - h0)); }
  // Its shaders come after the first picture; then it draws in within a few seconds.
  open(now = false) { return compiled(this.e.r, this.march, this.over).then(() => { this.amount = now ? 1 : 0; this.e.fog = this; }); }
  // The version for long lenses, made when one is first used.
  async ready() { const far = this.far ?? new Pass(LENS, { ...this.march.uniforms, uTime: this.e.skyU.uTime, tDrift: { value: drift(true) }, tHeads: { value: heads() }, uLens: { value: new THREE.Vector4() } }, { name: 'fog bank far' }); Object.assign(far.material, { blendSrc: THREE.ConstantAlphaFactor, blendDst: THREE.OneMinusConstantAlphaFactor }); await compiled(this.e.r, far); this.far ??= far; }
  size(w, h) { const a = Math.ceil(w / 2), b = Math.ceil(h / 2); const h2 = this.e.sky.haze; if (this.out?.width !== a || this.out.height !== b) { this.out?.dispose(); this.out = rt(a, b, { filter: THREE.NearestFilter, count: 2 }); } h2.tFogA.value = this.out.textures[0]; h2.tFogB.value = this.out.textures[1]; }
  // For a film that asks for it: the fog at full size, with its own stream and its own light (fog/film.js), from now on or until film(null). groundAt(x, z): how high the ground lies. middle: what the city's clock says in the middle of the shot. at, look, sun: the camera and the sun there.
  async film(groundAt, middle, at, look, sun = null) { if (!groundAt) { this.fine?.dispose(); this.fine = null; return; } const f = this.fine ?? await new (await import('./fog/film.js')).FilmFog(this.e, this).ready(groundAt, at ? [at, look] : []); if (middle !== undefined) f.middle = middle; if (this.fine && at) f.place(at, look); f.still = sun; this.fine = f; }
  render(r, to) {
    const flag = this.e.sky.haze.uFogLayer.value; flag.x = 0; if (this.at === null || this.off) return; flag.x = 1; this.size(to.width, to.height); const t = frame.uTime.value; this.amount = Math.min(1, this.amount + Math.max(0, t - frame.uPrevTime.value) / 6); this.u.uFog.value.z = 0.017 * this.amount * this.amount; const s = t + this.e.sky.air; this.u.uMove.value.set(-4.6 * s, 1.5 * s, -7.4 * s, 0.9 * s); if (this.fine && this.e.shutter) return this.fine.render(r, to);
    const lamps = this.e.lamps, m = this.march.uniforms; m.uStreet.value = lamps?.on ? 0.5 * AROUND.full * LUX / Math.PI * frame.uGain.value * (1 - THREE.MathUtils.smoothstep(frame.uDusk.value, -4.4, -2.2)) : 0; if (lamps?.on) m.tAround.value = lamps.pass.uniforms.tAround.value;
    const p = this.e.view.uProj.value.y, k = longLens(Math.atan(1 / p) * 360 / Math.PI, !!this.e.shutter), { far } = this;
    if (k < 1 || !far) this.march.render(r, this.out); if (k > 0) if (far) { far.uniforms.uLens.value.set(k, 4 / (p * to.height), 16 * k, this.e.shutter ? THREE.MathUtils.smoothstep(this.e.sky.sun.y, 0.35, 0.65) : 0); far.material.blending = k < 1 ? THREE.CustomBlending : THREE.NoBlending; far.material.blendAlpha = k; far.render(r, this.out); } else this.asked ??= (this.e.baking ??= []).push(this.ready().catch(e => console.error('[engine]', e))); this.over.uniforms.tFog.value = this.out.texture; this.over.render(r, to);
  }
}
