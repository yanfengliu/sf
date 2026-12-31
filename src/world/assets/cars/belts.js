// Seat belts. What does not move is built with the cabin: the ring on the post, the strap that comes up to it from its reel, buckle, tongue, anchor; for a seat where nobody sits the whole belt as it hangs there (hardware).
// Whoever sits there wears a strap over shoulder and chest and one over the lap. Both are laid anew for every picture over the skin of the pose they are in: five strings side by side are pulled taut over the body, and the strap, stiff across its width, lies on the highest of them (taut).
//   const H = hardware(f, C, K, seats)    for cabin.js: ring, reel and slot go into f. { driver, front, backR, backL }, each { ring: { p, a }, tongue: { p, a }, outer: { p, a }, over: [points it has to clear], rest, side, worn: Fine, idle: Fine }
//   const S = skinOf(item)                trunk and thighs of somebody of the crowd, from an item of folk/cast.bin: { X, bone, w, up, lap, joints }
//   const B = bodyOf({ tall, girth, seat: [x, y, z], heading })   the same for a body of which one only knows the size: an egg for the trunk and two bars for the thighs, already in its place
//   lay(H.driver, S, M, o, back)          -> [{ C, A, N, L }] for both straps: places down their middle, the way across, the way out. M, o: bones of the pose (folk/pose.js), back: from the city into the car
//   leanOn(H.driver, S, M, o, back)       how much air there is between their back and the backrest, metres; negative: they are in it. By as much a driver's seat is pushed ahead, and everybody else moved back (staged.js)
//   crownOf(S, M, o)                      how high the top of their head is
//   plain(C)                              a straight strap to be bent by whoever draws one: place i lies at x = i * STEP, y is out of it, z across
// worn.js draws them.
import { Fine, add, less, cross, dot, unit, times, mix, clamp, smooth, steps, move, turnX, turnY, turnZ, chain, facing, oblong, bent, dense, through } from './fine.js';
import { strap, guide, tongue, buckle } from './seats.js';

const { hypot, abs, min, max, PI, sin, cos, atan2, ceil, exp } = Math, H = PI / 2;
export const WIDE = 0.0235, PLACES = 88, GAP = 0.0072, STEP = 0.009; // half the width of a strap; places along it; how far its middle lies above the skin
export const plain = C => { const f = new Fine(); strap(f, C, steps(0, PLACES - 1, PLACES - 1).map(i => ({ p: [i * STEP, 0, 0], n: [0, 1, 0] }))); return f; };

