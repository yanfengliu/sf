// Every single leaf of a shoot, for the crowns next to the lens. Further off a sprig of twenty leaves is one flat photograph (leaves.js); within some metres one sees that it is flat, and that its edge is a line.
// Here the same leaves stand where the photograph shows them, each with its own place, its own turn and its own shade. Plain arithmetic, no graphics card: tools/crowntest.mjs reads it as well.
import { rng, look, mm, norm, cross, add, mul, sub, dot, len, quatOf, clamp } from './util.js';
import { FOLIAGE } from './foliage-specs.js';

// Kinds whose cards carry many blades. A plane's card is one leaf already; needles and scales stay on their cards, there are too many of them.
export const SINGLE = Object.keys(FOLIAGE).filter(k => FOLIAGE[k].leaf.type === 'blade' && !['cordyline', 'fan', 'phoenix'].includes(k));
export const WIDTH = 12; // numbers a leaf or a length of twig takes, three texels:
//   leaf  x, y, z of the foot of the blade, its length | how it is turned (quaternion: x across, y along, z the upper side) | hue, age, chance (0 to 1), how open it lies (0 shut in, 1 free)
//   twig  x, y, z of its foot, minus its radius there  | the way to its tip, its radius there                                | how it bends: that much times t (1 - t) beside the straight way; how green it is

// The photographs and shoots of a kind, made again with the same numbers as in bakeLeaves. id: which number the kind has there, `leaves.species[kind].id`
export function made(kind, id) { const s = FOLIAGE[kind], R = rng(1000 + id * 17), sets = s.cards(R).map(c => ({ y0: 0.02, ...c })); return { leaf: s.leaf, sets, shoots: s.shoots(R, sets) }; }

// -> one Float32Array for each shoot of the kind, leaves first, then twigs; `leaves` says how many of them are leaves. The twig the cards hang on is not among them, it is drawn with the cards at any distance.
export const singles = (kind, id) => { const M = made(kind, id); return M.shoots.map((_, v) => single(M, v)); };
export function single({ leaf, sets, shoots }, v) {
  const L = [], T = [], R = rng(77 + v), sh = shoots[v];
  for (const c of sh.cards) {
    if (c.strip) continue;
    const set = sets[c.v], s = c.w / set.S, m = c.mirror ? -1 : 1, [X, Y, Z] = c.ax, M = [X[0] * m, Y[0], Z[0], c.p[0], X[1] * m, Y[1], Z[1], c.p[1], X[2] * m, Y[2], Z[2], c.p[2]], fold = Math.floor(clamp(c.fold, 0, 0.98) * 64) / 64, droop = clamp(c.droop, 0, 0.98);
    // The card is bent: its tip hangs, its halves fold (LEAF_V). A leaf goes with the place it grows from.
    const bent = p => { const x = p[0] * s, y = p[1] * s, u = clamp(y / c.w + set.y0, 0, 1); return [x, y, p[2] * s - droop * c.w * u * u - fold * Math.abs(x)]; }, slope = (p, a) => { const u = clamp(p[1] * s / c.w + set.y0, 0, 1); return [a[0], a[1], a[2] - 2 * droop * u * a[1] - fold * Math.sign(p[0]) * a[0]]; };
    const at = p => { const q = bent(p); return [M[0] * q[0] + M[1] * q[1] + M[2] * q[2] + M[3], M[4] * q[0] + M[5] * q[1] + M[6] * q[2] + M[7], M[8] * q[0] + M[9] * q[1] + M[10] * q[2] + M[11]]; }, way = (p, a) => { const q = slope(p, a); return [M[0] * q[0] + M[1] * q[1] + M[2] * q[2], M[4] * q[0] + M[5] * q[1] + M[6] * q[2], M[8] * q[0] + M[9] * q[1] + M[10] * q[2]]; };
    let run = null; // the lengths of one twig become one, bent as it was: it starts where another ended
    const close = () => { if (run) { const a = at(run.a), d = sub(at(run.b), a), h = sub(at(run.mid), a), t = clamp(dot(h, d) / (dot(d, d) || 1), 0.1, 0.9); T.push([...a, -run.r0 * s, ...d, run.r1 * s, ...mul(sub(h, mul(d, t)), 1 / (t * (1 - t))), run.green]); run = null; } };
    for (const l of set.leaves) {
      const p = [l.m[3], l.m[7], l.m[11]], y = [l.m[1], l.m[5], l.m[9]], x = [l.m[0], l.m[4], l.m[8]], z = [l.m[2], l.m[6], l.m[10]];
      if (l.t < 0) { // a length of twig, or the stalk of the next leaf, which its blade brings along
        const a = p, b = add(p, y), r = len(x); if (run && len(sub(run.b, a)) < 1e-6) { run.b = b; run.r1 = r; if (++run.k === 2) run.mid = add(run.a, sub(a, run.a), 1.0); continue; } close(); if (r > leafless(set) * 0.72) run = { a, b, mid: add(a, y, 0.5), r0: r, r1: r, k: 1, green: l.v[2] }; continue;
      }
      close(); const D = way(p, y), n = len(D), Yy = mul(D, 1 / n), Zz = way(p, z), [A, B, C] = look(Yy, Zz), f = at(p);
      L.push([...f, n, ...quatOf(A, B, C), l.v[0] + c.hue * 0.45, l.v[1], R(), c.ao]);
    }
    close();
  }
  shade(L, leaf); const out = new Float32Array((L.length + T.length) * WIDTH); [...L, ...T].forEach((q, i) => out.set(q, i * WIDTH)); return { data: out, leaves: L.length, twigs: T.length };
}
// The thickest thing on a card that is no stalk of a leaf: the radius its twig begins with.
const leafless = set => set.thick ??= Math.max(1e-5, ...set.leaves.filter(l => l.t < 0).map(l => Math.hypot(l.m[0], l.m[4], l.m[8])));

// How open a leaf lies: the others take light away from it by the part of its sky they cover, on the side they are on. Above and below count alike.
function shade(L, leaf) {
  const face = 2 * (leaf.W ?? 0.3) * 0.65, up = L.map(q => { const [x, y, z, w] = q.slice(4, 8); return [2 * (x * z + w * y), 2 * (y * z - w * x), 1 - 2 * (x * x + y * y)]; }), mid = L.map(q => { const [x, y, z, w] = q.slice(4, 8), h = q[3] * 0.5; return [q[0] + h * 2 * (x * y - w * z), q[1] + h * (1 - 2 * (x * x + z * z)), q[2] + h * 2 * (y * z + w * x)]; });
  L.forEach((q, i) => { let a = 0, b = 0; for (let j = 0; j < L.length; j++) { if (j === i) continue; const d = sub(mid[j], mid[i]), l2 = dot(d, d); if (l2 > 0.04) continue; const l = Math.sqrt(l2) + 1e-6, c = dot(d, up[i]) / l, e = Math.abs(dot(d, up[j])) / l, o = face * L[j][3] ** 2 * e / (l2 + 0.0004) * Math.abs(c) / Math.PI; if (c > 0) a += o; else b += o; } q[11] *= Math.exp(-0.9 * (0.5 * (a + b))); });
}
