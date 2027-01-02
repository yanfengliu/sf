// What lies between the bones of a cat and its skin: ribs, muscles, belly, skull, cheeks, toes. Each is an egg or a rod that hangs on one bone or between two, so that it goes with every pose; where they meet they run into each other. No three.js.
// Millimetres, in the place they have in the standing cat (bones.js).
import { B, NAMES, REST, TILT, about, blend, deep, dirOfHead, inv, mul, ofHead, turn } from './bones.js';

const { hypot, min, max, abs, sqrt, exp } = Math, HEAD = about(1, 0, 0, TILT), BACK = [0, -0.25, -1], DOWN = [0, -1, -0.25];
// K: { fat, jowl, limb }: how round it is, how broad its cheeks are, how stout its legs are. From a pose (pose.js, flesh): paws: [fore, hind] how big its paws are against those it stands on: folded in sleep they are small and flat; soles: false: no bare pads, where nobody sees a paw from below; muzzle: how broad the cushions of its whiskers are; ruff: how long the hair of cheek and thigh is
export function flesh(K = {}) {
  const { fat = 1, jowl = 1, limb = 1, paws = null, soles = true, muzzle = 1, ruff = 1 } = K, l1 = limb, l2 = 0.5 + 0.5 * limb, L = [], two = f => { for (const m of [1, -1]) f(m, m > 0 ? 'L' : 'R'); }; let g = 0, G = 0, leg = 0, limb_ = 0;
  const group = k => { g++; G = k; }; // what follows is joined among itself with its own k, and then as a whole to all before it with this one
  const egg = (bone, k, c, r, o = {}) => { const [a, b, t] = Array.isArray(bone) ? bone : [bone, bone, 0]; L.push({ egg: true, leg, limb: limb_, g, G, a: B[a], b: B[b], t, k, c, r, q: o.q ?? [0, 0, 0, 1], hair: o.hair ?? 18, comb: o.comb ?? BACK, ...o }); };
  const rod = (bone, k, p, q, r0, r1, o = {}) => { const [a, b] = Array.isArray(bone) ? bone : [bone, bone]; L.push({ egg: false, leg, limb: limb_, g, G, a: B[a], b: B[b], t: 0, k, p, q: q, r0, r1, hair: o.hair ?? 18, comb: o.comb ?? BACK, ...o }); };
  const D = Math.PI / 180, rx = a => about(1, 0, 0, a * D), rz = a => about(0, 0, 1, a * D), ry = a => about(0, 1, 0, a * D);

  // ---- trunk
  egg('ribF', 0, [0, 180, 96], [33, 53, 46], { hair: 20 });
  egg(['ribF', 'ribB', 0.6], 22, [0, 182, 48], [38 * (0.7 + 0.3 * fat), 54, 52], { hair: 19 });
  egg('ribB', 22, [0, 185, 2], [40 * (0.6 + 0.4 * fat), 51, 50], { hair: 20 });
  egg(['loinF', 'loinB', 0.3], 24, [0, 185 - 3 * (fat - 1), -46], [38 * fat, 49 * (0.8 + 0.2 * fat), 50], { hair: 21, soft: 1 });
  egg('loinB', 22, [0, 197, -88], [33 * (0.6 + 0.4 * fat), 40, 42], { hair: 21, soft: 0.6 });
  egg('pelvis', 20, [0, 206, -122], [32, 33, 38], { hair: 22 });
  group(16); rod(['ribF', 'ribB'], 1, [0, 224, 82], [0, 226, 20], 13, 13.5); rod(['ribB', 'loinF'], 1, [0, 226, 20], [0, 227, -42], 13.5, 13.5); rod(['loinF', 'pelvis'], 1, [0, 227, -42], [0, 225, -112], 13.5, 13); // the long muscles along the spine
  group(18);
  rod(['ribF', 'ribB'], 20, [0, 143, 122], [0, 146, 40], 19, 20, { hair: 24, comb: [0, -0.6, -0.8] }); // breastbone
  egg('ribF', 18, [0, 164, 140], [30, 28, 22], { hair: 24, comb: DOWN }); // front of the chest
  // ---- neck
  group(20); rod(['ribF', 'neck2'], 0, [0, 196, 112], [0, 203, 150], 31, 27, { hair: 22 }); rod(['neck2', 'head'], 16, [0, 203, 150], ofHead(0, -3, -50), 27, 25, { hair: 20 });
  rod(['ribF', 'neck3'], 16, [0, 220, 92], [0, 234, 160], 15, 15, { hair: 20 }); rod(['ribF', 'neck3'], 16, [0, 172, 140], [0, 198, 180], 20, 18, { hair: 22, comb: DOWN });
  // ---- tail
  limb_ = 5; group(14); for (let i = 0; i < 10; i++) { const p = REST.subarray(B['tail' + i] * 3, B['tail' + i] * 3 + 3), n = i < 9 ? REST.subarray(B['tail' + (i + 1)] * 3, B['tail' + (i + 1)] * 3 + 3) : [0, p[1] - 8, p[2] - 21]; rod(i < 9 ? ['tail' + i, 'tail' + (i + 1)] : 'tail9', 0.8, [...p], [...n], 9.6 - i * 0.52, 9.08 - i * 0.52, { hair: 18, comb: [0, -0.2, -0.98] }); }
  leg = 1; two((m, s) => {
    const F = (...p) => [m * p[0], p[1], p[2]], v = { hair: 11, comb: DOWN };
    // ---- fore leg
    limb_ = m > 0 ? 1 : 3;
    group(14); egg('scap' + s, 0, F(25, 205, 114), [10, 40, 22], { q: mul(rx(-32), rz(m * -11)), hair: 18 }); // shoulder blade with its muscles
    egg('scap' + s, 8, F(19, 231, 98), [7, 12, 16], { q: rx(-14), hair: 18 }); // its upper rim, which stands out over the back
    egg('arm' + s, 14, F(29, 170, 138), [14, 19, 16], { hair: 16, comb: DOWN }); // point of the shoulder
    rod(['arm' + s, 'arm' + s], 10, F(31, 166, 134), F(36, 121, 86), 16.5, 12.5, { hair: 14, comb: DOWN }); rod(['scap' + s, 'arm' + s], 12, F(28, 190, 96), F(37, 124, 80), 17, 11, { hair: 16, comb: DOWN }); egg(['scap' + s, 'arm' + s, 0.5], 16, F(31, 170, 114), [13, 24, 24], { hair: 16, comb: DOWN }); // upper arm, the big muscle behind it, and what fills the corner between them when the arm reaches ahead
    group(7); rod(['fore' + s, 'fore' + s], 0, F(36.5, 117, 80), F(34.8, 74, 87), 10.6 * l2, 8.4 * l1, v); rod(['fore' + s, 'palm' + s], 0.8, F(34.8, 74, 87), F(34, 33, 91.5), 8.4 * l1, 7.3 * l1, { ...v, hair: 9 }); egg('fore' + s, 9, F(37.5, 98, 86.5), [10.2 * l2, 24, 13.6 * l2], v); rod('fore' + s, 5, F(36.5, 110, 71), F(34.5, 46, 82.5), 6.4 * l2, 3.8 * l1, v); egg('fore' + s, 4, F(37, 124, 68), [5.4, 8, 6], { hair: 11, comb: DOWN }); // forearm, deeper than it is broad: muscles, the cords behind, the point of the elbow
    const foot = m > 0 ? 2 : 3; rod('palm' + s, 1.2, F(34, 31, 91.5), F(34, 14, 105), 7.6 * l1, 9.8 * l2, { ...v, hair: 7, foot }); egg('palm' + s, 4, F(34, 32, 91.5), [9 * l1, 6, 7.8], { ...v, hair: 8, foot }); egg('palm' + s, 4, F(34, 20, 101), [11.4, 7, 7.5], { ...v, hair: 7, foot }); egg('palm' + s, 1.6, F(36.5, 37, 81.5), [3, 3.4, 3], { hair: 0, comb: DOWN, pad: 1, foot }); // wrist, palm, and the small pad behind the wrist
    egg('palm' + s, 4, F(25.5, 27, 96), [3.2, 6, 3.6], { q: rx(-20), hair: 6, comb: DOWN }); // the thumb, high up on the inner side
    paw('palm' + s, 'toesF' + s, m, 34, 0, 1);
    // ---- hind leg
    limb_ = m > 0 ? 2 : 4;
    group(26); egg('pelvis', 0, F(21, 214, -108), [16, 21, 34], { q: rx(8), hair: 22 }); // rump
    rod(['pelvis', 'fem' + s], 14, F(24, 197, -110), F(35.5, 130, -80), 27, 15.5, { hair: 20, comb: DOWN }); rod(['pelvis', 'tib' + s], 15, F(21, 194, -145), F(33, 118, -102), 21, 13.5, { hair: 20 * ruff, comb: DOWN }); egg('fem' + s, 14, F(31, 158, -110), [18, 36, 32], { q: rx(-22), hair: 20 * ruff, comb: DOWN }); // thigh: before, behind, outside
    egg('tib' + s, 11, F(35.5, 119, -75), [11, 13, 11], { hair: 13, comb: [0, -0.5, -0.87] }); // knee: the hair of the thigh runs on over it and down the shin
    rod(['tib' + s, 'loinF'], 18, F(31, 134, -70), F(22, 156, -34), 9, 13, { hair: 22, comb: [m * 1.1, -0.7, -0.1], soft: 1 }); rod(['fem' + s, 'loinB'], 18, F(26, 150, -78), F(16, 170, -52), 14, 16, { hair: 22, comb: [m * 0.7, -0.8, -0.3], soft: 1 }); // the fold of skin from the knee to the belly
    group(9); rod(['tib' + s, 'tib' + s], 0, F(35, 115, -78), F(32, 82, -128), 12.6 * l2, 8.4 * l1, { hair: 13, comb: [0, -0.7, -0.7] }); rod(['tib' + s, 'met' + s], 0.8, F(32, 82, -128), F(30, 60, -161), 8.4 * l1, 7.4 * l1, { hair: 11, comb: [0, -0.7, -0.6] }); rod('tib' + s, 9, F(33, 110, -97), F(31, 82, -140), 11, 5, { hair: 13, comb: [0, -0.7, -0.6] }); // shank with its calf
    rod(['tib' + s, 'met' + s], 6, F(31, 86, -139), F(30, 64, -168), 3.8, 4.4, { hair: 10, comb: [0, -0.8, -0.4] }); egg('met' + s, 4, F(30, 63, -169.5), [5.8, 8, 7.4], { hair: 8, comb: DOWN }); // the tendon to the heel
    rod('met' + s, 2, F(30, 60, -161), F(30, 15, -133), 7 * l1, 8.6 * l2, { hair: 7.5, comb: DOWN, foot: foot + 2 }); paw('met' + s, 'toesH' + s, m, 30, -238.5, 0.97);
  });
  // toes: four, the middle two ahead of the others; under them the pads
  function paw(up, toes, m, x, z, g) { const foot = (z ? 4 : 2) + (m > 0 ? 0 : 1);
    [[-12.7, 114, 4.7], [-4.5, 121.5, 5.1], [4.5, 121.5, 5.1], [12.7, 114, 4.7]].forEach(([dx, dz, r]) => { const X = m * x + dx * g, Z = dz + z, o = { hair: 4.2, comb: [0, -0.6, 1], toe: 1, foot, tip: 1 }; rod([up, toes], 2.6, [m * x + dx * 0.72, 12, Z - 15], [X, 11, Z - 4], r * 1.05, r * 1.12, o); rod(toes, 0.8, [X, 10.6, Z - 4], [X + dx * 0.04, 6.4, Z + 3.4], r * 1.1, r * 1.06, o); egg(toes, 0.8, [X, 9.6, Z - 0.6], [r * 1.1, r * 1.14, r * 1.5], o); egg(toes, 0.9, [X, 2.75, Z + 1.2], [r * 0.5, 2.65, r * 0.7], { hair: 0, comb: DOWN, pad: 1, foot, tip: 1 }); });
    egg([up, toes, 0.5], 3, [m * x, 10.8, 99 + z], [12 * g, 7.8, 7.6 * g], { hair: 5, comb: [0, -1, -0.15], foot, tip: 1 }); egg(toes, 1.4, [m * x, 3.1, 102.2 + z], [6 * g, 3.1, 4.1 * g], { hair: 0, comb: DOWN, pad: 1, foot, tip: 1 }); for (const e of [-1, 1]) egg(toes, 1.4, [m * x + e * 5.1 * g, 3, 100.2 + z], [2.8, 3, 3.3], { hair: 0, comb: DOWN, pad: 1, foot, tip: 1 }); // the ball of the paw in fur, and under it the big pad
  }
  if (paws) for (const p of L) { // the paws drawn together towards wrist and ball, and pressed flat from the back of the paw
    if (!p.foot || p.foot > 3 && !p.tip) continue; const m = p.foot % 2 ? -1 : 1, hind = p.foot > 3, g = paws[hind ? 1 : 0], W = hind ? [m * 30, 14, -137] : [m * 34, 32, 92], n = [0, 0.62, 0.785], to = q => { const d = [q[0] - W[0], q[1] - W[1], q[2] - W[2]], a = (d[1] * n[1] + d[2] * n[2]) * 0.14; return d.map((v, i) => W[i] + g * (v - n[i] * a)); };
    if (p.egg) { p.c = to(p.c); p.r = [p.r[0] * g, p.r[1] * g * 0.92, p.r[2] * g * 0.94]; } else { p.p = to(p.p); p.q = to(p.q); p.r0 *= g * 0.95; p.r1 *= g * 0.95; } }
  if (!soles) for (const p of L) if (p.pad) { delete p.pad; p.hair = 3.4; }
  leg = 0; limb_ = 0; skull(egg, rod, two, jowl, group, muzzle, ruff);
  return L.map(p => ({ ...p, R: p.egg ? max(...p.r) : hypot(p.p[0] - p.q[0], p.p[1] - p.q[1], p.p[2] - p.q[2]) / 2 + max(p.r0, p.r1) }));
}

