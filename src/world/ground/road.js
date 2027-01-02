// How a roadway has aged: pieces of the ground shader (streets.js), used for streets grown from facts and for the measured block at Hyde and Lombard alike.
// Everything here follows the street, not the map: lat and al are metres across and along it, so a crack runs across all lanes, a seam lies between two of them, and oil where an engine has stood.
// The order of things in height: cracks and joints are open and full of dust, tar lies over them a few millimetres thick, silt lies over both in the gutter.

// Noise with its slope in one look at the picture of chance numbers (engine/common.js): x the value, yz how it rises.
export const SLOPES = /* glsl */`
vec2 chanced(vec2 i) { return texelFetch(tNoise, ivec2(i) & 255, 0).xw; } // two chance numbers for a square of any grid, from the picture of them: the driver copies every function to every place where it is called, and working them out takes it four times as long
vec3 vrise(vec2 p) { vec2 i = floor(p), f = p - i, u = f * f * (3.0 - 2.0 * f), d = 6.0 * f * (1.0 - f); vec4 c = texelFetch(tNoise, ivec2(i) & 255, 0); vec2 a = mix(c.xz, c.yw, u.x); return vec3(mix(a.x, a.y, u.y), d.x * mix(c.y - c.x, c.w - c.z, u.y), d.y * (a.y - a.x)); }
`;

