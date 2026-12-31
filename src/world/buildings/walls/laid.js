// How bricks are laid, the same for the wall one could touch (brick.js) and for the house seen from across the street: where every brick begins and ends, and how it differs from its neighbour. No three.js here.
// Metres along the wall and above the foot of the house. A brick and its joint take 21.35 by 6.77 cm, as in San Francisco: 8 by 2 1/4 inches and three eighths of mortar.
export const BX = 0.2135, BY = 0.0677;
const chance = (seed, salt) => ((((seed & 255) * 167 + salt * 59 + 13) % 256) * 181 + 77) % 256 / 255, mix = (a, b, t) => a + (b - a) * t, sat = v => Math.max(0, Math.min(1, v));
// The work of the mason on one side of a house. front: its street front, of bricks picked by hand in thin joints; the other walls are of common ones in thick joints, tied together by a row of ends now and then.
// -> bond (see lay), joint: half of a joint, deep: how far the mortar lies behind the bricks, metres; worn: how much the years have taken, even: how alike the bricks are, both 0 to 1.
export function bondOf(r, front) {
  const q = k => chance(r.seed, k), old = sat((1965 - (r.year || 1910)) / 60), a = q(31); if (front) return { bond: a < 0.55 ? 0 : a < 0.78 ? 2 : 1, joint: mix(0.0036, 0.0050, q(32)), deep: mix(0.0030, 0.0060, q(33)) * mix(0.7, 1, old), worn: mix(0.30, 0.85, old * (0.5 + 0.5 * q(34))), even: mix(0.20, 0.75, q(35)) * mix(1.2, 0.9, old) };
  return { bond: a < 0.80 ? 1 : 0, joint: mix(0.0050, 0.0062, q(36)), deep: mix(0.0045, 0.0090, q(37)) * mix(0.6, 1, old), worn: mix(0.40, 1, old * (0.6 + 0.4 * q(38))), even: 0.15 * q(39) };
}
// Writes into every corner of brick that build() has made how it is laid: the bond and how alike the bricks are in the third free byte, half of a joint in the fourth. Bricks in the colour of the front belong to the front; pieces in a colour of their own say so in the second byte: 2 front, 3 side, 4 and 5 the same with the ghost of a painted sign on it. A 3 in the third byte stays: bricks on end over an opening.
export function mark(g, r, st, BRICK) {
  if (g.far || ![st.wallMat, st.sideMat, st.baseMat].includes(BRICK)) return; const code = [true, false].map(f => { const b = bondOf(r, f); return [b.bond | Math.round(Math.max(0, Math.min(1, b.even)) * 63) << 2, Math.round(b.joint * 1e4)]; });
  for (let i = 0; i < g.n; i++) { const q = i * 4; if (g.col[q + 3] !== BRICK || g.sd[q + 3]) continue; const k = g.sd[q + 1], own = k > 1 && k < 6, [a, b] = code[(own ? k % 2 === 0 : isFront(st, g.col, q, BRICK)) ? 0 : 1]; g.sd[q + 2] = g.sd[q + 2] === 3 ? a | 3 : a; g.sd[q + 3] = b; }
}
export const isFront = (st, col, q, BRICK) => st.wallMat === BRICK && Math.abs(col[q] - st.wallCol[0]) + Math.abs(col[q + 1] - st.wallCol[1]) + Math.abs(col[q + 2] - st.wallCol[2]) < 14;
// For any shader that has rowOf (the share of a pixel that a stripe covers) and vnoise.
export const TONES = /* glsl */`
const float BX = ${BX}, BY = ${BY};
uvec3 stir(uvec3 v) { v = v * 1664525u + 1013904223u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; v ^= v >> 16u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; return v; }
vec3 rnd(ivec2 i, int s) { return vec3(stir(uvec3(i + 4096, s)) >> 8u) / 16777216.0; } // three chance numbers for one brick
// Bricks seen from so far that a joint is about as thin as a pixel: how much of it they cover. g: half a joint, w: size of a pixel. id: which brick, at: the place on it from its middle, and half of its length.
// bond 0: every row half a brick aside. 1: the same, but every sixth row shows the ends of the bricks that tie the wall together. 2: long and short in turn. 3: one above the other, for bricks on end over an opening, whose rows run upwards.
float courses(vec2 p, int bond, float g, vec2 w, out ivec2 id, out vec3 at) {
  float r = floor(p.y / BY), odd = bond == 3 ? 0.0 : mod(r, 2.0), P = BX, x = p.x + 0.5 * BX * odd, k, a; id.y = int(r); at.y = p.y - (r + 0.5) * BY;
  if (bond == 2) { P = 1.5 * BX; x = p.x + 0.75 * BX * odd; k = floor(x / P); float f = x - k * P; bool s = f < BX; id.x = int(k) * 2 + (s ? 0 : 1); at.xz = s ? vec2(f - 0.5 * BX, 0.5 * BX) : vec2(f - 1.25 * BX, 0.25 * BX); a = rowOf(x, P, g, BX - g, w.x) + rowOf(x, P, BX + g, P - g, w.x); }
  else { if (bond == 1 && mod(r, 6.0) == 5.0) { P = 0.5 * BX; x = p.x + 0.25 * BX; } k = floor(x / P); id.x = int(k); at.xz = vec2(x - (k + 0.5) * P, 0.5 * P); a = rowOf(x, P, g, P - g, w.x); }
  return a * rowOf(p.y, BY, g, BY - g, w.y);
}
vec3 lime(float seed) { return mix(vec3(0.225, 0.212, 0.187), vec3(0.36, 0.34, 0.30), fract(sin((seed * 31.0 + 0.7) * 91.3458) * 47453.5453)); } // mortar, darker or paler by house
// The colour of one brick. a: its chance numbers. light: 1 for pale bricks, which differ less. even: 1 for face bricks picked by hand. Seven in a hundred have been burnt too long, five too little. The mean stays that of the wall.
vec3 fired(vec3 c, vec3 a, float light, float even) {
  float k = (1.0 - 0.55 * light) * (1.0 - 0.6 * even); c *= 1.0 + 0.52 * k * (a.x - 0.47); c *= mix(vec3(1.0), mix(vec3(1.09, 0.97, 0.86), vec3(0.90, 0.99, 1.17), a.y), k);
  return c * (a.z > 0.93 ? mix(vec3(1.0), vec3(0.50, 0.46, 0.56), k) : a.z < 0.05 ? 1.0 + 0.30 * k * vec3(1.0, 1.05, 1.0) : vec3(1.0));
}
// Salt that water has carried out of the wall: thin veils on one house in two, thicker where the joints are.
float salt(vec2 p, float seed) { return smoothstep(0.45, 0.95, fract(sin((seed * 17.0 + 0.1) * 91.3458) * 47453.5453)) * smoothstep(0.56, 0.92, vnoise(p * vec2(0.55, 1.10) + seed * 77.0) * 0.50 + vnoise(p * vec2(2.3, 4.1) + seed * 13.0) * 0.34 + vnoise(p * 11.0) * 0.16) * (0.35 + 0.65 * vnoise(p * 33.0)); }
const float BLOOM = 0.42; const vec3 SALT = vec3(0.47, 0.455, 0.42);
`;
// Where every brick begins and ends, for the lens that is near.
export const LAID = /* glsl */`
struct Cell { vec2 lo, hi; ivec2 id; }; // a brick with half of its joint on every side
// run: where this stretch of wall begins and ends. No mason leaves a sliver at a corner or beside a window: a joint nearer than 6 cm to an end moves to the middle between that end and the next joint. before, after: how long the bricks on both sides of it are.
float joint(float j, float before, float after, vec2 run) {
  float l = j - run.x, r = run.y - j; if (l <= 0.0) return run.x; if (r <= 0.0) return run.y; if (l < 0.06) return run.x + 0.5 * min(l + after, run.y - run.x);
  if (r < 0.06) { float q = l - before; return 0.5 * (run.y + (q <= 0.0 ? run.x : q < 0.06 ? run.x + 0.5 * l : j - before)); } return j;
}
Cell lay(vec2 p, int bond, vec2 run) {
  Cell c; float r = floor(p.y / BY), odd = bond == 3 ? 0.0 : mod(r, 2.0), w = BX, o = 0.5 * BX * odd, n = BX, k, a; c.lo.y = r * BY; c.hi.y = c.lo.y + BY; c.id.y = int(r);
  if (bond == 2) { float P = 1.5 * BX, x = p.x + 0.75 * BX * odd; k = floor(x / P); x -= k * P; bool s = x < BX; w = s ? BX : 0.5 * BX; n = P - w; a = p.x - x + (s ? 0.0 : BX); c.id.x = int(k) * 2 + (s ? 0 : 1); }
  else { if (bond == 1 && mod(r, 6.0) == 5.0) { w = n = 0.5 * BX; o = 0.25 * BX; } k = floor((p.x + o) / w); a = k * w - o; c.id.x = int(k); }
  c.lo.x = joint(a, n, w, run); c.hi.x = joint(a + w, w, n, run); // joints that have moved may leave the spot to a neighbour
  if (p.x < c.lo.x && c.lo.x > run.x) { c.hi.x = c.lo.x; c.lo.x = joint(a - n, w, n, run); c.id.x--; } else if (p.x > c.hi.x && c.hi.x < run.y) { c.lo.x = c.hi.x; c.hi.x = joint(a + w + n, n, w, run); c.id.x++; }
  return c;
}
`;
