// What a feather is like from near, as text for the shaders: its outline, its barbs, and between them the barbules, fine hairs that on a wing feather hook into each other and on the body hang loose. That is why a wing is smooth and a neck like fur.
// x runs along the shaft from the root, z across it, in metres; s, r are the same as shares: 0 root … 1 tip, 0 shaft … 1 rim. Every pattern fades into its average before it is finer than a pixel, so nothing shimmers.
//   Barbs barbs(int outline, vec2 P, float L, float wide, float side, float luck, float px)      outline: kind of vane (shape.js, VANE), + 8 for the other set of outlines, wide: from the shaft to the rim where it is widest, side: 0 or 1, luck: a number of its own for each feather, px: how many metres a pixel is wide
// To try something out without the city: draw a few hundred feathers with this text in a canvas of your own.
export const VANE_GLSL = /* glsl */`
// How wide a vane is at s, as a share of its widest: where it is widest, how wide at the root, how round the tip is. One for each kind of vane; from 8 on the same kinds for birds with broad wings and round tips (kinds.js, vanes).
const vec4 FORM[16] = vec4[16](vec4(0.62, 0.42, 2.2, 0.55), vec4(0.56, 0.10, 1.9, 0.72), vec4(0.66, 0.50, 2.7, 0.50), vec4(0.42, 0.52, 2.9, 0.66), vec4(0.68, 0.52, 2.8, 0.55), vec4(0.42, 0.50, 2.1, 0.70), vec4(0.55, 0.45, 1.9, 0.65), vec4(0.50, 0.46, 2.0, 0.64),
  vec4(0.52, 0.50, 1.8, 0.72), vec4(0.52, 0.30, 1.9, 0.75), vec4(0.56, 0.55, 2.1, 0.62), vec4(0.66, 0.62, 3.3, 0.52), vec4(0.78, 0.60, 3.6, 0.48), vec4(0.74, 0.58, 3.0, 0.50), vec4(0.55, 0.45, 1.9, 0.65), vec4(0.62, 0.50, 2.4, 0.58));
float broad(int k, float s) { vec4 g = FORM[k]; if (s < g.x) return mix(g.y, 1.0, sin(1.5708 * max(s, 0.0) / g.x)); float t = min((s - g.x) / (1.0 - g.x), 1.0); return pow(max(1.0 - pow(t, g.z), 0.0), g.w); }
`;
export const BARB_GLSL = /* glsl */`
float chance2(float a, float b) { vec3 q = fract(vec3(a, b, a) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
// For each kind of vane: distance between barbs in millimetres, how far they run along the shaft for each step across it, how much more of that towards the rim, how unequal they are in length
const vec4 BARB[8] = vec4[8](vec4(0.56, 1.35, 1.75, 0.26), vec4(0.62, 1.75, 2.40, 0.42), vec4(0.34, 0.75, 0.75, 0.05), vec4(0.40, 1.05, 0.35, 0.030), vec4(0.40, 0.95, 0.45, 0.035), vec4(0.42, 1.10, 0.45, 0.040), vec4(0.54, 1.05, 1.15, 0.34), vec4(0.34, 0.85, 0.80, 0.06));
// x: how loose the barbs hang at the rim, 0 a closed vane; y: how much they cling together in little strands there
const vec2 LOOSE[8] = vec2[8](vec2(0.95, 0.22), vec2(1.0, 0.20), vec2(0.10, 0.0), vec2(0.0), vec2(0.0), vec2(0.0), vec2(1.0, 0.60), vec2(0.30, 0.10));
// held: how much of this place is feather and not a gap; tone: how bright against the average; lean: how the surface leans along the shaft and across; stem: 1 on the shaft; edge: 0 at the rim … 1 at the shaft; own: a number of its own for each barb; near: 1 where single barbs are to be seen
struct Barbs { float held, tone, stem, edge, own, near; vec2 lean; };
Barbs barbs(int outline, vec2 P, float L, float wide, float side, float luck, float px) {
  Barbs o; int k = outline & 7; vec4 B = BARB[k]; vec2 G = LOOSE[k]; float s = P.x / L, a = abs(P.y), r = a / wide, gap = B.x * 0.001; o.held = 0.0; o.tone = 1.0; o.stem = 0.0; o.edge = 0.0; o.own = 0.5; o.near = 0.0; o.lean = vec2(0.0);
  // where on the shaft the barb through this place begins. Towards the tip they lie closer and closer along the shaft, the last ones carry it on.
  float g0 = B.y + B.z * r, u0 = P.x - 0.35 * L - a * g0, K = k >= 3 && k <= 5 ? 0.9 : 1.9, kk = a * g0 * K / (0.4225 * L * L), u1 = u0 > 0.0 ? 2.0 * u0 / (1.0 + sqrt(1.0 + 4.0 * kk * u0)) : u0, x0 = u1 + 0.35 * L, t0 = max(u1, 0.0) / (0.65 * L), more = 1.0 + K * t0 * t0, thick = 1.0 + a * g0 * K * 2.0 * t0 / (0.65 * L), slope = (B.y + 2.0 * B.z * r) * more, step_ = sqrt(1.0 + slope * slope), fine = px * step_ / (gap * thick);
  float form0 = broad(outline, clamp(s, 0.0, 1.0)); if (s > 1.02 || r > form0 * 1.02 + 0.02) return o; float q0 = r / max(form0, 1e-3), loose = G.x * max(smoothstep(0.10, 0.85, q0), 0.95 * smoothstep(0.62, 0.98, s)), run = x0 / gap; run += luck * 61.0 + 0.9 * sin(run * 0.21 + luck * 40.0 + side * 2.0) + 0.5 * sin(run * 0.53 + luck * 90.0 - side * 4.0); /* never quite evenly spaced */
  // strands: every few barbs lean towards each other
  float cling = G.y * loose * loose, many = 4.0, g = floor(run / many), mid = (g + 0.5 + 0.25 * (chance2(g, luck * 37.0 + side) - 0.5)) * many, v4 = 1.0 - smoothstep(0.5, 1.6, fine / many * 2.0), apart = 0.0; if (cling > 0.0) { float t = (run - mid) / (1.0 - cling); apart = smoothstep(many * 0.5, many * 0.5 + 0.35 + fine, abs(t)) * v4; run = mix(run, mid + clamp(t, -many * 0.5 + 0.02, many * 0.5 - 0.02), v4); }
  float id = floor(run), w = run - id, v = 1.0 - smoothstep(0.30, 0.85, fine), c1 = chance2(id, luck * 91.7 + side * 7.0), c2 = chance2(id * 0.37 + 5.0, luck * 53.1 + side * 3.0); w += v * loose * 0.16 * sin(a / gap * (0.35 + 0.3 * c2) + c1 * 40.0); o.own = mix(0.5, c1, v);
  float form = broad(outline, clamp(s + (c1 - 0.5) * B.w * 0.30 * v, 0.0, 1.0)) * (1.0 - B.w * mix(0.35, c1, v)); if (r > form) return o; float q = r / max(form, 1e-3); o.edge = 1.0 - q;
  // On the body every barb is a ribbon of its own: its barbules lie close along it and do not reach the next one. It narrows to a point, so towards the rim a feather is a comb, and what lies below shows between the teeth.
  if (G.x > 0.5) {
    float hw = 0.475 * pow(max(1.0 - q, 0.0), 0.62), run_ = a * step_, thin = 0.031e-3, vh = 1.0 - smoothstep(0.22, 0.55, px / thin), tooth = 0.0; if (vh > 0.0) { float t = run_ / thin + c1 * 9.0 + 0.8 * abs(w - 0.5); tooth = (abs(fract(t) - 0.5) * 2.0 - 0.5) * vh * (0.7 + 0.6 * chance2(floor(t), id + luck * 7.0)); hw *= 1.0 + 0.26 * tooth * smoothstep(0.0, 0.4, q); }
    float d = abs(w - 0.5), soft = max(fine * 0.5, 0.025), whole = smoothstep(hw + soft, hw - soft, d) * step(0.004, hw), x = clamp((w - 0.5) / max(hw, 0.02), -1.0, 1.0), arch = sqrt(max(1.0 - x * x, 0.0)), far = smoothstep(0.9, 2.4, fine);
    o.held = mix(2.0 * hw, whole, v) * (1.0 - apart); o.held = mix(o.held, smoothstep(0.30, 0.50, o.held), far);
    float rib = smoothstep(0.30, 0.10, abs(x)) * (1.0 - smoothstep(0.10, 0.30, fine)); o.tone = mix(1.0, mix(0.68, 1.06, arch) + 0.14 * rib + 0.22 * tooth * arch, v) * mix(1.0, 0.86 + 0.28 * c2, v); vec2 across = normalize(vec2(1.0, -(side > 0.5 ? 1.0 : -1.0) * slope)); o.lean = across * v * x * 0.80; o.near = v;
    float shaft = mix(k == 1 ? 0.034 : 0.060, 0.020, s) * 0.001; o.stem = smoothstep(shaft * 1.6, shaft * 0.7, a) * (1.0 - smoothstep(0.4, 2.5, px / shaft)) * smoothstep(0.86, 0.62, s); o.held = max(o.held, o.stem * step(r, form)); return o;
  }
  // the barb itself is a thin rod, the barbules a net on both sides of it that opens towards the rim
  float hw = mix(0.17, 0.085, q), d = abs(w - 0.5), soft = max(fine * 0.5, 0.03), rod = smoothstep(hw + soft, hw - soft, d), net = mix(1.0, mix(0.34, 0.12, q), loose); float hairs = net;
  float thin = 0.024e-3, vh = loose > 0.02 ? 1.0 - smoothstep(0.25, 0.6, px / thin) : 0.0; if (vh > 0.0) { float t = (a * step_ - d * gap * 1.1) / thin + (w > 0.5 ? 0.5 : 0.0) + c1 * 9.0, i = floor(t), h = chance2(i, id * 3.7 + luck * 11.0 + (w > 0.5 ? 1.0 : 0.0)), u = abs(t - i - 0.5), reach = (0.30 + 0.75 * h) * mix(1.0, 0.62, q); hairs = mix(net, net > 0.99 ? 1.0 : smoothstep(0.34, 0.22, u) * step((d - hw) / (0.5 - hw), reach) * mix(1.0, step(h, net * 2.2 + 0.35), loose), vh); }
  float even = 2.0 * hw + (1.0 - 2.0 * hw) * net, near = mix(hairs, 1.0, rod); o.held = mix(even, near, v) * (1.0 - apart); 
  // seen from far a rim that is half there is there or not: no grain in the distance
  float far = smoothstep(0.9, 2.4, fine); o.held = mix(o.held, smoothstep(0.30, 0.50, o.held), far);
  float dark = G.x > 0.5 ? 0.56 : k == 2 ? 0.84 : 0.72, share = 2.0 * hw; o.tone = mix(1.0, mix(dark, 1.0, rod) / (dark + (1.0 - dark) * share), v) * mix(1.0, 0.90 + 0.20 * c2, v);
  float tilt = (w - 0.5) / max(hw, 0.05); vec2 across = normalize(vec2(1.0, -(side > 0.5 ? 1.0 : -1.0) * slope)); o.lean = across * v * (rod * clamp(tilt, -1.0, 1.0) * (G.x > 0.5 ? 0.75 : 0.35) + (1.0 - rod) * sign(tilt) * -0.14);
  bool stiff = k >= 3 && k <= 5; float shaft = (stiff ? mix(0.52, 0.12, s) : mix(k == 1 ? 0.030 : 0.060, 0.020, s)) * 0.001; o.stem = smoothstep(shaft * 1.6, shaft * 0.7, a) * (1.0 - smoothstep(0.4, 2.5, px / shaft)) * (stiff ? 1.0 : smoothstep(0.86, 0.62, s)); o.held = max(o.held, o.stem * step(r, form)); return o; }
`;
