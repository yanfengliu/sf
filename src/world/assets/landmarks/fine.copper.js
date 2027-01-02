// A skin of copper sheets on the near version of a building (fine.js): a style with `fine: { of: 'copper', own: [up to eleven numbers] }`. F.yzw, G and H are those numbers in turn; vG, the glow of a corner elsewhere, is free here for what changes from corner to corner.
// fw: width of a pixel along vT, w: that of the area it covers, in metres, px: the longer of its sides. Everything in fine.js stands above it: n3, see, lineOf, rnd4, crystal, runs.
//
//   own: [kind, hole, boss up, boss along, piece, course, joint, behind, age]
//     kind     0 smooth, 1 pierced, 2 pressed
//     hole     metres from hole to hole, both ways
//     boss up, boss along      metres between the rows and the columns of bosses; every other field of this chessboard has one
//     piece, course            a sheet is five pieces long and one course high; every course is shifted by one piece against that below
//     joint    width of the open joint between two sheets, metres
//     behind   how far behind the pierced sheets the next wall stands, metres
//     age      0 new and brown, 1 what forty years of fog do: bloom along the joints, green where it stays wet
//   vT: metres along the wall and above one of its joints. vG: size of the hole (0 to 1: 0.12 to 0.40 of the distance between two) or how deep the boss is pressed.
// Each hole and boss takes its size at its own middle, so the pattern thins out hole by hole, as on the house.
export const COPPER = /* glsl */`
void copper(vec4 F, vec4 G, vec4 H, vec4 J, vec4 M, int id, float seed, vec2 fw, float w, float px, vec3 L, inout vec3 alb, inout vec3 N, inout float rough, inout float metal, inout float ao, inout float lit) {
  vec2 u = vT, dx = dFdx(vT), dy = dFdy(vT); float kind = F.y, age = H.y, R = G.z, S = 5.0 * G.y, course = floor(u.y / R), x = u.x / G.y - course, sheet = floor(x / 5.0), side = sat(1.0 - abs(N.y) * 1.3); vec2 f = vec2((x / 5.0 - sheet) * S, u.y - course * R), c = min(f, vec2(S, R) - f);
  vec3 T = normalize(vec3(N.z, 0.0, -N.x) + vec3(1e-6, 0.0, 0.0)), U = cross(N, T), V = normalize(uCam - vWorld), N0 = N; vec2 g = vec2(0.0); // g: slope of the metal along the wall and up
  vec4 own = rnd4(vec2(sheet * 3.0 + seed * 7.0, course * 5.0 + seed)), two = rnd4(vec2(sheet * 3.0 + 1.0 + seed * 7.0, course * 5.0 + seed)); float det = dx.x * dy.y - dx.y * dy.x; vec2 grow = abs(det) > 1e-12 ? vec2(dFdx(vG) * dy.y - dFdy(vG) * dx.y, dFdy(vG) * dx.x - dFdx(vG) * dy.x) / det : vec2(0.0); // how the size changes along the wall
  // No sheet hangs quite true, and none is flat: it was rolled up, carried, screwed on, and has lived through hot days.
  g += (own.xy - 0.5) * 0.020 + 0.036 * (vec2(vnoise(u * vec2(1.7, 2.3) + own.zw * 31.0), vnoise(u * vec2(2.1, 1.9) + own.wz * 47.0)) - 0.5) + 0.016 * (vec2(vnoise(u * 7.1 + seed), vnoise(u * 7.7 + seed + 9.0)) - 0.5) * see(w, 7.0);
  float fold = smoothstep(0.030, 0.004, c.y); g.y -= fold * 0.30 * sign(f.y - 0.5 * R) * see(w, 30.0); g.x -= smoothstep(0.022, 0.004, c.x) * 0.24 * sign(f.x - 0.5 * S) * see(w, 40.0); // turned in along its edges
  // ---- the patina: what the years laid on, sheet by sheet
  float a = vnoise(u * 0.9 + seed * 3.0), b = vnoise(u * vec2(3.1, 2.3) + seed), d = mix(0.5, vnoise(u * vec2(33.0, 1.9) + own.x * 50.0), see(w, 33.0)), e = mix(0.5, vnoise(u * vec2(117.0, 7.0) + own.y * 50.0), see(w, 117.0)), k = mix(0.5, vnoise(u * 41.0 + seed), see(w, 41.0)), q = mix(0.5, vnoise(u * 190.0), see(w, 190.0));
  alb *= 1.0 + 0.14 * (own.z - 0.5) + 0.34 * (d - 0.5) + 0.20 * (e - 0.5) + 0.12 * (k - 0.5) + 0.14 * (q - 0.5); alb *= mix(vec3(1.05, 0.99, 0.93), vec3(0.97, 0.95, 1.07), smoothstep(0.30, 0.75, a * 0.75 + two.x * 0.35)); // browner here, violet there
  float cloud = vnoise(u * vec2(0.23, 0.34) + seed * 5.0 + 3.0) * 0.50 + a * 0.28 + vnoise(u * vec2(1.9, 0.8) + 41.0) * 0.22, bloom = smoothstep(0.50, 0.68, cloud), dusk = smoothstep(0.46, 0.30, cloud); alb = mix(alb, vec3(dot(alb, vec3(0.30, 0.45, 0.25))) * vec3(1.00, 0.985, 1.03) * 1.60, 0.70 * bloom * (0.55 + 0.9 * (d - 0.25))); alb *= 1.0 - 0.34 * dusk; // fog has laid a grey bloom on wide fields of it, between them it stayed dark
  vec2 r = runs(u.x, R - f.y, 0.52, w, seed + course * 3.0); alb *= 1.0 - 0.38 * r.x * side * smoothstep(0.35, 0.95, own.w); float chalk = r.y * side * smoothstep(0.35, 0.8, two.y) * 0.5;
  float fleck = smoothstep(0.80, 0.90, vnoise(u * vec2(150.0, 90.0) + 7.0) * 0.8 + 0.25 * d) * see(w, 150.0); alb *= 1.0 - 0.5 * fleck;
  // ---- pierced: round holes, a burr round each, dark behind, and on the wall back there the dots of sun that came through
  float open = 0.0;
  if (kind > 0.5 && kind < 1.5) { vec2 h = u / F.z, m = (floor(h) + 0.5 - h) * F.z; float z = sat(vG + dot(grow, m) + 0.16 * (rnd4(floor(h) + 3.0).x - 0.5)), rad = z < 0.03 ? 0.0 : (0.12 + 0.28 * z) * F.z, l = length(m), fine = sat(2.3 - 2.6 * w / F.z), mean = 3.1416 * (0.12 + 0.28 * vG) * (0.12 + 0.28 * vG) * smoothstep(0.0, 0.12, vG); open = mix(mean, sat((rad - l) / w + 0.5), fine);
    float burr = smoothstep(rad + 0.0055, rad + 0.0015, l) * (1.0 - open) * fine * see(w, 110.0); g -= m / max(l, 1e-4) * burr * 0.45; alb *= 1.0 - 0.22 * burr; alb *= 1.0 - 0.30 * fine * smoothstep(0.0, 0.05, -m.y) * smoothstep(rad + 0.004, rad, abs(m.x)) * step(rad, l) * (0.4 + 0.6 * k); /* wet below each hole */
    vec3 s = vec3(dot(L, T), dot(L, U), max(dot(L, N0), 0.05)), v = vec3(dot(V, T), dot(V, U), max(dot(V, N0), 0.10)); vec2 p = u - v.xy / v.z * H.x + s.xy / s.z * H.x, n = (fract(p / F.z) - 0.5) * F.z; float spot = sat((rad - length(n)) / (0.006 + w) + 0.5) * step(0.05, dot(L, N0)); alb = mix(alb, mix(vec3(0.010, 0.009, 0.008), vec3(0.055, 0.045, 0.038), spot * fine), open); lit *= mix(1.0, mix(mean, spot, fine), open); ao *= 1.0 - 0.72 * open; rough = mix(rough, 0.95, open); }
  // ---- pressed: bosses on every other field of a chessboard, row by row outwards and inwards: a flat ring and a small dome in it
  float boss = 0.0;
  if (kind > 1.5) { vec2 h = vec2(u.x / G.x, u.y / F.w), i = floor(vec2(h.x + h.y, h.y - h.x + 1.0) * 0.5), m = (vec2(i.x - i.y + 0.5, i.x + i.y + 0.5) - h) * vec2(G.x, F.w); float z = sat(1.25 * (vG + dot(grow, m)) + 0.20 * (rnd4(i + 11.0).y - 0.5)), rad = 0.032 + 0.014 * z, l = length(m), t = l / rad, out_ = mod(i.x + i.y, 2.0) * 2.0 - 1.0, fine = sat((0.080 - w) / 0.034), deep = smoothstep(0.03, 0.22, z) * (0.45 + 0.55 * z);
    float way = t < 0.56 ? -1.15 * sin(t / 0.56 * 3.1416) : t < 1.10 ? 0.95 * sin((t - 0.56) / 0.54 * 6.2832) : 0.0; boss = deep * fine * step(t, 1.10); g -= m / max(l, 1e-4) * way * out_ * boss * 0.80; float hollow = exp(-pow((t - 0.62) * 6.0, 2.0)) + (out_ < 0.0 ? 0.7 * smoothstep(0.6, 0.0, t) : 0.0); ao *= 1.0 - 0.40 * hollow * boss; alb *= 1.0 - 0.34 * hollow * boss + boss * smoothstep(1.05, 0.25, t) * (out_ > 0.0 ? 1.15 : -0.42); alb *= 1.0 - 0.10 * vG * (1.0 - fine); } // what stands out is rubbed by wind and rain and pale, what lies deep stays dark
  // ---- joints: open and black, with a crust of bloom on both lips, green where the water stands longest
  float half_ = 0.5 * G.w, jx = lineOf(c.x, half_ * (0.30 + 0.45 * own.y), fw.x), jy = lineOf(c.y, half_ * (0.55 + 0.45 * two.z), fw.y), line = max(jx, jy), lip = (exp(-c.y / (0.010 + 0.020 * b)) + 0.55 * exp(-c.x / 0.012) * step(0.4, two.w)) * smoothstep(0.25, 0.75, 0.55 * b + 0.45 * k + 0.25 * own.x);
  lip = mix(0.15, lip, see(w, 20.0)) * age; vec3 crust = mix(vec3(0.150, 0.142, 0.122), vec3(0.085, 0.130, 0.098), smoothstep(0.45, 0.75, a * 0.5 + two.y * 0.5)); float pale = sat(0.75 * lip + chalk) * (1.0 - open); alb = mix(alb, crust * (0.8 + 0.4 * q), pale);
  float wet = smoothstep(0.62, 0.80, 0.5 * vnoise(u * vec2(1.3, 0.8) + 77.0) + 0.5 * b) * age * (1.0 - open); alb = mix(alb, alb * vec3(0.78, 1.10, 0.94), 0.7 * wet);
  alb = mix(alb, vec3(0.008, 0.007, 0.006), line); lit *= 1.0 - 0.85 * line; ao *= 1.0 - 0.6 * line;
  // ---- how it takes the light: a dull shine, brightest along folds and where hands of rain have rubbed it, none on crust and dirt
  float shine = (1.0 - pale) * (1.0 - line) * (1.0 - open) * (0.75 + 0.25 * a); metal = max(metal, 0.48 * shine); alb = min(alb / (1.0 - 0.48 * shine), vec3(0.7)); /* what it mirrors has the colour of the metal, brighter than the skin itself */ rough = mix(0.92, clamp(0.50 + 0.22 * (d - 0.5) + 0.26 * (b - 0.5) + 0.18 * (own.w - 0.5) - 0.10 * fold, 0.30, 0.80), shine); N = normalize(N - T * g.x - U * g.y);
}
`;
