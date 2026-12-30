import * as THREE from 'three';
import { COMMON, compiled, Pass } from '../../../engine/common.js';
import { rng, frame, mm, look, norm, cross, add, mul, dot, orth, rotAbout, mix, clamp, hex, len } from './util.js';

// Foliage is built from three nested things, all made from the same modelled leaves:
//   card    one large leaf, or a sprig of small ones, photographed front and back. Drawn close up.
//   shoot   a twig carrying 6 to 30 cards in three dimensions. Close up its cards are drawn one by one; further off those same cards are photographed, with their depth.
//   tuft    several shoots as they sit at the edge of a crown, photographed for the middle distance.
// Because every level shows the same leaves, changing level does not change the look.

// ---- Leaf templates: unit length along +y from the stalk, upper side +z. Attributes: position, normal, (u, v, kind) -------------------------------
function gridMesh(nu, nv, fn, kind = 0, wrap = false) {
  const P = [], N = [], L = [], I = [], at = (i, j) => fn(i / nu, j / nv), e = 1e-3;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, p = at(i, j), a = fn(Math.min(1, u + e), v), b = fn(Math.max(0, u - e), v), c = fn(u, Math.min(1, v + e)), d = fn(u, Math.max(0, v - e)); let n = cross([a[0] - b[0], a[1] - b[1], a[2] - b[2]], [c[0] - d[0], c[1] - d[1], c[2] - d[2]]); if (len(n) < 1e-12) n = [0, 0, 1]; n = norm(n); P.push(p[0], p[1], p[2]); N.push(n[0], n[1], n[2]); L.push(p[3] ?? u * 2 - 1, p[4] ?? v, kind); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; I.push(a, b, d, a, d, c); }
  return { P, N, L, I };
}
// Half width along a blade: a beta curve, so one pair of exponents covers ovate, elliptic, lanceolate and obovate leaves.
const blade = s => { const vm = s.a / (s.a + s.b), k = 1 / (vm ** s.a * (1 - vm) ** s.b); return v => s.W * k * Math.max(0, v) ** s.a * Math.max(0, 1 - v) ** s.b; };
function bladeMesh(s, k, r) {
  const w = blade(s), fold = s.fold * r.r(0.7, 1.3), curl = s.curl * r.r(0.4, 1.6), tw = r.s(s.twist ?? 0.25), wa = s.wave ?? 0, wn = s.waveN ?? 3, ph = r() * 6;
  const arc = v => Math.abs(curl) < 1e-3 ? [v, 0] : [Math.sin(curl * v) / curl, -(1 - Math.cos(curl * v)) / curl];
  return gridMesh(4, s.rows ?? 8, (u, v) => { const x = (u * 2 - 1) * w(v) * 1.02, [y, z] = arc(v), a = tw * v, h = Math.abs(x) * fold + wa * Math.abs(u * 2 - 1) * Math.sin(v * wn * 6.283 + ph + (u < 0.5 ? 1.7 : 0)); return [x * Math.cos(a) - h * Math.sin(a), y, z + x * Math.sin(a) + h * Math.cos(a), u * 2 - 1, v]; });
}
// Lobed leaves: a fan around the stalk. The outline itself is cut in the fragment shader.
function palmMesh(s, k, r) { const cup = s.fold * r.r(0.4, 1.4), droop = s.curl * r.r(0.5, 1.5), tl = r.s(0.12), ph = r() * 6; return gridMesh(24, 5, (u, v) => { const a = (u * 2 - 1) * 2.75, R = v * 1.04, x = Math.sin(a) * R, y = Math.cos(a) * R; return [x, y, -droop * R * R + cup * Math.abs(x) * 0.6 + tl * x + 0.035 * Math.sin(a * 5 + ph) * R, x, y]; }); }
const tubeMesh = () => gridMesh(5, 3, (u, v) => { const a = -u * Math.PI * 2; return [Math.sin(a) * (1 - 0.25 * v), v, Math.cos(a) * (1 - 0.25 * v), u * 2 - 1, v]; }, 1);

const BV = /* glsl */`precision highp float; uniform mat4 projectionMatrix;
in vec3 position; in vec3 normal; in vec3 aL; in vec4 i0; in vec4 i1; in vec4 i2; in vec4 iCell; in vec4 iFrame; in vec4 iVar; in vec4 iDeep;
out vec3 vN; out vec3 vL; out vec2 vQ; flat out vec4 vV; flat out vec3 vS; flat out vec3 vDeep; flat out float vAsp; out float vZ;
void main() { vec4 q = vec4(position, 1.0); vec3 p = vec3(dot(i0, q), dot(i1, q), dot(i2, q)); vN = vec3(dot(i0.xyz, normal), dot(i1.xyz, normal), dot(i2.xyz, normal)); vL = aL; vV = iVar; vS = vec3(iFrame.x, iFrame.z, iFrame.w); vDeep = iDeep.xyz; vAsp = iDeep.w; vZ = p.z;
  vQ = vec2(p.x / (iFrame.x * iDeep.w) + 0.5, p.y / iFrame.x + iFrame.y); gl_Position = vec4((iCell.xy + vQ * iCell.zw) * 2.0 - 1.0, (projectionMatrix * vec4(0.0, 0.0, iFrame.z * p.z / iFrame.x, 1.0)).z, 1.0); }`;