// Three lines of one street near this spot: how far they are (e0 to e2, signed, metres), how much of each there is here (on) and whether it has been poured full of tar (seal).
// Asphalt: cracks across the street every five metres or so, the seam the paver left between two lanes, and a crack in the track of the wheels. Concrete: the joints between its slabs, and a crack through the middle of some.
// Gives k (open crack), tar, worn (stones broken out beside a crack) and lip (slopes across and along the street).
export const LINED = /* glsl */`
  float tar = 0.0, worn = 0.0, lanes2 = 3.3; vec2 lip = vec2(0.0), bend = vec2(0.0), rags = vec2(0.0), rd = abs(lat) < 90.0 ? vec2(lat, al) : g;
#ifdef GROWN
  lanes2 = max(1.0, float(int(vT.w + 0.5) & 15)) * 1.65;
#endif
  if (road && px < 0.14) { bend = kinks(p * 11.0) - 0.5; rags = kinks(p * 43.0 + 5.0) - 0.5; }
  if (lined && px < 0.14) {
    vec3 e, on, seal, wide; float i0, i1, i2;
    if (slabs) {
      i0 = floor(rd.y / 6.1 + 0.5); i1 = floor(rd.x / 3.35 + 0.5); vec2 q = floor(rd / vec2(3.35, 6.1)), h = chanced(q + 11.0), v = rd - (q + 0.5) * vec2(3.35, 6.1); i2 = q.x + q.y * 7.0;
      e = vec3(rd.y - i0 * 6.1 + bend.y * 0.010, (inG ? abs(rd.x) - 3.35 : rd.x - i1 * 3.35) + bend.x * 0.010, v.y - (h.x - 0.5) * 2.2 - (h.y - 0.5) * 0.9 * v.x - 0.70 * (vnoise(vec2(rd.x * 0.8, i2)) - 0.5) - 0.20 * (vnoise(vec2(rd.x * 2.9, i2 + 5.0)) - 0.5) + bend.y * 0.060);
      on = vec3(1.0, lat > 90.0 ? 0.0 : 1.0, step(0.62, fract(h.x * 7.3 + h.y * 3.1))); seal = vec3(smoothstep(0.30, 0.42, vnoise(vec2(rd.x * 0.9, i0 * 5.1))), smoothstep(0.30, 0.42, vnoise(vec2(rd.y * 0.45, i1 * 5.1 + 40.0))), step(0.45, h.y)); wide = vec3(0.35, 0.35, 1.0);
    } else {
      i0 = floor(rd.y / 5.3); float j0 = floor(rd.x / 9.4 + 0.5), s1 = rd.x + lanes2, mid0 = rd.x - j0 * 9.4; vec2 h = chanced(vec2(i0 + 17.0, j0 * 7.0 + 3.0)); i1 = floor(s1 / 3.3 + 0.5); i2 = floor(s1 / 1.65);
      e = vec3(rd.y - (i0 + 0.22 + 0.56 * h.x) * 5.3 - 0.95 * (vnoise(vec2(rd.x * 0.55, i0 * 7.3 + j0)) - 0.5) - 0.24 * (vnoise(vec2(rd.x * 2.3, i0 * 3.1 + 9.0)) - 0.5) - (h.y - 0.5) * 0.30 * mid0 + bend.y * 0.055,
        s1 - i1 * 3.3 + 0.07 * (vnoise(vec2(rd.y * 0.31, i1 * 9.1)) - 0.5) + bend.x * 0.022, s1 - (i2 + 0.5) * 1.65 - 0.62 * (vnoise(vec2(rd.y * 0.27, i2 * 7.7)) - 0.5) - 0.18 * (vnoise(vec2(rd.y * 1.7, i2 * 3.3)) - 0.5) + bend.x * 0.055);
      on = vec3(smoothstep(0.40, 0.58, vnoise(vec2(rd.x * 0.40 + h.y * 50.0, i0 * 5.7))) * smoothstep(4.7, 4.0, abs(mid0)), smoothstep(0.42, 0.60, vnoise(vec2(rd.y * 0.13, i1 * 5.3 + 3.0))), smoothstep(0.63, 0.73, vnoise(vec2(rd.y * 0.094 + 30.0, i2 * 4.9)))) * aged * smoothstep(vec3(-0.12), vec3(0.12), vec3(fract(h.x * 91.0), hash12(vec2(i1, 3.3)), hash12(vec2(i2, 8.1))) - 0.82 * (lat < 90.0 ? jn : 0.0)); // a crossing is paved in one go and has few of them
      float kept = smoothstep(0.46, 0.50, vnoise(p * 0.0085 + 40.0)); seal = kept * step(vec3(0.30, 0.45, 0.25), vec3(fract(h.x * 37.0), hash12(vec2(i1, floor(rd.y / 31.0))), hash12(vec2(i2 + 9.0, floor(rd.y / 23.0))))); wide = vec3(1.0); // whole blocks have been sealed, others never
    }
    vec3 way = vec3(vnoise(vec2(rd.x * 1.9, i0 + 20.0)), vnoise(vec2(rd.y * 1.3, i1 + 50.0)), vnoise(vec2(rd.y * 1.6, i2 + 90.0))), d = abs(e), da = abs(e + vec3(rags.y, rags.x, rags.x) * 0.012), gape = clamp(way * 1.5 - 0.62 + 0.55 * (n3 - 0.5) + 0.50 * (n4 - 0.5), 0.0, 1.0), cw3 = (0.0004 + 0.0056 * gape * gape) * on / wide, /* from a hair to the width of a finger, and back within a stride */ pw = max(cw3, vec3(px * 0.75)), ln = smoothstep(pw, pw * 0.2, da) * min(vec3(1.0), cw3 / pw);
    vec3 bald = smoothstep(vec3(0.46), vec3(0.72), way.yzx * 0.50 + 0.28 * n2 + 0.22 * n3), /* where tyres have rubbed the band away */ tw = (0.008 + 0.034 * way) * (0.72 + 0.56 * n3) * mix(vec3(1.0), wide, 0.6), soft = vec3(max(0.005, px * 0.5)), bar = smoothstep(tw + soft, tw - soft, d + (n4 - 0.5) * 0.016) * seal * smoothstep(0.10, 0.45, on) * min(vec3(1.0), 2.0 * tw / px) * (1.0 - 0.80 * bald); ln *= 1.0 - 0.94 * seal * (1.0 - bald);
    k = max(ln.x, max(ln.y, ln.z)); tar = max(bar.x, max(bar.y, bar.z)); vec3 side = smoothstep(0.045, 0.004, d + (n4 - 0.5) * 0.030) * on * (1.0 - seal) * smoothstep(0.48, 0.70, way.zxy); worn = max(side.x, max(side.y, side.z));
    vec3 rim = (seal * smoothstep(0.1, 0.5, on) * sat(1.0 - abs(d - tw) / 0.008) * 0.34 - (1.0 - seal) * on * smoothstep(0.012, 0.0, d) * 0.45) * sign(e); lip = vec2(rim.y + rim.z, rim.x) * sat(1.5 - px * 260.0);
  }
`;

