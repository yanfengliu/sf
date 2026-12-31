// The air the lens flies through. Not a hiss that gets louder: a soft roar that loses its highs quickly, in gusts within gusts, that swells where a roof or a crown goes by close and is still for a moment behind it, with the beats of the wings ahead in it, and faint tones that climb with the speed, as at the edge of anything that is held into the wind. Each ear has an air of its own.
import { RATE, STEP, TAU, clamp, curveOf, dice, wander, white, svf, high, band, slope, times, add, points, ramp, soft } from '../dsp.mjs'; import { place, stereo } from '../space.mjs'; import { close, passing } from '../passing.mjs';
const { exp, abs, max, min, hypot, round, sin, floor } = Math;

// Everything that is passed at some speed, with how much of it one hears (w: 0 to 1) and for how long (h: seconds to each side)
async function passed(S) {
  const { M, PLACES, T } = S, L = (await passing(S)).things.filter(q => S.pace(q.t) > 9).map(q => ({ ...q, w: close(q.d) * (q.kind === 'tree' ? clamp(q.size / 3.5, 0.35, 1) : 1) })), side = (p, t) => { const m = S.lensAt(t); return (p[0] - m[0]) * m[3] + (p[2] - m[2]) * m[5]; };
  const own = (p, size, a, b, y, kind) => { const q = S.pass([p[0], y ?? p[1], p[2]], a, b), at = [p[0], (y ?? S.at(q.t)[1]) - 2, p[2]]; if (q.d < 45 && q.t < T - 1) L.push({ t: q.t, d: max(0, q.d - size), at, side: side(at, q.t), kind, size: size * 1.6, w: close(max(0, q.d - size)) }); };
  if (M.bell) for (const p of PLACES.spires) own([p[0], S.at(M.bell)[1], p[2]], 4, M.bell - 1, M.bell + 1, null, 'tower'); own(PLACES.pyramid, 14, T * 0.8, T, null, 'tower'); for (const [x, z] of PLACES.poplars) { const q = S.pass([x, 20, z], T * 0.8, T); own([x, S.at(q.t)[1], z], 2, T * 0.8, T, null, 'tree'); }
  for (const q of L) q.h = clamp((q.d + q.size) / max(1, S.pace(q.t)), 0.05, 0.4); return L.sort((a, b) => a.t - b.t || a.d - b.d);
}
// The wash of the wings the lens follows: from -1 (between two beats) to 1 (in the middle of the stroke down), as far as they are close
function beating(S, m) {
  const { M, T, cast } = S, c = new Float32Array(m); for (const [name, a, b] of [['hero', M.leap, cast.hero?.to], ['chase', cast.chase?.from, M.landing], ['homeward', cast.homeward?.from, M.evening?.[0]], ['home', cast.home?.from, M.roost]]) { if (!cast[name] || !(b > a)) continue; const from = max(0, a), W = S.flight(name, from, min(T, b)); for (let i = 0; i < m; i++) { const t = i * STEP / RATE, k = round((t - from) * W.hz); if (k < 0 || k >= W.n) continue; const u = W.beats[k] % 1, p = S.lensAt(t), d = hypot(W.at[k * 3] - p[0], W.at[k * 3 + 1] - p[1], W.at[k * 3 + 2] - p[2]); c[i] = (u < 0.5 ? 1.9 * sin(TAU * u) ** 1.4 - 0.75 : -0.75) * min(1.1, W.force[k]) * clamp(2.6 / max(d, 0.1), 0, 1) ** 0.8; } } return c;
}