const BF = COMMON + /* glsl */`
layout(location = 0) out vec4 oA; layout(location = 1) out vec4 oB; layout(location = 2) out vec4 oC; in vec3 vN; in vec3 vL; in vec2 vQ; flat in vec4 vV; flat in vec3 vS; flat in vec3 vDeep; flat in float vAsp; in float vZ;
uniform int uType; uniform vec4 uShape, uSerr, uVein, uLobe[5]; uniform vec3 uTop, uBot, uVeinC, uOld, uTwig, uRipe; uniform vec4 uMisc; uniform float uPx;
float hw(float v) { float vm = uShape.y / (uShape.y + uShape.z), k = 1.0 / (pow(vm, uShape.y) * pow(1.0 - vm, uShape.z)); return uShape.x * k * pow(max(v, 0.0), uShape.y) * pow(max(1.0 - v, 0.0), uShape.z); }
// Distance inside a lobed outline (positive inside), with its vein pattern.
float palm(vec2 p, out float vein, out float puck) { float best = -1.0; vein = 0.0; puck = 0.0; for (int i = 0; i < 5; i++) { vec4 l = uLobe[i]; vec2 d = vec2(sin(l.x), cos(l.x)); float s = dot(p, d), t0 = p.x * d.y - p.y * d.x, t = abs(t0), x = s / l.y; if (x < -0.12 || x > 1.0) continue; float pr = x < 0.42 ? mix(0.62, 1.0, sat(x / 0.42)) : pow((1.0 - x) / 0.58, 0.9); float sw = fract(x * l.w + 0.15 + (t0 > 0.0 ? 0.35 : 0.0)); float w = l.z * l.y * pr + uSerr.x * (sw - 0.55) * smoothstep(0.12, 0.4, x) * (1.25 - x) * l.y; float in_ = w - t;
    if (in_ > best) { best = in_; float q = fract((s - t * 0.85) * 6.5 / l.y + 0.3); float sec = smoothstep(0.10, 0.0, abs(q - 0.5)) * smoothstep(0.0, 0.03, t) * (1.0 - x); vein = max(smoothstep(0.016 * (1.3 - x), 0.004, t), sec * 0.45); puck = sin(q * 6.2831853) * smoothstep(0.0, 0.08, t); } } return best; }
void main() {
  if (vQ.x < 0.004 || vQ.y < 0.004 || vQ.x > 0.996 || vQ.y > 0.996) discard;
  bool up = dot(vN, vec3(0.0, 0.0, vS.y)) > 0.0; vec3 n = normalize(vN) * (up ? 1.0 : -1.0); float hue = vV.x, age = vV.y, rnd = vV.w; vec3 c; float tr = uMisc.x, h = 0.0, ao = 1.0;
  if (vL.z > 1.5) { c = mix(uTop, uBot, up ? 0.0 : 0.7); } // plain strip
  else if (vL.z > 0.5) { // twigs and leaf stalks
    float g = vnoise(vec2(vL.x * 3.0, vL.y * 24.0) + rnd * 40.0); c = (vV.z < 0.0 ? mix(uOld, uRipe, -vV.z) : mix(uTwig, uTop * 1.15, vV.z)) * (0.75 + 0.5 * g); /* below 0: stalks of ripe fruit */ tr = 0.0; h = g * 0.0006;
    if (uType == 3) { vec2 q = vec2(vL.x * 2.5, vL.y * uVein.x); q.y += 0.5 * mod(floor(q.x), 2.0); vec2 f = fract(q) - 0.5; float sc = 1.0 - smoothstep(0.1, 0.6, length(f * vec2(1.0, 1.0)) + f.y * 0.5); c = mix(uTop * 0.62, uTop * 1.18, sc) * (0.85 + 0.3 * g); c = mix(c, uOld, step(0.86, rnd) * 0.55 * age); tr = uMisc.x; h = sc * 0.0012; }
  } else {
    float vein = 0.0, puck = 0.0, edge = 1.0, along = vL.y;
    if (uType == 1) { float in_ = palm(vL.xy, vein, puck); if (in_ < 0.0) discard; edge = sat(in_ * 9.0); along = length(vL.xy); }
    else if (uType == 0) { float u = abs(vL.x), saw = fract(vL.y * uSerr.y + 0.4 * (1.0 - u)); if (u > 1.0 - uSerr.x * saw - 0.01) discard; float w = max(hw(vL.y), 1e-3), t = u * w; vein = smoothstep(uVein.w * (1.35 - vL.y), uVein.w * 0.25, t); float q = fract(vL.y * uVein.x - t * uVein.y * uVein.x + (vL.x > 0.0 ? 0.0 : 0.45)); vein = max(vein, smoothstep(0.13, 0.0, abs(q - 0.5)) * 0.42 * (1.0 - u * 0.75)); puck = sin(q * 6.2831853) * u; edge = 1.0 - u; }
    else { vein = smoothstep(0.35, 0.05, abs(vL.x)) * 0.6; edge = 1.0 - abs(vL.x); }
    float m = fbm(vL.xy * 5.0 + rnd * 77.0), m2 = vnoise(vL.xy * 23.0 + rnd * 31.0);
    c = up ? uTop : uBot; c = mix(c, up ? uVeinC : uVeinC * 0.9 + uBot * 0.2, vein * uVein.z * (up ? 1.0 : 1.25)); c *= (0.80 + 0.42 * m) * (0.93 + 0.14 * m2);
    c *= 0.80 + 0.42 * fract(rnd * 7.31 + 0.2); c *= vec3(1.0 + 0.30 * hue, 1.0 + 0.12 * hue, 1.0 - 0.18 * hue); // younger leaves are yellower
    float dry = smoothstep(0.42, 0.95, age * 1.1 + (1.0 - edge) * 0.55 * age + (m - 0.5) * 0.7 * age); c = mix(c, uOld * (0.7 + 0.6 * m), dry * (up ? 0.85 : 0.7)); tr *= (1.0 - 0.45 * vein) * (1.0 - 0.4 * dry);
    h = (up ? -1.0 : 1.0) * (vein * 0.55 + puck * 0.16) * uVein.z * 0.0022;
  }
  // Relief from the height field, in metres across the photograph.
  float px = vS.x * uPx; vec2 g = vec2(dFdx(h) / vAsp, dFdy(h)) / px; g = clamp(g, -0.6, 0.6); vec3 N = normalize(n * vec3(1.0, 1.0, vS.y) - vec3(g, 0.0)); N.z = max(N.z, 0.02);
  float dz = vZ * vS.y; ao = mix(vDeep.z, 1.0, smoothstep(vDeep.x * vS.x, vDeep.y * vS.x, dz)); if (vS.z > 0.5) ao *= mix(0.62, 1.0, smoothstep(0.0, 0.55, vQ.y));
  oA = vec4(sqrt(sat(c)), 1.0); oB = vec4(N.xy * 0.5 + 0.5, tr, ao); float z = sat(dz / vS.x * 0.5 + 0.5) * 255.0; oC = vec4(floor(z) / 255.0, fract(z), 0.0, 1.0);
}`;
// Average four samples into one, and darken leaves where others lie over them: without that a card of many leaves reads as one lobed leaf.
const DOWN = /* glsl */`layout(location = 0) out vec4 oA; layout(location = 1) out vec4 oB; in vec2 vUv; uniform sampler2D tA, tB, tC; uniform vec4 uCell; uniform vec2 uT; uniform vec4 uAo;
float depth(vec2 q) { vec4 c = textureLod(tC, q, 0.0); return c.a < 0.5 ? -1.0 : (c.r * 255.0 + c.g) / 255.0; }
void main() { vec2 q = uCell.xy + vUv * uCell.zw, lo = uCell.xy + uT, hi = uCell.xy + uCell.zw - uT; vec4 a = vec4(0.0), b = vec4(0.0); float z = -1.0; for (int y = 0; y < 2; y++) for (int x = 0; x < 2; x++) { vec2 o = q + (vec2(x, y) - 0.5) * uT; vec4 s = textureLod(tA, o, 0.0); a += s; b += textureLod(tB, o, 0.0); z = max(z, depth(o)); }
  a *= 0.25; b *= 0.25; float occ = 0.0, tot = 0.0; if (z >= 0.0 && uAo.x > 0.0) for (int i = 0; i < 20; i++) { float t = (float(i) + 0.5) / 20.0, an = float(i) * 2.39996 + 0.7; vec2 d = vec2(cos(an), sin(an)) * sqrt(t); float w = 1.0 + 0.7 * d.y, zs = depth(clamp(q + d * uAo.y * uCell.zw, lo, hi)); tot += w; if (zs >= 0.0) occ += w * smoothstep(uAo.z, uAo.z * 5.0, zs - z) * (1.0 - 0.6 * t); }
  float k = 1.0 - uAo.x * clamp(tot > 0.0 ? occ / tot * 1.9 : 0.0, 0.0, 1.0); a.rgb *= sqrt(mix(1.0, k, uAo.w)); b.a *= k; oA = a; oB = b; }`;