// What traffic has made of it. ab: metres from the middle of the lane, plus 1.65. run: how much of this there is here.
export const DRIVEN = /* glsl */`
      float run = lat > 90.0 ? 0.0 : 1.0 - 0.8 * jn, off = abs(ab - 1.65), drag = vnoise(vec2(rd.x * 9.0, rd.y * 0.055 + 3.0)), wheel = exp(-sq((off - 0.80) / 0.31)) * (0.74 + 0.40 * drag) * run, crown = exp(-sq(off / 0.45)) * run, wait = ahead < 90.0 ? smoothstep(23.0, 9.0, ahead) * smoothstep(1.5, 5.0, ahead) : smoothstep(0.0, 0.45, jn) * smoothstep(1.0, 0.72, jn), side = lat < 0.0 ? 7.0 : 31.0;
      float drip = smoothstep(0.38, 0.80, 0.34 * vnoise(vec2(rd.x * 3.1, rd.y * 0.075)) + 0.26 * vnoise(vec2(rd.x * 9.0, rd.y * 0.9)) + 0.22 * n3 + 0.18 * n4) * crown * (0.30 + 0.70 * wait); /* single drops, so many that they run together: no smear */ c *= 1.0 - 0.21 * wheel + 0.075 * crown * (1.0 - wait) - 0.10 * crown * wait * (0.6 + 0.8 * n1) - 0.22 * drip; rough -= 0.10 * wheel + 0.08 * drip; float slick = 0.45 * wheel;
      // Where cars stand for the night: one dark place under each engine, some old and pale, some fresh, and drops around it.
      float stand = smoothstep(2.6, 2.0, dc) * smoothstep(0.30, 0.60, dc) * (1.0 - jn), bi = floor(rd.y / 6.3); vec2 bh = chanced(vec2(bi, side)), bo = vec2(dc - 1.22 - 0.30 * (bh.y - 0.5), (rd.y - (bi + 0.30 + 0.40 * bh.x) * 6.3) * 0.72); float bd = length(bo) + 0.24 * (n3 - 0.5) + 0.10 * (n4 - 0.5), br = 0.13 + 0.30 * fract(bh.y * 9.7), much = smoothstep(0.30, 1.0, fract(bh.x * 7.7 + bh.y * 3.1)), pool = stand * much * (0.55 * smoothstep(br * 1.5, br * 0.4, bd) + 0.45 * smoothstep(br * 0.6, br * 0.1, bd));
      float dr = 0.007 + 0.034 * spot.z * spot.z, drop = smoothstep(dr, dr * 0.3, spot.x + (n4 - 0.5) * 0.022) * step(0.965 - 0.45 * max(stand * smoothstep(1.1, 0.3, bd) * much, drip), spot.w) * sat(1.4 - px * 40.0); pool = max(pool, drop * (0.35 + 0.5 * fract(spot.w * 37.0))); c *= 1.0 - 0.62 * pool; rough -= 0.16 * pool;
`;

// Cracks, tar and what the rain has washed to the curb. Comes after the colour of the stone.
export const FILLED = /* glsl */`
      float dust = smoothstep(2.4, 0.6, dc) * 0.6 + 0.4 * n1; c *= 1.0 - 0.30 * worn; c = mix(c, mix(vec3(0.020, 0.019, 0.018), vec3(0.088, 0.076, 0.060), dust * 0.55), k * 0.93); cav *= 1.0 - 0.55 * k;
      vec3 bump1 = vrise(p * 1.15 + 7.0), bump2 = vrise(p * 4.1 + 3.0); vec2 sway = bump1.yz * 0.016 + bump2.yz * 0.012; // the whole surface is a little uneven, over a metre and over a hand's breadth
      float flat0 = (1.0 - slick) * (1.0 - 0.78 * tar) * (1.0 - 0.5 * worn); nn = micro * flat0 + vec3(sway.x, 0.0, sway.y) + STREETN(lip);
      c = mix(c, vec3(0.0350, 0.0345, 0.0340) * (0.70 + 0.6 * n3) + 0.020 * sat(n1 * 1.6 - 0.5), tar * 0.95); rough = mix(rough, 0.66 + 0.20 * n2, tar); cav = mix(cav, 1.0, tar);
      float silt = smoothstep(0.52, 0.03, dc + 0.36 * (n1 - 0.5) + 0.22 * (n2 - 0.5) + 0.14 * (n3 - 0.5)), stream = smoothstep(0.66, 0.74, vnoise(vec2(rd.y * 0.021, side))) * step(dc, 1.0), sw = 0.045 + 0.055 * vnoise(vec2(rd.y * 0.9, side + 3.0)), wet = stream * smoothstep(sw, sw * 0.55, abs(dc - 0.07 - 0.08 * vnoise(vec2(rd.y * 0.55, side + 8.0))) + 0.035 * (n3 - 0.5));
      c = mix(c, vec3(0.128, 0.112, 0.090) * (0.60 + 0.55 * n3 + 0.25 * n4), silt * 0.66); rough = mix(rough, 0.95, silt); nn *= 1.0 - 0.35 * silt; c *= 1.0 - 0.52 * max(wet, 0.55 * stream * smoothstep(0.34, 0.10, dc + 0.14 * (n2 - 0.5))); rough = mix(rough, 0.09, wet * 0.92); nn *= 1.0 - 0.93 * wet; cav = mix(cav, 1.0, wet); // one street in four has somebody who hoses his doorstep
`;