// ---- what is screwed to the car
// A turn of the way across a strap from a to b about its own direction, by the shorter way: it looks the same from both sides.
const level = (a, t) => unit(add(a, t, -dot(a, t))), same = (a, b) => dot(a, b) < 0 ? times(a, -1) : a;
export function hardware(fix, C, K, { front, bench }) {
  const out = {}, seat = (id, side, make) => { const h = { side, over: [] }, worn = new Fine(), idle = new Fine(); make(h, worn, idle); out[id] = Object.assign(h, { worn, idle }); };
  // The strap from one place to the next with a few in between, n: which way it looks there.
  const run = (f, L, n = 24) => { const c = through(L.map(q => q.p)), d = through(L.map((q, i) => [...q.n])); strap(f, C, steps(0, 1, n).map(t => ({ p: c(t), n: unit(d(t)) }))); };
  const lock = (f, B, u, a, inside) => { const n = unit(cross(a, u)), M = facing(B, n, u); buckle(f, C, B, M); if (!inside) return null; const p = add(add(B, u, 0.0345), n, -0.0066); tongue(f, C, p, times(u, -1), n); return { p: add(p, u, 0.018), a }; };
  for (const s of [-1, 1]) {
    const y = K.belt(0.2) + 0.20, q = K.postAt ? K.postAt(y) : K.side(K.seat[0] + 0.20, y, 0.060), on = (y, d) => { const r = K.postAt && y > K.belt(0.2) - 0.06 ? K.postAt(y) : (() => { const z = K.split ? K.split(y) : K.seat[0] + 0.20; return K.side(z, y, 0.062); })(); return { p: [s * (r[0] + r[3] * d), r[1] + r[4] * d, r[2] + r[5] * d], n: [s * r[3], r[4], r[5]] }; }, n = [s * q[3], q[4], q[5]], P = [s * q[0], q[1], q[2]], x = s * K.px, hip = K.seat[0];
    // The slot of the ring stands so that the strap leaves it as it came, seen along the slot: up from the reel, then forwards and down to the shoulder.
    const S = [x + s * 0.085, K.seat[1] + 0.555, hip - 0.035], to = unit(less(S, P)), v = unit([0, 1 - to[1], -to[2]]), a = level([0, -v[2], v[1]], n), tilt = atan2(a[1], hypot(a[0], a[2]));
    seat(s < 0 ? 'driver' : 'front', s, (h, worn, idle) => {
      const ring = add(P, n, 0.0125), up = unit(cross(n, a)), high = up[1] < 0 ? times(up, -1) : up, slot = add(ring, high, -0.007), foot = [s * (K.px + 0.243), K.seat[1] - 0.115, hip + 0.125], end = K.floor + 0.27;
      h.ring = { p: add(slot, n, 0.0045), a }; h.outer = { p: foot, a: unit([0, 0.35, -1]) };
      h.rest = front.rest; { const f = fix; guide(f, C, ring, n, n[0] > 0 ? -tilt : tilt); const L = [{ p: add(slot, n, 0.004), n }, ...[0.035, 0.075, 0.13, 0.20, 0.30].map(d => y - d).filter(v => v > end + 0.12).map(v => on(v, 0.0024)), on(end + 0.10, 0.004), on(end, 0.004)]; run(f, L, 40); const e = on(end, 0.008); f.at(facing(e.p, e.n), () => { f.now = C.hard; f.slab(oblong(0.072, 0.054, 0.008, 8), 0.0120, { r: 0.0035 }); f.now = C.dark; f.at(move(0, 0.0150, 0.0010), () => f.slab(oblong(0.054, 0.0065, 0.002, 4), 0.0114, { r: 0, back: 0 })); }); }
      const B = [s * (K.px - 0.232), K.seat[1] + 0.045, hip + 0.02]; h.tongue = lock(worn, B, unit([s * 0.30, 0.90, -0.32]), level([0, 0.2, -1], unit([s * 0.30, 0.90, -0.32])), true); lock(idle, B, unit([s * 0.10, 0.92, -0.30]), level([0, 0.2, -1], unit([s * 0.10, 0.92, -0.30])), false);
      // Hanging: down again in front of the first one, to the anchor beside the seat; its tongue slides down as far as the button.
      { const n2 = i => [s * q[3], q[4], q[5]], hang = [{ p: add(slot, n, 0.0060), n }, ...[0.035, 0.10, 0.20, 0.32].map((d, i) => { const r = on(y - d, 0.0085 + 0.004 * i); return { p: add(r.p, [0, 0, -1], 0.004 + 0.010 * i), n: n2(i) }; }), { p: [mix([on(K.seat[1] + 0.12, 0.02).p[0]], [foot[0]], 0.4)[0], K.seat[1] + 0.06, mix([on(K.seat[1] + 0.12, 0.02).p[2]], [foot[2]], 0.4)[0]], n: [-s, 0, 0] }, { p: foot, n: [-s, 0, 0] }]; run(idle, hang, 60); const c = through(hang.map(h => h.p)); let t = 0; while (t < 1 && c(t)[1] > y - 0.30) t += 0.004; const p = c(t), d = unit(less(c(t + 0.02), c(t - 0.02))); tongue(idle, C, add(add(p, n, 0.0048), d, 0.018), d, n); }
    });
    if (bench) seat(s < 0 ? 'backL' : 'backR', s, (h, worn, idle) => {
      // Behind, the strap comes out of a slot in the top of the backrest, beside the shoulder.
      const { F0, T, N, v0, top, W } = bench, bx = s * min(0.525, W - 0.10), y0 = K.bench[1] - 0.02, zh = K.bench[0] - 0.07, crest = add(add(F0, T, top - v0), [1, 0, 0], bx), P = add(add(crest, T, 0.0525), N, -0.040), n = unit(add(times(T, 1), N, 0.25)), a = [1, 0, 0], foot = [s * min(0.585, W - 0.045), y0 + 0.030, zh + 0.125];
      h.ring = { p: add(P, n, 0.006), a }; h.outer = { p: foot, a: unit([0, 0.45, -1]) }; h.over = [-0.024, 0, 0.024].map(d => add(add(add(crest, T, 0.046), N, -0.008), [1, 0, 0], d));
      h.rest = bench.rest; const f = fix; f.at(facing(add(P, n, -0.006), n, times(N, -1)), () => { f.now = C.hard; f.slab(oblong(0.078, 0.034, 0.010, 8), 0.0125, { r: 0.0040 }); f.now = C.dark; f.at(move(0, 0, 0.0010), () => f.slab(oblong(0.054, 0.0075, 0.003, 5), 0.0117, { r: 0, back: 0 })); });
      const B = [s * 0.135, y0 + 0.045, zh + 0.075], u = unit([s * 0.62, 0.72, -0.22]), u2 = unit([s * 0.15, 0.80, -0.40]); h.tongue = lock(worn, B, u, level([0, 0.1, -1], u), true); lock(idle, B, u2, level([1, 0, 0], u2), false);
      const face = (v, d) => { const c = add(add(F0, T, v - v0), [1, 0, 0], bx); return { p: add(c, N, d), n: N }; }, hang = [{ p: add(P, n, 0.004), n: unit(add(T, N, 0.4)) }, { p: add(add(crest, T, 0.050), N, -0.004), n: unit(add(T, N, 1)) }, { p: add(crest, N, 0.0300), n: N }, face(top - 0.12, 0.030), face(top - 0.26, 0.031), face(0.14, 0.030), { p: foot, n: unit([0, 0.6, -0.8]) }]; run(idle, hang, 60); const p = face(top - 0.24, 0.0355).p; tongue(idle, C, add(p, T, -0.018), times(T, -1), N);
    });
  }
  return out;
}