// ---- Arrangements --------------------------------------------------------------------------------------------------------------------------------------
// A leaf blade at the end of its stalk. `d` is the direction it points, `n` the way its upper side should face.
export function leafAt(out, p, d, n, L, { stalk = 0.12, hue = 0, age = 0, t = 0, sr = 0.0011, droop = 0.25, green = 0.6 } = {}) {
  const D = norm(d), q = add(p, D, stalk * L), [X, Y, Z] = look(add(D, n, -droop), n);
  if (stalk > 0.02) out.push(stem(p, q, sr, sr * 0.8, green)); out.push({ m: mscaleF(frame(q, X, Y, Z), L), t, v: [hue, age, 0, 0] }); return out;
}
const mscaleF = (m, L) => { const o = m.slice(); for (const i of [0, 1, 2, 4, 5, 6, 8, 9, 10]) o[i] *= L; return o; };
export const stem = (a, b, r, r1 = r, green = 0) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = len(d) || 1e-4, Y = mul(d, 1 / L), X = orth(Y), Z = cross(X, Y); return { m: [X[0] * r, d[0], Z[0] * r, a[0], X[1] * r, d[1], Z[1] * r, a[1], X[2] * r, d[2], Z[2] * r, a[2]], t: -1, v: [0, 0, green, 0] }; };

