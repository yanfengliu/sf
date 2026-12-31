// The air the lens flies through. Not a hiss that gets louder: gusts within gusts, that get brighter as they get stronger, a flutter at the ears, and faint tones that climb with the speed, as at the edge of anything that is held into the wind. Each ear has an air of its own.
import { RATE, clamp, mix, curveOf, dice, wander, white, svf, low, high, band, slope, times, add, points, ramp, tape, hump, product, level, STEP, soft } from '../dsp.mjs'; import { place, stereo } from '../space.mjs';
const { exp, log, tanh, abs, max, min, hypot, sqrt, round } = Math;

export function wind(S) {
  const { N } = S, out = stereo(N), m = points(N), d = dice('wind'), slowly = [0.22, 0.6, 1.7, 4.6, 11].map((hz, i) => wander(N, hz, d)), T = i => min(S.T, i * STEP / RATE);
  // strength: grows quickly at first, then less and less, for a lens that flies from walking pace to the speed of sound
  const pace = new Float32Array(m), side = new Float32Array(m), rear = new Float32Array(m); { let a = 0, b = 0, w = 0; for (let i = 0; i < m; i++) { const t = T(i), u = S.pace(t), v = w += (u - w) * (u > w ? 0.010 : 0.0065) /* air takes a tenth of a second to follow */, shut = max(S.inFlat(t), 0.8 * S.inCar(t), 0.45 * S.inCab(t)), [x, y, z] = S.drift(t), l = hypot(x, y, z) || 1; pace[i] = v * (1 - 0.93 * shut) * (1 - 0.42 * ramp(S.lens(t), 90, 600)) /* a long lens takes the ears along to what it shows */; a += 0.02 * (clamp(x / l * min(1, v / 8) + 0.22 * S.turn(t) * min(1, v / 20), -1, 1) - a); b += 0.03 * ((z < 0 ? -z / l : 0) - b); side[i] = a; rear[i] = b; } }
  const force = v => { const x = v / 40; return x / (1 + x) ** 0.78; }, F = pace.map(force);
  const gust = (i, k, o) => { const v = pace[i], calm = 1 - ramp(v, 0, 60) * 0.35; return calm * (0.30 * slowly[0][(i + o) % m] + 0.34 * slowly[1][(i + o * 2) % m] + 0.30 * slowly[2][(i + o * 3) % m] + (0.17 + 0.09 * k) * slowly[3][(i + o * 5) % m]) + (0.08 + 0.16 * ramp(v, 20, 160)) * slowly[4][(i + o * 7) % m] * k; };
  const common = white(N, 'wind-both'); for (const s of [1, -1]) {
    const own = white(N, s > 0 ? 'wind-right' : 'wind-left'), x = new Float32Array(N); for (let i = 0; i < N; i++) x[i] = 0.42 * common[i] + 0.907 * own[i];
    const o = s > 0 ? 0 : 4711, G = new Float32Array(m); for (let i = 0; i < m; i++) G[i] = 0.72 * gust(i, 1, o) + 0.38 * gust(i, 0.4, 977) + 0.42 * side[i] * s; // mostly its own gusts, some that reach both ears, and the ear in the wind gets more
    // body: the roar below, its edge moves with speed and gust
    const edge = new Float32Array(m), loud = new Float32Array(m), up = new Float32Array(m), air = new Float32Array(m); for (let i = 0; i < m; i++) { const v = pace[i], g = G[i]; edge[i] = clamp(95 * (1 + v / 9) ** 0.62 * exp(1.05 * g) * (1 - 0.3 * rear[i]), 60, 5200); loud[i] = F[i] * exp(0.95 * g); up[i] = clamp(edge[i] * 3.1, 200, 9000); air[i] = F[i] ** 1.55 * exp(1.7 * g) * (1 - 0.45 * rear[i]); }
    const A = svf(svf(x, 'low', edge, 0.62), 'high', 66, 0.6), B = band(x, up, 0.55), C = high(low(own, 9500, 0.6), curveOf(N, t => 2300 + 9 * S.pace(t)), 0.6); times(A, loud); times(B, loud); times(C, air);
    const y = s > 0 ? out.R : out.L; add(y, A, 0, 0.225); add(y, B, 0, 0.066); add(y, C, 0, 0.012);
    // edges that sing, very faintly
    for (const [k, [part, q, g]] of [[1, 26, 0.5], [1.53, 34, 0.3], [2.41, 30, 0.17]].entries()) { const w = wander(N, 0.9, `sing${k}${s}`), f = new Float32Array(m), a = new Float32Array(m); for (let i = 0; i < m; i++) { const v = pace[i]; f[i] = clamp(150 * part * (1 + v / 22) ** 0.62 * exp(0.10 * G[i] + 0.05 * w[i]), 60, 6000); a[i] = F[i] ** 1.3 * exp(1.1 * G[i] + 0.7 * w[(i + 999) % m] - 0.5) * ramp(v, 6, 40); } const z = band(k ? own : x, f, q); times(z, a); add(y, z, 0, g * 0.31); }
  }
  return out;
}

