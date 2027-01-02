// How a wall of boards or shingles looks from some metres away, the same for the house (../material.js) and for the wall one could touch (plain.js), so that nothing changes where one takes over from the other. For any shader that has h1, band and sat. No three.js here.
// It is no ruled paper: a row shows by the thin shadow under the lower edge of the board above it, which the sun makes longer or shorter, by the dark in the crack, now stronger, now weaker, and by the hollow along the upper edge, which looks at the sky; boards end somewhere, each has taken its paint a little differently, and where the paint is old it has come off in places.
export const BOARDS = /* glsl */`
// How bright a board has come out. Most are nearly alike; one in nine is another one: put in later, or painted from what was left in another can.
float tone(float id) { return 0.955 + 0.09 * id + 0.075 * (step(0.945, id) - step(id, 0.055)); }
// How far the lower edge of a board stands out, metres. dark: see below; where a board is thicker the crack under it is darker too.
float proud(float dark) { return 0.0095 + 0.0055 * dark; }
// Where piece i of row r begins, in lengths of a piece. a: shingles are moved to either side by up to half this share.
float start(float i, float r, float a) { return i + (h1(i * 3.1 + r * 17.0) - 0.5) * a; }
float pieceOf(float x, float r, float a) { float i = floor(x); return i + (x < start(i, r, a) ? -1.0 : x < start(i + 1.0, r, a) ? 0.0 : 1.0); }
// f: metres above the lower edge of a row, e: its height, drop: with a hollow along its upper edge, id: chance number of the board, gap: share of the pixel that the joint at its end takes, dark: chance number of the crack at this place, w: metres a pixel, L: the sun in the axes of the wall. -> brightness of the paint, how much of the sky it sees, share of the sun, lean of its face
vec4 boards(float f, float e, bool drop, float id, float gap, float dark, float w, vec3 L) {
  float long_ = min(proud(dark) * max(L.y, 0.0) / max(L.z, 0.05), 0.9 * e);
  return vec4(tone(id) * (1.0 - (0.24 + 0.30 * dark) * band(f, e - 0.006, e, w)) * (1.0 - 0.50 * gap), (1.0 - (drop ? 0.70 : 0.62) * band(f, e - (drop ? 0.012 : 0.009), e, w)) * (1.0 - 0.4 * gap), 1.0 - band(f, e - long_, e, w), (drop ? 0.42 * band(f, e - 0.032, e - 0.009, w) : 0.10) * sat(1.4 - w / e * 3.0)); }
// Where the paint has come off down to the wood, 0 to 1. Houses here are painted every ten or fifteen years, so most show none of it and the worst a few flakes: along the lower edges of boards, near the ground, in a field here and there. n: three noises, from large to small, f: metres above the lower edge of a board, foot: metres above the ground, worn: age of the paint.
float bared(vec3 n, float f, float id, float foot, float worn, float w) { float k = dot(n, vec3(0.46, 0.12, 0.42)) + 0.10 * (id - 0.5) + 0.10 * exp(-f / 0.018) + 0.09 * exp(-max(foot, 0.0) / 0.7), t = mix(1.02, 0.83, worn * worn); return 0.8 * smoothstep(t, t + 0.022 + 1.5 * w, k); }
const vec3 TIMBER = vec3(0.205, 0.180, 0.152); // what stands under the paint, grey from the weather
`;
