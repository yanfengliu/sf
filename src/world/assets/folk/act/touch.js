// What of a body touches first. Everybody has some two hundred outline points (tools/bake/folk/moves.mjs, outline): for every bone those that stick out furthest. Put through a pose (Body.probe) they tell how high the hips
// must be for somebody to sit on the ground, how deep a head lies in a pillow, whether a knee is on the floor.
//   const o = outline(p, sizes);     o.lowest(pr, ['pelvis', 'thighL'])  → { y, at, part }     o.farthest(pr, [0, 0, -1], parts) → the point that lies furthest in a direction
import { B, BONES } from '../rig.js'; import { STAND } from '../pose.js';
const PARTS = new Map(), other = b => { const n = BONES[b][0]; return /L$/.test(n) ? B[n.slice(0, -1) + 'R'] : b; }, V = [0, 0, 0];
const partOf = b => { const n = BONES[b][0], s = /[LR]$/.test(n) ? n.at(-1) : ''; return /^(pelvis|hip)/.test(n) ? 'pelvis' : /^clav/.test(n) ? 'spine2' : /^(hair|eye|jaw)/.test(n) ? 'head' : /^(shoulder|armTwist)/.test(n) ? 'arm' + s : /^(elbow|foreTwist)/.test(n) ? 'fore' + s : /^knee/.test(n) ? 'shin' + s : n; };
// by: the crowd's people by name. Under a skirt nothing is modelled to sit on: whoever wears one has the seat of somebody in trousers.
const SEAT = new Set(['pelvis', 'thighL', 'thighR']);
export function outline(p, sizes, by = {}) { const it = p.v.it, L = points(p, sizes, it, null); if (!it.skirt) return new Outline(L); const o = by[it.child ? 'Female_Child_01' : 'Female_Adult_01']?.it; return new Outline(o ? [...L.filter(q => !SEAT.has(q.part)), ...points(p, sizes, o, SEAT)] : L); }
function points(p, sizes, it, only) {
  const { O: [from, n], points: D = sizes.points } = sizes[it.id] ?? it.fits, b = p.b, bind = only ? Float64Array.from(it.bind) : b.b, k = b.k, L = []; if (only) for (const [i, j] of STAND) for (let c = 0; c < 3; c++) bind[i * 3 + c] = bind[j * 3 + c];  for (let i = from; i < from + n; i++) { const o = i * 6, x = [D[o] / 10000, D[o + 1] / 10000, D[o + 2] / 10000], w = []; for (let c = 3; c < 6; c++) if (D[o + c]) w.push([D[o + c] >> 8, (D[o + c] & 255) / 255]); const part = partOf(w[0][0]); if (only && !only.has(part)) continue; const add = (x, w, part) => L.push({ part, w: w.map(([j, s]) => [j * 4, j * 3, s, (x[0] - bind[j * 3]) * k, (x[1] - bind[j * 3 + 1]) * k, (x[2] - bind[j * 3 + 2]) * k]) }); add(x, w, part); if (/L$/.test(part)) add([-x[0], x[1], x[2]], w.map(([j, s]) => [other(j), s]), part.slice(0, -1) + 'R'); }
  return L;
}
class Outline {
  constructor(L) { this.L = L; this.by = {}; for (const q of L) (this.by[q.part] ??= []).push(q); }
  at(pr, q, o = V) { let x = 0, y = 0, z = 0; const { Q, T } = pr; for (const [i, j, s, a, b, c] of q.w) { const u = Q[i], v = Q[i + 1], w = Q[i + 2], r = Q[i + 3], tx = 2 * (v * c - w * b), ty = 2 * (w * a - u * c), tz = 2 * (u * b - v * a); x += s * (T[j] + a + r * tx + v * tz - w * ty); y += s * (T[j + 1] + b + r * ty + w * tx - u * tz); z += s * (T[j + 2] + c + r * tz + u * ty - v * tx); } o[0] = x; o[1] = y; o[2] = z; return o; }
  farthest(pr, d, parts = null) { let m = -9, at = null, part = null; const go = q => { const p = this.at(pr, q), e = p[0] * d[0] + p[1] * d[1] + p[2] * d[2]; if (e > m) { m = e; at = [p[0], p[1], p[2]]; part = q.part; } }; if (parts) for (const n of parts) for (const q of this.by[n] ?? []) go(q); else this.L.forEach(go); return { d: m, at, part }; }
  lowest(pr, parts) { const r = this.farthest(pr, [0, -1, 0], parts); return { y: -r.d, at: r.at, part: r.part }; }
}
void PARTS;