// What goes by: a thing that stands in the air drags a swirl of noise after it, and one hears it come, pass on its side and fall behind.
export function rush(S) {
  const { N, T, M, PLACES } = S, out = stereo(N), d = dice('rush'), noise = { hard: white(RATE * 9, 'rush-a'), soft: white(RATE * 9, 'rush-b') }; for (const k in noise) noise[k] = slope(high(noise[k], 90), k === 'hard' ? 2600 : 900);
  const pass = (p, t0, size, g, kind = 'hard', o = {}) => { const v = max(1.5, S.pace(t0)), near = S.find(t => hypot(...p.map((c, i) => c - S.at(t)[i])), t0, t0).d, w = clamp(5 * (near + size) / v, 0.35, 3), a = max(0, t0 - w), b = min(T, t0 + w), n = round((b - a) * RATE), x = noise[kind].slice(d.int(RATE * 3)).subarray(0, n).slice(); times(x, curveOf(n, t => soft((t - a) / w * 1.2) * soft((b - t) / w * 1.2), a * RATE)); const pow = clamp((v / 60) ** 0.8, 0.02, 2.2); place(S, out, x, a, p, { near: size, fall: 1.35, gain: 0.6 * g * pow * size ** 1.1, top: 60, bend: 1.2, sync: t0, ...o }); };
  // the two spires, the pyramid, the poplars
  if (M.bell) for (const p of PLACES.spires) { const q = S.pass([p[0], S.at(M.bell)[1] - 3, p[2]], M.bell - 1, M.bell + 1); pass([p[0], S.at(q.t)[1] - 2, p[2]], q.t, 7, 1.1); }
  for (const [p, size, g] of [[PLACES.pyramid, 14, 0.9], ...PLACES.poplars.map(([x, z]) => [[x, 0, z], 3, 1.0])]) { const q = S.pass([p[0], p[1] || 20, p[2]], T * 0.8, T); if (q.d < 60 && q.t < T - 1) { const y = S.at(q.t)[1]; pass([p[0], y - 1, p[2]], q.t, size, g, size > 5 ? 'hard' : 'soft'); } }
  // windows one flies through: the frame closes round the ears for a moment
  const hole = (t, g) => { if (t === null || t === undefined) return; const p = S.at(t), m = S.lensAt(t), r = [m[3], m[4], m[5]]; for (const s of [-1, 1]) pass(p.map((v, i) => v + r[i] * 0.42 * s), t, 0.35, g * 1.5, 'soft', { near: 0.35, veil: false }); };
  if (M.flat) { hole(M.flat.from, 0.8); hole(M.flat.to, 0.75); } if (M.car) { hole(M.car.from, 0.55); hole(M.car.to, 0.55); } if (M.cab) { hole(M.cab.from, 0.4); hole(M.cab.to, 0.4); }
  // roofs under a fast lens: one edge every dozen metres, now left, now right, some near, some not
  const fast = t => ramp(S.pace(t), 45, 130), roofs = [[M.leap + 3, (M.takeoff ?? 0) - 2.6], [M.cab?.to + 1.6, M.flat?.from - 1.4], [M.bridge?.[1] + 1.7, M.evening?.[0]], [M.evening?.[1] + 1.2, M.roost - 1.2]].filter(([a, b]) => a < b); for (const [a, b] of roofs) { let run = 0, next = 8; for (let t = a; t < b; t += 1 / 240) { run += S.pace(t) / 240; if (run < next) continue; next = run + 9 + d.wait(9); const g = fast(t) * d.between(0.25, 1) ** 1.6; if (g < 0.02) continue; const v = S.pace(t), m = S.lensAt(t), s = d.sign() * d.between(6, 26), y = -d.between(9, 24), p = [m[0] + m[3] * s, m[1] + y, m[2] + m[5] * s]; pass(p, t, 7, 0.62 * g, d() < 0.4 ? 'hard' : 'soft'); } }
  return out;
}
