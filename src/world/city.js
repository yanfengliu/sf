import * as THREE from 'three';
import { gMaterial, FLAG } from '../engine/materials.js';
import { Tiles, release, spend } from '../engine/batch.js';
import { SURF, SURF_GLSL, surfaces } from './surfaces.js';
import { STREETS } from './places.js';
import { GRID } from './sheets.js';
import { UNDER_ROOMS, underRooms } from './interiors/under.js';

// Background city: quantized massing with a facade drawn in the shader. Real footprints and heights, invented windows.
export const naip = { tCity: { value: null }, tNear: { value: null }, tHero: { value: null }, uCityR: { value: new THREE.Vector4(-9600, -3600, 15360, 15360) }, uNearR: { value: new THREE.Vector4(-1536, -2048, 3072, 3072) }, uHeroR: { value: new THREE.Vector4(-420, -900, 1040, 1320) },
  tBay: { value: null }, tAngel: { value: null }, tYbi: { value: null }, uBayR: { value: new THREE.Vector4(-32000, -32000, 64000, 60000) }, uAngelR: { value: new THREE.Vector4(-7200, -12000, 9600, 8400) }, uYbiR: { value: new THREE.Vector4(4200, -4200, 4200, 4800) } };
export const NAIP = /* glsl */`
uniform sampler2D tCity, tNear, tHero; uniform vec4 uCityR, uNearR, uHeroR;
vec3 aerialPhoto(vec2 p) { vec2 h = (p - uHeroR.xy) / uHeroR.zw, n = (p - uNearR.xy) / uNearR.zw, c = (p - uCityR.xy) / uCityR.zw; vec3 col;
  if (h.x > 0.0 && h.y > 0.0 && h.x < 1.0 && h.y < 1.0) col = texture(tHero, vec2(h.x, 1.0 - h.y)).rgb; else if (n.x > 0.0 && n.y > 0.0 && n.x < 1.0 && n.y < 1.0) col = texture(tNear, vec2(n.x, 1.0 - n.y)).rgb; else col = texture(tCity, vec2(c.x, 1.0 - c.y)).rgb;
  return col; }
#ifndef INLAND
uniform sampler2D tBay, tYbi; uniform vec4 uBayR, uAngelR, uYbiR;
#ifndef GROWN
uniform sampler2D tAngel; /* no street of ours lies on Angel Island, and a program holds sixteen pictures */
#endif
// Around the bay: two metres a pixel for Angel Island, Tiburon, Sausalito and Treasure Island, sixteen for the hills behind.
vec3 shorePhoto(vec2 p, vec2 gx, vec2 gy) { const vec2 F = vec2(1, -1); vec2 a = (p - uAngelR.xy) / uAngelR.zw, y = (p - uYbiR.xy) / uYbiR.zw, b = (p - uBayR.xy) / uBayR.zw, e; vec3 o = textureGrad(tBay, vec2(b.x, 1.0 - b.y), gx / uBayR.zw * F, gy / uBayR.zw * F).rgb;
  float k;
#ifndef GROWN
  e = min(a, 1.0 - a) * uAngelR.zw; k = sat(min(e.x, e.y) / 260.0); if (k > 0.0) o = mix(o, textureGrad(tAngel, vec2(a.x, 1.0 - a.y), gx / uAngelR.zw * F, gy / uAngelR.zw * F).rgb, k);
#endif
  e = min(y, 1.0 - y) * uYbiR.zw; k = sat(min(e.x, e.y) / 60.0); if (k > 0.0) o = mix(o, textureGrad(tYbi, vec2(y.x, 1.0 - y.y), gx / uYbiR.zw * F, gy / uYbiR.zw * F).rgb, k); return o; }
#endif
// The photo of open ground as the eye would see it: without the pink of the camera, and with less of the evening's colour.
vec3 earthy(vec3 c) { float l = lum(c), pink = max(0.0, 0.5 * (c.r + c.b) - c.g); float leaf = max(0.0, c.g - 0.5 * (c.r + c.b)); c += vec3(-0.35, 0.75, -0.55) * pink + vec3(0.50, -0.20, -0.32) * leaf; /* late in June the green of the hills is olive, not that of a golf course */ c = mix(vec3(lum(c)), c, 0.78); return c * max(l, 0.034 + 0.35 * l) / max(lum(c), 1e-3); } /* no ground is darker than dense scrub: what is, was a shadow that day */
vec3 aerialPhotoG(vec2 p, vec2 gx, vec2 gy) { 
#ifndef INLAND
  if (p.x < uCityR.x || p.y < uCityR.y || p.x > uCityR.x + uCityR.z || p.y > uCityR.y + uCityR.w) return shorePhoto(p, gx, gy);
#endif
  vec2 h = (p - uHeroR.xy) / uHeroR.zw, n = (p - uNearR.xy) / uNearR.zw, c = (p - uCityR.xy) / uCityR.zw; const vec2 F = vec2(1, -1);
  vec3 o = textureGrad(tCity, vec2(c.x, 1.0 - c.y), gx / uCityR.zw * F, gy / uCityR.zw * F).rgb; if (n.x > 0.0 && n.y > 0.0 && n.x < 1.0 && n.y < 1.0) o = textureGrad(tNear, vec2(n.x, 1.0 - n.y), gx / uNearR.zw * F, gy / uNearR.zw * F).rgb; if (h.x > 0.0 && h.y > 0.0 && h.x < 1.0 && h.y < 1.0) o = textureGrad(tHero, vec2(h.x, 1.0 - h.y), gx / uHeroR.zw * F, gy / uHeroR.zw * F).rgb; return o; }
`;
export function cityMaterial() {
  return gMaterial({ name: 'city', uniforms: { ...naip }, vert: /* glsl */`
    in vec4 aPos; in vec4 aTag; flat out vec4 vTag; out vec4 vW; out vec3 vRel;
    void main() { vec3 p = aPos.xyz;
    #ifndef SHADOW
      vTag = aTag; vW = vec4(aPos.w / 20.0, p.y, 0.0, 0.0); vRel = p - uCam;
    #endif
      emit(p, p, vec3(0, 1, 0)); }`, frag: /* glsl */`
    ${NAIP} flat in vec4 vTag; in vec4 vW; in vec3 vRel;
    const vec3 PAL[14] = vec3[14](vec3(.84,.82,.76), vec3(.80,.77,.69), vec3(.88,.87,.84), vec3(.74,.72,.68), vec3(.82,.75,.62), vec3(.86,.80,.68), vec3(.66,.69,.71), vec3(.72,.76,.74), vec3(.80,.70,.62), vec3(.62,.55,.48), vec3(.70,.62,.52), vec3(.78,.80,.80), vec3(.58,.60,.62), vec3(.74,.60,.50));
    void main() {
      vec2 wx = dFdx(vWorld.xz), wy = dFdy(vWorld.xz); vec3 N = normalize(cross(dFdx(vRel), dFdy(vRel))); float r1 = vTag.x / 255.0, r2 = vTag.y / 255.0; vec3 base = PAL[int(r1 * 13.99)]; base = base * base * (0.82 + 0.3 * r2);
      if (vTag.w > 0.5) { vec3 c = aerialPhotoG(vWorld.xz, wx, wy); writeG(c, vTag.w > 1.5 ? N : vec3(0, 1, 0), 0.9, 0.0, 0.0, 0.0, 1.0); return; }
      float fh = 3.15, u = vW.x, y = vW.y; float sp = mix(2.1, 3.3, r2); vec2 cell = vec2(u / sp + r1 * 7.0, y / fh + r2), f = fract(cell), id = floor(cell); vec2 fw = fwidth(cell); float far = sat(max(fw.x, fw.y) * 1.8 - 0.35);
      vec2 hw = vec2(mix(0.22, 0.36, r1), mix(0.24, 0.31, r2)); vec2 e = abs(f - vec2(0.5, 0.55)); float win = step(e.x, hw.x) * step(e.y, hw.y), fr = step(e.x, hw.x + 0.05) * step(e.y, hw.y + 0.035) - win; float cov = 4.0 * hw.x * hw.y;
      float dirt = 0.88 + 0.12 * vnoise(vec2(u * 0.35, y * 0.12) + r1 * 90.0); vec3 wall = base * dirt * (1.0 - 0.10 * smoothstep(0.46, 0.5, abs(f.y - 0.5)) * (1.0 - far));
      vec3 glass = vec3(0.035, 0.042, 0.05) + 0.10 * step(0.62, hash12(id + r1 * 50.0)) * vec3(0.9, 0.85, 0.75);
      vec3 near = mix(mix(wall, min(base * 1.25, vec3(0.8)), fr), glass, win), avg = mix(wall, glass, cov); writeG(mix(near, avg, far), N, mix(win > 0.5 ? 0.07 : 0.85, 0.7, far), 0.0, win > 0.5 && far < 0.6 ? ${FLAG.GLASS}.0 : 0.0, win > 0.5 ? 0.0 : 0.0, 1.0);
    }` });
}
// h: what houses() in shores.js returns.
export function shoreHouses(engine, h) { const g = new THREE.BufferGeometry(); g.setAttribute('aPos', new THREE.BufferAttribute(h.P, 4)); g.setAttribute('aTag', new THREE.BufferAttribute(h.T, 4)); g.setIndex(new THREE.BufferAttribute(h.I, 1)); const t = new Tiles(engine, cityMaterial(), { geo: g, start: h.start, count: h.count }, h.ball, { name: 'city' }); release(g); return t; }
// The city's curbs as a distance field, 2 m a pixel (tools/bake/roads.mjs), and what grows beside them. A distance interpolates smoothly, so the edge of a street stays sharp at any range.
export const roads = { tRoads: { value: null }, tSoft: { value: null }, uRoads: { value: new THREE.Vector4(STREETS.x0, STREETS.z0, STREETS.w, STREETS.h) } };
// The streets as seen from afar, so that nothing changes when a sheet's own streets (ground/sheets.js) take over: how light each one is, and every crosswalk of the city. A grid of 16 m squares names up to four crosswalks each.
// Both lie in one table (a shader may only use so many pictures): the squares first, below them eight numbers per crosswalk.
export const afar = { tTones: { value: null }, tCell: { value: null } }; const CW = 1024, CH = STREETS.farH / 16;
export function openFar({ tone, data }) {
  // These tables are immutable after upload. Keeping the tone pixels on the
  // CPU would also hold the southern road rows that share their buffer.
  const t = afar.tTones.value = spend(new THREE.DataTexture(data.tone.array, tone.W, tone.H, THREE.RedFormat, THREE.UnsignedByteType)); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true;
  const n = data.ck.array.length, rows = Math.ceil((n + 1) / CW), U = new Uint32Array(CW * (CH + rows * 4) * 2), A = new Float32Array(U.buffer), S = 16, W = STREETS.w / 16, H = CH, cells = new Uint16Array(U.buffer), { cq: { array: q }, ca: { array: a }, cr: { array: r }, ch: { array: h }, ck: { array: k } } = data, turn = v => v / 4096 * 2 * Math.PI;
  for (let i = 0; i < n; i++) { const id = i + 1, o = ((CH + Math.floor(id / CW) * 4) * CW + id % CW) * 2, x = q[i * 2] - tone.x0, z = q[i * 2 + 1] - tone.z0, ta = turn(a[i * 2]), da = turn(a[i * 2 + 1]), half = h[i] / 50; [[q[i * 2], q[i * 2 + 1]], [ta, da], [r[i * 2], r[i * 2 + 1]], [half, k[i]]].forEach((v, j) => A.set(v, o + j * CW * 2));
    const seen = new Set(); for (let s = -r[i * 2]; s <= r[i * 2 + 1] + 1; s += 2) for (const e of [-half, 0, half]) { const cx = Math.floor((x + Math.cos(ta) * s + Math.cos(da) * e) / S), cz = Math.floor((z + Math.sin(ta) * s + Math.sin(da) * e) / S), c = cz * CW + cx; if (cx < 0 || cz < 0 || cx >= W || cz >= H || seen.has(c)) continue; seen.add(c); for (let j = 0; j < 4; j++) if (!cells[c * 4 + j]) { cells[c * 4 + j] = id; break; } } }
  const p = afar.tCell.value = spend(new THREE.DataTexture(U, CW, CH + rows * 4, THREE.RGIntegerFormat, THREE.UnsignedIntType)); p.internalFormat = 'RG32UI'; p.minFilter = p.magFilter = THREE.NearestFilter; p.generateMipmaps = false; p.needsUpdate = true;
}
// Bare rock and earth on slopes too steep for a picture from above, which would only show there as streaks. Beds of rock tilted like those of the Marin Headlands and Telegraph Hill, broken into blocks, with gullies running downhill.
// crag() bends the normal n of the slope and says how deep (0) or proud (1) the spot lies; px: metres a pixel. Finer relief than two pixels is left out. cragCol() paints it: low is the aerial photo there, averaged over some twelve metres.
export const CRAG = /* glsl */`
// Open hillsides from near by. A pixel of the photo covers some metres, so brush and dry grass are told apart here; the mean stays that of the photo, and where that is darker there is more brush.
float brush(vec2 p, float more) { return smoothstep(0.525, 0.61, 0.52 * (0.60 * vnoise(p / 2.4) + 0.40 * vnoise(p / 0.95 + 11.0)) + 0.48 * vnoise(p / 14.0 + 5.0) + more); }
vec3 scrub(vec3 c, vec2 p, float px) { { float l = lum(c); c = mix(c, l * vec3(1.27, 0.99, 0.58), 0.72 * smoothstep(0.02, 0.16, (c.g - 0.5 * (c.r + c.b)) / max(l, 1e-3)) * smoothstep(0.036, 0.066, l)); } /* at the end of June the grass is straw; what is dark is woods and stays green */ float hi = max(c.r, max(c.g, c.b)), see = sat(1.5 - px / 2.4) * smoothstep(0.07, 0.17, (hi - min(c.r, min(c.g, c.b))) / max(hi, 1e-3)) /* what is grey is a road or a roof */; if (see <= 0.0) return c; float more = clamp((0.115 - lum(c)) * 0.9, -0.07, 0.06), b = brush(p, more), shade = (1.0 - b) * brush(p + vec2(-0.35, 0.95), more) * sat(1.2 - px / 1.2); vec3 grass = c * 1.20 * (0.90 + 0.20 * mix(0.5, vnoise(p * vec2(3.1, 2.3)), sat(1.2 - px * 2.5))), leaf = c * vec3(0.44, 0.53, 0.38) * (0.72 + 0.56 * mix(0.5, vnoise(p / 0.42 + 3.0), sat(1.2 - px * 2.5))); return mix(c, mix(grass, leaf, b) * (1.0 - 0.38 * shade), see); }
float cragH(vec3 p, vec3 w, vec2 t, vec4 on) { float s = dot(p.xz, t), b = dot(w, vec3(0.36, 0.80, 0.48)); vec4 r = vec4(vnoise(vec2(s * 0.17, p.y * 0.030 + 7.0)), vnoise3(w * 0.33), vnoise3(w * 0.95 + 9.0), on.y > 0.0 ? vnoise3(w * 2.7 + 31.0) : 0.5), q = 1.0 - abs(2.0 * r - 1.0);
  return -1.5 * q.x * q.x + 1.7 * q.y + 0.62 * q.z * on.x + 0.24 * q.w * on.y + 0.34 * on.x * smoothstep(0.30, 0.62, vnoise(vec2(b * 1.15, s * 0.045))) + 0.13 * on.z * vnoise(vec2(b * 4.6, s * 0.21 + 3.0)) + (on.w > 0.0 ? 0.05 * on.w * vnoise3(w * 8.5) : 0.0); }
float crag(vec3 p, float px, inout vec3 n) { vec3 w = p + 2.4 * (vec3(vnoise3(p * 0.19), vnoise3(p * 0.19 + 31.7), vnoise3(p * 0.19 + 77.1)) - 0.5); vec2 t = normalize(vec2(n.z, -n.x) + 1e-5); vec4 on = clamp(1.6 - px * vec4(1.1, 3.0, 5.0, 9.0), 0.0, 1.0); float e = max(0.10, 0.7 * px); const vec2 K = vec2(1.0, -1.0);
  float a = cragH(p + K.xyy * e, w + K.xyy * e, t, on), b = cragH(p + K.yyx * e, w + K.yyx * e, t, on), c = cragH(p + K.yxy * e, w + K.yxy * e, t, on), d = cragH(p + K.xxx * e, w + K.xxx * e, t, on); vec3 g = (K.xyy * a + K.yyx * b + K.yxy * c + K.xxx * d) / (4.0 * e); g -= n * dot(g, n); n = normalize(n - g * min(1.0, 1.35 / max(length(g), 1e-3)) * 0.85); return sat((a + b + c + d) * 0.25 / 2.6 + 0.30); }
vec3 cragCol(vec3 p, float px, float h, vec3 low) { float a = vnoise3(p * 0.031 + 5.0), b = vnoise3(p * vec3(0.11, 0.26, 0.11) + 17.0), k = vnoise(vec2(dot(p, vec3(0.36, 0.80, 0.48)) * 1.15, 2.0)); vec3 c = mix(mix(vec3(0.150, 0.118, 0.086), vec3(0.212, 0.128, 0.084), smoothstep(0.42, 0.66, a)), vec3(0.262, 0.212, 0.152), smoothstep(0.45, 0.75, b) * 0.7) * (0.80 + 0.40 * k);
  c = mix(c, low * (lum(c) + 0.10) / (lum(low) + 0.10), 0.45); return c * (0.52 + 0.78 * h) * (0.9 + 0.2 * vnoise3(p * 1.7)); }
`;
// vert, hole and uniforms: see terrain.js.
export function terrainMaterial(engine, { vert, hole, uniforms }) {
  return gMaterial({ name: 'terrain', defines: { INLAND: 1 }, uniforms: { ...naip, ...roads, ...afar, ...surfaces(engine), ...underRooms, ...uniforms }, vert, shadowFrag: `${hole} in vec2 vQ; out vec4 o; void main() { if (hole(vQ)) discard; o = vec4(1.0); }`, frag: /* glsl */`${NAIP} ${CRAG} ${SURF_GLSL} ${hole} ${UNDER_ROOMS} uniform sampler2D tRoads, tSoft, tSlope, tTones; uniform vec4 uRoads, uSlope; uniform highp usampler2D tCell;
vec4 four(ivec2 q) { return vec4(uintBitsToFloat(texelFetch(tCell, q, 0).rg), uintBitsToFloat(texelFetch(tCell, q + ivec2(0, 1), 0).rg)); }
float bars(float x, float P, float hw, float w) { vec2 X = vec2(x - 0.5 * w, x + 0.5 * w) + 0.5 * P, f = floor(X / P), I = f * 2.0 * hw + clamp(X - f * P, 0.5 * P - hw, 0.5 * P + hw); return (I.y - I.x) / w; }
// Paint of the crosswalks here, white and yellow, as a share of the pixel: the same bars that ground/flat.js lays.
vec2 crosswalk(vec2 p, vec2 gx, vec2 gy) { vec2 o = vec2(0.0); uvec2 two = texelFetch(tCell, ivec2((p - uRoads.xy) / 16.0), 0).rg; uvec4 id = uvec4(two.x & 0xFFFFu, two.x >> 16, two.y & 0xFFFFu, two.y >> 16); for (int i = 0; i < 4; i++) { int n = int(id[i]); if (n == 0) break; ivec2 q = ivec2(n & ${CW - 1}, ${CH} + n / ${CW} * 4); vec4 a = four(q), b = four(q + ivec2(0, 2)); vec2 t = vec2(cos(a.z), sin(a.z)), d = vec2(cos(a.w), sin(a.w)), v = p - a.xy; float det = t.x * d.y - t.y * d.x; vec2 S = vec2(d.y, -d.x) / det, E = vec2(-t.y, t.x) / det;
    float s = dot(v, S), e = dot(v, E), ws = abs(dot(gx, S)) + abs(dot(gy, S)) + 1e-4, we = abs(dot(gx, E)) + abs(dot(gy, E)) + 1e-4, L = b.x + b.y, k = max(2.0, floor((L - 0.8) / 1.31)), s0 = -b.x + 0.5 * (L - (k - 1.0) * 1.31), c = 0.0; int kind = int(b.w) & 15;
    if (kind != 3) c = bars(s - s0, 1.31, min(0.6, 0.3 / abs(det)), ws) * band(s, s0 - 0.6, s0 + (k - 1.0) * 1.31 + 0.6, ws) * band(e, -b.z, b.z, we); if (kind != 1) c = max(c, (band(abs(e), b.z - 0.32, b.z + 0.01, we)) * band(s, -b.x + 0.2, b.y - 0.2, ws)); if (int(b.w) > 15) o.y = max(o.y, c); else o.x = max(o.x, c); } return o; }
void main() {
  vec2 p = vWorld.xz, gx = dFdx(p), gy = dFdy(p); if (hole(p) || underRoom(p)) discard; float px = max(length(gx), length(gy)); vec2 sl = textureGrad(tSlope, (p - uSlope.xy) / uSlope.zw, gx / uSlope.zw, gy / uSlope.zw).rg * 2.0 - 1.0; sl *= abs(sl) * 1.5; vec3 N = normalize(vec3(-sl.x, 1.0, -sl.y)), c = earthy(aerialPhotoG(p, gx, gy)), T = vec3(0.0); if (p.y < ${GRID.z0 + GRID.h}.0 && p.x < -3000.0) c = scrub(c, p, px); /* across the Golden Gate there are only hills */ float rough = 0.92, ao = 1.0, fine = sat(1.3 - px * 1.6), detail = sat(1.25 - px * 9.0);
  if (fine > 0.0) {
    vec2 uv = (p - uRoads.xy) / (2.0 * vec2(textureSize(tRoads, 0))), cover = (p - uRoads.xy) / uRoads.zw;
    vec3 q = uv.x > 0.0 && uv.y > 0.0 && uv.x < 1.0 && uv.y < 1.0 ? vec3(textureLod(tRoads, uv, 0.0).rg, cover.y < 1.0 ? textureLod(tSoft, cover, 0.0).r : 0.0) * 255.0 : vec3(255.0, 0.0, 0.0);
    float sd = (q.x - 128.0) * 0.1, wide = q.y * 0.16; bool curbed = wide > 0.35;
    float street = band(sd, -99.0, 0.0, px), walk = curbed ? band(sd, 0.0, wide, px) : 0.0, soil = smoothstep(45.0, 80.0, q.z), lawn = smoothstep(165.0, 215.0, q.z); int L = sd < 0.0 ? ${SURF.ASPHALT} : walk > 0.5 ? ${SURF.CONCRETE} : lawn > 0.5 ? ${SURF.GRASS} : soil > 0.5 ? ${SURF.MULCH} : ${SURF.CONCRETE}; // what the infrared picture found beside the street
    float n1 = vnoise(p * 0.11 + 3.0), n2 = vnoise(p * 0.55), n3 = vnoise(p * 2.7); float tone = textureLod(tTones, uv, 0.0).r * 3.984; vec3 road = (tone > 1.375 ? vec3(0.302, 0.292, 0.262) * (tone - 1.0) * 1.56 : vec3(0.1332, 0.1342, 0.1317) * (0.88 * mix(1.0, tone, 0.55))) * roadView(normalize(uCam - vWorld).y) * (0.84 + 0.22 * n1 + 0.10 * n2), pave = vec3(0.2445, 0.236, 0.212) * (0.86 + 0.18 * n2 + 0.10 * n3);
    road *= 1.0 - 0.20 * band(sd, -2.4, -0.5, max(px, 0.5)) * smoothstep(0.35, 0.8, n3) * step(0.35, wide); road *= 1.0 - 0.30 * band(sd, -0.35, 0.0, max(px, 0.12)); // oil where cars stand, dirt in the gutter
    float crack = smoothstep(0.035 + px, 0.0, abs(vnoise(p * 0.35 + 9.0) - 0.5)) * smoothstep(0.45, 0.7, n1); road *= 1.0 - 0.35 * crack * detail; if (street > 0.0) { vec2 w = crosswalk(p, gx, gy) * 0.72; road = mix(mix(road, vec3(0.60, 0.595, 0.57), w.x), vec3(0.60, 0.29, 0.022), w.y); } pave = mix(pave, vec3(0.30, 0.29, 0.26), band(sd, 0.0, 0.16, px)); pave *= 1.0 - 0.35 * band(sd, 0.16, 0.20, px) * detail;
    vec3 near = c * (1.0 - street - walk) + road * street + pave * walk; if (detail > 0.0) { Surf s = surf(L, p, gx, gy); vec3 mean = textureLod(tSurfA, vec3(0.5, 0.5, L), 10.0).rgb; near *= mix(vec3(1.0), clamp(s.col / (mean * mean + 1e-3), 0.3, 2.2), detail); T = vec3(s.n.x, 0.0, s.n.y) * detail * 0.8; rough = mix(rough, s.rough, detail); ao = mix(1.0, s.cav, detail * 0.6); }
    c = mix(c, near, fine); }
  { float slant = 1.0 - N.y + 0.12 * (vnoise(p * 0.13) - 0.5), bare = max(smoothstep(0.17, 0.30, slant), smoothstep(0.05, 0.11, slant) * smoothstep(20.0, 9.0, vWorld.y)); if (bare > 0.0) { /* and wherever a slope runs down into the sea */ vec3 low = earthy(aerialPhotoG(p, vec2(12.0, 0.0), vec2(0.0, 12.0))); float leaf = smoothstep(0.004, 0.022, low.g - 0.5 * (low.r + low.b)); bare *= 1.0 - 0.75 * leaf; vec3 n = N; float w3 = length(fwidth(vWorld)) * 0.6, h = crag(vWorld, w3, n); c = mix(c, cragCol(vWorld, w3, h, low), bare); N = normalize(mix(N, n, bare)); T *= 1.0 - bare; ao = mix(ao, 0.45 + 0.55 * h, bare); rough = mix(rough, 0.95, bare); } }
  writeG(c, normalize(N + T), rough, 0.0, 0.0, 0.0, ao);
}` });
}
