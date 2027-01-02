import * as THREE from 'three';
import { Pass, compiled, rt } from './common.js';

// Physically based sky after Hillaire 2020: transmittance and multiple scattering tables, then a sky-view table.
// Distances here are kilometres. The marine haze over the bay is extra Mie density with a low scale height.
export const ATMOS = /* glsl */`
const float RG = 6360.0, RT = 6460.0;
// Four bands: deep red, orange, green, blue; the screen's red is the mean of the first two. Integrated over the whole spectrum: the usual samples at 680, 550 and 440 nm scatter too little red, and skies turn green.
// Why red is two bands: ozone eats orange and hardly touches deep red. Overhead that makes the blue of the blue hour, while along the horizon, where only deep red gets through, it stays orange. One red for both gives a yellow-green evening sky.
// uOzone: what it takes of each band. Between the warm horizon and the blue above it a real sky is grey and never green; with the sun up it takes that much green for it (AIR.day). Once the sun is down the other number keeps the blue hour blue (AIR.dusk), and that is also what sunlight is weighed with on its way to the ground.
const vec4 RAY = vec4(5.90e-3, 8.28e-3, 13.76e-3, 33.1e-3);
uniform float uMie, uMieH; uniform vec4 uOzone;
vec2 raySphere(float r, float mu, float R) { float d = r * r * (mu * mu - 1.0) + R * R; if (d < 0.0) return vec2(-1.0); d = sqrt(d); return vec2(-r * mu - d, -r * mu + d); }
const vec4 MIE = vec4(0.79, 0.85, 1.0, 1.22); // fine haze scatters blue a little more than red
void medium(float h, out vec4 sR, out vec4 sM, out vec4 ext) { float dR = exp(-max(h, 0.0) / 8.0), dM = exp(-max(h, 0.0) / uMieH) * uMie, dO = max(0.0, 1.0 - abs(h - 25.0) / 15.0); sR = RAY * dR; sM = 3.996e-3 * dM * MIE; ext = sR + 4.44e-3 * dM * MIE + uOzone * dO; }
vec2 trUV(float r, float mu) { float H = sqrt(RT * RT - RG * RG), rho = sqrt(max(0.0, r * r - RG * RG)), d = max(0.0, -r * mu + sqrt(max(0.0, r * r * (mu * mu - 1.0) + RT * RT))), a = RT - r, b = rho + H; return vec2((d - a) / (b - a), rho / H); }
float phR(float c) { return 3.0 / (16.0 * PI) * (1.0 + c * c); }
float phM(float c) { const float g = 0.80; float k = 3.0 / (8.0 * PI) * (1.0 - g * g) / (2.0 + g * g); return k * (1.0 + c * c) / pow(1.0 + g * g - 2.0 * g * c, 1.5); }
`;
const SKYUV = /* glsl */`
// Sky-view mapping: azimuth from the sun, elevation squeezed towards the horizon.
vec2 skyUV(vec3 d, vec3 s) { float el = asin(clamp(d.y, -1.0, 1.0)); float v = 0.5 + 0.5 * sign(el) * sqrt(abs(el) / (PI * 0.5)); float az = atan(d.z, d.x) - atan(s.z, s.x); return vec2(fract(az / (2.0 * PI)), v); }
`;
export const SKY_SAMPLE = SKYUV + /* glsl */`
uniform sampler2D tSky; uniform vec3 uSun, uSunCol; uniform float uSunE, uPale;
// Film and camera sensors record a deeper blue than the bare spectrum gives; away from the hazy horizon the visible sky gets that extra depth. uPale: 0 by day, 1 at night, when both film and eye lose the colours of what is dark.
vec3 skyRadiance(vec3 d) { vec3 c = textureLod(tSky, skyUV(d, uSun), 0.0).rgb * uSunE; float k = smoothstep(0.0, 0.32, d.y); return max(mix(vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), c, 1.0 + k * mix(0.36, -0.28, uPale)) * mix(vec3(1.0), vec3(1.04, 0.95, 1.07), k * (1.0 - uPale)), 0.0); }
// How far below the level line sea and sky meet for an eye that is so high: the sea sinks by r r / 14600 km beyond eight kilometres (src/world/water.js). The sky was made for an eye at the shore, so its horizon is let down to that line.
float horizonDip(float high) { return 2.0 * (sqrt(6.4e7 + 1.46e7 * max(high, 0.0)) - 8000.0) / 1.46e7; }
vec3 skyward(vec3 d, float high) { float dip = horizonDip(high), y = d.y + dip; return vec3(d.x, max(y - dip * smoothstep(0.0, 0.35, y), 0.0021), d.z); }
`;
// The disc of the sun, half a degree wide. High up it is so bright that film and eye see nothing but white. Low over the sea one looks at it through three hundred kilometres of air and can look into it: every quarter of a degree further down takes away half of its light, and more of the yellow than of the red. The air also lifts its lower edge more than the upper one, and where layers of warm and cold air lie on each other the rim is wavy.
// uRim: logarithm of the disc's colour in the middle, how that grows with the height and how that bends (heights in parts of its radius). uDisc: radius, how much the air flattens it, how far the waves reach, 0.
export const DISC = /* glsl */`
uniform vec3 uRim[3], uHalo; uniform vec4 uDisc;
// What haze and lens scatter forward, round the sun. uHalo: its colour
vec3 aureole(vec3 d) { float c = dot(d, uSun), a = degrees(c > 0.999 ? max(length(d - uSun), 0.0047) /* even across the disc itself */ : acos(clamp(c, -1.0, 1.0))); return uHalo * (9.0 * exp(-a / 0.55) + 0.9 * exp(-a / 2.2) + 0.10 * exp(-a / 7.0)) * smoothstep(-0.02, 0.01, d.y); }
vec3 sunDisc(vec3 d, float px) {
  float h = length(uSun.xz); vec3 q = (d - uSun) / uDisc.x; /* the difference of two numbers close to each other: nothing is lost */ vec2 p = vec2((uSun.x * q.z - uSun.z * q.x) / h, q.y * h - (uSun.x * q.x + uSun.z * q.z) / h * uSun.y); if (dot(d, uSun) < 0.0 /* the way opposite lies just as near to that line */ || max(abs(p.x), abs(p.y)) > 1.1 + px / uDisc.x) return vec3(0.0);
  // The air lies in layers, and each bends the light a little differently: the rim gets steps, where one layer ends and the next begins.
  float lay = vnoise(vec2(p.y * 6.5 + 4.0, 1.7)) - 0.5; p.x *= 1.0 + uDisc.z * 1.3 * smoothstep(-0.12, 0.12, lay) * smoothstep(1.0, -0.4, p.y);
  float low = smoothstep(0.5, -1.0, p.y), y = p.y / (1.0 - uDisc.y) + uDisc.z * low * (vnoise(vec2(p.x * 0.7 + 3.0, p.y * 5.0 + uTime * 0.05)) + 0.45 * vnoise(vec2(p.x * 1.9 - uTime * 0.03, p.y * 13.0 + 7.0)) + 0.2 * vnoise(vec2(p.x * 9.0 + uTime * 0.2, p.y * 29.0)) - 0.82), r = length(vec2(p.x, y)), e = px / uDisc.x;
  return exp(uRim[0] + (uRim[1] + uRim[2] * p.y) * p.y) * pow(vec3(max(sqrt(max(1.0 - r * r, 0.0)), 0.03)), mix(vec3(0.35, 0.5, 0.7), vec3(0.5, 0.95, 1.7), uDisc.w)) /* darker and redder towards the rim, where one looks into higher and cooler layers of the sun: hot in the middle, orange at the edge */ * (1.0 - smoothstep(1.0 - e, 1.0 + e, r));
}
`;
// Thin bands of cloud, far out over the ocean, as they lie there on most evenings: they draw over the lower part of the setting sun and glow at their edges. uDisc.w: how low the sun stands, 0 by day. When a film lets the wind blow (uAir), a wind of eighteen metres a second from the north carries them along, thirty kilometres away, against the way of the sun; the finer ones go faster than the broad ones they lie in and sink or rise through them, so the bands change on their way.
export const BANDS = /* glsl */`
vec3 bands(vec3 c, vec3 d) {
  float e = degrees(asin(d.y)), side = smoothstep(-0.3, 0.4, dot(normalize(d.xz), normalize(uSunDir.xz + 1e-5))) /* only on the sun's half of the sky, also when the moon casts the shadows already */; if (uDisc.w * side <= 0.0 || e < -0.7 || e > 2.2) return c; float a = uSunDir.x > 0.0 ? degrees(atan(d.z, d.x)) + 200.0 : degrees(atan(d.z, -d.x)) /* counted from the east in the morning and from the west in the evening: where the circle begins anew there was an edge in the sky, and now that is always on the dark side */, go = uAir * 0.06; e += 0.07 * (vnoise(vec2((a - go) * 0.37 + 7.0, 2.5)) - 0.5) + 0.022 * (vnoise(vec2((a - 1.4 * go) * 1.4, 5.1)) - 0.5) /* no ruler has drawn them */; float n = 0.56 * vnoise(vec2((a - go) * 0.55 + 3.0, e * 11.0 + 0.6 + 0.5 * go)) + 0.30 * vnoise(vec2((a - 1.5 * go) * 1.6 + 9.0, e * 31.0 + 0.12 * a - 1.1 * go)) + 0.10 * vnoise(vec2((a - 1.9 * go) * 4.1 + 2.0, e * 83.0 + 0.5 * a + 1.5 * go)) + 0.04 * vnoise(vec2((a - 2.2 * go) * 9.0, e * 210.0)) /* drawn out into fibres by the wind */, b = smoothstep(0.52, 0.80, n) * smoothstep(1.5, 0.15, e) * uDisc.w * side;
  vec3 through = exp(-b * vec3(1.15, 1.4, 1.55)); return c * through + aureole(d) * (1.0 - through) * 0.16; }
`;
// Closed-form aerial perspective for low altitudes: exponential media integrated along the segment, sunlight constant.
// The fog bank as whatever is drawn after it meets it (forward scene, FOGGY is set by the renderer): a colour = light of the fog in front of something this far away, a = what gets through. fogbank.js fills the two textures.
// uFogLayer.x: 0 no fog, 1 the bank at half size with its distance and depth, 2 the fog of a film (fog/film.js) at full size with the distances at which it has let through 86, 60, 33 and 10 of 100: so a cable fades by what really lies before it.
export const FOGGED = /* glsl */`
uniform sampler2D tFogA, tFogB; uniform vec4 uFogLayer;
float fogPart(float a, float b, float x) { return clamp((x - a) / max(b - a, 0.01), 0.0, 1.0); }
vec4 fogFront(float dist) { bool whole = uFogLayer.x > 1.5; ivec2 q = min(ivec2(gl_FragCoord.xy) >> (whole ? 0 : 1), textureSize(tFogA, 0) - 1); vec4 f = texelFetch(tFogA, q, 0), w = texelFetch(tFogB, q, 0); float s;
  if (whole) { float first = max(w.y - w.x, 3.0), t = 1.0 - 0.14 * fogPart(w.x - first, w.x, dist) - 0.26 * fogPart(w.x, w.y, dist) - 0.27 * fogPart(w.y, w.z, dist) - 0.23 * fogPart(w.z, w.w, dist) - 0.10 * fogPart(w.w, w.w + max(w.w - w.z, 3.0), dist); s = f.a > 0.9995 ? 0.0 : min((1.0 - t) / (1.0 - f.a), 1.0); }
  else s = smoothstep(w.x - w.y, w.x + w.y, dist);
  return vec4(f.rgb * s, mix(1.0, f.a, s)); }
`;
export const AERIAL = /* glsl */`
#ifdef FOGGY${'\n'}${FOGGED}
#endif
uniform vec4 uHazeR, uHazeM; uniform vec3 uHazeAmb, uHazeSun, uHazeDir;
float optLen(float h0, float dy, float d, float H) { float a = h0 / H, k = dy * d / H; return exp(-max(a, -2.0)) * d * (abs(k) < 1e-3 ? 1.0 - 0.5 * k : (1.0 - exp(-k)) / k); }
void aerial(vec3 cam, vec3 dir, float dist, out vec3 ins, out vec3 tr) {
  float lR = optLen(cam.y, dir.y, dist, uHazeR.w), lM = optLen(cam.y, dir.y, dist, uHazeM.w);
  vec3 tauR = uHazeR.rgb * lR, tauM = uHazeM.rgb * lM, tau = tauR + tauM; tr = exp(-tau);
  float c = dot(dir, uHazeDir); const float g = 0.76; float pR = 3.0 / (16.0 * PI) * (1.0 + c * c), pM = 3.0 / (8.0 * PI) * (1.0 - g * g) / (2.0 + g * g) * (1.0 + c * c) / pow(1.0 + g * g - 2.0 * g * c, 1.5);
  vec3 src = (tauR * (pR * uHazeSun + uHazeAmb) + tauM * 0.92 * (pM * uHazeSun + uHazeAmb)) / max(tau, vec3(1e-7));
  ins = src * (1.0 - tr);
#ifdef FOGGY
  if (uFogLayer.x > 0.5) { vec4 f = fogFront(dist); ins = ins * f.a + f.rgb; tr *= f.a; }
#endif
}
`;
const half = (h) => { const s = h >> 15 ? -1 : 1, e = (h >> 10) & 31, f = h & 1023; return e === 0 ? s * f * 2 ** -24 : e === 31 ? 0 : s * (1 + f / 1024) * 2 ** (e - 15); };

