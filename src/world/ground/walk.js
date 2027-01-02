import { GROUND as M } from '../heights.js';

// Sidewalks and aprons of poured concrete, a piece of the ground shader (streets.js).
// San Francisco pours them in squares of three feet, scored with a tool that rounds both edges. Every owner mends the squares before his own house, so fields of them differ in age, and a field always ends at a joint.
// In height: the joint is a groove full of dirt, weeds stand in it, gum and stains lie on top, a crack stops at the joint where the next square begins.
export const SLABS = /* glsl */`
    bool walk = m == ${M.WALK}; vec2 sz = walk ? vec2(0.914) : vec2(1.5, 1.9), cl = g / sz, id = floor(cl), fc = cl - id - 0.5, at = fc * sz, d = (0.5 - abs(fc)) * sz, sgn = sign(fc), th = chanced(id + 5.0) - 0.5, jn2 = floor(cl + 0.5);
    float r = hash12(id + 3.7), ln = hash12(floor((id + 2.0) / 8.0) + 0.5), age = 0.0, old = inG ? 0.5 : 1.0, soft = sat(1.5 - px * 60.0), edge = min(d.x, d.y); bool plain = !walk && sub == 1; // an apron is one piece
    // Every seventh joint is a real gap with a strip of tarred felt in it, the others are scored a finger deep.
    vec2 gap = walk ? step(mod(jn2 + vec2(0.0, 3.0), 7.0), vec2(0.5)) : vec2(0.0), gw = mix(vec2(0.0030), vec2(0.0066), gap), ct = vec2(band(d.x + 0.0012 * (n4 - 0.5), -0.001, gw.x, qW.x), band(d.y + 0.0012 * (n4 - 0.5), -0.001, gw.y, qW.y)); float line = plain ? 0.0 : max(ct.x, ct.y), felt = plain ? 0.0 : max(ct.x * gap.x, ct.y * gap.y);
    if (inG) c = c / vec3(0.398, 0.383, 0.354) * refl * 0.88 * mix(vec3(1.055, 1.0, 0.975), vec3(1.01, 1.0, 0.985), smoothstep(0.24, 0.42, refl));
    if (walk && inG) c *= (0.95 + 0.10 * r) * (r > 0.975 ? 1.10 : r < 0.02 ? 0.88 : 1.0);
    else if (walk) { // squares poured together are all but alike: 3 to 6 parts in a hundred between neighbours. Only what was broken out and poured anew last year is clearly paler
      float mend = hash12(floor((id + vec2(1.0, 2.0)) / vec2(2.0, 3.0)) + 71.0), young = max(step(0.985, r), step(0.965, mend)); age = clamp(0.62 * (0.5 - r) + (mend < 0.14 ? 0.45 : 0.0) + (r < 0.05 ? 0.30 : 0.0), -0.4, 1.0);
      c *= mix(PAVE0, PAVE1, 0.19 + 0.34 * ln) * mix(vec3(1.012, 1.0, 0.982), vec3(0.988, 1.0, 1.010), fract(ln * 13.0)) * (1.0 - 0.05 * step(0.5, vT.y)) * exp2(-0.19 * age) * mix(vec3(1.0), vec3(1.02, 0.995, 0.960), sat(age)) * (1.0 + 0.15 * young); }
    else if (plain) c *= inG ? vec3(0.93, 0.95, 0.97) : vec3(0.86, 0.87, 0.88); else c *= inG ? vec3(0.95 + 0.08 * r) : vec3((0.76 + 0.2 * r) * 0.9);
    // dirt knows no joints: soft dark places a stride or two across, where people walk, drip and park their bags
    { float grime = 0.50 * vnoise(p * 0.42 + 3.0) + 0.28 * vnoise(p * 1.25 + 31.0) + 0.22 * n2; c *= mix(vec3(1.0), vec3(0.79, 0.765, 0.73), smoothstep(0.40, 0.78, grime) * (walk ? 1.0 : 0.6) * old); }
    c *= 1.0 - (walk ? 0.07 : 0.06) * old * smoothstep(0.40, 0.75, f1) * (0.5 + 0.5 * n2);
    // the finisher drew a smooth frame round each square with his edging tool and broomed what lies inside
    float frame = plain || ln < 0.35 ? 0.0 : smoothstep(0.064, 0.056, edge + 0.004 * (n4 - 0.5)), ridge = plain || ln < 0.35 ? 0.0 : band(edge + 0.004 * (n4 - 0.5), 0.056, 0.061, px) * soft; c *= 1.0 + 0.030 * frame - 0.055 * ridge;
    vec2 curve = plain ? vec2(0.0) : sgn * smoothstep(0.014, 0.0022, d) * 0.62; float heave = r > 0.90 && walk ? 3.2 : 1.0; vec2 lean = (walk ? 0.013 : 0.006) * th * heave * old;
    // one square in nine has broken, straight through or across a corner
    float brk = 0.0; if (walk && px < 0.05) { vec2 h = chanced(id + 21.0); float an = h.y * 6.2832, e = dot(at, vec2(cos(an), sin(an))) - 0.62 * (fract(h.x * 77.0) - 0.5) + 0.055 * (kinks(p * 5.0).x - 0.5) + 0.016 * (kinks(p * 31.0 + 5.0).x - 0.5), cw1 = 0.0006 + 0.0019 * vnoise(p * 3.3 + 41.0), w1 = max(cw1, px * 0.7); brk = smoothstep(w1, w1 * 0.25, abs(e)) * min(1.0, cw1 / w1) * step(0.885, h.x); }
    c *= 1.0 - 0.70 * max(brk, k * crk * (walk ? step(0.5, fract(r * 37.0)) : 1.0)); // the next square is another piece, so that no crack closes to a ring
    // what has been spilt, and what the leaves of a tree leave behind
    float drip = vnoise(p * 1.7 + 13.0), spilt = smoothstep(0.66, 0.78, 0.72 * drip + 0.28 * n3) * (0.35 + 0.65 * n2), zone2 = smoothstep(0.55, 0.75, vnoise(p * 0.11 + 27.0)), print = smoothstep(0.10, 0.04, spot.x * (1.0 + 0.8 * abs(fract(spot.z * 7.0) - 0.5)) + 0.030 * (n4 - 0.5)) * step(0.62, spot.w) * zone2 * soft; if (walk) c *= (vec3(1.0) - vec3(0.13, 0.15, 0.17) * old * spilt) * mix(vec3(1.0), vec3(0.84, 0.74, 0.60), print * 0.75 * old);
#ifdef GROWN
    // below a tree: brown from wet leaves, earth washed out of the pit, and the leaves of this week
    if (sub == 3) { float under2 = smoothstep(0.95, 0.10, pit + 0.50 * (n2 - 0.5) + 0.22 * (n3 - 0.5)) * smoothstep(1.0, 0.72, pit), earth = smoothstep(0.20, 0.0, pit + 0.16 * (n3 - 0.5)); if (under2 < 0.012) discard; c *= mix(vec3(1.0), vec3(0.60, 0.545, 0.465), under2 * (0.50 + 0.50 * n1)); c = mix(c, vec3(0.085, 0.064, 0.045) * (0.7 + 0.6 * n4), earth * 0.75);
      if (px < 0.03) for (int i = 0; i < 2; i++) { vec2 lq = p / 0.088 + float(i) * vec2(0.37, 0.71), li = floor(lq), lh = chanced(li + float(i) * 17.0); if (fract(lh.x * 13.7 + lh.y * 5.0) > 0.30 * under2 * under2) continue; float la = lh.y * 6.283; vec2 lv = (lq - li - 0.5 - (lh - 0.5) * 0.44) * 0.088, lw = vec2(dot(lv, vec2(cos(la), sin(la))), dot(lv, vec2(-sin(la), cos(la)))); float big = 0.55 + 0.55 * fract(lh.x * 31.0 + lh.y * 7.0), ll = length((lw + vec2(0.0, 7.0 * lw.x * lw.x)) / (big * vec2(0.021, 0.0092 * (1.15 - 12.0 * abs(lw.x))))) + 0.5 * (n4 - 0.5), on2 = smoothstep(1.0 + px * 40.0, 1.0 - px * 40.0, ll) * sat(1.6 - px * 55.0); /* some whole, some crumbled, all bent */
        c = mix(c * (1.0 - 0.20 * smoothstep(1.5, 1.0, ll) * sat(1.6 - px * 55.0)), mix(vec3(0.150, 0.106, 0.062), vec3(0.084, 0.072, 0.044), fract(lh.x * 5.1)) * (0.62 + 0.76 * fract(lh.y * 9.3)) * (0.80 + 0.35 * sat(0.5 + 45.0 * lw.y)), on2); } }
    // an apron: black of tyres that turn in and out, across it from the gutter to the door
    if (plain) { vec2 u9 = abs(vec2(gX.z * qY.y - gY.z * qX.y, gY.z * qX.x - gX.z * qY.x)); float t9 = u9.x > u9.y ? g.y : g.x, band9 = 0.72 * vnoise(vec2(t9 * 1.45, 3.0)) + 0.28 * vnoise(vec2(t9 * 7.0, 5.0)); c *= 1.0 - 0.30 * smoothstep(0.46, 0.74, band9) * (0.45 + 0.55 * n2) * smoothstep(3.2, 0.3, dc); }
#endif
    // rust where a post or a meter stands by the curb, drawn down to the gutter
    if (walk && !inG) { float q = smoothstep(0.62, 0.20, dc) * smoothstep(0.16, 0.24, dc), cellr = hash12(floor(p / 5.5) + 13.0); vec2 o = (fract(p / 5.5) - 0.5) * 5.5; float run1 = smoothstep(0.17, 0.03, length(o) + 0.12 * (n3 - 0.5) + 0.05 * (n4 - 0.5)); c = mix(c, c * vec3(0.92, 0.62, 0.40), q * run1 * step(0.55, cellr) * 0.8); }
    if (walk) c = mix(c, c * (inG ? vec3(0.88, 0.83, 0.74) : vec3(0.84, 0.79, 0.70)), smoothstep(inG ? 0.6 : 0.75, 0.1, dc + 0.25 * (n2 - 0.5)) * 0.5);
#ifdef GROWN
    // a driveway: two grey paths of tyres, and oil where the engine stands
    if (!walk && !plain && vG.z > 1.1 && vG.z < 3.2) { float path2 = smoothstep(0.34, 0.10, abs(abs(vG.x) - 0.74) + 0.10 * (n2 - 0.5)), o8 = smoothstep(0.36, 0.04, length(vec2(vG.x, (fract(vG.y / 4.8 + 0.3) - 0.5) * 3.1)) + 0.34 * (n3 - 0.5) + 0.12 * (n4 - 0.5)) * step(0.35, hash12(floor(vG.zw * 20.0 + 0.5))); c *= (1.0 - path2 * (0.05 + 0.15 * n1)) * (1.0 - 0.48 * o8); rough -= 0.12 * o8; }
#endif
    // chewing gum: few, dark, as big as a coin, most of them where people wait
    float gr = 0.009 + 0.012 * fract(spot.w * 23.0), gum = smoothstep(gr + 0.002, gr - 0.002, spot.x + (n4 - 0.5) * 0.009) * step(0.975 - 0.26 * smoothstep(0.50, 0.82, vnoise(p * 0.06 + 17.0)), spot.z) * sat(1.5 - px * 60.0); c = mix(c, vec3(0.062, 0.060, 0.058), gum * (0.45 + 0.40 * fract(spot.z * 41.0)));
    // the joints: dirt in the groove and along it, here and there weeds
    c *= 1.0 - 0.13 * old * smoothstep(0.075, 0.0, edge + 0.05 * (n3 - 0.5)) * (plain ? 0.0 : n2); c = mix(c, mix(vec3(0.052, 0.047, 0.040), vec3(0.030, 0.028, 0.026), felt), line * mix(0.80, 0.94, felt));
    float tuft = smoothstep(0.50, 0.76, vnoise(p * 5.3 + 21.0) * 0.72 + n4 * 0.28), wd = 0.002 + 0.014 * tuft, weeds = plain || !walk ? 0.0 : smoothstep(wd, wd * 0.35, edge + 0.010 * (n4 - 0.5)) * smoothstep(0.58, 0.70, vnoise(g * 0.23 + 9.0)) * sat(1.6 - px * 70.0); c = mix(c, mix(vec3(0.058, 0.070, 0.028), vec3(0.130, 0.112, 0.070), n2), weeds * sat(tuft * 1.6) * 0.75);
    // somebody's name, pressed in by the contractor: one square in thirty, in a corner
    if (walk && fract(r * 91.7) < 0.033 && px < 0.004) { vec2 q = at + vec2(0.29, 0.31); if (abs(q.x) < 0.085 && abs(q.y) < 0.024) { vec2 v = vec2(q.x / 0.0105, q.y / 0.021 + 0.02), u = fract(v) - 0.5; float ch = hash12(floor(v) + id), bar = max(step(abs(abs(u.x) - 0.26), 0.09) * step(abs(u.y), 0.36) * step(0.25, ch), step(abs(abs(u.y) - 0.30 * step(0.4, fract(ch * 7.0))), 0.07) * step(abs(u.x), 0.30)) * step(0.12, fract(ch * 31.0)); c *= 1.0 - 0.20 * bar * sat(1.6 - px * 500.0); } }
    micro = gridN(s.n.xy); nn = micro * (0.85 - 0.35 * frame) * (1.0 - 0.8 * gum) * (1.0 - line) + gridN((curve * soft + lean) * (1.0 - line)) + vec3(0.0, 0.0, 1e-5); rough = mix(rough - 0.05 * frame - 0.16 * gum, 0.95, line); cav *= 1.0 - 0.45 * line;
`;
