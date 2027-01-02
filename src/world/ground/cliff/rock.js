// How the cliffs are made, as rules: how far rock, scree and brush stand out from the surveyed slope. The corners of the mesh and the pixels ask the same rules, so that light and shade fit the shape at every distance.
// The survey knows ribs, gullies and ledges from about three metres on. What is smaller is laid down here: chert in beds that stand nearly upright and run from west south west to east north east, as the aerial pictures show them from Lime Point to the two-pointed headland, folded, broken across into blocks, the soft beds weathered back; rills down the slope; rubble; boulders along the water; a low roof of coastal scrub.
// In two steps. broad() is asked at the place on the smooth slope, fine() at the place that broad() has lifted it to: on the steep side of a block the small things would otherwise be drawn out into streaks.
// c: metres a corner or a pixel of the picture covers. What is smaller than about three of them is left out, gradually.
const num = v => (+v).toFixed(4), v3 = a => `vec3(${a.map(num).join(', ')})`;
// place: where (place.js). What differs from one coast to the next are numbers only.
export const ruleOf = ({ box, rock: R }) => /* glsl */`
const vec3 MID = vec3(${num(Math.round((box.x0 + box.w * 0.6364) / 8) * 8)}, 0.0, ${num(Math.round((box.z0 + box.h * 0.4583) / 8) * 8)}); /* numbers stay small */
const vec3 BED = ${v3(R.bed)}, ALONG = ${v3(R.along)}, DOWN = ${v3(R.down)}, LARGE = ${v3(R.large)}, SMALL = ${v3(R.small)}, GRAIN = ${v3(R.grain)}, RIBS = ${v3(R.ribs)};
const float GULLY = ${num(R.gully)}, SAND = ${num(R.sand)}; const vec2 SPLIT = vec2(${R.split.map(num).join(', ')}), BEDS = vec2(${R.beds.map(num).join(', ')}), BLOCKS = vec2(${R.blocks.map(num).join(', ')});
uniform int uEight, uThree; /* how often loops run. As plain numbers the driver would write the loops out, and need twenty seconds for it */
struct Say { float bush, tuft, stone, block; vec2 hue; }; /* chance numbers of what one stands on: bush, tuft of grass, loose stone, boulder, parts of the rock */
float n3(vec3 p) { vec3 i = floor(p), f = p - i; f *= f * (3.0 - 2.0 * f); ivec2 k = ivec2(i.xy) + int(i.z) * ivec2(37, 17); vec4 a = mix(texelFetch(tNoise, k & 255, 0), texelFetch(tNoise, (k + ivec2(37, 17)) & 255, 0), f.z); a.xy = mix(a.xz, a.yw, f.x); return mix(a.x, a.y, f.y); }
vec3 n33(vec3 p) { return vec3(n3(p), n3(p + 31.7), n3(p + 77.1)) - 0.5; }
float rid(float v) { return 1.0 - abs(2.0 * v - 1.0); }
float on(float size, float c) { return sat(2.0 - 3.0 * c / size); }
/* rock as it breaks: every block of a loose lattice has a level face of its own, tilted and set back as chance will have it. w: how wide the step to the next one is, as a share of a block -> how far it stands out (about -1 to 1), how near the middle of the block is (squared), a chance number of the block */
vec3 facet(vec3 p, float w) { vec3 i = floor(p - 0.5), ra = vec3(0), rb = vec3(0); float a = 9.0, b = 9.0; ivec2 ka = ivec2(0), kb = ivec2(0); for (int n = 0; n < uEight; n++) { vec3 o = vec3(n & 1, n >> 1 & 1, n >> 2); ivec3 j = ivec3(i + o); ivec2 k = j.xy + j.z * ivec2(37, 17); vec3 r = p - i - o - 0.14 - 0.72 * texelFetch(tNoise, k & 255, 0).rgb; float l = dot(r, r); if (l < a) { b = a; rb = ra; kb = ka; a = l; ra = r; ka = k; } else if (l < b) { b = l; rb = r; kb = k; } }
  vec4 g = texelFetch(tNoise, (ka + ivec2(101, 53)) & 255, 0) - 0.5, h = texelFetch(tNoise, (kb + ivec2(101, 53)) & 255, 0) - 0.5; float u = 1.5 * g.w + 2.1 * dot(ra, g.xyz), v = 1.5 * h.w + 2.1 * dot(rb, h.xyz); return vec3(mix(0.5 * (u + v), u, smoothstep(0.0, w, sqrt(b) - sqrt(a))), a, g.x + 0.5); }
/* beds side by side, each as proud as chance will have it, with a sharp step between them; w: half the width of the step */
float beds(vec2 p, float w) { vec2 i = floor(p), f = p - i; f.x = smoothstep(0.5 - w, 0.5 + w, f.x); f.y *= f.y * (3.0 - 2.0 * f.y); vec4 a = texelFetch(tNoise, ivec2(i) & 255, 0); a.xy = mix(a.xz, a.yw, f.x); return mix(a.x, a.y, f.y); }
float crack(vec2 p) { float k = rid(beds(p, 0.5)); k *= k; k *= k; return k * k; }
/* how the folds have bent the beds here (asked once for a corner or a pixel), and a place counted across the beds, along them and down them */
vec3 folds(vec3 q) { return 5.0 * n33(q * 0.037) + 0.7 * n33(q * 0.21 + 5.0); }
vec3 bedded(vec3 q) { return vec3(dot(q, BED), dot(q, ALONG), dot(q, DOWN)); }
/* loose stones about L metres wide, blocks with worn edges, each turned its own way, with gaps between them. few: how many there are. Says the number of the stone */
float stones(vec3 q, float L, float few, float c, inout float id) { if (c > L * 0.66 || few < 0.02) return 0.0; vec3 p = q / L, i = floor(p - 0.5), ra = vec3(0); float a = 9.0; ivec2 ka = ivec2(0); for (int n = 0; n < uEight; n++) { vec3 o = vec3(n & 1, n >> 1 & 1, n >> 2); ivec3 j = ivec3(i + o); ivec2 k = j.xy + j.z * ivec2(37, 17); vec3 r = p - i - o - 0.14 - 0.72 * texelFetch(tNoise, k & 255, 0).rgb; float l = dot(r, r); if (l < a) { a = l; ra = r; ka = k; } }
  vec4 g = texelFetch(tNoise, (ka + ivec2(101, 53)) & 255, 0), h = texelFetch(tNoise, (ka + ivec2(23, 151)) & 255, 0); if (h.w > few) return 0.0; vec3 u = normalize(g.xyz - 0.47), v = normalize(cross(u, vec3(0.36, 0.80, 0.48))), w = cross(u, v), e = vec3(0.46, 0.37, 0.29) * (0.55 + 0.60 * h.x), t = abs(vec3(dot(ra, u), dot(ra, v), dot(ra, w))) / e; float m = mix(max(t.x, max(t.y, t.z)), length(t) * 0.80, 0.40), s = sat((1.0 - m) * mix(4.5, 1.5, sat(c / L * 3.0))) * on(L, c); if (s > 0.25) id = 0.05 + 0.9 * h.y; return L * s * (e.z * 0.85 + 0.22 * dot(ra, g.zxy - 0.5)); }
/* bushes: domes in a loose grid of squares L wide. much: how much of the ground they cover. id: chance number of the bush */
float domes(vec2 p, float L, float much, float seed, inout float id) { p = p / L + seed; vec2 i = floor(p), f = p - i; float best = 0.0; for (int n = 0; n <= uEight; n++) { ivec2 o = ivec2(n % 3 - 1, n / 3 - 1), k = ivec2(i) + o; float h = texelFetch(tNoise, k & 255, 0).r, s = sat((much - h) * 5.0); if (s <= 0.0) continue; vec3 g = texelFetch(tNoise, (k + ivec2(101, 53)) & 255, 0).rbg; vec2 r = vec2(o) + 0.5 + 0.72 * (g.xy - 0.5) - f; float R = mix(0.50, 0.92, g.z) * s, v = 1.0 - dot(r, r) / (R * R); if (v > 0.0) { v = sqrt(v) * R * L * mix(0.62, 0.95, fract(h * 13.7)); if (v > best) { best = v; id = h + g.x * 0.37; } } } return best; }

/* k: what covers the ground: x bare rock, y loose stones and earth, z brush, w beach; dry: how much grass -> metres it stands out. Sizes of one kind are asked in a loop, so that the program stays short */
float broad(vec3 q, vec3 bend, vec4 k, float dry, float c, inout Say o) { float d = 0.0;
  if (k.x > 0.01) { vec3 w = bedded(q + bend); float t = w.x, a = w.y + 0.55 * w.z, r, s = 0.0;
    r = rid(n3(vec3(q.x, q.y * 0.20, q.z) * 0.155 + 3.0)); r *= r; s -= GULLY * r * r * r * on(4.0, c);
    s -= SPLIT.x * crack(vec2(t * 0.115, a * 0.03 + 7.0)) * on(3.0, c) + SPLIT.y * crack(vec2(t * 0.41 + 3.0, a * 0.085)) * on(1.1, c);
    s += BEDS.x * (beds(vec2(t * 0.36, a * 0.05), max(0.06, c * 0.6)) - 0.5) * on(2.6, c) + BEDS.y * (beds(vec2(t * 1.05, a * 0.13), max(0.08, c * 1.6)) - 0.5) * on(0.95, c);
    for (int i = 0; i < uThree - 1; i++) { bool big = i == 0; float u = big ? 1.0 : on(1.5, c); if (u <= 0.0) continue; vec3 f = facet(big ? w * LARGE : w * SMALL + 11.0, big ? max(0.09, c * 0.5) : max(0.13, c * 1.6)); s += f.x * u * (big ? BLOCKS.x : BLOCKS.y); if (big) o.hue.x = f.z; else o.hue.y = mix(0.5, f.z, u); }
    d += k.x * s; }
  /* boulders along the water, fallen from above, and the larger stones of a slope or a beach */
  float sea = smoothstep(-4.5, -1.5, q.y) * smoothstep(5.5, 2.0, q.y) * (1.0 - SAND * k.w), loose = k.y + k.w * (1.0 - SAND);
  if (sea + loose > 0.01) { float many = smoothstep(0.40, 0.62, n3(q * vec3(0.047, 0.0, 0.047) + 71.0)) * (1.0 - 0.6 * k.w), few = smoothstep(0.35, 0.65, n3(q * 0.17 + 15.0)); d += (0.5 * k.y + 0.2 * k.w) * (n3(q * 0.33 + 15.0) - 0.5);
    for (int i = 0; i < uThree; i++) { float v = i < 2 ? 1.25 * sea : loose, e = 0.0; if (v < 0.01) continue; d += v * stones(q + 2.2 + 5.9 * float(i), i == 0 ? 3.8 : i == 1 ? 1.8 : 1.0, i == 0 ? 0.5 * many : i == 1 ? 0.12 + 0.55 * many : (0.5 + 0.35 * k.w) * few + 0.12 * k.w, c, e); if (e > 0.0 && v > 0.3) { if (i < 2) o.block = e; else o.stone = e; } } }
  /* bushes in two sizes, and tufts of grass */
  if (max(k.z, dry * k.y) < 0.02) return d; vec2 p = q.xz + 1.3 * k.z * (vec2(n3(q * 0.7), n3(q * 0.7 + 9.0)) - 0.5) + (0.3 + 0.2 * k.z) * (vec2(n3(q * 2.0 + 4.0), n3(q * 2.0 + 13.0)) - 0.5); float roof = 0.0;
  for (int i = 0; i < uThree; i++) { float L = i == 0 ? 2.3 : i == 1 ? 1.15 : 0.62, much = i < 2 ? k.z : dry * k.y * smoothstep(0.30, 0.55, n3(q * 0.23 + 51.0)), e = 0.0; if (much < 0.02 || c > L * 0.66) continue; float v = domes(p, L, much, 23.0 * float(i), e) * on(L, c) * (i == 2 ? 0.8 : 0.38); if (v > roof) { roof = v; if (i < 2) { o.bush = e; o.tuft = 0.0; } else o.tuft = e; } }
  return d + roof + 0.25 * k.z * (1.0 - on(2.3, c)); }
float fine(vec3 q, vec3 bend, vec4 k, float c, inout Say o) { float d = 0.0; if (c > 0.7) return d;
  bool rocky = k.x > 0.01, green = k.z > 0.02; if (rocky || green) { vec3 w = bedded(q + bend); float t = w.x, a = w.y + 0.55 * w.z, s = 0.0, l = 0.0, worn = 0.25 * smoothstep(5.0, 2.5, q.y); /* the sea has taken the edges off */
    for (int i = 0; i < uThree; i++) { float L = i == 0 ? 0.6 : i == 1 ? 0.25 : 0.085, u = on(L, c); if (u <= 0.0) break; if (rocky) s += 0.40 * L * facet(w * GRAIN / L + 23.0, max(0.17 + worn, 3.0 * c / L)).x * u; if (green) l += 0.55 * L * (0.50 - facet(q / (0.9 * L) + 3.3, 0.3).y) * u; }
    if (rocky) { s = s * (1.0 - 2.6 * worn) + worn * (0.9 * (n3(q * 1.9) - 0.5) + 0.36 * (n3(q * 5.3) - 0.5) * on(0.3, c) + 0.14 * (n3(q * 14.0) - 0.5) * on(0.12, c)); if (c < 0.3) s += RIBS.x * (beds(vec2(t * 3.3, a * 0.5), max(0.10, c * 5.0)) - 0.5) * on(0.30, c); if (c < 0.11) s += RIBS.y * (beds(vec2(t * 9.0, a * 0.9), max(0.12, c * 9.0)) - 0.5) * on(0.11, c); if (c < 0.05) s += RIBS.z * (beds(vec2(t * 24.0, a * 2.0), 0.16) - 0.5) * on(0.045, c); }
    d += k.x * s + smoothstep(0.02, 0.3, k.z) * l; }
  /* rubble: stone on stone in three sizes, in patches; between them fine earth with a stone here and there */
  if (SAND * k.w > 0.01) { float r = n3(vec3(q.x * 1.3, 0.0, q.z * 1.3)) + 0.5 * n3(vec3(q.x * 3.7, 3.0, q.z * 3.7)); d += k.w * (0.05 * (r - 0.75) + 0.035 * (n3(vec3(q.x * 7.0, 9.0, q.z * 7.0)) - 0.5) * on(0.14, c) * smoothstep(1.6, 2.4, q.y)); }
  float loose = k.y + k.w * (1.0 - SAND), rub = smoothstep(0.30, 0.55, n3(q * 0.19 + 15.0) + 0.35 * k.w); if (loose > 0.01) for (int i = 0; i < uThree; i++) { float L = (i == 0 ? 0.55 : i == 1 ? 0.21 : 0.08) * (k.w > 0.5 ? 0.7 : 1.0), u = on(L, c); if (u <= 0.0) break; vec3 f = facet(q * vec3(1.0, 1.5, 1.0) / L + 3.7 + 2.1 * float(i), max(0.24, 2.5 * c / L)); float much = mix(0.16, 1.0, rub) * u; d += loose * L * much * (0.34 * f.x - 0.42 * smoothstep(0.10, 0.40, f.y)); if (i < 2) o.stone = mix(o.stone, 0.06 + 0.9 * f.z, max(0.0, much * (i == 0 ? 0.55 : 0.75))); }
  return d; }
`;
