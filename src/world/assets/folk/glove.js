// Worn leather gloves round the hands of somebody: one size bigger than the hand, seams along the fingers, three rows of stitches on the back, a wide cuff of its own that goes over the sleeve, its edge bound with a band that has come loose here and there.
// Pure numbers, made in a helper (hands.worker.js). What the leather looks like is worked out in the shader (fine.js) from where a place lies: round and along its finger, how far from a joint, from a seam, from a row of stitches.
import { B } from './rig.js'; import { PART } from './leather.js';
import { side, smoothed, sums, units, frames, onFinger, shrunk, even, blend, packed, chance, clamp, ease, lerp, add, sub, mul, dot, cross, len, unit, off, three, NAMES, REACH } from './hands.js';
const { sin, cos, min, max, PI, abs, atan2, asin, floor, round, exp } = Math;
const AROUND = 128; // points round the cuff
// How far up the arm the rows of the cuff lie, metres from the wrist, the fingers are ahead: outside, then turned round the edge and back on the inside. The band round its edge begins at -.0455.
const OUT = [.021, .0195, .018, .0155, .013, .010, .007, .004, .001, -.002, -.005, -.008, -.012, -.016, -.020, -.024, -.028, -.032, -.036, -.040, -.0435, -.0455, -.047, -.049, -.051, -.053, -.055, -.0565, -.0574], IN = [-.0572, -.0555, -.052, -.046, -.038], ONHAND = [.021, .017, .013, .009, .005], ONARM = [-.030, -.036, -.042, -.048, -.054, -.060];

