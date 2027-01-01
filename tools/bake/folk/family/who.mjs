// Who the four are: whose clothes, whose head, and what is changed about them. Everything a body needs for the next step: { p: the mesh (mesh.mjs), pictures: body_color, body_normal, … }.
import { CAST } from '../cast.mjs'; import { person } from '../person.mjs'; import { B } from '../../../../src/world/assets/folk/rig.js';
import { join, finish, drop, tidy, sized, PART } from './mesh.mjs'; import { read, places, relief, tint, mean, hex, enc, LIN, noise, lum } from './paint.mjs';
const body = id => person(CAST.find(c => c.id === id)), wear = id => CAST.find(c => c.id === id).wear, S = 2048;
// The dots of a picture that lie in one of the boxes [x0, y0, x1, y1] (in parts of the picture; the boxes of the left half stand for the right one too) and belong to the body.
const boxes = (M, list, both = true) => { const o = new Uint8Array(S * S); for (const [x0, y0, x1, y1] of list) for (const [a, b] of both ? [[x0, x1], [1 - x1, 1 - x0]] : [[x0, x1]]) for (let y = Math.round(y0 * S); y < Math.min(S, Math.round(y1 * S)); y++) for (let x = Math.round(a * S); x < Math.min(S, Math.round(b * S)); x++) if (M.on[y * S + x]) o[y * S + x] = 1; return o; };
const pictures = (a, b) => ({ body_color: read(a.dir, 'body_color'), body_normal: read(a.dir, 'body_normal'), body_specular: read(a.dir, 'body_specular'), head_color: read(b.dir, 'head_color'), head_normal: read(b.dir, 'head_normal'), head_specular: read(b.dir, 'head_specular'), opacity_color: read(b.dir, 'opacity_color') });
const pair = (A, H, o) => { const a = body(A), b = body(H), j = join(a, b, o); return { a, b, j, pic: pictures(a, b), M: places(j, S, t => j.tpart[t] === PART.BODY), K: places(j, S, t => j.tpart[t] === PART.HEAD) }; };
// The skin of arms and hands in the colour of this head.
const sameSkin = (q, mask, tone, { power = .8 } = {}) => { const rel = relief(q.pic.body_color, mask, { wide: 90, power }); tint(q.pic.body_color, mask, tone, rel); };
const cheek = pic => { const m = new Uint8Array(S * S); for (const [x0, y0, x1, y1] of [[760, 700, 880, 800], [1170, 700, 1290, 800]]) for (let y = y0; y < y1; y++) m.fill(1, y * S + x0, y * S + x1); return mean(pic.head_color, m); };
// The corners of a triangle in the picture, for choosing pieces by their place in it: is the middle of triangle t of this part in one of these boxes?
const within = (o, t, part, list) => { if (o.tpart[t] !== part) return false; let x = 0, y = 0; for (let c = 0; c < 3; c++) { x += o.uv[o.T[t * 3 + c] * 2] / 3; y += o.uv[o.T[t * 3 + c] * 2 + 1] / 3; } return list.some(([a, b, c, d]) => x > a && x < c && y > b && y < d); };
// Hair in the picture of the head: dark, and not in the face. 
const shock = (q, dark = .09) => { const t = q.pic.head_color, m = new Float32Array(S * S); for (let y = 0; y < S * .62; y++) for (let x = 0; x < S; x++) { const i = y * S + x, k = i * t.c, l = lum(LIN[t.d[k]], LIN[t.d[k + 1]], LIN[t.d[k + 2]]), face = Math.hypot((x / S - .5) / .17, (y / S - .40) / .21) < 1; if (!face) m[i] = Math.min(1, Math.max(0, (dark - l) / (dark * .5))); } return m; };
// How far out along the arm a place is, in metres from the shoulder, for stripes that run around a sleeve.
const along = (p, side) => { const k = B['arm' + side] * 3, e = B['hand' + side] * 3, d = [0, 1, 2].map(c => p.bind[e + c] - p.bind[k + c]), l = Math.hypot(...d); return (x, y, z) => ((x - p.bind[k]) * d[0] + (y - p.bind[k + 1]) * d[1] + (z - p.bind[k + 2]) * d[2]) / l; };
// Hair, lashes and brows darker and without their red.
const black = (t, mask, to = [.011, .0095, .0085], much = 1) => { for (let i = 0; i < t.w * t.h; i++) { const m = mask[i] * much; if (!m) continue; const k = i * t.c, l = lum(LIN[t.d[k]], LIN[t.d[k + 1]], LIN[t.d[k + 2]]), s = Math.pow(l / .03, .8); for (let c = 0; c < 3; c++) t.d[k + c] = enc(LIN[t.d[k + c]] * (1 - m) + to[c] * s * m); } };
// A ponytail: its picture lies at the lower right of the head's, and it hangs behind the neck.
const tail = (o, t) => { const v = [0, 1, 2].map(c => o.wp[o.T[t * 3 + c]] * 3), E = o.bind[B.eyeL * 3 + 1]; return o.tpart[t] === PART.HEAD && (within(o, t, PART.HEAD, [[.5, .62, 1, 1]]) && v.every(k => o.P[k + 2] < -.04) || v.every(k => o.P[k + 2] < -.095 && o.P[k + 1] < E - .09)) || o.tpart[t] === PART.CARD && v.every(k => o.P[k + 2] < -.02 && o.P[k + 1] < E - .02); };
// Grey hair: every hair keeps its place, light ones among dark ones; to: the brightness of the whole.
const grey = (t, mask, to) => { for (let i = 0; i < t.w * t.h; i++) { const m = mask[i]; if (!m) continue; const k = i * t.c, l = lum(LIN[t.d[k]], LIN[t.d[k + 1]], LIN[t.d[k + 2]]), s = Math.min(2.2, Math.pow(l / .02, .55)); for (let c = 0; c < 3; c++) t.d[k + c] = enc(LIN[t.d[k + c]] * (1 - m) + to[c] * s * m); } };
// The colour of the iris, in the picture of the eye at the lower edge of the head's.
const eyes = (t, to) => { const cx = .262 * S, cy = .934 * S, R = .021 * S; for (let y = Math.floor(cy - R); y < cy + R; y++) for (let x = Math.floor(cx - R); x < cx + R; x++) { const d = Math.hypot(x - cx, y - cy) / R; if (d > 1) continue; const k = (y * S + x) * t.c, l = lum(LIN[t.d[k]], LIN[t.d[k + 1]], LIN[t.d[k + 2]]), m = Math.min(1, (1 - d) * 6); for (let c = 0; c < 3; c++) t.d[k + c] = enc(LIN[t.d[k + c]] * (1 - m) + to[c] * Math.min(3, l / .06) * m); } };

