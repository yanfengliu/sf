// What people bring to a lawn for an afternoon: blankets that lie on the grass with its bumps and a few folds of their own, and on and beside them bags, baskets, bottles, boxes, shoes, books and jackets. All of it is one mesh.
//   const P = picnic(engine, [{ at: [x, z], faces, size: [wide, long], cloth: 'tartan', seed, things: [['bag', right, ahead, turn, colour], …] }, …], ground);      P.remove()
//     faces    degrees from north to the east in which the blanket's length points; right and ahead are metres from its middle, turn: degrees to the right of that
//     cloth    a name from CLOTHS; without one there is no blanket, only the things
//     ground   (x, z) → height
// Nobody walks through them and no blade knows of them: put them where the lens does not come nearer than the blades of the lawn (22 m), or where the grass is short.
import * as THREE from 'three';
import { gMaterial } from '../../../engine/materials.js';
import { Mesher } from '../../kit.js';

// Three colours each; how they lie on the cloth is in the shader, by the same number
const CLOTHS = { tartan: ['#a3221f', '#1d2b45', '#e6dfcd'], glen: ['#2c4a57', '#16242b', '#c9b36a'], serape: ['#c2452d', '#2d6a78', '#e3b04b'], wool: ['#8d8f8c', '#e7e0d0', '#5b6063'], mandala: ['#27406e', '#e9e3d4', '#3f8f94'], gingham: ['#e9e4d8', '#b3302c', '#b3302c'], linen: ['#d9cfb8', '#b9a98a', '#8f7d5f'], towel: ['#2f8f9d', '#efeadd', '#e58f5a'], rose: ['#b56a6a', '#eadbd0', '#6d3f4b'], army: ['#5d6148', '#4a4e3a', '#8a8764'] }, NAMES = Object.keys(CLOTHS);
const lin = h => { const c = new THREE.Color(h); return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`; };
const VERT = /* glsl */`
in vec3 position; in vec4 normal, aCol, aMat; in vec3 aUv;
#ifndef SHADOW
out vec3 vC; out vec3 vUv; flat out vec4 vM;
#endif
void main() { vec3 w = (modelMatrix * vec4(position, 1.0)).xyz;
#ifndef SHADOW
  vC = aCol.rgb; vUv = aUv; vM = aMat;
#endif
  emit(w, w, normalize(normal.xyz)); if (aUv.z > 0.5) gl_Position.z *= 1.0004; } /* a cloth is a few millimetres of wool on rough ground: it wins over the grass under it from afar as well */`;
const FRAG = /* glsl */`
in vec3 vC; in vec3 vUv; flat in vec4 vM;
const vec3 DYE[${NAMES.length * 3}] = vec3[${NAMES.length * 3}](${Object.values(CLOTHS).flat().map(lin).join(', ')});
vec3 linear(vec3 c) { return c * (c * (c * 0.305306011 + 0.682171111) + 0.012522878); }
float bar(float x, float a, float b, float w) { return smoothstep(a - w, a + w, x) - smoothstep(b - w, b + w, x); }
vec3 sett(float x, vec3 a, vec3 b, vec3 c, float w) { float s = fract(x / 0.21) * 0.21; vec3 k = mix(a, b, bar(s, 0.018, 0.078, w)); k = mix(k, c, bar(s, 0.045, 0.051, w)); k = mix(k, b, bar(s, 0.118, 0.126, w) + bar(s, 0.170, 0.178, w)); return mix(k, c, bar(s, 0.145, 0.151, w)); }
void main() {
  vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N; vec3 c = linear(vC); float rough = vM.x / 255.0;
  if (vUv.z > 0.5) {
    int k = int(vUv.z + 0.5) - 1; vec3 A = DYE[k * 3], B = DYE[k * 3 + 1], C = DYE[k * 3 + 2]; vec2 u = vUv.xy, h = vM.yw / 100.0, w = fwidth(u) * 0.75 + 0.0006; float end = h.y - abs(u.y), side = h.x - abs(u.x);
    if (k < 2) c = 0.5 * (sett(u.x, A, B, C, w.x) + sett(u.y, A, B, C, w.y));
    else if (k == 2) { float y = u.y / 0.056 + 40.0, i = floor(y), f = y - i, g = hash12(vec2(i, 3.0)), g2 = hash12(vec2(i + 1.0, 3.0)); vec3 D = vec3(0.70, 0.66, 0.56), E = vec3(0.020, 0.024, 0.045);
      vec3 a = g < 0.24 ? A : g < 0.42 ? B : g < 0.60 ? C : g < 0.80 ? D : E, b = g2 < 0.24 ? A : g2 < 0.42 ? B : g2 < 0.60 ? C : g2 < 0.80 ? D : E; c = mix(a, b, smoothstep(1.0 - min(w.y / 0.056 * 2.0, 1.0), 1.0, f)); }
    else if (k == 3 || k == 9) c = mix(A, B, bar(end, 0.16, 0.24, w.y) + bar(end, 0.29, 0.31, w.y));
    else if (k == 4) { float r = length(u), a = atan(u.y, u.x), e = max(w.x, w.y), R = min(h.x, h.y); float pet = cos(a * 16.0) * 0.5 + 0.5, n = r / R; c = mix(A, B, bar(n + 0.06 * pet, 0.30, 0.36, e / R) + bar(n - 0.07 * pet, 0.52, 0.60, e / R) + bar(n, 0.80, 0.84, e / R)); c = mix(c, C, bar(n, 0.02, 0.17, e / R) * (0.4 + 0.6 * pet) + bar(n + 0.05 * pet, 0.66, 0.74, e / R)); c = mix(c, B, bar(min(end, side), 0.05, 0.10, e)); c = mix(c, C, bar(min(end, side), 0.12, 0.14, e) ); }
    else if (k == 5) c = mix(A, B, 0.5 * (bar(fract(u.x / 0.10) * 0.10, 0.0, 0.05, w.x) + bar(fract(u.y / 0.10) * 0.10, 0.0, 0.05, w.y)));
    else if (k == 6 || k == 8) c = mix(A, B, bar(min(end, side), 0.06, 0.09, max(w.x, w.y)) + 0.35 * bar(fract(u.x / 0.07) * 0.07, 0.0, 0.006, w.x));
    else c = mix(mix(A, B, bar(fract(u.y / 0.26) * 0.26, 0.0, 0.13, w.y)), C, bar(fract(u.y / 0.26) * 0.26, 0.055, 0.075, w.y));
    c *= 0.86 + 0.28 * vnoise(u * 7.0 + float(k) * 9.0); rough = 0.95;
  } else c *= 0.90 + 0.20 * vnoise(vWorld.xz * 9.0 + vWorld.y * 7.0);
  writeG(c, N, rough, 0.0, 0.0, 0.0, 1.0);
}`;

const D = Math.PI / 180, { sin, cos, exp, hypot, min, max, abs, PI } = Math;
const dice = seed => { let s = (seed * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };
const wave = (x, y, n) => sin(x * 1.7 + n) * cos(y * 1.3 - n * 1.7) * 0.5 + sin(x * 3.1 - y * 2.3 + n * 2.9) * 0.3 + sin(y * 4.7 + x * 1.1 - n) * 0.2;

// A blanket: thrown out, not ironed. Long low folds run across it, its edge wanders, and now and then a corner is turned over.
function spread(M, o, put, turned) {
  const [w, l] = o.size, R = dice(o.seed + 11), n = o.seed * 1.37, folds = Array.from({ length: 5 + Math.floor(R() * 4) }, () => { const a = R() * PI; return [(R() - .5) * w, (R() - .5) * l, cos(a), sin(a), .25 + .55 * R(), .030 + .022 * R(), .014 + .024 * R()]; }), flip = R() < .55 ? [R() < .5 ? -1 : 1, R() < .5 ? -1 : 1, .16 + .20 * R()] : null, code = NAMES.indexOf(o.cloth) + 1;
  const bump = (u, v) => { let y = .012 + .010 * wave(u * 3.3, v * 3.3, n) + .006 * wave(u * 9, v * 9, n + 4); for (const [a, b, c, s, long, wide, high] of folds) { const x = (u - a) * c + (v - b) * s, d = ((v - b) * c - (u - a) * s) + .04 * sin(x * 5 + n); y += high * exp(-d * d / (wide * wide)) * max(0, 1 - (x / long) ** 2); } return max(.004, y); };
  const at = (a, b) => { let u = (a - .5) * w, v = (b - .5) * l, up = 0; u += .035 * wave(v * 2.1, 3, n) * abs(2 * a - 1) ** 3; v += .035 * wave(u * 2.1, 7, n + 2) * abs(2 * b - 1) ** 3; if (flip) { const d = (u * flip[0] - w / 2 + v * flip[1] - l / 2) * .7071 + flip[2]; if (d > 0) { const r = .022, q = min(d, PI * r); u -= flip[0] * .7071 * (d - r * sin(q / r) + max(0, d - PI * r)); v -= flip[1] * .7071 * (d - r * sin(q / r) + max(0, d - PI * r)); up = r * (1 - cos(q / r)) * .8; } } return put(u, v, bump(u, v) + up); };
  const nu = Math.round(w / .055), nv = Math.round(l / .055), first = M.count; M.use({ color: '#ffffff', rough: .95 }).patch(at, nu, nv, { flip: turned }); let i = first; for (let b = 0; b <= nv; b++) for (let a = 0; a <= nu; a++, i++) { M.uv[i * 3] = (a / nu - .5) * w; M.uv[i * 3 + 1] = (b / nv - .5) * l; M.uv[i * 3 + 2] = code; M.mat[i * 4 + 1] = Math.round(w * 50); M.mat[i * 4 + 3] = Math.round(l * 50); }
}
const loop = (w, h, n = 9) => Array.from({ length: n }, (_, i) => { const a = PI * i / (n - 1); return [-cos(a) * w, sin(a) * h, 0]; });
// Each in a frame of its own: on the ground, y up, its front towards -z. c: its colour
const THINGS = {
  bag: (M, c = '#c8b48c') => { M.use({ color: c, rough: .92 }).roundBox(.36, .31, .13, .035, 2, [0, .155, 0]); M.use({ color: c, rough: .9 }); for (const z of [-.05, .05]) M.at({ p: [0, .29, z], r: [z * 5, 0, 0] }, () => M.tube(loop(.075, .15), .009, 5)); M.use({ color: '#3a3f44' }).box(.30, .02, .07, { at: [0, .305, 0] }); },
  pack: (M, c = '#2d4256') => { M.at({ r: [-.22, 0, 0] }, () => { M.use({ color: c, rough: .8 }).roundBox(.30, .45, .17, .06, 3, [0, .225, 0]); M.roundBox(.24, .20, .08, .03, 2, [0, .14, -.11]); M.use({ color: '#1b1d20', rough: .85 }).tube([[-.09, .42, .08], [-.11, .30, .15], [-.10, .10, .10]], .014, 5); M.tube([[.09, .42, .08], [.11, .30, .15], [.10, .10, .10]], .014, 5); M.tube([[-.05, .45, 0], [0, .50, 0], [.05, .45, 0]], .010, 5); }); },
  cooler: (M, c = '#2a5f97') => { M.use({ color: c, rough: .45 }).roundBox(.46, .27, .29, .025, 2, [0, .135, 0]); M.use({ color: '#e8e6df', rough: .5 }).roundBox(.48, .075, .31, .025, 2, [0, .305, 0]); M.use({ color: '#dcdad2', rough: .5 }); M.tube([[-.245, .22, 0], [-.25, .36, 0], [-.18, .40, 0], [.18, .40, 0], [.25, .36, 0], [.245, .22, 0]], .011, 6); },
  basket: (M, c = '#a67b46') => { for (let i = 0; i < 6; i++) { const k = 1 + .022 * i; M.use({ color: i % 2 ? c : '#8d6334', rough: .85 }).roundBox(.38 * k, .046, .25 * k, .020, 2, [0, .022 + .034 * i, 0]); } M.use({ color: '#7c552c', rough: .8 }).at({ p: [0, .19, 0] }, () => M.tube(loop(.20, .23, 13), .011, 6)); M.use({ color: '#e7e1d2', rough: .95 }).patch((u, v) => [(u - .5) * .40, .212 + .018 * sin(u * 9 + v * 5), (v - .5) * .27 + .06], 8, 6, { flip: true }); },
  wine: (M, c = '#22331f') => M.use({ color: c, rough: .12 }).revolve([[0, 0], [.036, 0], [.037, .005], [.037, .18], [.030, .205], [.0155, .225], [.0145, .29], [.0165, .292], [.0165, .300], [0, .300]], 14).use({ color: '#e6dcc4', rough: .7 }).revolve([[.0378, .055], [.0378, .135]], 14),
  water: (M, c = '#3f86a8') => M.use({ color: c, rough: .3 }).revolve([[0, 0], [.034, 0], [.036, .004], [.036, .17], [.026, .195], [.020, .20]], 12).use({ color: '#1e2124', rough: .5 }).revolve([[.022, .198], [.022, .235], [0, .236]], 12),
  can: (M, c = '#b8bcc0') => M.use({ color: c, rough: .3 }).revolve([[0, 0], [.027, 0], [.033, .008], [.033, .112], [.027, .121], [0, .119]], 12),
  cup: (M, c = '#b22a26') => M.use({ color: c, rough: .45 }).revolve([[0, 0], [.030, 0], [.044, .118]], 12).use({ color: '#efece6', rough: .5 }).revolve([[.0435, .117], [.030, .06], [0, .06]], 12),
  pizza: (M, c = '#b9956a') => { M.use({ color: c, rough: .9 }).box(.41, .012, .41, { at: [0, .006, 0] }); for (const [x, z, a, b] of [[0, .2, .41, .01], [0, -.2, .41, .01], [.2, 0, .01, .41], [-.2, 0, .01, .41]]) M.box(a, .045, b, { at: [x, .0225, z] }); M.at({ p: [0, .045, -.205], r: [-1.28, 0, 0] }, () => M.use({ color: '#e6dfd0', rough: .85 }).box(.41, .41, .006, { at: [0, .205, 0] })); M.use({ color: '#c58a3c', rough: .7 }).at({ p: [0, .014, 0] }, () => M.revolve([[0, .012], [.150, .012], [.168, .022], [.178, .010], [.178, 0]].reverse(), 20, { arc: PI * 1.4, start: .6 })); M.use({ color: '#a63a22', rough: .6 }); for (let i = 0; i < 9; i++) { const a = .8 + i * .43, r = .055 + .075 * (i % 3) / 2; M.cyl(.016, .016, .006, 8, { at: [cos(a) * r, .027, sin(a) * r] }); } },
  plate: (M, c = '#efece4') => { M.use({ color: c, rough: .5 }).revolve([[.13, .016], [.085, .004], [0, .004]], 18); const L = ['#b3362a', '#d98a2b', '#8a9a3a', '#b3362a', '#d9b43a', '#6a2a3f']; L.forEach((k, i) => M.use({ color: k, rough: .4 }).sphere(.030, 8, { at: [cos(i * 1.05) * .055 * (i ? 1 : 0), .03, sin(i * 1.05) * .055 * (i ? 1 : 0)] })); },
  shoes: (M, c = '#e9e7e2') => { for (const [x, z, r] of [[-.07, 0, .12], [.075, .035, -.22]]) M.at({ p: [x, 0, z], r: [0, r, 0] }, () => { M.use({ color: '#dedbd3', rough: .7 }).roundBox(.098, .032, .285, .014, 2, [0, .016, 0]); M.use({ color: c, rough: .8 }).roundBox(.088, .062, .17, .030, 2, [0, .056, -.05]); M.roundBox(.084, .095, .13, .034, 2, [0, .074, .07]); M.use({ color: '#191a1c' }).box(.046, .012, .075, { at: [0, .119, .072] }); }); },
  book: (M, c = '#7d2f2a') => { for (const s of [-1, 1]) M.at({ p: [s * .068, .010, 0], r: [0, 0, s * .10] }, () => { M.use({ color: c, rough: .6 }).box(.142, .004, .212, { at: [0, 0, 0] }); M.use({ color: '#ece6d6', rough: .9 }).box(.132, .016, .202, { at: [0, .010, 0] }); }); },
  jacket: (M, c = '#39424c', s = 3) => M.use({ color: c, rough: .92 }).patch((u, v) => { const x = (u - .5) * 2, y = (v - .5) * 2, r = hypot(x, y), k = .30 * (1 + .18 * sin(Math.atan2(y, x) * 3 + s)); return [x * k, max(.004, (1 - r * r * .55) * (.075 + .055 * wave(x * 3.2, y * 3.2, s) + .030 * wave(x * 8, y * 8, s * 2))), y * k * .82]; }, 16, 16, { flip: true }),
  disc: (M, c = '#e0542c') => M.use({ color: c, rough: .35 }).revolve([[.128, 0], [.137, .012], [.130, .026], [.09, .031], [0, .032]], 24),
  ball: (M, c = '#e9e7e0') => M.use({ color: c, rough: .45 }).sphere(.11, 18, { at: [0, .11, 0] }),
  hat: (M, c = '#d8bd85') => M.use({ color: c, rough: .9 }).revolve([[.19, .010], [.175, .004], [.095, .012], [.088, .085], [.070, .105], [0, .108]], 20).use({ color: '#2c2a2a' }).revolve([[.0965, .018], [.0935, .046]], 20),
  case: (M, c = '#1f2022') => { const P = []; for (let i = 0; i < 40; i++) { const t = i / 40 * 2 * PI, y = cos(t), x = sin(t), w = y > .25 ? .075 + .03 * max(0, (y - .8) * 5) : .20 - .045 * exp(-(((y + .18) / .14) ** 2)); P.push([x * w / max(.25, abs(x)) * min(1, abs(x) * 1.6 + .0), y * .54]); } M.at({ p: [0, .008, 0], r: [-PI / 2, 0, 0] }, () => M.use({ color: c, rough: .55 }).extrude(P, .115, { bevel: .018 })); M.use({ color: '#8b8f93', rough: .35 }).box(.02, .02, .05, { at: [.19, .06, .24] }); },
  // The case of a violin, closed and lying, its narrow end ahead: two shells with the seam between them, a pocket for the music on the lid, handle and latches at the right side, the strap beside it
  violin: (M, c = '#2b3957') => {
    const half = y => { const t = min(1, max(0, (y + .03) / .21)), r = y < 0 ? .075 : .045, e = max(0, 1 - (.392 - abs(y)) / r); return (.124 - .058 * t * t * (3 - 2 * t)) * max(0, 1 - e ** 3) ** (1 / 3); }, side = Array.from({ length: 31 }, (_, i) => { const y = .392 * cos(PI * i / 30); return [half(y), y]; }), P = [...side, ...side.slice(1, -1).reverse().map(([x, y]) => [-x, y])];
    const shell = (y, high, bevel, k = 1) => M.at({ p: [0, y, 0], r: [-PI / 2, 0, 0] }, () => M.extrude(P.map(q => [q[0] * k, q[1] * k]), high, { bevel }));
    M.use({ color: c, rough: .88 }); shell(.004, .066, .012); shell(.074, .050, .016); M.roundBox(.165, .012, .26, .005, 1, [0, .1265, .14]);
    M.use({ color: '#0e0f12', rough: .6 }); shell(.066, .012, 0, .985); M.box(.145, .0016, .005, { at: [0, .1332, .035] }); const bow = (n, fn) => Array.from({ length: n }, (_, i) => fn(PI * i / (n - 1))); M.tube(bow(9, a => [.116 + .040 * sin(a) ** .5, .070, .100 - .066 * cos(a)]), .0085, 7); M.tube(bow(15, a => [-.06 - .15 * sin(a) ** .8, .012 + .028 * cos(a) ** 6, -.375 * cos(a)]), .008, 5);
    M.use({ color: '#c0a768', rough: .35 }); for (const z of [-.045, .235]) M.box(.006, .030, .022, { at: [.1235, .071, z] });
  },
  // A pushchair, standing: seat with a hood, four wheels, a bar to push
  buggy: (M, c = '#39506b') => { M.use({ color: '#2a2c2f', rough: .5 }); for (const s of [-1, 1]) { M.rod([s * .25, .10, -.34], [s * .22, .98, .46], .012, 6); M.rod([s * .25, .13, .30], [s * .22, .62, -.08], .012, 6); for (const [z, r] of [[-.34, .095], [.30, .13]]) M.at({ p: [s * .27, r, z], r: [0, 0, PI / 2] }, () => M.cyl(r, r, .035, 18, { at: [0, -.0175, 0], bevel: .008 })); } M.rod([-.22, .98, .46], [.22, .98, .46], .015, 8); M.use({ color: c, rough: .9 }); M.at({ p: [0, .44, .02], r: [-.12, 0, 0] }, () => M.roundBox(.36, .07, .34, .03, 2)); M.at({ p: [0, .68, .20], r: [.35, 0, 0] }, () => M.roundBox(.36, .50, .06, .03, 2)); M.patch((u, v) => { const a = -.35 + 1.75 * v, b = (u - .5) * 2; return [b * .215, .70 + .34 * sin(a + .55) * (1 - .10 * b * b), .26 - .36 * (1 - cos(a)) - .05 + .0 * b]; }, 8, 8); M.use({ color: '#55585c', rough: .9 }).roundBox(.34, .16, .30, .05, 2, [0, .22, 0]); },
};

let stuff = null;
export function picnic(engine, list, ground) {
  const M = new Mesher(), O = list.reduce((s, o) => [s[0] + o.at[0] / list.length, s[1] + o.at[1] / list.length], [0, 0]).map(Math.round), y0 = Math.round(ground(O[0], O[1]));
  for (const [i, o] of list.entries()) {
    const a = (o.faces ?? 0) * D, rx = [cos(a), sin(a)], ax = [sin(a), -cos(a)], spot = (u, v) => [o.at[0] + rx[0] * u + ax[0] * v, o.at[1] + rx[1] * u + ax[1] * v], plan = { size: [1.5, 2], seed: i + 1, ...o };
    if (o.cloth) spread(M, plan, (u, v, up) => { const [x, z] = spot(u, v); return [x - O[0], ground(x, z) + up - y0, z - O[1]]; }, true);
    for (const [name, u, v, turn = 0, colour] of o.things ?? []) { const [x, z] = spot(u, v), y = ground(x, z), e = .12, n = new THREE.Vector3(ground(x - e, z) - ground(x + e, z), 2 * e, ground(x, z - e) - ground(x, z + e)).normalize(), on = o.cloth && abs(u) < plan.size[0] / 2 - .05 && abs(v) < plan.size[1] / 2 - .05 ? .018 : .006;
      M.push(new THREE.Matrix4().compose(new THREE.Vector3(x - O[0], y + on - y0, z - O[1]), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -a - turn * D)), new THREE.Vector3(1, 1, 1))); THINGS[name](M, colour); M.pop(); }
  }
  const geo = M.build(), mat = stuff ??= gMaterial({ name: 'picnic', vert: VERT, frag: FRAG, side: THREE.DoubleSide }), both = [[engine.opaque, mat.main, 'picnic'], [engine.casters, mat.shadow, 'picnic-shadow']].map(([scene, m, name]) => { const q = new THREE.Mesh(geo, m); q.name = name; q.position.set(O[0], y0, O[1]); q.updateMatrixWorld(); scene.add(q); return [scene, q]; });
  return { tris: M.tris, mesh: both[0][1], remove() { for (const [scene, q] of both) scene.remove(q); geo.dispose(); } };
}