// The head, in its own frame (middle between the eyes, z to the nose).
function skull(egg, rod, two, jowl, group, muzzle = 1, ruff = 1) {
  const e = (k, c, r, o = {}) => { if (!o.nose && !o.cut) { const top = deep(c[1] + r[1]), low = deep(c[1] - r[1]); c = [c[0], (top + low) / 2, c[2]]; r = [r[0], (top - low) / 2, r[2]]; } return egg(o.bone ?? 'head', k, ofHead(...c), r, { hair: 8, ...o, q: mul(HEAD, o.q ?? [0, 0, 0, 1]), comb: dirOfHead(...(o.comb ?? [0, 0.5, -1])), from: NOSE, face: 1 }); }, lower = (q, o) => o.nose || o.cut ? q : [q[0], deep(q[1]), q[2]], d = (k, a, b, r0, r1, o = {}) => rod(o.bone ?? 'head', k, ofHead(...lower(a, o)), ofHead(...lower(b, o)), r0, r1, { hair: 8, ...o, comb: dirOfHead(...(o.comb ?? [0, 0.5, -1])), from: NOSE, face: 1 }), ax = (x, y, z, a) => about(x, y, z, a);
  group(12); e(0, [0, 7.5, -27], [32, 26, 34], { hair: 8.5 }); // brain case
  e(12, [0, 13.5, -8.5], [21, 15.5, 16.5], { hair: 6.3 }); // round forehead, which leans back from the eyes on
  d(9, [0, 5, 7.5], [0, -9, 26.5], 9.2, 5.6, { hair: 3.5, comb: [0, 0.8, -0.6] }); // bridge of the nose
  e(9, [0, -18, 9.5], [14.3, 13, 16.5], { hair: 5, comb: [0, -0.2, -1] }); // upper jaw
  two(m => {
    e(9, [m * 16.5, 12.5, -2], [10.5, 7, 9], { hair: 5.5, comb: [m * 0.35, 0.8, -0.6] }); // brow
    e(13, [m * 30.5, 6, -22], [13, 12, 15], { hair: 9.5, comb: [m * 0.45, 0.35, -0.9] }); // temple, from the brow to the ear
    e(12, [m * 30, -6.5, -19], [14, 14.5, 19], { hair: 13.5 * ruff, comb: [m * 0.6, -0.15, -1] }); // cheek bone
    e(12, [m * 21 * jowl, -20.5, -15], [14 * jowl, 12.5, 17], { hair: 17 * ruff, comb: [m * 0.5, -0.45, -1] }); // chewing muscle, jowl
    e(8, [m * 9.3, -12, 11], [6.2, 7.6, 10.5], { hair: 4, comb: [m * 0.7, 0.1, -1] }); // from the nose to under the eye
    e(10, [m * 30, 14, -33], [14, 10.5, 11.5], { hair: 6.5, comb: [m * 0.5, 0.45, -0.8] }); // foot of the ear
    e(5, [m * EYE_X, 0, -2.2], [12.1, 12.1, 12.1], { hair: 3, comb: [m * 0.5, 0.2, -1], lid: 1 }); // the eyeball under its lids
  });
  e(8, [0, -31, 0], [13.5, 8, 18], { hair: 7, comb: [0, -0.4, -1] }); // lower jaw
  group(1.6); e(0, [0, -30.6, 17], [8.2, 6.4, 7.6], { bone: 'jaw', hair: 5, comb: [0, -0.7, -0.6], low: 1 }); two(m => d(3, [m * 3, -29.6, 18], [m * 13.5, -27, 4], 5.6, 6, { bone: 'jaw', hair: 5, comb: [m * 0.3, -0.6, -0.8], low: 1 })); // chin and lower lip: a clear line where they meet the upper lip
  group(2.2); two(m => { e(0.6, [m * 6.7 * muzzle, -19.6, 22.8 - 12 * (1 - muzzle)], [7.6 * muzzle, 7.7 * muzzle, 9.2], { hair: 4, comb: [m * 0.9, -0.35, -0.7], upper: m }); e(4, [m * 11.3 * muzzle, -20.2, 14.6], [7.3 * muzzle, 7.8 * muzzle, 10.6], { hair: 4.5, comb: [m * 0.9, -0.3, -0.8], upper: m }); }); // cushions the whiskers stand in, over the lips
  group(1.1); e(0, [0, -11.4, 29.5], [5.2, 3.7, 4.8], { hair: 0, nose: 1, q: ax(1, 0, 0, 0.35) }); two(m => e(1.7, [m * 4, -13, 28.6], [2.7, 2.7, 4], { hair: 0, nose: 1 })); e(1.8, [0, -15.8, 29.3], [2.2, 3.3, 3.6], { hair: 0, nose: 1 }); // leather of the nose with its two wings
  two(m => { e(0.5, [m * 3.2, -13.9, 33.3], [1.35, 1.7, 3], { cut: 1 }); d(0.4, [m * 3.9, -13.4, 32.7], [m * 7, -11.6, 28.4], 0.85, 0.55, { cut: 1 }); }); d(0.6, [0, -14.6, 34.4], [0, -19, 32.6], 0.45, 0.5, { cut: 1 }); // nostrils with their slits, the groove between them
}
const EYE_X = 21.3, NOSE = ofHead(0, -15.5, 29); // the hair of a cat's face runs away from the nose on all sides

