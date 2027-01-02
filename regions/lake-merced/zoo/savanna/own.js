// Trees, trunks, stones, leaves and hay of the Savanna for eyes close by, in a material of their own: wood with fibres, cracks and bark, stone with grain and lichen, leaves that let light through and tremble, flat sprays of cypress cut out of cards. The shapes are those of index.js, gathered by make.js in the field's helper; famous.js has the coarse ones, which hide while these stand.
import * as THREE from 'three';
import { FLAG, gMaterial } from '../../../../src/engine/materials.js';
import { Tiles } from '../../../../src/engine/batch.js';
import { compiled } from '../../../../src/engine/common.js';
// Kinds, as make.js writes them: 0 wood, 1 leaf, 2 stone, 3 hay, 4 a card with a spray of cypress, 5 the great rocks, which are sprayed concrete modelled and stained like granite.
const VERT = /* glsl */`
in vec3 position; in vec4 normal, aCol, aKind; in vec2 uv;
out vec3 vT; flat out vec2 vK;
#ifndef SHADOW
out vec4 vC; out float vAo;
#endif
void main() {
  vec2 k = floor(aKind.xy * 255.0 + 0.5); vK = k; int kind = int(k.x); vec3 p = position, q = p; float turn = floor(uv.x / 10.0), a = uv.x - turn * 10.0; vT = kind == 0 || kind == 5 ? vec3(cos(a), sin(a), 0.0) * turn * 0.001 + vec3(0.0, 0.0, uv.y) : vec3(uv, 0.0); // of wood and of the great rocks the angle and the radius come in one number
#ifdef LEAF
  if (kind != 3) { float ph = dot(position, vec3(3.1, 4.7, 2.3)), w = (kind == 1 ? 0.007 : 0.010) * (0.3 + uWind.z), s0 = sin(uTime * 7.0 + ph) * 0.6 + sin(uTime * 2.3 + ph * 0.31), s1 = sin(uPrevTime * 7.0 + ph) * 0.6 + sin(uPrevTime * 2.3 + ph * 0.31); vec3 d = vec3(uWind.x, 0.35, uWind.y) * w; p += d * s0; q += d * s1; }
#endif
#ifndef SHADOW
  vC = aCol; vAo = max(normal.w, 0.0);
#endif
  emit(p, q, normalize(normal.xyz)); }`;