// ---- bodies
const TRUNK = new Set([0, 1, 2, 3, 8, 12]), CAPS = new Set([54, 60]), LAP = new Set([0, 1, 2, 16, 20, 58, 64]); // bones of folk/rig.js: pelvis, spine, collar bones; the caps of the shoulders; hips and thighs
export function skinOf(it) {
  const { P, bone, wgt, wp, idx } = it.data, l = it.levels[0], B = bone.array, W = wgt.array, kind = new Uint8Array(it.n); for (let v = 0; v < it.n; v++) { let a = 0, c = 0, b = 0; for (let j = 0; j < 4; j++) { const w = W[v * 4 + j] / 255, k = B[v * 4 + j]; if (TRUNK.has(k)) a += w; if (CAPS.has(k)) c += w; if (LAP.has(k)) b += w; } kind[v] = (a > 0.45 || a + c > 0.75 ? 1 : 0) | (b > 0.6 ? 2 : 0); }
  const no = new Int32Array(it.n).fill(-1), used = [], num = v => { if (no[v] < 0) { no[v] = used.length; used.push(v); } return no[v]; }, seen = new Set(), up = [], lap = []; for (let j = 0; j < l.n; j++) { const e = j % 3, a = wp.array[idx.array[l.i + j]], b = wp.array[idx.array[l.i + j - e + (e + 1) % 3]], k = kind[a] & kind[b]; if (!k || a === b) continue; const key = min(a, b) * 65536 + max(a, b); if (seen.has(key)) continue; seen.add(key); if (k & 1) up.push(num(a), num(b)); if (k & 2) lap.push(num(a), num(b)); }
  const n = used.length, X = new Float32Array(n * 3), b = new Uint8Array(n * 4), w = new Float32Array(n * 4); used.forEach((v, i) => { for (let c = 0; c < 3; c++) X[i * 3 + c] = it.lo[c] + P.array[v * 3 + c] / 65535 * it.span[c]; let s = 0; for (let j = 0; j < 4; j++) s += W[v * 4 + j]; for (let j = 0; j < 4; j++) { b[i * 4 + j] = B[v * 4 + j]; w[i * 4 + j] = W[v * 4 + j] / s; } });
  let crown = null; for (let v = 0; v < it.n; v++) { let h = 0; for (let j = 0; j < 4; j++) if (B[v * 4 + j] === 5 || B[v * 4 + j] === 69) h += W[v * 4 + j]; if (h > 150 && !(P.array[v * 3 + 1] <= crown?.[0])) crown = [P.array[v * 3 + 1], v]; } // the highest spot of head and hair
  const joint = k => [...it.bind.slice(k * 3, k * 3 + 3)], top = crown ? [0, 1, 2].map(c => it.lo[c] + P.array[crown[1] * 3 + c] / 65535 * it.span[c]) : joint(5); return { n, X, bone: b, w, up: Uint16Array.from(up), lap: Uint16Array.from(lap), joints: { hips: [0, joint(0)], neck: [4, joint(4)], armL: [9, joint(9)], armR: [13, joint(13)] }, crown: [5, top] };
}
// Somebody of whom only the size is known, sitting: tall and girth in metres (half the width of the waist), seat: the point between the hip joints. In the metres of the car already: lay() takes it with M = null.
export function bodyOf({ tall = 1.7, girth = 0.17, seat: [x, y, z], lean = 13 * PI / 180 }) {
  const k = tall / 1.7, X = [], up = [], lap = [], grid = (make, nu, nv, E) => { const o = X.length / 3; for (let i = 0; i <= nv; i++) for (let j = 0; j < nu; j++) X.push(...make(j / nu * 2 * PI, i / nv)); for (let i = 0; i <= nv; i++) for (let j = 0; j < nu; j++) { const a = o + i * nu + j; E.push(a, o + i * nu + (j + 1) % nu); if (i < nv) E.push(a, a + nu); } }, C = cos(lean), S = sin(lean);
  const wide = through([[0, 1.02], [0.30, 0.98], [0.62, 1.14], [0.86, 1.10], [0.95, 0.72], [1, 0.32]]), deep = through([[0, 0.78], [0.35, 0.80], [0.68, 0.86], [0.88, 0.62], [0.96, 0.44], [1, 0.30]]); grid((a, t) => { const h = t * 0.50 * k, r = girth * wide(t)[1], d = girth * deep(t)[1], u = cos(a) * r, w = sin(a) * d; return [x + u, y - 0.04 * k + h * C + w * S, z + h * S - w * C]; }, 28, 22, up);
  lap.push(...up); for (const s of [-1, 1]) grid((a, t) => { const r = (0.086 - 0.022 * t) * k * (girth / 0.17) ** 0.5; return [x + s * (0.092 + 0.05 * t) * k + cos(a) * r, y + 0.012 + 0.05 * t + sin(a) * r, z - 0.40 * k * t]; }, 18, 14, lap);
  const at = (h, u = 0) => [x + u, y + h * k * C, z + h * k * S]; return { n: X.length / 3, X: Float32Array.from(X), up: Uint16Array.from(up), lap: Uint16Array.from(lap), joints: { hips: [0, [x, y, z]], neck: [0, at(0.50)], armL: [0, at(0.44, -0.175 * k)], armR: [0, at(0.44, 0.175 * k)] } };
}