// ---- all of it in one pose. bed: { at(x, y, z): how far above the thing the cat lies on, gap: how far the skin stays off it, sag: how far the flesh runs out sideways where it rests, spread: { bone: [across, up, along] } how the weight of the trunk presses it broad, with three more numbers how far it sinks (mm), legs: the same for the muscles of a leg, apart: legs and tail that lie on each other stay two things with a furrow between them, instead of growing into one }
export class Field {
  constructor(parts, S, bed = null, look = 0) {
    this.look = look; this.D = new Float64Array(parts.length); this.bed = bed; this.parts = parts; const n = parts.length; this.n = n; this.kind = new Uint8Array(n); this.k = new Float64Array(n); this.c = new Float64Array(n * 3); this.d = new Float64Array(n * 3); this.r = new Float64Array(n * 3); this.m = new Float64Array(n * 9); this.R = new Float64Array(n); this.o = new Float64Array(n * 3); this.all = Array.from({ length: n }, (_, i) => i); this.S = S; this.q = []; this.zone = Uint8Array.from(parts, p => p.face ? 1 : p.foot ?? 0); this.g = Int32Array.from(parts, p => p.g); this.G = Float64Array.from(parts, p => p.G); this.sort = Uint8Array.from(parts, p => p.face ? 2 : p.leg); this.limb = Uint8Array.from(parts, p => bed?.apart ? p.face ? 9 : p.limb : p.face ? 2 : p.leg); // what runs into the trunk as one: each leg for itself, or all of them together
    parts.forEach((p, i) => { const at = (b, v) => { const j = [REST[b * 3], REST[b * 3 + 1], REST[b * 3 + 2]], r = turn(S.Q[b], [v[0] - j[0], v[1] - j[1], v[2] - j[2]]); return [r[0] + S.P[b][0], r[1] + S.P[b][1], r[2] + S.P[b][2]]; }; this.k[i] = p.k;
      if (p.egg) { const a = at(p.a, p.c), b = p.b === p.a ? a : at(p.b, p.c), c = a.map((v, k) => v + (b[k] - v) * p.t), g = p.b === p.a ? S.Q[p.a] : blend(S.Q[p.a], S.Q[p.b], p.t), q = mul(g, p.q), X = turn(q, [1, 0, 0]), Y = turn(q, [0, 1, 0]), Z = turn(q, [0, 0, 1]); const wide = p.face ? null : (p.leg ? bed?.legs : bed?.spread)?.[NAMES[p.a]]; if (wide?.length > 3) turn(g, wide.slice(3)).forEach((v, k) => { c[k] += v; }); this.kind[i] = p.cut ? 2 : 0; this.c.set(c, i * 3); this.r.set(wide ? p.r.map((v, k) => v * wide[k]) : p.r, i * 3); this.m.set([...X, ...Y, ...Z], i * 9); this.o.set(c, i * 3); this.R[i] = max(...p.r) * (wide ? max(...wide) : 1); this.q[i] = [g, g]; }
      else { const a = at(p.a, p.p), b = at(p.b, p.q), d = b.map((v, k) => v - a[k]), l0 = hypot(p.q[0] - p.p[0], p.q[1] - p.p[1], p.q[2] - p.p[2]), l = hypot(...d), f = min(1.35, max(0.85, sqrt(l0 / max(l, 1)))); this.kind[i] = p.cut ? 3 : 1; this.c.set(a, i * 3); this.d.set(d, i * 3); this.r.set([p.r0 * f, p.r1 * f, 1 / max(l * l, 1e-6)], i * 3); this.o.set(a.map((v, k) => v + d[k] / 2), i * 3); this.R[i] = l / 2 + max(p.r0, p.r1) * f; this.q[i] = [S.Q[p.a], S.Q[p.b]]; } });
    const { k, c, d, r, m } = this, A = this.A = new Float64Array(n * 16); // for each part: how softly it joins, its middle, then for an egg its axes over their half lengths and one over those, for a pill its line, its first radius, how much that grows and one over the square of its length
    for (let i = 0; i < n; i++) { const o = i * 16, i3 = i * 3; A[o] = k[i]; for (let j = 0; j < 3; j++) A[o + 1 + j] = c[i3 + j]; if (this.kind[i] % 2 === 0) for (let j = 0; j < 3; j++) { for (let l = 0; l < 3; l++) A[o + 4 + j * 3 + l] = m[i * 9 + j * 3 + l] / r[i3 + j]; A[o + 13 + j] = 1 / r[i3 + j]; } else { for (let j = 0; j < 3; j++) A[o + 4 + j] = d[i3 + j]; A[o + 7] = r[i3]; A[o + 8] = r[i3 + 1] - r[i3]; A[o + 9] = r[i3 + 2]; } }
  }
  one(i, x, y, z) { const A = this.A, o = i * 16, X = x - A[o + 1], Y = y - A[o + 2], Z = z - A[o + 3]; if (this.kind[i] % 2 === 0) { const a = X * A[o + 4] + Y * A[o + 5] + Z * A[o + 6], b = X * A[o + 7] + Y * A[o + 8] + Z * A[o + 9], d = X * A[o + 10] + Y * A[o + 11] + Z * A[o + 12], e = a * A[o + 13], f = b * A[o + 14], g = d * A[o + 15], k0 = sqrt(a * a + b * b + d * d), k1 = sqrt(e * e + f * f + g * g); return k1 < 1e-9 ? this.core(i) : k0 * (k0 - 1) / k1; }
    const a = A[o + 4], b = A[o + 5], e = A[o + 6]; let h = (X * a + Y * b + Z * e) * A[o + 9]; h = h < 0 ? 0 : h > 1 ? 1 : h; const u = X - a * h, v = Y - b * h, w = Z - e * h; return sqrt(u * u + v * v + w * w) - (A[o + 7] + A[o + 8] * h); }
  core(i) { const r = this.r, i3 = i * 3; return -min(r[i3], r[i3 + 1], r[i3 + 2]); }
  // The same cat for one net. 1: head, neck and trunk without the legs. 2: a leg goes on under a head that lies on it. So two skins that only touch run through each other and leave no frayed edge.
  as(look) { return new Field(this.parts, this.S, this.bed, look); }
  // Distance to the skin, less than nought inside. list: the parts that count here. Asked for millions of times: what one() does stands here once more, inside the loop
  at(x, y, z, list = this.all) {
    let F = 1e9, f = 1e9, g = -1, J = 0, T = 1e9, M = 1e9, was = 0, near0 = 1e9, near1 = 1e9; const look = this.look, A = this.A, kind = this.kind, group = this.g, sort = this.sort, limb = this.limb, n = list.length; let own = 0;
    // trunk, then legs, then the head. The head runs into the neck, but not into a leg it lies on: there it is one thing on another.
    for (let q = 0; q < n; q++) { const i = list[q], gi = group[i]; if (gi !== g) { const e = abs(F - f); F = F < f ? F : f; if (J > e) { const h = (J - e) / J; F -= h * h * J * 0.25; } g = gi; J = this.G[i]; f = 1e9; const now = limb[i]; if (now !== own) { if (own === 0) T = F; if (own || sort[i] === 2) { M = F < M ? F : M; F = T; } own = now; was = sort[i]; } }
      const o = i * 16, k = A[o], X = x - A[o + 1], Y = y - A[o + 2], Z = z - A[o + 3], t = kind[i]; let d;
      if (t === 0 || t === 2) { const a = X * A[o + 4] + Y * A[o + 5] + Z * A[o + 6], b = X * A[o + 7] + Y * A[o + 8] + Z * A[o + 9], c = X * A[o + 10] + Y * A[o + 11] + Z * A[o + 12], e = a * A[o + 13], v = b * A[o + 14], w = c * A[o + 15], k0 = sqrt(a * a + b * b + c * c), k1 = sqrt(e * e + v * v + w * w); d = k1 < 1e-9 ? this.core(i) : k0 * (k0 - 1) / k1; }
      else { const a = A[o + 4], b = A[o + 5], e = A[o + 6]; let h = (X * a + Y * b + Z * e) * A[o + 9]; h = h < 0 ? 0 : h > 1 ? 1 : h; const u = X - a * h, v = Y - b * h, w = Z - e * h; d = sqrt(u * u + v * v + w * w) - (A[o + 7] + A[o + 8] * h); }
      if (t > 1) { const c = -d, e = abs(f - c); f = f > c ? f : c; if (k > e) { const h = (k - e) / k; f += h * h * k * 0.25; } } else { if (look) { const s = sort[i]; if (s === 1) { if (d < near1) near1 = d; } else if (s === 0 && d < near0) near0 = d; } const e = abs(f - d); f = f < d ? f : d; if (k > e) { const h = (k - e) / k; f -= h * h * k * 0.25; } } }
    { const e = abs(F - f); F = F < f ? F : f; if (J > e) { const h = (J - e) / J; F -= h * h * J * 0.25; } }
    if (look === 1) { if (was === 1) F = T; } else if (look === 2 && was === 2 && near1 < near0) F = M; else F = min(F, M); if (this.bed) { const { gap, sag } = this.bed, b = this.bed.at(x, y, z) - gap; if (b < 40) { const w = 1 - max(0, b) / 40; F -= sag * w * w * (3 - 2 * w); const h = max(7 - abs(F + b), 0) / 7; F = max(F, -b) + h * h * 7 * 0.25; } }
    return F; }
  // How far the nearest part of one net (zone) is, less the nearest of all others it runs into. A head and a leg only lie against each other: both go on where they touch, so that the head may be lifted.
  zones(x, y, z, list, zone) { let a = 1e9, s = 0, b0 = 1e9, b1 = 1e9, b2 = 1e9; for (let q = 0; q < list.length; q++) { const i = list[q]; if (this.kind[i] > 1) continue; const d = this.one(i, x, y, z), t = this.sort[i]; if (this.zone[i] === zone) { if (d < a) { a = d; s = t; } } else if (t === 0) b0 = min(b0, d); else if (t === 1) b1 = min(b1, d); else b2 = min(b2, d); } return a - (s === 2 ? b0 : s === 1 ? min(b0, b1) : min(b0, b1, b2)); }
  // What a place of the skin belongs to: its bones with their weights (w: Float64Array(BONES)), where it is in the standing cat, how the hair runs there, how long it is, what kind of skin it is
  feel(x, y, z, list, w, o = {}) {
    w.fill(0); let whose = -1, lo = 1e9, sum = 0, hair = 0, soft = 0, nose = 1e9, pad = 1e9, low = 1e9, upL = 1e9, upR = 1e9, lid = 0, toe = 0, face = 0, tail = 0, rx = 0, ry = 0, rz = 0, cx = 0, cy = 0, cz = 0; const { D, c, d, q: turns, parts } = this; for (let n = 0; n < list.length; n++) { const i = list[n]; D[i] = this.kind[i] > 1 ? 1e9 : this.one(i, x, y, z); if (D[i] < lo) { lo = D[i]; whose = i; } } const mine = this.bed?.apart && whose >= 0 ? this.limb[whose] : 0; // a paw that lies on a tail does not make it white
    for (let n = 0; n < list.length; n++) { const i = list[n], e = D[i] - lo; if (e > 26 || mine && this.limb[i] && this.limb[i] !== mine) continue; const p = parts[i]; if (p.nose) nose = min(nose, e); if (p.pad) pad = min(pad, e); if (p.low) low = min(low, e); if (p.upper === 1) upL = min(upL, e); if (p.upper === -1) upR = min(upR, e); const k = exp(-e / 5.5), i3 = i * 3, two = turns[i]; let qx = two[0][0], qy = two[0][1], qz = two[0][2], qw = two[0][3], X = x - c[i3], Y = y - c[i3 + 1], Z = z - c[i3 + 2], bx, by, bz; sum += k;
      if (p.egg) { bx = p.c[0]; by = p.c[1]; bz = p.c[2]; w[p.a] += k * (1 - p.t); w[p.b] += k * p.t; }
      else { const h = max(0, min(1, (X * d[i3] + Y * d[i3 + 1] + Z * d[i3 + 2]) * this.r[i3 + 2])); if (p.a !== p.b) { const Q = two[1], s = qx * Q[0] + qy * Q[1] + qz * Q[2] + qw * Q[3] < 0 ? -h : h, u = 1 - h; qx = qx * u + Q[0] * s; qy = qy * u + Q[1] * s; qz = qz * u + Q[2] * s; qw = qw * u + Q[3] * s; const l = sqrt(qx * qx + qy * qy + qz * qz + qw * qw) || 1; qx /= l; qy /= l; qz /= l; qw /= l; } X -= d[i3] * h; Y -= d[i3 + 1] * h; Z -= d[i3 + 2] * h; bx = p.p[0] + (p.q[0] - p.p[0]) * h; by = p.p[1] + (p.q[1] - p.p[1]) * h; bz = p.p[2] + (p.q[2] - p.p[2]) * h; w[p.a] += k * (1 - h); w[p.b] += k * h; }
      { const tx = 2 * (qz * Y - qy * Z), ty = 2 * (qx * Z - qz * X), tz = 2 * (qy * X - qx * Y), x1 = X + qw * tx - qy * tz + qz * ty, y1 = Y + qw * ty - qz * tx + qx * tz, z1 = Z + qw * tz - qx * ty + qy * tx; bx += x1; by += y1; bz += z1; } /* turned back into the standing cat */ rx += k * bx; ry += k * by; rz += k * bz;
      let ax, ay, az; if (p.from) { ax = bx - p.from[0]; ay = by - p.from[1]; az = bz - p.from[2]; } else { ax = p.comb[0]; ay = p.comb[1]; az = p.comb[2]; } const l = k / (sqrt(ax * ax + ay * ay + az * az) || 1), tx = 2 * (qy * az - qz * ay), ty = 2 * (qz * ax - qx * az), tz = 2 * (qx * ay - qy * ax); cx += (ax + qw * tx + qy * tz - qz * ty) * l; cy += (ay + qw * ty + qz * tx - qx * tz) * l; cz += (az + qw * tz + qx * ty - qy * tx) * l;
      hair += k * p.hair; soft += k * (p.soft ?? 0); lid += k * (p.lid ?? 0); toe += k * (p.toe ?? 0); face += k * (p.face ?? 0); if (p.a >= B.tail0 && p.a <= B.tail9) tail += k; }
    for (let b = 0; b < w.length; b++) w[b] /= sum; const R = o.rest ??= [0, 0, 0], C = o.comb ??= [0, 0, 0]; R[0] = rx / sum; R[1] = ry / sum; R[2] = rz / sum; C[0] = cx / sum; C[1] = cy / sum; C[2] = cz / sum; o.hair = hair / sum; o.soft = soft / sum; o.lid = lid / sum; o.toe = toe / sum; o.face = face / sum; o.tail = tail / sum; o.nose = max(0, 1 - nose / 0.5); o.pad = max(0, 1 - pad / 0.45); o.lo = lo; { const g = max(upL, upR) < 5 ? abs(upL - upR) : 9, h = min(upL, upR), k = max(h, low) < 5 ? abs(h - low) : 9; o.lip = max(low > h + 0.8 ? max(0, 1 - g / 0.9) : 0, max(0, 1 - k / 1.3)); } return o; }
  near(x, y, z, r) { const l = [], o = this.o; for (let i = 0; i < this.n; i++) { const a = x - o[i * 3], b = y - o[i * 3 + 1], c = z - o[i * 3 + 2], s = this.R[i] + r + max(this.k[i], this.G[i]) + (this.bed ? 9 : 4); if (a * a + b * b + c * c < s * s) l.push(i); } return l; }
  slope(x, y, z, list, e = 0.4) { const a = this.at(x + e, y - e, z - e, list), b = this.at(x - e, y - e, z + e, list), c = this.at(x - e, y + e, z - e, list), d = this.at(x + e, y + e, z + e, list), g = [a - b - c + d, -a - b + c + d, -a + b - c + d]; const l = hypot(...g) || 1; return [g[0] / l, g[1] / l, g[2] / l, l / (4 * e)]; }
}
