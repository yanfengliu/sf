// What the fronts of near and far houses have in common about paint and glass, so that nothing changes where one version takes over from the other. For any shader that has uSunDir, sat and lum.
const sat = v => Math.max(0, Math.min(1, v)), smooth = (a, b, v) => { const t = sat((v - a) / (b - a)); return t * t * (3 - 2 * t); };
// weathered() of the shader below once more, for whoever takes a house apart and has to know how two of its colours look beside each other (walls/cut.js). Red, green and blue, linear.
export function weathered(c) { const l = c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722, a = Math.max(...c) - Math.min(...c), yellow = smooth(0.02, 0.10, Math.min(c[0], c[1]) - c[2]), k = 1 + (0.50 + (-0.38 * smooth(0.34, 0.16, a) - 0.50) * yellow) * smooth(0.25, 0.6, l), d = 1 - 0.24 * smooth(0.30, 0.85, l); return c.map(v => Math.max(l + (v - l) * k, 0) * d); }
export const FLASH = /* glsl */`
const float BEHIND = 0.62; // how bright a blind or a curtain is that hangs behind a pane, beside one that hangs before it
const float DRAWN = 0.42; // share of the blinds and curtains that people have drawn back by day
uniform vec3 uPlainSun; // light of the sun without the gain of the night
// Paint that has stood in the street for years: white is no longer white (seven tenths of the light at most), what is nearly white has lost its cream, other tints show more. Dark and strong colours stay as they are.
vec3 weathered(vec3 c) { float l = lum(c), a = max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b)), yellow = smoothstep(0.02, 0.10, min(c.r, c.g) - c.b); return max(mix(vec3(l), c, 1.0 + mix(0.50, -0.38 * smoothstep(0.34, 0.16, a), yellow) * smoothstep(0.25, 0.6, l)), vec3(0.0)) * (1.0 - 0.24 * smoothstep(0.30, 0.85, l)); }
// How far a pane hangs out of line, in shares of its height: a sash has play, and in old houses more than one stands ajar. h: two chance numbers, k: a third.
vec2 ajar(vec2 h, float k) { return (h - 0.5) * (fract(k * 7.0) < 0.24 ? 0.25 : 0.10); }
// In a tower the panes of a floor were set in one go: they hang alike, so that whole rows send the sun back at once, while the row above stays dark. floor: a chance number of the floor, house: of the house.
vec2 inRow(vec2 h, float floor, float house) { return vec2((house - 0.5) * 0.07, (floor - 0.5) * 0.12) + (h - 0.5) * 0.022; }
// The sun in panes that are smaller than a pixel. No two hang alike and none is flat, so that one sees it in many of them, each of which spreads it over some degrees: how bright they are together beside a white surface that the sun and the sky light. N: the wall, V: from the camera.
float glint(vec3 N, vec3 V) {
  vec3 H = normalize(uSunDir - V); float c = dot(H, N), sn = dot(uSunDir, N); if (c < 0.1 || sn < 0.01 || uSunDir.y < -0.01) return 0.0;
  float t = (1.0 - c * c) / (c * c), f = 0.04 + 0.96 * pow(1.0 - sat(-dot(V, H)), 5.0), a = 1.0 + t / 0.0025, b = 1.0 + t / 0.0110; f = 3.0 * f / (1.0 + 2.0 * f);
  return f * (0.76 / (0.0025 * a * a) + 0.24 / (0.0110 * b * b)) / (12.566 * max(-dot(V, N), 0.15)) * lum(uPlainSun) / max(skyWall() + lum(uPlainSun) * sn / 3.1416, 1e-4);
}
`;
export const flashOf = engine => ({ uPlainSun: engine.sky.plain.uSunCol });