// ---- strings pulled taut over a body
const SIDES = [-1, -0.5, 0, 0.5, 1].map(k => k * WIDE * 0.96), FINE = 160, SOFT = 0.012;
let Y = new Float64Array(0); const hs = SIDES.map(() => new Float64Array(FINE + 1)), as = new Float64Array(FINE + 1), bs = new Float64Array(FINE + 1), t1 = new Float64Array(FINE + 1);
// Evened out along the strap; its ends stay where they are.
function even(v, step, w = SOFT) { const n = v.length - 1, r = min(n, ceil(3 * w / step)), k = []; let s = 0; for (let i = -r; i <= r; i++) { const e = exp(-0.5 * (i * step / w) ** 2); k.push(e); s += e; } for (let i = 0; i <= n; i++) { let a = 0; for (let j = -r; j <= r; j++) { const q = i + j; a += k[j + r] * (q < 0 ? 2 * v[0] - v[min(n, -q)] : q > n ? 2 * v[n] - v[max(0, 2 * n - q)] : v[q]); } t1[i] = a / s; } v.set(t1); }
// G, U: its two ends, S: a place beside its way; a, b: how the strap lies across at either end. E: edges of the skin that count, over: single places it has to clear as well. near: how far beyond S something still counts (knees do not).
// How far out a string lies is counted from the straight line between the ends, or, with round (a point in the body, the hips), from there: then it may also bulge out beyond its own ends, as a hip does over the buckle.
function taut(E, G, U, S, a, b, { over = [], gap, twist, near = 9, round = null }) {
  const d = less(U, G), L = hypot(...d), e1 = unit(d); let n0 = unit(cross(less(S, G), e1)); const e2 = cross(e1, n0), at = (i, e) => (Y[i * 3] - G[0]) * e[0] + (Y[i * 3 + 1] - G[1]) * e[1] + (Y[i * 3 + 2] - G[2]) * e[2], W = SIDES.at(-1), most = dot(less(S, G), e2) + near;
  const O = round && less(round, G), ox = O ? dot(O, e1) : 0, oy = O ? dot(O, e2) : 0, turn = O ? (s, h) => atan2(s - ox, h - oy) : s => s, t0 = turn(0, 0), t9 = turn(L, 0), low = O ? 0.06 : 0.012; // turn: how far round a place is, from t0 at G to t9 at U
  const P = SIDES.map(() => []); for (let k = 0; k < E.length; k += 2) { const p = E[k], q = E[k + 1], w0 = at(p, n0), w1 = at(q, n0); if (max(w0, w1) < -W || min(w0, w1) > W || w0 === w1) continue; let s0, s1, h0, h1, know = false; for (let j = 0; j < 5; j++) { const o = SIDES[j]; if ((w0 - o) * (w1 - o) > 0) continue; if (!know) { s0 = at(p, e1); s1 = at(q, e1); h0 = at(p, e2); h1 = at(q, e2); know = true; } const t = (o - w0) / (w1 - w0), s = s0 + (s1 - s0) * t, h = h0 + (h1 - h0) * t, f = turn(s, h); if (f > t0 + low && f < t9 - low && (O || h > 0) && h < most) P[j].push([s, h, f]); } }
  for (const p of over) { const r = less(p, G), s = dot(r, e1), h = dot(r, e2), f = turn(s, h); if (f > t0 + 0.004 && f < t9 - 0.004 && h > 0) for (const l of P) l.push([s, h, f]); }
  const part = (t9 - t0) / FINE, D = []; for (let k = 0; k <= FINE; k++) { const f = t0 + k * part; D.push(O ? [sin(f), cos(f)] : [0, 1]); }
  for (let j = 0; j < 5; j++) { const R = [[0, 0, t0]]; P[j].sort((p, q) => p[2] - q[2]); P[j].push([L, 0, t9]); for (const p of P[j]) { while (R.length > 1) { const u = R.at(-2), v = R.at(-1); if ((v[0] - u[0]) * (p[1] - u[1]) - (v[1] - u[1]) * (p[0] - u[0]) >= 0) R.pop(); else break; } R.push(p); }
    let i = 0; for (let k = 0; k <= FINE; k++) { const f = t0 + k * part; while (i < R.length - 2 && R[i + 1][2] < f) i++; const [u, v] = [R[i], R[i + 1]]; if (O) { const [x, y] = D[k], ux = u[0] - ox, uy = u[1] - oy, vx = v[0] - u[0], vy = v[1] - u[1], c = x * vy - y * vx; hs[j][k] = abs(c) > 1e-6 ? clamp((ux * vy - uy * vx) / c, 0, 1) : max(hypot(ux, uy), hypot(ux + vx, uy + vy)); } else hs[j][k] = u[1] + (v[1] - u[1]) * clamp((f - u[0]) / (v[0] - u[0] || 1)); } }
  // Across: a straight edge that rests on the highest two of the five strings.
  for (let k = 0; k <= FINE; k++) { let h = hs[2][k]; for (const i of [0, 1]) for (const j of [3, 4]) h = max(h, (hs[i][k] * SIDES[j] - hs[j][k] * SIDES[i]) / (SIDES[j] - SIDES[i])); const lo = max((hs[3][k] - h) / SIDES[3], (hs[4][k] - h) / SIDES[4]), hi = min((hs[0][k] - h) / SIDES[0], (hs[1][k] - h) / SIDES[1]); as[k] = h; bs[k] = clamp((lo + hi) / 2, -0.9, 0.9); }
  let step = part; if (O) { let r = 0; for (const v of as) r += v; step = part * r / (FINE + 1); } even(as, step); even(bs, step, 0.02);
  // Places at equal distances, with the turn towards the ring and the buckle.
  const out = ([x, y]) => add(times(e1, x), e2, y), mid = k => { const r = as[k] + gap * smooth(0, 0.05, k * step) * smooth(0, 0.05, (FINE - k) * step), [x, y] = D[k]; return O ? add(add(G, e1, ox + r * x), e2, oy + r * y) : add(add(G, e1, k * step), e2, r); }, F = Array.from({ length: FINE + 1 }, (_, k) => mid(k)), run = [0]; for (let k = 1; k <= FINE; k++) run.push(run[k - 1] + hypot(...less(F[k], F[k - 1]))); const all = run[FINE], C = [], A = [], N = [], X = []; let k = 0; const c = []; for (let i = 0; i < PLACES; i++) { const s = all * i / (PLACES - 1); while (k < FINE - 1 && run[k + 1] < s) k++; const t = clamp((s - run[k]) / (run[k + 1] - run[k] || 1)); C.push(mix(F[k], F[k + 1], t)); c.push(bs[k] + (bs[k + 1] - bs[k]) * t); X.push(out(D[k].map((v, r) => v + (D[k + 1][r] - v) * t))); }
  const free = [0, PLACES - 1].map(i => { const T = unit(i ? less(C[i], C[i - 1]) : less(C[1], C[0])), m = level(add(n0, X[i], c[i]), T), w = level(i ? b : a, T), v = same(w, m), x = cross(T, m); return atan2(dot(v, x), dot(v, m)); });
  for (let i = 0; i < PLACES; i++) { const T = unit(less(C[min(PLACES - 1, i + 1)], C[max(0, i - 1)])), m = level(add(n0, X[i], c[i]), T), s = all * i / (PLACES - 1), g = free[0] * smooth(twist[0], 0, s) + free[1] * smooth(twist[1], 0, all - s), x = cross(T, m), r = add(times(m, cos(g)), x, sin(g)); let n = cross(r, T); if (dot(cross(m, T), X[i]) < 0) n = times(n, -1); N.push(n); A.push(cross(T, n)); }
  return { C, A, N, L: all };
}
const SHARE = 0.52; // from the neck to the joint of the arm: where the strap crosses the collar bone
// The skin where the pose puts it, into Y.
function pose(S, M, o, back) {
  const n = S.n; if (Y.length < n * 3) Y = new Float64Array(n * 3); const put = (x, y, z, i) => { const q = back; if (q) { Y[i] = q[0] * x + q[4] * y + q[8] * z + q[12]; Y[i + 1] = q[1] * x + q[5] * y + q[9] * z + q[13]; Y[i + 2] = q[2] * x + q[6] * y + q[10] * z + q[14]; } else { Y[i] = x; Y[i + 1] = y; Y[i + 2] = z; } }, X = S.X;
  if (!M) for (let i = 0; i < n * 3; i++) Y[i] = X[i]; else for (let i = 0; i < n; i++) { const a = X[i * 3], b = X[i * 3 + 1], c = X[i * 3 + 2]; let x = 0, y = 0, z = 0; for (let j = 0; j < 4; j++) { const w = S.w[i * 4 + j]; if (!w) continue; const k = o + S.bone[i * 4 + j] * 12; x += w * (M[k] * a + M[k + 1] * b + M[k + 2] * c + M[k + 3]); y += w * (M[k + 4] * a + M[k + 5] * b + M[k + 6] * c + M[k + 7]); z += w * (M[k + 8] * a + M[k + 9] * b + M[k + 10] * c + M[k + 11]); } put(x, y, z, i * 3); }
}
// How far behind the middle of the wheel whoever drives sits, by the length of their arms: their elbows are then bent by 60 degrees and their back lies in the seat.
export const behind = b => 0.30 + 0.94 * (b.arm[0].L1 + b.arm[0].L2 - 0.494);
// The highest spot of head and hair, in the metres of the car (up only).
export const crownOf = (S, M, o = 0) => { const [b, [x, y, z]] = S.crown, k = o + b * 12 + 4; return M[k] * x + M[k + 1] * y + M[k + 2] * z + M[k + 3]; };
export function leanOn(h, S, M, o = 0, back = null) {
  pose(S, M, o, back); const { x: at, low, high, z, slope } = h.rest, far = new Map(), mid = h.side * at; for (let i = 0; i < S.n; i++) { const x = Y[i * 3], y = Y[i * 3 + 1]; if (abs(x - mid) > 0.09 || y < low || y > high) continue; const k = Math.floor((y - low) / 0.03); far.set(k, max(far.get(k) ?? -9, Y[i * 3 + 2] - (z + (y - low) * slope))); } return far.size ? -max(...far.values()) : 0;
}
export function lay(h, S, M, o = 0, back = null, { gap = GAP } = {}) {
  pose(S, M, o, back);
  const joint = ([b, [x, y, z]]) => { if (!M) return [x, y, z]; const k = o + b * 12, p = [0, 4, 8].map(r => M[k + r] * x + M[k + r + 1] * y + M[k + r + 2] * z + M[k + r + 3]); return back ? [0, 1, 2].map(r => back[r] * p[0] + back[r + 4] * p[1] + back[r + 8] * p[2] + back[r + 12]) : p; }, J = Object.fromEntries(Object.entries(S.joints).map(([k, v]) => [k, joint(v)])), arm = h.side < 0 ? J.armL : J.armR, size = hypot(...less(J.neck, J.hips)) / 0.52;
  const shoulder = add(mix(J.neck, arm, SHARE), [0, 1, 0], 0.03 * size), lap = add(J.hips, [0, 0.110, -0.066], size), /* the crease between belly and thighs */ up = taut(S.up, h.ring.p, h.tongue.p, shoulder, h.ring.a, h.tongue.a, { over: h.over, gap, twist: [0.17, 0.07] }), low = taut(S.lap, h.tongue.p, h.outer.p, lap, h.tongue.a, h.outer.a, { gap, twist: [0.06, 0.06], near: 0.05 * size, round: J.hips }); return [up, low];
}