// One lux, and one candela per square metre, in the engine's unit: a white wall in the noon sun is 5.7 here and about 33,000 candela per square metre in life.
export const LUX = 5.72 / 33400;
const AIR = { day: new THREE.Vector4(1.0e-3, 3.0e-3, 2.5e-3, 0.07e-3), dusk: new THREE.Vector4(1.10e-3, 4.36e-3, 1.69e-3, 0) }; // what ozone takes of deep red, orange, green and blue, per kilometre where it is thickest
const TINT = [1.75, 1.38, 1.10]; // 1.35 times the model: on flat ground in clear weather the sun gives six to seven times the light of the sky, the model alone over nine times
export class Sky {
  constructor(renderer) {
    this.r = renderer; this.sun = new THREE.Vector3(0, 1, 0); this.E = 20; // solar irradiance in scene units
    // sun: where the sun stands, also below the horizon. light: what casts the shadows, the sun or later the moon; every shader knows it as uSun. moon: direction, share of the sun's strength.
    // gain: pictures are kept in numbers of limited fineness, and a street at night is ten thousand times darker than by day. So all light is multiplied by this before it is written, and the exposure knows about it.
    this.light = new THREE.Vector3(0, 1, 0); this.moon = { dir: new THREE.Vector3(0, -1, 0), share: 0 }; this.gain = 1;
    this.hazeM = new THREE.Vector4(); this.pale = 1; /* how much of its colour the night sky loses */ this.mie = 6; this.mieH = 0.9; this.glare = 0; this.hazy = 3.2; /* how bright the disc of the setting sun is */ this.glow = 0.009; this.dirty = true; // glow: candela per square metre overhead that come from the city itself
    const f = { type: THREE.HalfFloatType };
    this.tT = rt(256, 64, f); this.tM = rt(32, 32, f); this.tS = rt(384, 192, f); this.tS.texture.wrapS = THREE.RepeatWrapping;
    this.env = rt(512, 256, { mips: true }); this.env.texture.wrapS = THREE.RepeatWrapping;
    const u = this.u = { uOzone: { value: AIR.dusk.clone() }, uMie: { value: 1 }, uMieH: { value: 1.2 }, uSun: { value: this.light }, tTr: { value: this.tT.texture }, tMs: { value: this.tM.texture }, tSky: { value: this.tS.texture }, uSunE: { value: this.E }, uPale: { value: 0 }, uSunCol: { value: new THREE.Vector3() }, uAlt: { value: 0.08 }, uTime: { value: 0 }, uCloud: { value: 0.12 }, uNoon: { value: 0 }, uAir: { value: 0 }, uCloudAt: { value: new THREE.Vector2(130, -340) }, uSkyA: { value: new THREE.Vector4(1, 0, 0, 1) }, uSkyB: { value: new THREE.Vector4(1, 0, 0, 0) }, uGlow: { value: new THREE.Vector3() }, uTurn: { value: new THREE.Vector2(1, 0) } }; this.disc = { uHalo: { value: new THREE.Vector3() }, uRim: { value: [0, 1, 2].map(() => new THREE.Vector3()) }, uDisc: { value: new THREE.Vector4(0.00465, 0, 0, 0) } };
    this.pT = new Pass(ATMOS + `in vec2 vUv; out vec4 o; void main() { float H = sqrt(RT*RT-RG*RG), rho = H * vUv.y, r = sqrt(rho*rho+RG*RG), a = RT - r, b = rho + H, d = a + vUv.x * (b - a), mu = d == 0.0 ? 1.0 : clamp((H*H - rho*rho - d*d) / (2.0*r*d), -1.0, 1.0);
      vec4 tau = vec4(0); float L = max(0.0, raySphere(r, mu, RT).y); for (int i = 0; i < 48; i++) { float t = (float(i) + 0.5) / 48.0 * L; float rr = sqrt(r*r + t*t + 2.0*r*mu*t); vec4 a1, e, m; medium(rr - RG, a1, m, e); tau += e * L / 48.0; } o = exp(-tau); }`, u, { name: 'transmittance' });
    this.pM = new Pass(ATMOS + `in vec2 vUv; out vec4 o; uniform sampler2D tTr; void main() { float mus = vUv.x * 2.0 - 1.0, r = RG + 0.01 + vUv.y * (RT - RG - 0.02); vec4 L2 = vec4(0), F = vec4(0); vec3 sd = vec3(sqrt(max(0.0, 1.0-mus*mus)), mus, 0.0);
      for (int i = 0; i < 64; i++) { float ct = 1.0 - 2.0 * (float(i) + 0.5) / 64.0, st = sqrt(1.0 - ct*ct), ph = 2.399963 * float(i); vec3 d = vec3(st*cos(ph), ct, st*sin(ph)); vec2 g = raySphere(r, d.y, RG), tp = raySphere(r, d.y, RT); bool hit = g.x > 0.0; float D = hit ? g.x : tp.y; vec4 T = vec4(1), l = vec4(0), f = vec4(0);
        for (int k = 0; k < 20; k++) { float dt = D / 20.0, t = (float(k) + 0.3) * dt; vec3 p = vec3(0, r, 0) + d * t; float rr = length(p); vec4 sR, ex, sM; medium(rr - RG, sR, sM, ex); vec4 sc = sR + sM, Tr = exp(-ex * dt); float ms = dot(p / rr, sd); vec2 gg = raySphere(rr, ms, RG); vec4 ts = gg.x > 0.0 ? vec4(0) : textureLod(tTr, trUV(rr, ms), 0.0); vec4 S = sc * ts / (4.0*PI); l += T * (S - S*Tr) / max(ex, 1e-7); f += T * (sc - sc*Tr) / max(ex, 1e-7); T *= Tr; }
        if (hit) { vec3 p = vec3(0, r, 0) + d * D; vec3 n = normalize(p); float ms = dot(n, sd); l += T * textureLod(tTr, trUV(RG, ms), 0.0) * max(ms, 0.0) * 0.18 / PI; } L2 += l / 64.0; F += f / 64.0; } o = L2 / (1.0 - F); }`, u, { name: 'multiscatter' });
    this.pS = new Pass(ATMOS + `in vec2 vUv; out vec4 o; uniform sampler2D tTr, tMs; uniform float uAlt; uniform vec4 uSkyA, uSkyB; uniform vec3 uGlow; uniform vec2 uTurn; // uSkyA, uSkyB: where sun and moon stand, seen from the azimuth of uSun, and their strength. uGlow: the city's own light in the haze overhead. uTurn: cosine and sine of that azimuth
      vec3 scatter(vec3 d, vec3 s) { float r = RG + uAlt; vec2 g = raySphere(r, d.y, RG), tp = raySphere(r, d.y, RT); bool hit = g.x > 0.0; float D = hit ? g.x : tp.y, c = dot(d, s); vec4 T = vec4(1), l = vec4(0); float tPrev = 0.0;
        for (int k = 0; k < 40; k++) { float x = (float(k) + 1.0) / 40.0, t1 = D * x * x, dt = t1 - tPrev, t = tPrev + dt * 0.4; tPrev = t1; vec3 p = vec3(0, r, 0) + d * t; float rr = length(p); vec4 sR, ex, sM; medium(rr - RG, sR, sM, ex); vec4 Tr = exp(-ex * dt); float ms = dot(p / rr, s); vec2 gg = raySphere(rr, ms, RG); vec4 ts = gg.x > 0.0 ? vec4(0) : textureLod(tTr, trUV(rr, ms), 0.0); vec4 m = textureLod(tMs, vec2(ms * 0.5 + 0.5, (rr - RG) / (RT - RG)), 0.0); vec4 S = ts * (sR * phR(c) + sM * phM(c)) + m * (sR + sM); l += T * (S - S*Tr) / max(ex, 1e-7); T *= Tr; }
        if (hit) { float ms = s.y; l += T * textureLod(tTr, trUV(RG, ms), 0.0) * max(ms, 0.0) * 0.06 / PI; } return vec3(0.5 * (l.x + l.y), l.zw); }
      void main() { float a = vUv.y * 2.0 - 1.0, el = sign(a) * a * a * PI * 0.5, az = vUv.x * 2.0 * PI; vec3 d = vec3(cos(el)*cos(az), sin(el), cos(el)*sin(az)), l = vec3(0.0); if (uSkyA.w > 0.0) l += scatter(d, uSkyA.xyz) * uSkyA.w; // opposite a low sun the air over the horizon is rose and grey, which the four colours of this model do not find: theirs are yellow, and between that and the blue above lay a breath of green
        l *= mix(vec3(1.0), vec3(1.07, 0.94, 1.16), smoothstep(0.35, -0.45, dot(d, uSkyA.xyz)) * smoothstep(0.30, 0.08, d.y) * smoothstep(0.17, 0.07, uSkyA.y) * smoothstep(-0.08, -0.02, uSkyA.y)); if (uSkyB.w > 0.0) l += scatter(d, uSkyB.xyz) * uSkyB.w;
        if (uGlow.g > 0.0) { vec2 h = vec2(d.x * uTurn.x - d.z * uTurn.y, d.x * uTurn.y + d.z * uTurn.x); float up = max(d.y, 0.0), town = 0.5 + 0.5 * dot(h, vec2(0.80, 0.60)); l += uGlow * (0.62 + 0.38 * town + (4.6 * exp(-up / 0.075) + 1.6 * exp(-up / 0.28)) * (0.22 + 0.78 * town * town)); } // brightest low over downtown and Oakland, darkest over the ocean
        o = vec4(l, 1.0); }`, u, { name: 'skyview' });
    this.CLOUDS = CLOUDS;
    this.pE = new Pass(SKY_SAMPLE + CLOUDS + `in vec2 vUv; out vec4 o; void main() { float az = vUv.x * 2.0 * PI, el = (vUv.y - 0.5) * PI; vec3 d = vec3(cos(el)*cos(az), sin(el), cos(el)*sin(az)); vec3 c = skyRadiance(vec3(d.x, max(d.y, 0.004), d.z)); if (d.y > 0.0) c = clouds(c, d); o = vec4(c, 1.0); }`, u, { name: 'env' });
    this.sh = Array.from({ length: 9 }, () => new THREE.Vector3()); this.sunCol = u.uSunCol.value; this.plain = { uSun: u.uSun, uSunCol: { value: new THREE.Vector3() }, uSH: { value: Array.from({ length: 9 }, () => new THREE.Vector3()) } }; /* the same light without the gain, for whoever keeps light in a texture from one frame to the next */ this.haze = { uHazeR: { value: new THREE.Vector4() }, uHazeM: { value: new THREE.Vector4() }, uHazeAmb: { value: new THREE.Vector3() }, uHazeSun: { value: new THREE.Vector3() }, uHazeDir: { value: this.light }, uFogLayer: { value: new THREE.Vector4() }, tFogA: { value: null }, tFogB: { value: null } };
  }
  // How much of the sun's light gets through the air to somebody two hundred metres above the sea, for red, green and blue: the same air as in the shaders above, but without steps, for a long lens draws the sun half a picture wide. up: sine of the height
  through(up, high = 0.2) {
    const RG = 6360, RT = 6460, r = RG + high, L = -r * up + Math.sqrt(r * r * (up * up - 1) + RT * RT), t = [0, 0, 0, 0], n = 96; let was = 0;
    for (let i = 1; i <= n; i++) { const now = (i / n) ** 2 * L, w = now - was, a = (now + was) / 2; was = now; const h = Math.max(0, Math.sqrt(r * r + a * a + 2 * r * up * a) - RG), dR = Math.exp(-h / 8), dM = 4.44e-3 * Math.exp(-h / this.mieH) * this.mie, dO = Math.max(0, 1 - Math.abs(h - 25) / 15); t[0] += w * (5.9e-3 * dR + 0.79 * dM + 1.1e-3 * dO); t[1] += w * (8.28e-3 * dR + 0.85 * dM + 4.36e-3 * dO); t[2] += w * (13.76e-3 * dR + dM + 1.69e-3 * dO); t[3] += w * (33.1e-3 * dR + 1.22 * dM); }
    const T = t.map(v => Math.exp(-v)); return [(T[0] + T[1]) / 2, T[2], T[3]];
  }
  // How much a low sun dazzles: 0 as a long lens shows it, a disc one can look into; 1 as a wide lens does, where it is a dot and has to be the brightest thing in the picture all the same.
  set blaze(v) { if (v !== this.glare) { this.glare = v; this.dirty = true; } }
  // Colour and shape of its disc. low: 0 high in the sky, 1 where one can look into it.
  face(G) {
    const { uRim: { value: rim }, uDisc: { value: D }, uHalo: { value: H } } = this.disc, y = this.sun.y, el = Math.asin(y) * 180 / Math.PI, low = 1 - THREE.MathUtils.smoothstep(el, 1.5, 7), lum = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2], mid = lum(this.through(y)), level = this.E * G * Math.exp((1 - low) * Math.log(1100 * mid) + low * Math.log(this.hazy * 8 ** this.glare * mid ** 0.6));
    const L = [-1, 0, 1].map(k => { const c = this.through(y + k * D.x), l = lum(c), bright = l / mid; return c.map((v, i) => { const soft = Math.log(c[0] / l) + Math.log(Math.max(v, 1e-9) / c[0]) * [0, [1.5, 0.78, 0.62][k + 1], [1.0, 0.5, 0.4][k + 1]][i] /* its lower edge is seen through the most air: there it turns orange and red */, white = Math.log(0.7 + 0.3 * v / l); /* so bright that film and eye see it nearly white; its full colour would come out lime green */ return Math.log(level * bright) + low * soft + (1 - low) * white; }); });
    // Light that has been scattered on its way is a little paler than what comes straight.
    { const own = this.light.dot(this.sun) > 0.999 ? low : 0 /* by night the moon stands here */, S = this.sunCol, l = lum(S.toArray()), c = [S.x * 0.96, S.y, S.z * 1.06], p = c.map((v, i) => S.x * (Math.max(v, 1e-9) / S.x) ** [1, 0.64, 0.42][i]), q = l / Math.max(lum(p), 1e-9); H.set(...c.map((v, i) => (v + (p[i] * q - v) * own || 0) * (1 - 0.45 * own /* or the disc would not stand out from it */) * 3.5 ** (this.glare * low))); }
    rim[0].set(...L[1]); rim[1].set(...L[2].map((v, i) => (v - L[0][i]) / 2)); rim[2].set(...L[2].map((v, i) => (v + L[0][i]) / 2 - L[1][i])); const near = Math.exp(-Math.max(el, 0) / 2.2); D.y = 0.115 * near; D.z = 0.03 * near; D.w = low * THREE.MathUtils.smoothstep(el, -8, -3);
  }
  // Seconds of wind that clouds and fog have had beyond what the clock of the city says. A film in which hours go by in a second sets it, and they drift while people and birds keep their pace; it is 0 for everybody else.
  set air(s) { this.u.uAir.value = s; }
  get air() { return this.u.uAir.value; }
  // Whoever takes a lens of a metre and more to a tower miles away waits for a day with clear air and screws a haze filter on: or five kilometres of air would make orange paint pink by day and swallow tower and sky alike in the evening. k: how much of the haze is left, r: how much of the blue of the clean air
  clear(k, r = 1) { const h = this.haze.uHazeM.value, c = this.haze.uHazeR.value, s = 1e-3; h.x = this.hazeM.x * k; h.y = this.hazeM.y * k; h.z = this.hazeM.z * k; c.x = 7.09e-3 * s * r; c.y = 13.76e-3 * s * r; c.z = 33.1e-3 * s * r; }
  setSun(v, moon = null) { if (this.sun.distanceToSquared(v) > 1e-10) { this.sun.copy(v); this.dirty = true; this.run = null; } if (moon && this.moon.dir.distanceToSquared(moon.dir) > 1e-10) { this.moon = moon; this.dirty = true; this.run = null; } }
  // Light of sun and sky and the haze, for where the sun stands now. Two numbers come back from the graphics card, and asking for them stops the page until the card has done all it was given before.
  update() { if (!this.dirty) return; this.dirty = false; this.run = null; const s = this.steps(); let q = s.next(); while (!q.done) { const [t, x, y, w, h] = q.value, b = new Uint16Array(w * h * 4); this.r.readRenderTargetPixels(t, x, y, w, h, b); q = s.next(Float32Array.from(b, half)); } }
  // The same without stopping anything, while the city is still on its way. Whoever needs the sky before that is done calls update() and gets it the short way.
  async prepare() {
    await compiled(this.r, this.pT, this.pM, this.pS, this.pE); if (!this.dirty) return; const run = this.run = {}, s = this.steps(); let q = s.next();
    while (!q.done) { const [t, x, y, w, h] = q.value, b = new Uint16Array(w * h * 4); this.r.setRenderTarget(null); await this.r.readRenderTargetPixelsAsync(t, x, y, w, h, b); if (this.run !== run) return; q = s.next(Float32Array.from(b, half)); } this.r.setRenderTarget(null); this.dirty = false; this.run = null;
  }
  *steps() {
    const r = this.r, u = this.u; u.uMie.value = this.mie; u.uMieH.value = this.mieH; u.uSunE.value = this.E;
    const smooth = THREE.MathUtils.smoothstep, S = this.sun, M = this.moon, G = this.gain = 2 ** (10 * (1 - smooth(S.y, -0.13, 0.06))), byMoon = S.y < -0.07 && M.dir.y > 0.012 && M.share > 1e-9; const rising = byMoon ? smooth(-S.y, 0.07, 0.12) : 1 /* the moon takes over from nothing, or the light would jump to the other end of the sky */; this.light.copy(byMoon ? M.dir : S); u.uNoon.value = smooth(this.light.y, 0.10, 0.55) * rising;
    // The model takes the air for a ball of one kind and the ground for white everywhere: once the sun is down its sky stays twice as bright as in life. Lux on open ground against the astronomers' table (Janiczek and DeYoung), with this: 64 to 63 with the sun 3.2 degrees down, 24 to 23.5 at 4.2, 7 to 8 at 5.2, 2.4 to 2.7 at 6.2. By day and down to one degree above the horizon it was right already.
    const down = 1 - Math.asin(S.y) * 180 / Math.PI, dusk = 1 - 0.54 * Math.min(1, Math.max(0, down / 5));
    { const a0 = Math.atan2(this.light.z, this.light.x), rel = (o, v, w) => { const h = Math.hypot(v.x, v.z), a = Math.atan2(v.z, v.x) - a0; o.set(h * Math.cos(a), v.y, h * Math.sin(a), w); }; rel(u.uSkyA.value, S, S.y > -0.33 ? G * dusk : 0); rel(u.uSkyB.value, M.dir, M.dir.y > -0.1 && S.y < 0.03 ? M.share * G : 0); u.uTurn.value.set(Math.cos(a0), Math.sin(a0)); u.uGlow.value.set(1.12, 1.0, 0.86).multiplyScalar(this.glow * LUX / this.E * G * smooth(-S.y, -0.02, 0.09)); }
    u.uPale.value = this.pale * smooth(-S.y, 0.02, 0.11);
    // Sunlight at ground level through the transmittance table. After that the table is made once more for the sky itself (uOzone).
    u.uOzone.value.copy(AIR.dusk); this.pT.render(r, this.tT);
    const RG = 6360, RT = 6460, rr = RG + 0.05, mu = this.light.y, H = Math.sqrt(RT * RT - RG * RG), rho = Math.sqrt(rr * rr - RG * RG), d = -rr * mu + Math.sqrt(rr * rr * (mu * mu - 1) + RT * RT), a = RT - rr, x = (d - a) / (rho + H - a), y = rho / H;
    const px = yield [this.tT, Math.min(255, Math.max(0, Math.floor(x * 256))), Math.min(63, Math.floor(y * 64)), 1, 1], vis = smooth(mu, -0.012, 0.006) * (byMoon ? M.share * rising : 1);
    this.sunCol.set((px[0] + px[1]) / 2, px[2], px[3]).multiplyScalar(this.E * vis * G); this.face(G);
    u.uOzone.value.lerpVectors(AIR.day, AIR.dusk, smooth(-S.y, 0, 0.035)); this.pT.render(r, this.tT); this.pM.render(r, this.tM); this.pS.render(r, this.tS);
    this.pE.render(r, this.env); const dome = yield [this.tS, 0, 0, 384, 192]; this.integrate(dome);
    const amb = this.avgUp, s = 1e-3; // per metre
    this.haze.uHazeR.value.set(7.09e-3 * s, 13.76e-3 * s, 33.1e-3 * s, 8000); const m = 4.44e-3 * s * this.mie; this.haze.uHazeM.value.set(m * 0.82, m, m * 1.22, this.mieH * 1000); this.hazeM.copy(this.haze.uHazeM.value);
    this.haze.uHazeSun.value.copy(this.sunCol); this.haze.uHazeAmb.value.copy(amb).multiplyScalar(0.19).addScaledVector(u.uGlow.value, 7 * this.E); this.fade(dome); this.plain.uSunCol.value.copy(this.sunCol).divideScalar(G); this.sh.forEach((v, i) => this.plain.uSH.value[i].copy(v).divideScalar(G)); // haze at night is lit from below
  }
  // What lies far away fades into the sky behind it. Two colours make the haze: light straight from the sun and light from all around. Worked out for the ground they turn mustard yellow under a low sun, while the sky over the horizon is peach and rose. So with the sun low both are fitted to that sky, all the way round, every part of it weighing the same.
  fade(p) {
    const y = this.sun.y, S = THREE.MathUtils.smoothstep, k = (1 - S(y, 0.105, 0.24)) * S(y, -0.044, -0.009); if (!(k > 0)) return;
    const W = 384, H = 192, { uHazeR, uHazeM, uHazeSun, uHazeAmb } = this.haze, R = uHazeR.value.toArray(), M = uHazeM.value.toArray(), sun = uHazeSun.value.toArray(), amb = uHazeAmb.value.toArray(), flat = Math.hypot(this.light.x, this.light.z), g = 0.76, row = deg => (1 + Math.sqrt(deg / 90)) * H / 2;
    for (let c = 0; c < 3; c++) {
      const wR = R[c] / (R[c] + M[c]), wM = 0.92 * M[c] / (R[c] + M[c]); let aa = 0, ab = 0, bb = 0, a1 = 0, b1 = 0;
      for (let i = 0; i < W; i += 4) {
        const q = flat * Math.cos((i + 0.5) / W * 2 * Math.PI), pR = 3 / (16 * Math.PI) * (1 + q * q), pM = 3 / (8 * Math.PI) * (1 - g * g) / (2 + g * g) * (1 + q * q) / (1 + g * g - 2 * g * q) ** 1.5; let s = 0, n = 0;
        for (let j = Math.floor(row(1.2)); j <= Math.ceil(row(3)); j++) { s += p[(j * W + i) * 4 + c]; n++; }
        const sky = s / n * this.E; if (!(sky > 0)) continue; const a = (wR * pR + wM * pM) / sky, b = (wR + wM) / sky; aa += a * a; ab += a * b; bb += b * b; a1 += a; b1 += b;
      }
      const det = aa * bb - ab * ab; if (!(det > 0)) return; let s = (a1 * bb - b1 * ab) / det, m = (aa * b1 - ab * a1) / det; if (s < 0) { s = 0; m = b1 / bb; } if (m < 0) { m = 0; s = a1 / aa; }
      sun[c] += (s - sun[c]) * k; amb[c] += (m - amb[c]) * k;
    }
    uHazeSun.value.fromArray(sun); uHazeAmb.value.fromArray(amb);
  }
  // Light on shaded surfaces is a little warmer than the sky model alone gives: measured shade in photographs sits near 11,000 K, the model's near 14,500 K.
  // Project the sky onto order-2 spherical harmonics (irradiance form) for ambient light.
  integrate(p) {
    const W = 384, Hh = 192, sh = this.sh, sa = Math.atan2(this.light.z, this.light.x); sh.forEach(v => v.set(0, 0, 0)); let E = new THREE.Vector3();
    for (let j = Hh / 2; j < Hh; j += 2) for (let i = 0; i < W; i += 4) {
      const a = (j + 0.5) / Hh * 2 - 1, el = a * a * Math.PI / 2, a2 = (j + 2) / Hh * 2 - 1, a1 = j / Hh * 2 - 1, dO = (Math.sin(a2 * a2 * Math.PI / 2) - Math.sin(a1 * a1 * Math.PI / 2)) * (2 * Math.PI * 4 / W), az = (i + 0.5) / W * 2 * Math.PI + sa;
      const x = Math.cos(el) * Math.cos(az), y = Math.sin(el), z = Math.cos(el) * Math.sin(az), k = (j * W + i) * 4, c = [p[k], p[k + 1], p[k + 2]].map(v => v * this.E * dO), q = c.map((v, i) => v * TINT[i]);
      const b = [0.282095, 0.488603 * y, 0.488603 * z, 0.488603 * x, 1.092548 * x * y, 1.092548 * y * z, 0.315392 * (3 * z * z - 1), 1.092548 * x * z, 0.546274 * (x * x - y * y)];
      for (let n = 0; n < 9; n++) { sh[n].x += q[0] * b[n]; sh[n].y += q[1] * b[n]; sh[n].z += q[2] * b[n]; } E.x += c[0] * y; E.y += c[1] * y; E.z += c[2] * y;
    }
    this.avgUp = E.clone(); this.irrUp = E; // horizontal irradiance from the sky dome
  }
}
// High ice cloud: a thin sheet nine kilometres up over a round earth, drawn out into fibres by the wind, never opaque. Below it the summer fog bank that waits off the Golden Gate.
const CLOUDS = /* glsl */`
uniform float uTime, uAir, uCloud, uNoon; uniform vec2 uCloudAt; // uNoon: how much of the light comes from high up
float cfbm(vec2 p, float fade) { float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * mix(0.5, vnoise(p), fade); p = mat2(1.7, 1.05, -1.05, 1.7) * p + 9.7; a *= 0.52; } return s; }
vec3 clouds(vec3 sky, vec3 d) {
  if (d.y < 0.002) return sky; float mu = max(dot(d, uSun), 0.0), b = d.y * 6371.0, t = -b + sqrt(b * b + 2.0 * 6371.0 * 9.0 + 81.0); vec2 q = mat2(0.34, 0.94, -0.94, 0.34) * (d.xz * t) + vec2((uTime + uAir) * 0.012, 0.0) + uCloudAt;
  // A few loose groups, each combed in its own direction; most of the sky stays clear.
  float near = 1.0 / (1.0 + t * t * 0.0005), group = cfbm(q * 0.026 + 2.3, 1.0); vec2 w = vec2(vnoise(q * 0.017 + 1.7), vnoise(q * 0.017 + 8.3)) + 0.5 * vec2(vnoise(q * 0.047 + 4.1), vnoise(q * 0.047 + 6.9)) - 0.75, f = q + w * vec2(22.0, 26.0);
  float broad = cfbm(vec2(f.x * 0.060, f.y * 0.26) + 5.0, 1.0), fib = cfbm(vec2(f.x * 0.11, f.y * 1.2) + 3.0, near), hair = cfbm(vec2(f.x * 0.30, f.y * 5.0), near * near);
  float c = smoothstep(0.60 - uCloud * 0.5, 0.88 - uCloud * 0.5, group) * smoothstep(0.34, 0.80, broad * 0.62 + fib * 0.38) * (0.5 + hair); c = clamp(c, 0.0, 1.0) * 0.62 * smoothstep(0.015, 0.20, d.y);
  sky = mix(sky, uSunCol * vec3(1.0, 1.045, 1.12) * (0.050 + 0.10 * pow(mu, 7.0)) + sky * 0.75, c);
  float az = atan(d.z, -d.x) /* counted from the west: counted from the east it jumps by a full circle just where the sun goes down, and the bank had an upright edge there */, sea = smoothstep(-0.25, -0.62, d.x / max(length(d.xz), 1e-4)) ; float top = 0.020 + 0.020 * cfbm(vec2(az * 9.0 + (uTime + uAir) * 0.0004, 3.0), 1.0) + 0.006 * cfbm(vec2(az * 60.0, d.y * 160.0 + 7.0), 1.0);
  float bank = sea * smoothstep(top, top - mix(0.013, 0.024, uNoon), d.y); return mix(sky, uSunCol * ((0.040 + 0.05 * pow(mu, 6.0)) + uNoon * vec3(0.115, 0.125, 0.138) /* lit from above it is a bright veil; without that a grey smudge would lie over the horizon at noon */) + sky * 0.45, bank * (0.72 - 0.10 * uNoon));
}
`;
