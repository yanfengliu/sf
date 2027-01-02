// How a ray runs down the tree (tree.js), and the numbers that say where it goes. Code for fragment shaders.
// Two trees lie in the same two textures: what stands still begins at node 0, what moves at node uMoves (-1: nothing moves). Places count from uAt, the middle of the shot: near zero 32 bits are fine enough.
// A triangle: a corner and the share of rays it lets through | edge, its number in the table of colours | edge, spare.
export const NODE_ROW = 1024, TRI_ROW = 2048; // a texture may be 16384 wide and high, on a processor 8192
export const TRACE = /* glsl */`
uniform highp usampler2D tNode; uniform highp sampler2D tTri; uniform int uMoves; uniform vec3 uAt;
uint few(uint v) { v -= (v >> 1) & 0x55u; v = (v & 0x33u) + ((v >> 2) & 0x33u); return (v + (v >> 4)) & 0x0Fu; }
uint top(uint v) { return (floatBitsToUint(float(v & ~(v >> 1))) >> 23) - 127u; } // the highest bit that is set
vec4 bytes(uint v) { return vec4(uvec4(v, v >> 8, v >> 16, v >> 24) & 255u); }
uint four(uint what, uint lx, uint ly, uint lz, uint hx, uint hy, uint hz, vec3 s, vec3 f, float far, uint inv) {
  vec4 ax = bytes(lx) * s.x + f.x, bx = bytes(hx) * s.x + f.x, ay = bytes(ly) * s.y + f.y, by = bytes(hy) * s.y + f.y, az = bytes(lz) * s.z + f.z, bz = bytes(hz) * s.z + f.z;
  vec4 lo = max(max(min(ax, bx), min(ay, by)), max(min(az, bz), vec4(0.0))), hi = min(min(max(ax, bx), max(ay, by)), min(max(az, bz), vec4(far))) * 1.000001;
  uvec4 m = uvec4(what, what >> 8, what >> 16, what >> 24) & 255u, node = (m & (m << 1)) & 16u, h = ((m >> 5) << ((m ^ (inv * (node >> 4))) & 31u)) * uvec4(lessThanEqual(lo, hi)); return h.x | h.y | h.z | h.w; }
struct Hit { float t; int tri; vec2 uv; vec3 n; float id; float seen; }; // tri < 0: nothing. n: across the triangle, towards where the ray came from, length one. seen: how many nodes were looked at
// any: the first thing in the way will do. luck: 0 to 1, for leaves and nets that let a share through; below 0, for rays to the sun, leaves do not count at all, for the shadow maps know them better: their share is above 0, that of nets and railings below.
Hit run(vec3 o, vec3 d, float far, bool any, float luck) {
  Hit h; h.t = far; h.tri = -1; h.uv = vec2(0.0); h.n = -d; h.id = 0.0; h.seen = 0.0;
  vec3 D = 1.0 / mix(d, vec3(1e-9), lessThan(abs(d), vec3(1e-9))); uint inv = 7u - ((D.x < 0.0 ? 1u : 0u) | (D.y < 0.0 ? 2u : 0u) | (D.z < 0.0 ? 4u : 0u));
  uvec2 wait[20]; int n = 0; uvec2 g = uvec2(0u, 0x80000000u); if (uMoves >= 0) { wait[0] = uvec2(uint(uMoves), 0x80000000u); n = 1; }
  for (int i = 0; i < 600; i++) {
    uint t = 0u, first = 0u;
    if (g.y > 0x00FFFFFFu) {
      uint b = top(g.y & 0xFF000000u), rest = g.y & ~(1u << b); if (rest > 0x00FFFFFFu) { wait[n] = uvec2(g.x, rest); n++; }
      int at = int(g.x + few(g.y & 255u & ((1u << ((b - 24u) ^ inv)) - 1u))); ivec2 p = ivec2((at & ${NODE_ROW - 1}) * 5, at / ${NODE_ROW}); h.seen += 1.0;
      uvec4 A = texelFetch(tNode, p, 0), B = texelFetch(tNode, p + ivec2(1, 0), 0), X = texelFetch(tNode, p + ivec2(2, 0), 0), Y = texelFetch(tNode, p + ivec2(3, 0), 0), Z = texelFetch(tNode, p + ivec2(4, 0), 0);
      vec3 s = uintBitsToFloat((uvec3(A.w, A.w >> 8, A.w >> 16) & 255u) << 23) * D, f = (uintBitsToFloat(A.xyz) - o) * D;
      uint hits = four(B.z, X.x, X.z, Y.x, Y.z, Z.x, Z.z, s, f, h.t, inv) | four(B.w, X.y, X.w, Y.y, Y.w, Z.y, Z.w, s, f, h.t, inv);
      g = uvec2(B.x, (hits & 0xFF000000u) | (A.w >> 24)); t = hits & 0x00FFFFFFu; first = B.y;
    }
    for (int k = 0; k < 24 && t != 0u; k++) {
      uint c = top(t); t &= ~(1u << c); int j = int(first + c); ivec2 w = ivec2((j & ${TRI_ROW - 1}) * 3, j / ${TRI_ROW}); vec4 a = texelFetch(tTri, w, 0), e = texelFetch(tTri, w + ivec2(1, 0), 0), v = texelFetch(tTri, w + ivec2(2, 0), 0);
      vec3 P = cross(d, v.xyz), S = o - a.xyz, Q = cross(S, e.xyz); float det = 1.0 / dot(e.xyz, P), x = dot(S, P) * det, y = dot(d, Q) * det, l = dot(v.xyz, Q) * det;
      if (x >= 0.0 && y >= 0.0 && x + y <= 1.0 && l > 0.0 && l < h.t) { if (a.w != 0.0 && (luck < 0.0 && a.w > 0.0 || fract(abs(luck) + float(j & 1023) * 0.618034) < abs(a.w))) continue; h.t = l; h.tri = j; h.uv = vec2(x, y); h.n = cross(e.xyz, v.xyz); h.id = e.w; if (any) break; }
    }
    if (any && h.tri >= 0) break; if (g.y <= 0x00FFFFFFu) { if (n == 0) break; n--; g = wait[n]; }
  }
  if (h.tri >= 0) { h.n = normalize(h.n); if (dot(h.n, d) > 0.0) h.n = -h.n; } return h; }
`;