// A spray of cypress on a card, x from -1 to 1, y from 0 at its foot to 1: a rib, fingers to both sides. -> how far inside, below 0: nothing there
const SPRAY = /* glsl */`
float sprayAt(vec2 q, float s) { float y = q.y, side = q.x < 0.0 ? -1.0 : 1.0, x = abs(q.x), best = 0.045 * (1.1 - y) - x, n = 8.0, odd = side > 0.0 ? 0.5 : 0.0, i = floor((y - x * 0.62) * n - odd + 0.5); for (float k = -1.0; k <= 1.0; k += 1.0) { float j = i + k, b = (j + odd) / n; if (b < 0.0 || b > 0.97) continue; float h = fract(sin(j * 12.9898 + s * 4.1 + side * 3.7) * 43758.5453), L = (0.96 - 0.62 * b) * (0.60 + 0.45 * h) * smoothstep(-0.10, 0.22, b), t = x / max(L, 0.01); if (t > 1.0) continue; float d = abs(y - b - x * (0.48 + 0.28 * h) + 0.10 * x * x) * 0.85, w = 0.058 * (1.0 - 0.60 * t) * (0.62 + 0.38 * abs(sin(x * 30.0 + h * 9.0))); best = max(best, w - d); } return best; }`;
const HEAD = /* glsl */`
in vec3 vT; in vec4 vC; in float vAo; flat in vec2 vK;
vec3 light(vec3 c) { return c * (c * (c * 0.305306 + 0.682171) + 0.012523); } // a colour as light knows it`;
const FRAG = HEAD + /* glsl */`
float low(vec3 q) { return vnoise3(q); }
// How high wood stands at a place, its cracks left out: c on the round of the limb, v along it, in metres; tw: how its grain winds round it. old: 1 where it is brown to begin with, thr: from where on bark has stayed on bare wood. q: 0 along the lines where cracks run, the great ones in x, the small ones in y. f1, f2: how much of the finer and the finest can be seen
float wood(vec2 c, float v, float s, float tw, float old, float thr, float f1, float f2, out vec2 q, out float fibre, out float bark) {
  float k = cos(v * tw), g = sin(v * tw); c = vec2(c.x * k - c.y * g, c.x * g + c.y * k); float bend = low(vec3(c * 7.0, v * 1.7 + s)) - 0.5, a = low(vec3(c * 62.0 + bend * 2.0, v * 2.9 + s * 3.0)), b = f2 > 0.0 ? low(vec3(c * 170.0, v * 7.0 + s)) : 0.5, flute = low(vec3(c * 15.0 + bend * 1.3, v * 0.95 + s * 5.0));
  q = vec2(low(vec3(c * 19.0 + bend * 0.7, v * 0.45 + s * 7.0)), low(vec3(c * 52.0 + bend * 1.0, v * 1.5 + s * 11.0))) - 0.5; fibre = 0.62 * a + 0.38 * mix(0.5, b, f2); bark = max(old, smoothstep(thr, thr + 0.03, low(vec3(c * 5.5 + 3.0, v * 1.15 + s * 2.0)) + 0.16 * (a - 0.5)));
  float bare = 0.0105 * flute + 0.0074 * fibre * f1; if (bark < 0.01) return bare; float p = abs(low(vec3(c * 25.0 + bend * 3.0, v * 2.4 + s * 5.0)) - 0.5); return mix(bare, 0.011 + 0.017 * smoothstep(0.02, 0.22, p) + 0.0050 * fibre * f1, bark); }
float slit(float d, float w, float px) { return sat((w + 0.5 * px - d) / px) * min(1.0, 2.0 * w / px); } // how much of a pixel a crack of half width w takes, d from its middle
float grain(vec3 q, float px) { float h = 0.030 * low(q * 7.3) + 0.0135 * low(q * 19.0 + 4.0) + 0.0052 * low(q * 53.0 + 9.0) * sat(1.5 - px * 45.0), n = sat(1.4 - px * 130.0); if (n > 0.0) h += n * (0.0021 * low(q * 148.0) + 0.0009 * low(q * 330.0)); return h - 0.012 * (1.0 - smoothstep(0.0, 0.012, abs(low(q * vec3(2.1, 3.9, 2.1) + 30.0) - 0.5))) * smoothstep(0.42, 0.62, low(q * 2.9 + 12.0)); }
// Broad swellings, joints that run on for metres (two sets of planes, a little crooked, closed here and there), hollows, the marks of the trowel, sand. joint: 1 in the depth of one
float crag(vec3 q, float px, out float joint) { float w1 = low(q * 0.9 + 7.0) - 0.5, w2 = low(q * 2.6 + 3.0) - 0.5, a = dot(q, vec3(0.16, 0.97, 0.19)) / 1.25 + 0.42 * w1 + 0.10 * w2, b = dot(q, vec3(0.78, 0.12, -0.61)) / 1.9 + 0.40 * w1 - 0.10 * w2, open = smoothstep(0.38, 0.66, low(q * 1.3 + 31.0)); float j = min(abs(fract(a) - 0.5) * 1.25, abs(fract(b) - 0.5) * 1.9 + 0.05 * (1.0 - open)), wide = 0.004 + 0.050 * open * smoothstep(0.25, 0.8, low(q * 2.7 + 17.0)); joint = (1.0 - smoothstep(wide * 0.3, wide + px, j)) * (0.12 + 0.88 * open);
  return 0.110 * low(q * 1.5 + 5.0) + 0.030 * low(q * vec3(3.4, 6.5, 3.4)) + 0.017 * low(q * vec3(9.0, 13.0, 9.0)) + 0.0095 * low(q * 31.0) * sat(1.5 - px * 26.0) + 0.0036 * low(q * 90.0) * sat(1.4 - px * 80.0) - 0.060 * joint; }
void main() {
  float s = vK.y * 0.37, px = length(fwidth(vWorld)) * 0.6, ao = vAo; vec3 alb = light(vC.rgb), N = normalize(vN), N0 = N;
  if (int(vK.x) == 0) {
    vec3 dx = dFdx(vWorld), dy = dFdy(vWorld), B = (cross(dy, N) * dFdx(vT.z) + cross(N, dx) * dFdy(vT.z)) * sign(dot(dx, cross(dy, N)) + 1e-20); float lb = length(B); B = lb > 1e-12 ? B / lb : vec3(0, 1, 0); vec3 T = cross(B, N);
    vec2 c = vT.xy; float v = vT.z, R = max(length(c), 0.003), e = max(0.0016, px * 0.9), f1 = sat(1.5 - px * 48.0), f2 = sat(1.35 - px * 190.0), old = smoothstep(0.155, 0.075, dot(alb, vec3(0.3, 0.6, 0.1))), tw = (fract(s * 7.31) - 0.5) * 1.3, thr = mix(0.80, 0.635, smoothstep(0.02, 0.16, R)), fi, x1, bk, x2; vec2 t2 = vec2(-c.y, c.x) / R, q0, qx, qy;
    float h = wood(c, v, s, tw, old, thr, f1, f2, q0, fi, bk), hx = wood(c + t2 * e, v, s, tw, old, thr, f1, f2, qx, x1, x2), hy = wood(c, v + e, s, tw, old, thr, f1, f2, qy, x1, x2), k = smoothstep(0.006, 0.05, R) * sat(1.6 - px * 22.0);
    vec2 w = vec2(mix(0.0002, 0.0062, smoothstep(0.47, 0.72, low(vec3(c * 6.0 + 3.0, v * 2.3 + s)))), mix(0.0001, 0.0024, smoothstep(0.46, 0.66, low(vec3(c * 17.0 + 8.0, v * 4.1 + s))))), G = max(vec2(length(vec2(qx.x - q0.x, qy.x - q0.x)), length(vec2(qx.y - q0.y, qy.y - q0.y))) / e, vec2(4.0, 10.0)); q0 = abs(q0) / G; qx = abs(qx) / G; qy = abs(qy) / G;
    vec2 cr = vec2(slit(q0.x, w.x, px), slit(q0.y, w.y, px)) * (1.0 - 0.5 * bk); h -= dot(cr, vec2(0.008, 0.003)); hx -= dot(vec2(slit(qx.x, w.x, px), slit(qx.y, w.y, px)), vec2(0.008, 0.003)); hy -= dot(vec2(slit(qy.x, w.x, px), slit(qy.y, w.y, px)), vec2(0.008, 0.003)); vec2 g = clamp(vec2(hx - h, hy - h) / e, -1.5, 1.5) * k; N = normalize(N - T * g.x - B * g.y);
    float broad = low(vec3(c * 3.3 + 5.0, v * 0.8 + s)), streak = low(vec3(c * 21.0, v * 0.9 + s * 2.0)), spot = low(vWorld * 23.0), dark = max(cr.x, 0.7 * cr.y) * k; alb *= (0.66 + 0.68 * mix(0.5, fi, k)) * (0.80 + 0.26 * broad + 0.16 * spot); alb = mix(alb, alb * vec3(1.06, 0.92, 0.77), 0.55 * smoothstep(0.46, 0.76, streak) * (1.0 - bk)); alb = mix(alb, vec3(0.315, 0.305, 0.285) * (0.78 + 0.44 * fi), 0.34 * sat(N0.y * 1.2 + 0.1) * (1.0 - bk));
    alb = mix(alb, vec3(0.172, 0.140, 0.112) * (0.62 + 0.76 * fi) * (0.8 + 0.4 * spot), 0.88 * bk * (1.0 - old) * k); alb *= 1.0 - 0.60 * dark; ao *= (1.0 - 0.40 * dark) * mix(1.0, 0.74 + 0.26 * smoothstep(0.003, 0.013, h), k);
    float li = smoothstep(0.60, 0.72, low(vWorld * 6.3 + 3.0)) * smoothstep(0.42, 0.60, low(vWorld * 37.0)) * sat(0.6 + N0.y); alb = mix(alb, vec3(0.27, 0.285, 0.185), 0.45 * li * k); writeG(alb, N, 0.90, 0.0, ${FLAG.DEFAULT}.0, 0.0, ao); return; }
  const vec2 k = vec2(1.0, -1.0); if (int(vK.x) == 5) {
    vec3 q = vWorld; float e = max(0.006, px * 0.8), j0, j1, h0 = crag(q + k.xyy * e, px, j0), h1 = crag(q + k.yyx * e, px, j1), h2 = crag(q + k.yxy * e, px, j1), h3 = crag(q + k.xxx * e, px, j1); vec3 g = (k.xyy * h0 + k.yyx * h1 + k.yxy * h2 + k.xxx * h3) / (4.0 * e); g -= N * dot(g, N); N = normalize(N - clamp(g, -1.6, 1.6)); float h = (h0 + h1 + h2 + h3) * 0.25 - 0.12, up = N0.y;
    float warm = low(q * 1.1 + 40.0), fine = low(q * 37.0), mid = low(q * 8.0 + 15.0), st = 0.55 * low(vec3(vT.xy * 6.5, vT.z * 0.28 + s)) + 0.45 * low(vec3(vT.xy * 21.0, vT.z * 0.50 + s * 3.0)), stain = smoothstep(0.47, 0.64, st + 0.30 * (low(q * 0.55 + 3.0) - 0.5)) * smoothstep(0.95, 0.60, up);
    alb *= clamp(0.96 + 1.1 * h, 0.70, 1.20) * (0.80 + 0.22 * fine + 0.18 * mid); alb *= mix(vec3(0.95, 0.99, 1.03), vec3(1.08, 0.97, 0.84), smoothstep(0.35, 0.72, warm)); alb *= mix(vec3(1.0), vec3(0.50, 0.465, 0.44), 0.66 * stain); alb = mix(alb, vec3(0.42, 0.345, 0.245), 0.40 * smoothstep(0.50, 0.95, up) * (0.5 + 0.5 * warm)); float li = smoothstep(0.58, 0.68, low(q * 3.9 + 9.0) + 0.16 * (fine - 0.5)) * sat(0.25 + up); alb = mix(alb, vec3(0.275, 0.275, 0.215) * (0.7 + 0.6 * fine), 0.45 * li); alb *= 1.0 - 0.55 * j0; ao *= (1.0 - 0.45 * j0) * (0.82 + 0.18 * smoothstep(-0.05, 0.03, h)); writeG(alb, N, 0.93, 0.0, ${FLAG.DEFAULT}.0, 0.0, ao); return; }
  vec3 q = vWorld + s * 3.7; float e = max(0.0022, px * 0.75), h0 = grain(q + k.xyy * e, px), h1 = grain(q + k.yyx * e, px), h2 = grain(q + k.yxy * e, px), h3 = grain(q + k.xxx * e, px); vec3 g = (k.xyy * h0 + k.yyx * h1 + k.yxy * h2 + k.xxx * h3) / (4.0 * e); g -= N * dot(g, N); N = normalize(N - clamp(g, -1.5, 1.5)); float h = (h0 + h1 + h2 + h3) * 0.25;
  float n1 = low(q * 4.1), n2 = low(q * 27.0), sp = sat(1.5 - px * 240.0); alb *= clamp(0.70 + 22.0 * (h - 0.012), 0.35, 1.35) * (0.84 + 0.32 * n1); if (sp > 0.0) alb *= 1.0 + sp * (0.50 * smoothstep(0.62, 0.80, low(q * 410.0)) - 0.42 * smoothstep(0.64, 0.80, low(q * 290.0 + 7.0)));
  float li = smoothstep(0.56, 0.68, low(q * 5.2 + 9.0) + 0.16 * (n2 - 0.5)) * sat(0.35 + N0.y * 1.1), ye = smoothstep(0.70, 0.78, low(q * 8.7 + 21.0) + 0.14 * (n2 - 0.5)) * sat(N0.y + 0.2); alb = mix(alb, vec3(0.315, 0.315, 0.250) * (0.72 + 0.56 * n2), 0.55 * li); alb = mix(alb, vec3(0.36, 0.235, 0.055) * (0.7 + 0.6 * n2), 0.50 * ye); ao *= 0.72 + 0.28 * smoothstep(-0.004, 0.022, h); writeG(alb, N, 0.93, 0.0, ${FLAG.DEFAULT}.0, 0.0, ao); }`;
