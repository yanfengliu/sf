// What a tunnel is: a tube along a road, told by its two mouths as the laser sees them. Pure, used by the bake (tools/bake/freeways/tubes.mjs) and by the helper that grows it (tunnels.js).
//   kind   arch: a flat vault of cast concrete whose mouth leans back (Presidio Parkway, 2012 and 2015) · bore: one round vault for both directions (MacArthur Tunnel, 1940) · box: a flat roof
//   road   the road whose line it follows; l is counted from there, metres to the right
//   a, b   the mouths where one drives in and out: s where the left and the right wall begin at the road's height, l of both walls, H the crown above the road, R how flat the vault is there
//   H      the crown further in; mid: more places of the walls, [s, left, right]; well: stretches without a roof, [from, to]
//   open   for each mouth the ground that has to give way, [s, from, to] every metre
//   look   how it is finished and lit, where that is not told by its kind: LOOK; spring: where its vault begins; inner: metres from its ends to the true mouths, where it goes on into another tube; bare: [a, b] ends that get no wall or beam of their own (portals.js builds one, or nothing is needed); posts: columns in the middle, [s, l, how long where it is a wall]; plinth: [from, to, l, width, height]; bars: round beams, [s, radius, height of the middle]; rise: metres within which the crown comes from the mouth's height to H
export const LEAN = 1.45, SHELL = 0.55, KINDS = ['arch', 'bore', 'box'], LEDGE = [0.55, 0.75, 0.32], SPRING = 1.55, LOOK = { arch: 0, bore: 1, box: 2, tiles: 3, stockton: 4, bare: 5, stucco: 6 }; // a leaning mouth stands so many metres further in for every metre of height; the shell is so thick; width of the ledge at the foot of the walls; where the round vault begins
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, mean = v => (v[0] + v[1]) / 2;
export class Tube {
  constructor(T) { Object.assign(this, T); this.lean = T.kind === 0 ? LEAN : 0; this.look = T.look ?? T.kind; this.ledge = this.look > 2 ? 0 : LEDGE[T.kind]; this.spring = T.spring ?? SPRING; this.inner = T.inner ?? [0, 0]; this.way = [[mean(T.a.s), ...T.a.l], ...(T.mid ?? []), [mean(T.b.s), ...T.b.l]]; this.top = [mean(T.a.s) + this.lean * T.a.H, mean(T.b.s) - this.lean * T.b.H]; } // top: where the crown of each mouth stands
  // The wall on the left (f 0) or right (1) at s.
  wall(f, s) { const W = this.way; let i = 0; while (i < W.length - 2 && s > W[i + 1][0]) i++; const [p, q] = [W[i], W[i + 1]], t = clamp((s - p[0]) / (q[0] - p[0]), 0, 1); return p[1 + f] + (q[1 + f] - p[1 + f]) * t; }
  // Where the mouth stands at the road's height, l metres to the right.
  foot(end, l) { const m = end ? this.b : this.a, t = (l - m.l[0]) / (m.l[1] - m.l[0]); return m.s[0] + (m.s[1] - m.s[0]) * t; }
  // Metres from the nearer mouth, below 0 in front of its crown.
  deep(s) { let d = Math.min(s - this.top[0] + this.inner[0], this.top[1] - s + this.inner[1]); for (const [a, b] of this.well ?? []) d = Math.min(d, s < a ? a - s : s > b ? s - b : -Math.min(s - a, b - s)); return d; }
  // The mouths are wider and higher than the tube behind them.
  crown(s) { const { a, b, H, rise = 5.5 } = this; return H + (a.H - H) * (1 - ease((s - this.top[0]) / rise)) + (b.H - H) * (1 - ease((this.top[1] - s) / rise)); }
  flat(s) { const A = this.a.R ?? 20, B = this.b.R ?? 20, t = clamp((s - this.top[0]) / (this.top[1] - this.top[0]), 0, 1); return A + (B - A) * t * t; }
  // The vault between walls 2 w apart: [circle of the crown, circle of the corners, height of the corners' middle].
  #arch(w, H, R) { const c = Math.min(1.7, w * 0.4), y = H - R + Math.sqrt(Math.max(0, (R - c) ** 2 - (w - c) ** 2)); return [c, y]; }
  // Height of the ceiling over the road at a place.
  under(s, l) { const p = this.wall(0, s), q = this.wall(1, s), w = (q - p) / 2, x = Math.min(Math.abs(l - (p + q) / 2), w - 1e-3), H = this.crown(s); if (this.kind === 2) return H; if (this.kind === 1) return this.spring + (H - this.spring) * Math.sqrt(1 - (x / w) ** 2); const R = this.flat(s), [c, y] = this.#arch(w, H, R), t = (w - c) * R / (R - c); return x < t ? H - R + Math.sqrt(R * R - x * x) : y + Math.sqrt(Math.max(0, c * c - (x - w + c) ** 2)); }
  // For the ground above: how many metres a place lies inside the shell, and up to which height over the road the ground gives way there. In front of the crown all of it does.
  cover(s, l) { const a = this.wall(0, s) - 0.35, b = this.wall(1, s) + 0.35, w = (b - a) / 2, x = Math.min(Math.abs(l - (a + b) / 2), w), f = clamp((l - a) / (b - a), 0, 1), m = this.a.l, n = this.b.l, front = Math.min(s - this.foot(0, m[0] + (m[1] - m[0]) * f), this.foot(1, n[0] + (n[1] - n[0]) * f) - s) + 0.5, H = this.crown(s), R = this.flat(s); let h = H; if (this.kind === 0) h = H - R + Math.sqrt(Math.max(0, R * R - x * x)); else if (this.kind === 1) h = this.under(s, l); if (this.deep(s) < 0) h += 6; return [Math.min(l - a, b - l, front), h + 0.2]; }
  // The outline of the inside from the left foot over the vault to the right foot: [l, height, and where the face looks: sideways, up, metres of wall from the nearer foot]. Always the same number of points.
  outline(s, H = this.crown(s), p = this.wall(0, s), q = this.wall(1, s), R = this.flat(s)) {
    const w = (q - p) / 2, m = (p + q) / 2, L = []; if (this.kind === 2) { for (const d of [-1, 1]) for (const g of d < 0 ? [0, H, H] : [H, H, 0]) { const flat = L.length === 2 || L.length === 3; L.push([m + d * w, g, flat ? 0 : -d, flat ? -1 : 0, flat ? this.look > 2 && d > 0 ? H + 2 * w : H : g]); } return L; }
    if (this.kind === 1) { const N = this.look > 2 ? 40 : 24, Y = this.spring, h = H - Y, up = [0]; for (let i = 1; i <= N / 2; i++) { const a = Math.PI * (i - 1) / N, b = Math.PI * i / N; up.push(up[i - 1] + Math.hypot(w * (Math.cos(a) - Math.cos(b)), h * (Math.sin(b) - Math.sin(a)))); } L.push([p, 0, 1, 0, 0]); for (let i = 0; i <= N; i++) { const t = Math.PI * (1 - i / N), c = Math.cos(t), z = Math.sin(t), g = Math.hypot(c * h, z * w) || 1; L.push([m + w * c, Y + h * z, -c * h / g, -z * w / g, Y + up[Math.min(i, N - i)]]); } L.push([q, 0, -1, 0, 0]); return L; }
    const [c, y] = this.#arch(w, H, R), full = Math.atan2(R - c > 0 ? y - (H - R) : 0, w - c), K = 5, N = 14, half = []; // half: from the right foot to the crown
    half.push([w, 0, -1, 0, 0]); for (let i = 0; i <= K; i++) { const t = full * i / K; half.push([w - c + c * Math.cos(t), y + c * Math.sin(t), -Math.cos(t), -Math.sin(t), y + c * t]); } const e = half.at(-1)[4]; for (let i = 1; i <= N / 2; i++) { const t = full + (Math.PI / 2 - full) * i / (N / 2); half.push([R * Math.cos(t), H - R + R * Math.sin(t), -Math.cos(t), -Math.sin(t), e + R * (t - full)]); }
    for (const o of half) L.push([m - o[0], o[1], -o[2], o[3], o[4]]); for (let i = half.length - 2; i >= 0; i--) { const o = half[i]; L.push([m + o[0], o[1], o[2], o[3], o[4]]); } return L; }
}
// How far a place lies inside a tunnel: metres behind the nearer mouth, -99 where there is none. Asked once a frame for the camera.
export function within(F) {
  const L = F.tubes.map(T => { const r = F.roads[T.road]; if (!r) return null; const U = new Tube(T), s = (U.top[0] + U.top[1]) / 2, p = r.at(s, {}); return { r, U, s, x: p.x, z: p.z, R: Math.abs(U.top[1] - U.top[0]) / 2 + 60 }; }).filter(Boolean), p = {};
  return (x, y, z) => { let best = -99; for (const q of L) { const { r, U } = q; if (Math.hypot(x - q.x, z - q.z) > q.R) continue; const [s, l] = r.of(x, z, q.s); if (s < 0 || s > r.len || l < U.wall(0, s) || l > U.wall(1, s)) continue; const h = y - r.at(s, p).y; if (h > -0.5 && h < U.crown(s) + 0.4) best = Math.max(best, U.deep(s)); } return best; };
}
