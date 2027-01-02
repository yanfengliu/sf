// The fog of the Golden Gate for a film: marched at full size in small steps through a layer that has heads, hollows, torn edges and veils (shape.js), that streams round cliffs and towers (flow.js), and whose light has been worked out in space (light.js). The city as one walks through it never loads this; fogbank.js hands over to it while a film is being recorded that asks for it (`mist` in its plan, see docs/work/film.md).
// All of it follows from the second of the film alone. No picture leans on the one before it, so pieces that are drawn on different days fit together.
import * as THREE from 'three';
import { Pass, SHLIGHT, compiled, rt } from '../common.js';
import { GBUF, VIEW } from '../renderer.js';
import { AERIAL, LUX, SKY_SAMPLE } from '../sky.js';
import { frame } from '../materials.js';
import { lampU } from '../lamps.near.js';
import { KELVIN, cellOf } from '../lamps.table.js';
import { GG, LG } from '../../world/assets/landmarks/bridge/plan.js';
import { CARLIGHT, Cars } from './cars.js';
import { MAP, hills, stream } from './flow.js';
import { Glare } from './glare.js';
import { GATE, Light, PLACES, lay } from './light.js';
import { cloudBlock } from './noise.js';
import { BED, MARGIN, ROOF, SHADE, SHAPE } from './shape.js';