const LEAVES = HEAD + SPRAY + /* glsl */`
void main() {
  int kind = int(vK.x); vec3 alb = light(vC.rgb), N = normalize(vN); if (!gl_FrontFacing) N = -N;
  if (kind == 4) { vec2 q = vT.xy; float w = max(fwidth(q.x), fwidth(q.y)), d = sprayAt(q, vK.y * 0.37); if (d < -0.35 * w) discard; alb *= 0.74 + 0.5 * smoothstep(0.0, 0.04, d); alb = mix(alb, alb * vec3(1.35, 1.22, 0.80), smoothstep(0.55, 1.0, q.y)); N = normalize(N + vec3(0.0, 0.35, 0.0)); writeG(alb, N, 0.62, 0.5, ${FLAG.FOLIAGE}.0, 0.24, vAo); return; }
  if (kind == 1) { alb *= 0.90 + 0.22 * smoothstep(0.30, 0.02, abs(vT.x)) + 0.10 * vT.y; writeG(alb, N, 0.48, 0.5, ${FLAG.FOLIAGE}.0, 0.44, vAo); return; }
  writeG(alb, N, 0.72, 0.5, ${FLAG.FOLIAGE}.0, 0.22, vAo); }`;
const SHADE = 'in vec3 vT; flat in vec2 vK;' + SPRAY + ' void main() { if (int(vK.x) == 4 && sprayAt(vT.xy, vK.y * 0.37) < 0.0) discard; }';

