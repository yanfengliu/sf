// The table of trees on the graphics card: eight whole numbers a tree, two texels, WIDE trees in a row.
//   x, y, z | yaw, width scale | height scale, hue, value | model, seed, height up to which it is bare of leaves, whether nobody sees it from a street, how far the wind has bent it (unlike.js) | two of planes (clear.js)
// Written by layout.js, read by the shaders (ROWS). No three.js in here.
export const WIDE = 1024, PER = 2; const TAU = 6.283185307179586, bits = (v, n) => { v = Math.round(v); return v < 0 ? 0 : v > n ? n : v; };
export function pack(U, F, o, { x, y, z, yaw, sx, sy, hue, value, model, seed, lopped, hidden, swept = 0, lo, hi }) {
  F[o] = x; F[o + 1] = y; F[o + 2] = z; U[o + 3] = (Math.round(yaw / TAU * 65536) & 65535 | bits(sx * 8192, 65535) << 16) >>> 0; U[o + 4] = (bits(sy * 8192, 65535) | bits(hue * 80 + 127.5, 255) << 16 | bits(value * 128, 255) << 24) >>> 0;
  U[o + 5] = (model | bits(seed * 1023, 1023) << 8 | bits(lopped * 10, 31) << 18 | (hidden ? 1 : 0) << 23 | bits(swept * 31, 31) << 24) >>> 0; U[o + 6] = lo; U[o + 7] = hi;
}
export const ROWS = /* glsl */`
uniform highp usampler2D tTree; uvec4 rowA, rowB; void rows(int k) { ivec2 q = ivec2((k & ${WIDE - 1}) * ${PER}, k >> ${Math.log2(WIDE)}); rowA = texelFetch(tTree, q, 0); rowB = texelFetch(tTree, q + ivec2(1, 0), 0); }
vec4 placed() { return vec4(uintBitsToFloat(rowA.xyz), float(rowA.w & 65535u) * ${(TAU / 65536).toFixed(12)}); } vec2 stretch() { return vec2(float(rowA.w >> 16), float(rowB.x & 65535u)) / 8192.0; } vec2 shade() { return vec2((float(rowB.x >> 16 & 255u) - 127.5) / 80.0, float(rowB.x >> 24) / 128.0); }
float chance() { return float(rowB.y >> 8 & 1023u) / 1023.0; } float cleared() { return float(rowB.y >> 18 & 31u) * 0.1; } bool unseen() { return (rowB.y >> 23 & 1u) == 1u; } float swept() { return float(rowB.y >> 24 & 31u) / 31.0; }
`;