export async function wind(S) {
  const { N } = S, out = stereo(N), m = points(N), d = dice('wind'), slowly = [0.22, 0.6, 1.7, 4.6, 11].map((hz, i) => wander(N, hz, d)), hush = wander(N, 0.85, 'gaps'), T = i => min(S.T, i * STEP / RATE), P = await passing(S), L = await passed(S), beat = beating(S, m);
  // strength: grows quickly at first, then less and less, for a lens that flies from walking pace to the speed of sound
  const pace = new Float32Array(m), side = new Float32Array(m), rear = new Float32Array(m), hole = new Float32Array(m), near = [new Float32Array(m), new Float32Array(m)]; { let a = 0, b = 0, w = 0, l0 = 0, r0 = 0; for (let i = 0; i < m; i++) { const t = T(i), u = S.pace(t), v = w += (u - w) * (u > w ? 0.010 : 0.0065) /* air takes a tenth of a second to follow */, shut = max(S.inFlat(t), 0.8 * S.inCar(t), 0.45 * S.inCab(t)), [x, y, z] = S.drift(t), l = hypot(x, y, z) || 1; pace[i] = v * (1 - 0.93 * shut) * (1 - 0.42 * ramp(S.lens(t), 90, 600)) /* a long lens takes the ears along to what it shows */; a += 0.02 * (clamp(x / l * min(1, v / 8) + 0.22 * S.turn(t) * min(1, v / 20), -1, 1) - a); b += 0.03 * ((z < 0 ? -z / l : 0) - b); side[i] = a; rear[i] = b; const [p, q] = P.near(t), up = 0.11, dn = 0.035; l0 += (p > l0 ? up : dn) * (p - l0); r0 += (q > r0 ? up : dn) * (q - r0); near[0][i] = l0; near[1][i] = r0; hole[i] = 1 - 0.72 * ramp(v, 12, 60) * (1 - soft((hush[i] + 1.5) / 1.2)); } }
  // behind a thing the air is still for a moment
  for (const q of L) { const c = q.t + 1.7 * q.h + 0.05, h = 0.9 * q.h + 0.05; for (let i = max(0, floor((c - 2.5 * h) * RATE / STEP)); i < min(m, (c + 2.5 * h) * RATE / STEP); i++) hole[i] = min(hole[i], 1 - 0.62 * min(1, q.w * 1.3) * exp(-(((T(i) - c) / h) ** 2))); } for (let k = 0; k < 2; k++) { const f = k ? 0.05 : 0.09; for (let i = 1; i < m; i++) hole[i] = hole[i - 1] + f * (hole[i] - hole[i - 1]); for (let i = m - 2; i >= 0; i--) hole[i] = hole[i + 1] + f * (hole[i] - hole[i + 1]); }
  const force = v => { const x = v / 40; return x / (1 + x) ** 0.86; }, F = pace.map(force);
  const gust = (i, k, o) => { const v = pace[i], calm = 1 - ramp(v, 0, 60) * 0.2; return calm * (0.30 * slowly[0][(i + o) % m] + 0.36 * slowly[1][(i + o * 2) % m] + 0.32 * slowly[2][(i + o * 3) % m] + (0.17 + 0.09 * k) * slowly[3][(i + o * 5) % m]) + (0.08 + 0.13 * ramp(v, 20, 160)) * slowly[4][(i + o * 7) % m] * k; };
  const common = white(N, 'wind-both'); for (const s of [1, -1]) {
    const own = white(N, s > 0 ? 'wind-right' : 'wind-left'), x = new Float32Array(N); for (let i = 0; i < N; i++) x[i] = 0.42 * common[i] + 0.907 * own[i];
    const o = s > 0 ? 0 : 4711, A0 = near[s > 0 ? 1 : 0], G = new Float32Array(m); for (let i = 0; i < m; i++) G[i] = 0.72 * gust(i, 1, o) + 0.38 * gust(i, 0.4, 977) + 0.42 * side[i] * s + 0.92 * A0[i] ** 0.8 * ramp(pace[i], 8, 40) + 0.30 * beat[i]; // mostly its own gusts, some that reach both ears; the ear in the wind gets more, and so does the one something goes by
    // body: the roar below, its edge moves with speed and gust. Above it everything falls by 6 decibels an octave and more
    const edge = new Float32Array(m), loud = new Float32Array(m), up = new Float32Array(m), air = new Float32Array(m), top = new Float32Array(m); for (let i = 0; i < m; i++) { const v = pace[i], g = G[i]; edge[i] = clamp(95 * (1 + v / 9) ** 0.55 * exp(0.95 * g) * (1 - 0.3 * rear[i]), 60, 1500); loud[i] = F[i] * exp(0.95 * g) * hole[i]; up[i] = clamp(edge[i] * 2.7, 200, 2600); air[i] = F[i] ** 1.4 * exp(1.6 * g) * (1 - 0.45 * rear[i]) * hole[i] ** 1.5; top[i] = clamp(1100 + 500 * g, 700, 1900); }
    const z0 = slope(x, top), A = svf(svf(x, 'low', edge, 0.62), 'high', 72, 0.6), B = band(z0, up, 0.55), C = high(slope(slope(own, 2600), 5200), 1500, 0.6); times(A, loud); times(B, loud); times(C, air);
    const y = s > 0 ? out.R : out.L; add(y, A, 0, 0.125); add(y, B, 0, 0.062); add(y, C, 0, 0.008);
    // edges that sing, very faintly
    for (const [k, [part, q, g]] of [[1, 26, 0.5], [1.53, 34, 0.3], [2.41, 30, 0.12]].entries()) { const w = wander(N, 0.9, `sing${k}${s}`), f = new Float32Array(m), a = new Float32Array(m); for (let i = 0; i < m; i++) { const v = pace[i]; f[i] = clamp(150 * part * (1 + v / 22) ** 0.55 * exp(0.10 * G[i] + 0.05 * w[i]), 60, 3000); a[i] = F[i] ** 1.2 * exp(1.0 * G[i] + 0.7 * w[(i + 999) % m] - 0.5) * ramp(v, 6, 40) * hole[i]; } const z = band(k ? own : x, f, q); times(z, a); add(y, z, 0, g * 0.19); }
  }
  return out;
}