// A sprig of small leaves on a piece of twig, for one card of size S. kind: 'opp' pairs, 'alt' spiral, 'whorl' crowded at the tip.
export function sprig(r, { S, n = 6, kind = 'alt', L = [0.05, 0.07], ang = [0.7, 1.1], face = 0.8, stalk = 0.1, sr = 0.0012, reach = 0.8, age = 0.06, droop = 0.25, hue = 0.35, base = 0.12 }) {
  const out = [], bend = r.s(0.12) * S, H = S * reach, at = t => [bend * t * t, H * t, r.s(0.004)], axis = t => norm([2 * bend * t / H, 1, 0]); const pts = [0, 0.35, 0.7, 1].map(at); for (let i = 0; i < 3; i++) out.push(stem(pts[i], pts[i + 1], sr * (1.2 - 0.25 * i), sr * (1 - 0.25 * i), 0.25 + 0.2 * i));
  let az = r() * 6.28; for (let i = 0; i < n; i++) {
    const f = n > 1 ? i / (n - 1) : 1, t = kind === 'whorl' ? mix(0.55, 1, Math.sqrt(f)) : mix(base, 1, kind === 'opp' ? Math.floor(i / 2) / Math.max(1, Math.ceil(n / 2) - 1) : f), Y = axis(t), X = orth(Y); if (kind === 'opp') az = (i & 1) ? az + Math.PI : r.s(0.35) + (Math.floor(i / 2) & 1 ? 1.2 : 0.15); else az += kind === 'alt' ? 2.4 : 2.4 + r.s(0.3);
    const last = kind !== 'opp' && i === n - 1, a = last ? r.r(0, 0.3) : r.r(ang[0], ang[1]) * (1.15 - 0.45 * t), side = rotAbout(X, Y, az), d = add(mul(Y, Math.cos(a)), side, Math.sin(a)); d[2] *= 0.75; const nn = norm(add(add(mul(Y, 0.45), [0, 0, 1], face), [r.s(0.62), r.s(0.55), r.s(0.4)]));
    leafAt(out, at(t), d, nn, r.r(L[0], L[1]) * (0.82 + 0.25 * Math.sin(Math.PI * Math.min(1, t + 0.15))), { stalk, hue: r.s(hue) + 0.25 * (t - 0.5), age: r() < age ? r.r(0.55, 1) : r() * 0.25, t: r.i(3), sr: sr * 0.7, droop: droop * r.r(0.2, 1.8) });
  } return out;
}

// A shoot is a list of cards: position, axes, width in metres, photograph number, fold, droop, hue. `strip` cards are lengths of twig that always turn their width to the eye.
const card = (p, y, z, w, v, o = {}) => ({ p, ax: look(y, z), w, v, fold: 0, droop: 0, hue: 0, ao: 1, ...o });
export function shootOf(r, { len: Ls = 0.3, n = 8, w = 0.13, variants = 3, ang = [0.6, 1.05], face = 0.8, arch = 0.1, r0 = 0.0028, tip = 2, start = 0.12, fold = 0, droop = 0, grade = 0.25, spiral = 2.4, segs = 2, flat = 0.85 }) {
  const cards = [], ax = r.s(arch), az_ = r.s(arch * 0.6) - arch * 0.3, at = t => [ax * Ls * t * t, Ls * t, az_ * Ls * t * t], tan = t => norm([2 * ax * t, 1, 2 * az_ * t]);
  for (let i = 0; i < segs; i++) cards.push({ strip: true, a: at(i / segs), b: at((i + 1) / segs), r: r0 * (1 - 0.35 * i / segs), v: 0, hue: 0, ao: 0.8, w: 1, fold: 0, droop: 0 });
  let az = r() * 6.28; for (let i = 0; i < n; i++) {
    const top = i < tip, t = top ? 1 - 0.04 * i : mix(start, 0.96, (i - tip + 0.5) / (n - tip)), Y = tan(t); let y, z; if (top) { const a = i ? r.r(0.25, 0.6) : r.r(0, 0.15), s = rotAbout([1, 0, 0], Y, r() * 6.28); y = norm(add(mul(Y, Math.cos(a)), s, Math.sin(a))); } else { az += spiral + r.s(0.35); const a = r.r(ang[0], ang[1]), s = rotAbout(orth(Y), Y, az); s[2] *= flat; y = norm(add(mul(Y, Math.cos(a)), norm(s), Math.sin(a))); }
    z = norm(add(add([0, 0, face], Y, 0.35), [r.s(0.5), r.s(0.3), r.s(0.5)])); if (top && i === 1) z = norm(add(cross(Y, z), z, 0.3));
    cards.push(card(at(t), y, z, w * (1 - grade * (top ? 0.4 : t * 0.6)) * r.r(0.85, 1.12), r.i(variants), { fold: fold * r.r(0.5, 1.4), droop: droop * r.r(0.3, 1.7), hue: r.s(1), ao: mix(0.72, 1, t) }));
  } return { cards, size: 0 };
}