export const FAMILY = {
  Family_Boy: { cast: { sex: 'm', age: 7, child: 1, wear: { ...wear('Male_Child_02') } }, make() {
    const q = pair('Male_Child_02', 'Male_Child_01'), { pic, M, j } = q, C = pic.body_color, tone = cheek(pic);
    const shirt = boxes(M, [[.31, 0, .69, .91], [0, .42, .302, .62]]), legs = boxes(M, [[0, .237, .302, .46]]), pants = boxes(M, [[0, 0, .302, .237]]), arms = boxes(M, [[0, .60, .225, 1], [.225, .6, .30, .70]]), feet = boxes(M, [[.20, .69, .345, 1]]);
    for (let i = 0; i < S * S; i++) if (shirt[i]) { arms[i] = 0; } else if (feet[i] && arms[i] && M.P[i * 3 + 1] > .4) feet[i] = 0; else if (feet[i]) arms[i] = 0;
    sameSkin(q, arms, tone.map(v => v * .96)); sameSkin(q, legs, tone.map(v => v * .96));
    const L = along(j, 'L'), R = along(j, 'R'), cream = hex('#e9e2d2'), navy = hex('#27324a'), rel = relief(C, shirt, { wide: 26, power: .9 });
    for (let y = Math.round(.555 * S); y < Math.round(.72 * S); y++) for (let x = Math.round(.40 * S); x < Math.round(.60 * S); x++) rel[y * S + x] = 1; // where the number was
    tint(C, shirt, i => { const x = M.P[i * 3], y = M.P[i * 3 + 1], z = M.P[i * 3 + 2], sleeve = i % S < .305 * S || i % S > .695 * S, d = sleeve ? (x > 0 ? L : R)(x, y, z) : y; const s = ((d % .034) + .034) % .034; return s < .011 ? navy : cream; }, rel);
    tint(C, pants, hex('#7d8087'), relief(C, pants, { wide: 30, power: .8 })); tint(C, feet, hex('#d9d8d2'), relief(C, feet, { wide: 12, power: .15 }));
    const h = shock(q, .07), t = pic.head_color; black(t, h); eyes(t, [.030, .017, .010]); sized(j, .861, .97); return { p: finish(j), pictures: pic };
  } },
  Family_Grandfather: { cast: { sex: 'm', age: 72, wear: { ...wear('Business_Male_07') } }, make() {
    const q = pair('Business_Male_07', 'Male_Adult_09'), { pic, M, j } = q, C = pic.body_color, tone = cheek(pic);
    const torso = boxes(M, [[.32, .08, .68, .82]]), sleeves = boxes(M, [[0, .44, .315, .842]]), pants = boxes(M, [[0, 0, .305, .47]]), hands = boxes(M, [[0, .842, .245, 1]]), feet = boxes(M, [[.225, .69, .335, 1]]);
    for (let i = 0; i < S * S; i++) { if (feet[i] && M.P[i * 3 + 1] > .5) feet[i] = 0; if (pants[i] && M.P[i * 3 + 1] > 1.2) pants[i] = 0; else if (pants[i]) sleeves[i] = 0; if (hands[i] && feet[i]) hands[i] = 0; }
    sameSkin(q, hands, tone);
    const L = along(j, 'L'), R = along(j, 'R'), ground = hex('#d8d3c4'), a = hex('#5d6f86'), b = hex('#7c5a45'), check = (u, v) => { const g = (s, w, p) => { const m = ((s % p) + p) % p; return m < w ? 1 : 0; }, h = Math.max(g(u, .0035, .019), 0), k = Math.max(g(v, .0035, .019), 0), h2 = g(u + .0095, .0012, .019), k2 = g(v + .0095, .0012, .019), m1 = (h + k) / 2, m2 = (h2 + k2) / 2; return [0, 1, 2].map(c => ground[c] * (1 - m1 * .85 - m2 * .7 * (1 - m1)) + a[c] * m1 * .85 + b[c] * m2 * .7 * (1 - m1)); };
    tint(C, sleeves, i => check(((i % S) / S) * 1.5, L(M.P[i * 3] > 0 ? M.P[i * 3] : -M.P[i * 3], M.P[i * 3 + 1], M.P[i * 3 + 2])), relief(C, sleeves, { wide: 0, power: 1.1 })); void R;
    const wool = hex('#5a5346'), r = relief(C, torso, { wide: 0, power: 1.1 }); tint(C, torso, i => { const x = (i % S) / S, y = (i / S | 0) / S; return Math.abs(x - .5) < .062 && y > .41 && y < .56 ? check(x * 1.5, y * 1.5) : wool; }, r);
    tint(C, pants, hex('#2b2a2c'), relief(C, pants, { wide: 24, power: .7 })); tint(C, feet, hex('#3c3a3b'), relief(C, feet, { wide: 12, power: .2 }));
    drop(j, t => within(j, t, PART.BODY, [[.35, .825, .65, 1]]) || tail(j, t)); grey(pic.head_color, shock(q), [.33, .325, .315]); const o = tidy(j); sized(o, .933, .97); return { p: finish(o), pictures: pic };
  } },
  Family_Grandmother: { cast: { sex: 'f', age: 68, wear: { ...wear('Female_Adult_09') } }, make() {
    const q = pair('Female_Adult_09', 'Sports_Female_02'), { pic, M, j } = q, C = pic.body_color, tone = cheek(pic);
    const knit = boxes(M, [[.305, 0, .695, .915], [0, .28, .37, .515]]), hands = boxes(M, [[0, 0, .2, .265]]), pants = boxes(M, [[0, .515, .31, 1]]), feet = boxes(M, [[.115, 0, .33, .29]]), blouse = boxes(M, [[.28, .05, .375, .29], [.28, .9, .72, 1]]);
    for (let i = 0; i < S * S; i++) { const k = i * 3, l = [C.d[k], C.d[k + 1], C.d[k + 2]], y = (i / S | 0) / S, x = (i % S) / S; if (feet[i] && M.P[k + 1] > .5) feet[i] = 0; if (feet[i] || blouse[i]) hands[i] = 0; if (feet[i]) blouse[i] = 0; if (blouse[i]) knit[i] = 0; if (knit[i] && y > .44 && Math.abs(x - .5) < .05) { const red = l[0] - l[2], pale = l[0] > 112 && red < 26; if (pale) { knit[i] = 0; blouse[i] = 1; } else if (l[0] > 150) { knit[i] = 0; hands[i] = 1; } } }
    sameSkin(q, hands, tone); tint(C, knit, hex('#75525f'), relief(C, knit, { wide: 60, power: 1 })); tint(C, pants, hex('#26272d'), relief(C, pants, { wide: 30, power: .8 })); tint(C, feet, hex('#54525c'), relief(C, feet, { wide: 14, power: .3 }));
    const ground = hex('#e8e0d6'), petals = ['#b65a6c', '#5c77a3', '#c98d4f'].map(hex), leaf = hex('#6d8660'), rb = relief(C, blouse, { wide: 0, power: .8 }); tint(C, blouse, i => { const x = (i % S) / S * 1.5 / .016, y = (i / S | 0) / S * 1.5 / .016, X = Math.floor(x), Y = Math.floor(y), h = noise(X * 7.3, Y * 9.1, 3) , cx = X + .5 + .2 * Math.sin(X * 3 + Y * 5), cy = Y + .5 + .2 * Math.cos(X * 5 - Y * 3), dx = x - cx, dy = y - cy, r = Math.hypot(dx, dy), f = .26 * (1 + .25 * Math.cos(5 * Math.atan2(dy, dx) + X)); if (r < .07) return hex('#e6c35a'); if (r < f) return petals[Math.floor(h * 2.99)]; if (Math.hypot(dx - .34, dy - .2) < .10 || Math.hypot(dx + .3, dy - .3) < .08) return leaf; return ground; }, rb);
    drop(j, t => tail(j, t)); grey(pic.head_color, shock(q), [.20, .195, .19]); const o = tidy(j); sized(o, .902, .96); return { p: finish(o), pictures: pic };
  } },
  Family_Daughter: { cast: { sex: 'f', age: 36, wear: { ...wear('Female_Adult_17'), low: 1.1, tail: wear('Sports_Female_02').tail } }, make() {
    const q = pair('Female_Adult_17', 'Sports_Female_02'), { pic, M, j } = q, C = pic.body_color, tone = cheek(pic);
    const shirt = boxes(M, [[.335, 0, .665, .92], [.27, .26, .73, .55]]), arms = boxes(M, [[0, .30, .272, .53], [0, 0, .205, .28]]), pants = boxes(M, [[0, .55, .335, 1]]), feet = boxes(M, [[.13, 0, .335, .30]]);
    for (let i = 0; i < S * S; i++) { if (feet[i] && M.P[i * 3 + 1] > .5) feet[i] = 0; if (feet[i] || shirt[i]) arms[i] = 0; if (pants[i] && M.P[i * 3 + 1] > 1.15) pants[i] = 0; }
    sameSkin(q, arms, tone); tint(C, shirt, hex('#b9b7b4'), relief(C, shirt, { wide: 60, power: 1 })); tint(C, pants, hex('#3d6273'), relief(C, pants, { wide: 30, power: .75 })); tint(C, feet, hex('#8d8790'), relief(C, feet, { wide: 14, power: .3 }));
    const map = sized(j, .938, .965), T = this.cast.wear.tail, a = map([T[0], T[1], T[2]], 1), b = map([T[0], T[3], T[2]], 1); this.cast.wear.tail = [a[0], a[1], a[2], b[1]]; return { p: finish(j), pictures: pic };
  } },
};
