// The last four bytes of a corner of a landmark. As written by Geo (mesh.js): style 8 + 3 bits, sun map 5 bits, seed 8, glow 8.
// On the graphics card there are more maps, one for every landmark of the city: style 10 bits, sun map 8, seed 6, glow 8.
// S, T: the numbers a set of buildings has given its styles and maps -> those of the page.
export function retag(A, S, T, from = 0, to = A.length) {
  for (let i = from; i < to; i += 4) { const s = A[i] | A[i + 1] >> 5 << 8, t = A[i + 1] & 31, a = S ? S[s] : s, b = T ? T[t] : t; A[i] = a & 255; A[i + 1] = a >> 8 & 3 | (b & 63) << 2; A[i + 2] = A[i + 2] & 63 | b >> 6 << 6; } return A;
}
export const TAGS = /* glsl */`
void tags(vec4 s, out int style, out int tile, out float seed) { int b = int(s.y + 0.5), c = int(s.z + 0.5); style = int(s.x + 0.5) + (b & 3) * 256; tile = (b >> 2) + (c >> 6) * 64; seed = float(c & 63); }
`;
