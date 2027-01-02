// The breaking sea before rocks and walls: how a patch of it bends (vertex) and what one sees on it (fragment). What the waves do is in swell.js.
// Where no swell gets to, and at the borders of its box, this is exactly the sea of water.js, so that one runs into the other unseen.
import * as THREE from 'three';
import { gMaterial, FLAG } from '../../../engine/materials.js';
import { CHOP, RUFFLE, SEA } from '../../water.js';
import { SWELL } from './swell.js';
import { NET, STEEP, TILE } from './foam.js';

const way = at => { const a = (at.from + 180) * Math.PI / 180; return `const vec2 FLOW = vec2(${Math.sin(a).toFixed(4)}, ${(-Math.cos(a)).toFixed(4)});`; }; // which way the swell runs, all in all
const SHARED = /* glsl */`
uniform sampler2D tSkin, tLee; uniform vec4 uLee; uniform int uThree;
/* as in water.js: how far the wind has come over open water, and what that makes of the four tiles of waves */
vec4 force(vec2 p) { float v = textureLod(tLee, (p - uLee.xy) / uLee.zw, 0.0).r; return vec4(smoothstep(0.60, 0.95, v), smoothstep(0.30, 0.72, v), 0.10 + 0.90 * smoothstep(0.12, 0.55, v), 0.20 + 0.80 * smoothstep(0.08, 0.50, v)); }
/* how much of a crest is a tumbling heap of foam at a place */
float roller(Wave w) { return w.b * smoothstep(-1.7, -0.8, w.d / w.L.x) * smoothstep(1.2 + 1.9 * w.H, 0.15, w.d); }
/* the heap rolls: its skin runs forward over the top and down the face. Where a place of it lies on the tile; axis: the line along which the crest is measured. Where the swell has come round a rock (turned) that is another one */
float turned(vec2 dir) { float x = dot(dir, FLOW); return smoothstep(0.62, 0.38, x * x); }
vec2 rolled(Wave w, vec2 p, vec2 axis, float now, float n) { return vec2(dot(p - BOX.xy, axis) + n * 1.37, w.d * 1.15 + now * 1.55 + 0.5 * w.k.w) / ${TILE.toFixed(1)}; }
`;
const VERT = at => /* glsl */`
in vec3 position; in vec4 aBox; uniform vec4 uEye; out vec4 vF, vP; out vec4 vForce; out float vSteep; ${CHOP}${SWELL(at)}${way(at)}${SHARED}
/* height over the calm sea, and metres the water is thrown forward */
vec2 top(vec2 p, vec4 f, vec2 dir, float steep, float now, float cell) {
  float s = p.y - BOX.y, N = floor((now - f.x) / PER), y = 0.0, go = 0.0, lod = max(log2(cell * 256.0), 0.0), A = 1.5 * f.z * uBeat.z;
  for (int j = 0; j < uThree; j++) { float n = N + 1.0 - float(j); Wave w = waveAt(n, f, s, now); w.L = max(w.L, vec2(0.9, 1.5) * cell); float u = w.d / (w.d < 0.0 ? w.L.x : w.L.y), h = hump(u), r = roller(w), q = (w.d + 3.0 * w.L.x) / (2.2 * w.L.x);
    y += w.H * (h - 0.13 * exp(-q * q)); go += w.H * h * h * h * (0.30 * (1.0 - w.b) + 4.6 * w.b * (1.0 - w.b) * w.k.z);
    if (r > 0.01) { float turn = turned(dir), up = 0.0; for (int e = 0; e < uThree - 1; e++) { float we = e == 0 ? 1.0 - turn : turn; if (we < 0.02) continue; vec2 t = rolled(w, p, e == 0 ? vec2(-FLOW.y, FLOW.x) : FLOW, now, n); up += we * (2.9 * (textureLod(tSkin, t * 0.31, lod).r - 0.43) + 0.8 * (textureLod(tSkin, t * 1.1, lod).r - 0.43)); } y += r * w.H * (up + 0.50 * (vnoise(vec2((p.x - BOX.x + p.y - BOX.y) * 0.45 + n * 5.0, now * 0.9 + w.d * 0.2)) - 0.5)); }
    y += A * w.k.y * (steep * 1.15 * pile(w.t) * exp(-max(f.w, 0.0) / 3.2) + (1.0 - steep) * 0.40 * climb(w.t) * exp(-max(f.w, 0.0) / 8.0)); }
  return vec2(f.y > 0.0 ? max(y, 0.20 * smoothstep(0.0, 0.5, f.y) - f.y) : y, go); } /* a film stays on what the calm sea covers */
void main() {
  float c = aBox.z; vec2 p = aBox.xy + position.xy * c;
  for (int i = 0; i < uThree; i++) { float m = smoothstep(0.62, 0.95, distance(vec3(p.x, ${SEA}, p.y), uEye.xyz) / (uEye.w * c)); if (m <= 0.0) break; c *= 2.0; vec2 o = p - BOX.xy; p -= (o - floor(o / c + 1e-3) * c) * m; } /* the corners slide onto the next coarser grid before that takes over */
  float e = max(0.5 * c, 0.10); vec4 f = field(p), fx = field(p + vec2(e, 0.0)), fz = field(p + vec2(0.0, e)); vec2 g = vec2(fx.x - f.x, fz.x - f.x) / e, dir = g / max(length(g), 1e-4); float steep = textureLod(tShore, (p - BOX.xy) * BOX.zw, 0.0).r;
  vec2 a = top(p, f, dir, steep, uBeat.x, c), b = top(p + vec2(e, 0.0), fx, dir, steep, uBeat.x, c), d = top(p + vec2(0.0, e), fz, dir, steep, uBeat.x, c), o = top(p, f, dir, steep, uBeat.y, c);
  vForce = force(p); float calm = mix(0.4, 1.0, smoothstep(1.5, 9.0, f.y)), r = chop(p, distance(p, uCam.xz), vForce.xy) * mix(1.0, calm, f.z);
  vec3 P = vec3(p.x + dir.x * a.y, ${SEA} + r + a.x, p.y + dir.y * a.y), X = vec3(e + dir.x * (b.y - a.y), b.x - a.x, dir.y * (b.y - a.y)), Z = vec3(dir.x * (d.y - a.y), d.x - a.x, e + dir.y * (d.y - a.y));
  vF = f; vP = vec4(p, dir); vSteep = steep; emit(P, vec3(p.x + dir.x * o.y, ${SEA} + r + o.x, p.y + dir.y * o.y), normalize(cross(Z, X)));
}`;
const FRAG = at => /* glsl */`
in vec4 vF, vP; in vec4 vForce; in float vSteep; uniform sampler2D tNet; uniform vec3 uLightDir; ${RUFFLE}${SWELL(at)}${way(at)}${SHARED}
/* How much white there is where the net (foam.js) asks for need and much is there. x: share of the pixel that is covered, times how thick it lies; y: how thick, 0 a film that lets the water through, 1 a layer. blur: how much of the net this pixel cannot show */
vec2 cover(float much, float need, float blur) { float w = 0.025 + 0.50 * blur, over = much - need, c = smoothstep(-w, w, over), deep_ = smoothstep(0.0, 0.50, over + 0.4 * w); return vec2(c * (0.42 + 0.58 * deep_), deep_ * c); }
/* What one pixel covers, in metres across and up the picture. The tiles are asked with it and not with texture(): how fine a picture of a tile that takes is not laid down inside a loop that can be left or cut short */
vec2 DX, DY; vec4 skin(vec2 u, mat2 m) { return textureGrad(tSkin, u, m * DX, m * DY); } vec4 netAt(vec2 u, mat2 m) { return textureGrad(tNet, u, m * DX, m * DY); }
const mat2 TILT = mat2(0.86, 0.51, -0.51, 0.86), ALONG = mat2(FLOW.x, -FLOW.y, FLOW.y, FLOW.x); /* turns a way in metres into (with the swell, along the crest) */
/* Two nets, each where the other is not, so that no eye finds the tile again; drawn out the way the swell runs */
float need(vec2 q, float fine, float n) { mat2 m = mat2(0.60, 0.0, 0.0, 1.0) * ALONG * (fine / ${NET.toFixed(1)}), k = mat2(0.80, 0.60, -0.60, 0.80) * m / 0.83; vec4 a = netAt(m * q, m), b = netAt(k * q + 0.37, k); return mix(a.r, b.g, smoothstep(0.38, 0.62, vnoise(q * 0.21 + 3.7 * n))) + 0.16 * (a.b - 0.5); }
/* Thick foam is no wall: light goes in and comes out again a hand further on, so no side of a heap is dark and small things on it hardly show. The light pass gives foam 0.8 dot(N, L) + 0.2 L.y of the sun (sea.js): this is the direction at which it gives as much as such foam has, and it lies between the true one and the light. more: what comes through a thin edge from behind */
vec3 soft(vec3 n, float much, float more) { vec3 L = uLightDir; float d = dot(n, L), want = max((d + 0.30) / 1.69, 0.0) * 0.92 * much + 0.05 + more, k = clamp((want - 0.2 * L.y) / 0.8, -0.95, 0.95); vec3 side = n - L * d; side /= max(length(side), 1e-3); return L * k + side * sqrt(1.0 - k * k); }
void main() {
  vec2 p = vP.xy, in_ = (p - BOX.xy) * BOX.zw; if (min(in_.x, in_.y) < 0.0 || max(in_.x, in_.y) > 1.0) discard;
  vec4 f = vF; float s = p.y - BOX.y, now = uBeat.x, dist = length(vWorld - uCam), px = max(length(dFdx(p)), length(dFdy(p)) * 0.35), far = smoothstep(0.10, 0.75, px), blur = smoothstep(0.03, 1.10, px), N = floor((now - f.x) / PER), thick = vWorld.y - ${SEA} + f.y, A = 1.5 * f.z * uBeat.z; vec2 dir = vP.zw / max(length(vP.zw), 1e-3);
  if (thick < -0.9) discard; DX = dFdx(p); DY = dFdy(p);
  float crumb = smoothstep(0.055, 0.012, px), white = 0.0, heap = 0.0, milk = 0.0, keep = 1.0, glass = 0.0, tone = 1.0, rim = 0.0; vec2 lean = vec2(0.0);
  for (int j = 0; j < uThree; j++) { float n = N + 1.0 - float(j); Wave w = waveAt(n, f, s, now); if (w.t < -4.0) continue; float a = max(w.t, 0.0), on = step(0.0, w.t), much = A * w.k.y, r = roller(w);
    /* what a crest leaves behind: first a closed sheet, then holes open in it, in the end there are threads; where it hits rock the sheet spreads from there */
    vec2 ride = dir * (w.c * 0.42 * (1.0 - exp(-a / 1.2)) * w.b - 0.28 * a), q = p - BOX.xy - ride + 29.0 * vec2(hash12(vec2(n, 3.0)), hash12(vec2(n, 8.0)));
    float left = w.b * on * (0.36 * exp(-a / 1.6) + 0.62 * exp(-a / 6.0) + 0.20 * exp(-a / 20.0)) * (0.34 + 0.80 * vnoise(q / 9.0) + 0.50 * vnoise(q / 2.7 + 11.0)), reach = 1.0 + 7.0 * (1.0 - exp(-a / 2.0)), hit = vSteep * much * smoothstep(0.0, 0.2, w.t) * exp(-max(f.w, 0.0) / reach) * (1.5 * exp(-a / 2.0) + 0.40 * exp(-a / 6.0));
    float film = (1.0 - vSteep) * much * on * smoothstep(6.0, 0.0, f.w) * (0.65 * exp(-a / 3.0) + 0.3 * exp(-a / 9.0)), all = 1.10 * (1.0 - exp(-1.35 * (left + hit + film))) * keep; milk += (left + hit) * keep * exp(-a / 7.0);
    if (all > 0.03) { /* it rides with the water and turns in it */
      q += 1.1 * (vec2(vnoise(q * 0.31 + 0.13 * a), vnoise(q * 0.31 + 30.0 - 0.11 * a)) - 0.5) + 0.30 * (vec2(vnoise(q * 1.3 - 0.21 * a), vnoise(q * 1.3 + 50.0 + 0.17 * a)) - 0.5);
      float old = smoothstep(1.5, 8.0, a); all *= mix(1.0, 1.45 * smoothstep(0.24, 0.80, 0.65 * vnoise(q * vec2(0.085, 0.13) + 5.0 * n) + 0.35 * vnoise(q * 0.34 + 9.0)), old); vec2 c = cover(all, need(q, 1.0, n), blur); c.x *= 0.44 + 0.56 * exp(-a / 7.0);
      if (c.x > white) { white = c.x; heap = c.y; lean = vec2(0.0); tone = 1.0;
        if (c.y > 0.02) { const mat2 M = TILT; mat2 l = mat2(0.42, 0.0, 0.0, 1.0) * ALONG / ${(TILE * 1.15).toFixed(2)}; vec4 u = skin(l * q, l), v = skin(M * q / ${(TILE * 0.9).toFixed(2)} + 0.37, M / ${(TILE * 0.9).toFixed(2)}); vec2 g = u.gb - 0.5; lean = ((FLOW * g.x * 0.42 + vec2(-FLOW.y, FLOW.x) * g.y) * 1.7 + (v.gb - 0.5) * M * 1.5) * ${(2 * STEEP).toFixed(2)} * c.y * (0.55 + 0.75 * exp(-a / 2.5)); tone = 1.0 + 1.3 * (u.r - 0.43) + 1.1 * (v.r - 0.43); if (crumb > 0.01) { vec4 z = skin(M * q / 1.05 + 0.13, M / 1.05); lean += (z.gb - 0.5) * M * ${(2 * STEEP).toFixed(2)} * 2.0 * crumb * c.y; tone += crumb * (1.7 * (z.r - 0.43) + 0.36 * (z.a - 0.5)); } } } }
    /* the heap that rolls in front of it */
    if (r > 0.01) { float k = smoothstep(0.0, 0.60, r), turn = turned(dir), shoal = smoothstep(1.3, 0.4, w.H), fine_ = mix(0.30, 0.85, shoal), low = smoothstep(0.25, 1.3, -w.d / w.L.x), deep_ = 0.0, asks = 0.0; vec2 jog = 0.10 * (vec2(vnoise(p * 1.3 + now * 0.5), vnoise(p * 1.3 + 20.0 - now * 0.4)) - 0.5), fall = vec2(0.0);
      for (int e = 0; e < uThree - 1; e++) { float we = e == 0 ? 1.0 - turn : turn; if (we < 0.02) continue; vec2 axis = e == 0 ? vec2(-FLOW.y, FLOW.x) : FLOW, t = rolled(w, p, axis, now, n) + jog, h = vec2(t.x, (w.d * 1.15 * fine_ + 0.5 * w.k.w) / ${TILE.toFixed(1)} + jog.y + 0.30 * now); mat2 T = mat2(axis.x, -1.15 * dir.x, axis.y, -1.15 * dir.y) / ${TILE.toFixed(1)}, K = mat2(1.0, 0.0, 0.0, fine_) * T; vec4 u = skin(t * 0.62, T * 0.62), v = skin(h * 1.15 + 0.37, K * 1.15), m = netAt(h * vec2(0.9, 0.8), mat2(0.9, 0.0, 0.0, 0.8) * K);
        vec2 g = (u.gb - 0.5) * (1.6 + 1.6 * low) + (v.gb - 0.5) * vec2(2.6, 0.8 + shoal) * (1.0 - 0.5 * low); float b = 1.5 * (u.r - 0.43) * (0.6 + low) + 1.9 * (v.r - 0.43) * (1.0 - 0.6 * low); if (crumb > 0.01) { vec4 z = skin(t * 3.3 + 0.13, T * 3.3); g += (z.gb - 0.5) * 2.8 * crumb; b += crumb * (1.5 * (z.r - 0.43) + 0.30 * (z.a - 0.5)); }
        fall += we * (axis * g.x - dir * g.y); deep_ += we * b; asks += we * (0.75 * m.g + 0.16 * (m.b - 0.5)); }
      vec2 c = cover(r * 1.9 - 0.20, asks, min(blur + 0.45 * smoothstep(0.75, 1.5, -w.d / w.L.x), 1.0)); /* where it tumbles on to the water in front it throws up mist: no edge is sharp there */ white = mix(white, c.x, k); heap = mix(heap, c.y, k); lean = mix(lean, fall * ${(2 * STEEP).toFixed(2)} * c.y, k); tone = mix(tone, 1.0 + 1.4 * deep_, k); rim = (0.20 * exp(-max(-w.d, 0.0) / (0.25 * w.L.x)) + 0.10 * max(deep_, -0.3)) * c.y * k; }
    glass = max(glass, (1.0 - w.b) * smoothstep(0.55, 1.0, hump(w.d / (w.d < 0.0 ? w.L.x : 0.35 * w.L.y))) * smoothstep(0.30, 0.62, w.H / max(f.y, 0.5))); keep *= 1.0 - 0.92 * w.b * smoothstep(-0.25, 0.35, w.t); }
  vec4 m = vForce; float gust = gusty(p, m); m *= mix(vec4(1.0), mix(vec4(0.20, 0.50, 0.80, 0.85), vec4(1.0), smoothstep(2.0, 10.0, f.y)), f.z); vec2 w = lay(p); vec3 r = ruffle(p, w, dist, m); float foam = max(white, foamy(p, horses(p, w, gust) * m.x * 1.2, far));
  /* along the rock it never stops, and the edge of the sheet on the sand is a string of bubbles */
  float ring = vSteep * f.z * smoothstep(2.6, 0.2, f.w + 1.6 * (vnoise(p * 0.55) - 0.5)); if (ring > 0.02) foam = max(foam, cover(ring * 0.55, need(p - BOX.xy + 0.5 * vec2(vnoise(p * 0.6 + uTime * 0.31), vnoise(p * 0.6 + 40.0 - uTime * 0.27)), 1.7, 5.0), blur).x); float lip = (1.0 - vSteep) * step(-0.1, thick) * f.z * step(f.y, 0.35); if (lip > 0.02 && thick < 0.07) foam = max(foam, 0.90 * cover(lip * (0.42 * smoothstep(0.07, 0.015, thick) + 0.75 * smoothstep(0.020, 0.006, thick + 0.012 * (vnoise(p * 3.1) - 0.5))), need(p - BOX.xy, 2.3, 9.0), blur).x);
  vec3 U = normalize(vN); U.y = max(U.y, 0.16); vec2 form = -U.xz / U.y, slope = form + r.xy * (1.0 - 0.8 * white); slope *= min(1.0, 2.6 / max(length(slope), 1e-4)); vec2 bump = form + lean * (1.0 - 0.7 * far); vec3 nw = normalize(vec3(-slope.x, 1.0, -slope.y)), nf = soft(normalize(vec3(-bump.x, 1.0, -bump.y)), tone, rim);
  /* sand and bubbles in it near the shore; a thin sheet shows the sand; light comes through a crest that has not broken, for whoever looks against the sun */
  vec3 view = normalize(vWorld - uCam), body = mix(deep(p), vec3(0.052, 0.086, 0.064), f.z * smoothstep(9.0, 2.0, f.y) * 0.85); body += vec3(0.060, 0.098, 0.086) * sat(milk) * f.z; body = mix(vec3(0.118, 0.096, 0.068), body, smoothstep(0.0, 0.7, thick)); float through = sat(0.55 + 0.9 * dot(normalize(view.xz + 1e-5), normalize(uSunDir.xz + 1e-5))); body += vec3(0.034, 0.110, 0.076) * glass * through * smoothstep(0.55, 0.15, abs(view.y));
  writeG(body, normalize(mix(nw, nf, smoothstep(0.10, 0.70, foam))), sqrt(r.z * 0.5) * 2.0, 0.0, ${FLAG.WATER}.0, sat(foam) * 0.96, 1.0);
}`;
export const breakerMaterial = (at, uniforms) => gMaterial({ name: 'breakers ' + at.name, uniforms: { ...uniforms, uThree: { value: 3 } }, side: THREE.DoubleSide, vert: VERT(at), frag: FRAG(at) });