// Numbers that are spread well over the moments of a picture and over neighbouring pixels at once: a Sobol sequence handed out along a curve that fills the picture (Ahmed and Wonka 2020), shuffled after Owen (Laine and Karras 2011). Any block of 2 x 2, 4 x 4 ... pixels has rays that go evenly into all directions, so a little smoothing takes the grain away.
// uDraw: moment, a number that changes what is drawn (0: every picture draws the same), how many moments a picture has, rounded up to a power of two.
export const LUCK = /* glsl */`
uniform ivec3 uDraw;
uint turned(uint x) { x = (x << 16) | (x >> 16); x = ((x & 0x00FF00FFu) << 8) | ((x & 0xFF00FF00u) >> 8); x = ((x & 0x0F0F0F0Fu) << 4) | ((x & 0xF0F0F0F0u) >> 4); x = ((x & 0x33333333u) << 2) | ((x & 0xCCCCCCCCu) >> 2); return ((x & 0x55555555u) << 1) | ((x & 0xAAAAAAAAu) >> 1); }
uint mixed(uint x, uint s) { x ^= x * 0x3d20adeau; x += s; x *= (s >> 16) | 1u; x ^= x * 0x05526c56u; x ^= x * 0x53a22864u; return x; } // Owen's shuffle for numbers whose bits stand in reverse order
uint second(uint v) { v ^= v << 16; v ^= (v & 0x00FF00FFu) << 8; v ^= (v & 0x0F0F0F0Fu) << 4; v ^= (v & 0x33333333u) << 2; v ^= (v & 0x55555555u) << 1; return v; } // from the first number of Sobol to the second
uint spread(uint x) { x &= 0xFFFFu; x = (x | (x << 8)) & 0x00FF00FFu; x = (x | (x << 4)) & 0x0F0F0F0Fu; x = (x | (x << 2)) & 0x33333333u; return (x | (x << 1)) & 0x55555555u; }
uint salt(uint a) { a = a * 747796405u + 2891336453u; a = ((a >> ((a >> 28) + 4u)) ^ a) * 277803737u; return (a >> 22) ^ a; }
// Two numbers from 0 to 1 for pixel p. k: which throw of the dice, of per throws a moment; what: for what (numbers for different things know nothing of each other).
vec2 dice(ivec2 p, int k, int per, int what) {
  uint s = salt(uint(what) * 7919u + uint(uDraw.y)), i = (spread(uint(p.x)) | (spread(uint(p.y)) << 1)) * uint(uDraw.z * per) + uint(uDraw.x * per + k);
  i = mixed(turned(i), s); // which place of the sequence this pixel takes, block by block; its bits in reverse order are the first number
  return vec2(turned(mixed(turned(i), salt(s + 1u))) >> 8, turned(mixed(turned(second(i)), salt(s + 2u))) >> 8) / 16777216.0; }
mat3 upon(vec3 n) { float s = n.z >= 0.0 ? 1.0 : -1.0, a = -1.0 / (s + n.z), b = n.x * n.y * a; return mat3(vec3(1.0 + s * n.x * n.x * a, s * b, -s * n.x), vec3(b, s + n.y * n.y * a, -n.y), n); }
vec2 disc(vec2 u) { u = u * 2.0 - 1.0; if (u.x == 0.0 && u.y == 0.0) return vec2(0.0); float r, a; if (abs(u.x) > abs(u.y)) { r = u.x; a = 0.785398 * (u.y / u.x); } else { r = u.y; a = 1.570796 - 0.785398 * (u.x / u.y); } return r * vec2(cos(a), sin(a)); }
vec3 dome(vec3 n, vec2 u) { vec2 q = disc(u); return normalize(upon(n) * vec3(q, sqrt(max(1.0 - dot(q, q), 1e-4)))); } // more of them straight up, as light counts
`;