export class Things {
  constructor(sf) { this.sf = sf; this.sets = []; }
  // d: the two heaps of make.js, what is solid and what is thin. Resolves when their programs are built
  async open([solid, thin]) {
    const E = this.sf.engine, mats = [gMaterial({ name: 'zoo things', vert: VERT, frag: FRAG }), gMaterial({ name: 'zoo leaf', vert: VERT, frag: LEAVES, shadowFrag: SHADE, side: THREE.DoubleSide, defines: { LEAF: 1 } })]; await compiled(E.r, ...mats.flatMap(m => [m.main, m.shadow]));
    for (const [i, d] of [solid, thin].entries()) { const geo = new THREE.BufferGeometry(), put = (n, a, k, norm = false) => geo.setAttribute(n, new THREE.BufferAttribute(a, k, norm)); put('position', d.position, 3); put('normal', d.normal, 4, true); put('uv', d.uv, 2); put('aCol', d.aCol, 4, true); put('aKind', d.aKind, 4, true); geo.setIndex(new THREE.BufferAttribute(d.index, 1)); this.sets.push(new Tiles(E, mats[i], { geo, start: d.start, count: d.count }, d.ball, { name: mats[i].main.name })); }
    this.here = true; this.show(false);
  }
  show(on) { this.on = on; for (const t of this.sets) for (const m of t.meshes) m.visible = on; }
  // While these stand, the coarse ones of famous.js hide: no size is small enough for them any more (until, in landmarks/stream.js).
  update(near) { if (!this.here) return; if (near !== this.on) this.show(near); for (const w of this.sf.dress?.landmarks?.works?.list ?? []) if (w.id === 'savanna' || w.id === 'savanna-rocks') for (const v of [w.near, w.far]) if (v?.until && v.hides !== near) { v.hides = near; v.names.forEach((n, i) => { if (n.endsWith('from afar')) v.until[i] = near ? 1e-6 : 0; }); } }
}