const VIEW3 = [[1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0], [0, 0, -1, 0, 0, 1, 0, 0, 1, 0, 0, 0], [-1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -1, 0]]; // front, side, back
// One card or length of twig as it sits in a photograph: a 3x4 matrix, then what the shaders need.
function putCard(out, M, c, set, near, cell) {
  let m, e; if (c.strip) { const p = [0, 1, 2].map(i => M[i * 4] * c.a[0] + M[i * 4 + 1] * c.a[1] + M[i * 4 + 2] * c.a[2] + M[i * 4 + 3]), q = [0, 1, 2].map(i => M[i * 4] * c.b[0] + M[i * 4 + 1] * c.b[1] + M[i * 4 + 2] * c.b[2] + M[i * 4 + 3]), d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(d[0], d[1]) || 1e-5, w = c.r * 2; m = [d[1] / l * w, d[0], 0, p[0], -d[0] / l * w, d[1], 0, p[1], 0, d[2], 1, p[2]]; e = [0, 1, 1, 0, 0, (c.ao ?? 1) * 0.85, 1, 0]; }
  else { const s = c.mirror ? -1 : 1, [X, Y, Z] = c.ax; m = mm(M, [X[0] * s, Y[0], Z[0], c.p[0], X[1] * s, Y[1], Z[1], c.p[1], X[2] * s, Y[2], Z[2], c.p[2]]); e = [near + c.v * 2, c.w, set.asp ?? 1, set.y0, c.hue * 0.45, c.ao, c.mirror ? -1 : 0, Math.floor(clamp(c.fold, 0, 0.98) * 64) + clamp(c.droop, 0, 0.98)]; }
  out.push(...m, ...e, ...cell);
}
const FV = /* glsl */`precision highp float; uniform mat4 projectionMatrix;
in vec3 position; in vec4 i0, i1, i2, iC, iH, iCell, iFrame; // card: layer, width, aspect, stalk | hue, occlusion, kind, fold + droop | cell x, y, size, metres across | stalk of the photograph, its aspect
out vec2 vU; out vec3 vN; flat out vec3 vX; flat out vec4 vC; flat out vec4 vH; out float vZ; out vec2 vQ;
void main() { vec2 u = position.xy; bool tw = iH.z > 0.5; float w = iC.y, x = (u.x - 0.5) * iC.z * w, y = (u.y - iC.w) * w, fo = floor(iH.w) / 64.0, dr = fract(iH.w), z = tw ? 0.0 : -dr * w * u.y * u.y - fo * abs(x), zy = -2.0 * dr * u.y, zx = position.z > 0.5 ? 0.0 : -fo * sign(x); vec4 q = vec4(x, y, z, 1.0); vec3 p = vec3(dot(i0, q), dot(i1, q), dot(i2, q)), X = vec3(i0.x, i1.x, i2.x), Y = vec3(i0.y, i1.y, i2.y), Z = vec3(i0.z, i1.z, i2.z);
  vU = u; vN = tw ? vec3(0, 0, 1) : normalize(Z - X * zx - Y * zy); vX = tw ? normalize(vec3(X.xy, 0.0)) : X; vC = iC; vH = iH; vZ = p.z / iCell.w; vQ = vec2(p.x / (iCell.w * iFrame.y) + 0.5, p.y / iCell.w + iFrame.x); gl_Position = vec4((iCell.xy + vQ * iCell.z) * 2.0 - 1.0, (projectionMatrix * vec4(0.0, 0.0, vZ, 1.0)).z, 1.0); }`;
const FF = COMMON + /* glsl */`layout(location = 0) out vec4 oA; layout(location = 1) out vec4 oB; layout(location = 2) out vec4 oC; in vec2 vU; in vec3 vN; flat in vec3 vX; flat in vec4 vC; flat in vec4 vH; in float vZ; in vec2 vQ; uniform sampler2DArray tNearA, tNearB; uniform vec3 uTwig;
void main() { if (vQ.x < 0.004 || vQ.y < 0.004 || vQ.x > 0.996 || vQ.y > 0.996) discard; vec3 c, nn; float ao = vH.y, d = clamp(vZ * 0.75 + 0.5, 0.0, 1.0) * 255.0;
  if (vH.z > 0.5) { float x = vU.x * 2.0 - 1.0; c = mix(uTwig, uTwig * vec3(0.95, 1.25, 0.6), 0.25); nn = normalize(vX * x + vec3(0, 0, sqrt(1.0 - x * x))); }
  else { vec3 N = normalize(vN); bool front = N.z > 0.0; vec3 q = vec3(vU, vC.x + (front ? 0.0 : 1.0)); vec4 a = texture(tNearA, q); if (a.a < 0.5) discard; vec4 m = texture(tNearB, q) / a.a; c = a.rgb / a.a; c *= c; float h = vH.x; c *= vec3(1.0 + 0.26 * h, 1.0 + 0.13 * h, 1.0 - 0.12 * h);
    vec3 T = normalize(vX - N * dot(N, vX)), B = cross(N, T) * (vH.z < -0.5 ? -1.0 : 1.0); if (!front) N = -N; vec2 t = m.xy * 2.0 - 1.0; nn = normalize(T * t.x + B * t.y + N * sqrt(max(0.04, 1.0 - dot(t, t)))); ao *= mix(1.0, m.w, 0.85); }
  oA = vec4(sqrt(sat(c)), 1.0); oB = vec4(nn.xy * 0.5 + 0.5, 0.0, ao); oC = vec4(floor(d) / 255.0, fract(d), 0.0, 1.0); }`;