// ---- round the hand
function hand(h, fine, L, N, fr, seed) {
  const k = h.k, n = fine.n, on = [], up = shrunk(h, L, N), d = new Float32Array(n); for (let v = 0; v < n; v++) { const p = three(L, v); let b = null, c = null; for (const f of fr.finger) { const o = onFinger(f, p); if (!b || o.e < b.e) { c = b; b = { ...o, f }; } else if (!c || o.e < c.e) c = { ...o, f }; } b.own = ease(0, .004 * k, c.e - b.e); b.web = b.f.j === 4 || c.f.j === 4 ? b.own : 1; on.push(b); } // own: 0 where one finger's part of the hand borders on the next one's, what is counted along a finger has to end there; web: the same, only beside the thumb
  const share = o => o.f.j < 4 ? ease(.004 * k, .022 * k, o.u) : ease(.55 * o.f.l[0], .95 * o.f.l[0], o.u), backs = (o, q, F) => lerp(-dot(q, fr.N), dot(q, o.f.back[o.k]), F);
  for (let v = 0; v < n; v++) { const o = on[v], q = three(N, v), F = o.F = share(o); o.back = backs(o, q, F); o.ridge = (o.f.j < 4 ? ease(.012, .024, o.u) : ease(.5 * o.f.l[0], .8 * o.f.l[0], o.u)) * o.web; d[v] = max(0, up[v]) + (.0021 + .0011 * (.5 + .5 * o.back) + .0013 * ease(o.f.long - .012, o.f.long - .001, o.u)) * k; }
  { const b = even(fine.near, on.map(o => o.back), 8); on.forEach((o, v) => { o.back = b[v]; }); }
  // The two halves of a finger are sewn together at its sides, there it stands out a little; and leather that has been worn for years is never even.
  const D = even(fine.near, d, 14); for (let v = 0; v < n; v++) { const o = on[v], q = three(N, v), p = mul(three(L, v), 1000 / k), a = o.angle = atan2(dot(q, o.f.side[o.k]), dot(q, o.f.back[o.k])); D[v] += k * (.00045 * chance(p[0] / 13 + seed * 7, p[1] / 13, p[2] / 13) * (.6 + .4 * o.back) + .00055 * exp(-(((abs(a) - 1.5) * .009 / .0014) ** 2)) * o.ridge); }
  return { on, d: D };
}
// Where a point lies with regard to seams and joints, for the shader. Millimetres of this hand.
function marks(h, fine, L, N, fr, { on, d }) {
  const k = h.k, n = fine.n, Q = new Float32Array(n * 4), S = new Float32Array(n * 4), W = new Float32Array(n * 4), mm = 1000 / k, fl = fr.finger, root = fl.map(f => fr.flat(f.P[0])), thumb = fl[4];
  // Rows of stitches on the back, from between two knuckles towards the wrist, drawing together a little.
  const rows = [0, 1, 2].map(j => { const x = (root[j][0] + root[j + 1][0]) / 2, y = min(root[j][1], root[j + 1][1]) + .001 * k, m = (root[1][0] + root[2][0]) / 2, a = [x, y], b = [m + (x - m) * .74, y - .050 * k], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return { a, e: [(b[0] - a[0]) / l, (b[1] - a[1]) / l], l }; });
  for (let v = 0; v < n; v++) { const o = on[v], p = three(L, v), q = three(N, v), f = o.f, r = o.r + d[v], fp = fr.flat(p), nn = dot(q, fr.N), four = f.j < 4;
    // nearest joint: roots of the four fingers and both joints of each finger; the root of the thumb lies deep in the hand
    const J = four ? [0, f.l[0], f.l[0] + f.l[1]] : [f.l[0], f.l[0], f.l[0] + f.l[1]]; let g = 0; for (let c = 1; c < 3; c++) if (abs(o.u - J[c]) < abs(o.u - J[g])) g = c; const chart = o.own * (four ? ease(-.016 * k, -.002 * k, o.u) : ease(.35 * f.l[0], .7 * f.l[0], o.u));
    Q.set([o.a * r * mm, o.u * mm, (o.u - J[g]) * mm, chart], v * 4);
    // side seams: where the skin of a finger faces sideways. On the outside of the hand they go on down to the cuff, between two fingers they meet.
    const outer = f.j === 3 && dot(q, fr.S) < 0 || f.j === 0 && dot(q, fr.S) > 0, low = f.j === 0 ? ease(-.030 * k, -.018 * k, o.u) : 1, m = four ? ease(.004 * k, .016 * k, o.u) : ease(.5 * f.l[0], .75 * f.l[0], o.u); let s = (abs(o.angle) - 1.5) * r * mm, sv = (four ? outer ? low : m : m * .999) * o.web; if (m < 1) s = lerp(asin(clamp(nn + .07, -1, 1)) * .0125 * mm * k, s, m);
    // rows of stitches: on the back, and round the root of the thumb
    let t = 40, l = 0, tv = 0; if (nn < -.2) for (const w of rows) { const x = fp[0] - w.a[0], y = fp[1] - w.a[1], e = (x * w.e[1] - y * w.e[0]) * mm, a = (x * w.e[0] + y * w.e[1]) * mm; if (abs(e) < abs(t)) { t = e; l = a; tv = ease(-.2, -.45, nn) * ease(-2.5, 1.5, a) * ease(w.l * mm + 1, w.l * mm - 3, a); } }
    tv *= 1 - ease(5, 8, abs(t)); const c = onFinger(thumb, p), web = Math.sign(dot(thumb.side[0], fr.F)), e = (c.u - thumb.l[0] * .80 + .0045 * k * sin(c.a) * web) * mm; if (c.r < .024 * k && abs(e) < min(abs(t), 9)) { t = e; l = c.a * (c.r + d[v]) * mm; tv = (1 - ease(4.5, 7.5, abs(e))) * (1 - ease(.019 * k, .0235 * k, c.r)); }
    S.set([s, t, l, h.i * 15 + f.j * 3 + g], v * 4);
    // dirt gathers where one grips, leather wears thin over knuckles and at the ends of the fingers
    const palm = .5 - .5 * o.back, end = ease(f.long - .020 * k, f.long - .004 * k, o.u), knuckle = o.own * exp(-(((o.u - J[g]) / (.0065 * k)) ** 2)) * ease(.2, .8, o.back) * (four ? 1 : .6); let bent = 0; { const M = fine.near[v], c0 = [0, 0, 0]; for (const y of M) for (let z = 0; z < 3; z++) c0[z] += (L[y * 3 + z] - p[z]) / M.length; bent = dot(c0, q); let e2 = 0; for (const y of M) e2 += len(sub(three(L, y), p)) / M.length; bent /= e2 * e2; }
    W.set([clamp(max(.12 + .88 * ease(.40, .92, palm), .85 * end)), clamp(knuckle + .5 * end * (1 - palm)), clamp(bent * .012), clamp(tv)], v * 4); o.seam = clamp(sv); }
  return { Q, S, W };
}
// ---- the cuff
// Rays go from the middle of the arm outwards, for every row and all round; the last thing they meet is what the cuff lies on.
function ground(h, fine, G, fr) {
  const { wrist, A, P, T, k, type } = h, Y = off(mul(fr.N, -1), A), X = off(off(fr.S, A), Y), centre = u => add(wrist, u > 0 ? fr.F : A, u), dir = a => add(mul(Y, cos(a)), X, sin(a)), along = p => dot(sub(p, wrist), A);
  const list = (T, P, a, b, want) => { const o = []; for (let t = 0; t < T.length; t += 3) { if (!want(t / 3)) continue; const p = three(P, T[t]), q = three(P, T[t + 1]), r = three(P, T[t + 2]), U = [along(p), along(q), along(r)]; if (max(...U) > a && min(...U) < b) o.push({ v: [T[t], T[t + 1], T[t + 2]], p, e: sub(q, p), f: sub(r, p) }); } return o; };
  const hit = (O, c, d) => { let o = null; for (const { v, p, e, f } of O) { const g = cross(d, f), D = dot(e, g); if (abs(D) < 1e-13) continue; const s = sub(c, p), x = dot(s, g) / D; if (x < -1e-4 || x > 1.0001) continue; const w = cross(s, e), y = dot(d, w) / D; if (y < -1e-4 || x + y > 1.0001) continue; const r = dot(f, w) / D; if (r > .008 && r < .09 && (!o || r > o.r)) o = { r, v, w: [1 - x - y, x, y] }; } return o; };
  const loose = t => type[T[t * 3]] === 1 || type[T[t * 3 + 1]] === 1 || type[T[t * 3 + 2]] === 1; const arm = list(T, P, REACH, .02, t => h.kind[t] === 1 && loose(t)), bare = list(T, P, REACH, .02, t => h.kind[t] === 1); const skin = list(fine.T, G, -.015, .034, () => true);
  const rows = (O, us, or) => { let last = null; return us.map(u => { const all = O => Array.from({ length: AROUND }, (_, j) => hit(O, centre(u), dir(j / AROUND * 2 * PI))); let R = all(O); const few = share => R.filter(Boolean).length < AROUND * share; if (or && few(.6)) R = all(or); /* no sleeve there: the skin, or a watch */ if (few(.3) && last) return last; /* under a long sleeve the skin may begin only a centimetre ahead of the wrist */ return last = R.map((o, j) => { for (let q = 1; !o && q < AROUND / 2; q++) o = R[(j + q) % AROUND] ?? R[(j - q + AROUND) % AROUND]; return o; }); }); }, soft = (r, n) => { for (; n > 0; n--) r = r.map((x, j) => (r[(j + 1) % AROUND] + r[(j - 1 + AROUND) % AROUND] + 2 * x) / 4); return r; };
  const a = rows(skin, ONHAND.map(u => u * k)), b = rows(arm, ONARM, bare); return { X, Y, centre, dir, a, b, ra: a.map(R => soft(R.map(o => o.r), 1)), wrist: soft(a.at(-1).map(o => o.r), 8), sleeve: soft(b[0].map((_, j) => max(...b.map(R => R[j].r))), 14) };
}
function cuff(h, fine, G, fr, seed) {
  const g = ground(h, fine, G, fr), { k, A, P, i } = h, n = AROUND, V = [], T = [], of = (R, L) => R.map(o => blend(o.v.map((v, q) => [L(v), o.w[q]]))), a = g.a.map(R => of(R, v => fine.L[v])), b = g.b.map(R => of(R, v => ({ i: [v], w: [1] }))), wide = (R, j) => blend([-6, -3, 0, 3, 6].map((q, c) => [R[(j + q + n) % n], [1, 2, 3, 2, 1][c] / 9])), where = (U, u) => { let q = 0; while (q < U.length - 2 && u < U[q + 1]) q++; return [q, clamp((U[q] - u) / (U[q] - U[q + 1]))]; };
  const lay = (u, j, inside) => {
    const an = j / n * 2 * PI, x = cos(an), y = sin(an), un = u / k, [q, f] = where(ONHAND, un), [p, e] = where(ONARM, u), m = ease(0, -.040, u), base = blend([[blend([[a[q][j], 1 - f], [a[q + 1][j], f]]), 1 - m], [blend([[wide(b[p], j), 1 - e], [wide(b[p + 1], j), e]]), m]]);
    // On the hand it lies flat, over the wrist it is as wide as a sleeve pushed together needs, and further up wider than the sleeve.
    const low = lerp(g.ra[q][j], g.ra[q + 1][j], f) + .0012 * k, r0 = lerp(lerp(g.wrist[j] + .0052 * k, low, ease(.001, .012, un)), g.sleeve[j] + .0040, ease(.004, -.043, u));
    // gathers where the wide piece is sewn to the narrow hand, dents, an edge that has curled, the band sewn round it
    const near = un < .013 ? exp(-((.013 - un) ** 2) / .00020) : ease(.0205, .013, un), pleat = near * .0010 * sin(an * 21 + 2.4 * chance(x * 2, y * 2, i * 5 + seed)) * (.55 + .45 * chance(x * 3 + 7, y * 3, i * 9)), dent = (.0026 * chance(x * 1.7 + i * 7 + seed, y * 1.7, u / .034) + .0012 * chance(x * 4, y * 4 + i * 3, u / .016)) * ease(.004, -.02, u), curl = .0018 * ease(-.044, -.057, u) * (.5 + chance(x * 2.4, y * 2.4, 3 + i)), band = .0009 * ease(-.0445, -.0465, u) * ease(-.0585, -.0562, u);
    const c = g.centre(u), at = add(c, g.dir(an), r0 + pleat + dent + curl + band - (inside ? .0021 : 0)), from = [0, 0, 0]; base.i.forEach((v, s) => { for (let z = 0; z < 3; z++) from[z] += base.w[s] * P[v * 3 + z]; }); return { s: base, e: sub(at, from), p: at, hand: ease(-.012, .010, u), a: an, u, near };
  };
  const rows = [...OUT.map(u => [u > 0 ? u * k : u, 0]), ...IN.map(u => [u, 1])]; for (const [u, inside] of rows) for (let j = 0; j <= n; j++) V.push({ ...lay(u, j % n, inside), x: j / n, part: inside ? PART.LINING : PART.CUFF }); const w = n + 1; for (let q = 0; q < rows.length - 1; q++) for (let j = 0; j < n; j++) { const a = q * w + j, c = a + w; i ? T.push(a, a + 1, c, a + 1, c + 1, c) : T.push(a, c, a + 1, a + 1, c, c + 1); }
  const N = new Float32Array(V.length * 3); for (let t = 0; t < T.length; t += 3) { const p = V[T[t]].p, c = cross(sub(V[T[t + 1]].p, p), sub(V[T[t + 2]].p, p)); for (let q = 0; q < 3; q++) for (let z = 0; z < 3; z++) N[T[t + q] * 3 + z] += c[z]; } for (let q = 0; q < V.length; q += w) for (let z = 0; z < 3; z++) N[q * 3 + z] = N[(q + n) * 3 + z] += N[q * 3 + z]; units(N); V.forEach((v, q) => { v.n = three(N, q); }); return { V, T, g, mean: g.sleeve.reduce((a, b) => a + b) / n + .003 };
}
// Ends of thread that have come out of the band: most lie close to it, a few stand off.
function threads(h, c, seed) {
  const V = [], T = [], n = AROUND, dice = q => { const x = sin(q * 127.1 + seed * 311.7 + h.i * 41) * 43758.5453; return x - floor(x); }; for (let q = 0; q < 26; q++) {
    const j = floor(dice(q) * n), edge = dice(q + 100) < .7, v = c.V[(edge ? OUT.length - 1 - floor(dice(q + 50) * 2) : 21 + floor(dice(q + 60) * 3)) * (n + 1) + j], long = .004 + .016 * dice(q + 200) ** 2.2, X = mul(h.A, -1), E = v.n, Z = cross(X, E), r = .00016 + .00007 * dice(q + 500), m = 9, first = V.length; let p = add(v.p, E, -.0002), d = unit(add(add(mul(X, edge ? .8 : .25), E, .15 + .5 * dice(q + 400) ** 2), Z, (dice(q + 300) - .5) * 2.4)); const turn = (dice(q + 600) - .5) * 420, sag = 60 + 160 * dice(q + 700);
    for (let s = 0; s <= m; s++) { const a = unit(cross(d, E)), b = cross(a, d), w = r * (s === m ? .5 : 1); for (let y = 0; y < 3; y++) { const z = y / 3 * 2 * PI, o = add(mul(a, cos(z)), b, sin(z)), at = add(p, o, w); V.push({ s: v.s, e: add(v.e, sub(at, v.p)), p: at, n: o, hand: v.hand, u: v.u, x: v.x, l: s / m * long, part: PART.THREAD }); if (s < m) { const f = first + s * 3 + y, g = first + s * 3 + (y + 1) % 3; T.push(f, g, f + 3, g, g + 3, f + 3); } } const g = long / m; d = unit(add(add(d, Z, turn * g * (.4 + s / m)), E, -sag * g * (s < 3 ? .3 : 1))); p = add(p, d, g); if (dot(sub(p, v.p), E) < .0004) d = unit(add(d, E, .25)); }
  } return { V, T };
}