// What goes by: a thing that stands in the air drags a swirl after it, and one hears it come, pass on its side and fall behind. Roofs are broad and low, crowns soft, towers and window frames short and firm.
export async function rush(S) {
  const { N, T, M } = S, out = stereo(N), d = dice('rush'), noise = { roof: slope(slope(high(white(RATE * 9, 'rush-a'), 80), 900), 2400), tower: slope(slope(high(white(RATE * 9, 'rush-b'), 80), 1300), 4200), tree: slope(high(white(RATE * 9, 'rush-c'), 170), 1500), hole: slope(slope(high(white(RATE * 9, 'rush-d'), 90), 900), 3000) };
  const pass = (q, g, o = {}) => { const { t: t0, at: p, size, kind } = q, v = max(1.5, S.pace(t0)), near = q.d + size, w = clamp(4.2 * near / v, 0.16, 1.6), a = max(0, t0 - w), b = min(T, t0 + w * 1.25), n = round((b - a) * RATE), x = noise[kind].slice(d.int(RATE * 5)).subarray(0, n).slice(), tail = b - t0; times(x, curveOf(n, t => soft((t - a) / (t0 - a || 1) * 1.15) * soft((b - t) / tail * 1.15), a * RATE)); place(S, out, x, a, p, { near: max(0.35, size), fall: 1.25, gain: 0.62 * g * clamp((v / 60) ** 0.7, 0.03, 1.9) * size, top: 60, bend: 1.2, sync: t0, ...o }); };
  // one at a time: of all that comes close within a tenth of a second only what is closest, and hardly the same twice
  const L = (await passed(S)).filter(q => q.w * ramp(S.pace(q.t), 9, 40) > 0.09), taken = []; for (const q of [...L].sort((a, b) => b.w - a.w)) { const gap = q.kind === 'tower' ? 0 : clamp(0.6 * q.h + 0.09, 0.11, 0.3); if (taken.every(p => abs(p.t - q.t) > gap || (q.kind === 'tower' && p.kind === 'tower'))) taken.push(q); } taken.sort((a, b) => a.t - b.t);
  for (const q of taken) pass(q, { roof: 0.62, tower: 0.62, tree: 0.75 }[q.kind] * q.w ** 0.45 * ramp(S.pace(q.t), 6, 45) * d.between(0.65, 1.15));
  // windows one flies through: the frame closes round the ears for a moment
  const hole = (t, g) => { if (t === null || t === undefined) return; const p = S.at(t), m = S.lensAt(t), r = [m[3], m[4], m[5]]; for (const s of [-1, 1]) pass({ t, at: p.map((v, i) => v + r[i] * 0.42 * s), d: 0.1, size: 0.35, kind: 'hole' }, g * 3.0, { near: 0.35, veil: false }); };
  if (M.flat) { hole(M.flat.from, 0.5); hole(M.flat.to, 0.34); } if (M.car) { hole(M.car.from, 0.55); hole(M.car.to, 0.55); } if (M.cab) { hole(M.cab.from, 0.4); hole(M.cab.to, 0.4); } return out;
}