// 4 x 4 samples to a texel. Depth goes where a single leaf keeps its translucency. In a tuft, shoots also shade the ones behind them.
const FDOWN = /* glsl */`layout(location = 0) out vec4 oA; layout(location = 1) out vec4 oB; uniform sampler2D tA, tB, tC; uniform ivec2 uO; uniform vec2 uAo; // strength, cell in samples
void main() { ivec2 c = ivec2(gl_FragCoord.xy) * 4, p = uO + c; vec4 a = vec4(0.0), b = vec4(0.0); for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) { ivec2 q = p + ivec2(x, y); vec4 s = texelFetch(tA, q, 0); if (s.a < 0.5) continue; vec4 n = texelFetch(tB, q, 0), d = texelFetch(tC, q, 0); a += s; b += vec4(n.xy, (d.r * 255.0 + d.g) / 255.0, n.w); }
  if (uAo.x > 0.0 && a.a > 0.0) { float z = b.z / a.a, occ = 0.0; for (int i = 0; i < 16; i++) { float an = float(i) * 2.39996, r = 0.03 + 0.24 * (float(i) + 0.5) / 16.0; ivec2 o = clamp(c + 2 + ivec2(vec2(cos(an), sin(an)) * r * uAo.y), ivec2(0), ivec2(int(uAo.y) - 1)); vec4 d = texelFetch(tC, uO + o, 0); if (d.a < 0.5) continue; float h = max(0.0, ((d.r * 255.0 + d.g) / 255.0 - z) / 0.75 - 0.01); occ += h * h / (h * h + r * r); } b.w *= 1.0 - uAo.x * occ / 16.0; }
  oA = a / 16.0; oB = b / 16.0; }`;

// ---- Baking ---------------------------------------------------------------------------------------------------------------------------------------------
export class ArrayRT extends THREE.WebGLArrayRenderTarget { constructor(s, layers, { wrap = THREE.ClampToEdgeWrapping, aniso = 4 } = {}) { const o = { count: 2, type: THREE.UnsignedByteType, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, depthBuffer: false, colorSpace: THREE.NoColorSpace, anisotropy: aniso, wrapS: wrap, wrapT: wrap }; super(s, s, layers, o); this.textures[1] = new THREE.DataArrayTexture(null, s, s, layers); this._setTextureOptions(o); for (const t of this.textures) { t.isRenderTargetTexture = true; t.renderTarget = this; } } }
const NS = 256, FS = 128, ATLAS = 2048, TUFT_AO = 2.0;
const SHAPES = { blade: 0, palm: 1, needle: 2, cord: 3 };

