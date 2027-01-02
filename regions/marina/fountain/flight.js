// How the water of a fountain's jet flies. Every drop follows one formula from its second at the nozzle until it hits the water; nothing is remembered from picture to picture. So any moment can be drawn at once, in any order, and twice the same.
// The stream: whatever leaves the mouth in the same hundredth of a second and close together has nearly the same push, so it goes up as a strand, a sheet or a clot, and the swing of the pressure (a few times a second, one or two parts in a hundred) lets fast water catch up with slow: that is where the knobs of the crown and the lumps in the falling veil come from.
// The air: while it is part of the stream a drop hardly feels it. Once loose, it is slowed down and carried along, a small one soon, a large one late: tau, its speed of fall through g. The wind is a few swings on top of a steady breeze, and for those the way of a drop can be written down.
export const ROUND = 2.56, LONG = 256, STRAND = 24; // seconds after which a place in the crowd throws its next drop; after which the clock of the jet starts over without a seam (a hundred rounds); drops to a strand

export const FLIGHT = /* glsl */`
uniform vec4 uJetNow; // seconds (0 to ${LONG}), how long the shutter is open, share of the drops that are drawn, how many strands there are
uniform vec4 uJetGo; // speed at the mouth, its radius, its height above the water, how wide the stream opens (1: as measured at the Palace of Fine Arts)
uniform vec4 uJetAir; // where the wind blows (x, z), its steady speed, unused
uniform vec4 uJetGust[5]; // swings of the wind: along it and across it in metres a second, angular speed, phase
uniform vec4 uJetFoot; // where the water comes down, from the mouth (x, z); radius of the boil; how wild it is there
const float GR = 9.81;
uvec3 stirred(uvec3 v) { v = v * 1664525u + 1013904223u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; v ^= v >> 16u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; return v; }
vec3 lot(uint a, uint b, uint c) { return vec3(stirred(uvec3(a, b, c)) >> 8u) / 16777216.0; }
// Chance that runs on smoothly, f knots a second (times ${LONG} a whole number), -1 to 1
vec3 sway(float t, float f, uint s) { float x = (t + ${LONG}.0) * f, i = floor(x), w = x - i; int n = int(${LONG}.0 * f + 0.5), k = int(i); w = w * w * w * (w * (w * 6.0 - 15.0) + 10.0); return mix(lot(uint(k % n), s, 11u), lot(uint((k + 1) % n), s, 11u), w) * 2.0 - 1.0; }
vec2 level(vec2 a) { return uJetAir.xy * a.x + vec2(-uJetAir.y, uJetAir.x) * a.y; }
// The wind as somebody feels it who needs tau seconds to follow: at second s, and the way it has carried him from s to t had he followed it all along
void air(float s, float t, float tau, out vec2 at, out vec2 way) { at = vec2(uJetAir.z, 0.0); way = at * (t - s); for (int i = 0; i < 5; i++) { vec4 g = uJetGust[i]; float q = g.z * tau, m = inversesqrt(1.0 + q * q), p = g.w - atan(q), a = g.z * s + p; at += g.xy * (m * sin(a)); way += g.xy * (m / g.z * (cos(a) - cos(g.z * t + p))); } at = level(at); way = level(way); }
// The push at the mouth at second t. r: place in the mouth, 0 middle to 1 edge, and which way from the middle; part: neighbours that go together. xz: sideways, y: up
vec3 push(float t, float r, vec2 way, uint part) {
  vec3 a = sway(t, 2.5, 1u), b = sway(t, 7.0, 2u), c = part > 0u ? sway(t, 19.0, 2u + part) : vec3(0.0); float V = uJetGo.x, w = uJetGo.w;
  vec2 s = (a.yz * 0.0065 + b.yz * 0.0055 + c.yz * 0.0115 * w + way * (r * 0.0125 * w * (1.0 + 0.6 * b.x))) * V; return vec3(s.x, V * (1.0 + 0.014 * a.x + 0.013 * b.x + 0.011 * c.x - 0.050 * r * r), s.y); }
// Middle of the stream at age a, in metres from the mouth's foot on the water; v: its speed
vec3 stream(float a, out vec3 v) { float t = uJetNow.x - a; v = push(t, 0.0, vec2(0.0), 0u); vec2 w, q; air(t, t + 0.01, 0.6, w, q); vec3 p = v * a; p.xz += w * (0.055 * a * a); p.y += uJetGo.z - 0.5 * GR * a * a; v.y -= GR * a; v.xz += w * (0.11 * a); return p; }

const float CLOT = 0.17, BEAD = 0.53; // shares: clots and large drops; those and middling ones; the rest is fine
struct Drop { vec3 p, v; float big, age, tau, crowd, luck; bool there; };
// The flight of a loose drop: p, v at its beginning, dt seconds later. s: when it began
void loose(inout vec3 p, inout vec3 v, float s, float dt, float tau) { vec2 w, way; air(s, s + dt, tau, w, way); float e = exp(-dt / tau), k = tau * (1.0 - e), f = GR * tau; p.xz += way + (v.xz - w) * k; p.y += (v.y + f) * k - f * dt; v.xz = w + (v.xz - w) * e; v.y = (v.y + f) * e - f; }
// Drop number i as it is now
Drop dropOf(int i) {
  Drop d = Drop(vec3(0.0), vec3(0.0), 0.0, 0.0, 1.0, 0.0, 0.0, false); int s = i / ${STRAND}, k = i - s * ${STRAND}; float u = fract(float(s) * 0.61803399), q = uJetNow.x / ${ROUND} + u, c = floor(q); uint S = uint(s), C = uint(int(c) % ${Math.round(LONG / ROUND)}); vec3 h = lot(S, C, 1u), g = lot(S, C, 2u), m = lot(S, C, 3u), e = lot(uint(i), C, 4u), n = lot(uint(i), C, 5u);
  float kind = h.y; d.age = (q - c) * ${ROUND} - (kind < CLOT ? mix(0.003, 0.016, h.x) : kind < BEAD ? mix(0.006, 0.055, h.x * h.x) : mix(0.010, 0.090, h.x)) * (float(k) + e.x) / ${STRAND}.0; d.there = d.age > 0.0; if (!d.there) return d;
  float born = uJetNow.x - d.age, turn = (g.x + (e.y - 0.5) * 0.05) * 6.2831853, r = sqrt(g.y) * 0.94 + (e.z - 0.5) * 0.10; vec2 way = vec2(cos(turn), sin(turn)); vec3 v = push(born, r, way, 1u + uint(g.x * 5.0)); v += (n - 0.5) * uJetGo.x * (kind < CLOT ? 0.0022 : kind < BEAD ? 0.0045 : 0.0100);
  // Three kinds: clots and large drops that stay together until the crown; middling ones; fine ones that the air peels off on the way up
  float dice = sqrt(-2.0 * log(max(m.x * 0.5 + e.y * 0.5, 1e-4))) * cos(6.2831853 * n.x), top = v.y / GR, off; d.luck = n.z;
  if (kind < CLOT) { d.big = 0.0090 * exp(0.38 * dice); d.tau = 1.05 + 0.5 * m.y; off = top * (0.90 + 0.20 * m.z); d.crowd = 1.0; } else if (kind < BEAD) { d.big = 0.0045 * exp(0.30 * dice); d.tau = 0.62 + 0.35 * m.y; off = top * (0.74 + 0.34 * m.z); d.crowd = 0.6; } else { d.big = 0.0023 * exp(0.38 * dice) * smoothstep(2.52, 1.9, d.age); d.tau = 0.10 + 0.42 * m.y * m.y; off = top * mix(0.10, 1.0, sqrt(m.z)); d.crowd = 0.15; } // the finest hang in the air and drift off as a veil
  vec3 p = vec3(way.x * r * uJetGo.y, uJetGo.z, way.y * r * uJetGo.y); float a = min(d.age, off); vec2 w, q2; air(born, born + 0.01, 0.6, w, q2); p += v * a; p.xz += w * (0.055 * a * a); p.y -= 0.5 * GR * a * a; v.y -= GR * a; v.xz += w * (0.11 * a);
  if (d.age > off) { // what rises meets what falls and pushes it aside
    vec2 aside = way * (0.03 + 0.36 * m.y * m.y) * uJetGo.w + (g.zx - 0.5) * 0.14 + (n.xy - 0.5) * (kind < CLOT ? 0.02 : kind < BEAD ? 0.06 : 0.16); v.xz += aside; v.y += (g.y - 0.5) * 0.22 + (n.z - 0.5) * (kind < CLOT ? 0.03 : 0.14); vec3 p0 = p, v0 = v; float dt = d.age - off; loose(p, v, born + off, dt, d.tau);
  }
  d.p = p; d.v = v; d.there = p.y > 0.0; return d; }
// Splash number j: where the falling water strikes, it throws up water again, a dozen drops to a spike or a little crown. The place wanders with the wind, as the falling water does
Drop splashOf(int j) {
  Drop d = Drop(vec3(0.0), vec3(0.0), 0.0, 0.0, 1.0, 0.3, 0.0, false); int s = j / 12; float u = fract(float(s) * 0.61803399 + 0.37), q = uJetNow.x * 2.0 + u, c = floor(q); uint S = uint(s) + 70000u, C = uint(int(c) & 511); vec3 h = lot(S, C, 61u), g = lot(S, C, 62u), e = lot(uint(j), C, 63u), n = lot(uint(j), C, 64u); d.age = (q - c) * 0.5 - 0.035 * e.x * g.z; if (d.age < 0.0) return d;
  vec2 w, way; float born = uJetNow.x - d.age; air(born - 1.0, born, 1.1, w, way); float a = h.y * 6.2831853, r = uJetFoot.z * 0.46 * sqrt(-log(1.0 - 0.99 * h.x)), b = a + (g.x - 0.5) * 2.6 + (e.y - 0.5) * 1.5, hard = (0.45 + 2.05 * h.z * h.z * h.z) * (0.72 + 0.56 * e.z), side = (0.10 + 0.62 * g.y) * (0.5 + 0.9 * n.y); vec2 at = way * 0.55 + vec2(cos(a), sin(a)) * r + (n.xz - 0.5) * 0.03;
  d.v = vec3(cos(b) * side, hard, sin(b) * side); d.p = vec3(at.x, 0.015, at.y) + d.v * d.age; d.p.y -= 0.5 * GR * d.age * d.age; d.v.y -= GR * d.age; d.big = mix(0.0013, 0.0060, n.x * n.x * n.x) * uJetFoot.w; d.luck = e.x; d.there = d.p.y > 0.0; return d; }
`;

