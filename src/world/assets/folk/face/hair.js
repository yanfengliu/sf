// Single hairs over the hair that lies on a head as a painted skin: loose ones that stand off all over it, short fine ones along its edge on forehead, temple and nape, beards, brows and down. Where hair grows, which way it is combed and what colour it has comes from the body and from its own picture. Pure numbers, no three.js.
import { FACE } from './head.js';
import { chance } from './who.js';
import { downy } from './zones.js';
import { natural } from './tone.js';
import { curls } from './curls.js';
import { locks, LOCKS } from './locks.js';
const { hypot, min, max, abs, floor, sqrt, sign, exp } = Math, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => { const l = hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, sum = (...L) => [0, 1, 2].map(k => L.reduce((s, [v, w]) => s + v[k] * w, 0)), ease = (a, b, x) => { x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, lum = c => .2126 * c[0] + .7152 * c[1] + .0722 * c[2];
export const LOOSE = 1, EDGE = 2, BROW = 3, DOWN = 4;
// Two bytes that hold a direction (as in the bodies, assemble.js)
const way = v => { const x = (v & 255) / 255 * 2 - 1, y = (v >> 8) / 255 * 2 - 1, z = 1 - abs(x) - abs(y), t = max(-z, 0); return unit([x + (x >= 0 ? -t : t), y + (y >= 0 ? -t : t), z]); };
const dice = (k, from) => () => chance(k, from++);

// Every triangle of the skin of a head: its corners in the net and on the body, which way it faces, its middle in the picture, and how many places fall to it if there are so many in a square centimetre
function each(b, r, dense, wanted, visit) {
  const { P, W, U, K, T } = b; for (let t = 0; t < T.length; t += 3) {
    if (K[T[t]] !== FACE) continue; const c = [T[t], T[t + 1], T[t + 2]], u = (U[c[0] * 2] + U[c[1] * 2] + U[c[2] * 2]) / 3, z = (U[c[0] * 2 + 1] + U[c[1] * 2 + 1] + U[c[2] * 2 + 1]) / 3, about = wanted(u, z, c); if (!about) continue;
    const v = c.map(q => W[q]), p = v.map(i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]), n = cross(sum([p[1], 1], [p[0], -1]), sum([p[2], 1], [p[0], -1])), flat = unit(n), many = hypot(...n) / 2 * 1e4 * dense; for (let i = floor(many) + (r() < many % 1 ? 1 : 0); i > 0; i--) visit(spot(b, { c, v, p, flat }, r), about); } }
// A place in it by chance: the share of each corner, where it lies in the picture and on the body, and which way the body faces there
function spot({ N, U }, t, r) { const s = sqrt(r()), y = r(), g = [1 - s, s * (1 - y), s * y], u = g.reduce((x, k, j) => x + U[t.c[j] * 2] * k, 0), z = g.reduce((x, k, j) => x + U[t.c[j] * 2 + 1] * k, 0); return { ...t, g, u, z, at: sum([t.p[0], g[0]], [t.p[1], g[1]], [t.p[2], g[2]]), n: unit(sum(...t.v.map((j, k) => [[N[j * 3], N[j * 3 + 1], N[j * 3 + 2]], g[k]]))) }; }
// A hair on it: the way it lies along the skin, how far it stands up and to the side at its root (up, off) and at its tip (up1, off1), how it hangs. It follows the round of the head at most and never grows into it.
function grow(q, aim, { up, off, up1, off1, hang = [0, 0, 0], least = .04 }, more) {
  const lie = unit(sum([aim, 1], [q.n, -dot(aim, q.n)])), side = cross(q.n, lie), out = (w, l) => unit(sum([w, 1], [q.flat, max(0, l - dot(w, q.flat))])), way0 = out(unit(sum([lie, 1], [q.n, up], [side, off])), least), way1 = out(unit(sum([lie, 1], [q.n, up1], [side, off1], [hang, 1])), -more.len / .10);
  return { tri: q.v, w: [q.g[1] / max(1e-6, 1 - q.g[2]), q.g[2]], root: q.at, way: way0, bend: sum([way1, 1], [way0, -1]), ...more }; }
// What the picture says of a place: its colour, and how much it is skin and not hair, there and around it
export function reader(pic) { const S = pic.n, o = (u, v) => min(S - 1, max(0, floor(v * S))) * S + min(S - 1, max(0, floor(u * S))), skin = (u, v) => pic.skin[o(u, v)] / 255; return { skin, soft: (u, v) => { let s = 0; for (let i = 0; i < 9; i++) s += skin(u + (i % 3 - 1) * 3 / S, v + (floor(i / 3) - 1) * 3 / S); return s / 9; }, colour: (u, v) => { const k = o(u, v) * 4; return [0, 1, 2].map(j => (pic.c[k + j] / 255) ** 2.2); } }; }

// Where a beard and what grows down before the ears lie in the picture
const low = (u, z) => { const x = abs(u - .5); return z > .362 && z < .60 && x < .225 || z > .30 && z < .45 && x > .15 && x < .235; };
// How much of a beard there is at a place: in the bodies it counts as skin, but in the picture it is greyer than skin, or much darker. null for whoever has none on the chin.
export function bearded({ colour }, who) {
  const red = who.tone[0] / who.tone[1], l = lum(who.tone), much = (u, z) => { let c = [0, 0, 0]; for (let i = 0; i < 9; i++) c = sum([c, 1], [colour(u + (i % 3 - 1) * .005, z + (floor(i / 3) - 1) * .005), 1 / 9]); return max(ease(.88, .70, c[0] / max(c[1], 1e-4) / red), ease(.42, .22, lum(c) / l)); };
  let n = 0; for (let i = 0; i < 60; i++) if (much(.5 + (i % 10 - 4.5) * .011, .445 + floor(i / 10) * .010) > .5) n++; return n > 15 ? much : null; }
// b: body (head.js), who: traits (who.js), tuft: which corners are hair although the mask says skin (mask.js), pic: { n, c: its picture, four bytes a dot, skin: how much each dot is skin and not hair, 0 to 255 }
export function hairs(b, who, pic, tuft = null) {
  const { P, W, U, K, T, it } = b, H = [], D = it.data.dir.array, r = dice(who.k * 17 + 3, 50000), read = reader(pic), { soft, colour } = read, man = !who.her && !who.child, chin = man ? bearded(read, who) : null, hat = !!it.cover, ours = (u, z) => (chin && low(u, z) ? 2 : hat ? 0 : 1);
  // What their hair is like on the whole: the mean of all that is surely hair. Under a hat only the beard is.
  let all = [0, 0, 0], many = 0; for (let t = 0; t < T.length; t += 3) if (K[T[t]] === FACE) { const u = (U[T[t] * 2] + U[T[t + 1] * 2] + U[T[t + 2] * 2]) / 3, z = (U[T[t] * 2 + 1] + U[T[t + 1] * 2 + 1] + U[T[t + 2] * 2 + 1]) / 3; if (ours(u, z) === 2 ? chin(u, z) > .8 : ours(u, z) && soft(u, z) < .1) { all = sum([all, 1], [colour(u, z), 1]); many++; } } const mean = many > 8 ? all.map(v => v / many) : [.05, .035, .025];
  // How long: strips of hair hang from the head, or it is cut short. Then many short hairs stand up all over and make a soft outline. Older people have less.
  const long = it.hair && who.her ? 1 : it.hair ? .45 : who.her ? .8 : .16, crop = long < .2, thin = 1 - .45 * who.old, share = crop ? .17 : it.hair && !who.her ? .07 : .020 + .014 * long;
  // Which end of a strand is its root the bodies do not always know: what most of the hair around says counts, and where that is divided, or the hair is short, it lies from the forehead over the crown down to the nape.
  const mid = it.eyes.reduce((s, e) => [s[0] + e.c[0] / 2, s[1] + e.c[1] / 2 + .045, s[2] + e.c[2] / 2 - .085], [0, 0, 0]), known = new Map(); if (it.hair) for (let c = 0; c < W.length; c++) if (K[c] === FACE && !known.has(W[c]) && soft(U[c * 2], U[c * 2 + 1]) < .35) known.set(W[c], way(D[W[c]])); const roots = [...known].map(([v, d]) => [P[v * 3], P[v * 3 + 1], P[v * 3 + 2], d]);
  const lie = p => { const x = unit(sum([p, 1], [mid, -1])), guess = unit([0, x[2] - .35, -x[1] - .25]); if (!it.hair) return [guess, 1]; const m = [0, 0, 0]; let n = 0; for (const [a, b, c, d] of roots) if (abs(a - p[0]) < .025 && abs(b - p[1]) < .025 && abs(c - p[2]) < .025) { for (let k = 0; k < 3; k++) m[k] += d[k]; n++; } return n && hypot(...m) / n > .55 ? [unit(m), 0] : [guess, .25]; };
  const wanted = (u, z, c) => { const kind = ours(u, z); if (!kind || max(...c.map(i => kind === 2 ? chin(U[i * 2], U[i * 2 + 1]) : 1 - soft(U[i * 2], U[i * 2 + 1]) * (1 - (tuft ? tuft[i] / 15 : 0)))) < .08) return null; const p = c.map(i => [P[W[i] * 3], P[W[i] * 3 + 1], P[W[i] * 3 + 2]]), m = sum([p[0], 1 / 3], [p[1], 1 / 3], [p[2], 1 / 3]); return { kind, lie: kind === 2 || man && low(u, z) ? [unit([sign(m[0]) * min(1, abs(m[0]) / .03) * .35, -1, .15]), 1] : lie(m) }; };
  if (many > 8) each(b, r, 34, wanted, (q, { kind, lie: [ref, sure] }) => {
    if (q.z > .235 && q.z < .33 && abs(q.u - .5) < .125) return; /* brows and lashes are hair too, but not of the head */ const face = kind === 2, m = face ? 1 - chin(q.u, q.z) : soft(q.u, q.z) * (1 - (tuft ? q.c.reduce((x, i, k) => x + tuft[i] * q.g[k], 0) / 15 : 0)), edge = ease(.10, .35, m) * ease(.92, .60, m), pick = r(), loose = m < .25 && pick < (face ? .34 : it.perm || LOCKS[it.id] ? 0 : share * thin), fine = !loose && pick < edge * .36 * thin; if (!loose && !fine) return;
    const aim = sum([ref, sure + .02], ...q.v.map((j, k) => { const d = way(D[j]); return [d, q.g[k] * (1 - sure) * (dot(d, ref) < 0 ? -1 : 1)]; })), up = (loose ? .05 + .38 * r() ** 2.6 + (r() < .05 ? .5 : 0) : .08 + .20 * r()) + (face ? .20 + .35 * r() : crop ? .30 + .25 * r() : 0), off = (r() - .5) * (loose ? .8 : .6), turn = (r() - .5) * (loose ? 1.3 : .9), own = r();
    const len = face ? (loose ? .005 + .007 * r() : .003 + .003 * r()) : !loose ? (.004 + .010 * r()) * (.45 + .75 * long) : crop ? .006 + .008 * r() : (.008 + .032 * r() ** 1.5) * (.25 + .95 * long), c0 = m < .3 ? colour(q.u, q.z) : mean, near = face ? .65 : .35, k = (.80 + .55 * own) * (loose ? 1.12 : 1);
    H.push(grow(q, aim, { up, off, up1: up * (loose ? .6 : .2), off1: off + turn, hang: [0, loose ? -.35 * long : -.1, 0] }, { len, wide: (loose ? .000074 : .000058) * (.8 + .4 * r()), kind: loose ? LOOSE : EDGE, colour: natural([0, 1, 2].map(j => (c0[j] * near + mean[j] * (1 - near)) * k), who.tone).map(v => min(1, v)), gloss: .55, gather: loose ? 1 : .7, own })); });
  if (it.perm) for (const h of curls(b, { each, r, wanted, soft })) H.push(h); // somebody with a permanent wave has curls there instead of loose hairs
  else if (LOCKS[it.id]) for (const h of locks(b, LOCKS[it.id], { each, r, wanted, soft })) H.push(h); // and a guest whose hair is only painted has locks
  return brows(b, who, pic, H, hat ? [.05, .035, .025] : mean); }

// Brows: painted ones stay as their ground, hairs stand on it wherever the picture is darker there than the skin around
const BROWS = [[.052, .2525, .022, .0085], [.078, .2465, .024, .0085], [.101, .2535, .016, .0085]];
function brows(b, who, pic, H, mean) {
  const r = dice(who.k * 23 + 5, 90000), { colour } = reader(pic), l0 = lum(colour(.5, .215)) || .3;
  each(b, r, 210, (u, z) => z > .22 && z < .28 && abs(u - .5) > .015 && abs(u - .5) < .14, q => {
    const x = abs(q.u - .5), zone = BROWS.reduce((s, [cx, cy, rx, ry]) => s + exp(-(abs((x - cx) / rx) ** 3 + abs((q.z - cy) / ry) ** 3)), 0), c = colour(q.u, q.z); if (r() > min(1, zone) * ease(.72, .35, lum(c) / l0) * (1 - .35 * who.old)) return;
    const out = sign(q.at[0]), k = ease(.036, .112, x), under = ease(.254, .244, q.z), off = (r() - .5) * .5; // near the nose they stand up, farther out they lie down to the side
    H.push(grow(q, [out * (.25 + .85 * k), 1 - 1.35 * k - .55 * under, 0], { up: .30 + .25 * r(), off, up1: .02, off1: off + (r() - .5) * .4, hang: [out * .5, 0, 0] }, { len: (who.her ? .0052 : .0068) * (.7 + .5 * r()) * (who.child ? .7 : 1) * (1 - .25 * k), wide: .000074 * (.8 + .4 * r()) * (who.child ? .75 : 1), kind: BROW, colour: natural(mean.map((v, j) => max(.004, min(v * .55, c[j] * .8))), who.tone), gloss: .4, gather: .6, own: r() })); });
  return H; }

// Down: short fine hairs with next to no colour on cheek, jaw, upper lip and neck. One by one nobody sees them; along the outline, with the light behind, they are a soft bright seam. Men shave most of it off.
export function down(b, who, pic) {
  const H = [], r = dice(who.k * 29 + 11, 130000), { skin } = reader(pic), pale = who.dark > .5 ? [.18, .12, .08] : [.48, .36, .26], much = who.child ? 1 : who.her ? .9 : .42;
  each(b, r, 13, (u, z) => z > .16 && z < .64 && downy(u, z) > .02, q => {
    if (r() > downy(q.u, q.z) * much || skin(q.u, q.z) < .8) return; const x = abs(q.u - .5), side = ease(.05, .16, x), ear = ease(.13, .20, x) * ease(.42, .34, q.z), off = (r() - .5) * .9, up = .45 + .7 * r();
    H.push(grow(q, [sign(q.at[0]) * (.55 - .35 * side), -.8, -.15 - .45 * side], { up, off, up1: up * .35, off1: off * 1.4, least: .2 }, { len: (.0014 + .0014 * r()) * (1 + 1.2 * ear) * (who.child ? .8 : 1), wide: .000085 * (.7 + .5 * r()), kind: DOWN, colour: pale.map(c => c * (.8 + .4 * r())), gloss: .25, gather: .6, own: r() })); });
  return H; }