// specs: { name: { leaf, cards(r) -> [{ S, leaves }], shoots(r) -> [...] , tuft } }. Returns textures and, per species, where its photographs are.
export async function bakeLeaves(engine, specs) {
  const r = engine.r, gl = r.getContext(), names = Object.keys(specs), out = {}, jobsN = [], jobsF = []; let ln = 0, lf = 0;
  for (const [si, name] of names.entries()) {
    const s = specs[name], R = rng(1000 + si * 17), sets = s.cards(R).map(c => ({ y0: 0.02, ...c })), shoots = s.shoots(R, sets), o = out[name] = { near: ln, far: lf, nv: sets.length, shoots, sets, spec: s, id: si };
    for (const c of sets) for (const side of [1, -1]) jobsN.push({ s, ao: c.leaves.length < 7 ? [0.4, 0.05, 0.006, 0.5] : [0.92, 0.10, 0.005, 0.85], side, S: c.S, y0: c.y0, leaves: c.leaves, layer: ln++, asp: c.asp ?? 1, deep: c.deep ?? [-0.12, 0.06, 0.7] });
    for (const sh of shoots) { let w = 0, h = 0, lo = 0; for (const c of sh.cards) { const e = c.strip ? c.b : add(c.p, c.ax[1], c.w), hw = c.strip ? 0.01 : c.w * 0.5 * (sets[c.v].asp ?? 1) * 0.85; w = Math.max(w, Math.abs(e[0]) + hw, Math.abs(e[2]) + hw); h = Math.max(h, e[1] + (c.strip ? 0 : hw * 0.4)); lo = Math.min(lo, e[1] - (c.strip ? 0 : hw)); } const S = sh.size = sh.S ?? h * 1.06 * 1.02; sh.y0 ??= 0.04; sh.asp = sh.S ? 1 : Math.min(1.25, w * 2.04 / S); for (const V of VIEW3) jobsF.push({ s, o, S, y0: sh.y0, asp: sh.asp, layer: lf++, parts: [[V, sh]] }); }
    // Tufts: a few whole shoots seen from outside the crown. Upper sides face the sky and a little outwards, as they do on the tree.
    const tuft = s.tuft ?? {}, T = tuft.S ?? 0.95, nT = tuft.variants ?? 2; o.tuft = lf; o.tuftS = T; o.tuftN = nT;
    for (let k = 0; k < nT; k++) { const L = [], m = tuft.n ?? 7; for (let i = 0; i < m; i++) { const a = i * 2.4 + R.s(0.4), q = Math.sqrt((i + 0.5) / m), sh = shoots[R.i(shoots.length)], c = [Math.cos(a) * q * T * 0.27, Math.sin(a) * q * T * 0.27, -q * q * T * 0.16 + R.s(0.05) * T]; const d = norm([Math.cos(a) * (0.35 + q) + R.s(0.35), Math.sin(a) * (0.35 + q) + (tuft.up ?? 0.45) + R.s(0.35), 0.55 + R.s(0.3)]), [X, Y, Z] = look(d, norm([Math.cos(a) * q * 0.4 + R.s(0.4), 1 + R.s(0.2), 0.2 + R.s(0.4)])); L.push([frame(add(c, d, -sh.size * 0.45), X, Y, Z), sh]); } for (const V of VIEW3) jobsF.push({ s, o, S: T, y0: 0.5, asp: 1, layer: lf++, parts: L.map(([M, sh]) => [mm(V, M), sh]) }); }
  }
  const near = new ArrayRT(NS, ln), far = new ArrayRT(FS, lf), sheet = new THREE.WebGLRenderTarget(ATLAS, ATLAS, { count: 3, type: THREE.UnsignedByteType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, depthBuffer: true, colorSpace: THREE.NoColorSpace }); sheet.textures[2].minFilter = sheet.textures[2].magFilter = THREE.NearestFilter;
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -3, 3), U = { uType: { value: 0 }, uShape: { value: new THREE.Vector4() }, uSerr: { value: new THREE.Vector4() }, uVein: { value: new THREE.Vector4() }, uLobe: { value: Array.from({ length: 5 }, () => new THREE.Vector4()) }, uTop: { value: new THREE.Vector3() }, uBot: { value: new THREE.Vector3() }, uVeinC: { value: new THREE.Vector3() }, uOld: { value: new THREE.Vector3() }, uTwig: { value: new THREE.Vector3() }, uRipe: { value: new THREE.Vector3() }, uMisc: { value: new THREE.Vector4() }, uPx: { value: 0 } };
  const mat = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: BV, fragmentShader: BF, uniforms: U, side: THREE.DoubleSide, name: 'leaf-photo' }), down = new Pass(DOWN, { tA: { value: sheet.textures[0] }, tB: { value: sheet.textures[1] }, tC: { value: sheet.textures[2] }, uAo: { value: new THREE.Vector4() }, uCell: { value: new THREE.Vector4() }, uT: { value: new THREE.Vector2() } }, { name: 'leaf-down' });
  const UF = { tNearA: { value: near.textures[0] }, tNearB: { value: near.textures[1] }, uTwig: { value: new THREE.Vector3() } }, fm = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: FV, fragmentShader: FF, uniforms: UF, side: THREE.DoubleSide, name: 'shoot-photo' }), fd = new Pass(FDOWN, { tA: { value: sheet.textures[0] }, tB: { value: sheet.textures[1] }, tC: { value: sheet.textures[2] }, uO: { value: new THREE.Vector2() }, uAo: { value: new THREE.Vector2() } }, { name: 'shoot-down' }); await compiled(r, mat, down, fm, fd);
  const oldC = r.getClearColor(new THREE.Color()), oldA = r.getClearAlpha(), oldAuto = r.autoClear, junk = []; r.autoClear = false; r.setClearColor(0, 0);
  const templ = new Map(), geoOf = (s, t) => { const key = s.leaf.key ?? s.leaf; let e = templ.get(key); if (!e) { const R = rng(5 + templ.size), mk = s.leaf.type === 'palm' ? palmMesh : bladeMesh; templ.set(key, e = [0, 1, 2].map(k => mk(s.leaf, k, R))); } return t < 0 ? tube : e[t % 3]; }, tube = tubeMesh();
  const run = (jobs, dst, size) => {
    const cell = size * 2, per = Math.floor(ATLAS / cell), cap = per * per;
    for (let b = 0; b < jobs.length; b += cap) {
      const part = jobs.slice(b, b + cap), scene = new THREE.Scene(), groups = new Map();
      part.forEach((j, k) => { const cx = (k % per) / per, cy = Math.floor(k / per) / per; for (const l of j.leaves) { const g = l.t < 0 ? -1 : l.t % 3, key = names.length * (g + 1) + out[Object.keys(specs).find(n => specs[n] === j.s)].id; let e = groups.get(key); if (!e) groups.set(key, e = { s: j.s, g, d: [] }); const m = j.rot ? mm(j.rot, l.m) : l.m; e.d.push(...m, cx, cy, 1 / per, 1 / per, j.S, j.y0, j.side, j.shootShade ?? 0, l.v[0], l.v[1], l.v[2], ((e.d.length / 28) * 0.618033) % 1, ...j.deep, j.asp); } });
      for (const e of groups.values()) {
        const t = geoOf(e.s, e.g), g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(t.P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(t.N), 3)); g.setAttribute('aL', new THREE.BufferAttribute(new Float32Array(t.L), 3)); g.setIndex(t.I); const ib = new THREE.InstancedInterleavedBuffer(new Float32Array(e.d), 28); ['i0', 'i1', 'i2', 'iCell', 'iFrame', 'iVar', 'iDeep'].forEach((n, i) => g.setAttribute(n, new THREE.InterleavedBufferAttribute(ib, 4, i * 4))); g.instanceCount = e.d.length / 28; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
        const o = new THREE.Mesh(g, mat); o.frustumCulled = false; const L = e.s.leaf; o.onBeforeRender = () => { const c = (u, h) => u.value.set(...hex(h)); U.uType.value = SHAPES[L.type]; U.uShape.value.set(L.W ?? 0.3, L.a ?? 0.7, L.b ?? 0.8, 0); U.uSerr.value.set(...(L.serr ?? [0, 1]), 0, 0); U.uVein.value.set(...(L.vein ?? [7, 0.9, 0.35, 0.012])); (L.lobes ?? []).forEach((l, i) => U.uLobe.value[i].set(...l)); c(U.uTop, L.top); c(U.uBot, L.bot); c(U.uVeinC, L.veinC ?? L.bot); c(U.uOld, L.old ?? '#7a6236'); c(U.uTwig, L.twig ?? '#5a4c3a'); c(U.uRipe, L.ripe ?? L.twig ?? '#5a4c3a'); U.uMisc.value.set(L.trans ?? 0.6, 0, 0, 0); U.uPx.value = 1 / cell; mat.uniformsNeedUpdate = true; };
        scene.add(o); junk.push(g);
      }
      r.setRenderTarget(sheet); r.clear(true, true, false); r.render(scene, cam); down.uniforms.uT.value.set(1 / ATLAS, 1 / ATLAS); part.forEach((j, k) => { down.uniforms.uCell.value.set((k % per) / per, Math.floor(k / per) / per, 1 / per, 1 / per); down.uniforms.uAo.value.set(...j.ao); down.render(r, dst, j.layer); });
    }
  };
  run(jobsN, near, NS);
  const mips = rt => { for (const t of rt.textures) { r.state.bindTexture(gl.TEXTURE_2D_ARRAY, r.properties.get(t).__webglTexture); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); } r.state.unbindTexture(); }; mips(near);
  { const cell = FS * 4, per = ATLAS / cell, cap = per * per, quad = new Float32Array([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0, 0.5, 0.5, 1]), idx = [0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4];
    for (let b = 0; b < jobsF.length; b += cap) { const part = jobsF.slice(b, b + cap), scene = new THREE.Scene(), groups = new Map(); part.forEach((j, k) => { let d = groups.get(j.s); if (!d) groups.set(j.s, d = []); const cx = [(k % per) / per, Math.floor(k / per) / per, 1 / per, j.S, j.y0, j.asp, 0, 0]; for (const [M, sh] of j.parts) for (const c of sh.cards) putCard(d, M, c, c.strip ? null : j.o.sets[c.v], j.o.near, cx); });
      for (const [sp, d] of groups) { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(quad, 3)); g.setIndex(idx); const ib = new THREE.InstancedInterleavedBuffer(new Float32Array(d), 28); ['i0', 'i1', 'i2', 'iC', 'iH', 'iCell', 'iFrame'].forEach((n, i) => g.setAttribute(n, new THREE.InterleavedBufferAttribute(ib, 4, i * 4))); g.instanceCount = d.length / 28; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); const o = new THREE.Mesh(g, fm); o.frustumCulled = false; o.onBeforeRender = () => { UF.uTwig.value.set(...hex(sp.leaf.twig ?? '#5a4c3a')); fm.uniformsNeedUpdate = true; }; scene.add(o); junk.push(g); }
      r.setRenderTarget(sheet); r.clear(true, true, false); r.render(scene, cam); part.forEach((j, k) => { fd.uniforms.uO.value.set((k % per) * cell, Math.floor(k / per) * cell); fd.uniforms.uAo.value.set(j.parts.length > 1 ? TUFT_AO : 0, cell); fd.render(r, far, j.layer); }); } fm.dispose(); }
  mips(far); r.setRenderTarget(null); r.setClearColor(oldC, oldA); r.autoClear = oldAuto;
  for (const g of junk) g.dispose(); mat.dispose(); sheet.dispose();
  for (const p of [down, fd]) { p.material.dispose(); Pass.all.delete(p); }
  return { species: out, near, far, layers: [ln, lf] };
}
