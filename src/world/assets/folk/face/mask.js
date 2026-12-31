// What on a head is hair and what is skin. The bodies say it with a mask in the picture (0 hair, 255 skin), but with two mistakes: ponytails and buns count as skin in part, and so does a patch at the back of the crown. Near the lens they had pores. Here every corner of the net gets a number, 0 to 15: how much it is hair although the mask says skin. Pure numbers, no three.js.
import { FACE } from './head.js';
const { min, max, abs, floor, log, hypot } = Math, lum = c => .2126 * c[0] + .7152 * c[1] + .0722 * c[2], ease = (a, b, x) => { x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
// b: body (head.js), pic: { n, c, skin } as for the hairs (hair.js)
// The mean colour around a place of the picture, and how much of that is skin
const around_ = pic => (u, z, r = 9) => { const S = pic.n, s = [0, 0, 0]; let w = 0, skin = 0; for (let j = -r; j <= r; j += 3) for (let i = -r; i <= r; i += 3) { const x = floor(u * S) + i, y = floor(z * S) + j; if (x < 0 || y < 0 || x >= S || y >= S) continue; const o = y * S + x; for (let q = 0; q < 3; q++) s[q] += (pic.c[o * 4 + q] / 255) ** 2.2; skin += pic.skin[o]; w++; } return [s.map(v => v / max(1, w)), skin / max(1, w) / 255]; };
// The colour that the hair of a head has on the whole, null for whoever has none or wears a hat
function mane({ U, K, T, it }, pic) { if (it.cover) return null; const at = around_(pic); let mean = [0, 0, 0], many = 0; for (let t = 0; t < T.length; t += 3) { if (K[T[t]] !== FACE) continue; const [c, skin] = at((U[T[t] * 2] + U[T[t + 1] * 2] + U[T[t + 2] * 2]) / 3, (U[T[t] * 2 + 1] + U[T[t + 1] * 2 + 1] + U[T[t + 2] * 2 + 1]) / 3, 3); if (skin < .05) { mean = mean.map((v, j) => v + c[j]); many++; } } return many < 12 ? null : mean.map(v => v / many); }
// A colour as three numbers whose differences count alike. How bright it is counts little, for shade is painted into the pictures.
const say = q => [.45 * log(max(lum(q), 1e-3)), 3 * log(max(q[1], 1e-4) / max(q[0], 1e-4)), log(max(q[2], 1e-4) / max(q[0], 1e-4))];
// The dots on both sides of the hairline, up to two centimetres from it, each as say has it: skin of the forehead and hair above it
export function line({ n, c, skin }) {
  const R = 21, W = n + 1, S = new Float64Array(W * W), F = [], H = [], at = i => say([0, 1, 2].map(j => (c[i * 4 + j] / 255) ** 2.2)); for (let y = 0; y < n; y++) for (let x = 0, row = 0; x < n; x++) { row += skin[y * n + x] / 255; S[(y + 1) * W + x + 1] = S[y * W + x + 1] + row; }
  for (let y = 30; y < 150; y++) for (let x = floor(n * .2); x < n * .8; x++) { const a = max(0, x - R), b = min(n, x + R + 1), e = max(0, y - R), f = y + R + 1, k = (S[f * W + b] - S[e * W + b] - S[f * W + a] + S[e * W + a]) / ((b - a) * (f - e)), i = y * n + x; if (skin[i] < 5 && k > .03 && k < .5) H.push(at(i)); else if (skin[i] > 250 && k > .5 && k < .97 && y > 50 && abs(x / n - .5) < .14) F.push(at(i)); }
  return [F, H]; }
// How the skin shader tells hair from skin by colour (edge.js): four numbers, so that say(colour) times the first three, less the fourth, is 0 where it is skin for sure and 1 where it is hair for sure. The skin is that of the forehead, for a fair one is as pale as fair hair is red. The closer the two are, the more a dot has to look like hair. All 0: do not ask
export function parts(it, pic) {
  const none = [0, 0, 0, 0]; if (it.cover) return none; const [F, H] = line(pic), mid = (L, j) => L.map(q => q[j]).sort((a, b) => a - b)[L.length >> 1]; if (min(F.length, H.length) < 200) return none;
  const s = [0, 1, 2].map(j => mid(F, j)), d = s.map((v, j) => mid(H, j) - v), all = d.reduce((a, v) => a + v * v, 0), far = ease(.5, 1.5, all), from = .42 - .12 * far, wide = .23 + .02 * far; return all < .1 ? none : [...d.map(v => v / all / wide), (d.reduce((a, v, j) => a + v * s[j], 0) / all + from) / wide]; }
export function hairy(b, pic) {
  const { P, W, U, K, T, it } = b, out = new Uint8Array(K.length), F = []; if (it.cover) return out; for (let t = 0; t < T.length; t += 3) if (K[T[t]] === FACE) F.push(t);
  // Pieces that hang together in the picture. The largest is face, neck and scalp in one; what lies beside it hangs from the head: tails, buns, plaits. Tiny ones are earrings.
  const root = Int32Array.from(K, (_, i) => i), find = v => { while (root[v] !== v) v = root[v] = root[root[v]]; return v; }; for (const t of F) { root[find(T[t + 1])] = find(T[t]); root[find(T[t + 2])] = find(T[t]); }
  const size = new Map(); for (const t of F) { const [p, q, r] = [0, 1, 2].map(k => [0, 1, 2].map(j => P[W[T[t + k]] * 3 + j])), a = q.map((v, j) => v - p[j]), e = r.map((v, j) => v - p[j]), i = find(T[t]); size.set(i, (size.get(i) ?? 0) + hypot(a[1] * e[2] - a[2] * e[1], a[2] * e[0] - a[0] * e[2], a[0] * e[1] - a[1] * e[0]) / 2); } const head = [...size].reduce((x, y) => y[1] > x[1] ? y : x, [-1, 0])[0];
  const mean = mane(b, pic); if (!mean) return out; // on the crown its colour decides whether there is hair at all
  const s = say(it.tone ?? [.5, .3, .2]), d = say(mean).map((v, j) => v - s[j]), all = d.reduce((a, v) => a + v * v, 0) || 1, around = around_(pic), like = q => say(q).reduce((a, v, j) => a + (v - s[j]) * d[j], 0) / all; // 0 like the skin, 1 like the hair
  for (const c of new Set(F.flatMap(t => [T[t], T[t + 1], T[t + 2]]))) { const u = U[c * 2], z = U[c * 2 + 1], i = find(c); out[c] = i !== head ? (size.get(i) > .0015 ? 15 : 0) : z < .19 && abs(u - .5) > .2 ? Math.round(15 * ease(.15, .45, like(around(u, z)[0]))) : 0; }
  return out; }