// What a fountain needs to know: how high its jet rises above the water, the radius of its mouth and the mouth's height above the water, how wide it opens, and the breeze there.
export function numbers({ up, mouth = 0.029, at = 0.33, wide = 1, wind = [0.93, -0.367], breeze = 0.40, gusts = GUSTS, foot = 1.0, wild = 1 }) {
  const l = Math.hypot(...wind), turn = 2 * Math.PI / LONG; return { go: [Math.sqrt(2 * 9.81 * (up - at)) * 1.012, mouth, at, wide], air: [wind[0] / l, wind[1] / l, breeze, 0], gusts: gusts.map(([a, b, n, peak]) => [a, b, n * turn, Math.PI / 2 - n * turn * peak]), foot: [wind[0] / l * breeze * 0.6, wind[1] / l * breeze * 0.6, foot, wild] };
}
// Swings of the breeze: along and across in metres a second, how often in ${LONG} seconds, the second at which each is strongest. They all meet at second 233.8 of the jet's clock, and about half a second later the veil hangs farthest to the side. A film of one take begins at 232 of it (CLOCK in src/app/film/plan.js), so its gust is seen at second 2.375 of the film: the strong beat of the shot (test.mjs watches over it).
export const GUSTS = [[0.14, 0.05, 19, 234.0], [0.20, -0.08, 47, 233.9], [0.26, 0.10, 83, 233.8], [0.22, -0.07, 131, 233.72], [0.12, 0.05, 211, 233.72]];