// ---- everything, both hands in one
export function glove(part, seed = 1) {
  const L = [], id = [], O = [], P = [], M = [], Q = [], S = [], W = [], T = [], turn = [], axes = []; for (const i of [0, 1]) {
    const h = side(part, i), k = h.k, fine = smoothed(h), at = sums(fine.L, h.P), N = units(sums(fine.L, h.N)), fr = frames(h), on = hand(h, fine, at, N, fr, seed + i), G = at.map((x, q) => x + N[q] * on.d[q / 3 | 0]), m = marks(h, fine, at, N, fr, on), c = cuff(h, fine, G, fr, seed), th = threads(h, c, seed), mm = 1000 / k; let first = L.length;
    // Under the cuff's front edge the hand ends.
    const gone = fine.near.map((_, v) => dot(sub(three(at, v), h.wrist), h.A) < .0145 * k && fr.flat(three(at, v))[1] < .017 * k); for (let t = 0; t < fine.T.length; t += 3) if (!(gone[fine.T[t]] && gone[fine.T[t + 1]] && gone[fine.T[t + 2]])) T.push(first + fine.T[t], first + fine.T[t + 1], first + fine.T[t + 2]);
    fine.L.forEach((s, v) => { const o = on.on[v]; L.push(s); id.push(h.id); O.push(0, 0, 0, on.d[v]); P.push(...fr.flat(three(G, v)).map(x => x * mm), o.seam); M.push(...fr.turn(three(N, v)), PART.HAND); Q.push(...m.Q.subarray(v * 4, v * 4 + 4)); S.push(...m.S.subarray(v * 4, v * 4 + 4)); W.push(...m.W.subarray(v * 4, v * 4 + 4)); });
    for (const { V, T: F } of [c, th]) { first = L.length; for (const t of F) T.push(first + t); for (const v of V) { const cloth = v.part === PART.THREAD, low = dot(v.n, fr.N); L.push(v.s); id.push(h.id); O.push(...v.e, 0); P.push(...fr.flat(v.p).map(x => x * mm), v.hand); M.push(...fr.turn(v.n), v.part); Q.push(cloth ? v.l * 1000 : (v.x - .5) * 2 * PI * c.mean * 1000, v.u * 1000, 90, 0); S.push(90, 90, 0, h.i * 15); W.push(clamp(.20 + .28 * ease(-.030, -.056, v.u) + .35 * ease(-.2, .8, low)), clamp(ease(-.052, -.057, v.u) + ease(.019, .021, v.u)), cloth ? 0 : v.near ?? 0, 0); } }
    axes.push(...fr.S, ...fr.F, ...fr.N); turn.push(...fr.finger.flatMap((f, j) => [1, 2, 3].map(q => { const b = [q === 1 ? B['hand' + 'LR'[i]] : B[NAMES[j] + (q - 1) + 'LR'[i]], B[NAMES[j] + q + 'LR'[i]]], a = q === 1 ? j < 4 ? fr.F : f.D[0] : f.D[q - 2]; return [...b, ...a, ...f.D[q - 1]]; })));
  }
  const n = L.length, whole = (A, s) => Int16Array.from(A, x => clamp(round(x * s), -32767, 32767));
  return { n, sums: joined(L, id), aO: Float32Array.from(O), aP: whole(P.map((x, q) => q % 4 === 3 ? x * 256 : x), 64), aM: Int8Array.from(M, (x, q) => q % 4 === 3 ? x : round(x * 127)), aQ: whole(Q.map((x, q) => q % 4 === 3 ? x * 256 : x), 64), aS: whole(S.map((x, q) => q % 4 === 3 ? x / 64 : x), 64), aW: Uint8Array.from(W, x => round(clamp(x) * 255)), T: n > 65535 ? Uint32Array.from(T) : Uint16Array.from(T), turn: Float32Array.from(turn.flat()), hands: Float32Array.from(axes) };
}
const joined = (L, id) => { const o = new Uint32Array(Math.ceil(L.length / 256) * 256 * 16); let a = 0; while (a < L.length) { let b = a; while (b < L.length && id[b] === id[a]) b++; o.set(packed(L.slice(a, b), id[a]).subarray(0, (b - a) * 16), a * 16); a = b; } return o; };
