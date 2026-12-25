// What every pane of the city has in common: the painted ones (material.js) and the real ones in front of the rooms (../interiors/panes.js). One takes the place of the other, so both must lean, wave and be dirty in the same way.
// Needs h1() and vnoise(). p: metres from the middle of the window, h: half its size, px: size of a pixel on it, seed: 0 to 1, run: vnoise(p * vec2(17.0, 1.3) + seed * 40.0).
export const PANES = /* glsl */`
// A sash leans by up to a degree and old glass is wavy: one pane shows the roof opposite, its neighbour only sky.
vec2 leanOf(vec2 p, float seed) { float w = seed * 40.0 + step(0.0, p.y) * 3.0; return (vec2(h1(w), h1(w + 1.0)) - 0.5) * 0.030 + (vec2(vnoise(p * 1.9 + w), vnoise(p * 1.9 - w)) - 0.5) * 0.011; }
// Dust on the outside, as the share of light it throws back: tracks of rain, more of it in the corners and under the head, where no rain comes. Some panes are cleaned more often.
float dustOf(vec2 p, vec2 h, float seed, vec2 px, float run) { float s = h1(seed * 53.0 + 0.7), rim = exp(-14.0 * min(h.x - abs(p.x), p.y + h.y)) + 0.6 * exp(-10.0 * (h.y - p.y)); return ((0.006 + 0.020 * s * s) * (1.0 + 0.9 * (run - 0.5) * sat(1.5 - px.x * 17.0)) + 0.020 * rim * (0.4 + s)) * mix(1.0, 0.4, sat(h.y * 4.0 - 3.6)); /* large panes, those of shops, are washed */ }
`;
