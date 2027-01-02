// What every pane of the city has in common: the painted ones (material.js) and the real ones in front of the rooms (../interiors/panes.js). One takes the place of the other, so both must lean and be dirty in the same way.
// Needs h1(). p: metres from the middle of the window, h: half its size, px: size of a pixel on it, seed: 0 to 1, run: vnoise(p * vec2(17.0, 1.3) + seed * 40.0).
// f: the byte that says how a window is divided (frameId() in parts.js). Where its bars stand there in wood the low three bits are 0 and the next three say the kind. 128 in it: old glass, one sheet in putty.
export const PANES = /* glsl */`
// The sash a place of a window lies in: from -1 to 1 across it and up it, its number, half its width.
int kindOf(int f) { return (f & 7) > 0 ? f & 7 : (f >> 3) & 7; }
vec4 sashAt(vec2 p, vec2 h, int f) {
  int k = kindOf(f); float w = 2.0 * h.x, a = min(0.75, h.x * 0.48), n = k == 2 ? max(1.0, floor(w / 0.62 + 0.5)) : k == 3 ? 2.0 : k == 4 ? max(1.0, floor(w / 1.4 + 0.5)) : 1.0, e = h.x / n, i = clamp(floor((p.x + h.x) / (2.0 * e)), 0.0, n - 1.0), c = (2.0 * i + 1.0) * e - h.x; bool side = k == 5 && abs(p.x) > h.x - a, two = k == 1 || side;
  if (k == 5) { e = side ? 0.5 * a : h.x - a; i = side ? 2.0 + sign(p.x) : 0.0; c = side ? sign(p.x) * (h.x - e) : 0.0; } float up = two ? step(0.0, p.y) : 0.0; return vec4((p.x - c) / e, two ? (p.y / h.y - up) * 2.0 + 1.0 : p.y / h.y, i * 5.0 + up * 3.0, e);
}
// A sash leans by up to a degree, and no sheet is quite flat: one pane shows the roof opposite, its neighbour only sky. sash: its number, f: as above. Panes that do not open (kind 4) are screwed to a frame of steel: they lean half as much, as far away (town/material.js), and have hardly a wave.
vec2 leanOf(vec2 p, float seed, float sash, int f) { float w = seed * 40.0 + sash; vec2 k = kindOf(f) == 4 ? vec2(0.014, 0.0007) : vec2(0.030, 0.0026); return (vec2(h1(w), h1(w + 1.0)) - 0.5) * k.x + k.y * sin(p.yx * vec2(5.1, 3.7) + p * vec2(1.7, 2.9) + w * vec2(5.0, 3.0)); }
vec2 leanOf(vec2 p, float seed, float sash) { return leanOf(p, seed, sash, 0); }
// Dust on the outside, as the share of light it throws back: tracks of rain, more of it in the corners and under the head, where no rain comes. Some panes are cleaned more often.
float dustOf(vec2 p, vec2 h, float seed, vec2 px, float run) { float s = h1(seed * 53.0 + 0.7), rim = exp(-14.0 * min(h.x - abs(p.x), p.y + h.y)) + 0.6 * exp(-10.0 * (h.y - p.y)); return ((0.006 + 0.020 * s * s) * (1.0 + 0.9 * (run - 0.5) * sat(1.5 - px.x * 17.0)) + 0.020 * rim * (0.4 + s)) * mix(1.0, 0.4, sat(h.y * 4.0 - 3.6)); /* large panes, those of shops, are washed */ }
`;
// Everything optical about a pane one comes close to, in one place: the real panes ask here (../interiors/panes.js), and so may whoever follows rays from them. Needs PANES, h1() and vnoise().
// Up to the war glass was one sheet, drawn or blown, with waves in it, and it sits in putty: two faces mirror, 8 percent straight on. What was put in later is flat and has two sheets with air between them: four faces, 14 percent. The air shut in there never presses as hard as the air outside, so the two sheets are bent against each other, and towards the edge of the pane everything is mirrored twice.
// lean, back: how the outer and the inner sheet are turned at this place, along the wall and up, as leanOf() has it. first, second: the share of light each of them mirrors. thru: what comes through both.
// nv: cosine between the pane and the eye. px: size of a pixel on the pane: from a centimetre on every pane becomes what the light pass takes for all of them, three faces and no waves.
export const OPTICS = /* glsl */`
struct Glass { vec2 lean, back; float first, second; vec3 thru; };
Glass glassAt(vec2 p, vec2 h, float seed, int f, float nv, float px) {
  vec4 s = sashAt(p, h, f); float w = seed * 40.0 + s.z, r = h1(w + 7.0), near = 1.0 - smoothstep(0.010, 0.024, px), f1 = 0.04 + 0.96 * pow(1.0 - nv, 5.0), a = 2.0 * f1 / (1.0 + f1), all = 3.0 * f1 / (1.0 + 2.0 * f1); bool shop = (f & 7) == 7, old = (f & 128) != 0;
  Glass g; g.lean = leanOf(p, seed, s.z, f); g.back = g.lean; g.first = mix(all, a, near); g.second = shop || old ? 0.0 : (1.0 - a) * (1.0 - a) * a / (1.0 - a * a) * near; g.thru = (1.0 - g.first - g.second) * mix(vec3(0.92), shop ? vec3(0.92, 0.95, 0.93) : old ? vec3(0.95, 0.955, 0.94) : vec3(0.88, 0.915, 0.89), near);
  if (old && near > 0.0) g.lean = g.back += near * (r < 0.62 ? 0.0072 : 0.0012) * (vec2(vnoise(p * vec2(9.0, 2.3) + w * 3.1), vnoise(p * vec2(2.1, 12.0) + w * 5.7)) - 0.5); /* of three old panes one has been broken since and is flat */
  else { vec2 bow = near * (r - 0.35) * (kindOf(f) == 4 ? 0.0045 : 0.010) * min(1.0, s.w * 1.6) * s.xy * (1.0 - s.yx * s.yx); g.lean += bow; g.back -= bow; } return g;
}
`;