const TOPMOST = 190, THICK = 0.2; // metres: no fog stands higher; per metre, where it is thickest: what the lens sees through five metres of it is down to a third
const ROW = { from: -470, step: 45.72, n: 64, deep: 4 }; // the lamps of the bridge by where they stand along it: in every stretch of one lamp's distance at most four
const LAMPLIGHT = /* glsl */`
uniform sampler2D tStand; uniform vec3 uBulbTone;
vec3 lampsNear(vec3 p, float c) {
  vec2 d = p.xz - vec2(${GG.x.toFixed(3)}, ${GG.z.toFixed(3)}); if (p.y > 140.0 || p.y < 45.0 || abs(dot(d, vec2(${(-GG.uz).toFixed(6)}, ${GG.ux.toFixed(6)}))) > 45.0) return vec3(0.0); int b = int(floor((dot(d, vec2(${GG.ux.toFixed(6)}, ${GG.uz.toFixed(6)})) - ${ROW.from}.0) / ${ROW.step})); float s = 0.0;
  for (int i = max(b - 1, 0); i <= min(b + 1, ${ROW.n - 1}); i++) for (int j = 0; j < ${ROW.deep}; j++) { vec4 B = texelFetch(tStand, ivec2(i, j), 0); if (B.w <= 0.0) break; vec3 l = p - B.xyz; float r2 = dot(l, l) + 1.5, r = sqrt(r2); s += B.w * exp(-0.6 * c * r) * (0.4 + 0.6 * max(-l.y / r, 0.0)) * max(1.0 / r2 - 1.0 / 64.0, 0.0); }
  return uBulbTone * s / (4.0 * PI); }
`;
// Damp air stands over a sea of fog: thickest low down, a third of that 45 m higher up. It is too thin to see beside the bridge, but what lies miles behind takes on the colour of the horizon from below, and the city rises out of it. damp(): how much of the light from so far away gets through it. uDamp: how much of it a metre takes, low down.
export const DAMP = { low: 70, rise: 45, most: 1.1e-4 }, DAMPNESS = /* glsl */`uniform float uDamp;
float damp(vec3 dir, float d) { float a = uCam.y - ${DAMP.low}.0, b = a + dir.y * d, m = 0.5 * (a + b), fa = a > 0.0 ? -${DAMP.rise}.0 * exp(-a / ${DAMP.rise}.0) : a - ${DAMP.rise}.0, fb = b > 0.0 ? -${DAMP.rise}.0 * exp(-b / ${DAMP.rise}.0) : b - ${DAMP.rise}.0; return exp(-uDamp * (abs(b - a) > 0.5 ? abs((fb - fa) / dir.y) : d * exp(-max(m, 0.0) / ${DAMP.rise}.0))); }
vec3 horizon(vec3 dir) { return 0.92 * skyRadiance(normalize(vec3(dir.x, 0.012 * length(dir.xz), dir.z))); }
`;
const MARCH = VIEW + SKY_SAMPLE + AERIAL + SHAPE + SHADE + PLACES + LAMPLIGHT + CARLIGHT + DAMPNESS + /* glsl */`
uniform highp sampler3D tOut0, tOut1; uniform vec2 uMoment; layout(location = 0) out vec4 o; layout(location = 1) out vec4 o1; // the light of the fog and what gets through it; how far away it has let through 86, 60, 33 and 10 of 100
void main() {
  ivec2 px = ivec2(gl_FragCoord.xy); float d = texelFetch(tDepth, px, 0).r; vec3 ray = rayAt(gl_FragCoord.xy / uRes); float rl = length(ray), far = d <= 0.0 ? 30000.0 : min(linZ(d) * rl, 30000.0); vec3 dir = ray / rl; o = vec4(0.0, 0.0, 0.0, 1.0); o1 = vec4(1e5);
  float t = 0.0, end = far; if (uCam.y > ${TOPMOST}.0) { if (dir.y > -1e-4) return; t = (${TOPMOST}.0 - uCam.y) / dir.y; } if (dir.y < 0.0) end = min(end, (uCam.y + 1.0) / -dir.y); else if (dir.y > 1e-4) end = min(end, (${TOPMOST}.0 - uCam.y) / dir.y); if (t >= end) return;
  // Every moment of a picture takes its steps a little further on, all moments together evenly; each pixel begins elsewhere.
  float last = 0.0, xi = fract(ign(gl_FragCoord.xy, 0.0) + (uMoment.x + 0.5) / uMoment.y), tr = 1.0, at = 0.0, sum = 0.0, deep, cs = dot(dir, uSun); vec3 rad = vec3(0.0); vec4 when = vec4(-1.0);
  // What droplets throw towards the lens of light that comes straight from the sun (Jendersie and d'Eon, 2023, for droplets of 15 thousandths of a millimetre, without the sharpest beam), and of light that has been thrown forward a few times before.
  float one = 0.0444 / pow(1.3358 - 1.159 * cs, 1.5) * (1.0 + 25.05 * cs * cs) / (4.0 * PI), few = 0.75 / pow(1.25 - cs, 1.5) / (4.0 * PI); vec3 above = normalize(vec3(uSun.x * 0.6, 1.0, uSun.z * 0.6));
  for (int i = 0; i < 1400; i++) {
    vec3 p = uCam + dir * t; vec2 u = onMap(p.xz); if (min(u.x, u.y) < 0.0 || max(u.x, u.y) > 1.0) break; float gap = p.y - textureLod(tRoof, u, 0.0).r - ${MARGIN.toFixed(1)}, dt = 0.45 + 0.0011 * t;
    if (gap > 0.0) { t += max(dt, min(gap / (abs(dir.y) + 0.3), 60.0)); if (t > end) break; continue; }
    vec3 q = p + dir * (dt * xi); u = onMap(q.xz); vec4 B = textureLod(tBed, u, 0.0), Q = textureLod(tWarp, u, 0.0); float w = max(t * uFilm.y, 0.18 * dt), c = fogAt(q, w, B, Q, deep) * uFilm.z;
    if (c > 2e-5) {
      dt = min(dt, end - t); float a = 1.0 - exp(-c * dt), b = tr * a, m = t + dt * xi; vec4 L = inBoth(tOut0, tOut1, q); vec3 light = L.rgb;
      if (b > 0.002) { // light from the sky has to come past the heads close by as well. The blocks of light are too coarse to know them, and without this their creases were lost wherever the sun does not reach
        float s; light *= mix(0.68, 1.19, exp(-9.0 * uFilm.z * fogAt(q + above * 6.0, w + 1.0, B, Q, s))); if (w < 0.8) light *= mix(1.0, mix(0.8, 1.12, exp(-5.0 * uFilm.z * fogAt(q + above * 1.8, w, B, Q, s))), smoothstep(0.8, 0.3, w)); light += lampsNear(q, c) + carsNear(q); }
      if (b > 0.002) { // the sun itself, with the shade of the heads close by, of towers and hills
        float v = hillSun(q) * bridgeSun(q, uSun), tau = 0.0, s, e; if (v > 0.01) { vec3 k = q + uSun * 1.3; tau += fogAt(k, w + 0.2, B, Q, e) * 2.6; k = q + uSun * 5.0; tau += fogAt(k, w + 1.5, B, Q, e) * 5.4; k = q + uSun * 15.0; u = onMap(k.xz); tau += fogAt(k, w + 4.0, textureLod(tBed, u, 0.0), textureLod(tWarp, u, 0.0), e) * 16.0; tau *= uFilm.z; k = q + uSun * 24.0; s = inBoth(tOut0, tOut1, k).a; tau += s > 0.0 ? min(-4.0 * log(s), 40.0) : 40.0; light += uSunCol * v * (one * exp(-tau) + few * max(exp(-0.25 * tau) - exp(-tau), 0.0)); } }
      rad += b * light; at += b * m; sum += b; float was = tr; last = t + dt; tr *= 1.0 - a; vec4 mark = vec4(0.86, 0.6, 0.33, 0.1); for (int k = 0; k < 4; k++) if (when[k] < 0.0 && tr < mark[k]) when[k] = t + dt * sat(log(was / mark[k]) / max(log(was / max(tr, 1e-5)), 1e-5));
      if (tr < 0.006) { tr = 0.0; break; } t += dt * clamp(0.32 / (c * dt), 0.75, 2.2);
    } else t += max(dt, min(-0.42 * deep / (abs(dir.y) + 0.55), 40.0));
    if (t > end) break;
  }
  if (sum < 1e-4) return; at /= sum; vec3 ins, ta; aerial(uCam, dir, at, ins, ta); float wet = damp(dir, at); o = vec4((rad * ta + ins * (1.0 - tr)) * wet + horizon(dir) * ((1.0 - wet) * (1.0 - tr)), tr); for (int k = 0; k < 4; k++) if (when[k] < 0.0) when[k] = last; o1 = when;
}`;
// Lays it over the picture. What stands in the fog gets only as much of the sun as comes through to it, and what stands above it is lit from below by it: a bright sea has taken the place of the dark water.
const OVER = VIEW + GBUF + SHLIGHT + SKY_SAMPLE + PLACES + DAMPNESS + /* glsl */`
uniform sampler2D tSo, tFog; uniform highp sampler3D tOut0, tOut1, tSun0, tSun1; out vec4 o;
void main() {
  ivec2 px = ivec2(gl_FragCoord.xy); vec4 was = texelFetch(tSo, px, 0), f = texelFetch(tFog, px, 0); vec3 c = was.rgb; float d = texelFetch(tDepth, px, 0).r;
  if (d > 0.0 && f.a > 0.0) { vec3 P = uCam + rayAt(gl_FragCoord.xy / uRes) * linZ(d); vec3 q = inFar(P); if (within(q) > 0.0 || (P.y > 0.0 && P.y < 260.0 && min(min(q.x, q.y), min(1.0 - q.x, 1.0 - q.y)) > 0.0)) {
    uvec4 g = texelFetch(tG, px, 0); vec3 A = gA(g).rgb, N = octDec(gB(g).xy); A *= A; float ao = gC(g).w, gone = P.y < 185.0 ? (1.0 - exp(-0.25 * inBoth(tSun0, tSun1, P).r)) * smoothstep(185.0, 150.0, P.y) : 0.0; // of the sun only what the fog takes: the shade of hills and towers lies on everything already
    vec3 shade = A * skyIrr(N) * ao, sun = max(c - shade, 0.0); c -= sun * gone * step(0.5, P.y);
    vec3 below = vec3(P.x, min(P.y - 6.0, 88.0), P.z), up = inBoth(tOut0, tOut1, below).rgb; c += A * up * (0.5 - 0.5 * N.y) * mix(0.4, 1.0, ao) * smoothstep(0.0, 30.0, P.y) * 0.9; } }
  if (d > 0.0) { vec3 ray = rayAt(gl_FragCoord.xy / uRes); float l = length(ray), wet = damp(ray / l, linZ(d) * l); c = c * wet + horizon(ray / l) * (1.0 - wet); }
  o = vec4(c * f.a + f.rgb, was.a);
}`;
// The lamps along the roadway of the bridge, in the list of all lamps of the city, and the floodlights at the feet of its towers: [x, y, z, candelas, when it gets dark enough for it, colour]. GLOW: a film lets them glow more than they would against a sky that is still bright, as a cameraman puts stronger bulbs in.
const GLOW = 600, bridgeLamps = () => { const a = lampU.tHead.value.image?.data, out = []; if (a?.length > 8) for (let o = 0; o + 7 < a.length && out.length < 160; o += 8) if (a[o + 1] > 60 && a[o + 1] < 110 && a[o] > -5560 && a[o] < -4980 && a[o + 2] > -2960 && a[o + 2] < -1000) out.push([a[o], a[o + 1], a[o + 2], a[o + 4], a[o + 5], a[o + 6] >> 3]); if (out.length) for (const s of [0, LG]) for (const t of [-15, 15]) { const x = GG.X(s, t), z = GG.Z(s, t); out.push([x, 90, z, 5000 * LUX, cellOf(x, z), out[0][5]]); } return out; };
const data = (a, filter = THREE.LinearFilter) => Object.assign(new THREE.DataTexture(a, MAP.w, MAP.h, THREE.RGBAFormat, THREE.FloatType), { minFilter: filter, magFilter: filter, needsUpdate: true });
export class FilmFog {
  constructor(engine, bank) { this.e = engine; this.bank = bank; this.middle = 1003; /* the city's clock in the middle of the shot */ this.tiles = 6; this.glow = GLOW; }
  // at, look: the camera in the middle of the shot. The blocks of light are laid before it, and the stream is worked out for the country round about.
  place(at, look) {
    const where = at ? lay(at, look) : GATE, [x, z] = where.map, u = this.pBed.uniforms; this.light.place(where); if (this.base && u.uMapAt.value.x === x && u.uMapAt.value.y === z) return;
    const { base, past } = stream(this.ground, this.wayAt, x, z); this.base = base; u.uMapAt.value.set(x, z); u.tBase.value?.dispose(); u.tPast.value?.dispose(); u.tBase.value = data(base); u.tPast.value = data(past); this.sun = null;
  }
  // groundAt(x, z): the city's own.
  async ready(groundAt, look_at = []) {
    const e = this.e, { way, field } = this.bank; this.ground = groundAt; this.wayAt = (x, z) => { const u = Math.max(0, Math.min(field.W - 1.01, (x - field.x0) / field.res - 0.5)), v = Math.max(0, Math.min(field.H - 1.01, (z - field.z0) / field.res - 0.5)), i = u | 0, j = v | 0, a = u - i, b = v - j, o = j * field.W + i; return 50 * ((way[o] * (1 - a) + way[o + 1] * a) * (1 - b) + (way[o + field.W] * (1 - a) + way[o + field.W + 1] * a) * b); };
    const t = v => ({ value: v }), map = (n, type = THREE.FloatType, format = THREE.RGBAFormat) => rt(MAP.w, MAP.h, { type, format, count: n }); this.bed = map(2); this.roof = map(1, THREE.HalfFloatType, THREE.RedFormat); this.block = cloudBlock(e.r);
    const u = this.u = { tBed: t(this.bed.textures[0]), tWarp: t(this.bed.textures[1]), tRoof: t(this.roof.texture), tBlock: t(this.block.texture), uFilm: t(new THREE.Vector4(0, 1e-3, THICK, 2600)), tHills: t(null), uMapAt: t(new THREE.Vector2(MAP.x, MAP.z)) };
    this.light = new Light(e, u); const out = { ...this.light.where, tOut0: t(this.light.out[0]), tOut1: t(this.light.out[1]) }, [tSun0, tSun1] = this.light.V.map(v => t(v.sun.texture));
    this.pBed = new Pass(BED, { ...u, tBase: t(null), tPast: t(null) }, { name: 'fog film bed' }); this.pRoof = new Pass(ROOF, { tBed: u.tBed }, { name: 'fog film roof' });
    this.damp = t(0); this.pMarch = new Pass(MARCH, { uDamp: this.damp, ...e.view, ...e.skyU, ...e.sky.haze, ...u, ...out, uMoment: t(new THREE.Vector2(0, 1)), tStand: t(this.stand = Object.assign(new THREE.DataTexture(new Float32Array(ROW.n * ROW.deep * 4), ROW.n, ROW.deep, THREE.RGBAFormat, THREE.FloatType), { needsUpdate: true })), uBulbTone: this.light.tone, tCars: t((this.cars = new Cars(e)).table) }, { name: 'fog film march' }); this.pSo = new Pass('uniform sampler2D tSo; out vec4 o; void main() { o = texelFetch(tSo, ivec2(gl_FragCoord.xy), 0); }', { tSo: t(null) }, { name: 'fog film so far' });
    this.pOver = new Pass(OVER, { uDamp: this.damp, ...e.view, ...e.skyU, ...e.g, ...out, uSH: e.ambient.uSH, tSun0, tSun1, tSo: t(null), tFog: t(null) }, { name: 'fog film over' });
    this.place(...look_at); this.glare = new Glare(e); await compiled(e.r, this.pBed, this.pRoof, this.pMarch, this.pSo, this.pOver, this.glare.mesh.material, ...this.light.passes); return this;
  }
  lamps() { const L = this.light, dusk = frame.uDusk.value, lit = (this.bridge ??= bridgeLamps()).filter(l => dusk < l[4] + 0.1), k = this.glow * frame.uGain.value, a = this.stand.image.data; a.fill(0); lit.forEach((l, i) => { const cd = l[3] * k * THREE.MathUtils.smoothstep(l[4] + 0.1 - dusk, 0, 0.2), b = Math.floor(((l[0] - GG.x) * GG.ux + (l[2] - GG.z) * GG.uz - ROW.from) / ROW.step); L.bulb[i].set(l[0], l[1], l[2], cd); for (let j = 0; j < ROW.deep && b >= 0 && b < ROW.n; j++) { const o = (j * ROW.n + b) * 4; if (!a[o + 3]) { a.set([l[0], l[1], l[2], cd], o); break; } } }); this.stand.needsUpdate = true; this.cars.drive(this.glow); L.bulbs.value = lit.length; const tone = KELVIN[lit[0]?.[5]] ?? KELVIN[0], l = tone[0] * 0.2126 + tone[1] * 0.7152 + tone[2] * 0.0722; L.tone.value.set(...tone); this.glare.set(lit.filter(l => l[1] < 89 || l[1] > 91).map(l => [l[0], l[1], l[2], THREE.MathUtils.smoothstep(l[4] + 0.1 - dusk, 0, 0.2)]), tone.map(v => v / l), dusk); }
  size(w, h) { if (this.out?.width === w && this.out.height === h) return; this.out?.dispose(); this.so?.dispose(); this.out = rt(w, h, { filter: THREE.NearestFilter, count: 2 }); this.so = rt(w, h, { filter: THREE.NearestFilter }); }
  render(r, to) {
    const e = this.e, film = e.shutter, u = this.u, L = e.sky.light, haze = e.sky.haze; this.size(to.width, to.height); haze.tFogA.value = this.out.textures[0]; haze.tFogB.value = this.out.textures[1]; haze.uFogLayer.value.x = 2;
    u.uFilm.value.set(frame.uTime.value - this.middle, 2 / (e.view.uProj.value.y * to.height), THICK * this.bank.amount, this.bank.u.uFog.value.x); this.damp.value = DAMP.most * THREE.MathUtils.smoothstep(u.uFilm.value.w, 1300, 2400) /* a bank out at sea has none: the air before it is clear */; const first = !film || film.i === 0 || !this.drawn; this.drawn = true;
    if (first) { // once for every picture
      const S = this.still && this.still.distanceToSquared(L) < 7e-4 ? this.still : L; // the shade of the hills is that of the middle of the shot, so that it is the same wherever a piece begins; only where hours pass in seconds it runs along
      if (!this.sun || this.sun.distanceToSquared(S) > 2.5e-7) { this.sun = (this.sun ?? new THREE.Vector3()).copy(S); u.tHills.value?.dispose(); u.tHills.value = data(hills(this.base, S)); }
      this.lamps(); this.pBed.render(r, this.bed); this.pRoof.render(r, this.roof); this.light.work(r, e); }
    // In strips, so that no single draw keeps the graphics card for long.
    const m = this.pMarch.uniforms; m.uMoment.value.set(film?.i ?? 0, film?.n ?? 1); const { out } = this, N = this.tiles; out.scissorTest = true; for (let k = 0; k < N; k++) { const a = Math.floor(out.height * k / N), b = Math.floor(out.height * (k + 1) / N); out.scissor.set(0, a, out.width, b - a); this.pMarch.render(r, out); } out.scissorTest = false;
    this.pSo.uniforms.tSo.value = to.texture; this.pSo.render(r, this.so); const o = this.pOver.uniforms; o.tSo.value = this.so.texture; o.tFog.value = out.textures[0]; o.tG.value = e.g.tG.value; this.pOver.render(r, to);
  }
  dispose() { const u = this.pBed.uniforms; for (const t of [this.bed, this.roof, this.block, this.out, this.so, this.stand, u.tBase.value, u.tPast.value, u.tHills.value]) t?.dispose(); this.light?.dispose(); this.cars?.dispose(); this.glare?.dispose(); for (const p of [this.pBed, this.pRoof, this.pMarch, this.pSo, this.pOver]) if (p) Pass.all.delete(p); }
}
