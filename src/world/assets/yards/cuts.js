// The washing as it was cut and sewn, and where the pegs hold it. All lengths in metres. x runs along the rope, y is the way down from it (on the table), z the side the wind blows to.
// A piece is made of nets: { nu, nv, p(i, j) -> place on the table, at(i, j) -> place in the air before anything moved }. Row 0 of the first nets is the edge at the rope.
// The page reads the same cuts: from p() it knows where on the cloth a spot lies (weave, stripes, hems), from pegs where a peg sits.
const { PI, abs, sqrt, sin, cos, min, max, round } = Math;
const mix = (a, b, t) => a + (b - a) * t, lerp = (A, B, t) => [mix(A[0], B[0], t), mix(A[1], B[1], t)];
const patch = (A, B, C, D) => (s, t) => lerp(lerp(A, B, s), lerp(D, C, s), t); // corners: start of row 0, its end, end of the last row, its start
// Kilos per square metre of each fabric as it hangs there, still a little damp. How it bends and stretches: weave.js
export const KILOS = { sheet: 0.185, percale: 0.185, poplin: 0.150, jersey: 0.200, terry: 0.52, waffle: 0.26, quilt: 0.40, denim: 0.52, twill: 0.34, viscose: 0.150, knit: 0.30, net: 0.07 };
// The same thing hung up another way has a number at the end of its name: towel, towel2
export const kind = name => name.replace(/\d+$/, '');
// n + 1 pegs over a width of w: between two pegs the cloth is a little longer than the rope, so that it hangs in a bow. n may be a list: where each peg bites, as a share of the width of the cloth, and where it sits on the rope, as a share of the width it takes there. Nobody pegs evenly: one bow is deep and the next one shallow, and a corner hangs over. On the rope two pegs are never farther apart than 0.98 of the cloth between them, or the cloth would hang on two threads
const pegs = (g, nu, w, n, slack, more = {}) => Array.isArray(n) ? n.map(([a, b]) => ({ g, u: round(a * (nu - 1)), v: 0, x: (b - 0.5) * w * (1 - slack), ...more })) : Array.from({ length: n + 1 }, (_, k) => { const e = 0.022 / w, u = round((e + (1 - 2 * e) * k / n) * (nu - 1)); return { g, u, v: 0, x: (u / (nu - 1) - 0.5) * w * (1 - slack), ...more }; });
const cells = (l, c) => Math.max(2, round(l / c)) + 1;

// One layer, hung by its upper edge
export function flat({ w, h, cell = 0.036, fabric, n, slack = 0.05 }) {
  const nu = cells(w, cell), nv = cells(h, cell), p = (i, j) => [(i / (nu - 1) - 0.5) * w, j / (nv - 1) * h];
  return { cell, fabric, w, h, slack, nets: [{ nu, nv, p, at: (i, j) => { const [x, y] = p(i, j); return [x * (1 - slack), -y, 0.02 * sin(x * 9) * min(1, y * 4)]; }, thick: (i, j) => (j < 1 || j > nv - 2 ? 1.5 : 1) * (i < 0.5 || i > nu - 1.5 ? 1.7 : 1) /* hems above and below, a narrow one at the sides */, rim: fabric === 'quilt' || fabric === 'terry' ? 1 : 2.5 }], pegs: pegs(0, nu, w, n, slack) };
}
// Laid over the rope: a hangs on the far side, b on the near side; pegs on top of it
export function over({ w, a, b, cell = 0.036, fabric, n, slack = 0.03 }) {
  const nu = cells(w, cell), na = cells(a, cell), nb = cells(b, cell), nv = na + nb - 1, p = (i, j) => [(i / (nu - 1) - 0.5) * w, j < na - 1 ? -a + a * j / (na - 1) : b * (j - na + 1) / (nb - 1)];
  return { cell, fabric, w, h: b, slack, over: na - 1, nets: [{ nu, nv, p, at: (i, j) => { const [x, y] = p(i, j); return [x * (1 - slack), -abs(y), y * 0.05 + (y > 0 ? 0.006 : -0.006)]; }, thick: (i, j) => (j < 1 || j > nv - 2 ? 1.5 : 1) * (i < 0.5 || i > nu - 1.5 ? 1.7 : 1) }], pegs: pegs(0, nu, w, n, slack, { v: na - 1, over: true, deep: 0.004 }), rail: { g: 0, v: na - 1, y: 0.004 }, folds: true };
}
// Two layers of the same outline, front and back. closed: which edges are sewn
const both = (net, d = 0.012) => [{ ...net, front: 1, at: (i, j) => { const [x, y] = net.p(i, j); return [x, -y, d + (net.puff?.(i, j) ?? 0)]; } }, { ...net, front: -1, at: (i, j) => { const [x, y] = net.p(i, j); return [x, -y, -d - (net.puff?.(i, j) ?? 0)]; } }];
export function pillow({ w = 0.52, h = 0.78, cell = 0.034, fabric = 'poplin', slack = 0.06 } = {}) {
  const nu = cells(w, cell), nv = cells(h, cell), p = (i, j) => [(i / (nu - 1) - 0.5) * w, j / (nv - 1) * h], n = nv - 1;
  return { cell, fabric, w, h, slack, swell: 0.5, nets: both({ nu, nv, p, thick: (i, j) => j > nv - 4 ? 1.8 : 1 }), seams: [[0, 'v0', 0, nu - 1, 1, 'v0', 0, nu - 1], [0, 'u0', 0, n, 1, 'u0', 0, n], [0, 'u1', 0, n, 1, 'u1', 0, n]], layers: [[0, 1]], pegs: pegs(0, nu, w, 1, slack) };
}

// Shirts hang upside down: y counts from the hem at the rope to the shoulders below
export function tee({ w = 0.53, h = 0.71, cell = 0.034, fabric = 'jersey', sleeve = 0.20, cuff = 0.165, neck = 0.088, slack = 0.05, arm = 0.225, tilt = 0.40, deep = 0.09, collar = 0, tails = 0, n = 1, name = 'tee', stiff = 1, firm = 1 } = {}) {
  // Columns: the middle ones carry the neck, one falls on the point where neck and shoulder meet
  const half = w / 2, across = half * 0.90, nn = round(neck / cell * 1.0), ns = round((half - neck) / cell), nu = 2 * (nn + ns) + 1, mid = nn + ns, na = cells(arm * 0.96, cell), nb = cells(h - arm, cell), nv = na + nb - 1, pit = h - arm;
  const drop = 0.045; const top = (x, front) => { const a = abs(x); return a >= neck ? h - (a - neck) / (across - neck) * drop : h - (front ? deep : 0.022) * (1 + cos(PI * a / neck)) / 2; };
  const X = (i, y) => { const s = (i - mid), a = abs(s), g = Math.sign(s), t = max(0, (y - pit) / arm), side = t <= 0 ? half : half - (half - across) * min(1, 2.2 * t) * (1 - 0.18 * max(0, t - 0.5)), f = min(1, y / h), k = mix(a / mid * side, a <= nn ? a / nn * neck : neck + (a - nn) / ns * (side - neck), f * f); return g * k; };
  const p = front => (i, j) => { const y0 = j <= nb - 1 ? j / (nb - 1) * pit : pit + (j - nb + 1) / (na - 1) * arm, a = abs(i - mid) / mid, x1 = X(i, h), t = y0 <= pit ? 0 : (y0 - pit) / arm, low = tails * (a ** 2.2), y = y0 <= pit ? low + (pit - low) * (y0 / pit) : pit + t * (top(x1, front) - pit); return [X(i, y0), y]; };
  const S = [across * (1 - 0.09 * 0.18), h - drop], P = [half, pit], T = [S[0] + sleeve * cos(tilt), S[1] - sleeve * sin(tilt)], c = [-sin(tilt), -cos(tilt)], B = [T[0] + c[0] * cuff, T[1] + c[1] * cuff], nl = cells(sleeve, cell), nets = [], front = p(true), back = p(false);
  const b2 = (q, z) => ({ nu, nv, p: q, front: z, at: (i, j) => { const [x, y] = q(i, j); return [x * (1 - slack), -y, z * 0.012]; }, thick: (i, j) => j < 1 ? 1.8 : 1, stiff: () => stiff, rim: collar ? 1 : 2.5, tape: (i, j) => (j < 0.6 ? firm : 1) /* the turned hem by which it hangs */ }); nets.push(b2(front, 1), b2(back, -1));
  // Sleeves: from the arm hole to the cuff. Edge u0 is sewn to the body, rows run from the arm pit to the shoulder
  for (const s of [-1, 1]) for (const z of [1, -1]) { const body = z > 0 ? front : back, q = (i, j) => { const t = i / (nl - 1), r = j / (na - 1), e = body(s > 0 ? nu - 1 : 0, nb - 1 + j), o = lerp(B, T, r); return [mix(e[0], s * o[0], t), mix(e[1], o[1], t)]; }; nets.push({ nu: nl, nv: na, p: q, front: z * s, arm: s, at: (i, j) => { const [x, y] = q(i, j), r = j / (na - 1); return [x * (1 - slack), -y, z * (0.012 + 0.018 * sin(PI * r) * i / (nl - 1))]; }, thick: i => i > nl - 2 ? 1.8 : 1, stiff: () => stiff, rim: collar ? 1 : 2.5, tape: (i, j) => (i + j < 1.6 ? 4 : 1) /* the arm pit, where seams meet */ }); }
  const m = nv - 1, k = nb - 1, seams = [[0, 'u0', 0, k, 1, 'u0', 0, k], [0, 'u1', 0, k, 1, 'u1', 0, k], [0, 'v1', 0, ns, 1, 'v1', 0, ns], [0, 'v1', nu - 1 - ns, nu - 1, 1, 'v1', nu - 1 - ns, nu - 1]];
  [[2, 0, 'u0'], [3, 1, 'u0'], [4, 0, 'u1'], [5, 1, 'u1']].forEach(([g, b, e]) => seams.push([g, 'u0', 0, na - 1, b, e, k, m])); for (const g of [2, 4]) seams.push([g, 'v0', 0, nl - 1, g + 1, 'v0', 0, nl - 1], [g, 'v1', 0, nl - 1, g + 1, 'v1', 0, nl - 1]);
  // Collar: a double strip around the neck; starts at the middle of the front, runs round the back
  if (collar) { const N = 4 * nn + 1, q = (i, j) => [(i / (N - 1) - 0.5) * 4.4 * neck, h + 0.4 + j / 2 * collar], at = (i, j) => { const k = i, side = k <= nn ? [0, mid - k] : k <= 3 * nn ? [1, mid - nn + (k - nn)] : [0, mid + nn - (k - 3 * nn)], e = (side[0] ? back : front)(side[1], m), z = side[0] ? -1 : 1; return [e[0] * (1 - slack), -e[1] - j / 2 * collar * 0.8, z * (0.012 + 0.01 * j)]; };
    nets.push({ nu: N, nv: 3, p: q, front: 1, at: (i, j) => { const a = at(Math.floor(i), j), b = at(Math.min(N - 1, Math.floor(i) + 1), j), t = i - Math.floor(i); return a.map((v, d) => mix(v, b[d], t)); }, fabric: 'twill', stiff: () => 5, tape: () => 3, collar: true }); const g = nets.length - 1; seams.push([g, 'v0', 0, nn, 0, 'v1', mid, mid - nn], [g, 'v0', nn, 3 * nn, 1, 'v1', mid - nn, mid + nn], [g, 'v0', 3 * nn, 4 * nn, 0, 'v1', mid + nn, mid]); }
  return { name, cell, fabric, w, h, slack, swell: 0.35, nets, seams, layers: [[0, 1], [2, 3], [4, 5]], pegs: pegs(0, nu, w, n, slack), body: { nu, nv, mid, nn, ns, nb, na, pit } };
}
export const shirt = o => tee({ w: 0.56, h: 0.76, fabric: 'poplin', sleeve: 0.56, cuff: 0.115, arm: 0.245, tilt: 0.62, neck: 0.075, deep: 0.055, collar: 0.075, tails: 0.05, n: 2, slack: 0.05, name: 'shirt', firm: 3, ...o });

// Trousers by the ends of the legs, the waistband below. Four nets: left and right, front and back
export function trousers({ leg = 0.79, rise = 0.27, hem = 0.185, thigh = 0.295, waist = 0.41, hip = 0.50, cell = 0.035, fabric = 'denim', gap = 0.03, slack = 0.09 } = {}) {
  const nu = cells(thigh * 0.8, cell), n1 = cells(leg, cell), n2 = cells(rise, cell), nv = n1 + n2 - 1, h = leg + rise;
  // Outer and inner edge at the height y from the end of the leg
  const out = y => y < leg ? mix(gap + hem, hip / 2, (y / leg) ** 1.25) : hip / 2 - (hip / 2 - waist / 2) * ((y - leg) / rise) ** 1.6, inn = y => y < leg ? mix(gap, -0.0, (y / leg) ** 1.4) - max(0, y / leg - 0.72) * 0.02 : 0;
  const net = (s, z) => { const p = (i, j) => { const y = j <= n1 - 1 ? j / (n1 - 1) * leg : leg + (j - n1 + 1) / (n2 - 1) * rise, t = i / (nu - 1); return [s * mix(max(0, inn(y)), out(y), t), y]; }; return { nu, nv, p, front: z * s, leg: s, side: z, at: (i, j) => { const [x, y] = p(i, j), t = i / (nu - 1); return [x, -y, z * (0.010 + 0.030 * sin(PI * t) * min(1, y * 3))]; }, thick: (i, j) => j < 1.5 ? 2.2 : j > nv - 2.5 ? 2.4 : 1, stiff: (i, j) => j > nv - 3 ? 4 : j < 1.5 ? 1.5 : 1, open: (i, j) => { const y = p(i, j)[1], k = min(1, max(0, (y - 0.35) / 0.65)); return (0.10 + 1.0 * k * k) * (1 - (2 * i / (nu - 1) - 1) ** 4); } }; };
  const nets = [net(-1, 1), net(-1, -1), net(1, 1), net(1, -1)], k = n1 - 1, m = nv - 1, P = (g, s) => [1, nu - 2].map(u => ({ g, u, v: 0, x: s * (gap + hem * (0.5 + (u / (nu - 1) - 0.5) * (1 - slack))) }));
  return { cell, fabric, w: 2 * (gap + hem), h, slack, swell: 0.15, nets, seams: [[0, 'u1', 0, m, 1, 'u1', 0, m], [2, 'u1', 0, m, 3, 'u1', 0, m], [0, 'u0', 0, k, 1, 'u0', 0, k], [2, 'u0', 0, k, 3, 'u0', 0, k], [0, 'u0', k, m, 2, 'u0', k, m], [1, 'u0', k, m, 3, 'u0', k, m]], layers: [[0, 1], [2, 3]], pegs: [...P(0, -1), ...P(2, 1)] };
}

// A summer dress by its shoulders, or a child's one; the skirt is cut wide
export function dress({ w = 0.42, waist = 0.36, hem = 0.80, bodice = 0.38, skirt = 0.66, strap = 0.055, neck = 0.105, cell = 0.036, fabric = 'viscose', slack = 0.0 } = {}) {
  const nn = max(2, round(neck / 0.030)), ns = max(2, round(strap / 0.026)), nh = nn + ns, nu = 2 * nh + 2 * 3 + 1, mid = (nu - 1) / 2, n1 = cells(bodice, cell), n2 = cells(skirt, cell), nv = n1 + n2 - 1, h = bodice + skirt;
  const wide = y => { const t = y / bodice; return y < bodice ? (t < 0.5 ? mix((neck + strap) * 1.0, w / 2, sin(PI / 2 * min(1, t / 0.5)) ** 1.5) : mix(w / 2, waist / 2, (1 - cos(PI * (t - 0.5) / 0.5)) / 2)) : mix(waist / 2, hem / 2, ((y - bodice) / skirt) ** 0.85); };
  const p = front => (i, j) => { const s = (i - mid) / mid, a = abs(s), y0 = j <= n1 - 1 ? j / (n1 - 1) * bodice : bodice + (j - n1 + 1) / (n2 - 1) * skirt, x = Math.sign(s) * a * wide(y0), t = max(0, 1 - y0 / (bodice * 0.8)), dip = a * wide(0) < neck ? (front ? 0.13 : 0.08) * (1 + cos(PI * a * wide(0) / neck)) / 2 : 0, low = 0.028 * a * a * max(0, y0 - bodice) / skirt; return [x, y0 + dip * t - low]; };
  const net = (z, front) => { const q = p(front); return { nu, nv, p: q, front: z, at: (i, j) => { const [x, y] = q(i, j), t = max(0, (y - bodice) / skirt); return [x * (1 - 0.35 * t), -y, z * (0.012 + 0.05 * t) + z * 0.05 * t * cos(i * 1.7)]; }, thick: (i, j) => j > nv - 2 ? 1.8 : 1, rim: 1, tape: (i, j) => (abs(j - round((n1 - 1) * 0.42)) < 1.6 && min(i, nu - 1 - i) < 1.6 ? 4 : 1) /* where the arm hole ends and the side seam begins, a stitched bar */ }; };
  const e = mid * neck / (neck + strap), at = s => ({ g: 0, u: mid + s * round((e + mid) / 2), v: 0, x: s * round((e + mid) / 2) / mid * (neck + strap) * 0.97 }), i0 = Math.ceil(e), m = nv - 1, k = round((n1 - 1) * 0.42);
  return { cell, fabric, w: 2 * (neck + strap), h, slack: 0.03, swell: 0.25, nets: [net(1, true), net(-1, false)], seams: [[0, 'v0', 0, mid - i0, 1, 'v0', 0, mid - i0], [0, 'v0', mid + i0, nu - 1, 1, 'v0', mid + i0, nu - 1], [0, 'u0', k, m, 1, 'u0', k, m], [0, 'u1', k, m, 1, 'u1', k, m]], layers: [[0, 1]], pegs: [at(-1), at(1)], waist: n1 - 1 };
}

// A pair of socks by the toes, side by side: from the peg over the heel to the cuff
export function socks({ w = 0.088, foot = 0.20, leg = 0.21, cell = 0.024, fabric = 'knit', apart = 0.105 } = {}) {
  const nu = 5, L = foot + leg, nv = cells(L, cell), nets = [], seams = [], layers = [], P = [];
  for (const s of [-1, 1]) {
    // The middle line turns by the heel: on the table a sock is an L that has been pressed flat
    const line = t => { const y = t * L, k = max(0, min(1, (y - foot + 0.05) / 0.10)), turn = 0.95 * (k * k * (3 - 2 * k)); return { y, turn }; }, steps = 60, mids = [[0, 0]]; for (let q = 0; q < steps; q++) { const { turn } = line((q + 0.5) / steps), a = mids[q]; mids.push([a[0] + sin(turn) * L / steps, a[1] + cos(turn) * L / steps]); }
    const p = (i, j) => { const t = j / (nv - 1), q = min(steps - 1e-6, t * steps), a = mids[q | 0], b = mids[(q | 0) + 1], f = q - (q | 0), c = lerp(a, b, f), { turn } = line(t), round = sqrt(max(0.12, 1 - (max(0, 1 - t * L / 0.035)) ** 2)), heel = 0.022 * Math.exp(-(((t * L - foot + 0.005) / 0.035) ** 2)), v = (i / (nu - 1) - 0.5) * w * round - (i / (nu - 1) < 0.5 ? heel * (1 - i / (nu - 1) * 2) : 0); return [c[0] + cos(turn) * v, c[1] - sin(turn) * v]; };
    const g = nets.length, o = s * apart / 2; for (const z of [1, -1]) nets.push({ nu, nv, p: (i, j) => { const [x, y] = p(i, j); return [x + o, y]; }, front: z, pair: s, at: (i, j) => { const [x, y] = p(i, j), t = i / (nu - 1); return [x * 0.6 + o, -y, z * (0.004 + 0.010 * sin(PI * t))]; }, thick: (i, j) => j < 2 ? 1.6 : j > nv - 4 ? 1.5 : 1 });
    seams.push([g, 'v0', 0, nu - 1, g + 1, 'v0', 0, nu - 1], [g, 'u0', 0, nv - 1, g + 1, 'u0', 0, nv - 1], [g, 'u1', 0, nv - 1, g + 1, 'u1', 0, nv - 1]); layers.push([g, g + 1]); P.push({ g, u: (nu - 1) / 2, v: 0, x: o, wide: 0.016 });
  }
  return { cell, fabric, w: apart + w, h: L, slack: 0, swell: 0.1, nets, seams, layers, pegs: P };
}

// An apron by the corners of its bib, the strings hang and fly: narrow nets of their own
export function apron({ w = 0.68, bib = 0.28, h = 0.82, down = 0.27, cell = 0.036, fabric = 'twill', strings = 0.62 } = {}) {
  const nu = cells(w * 0.8, cell), nv = cells(h, cell), wide = y => y < down ? mix(bib / 2, w / 2, sin(PI / 2 * (y / down)) ** 2.2) : w / 2, p = (i, j) => { const y = j / (nv - 1) * h; return [(i / (nu - 1) - 0.5) * 2 * wide(y), y]; }, k = round(down / h * (nv - 1)), ns = cells(strings, 0.045), nets = [{ nu, nv, p, at: (i, j) => { const [x, y] = p(i, j); return [x, -y, 0]; }, thick: (i, j) => i < 1 || i > nu - 2 || j < 1 ? 1.6 : 1 }], seams = [];
  for (const s of [-1, 1]) { const e = p(s > 0 ? nu - 1 : 0, k), row = h / (nv - 1), q = (i, j) => [s * (w / 2 + i / (ns - 1) * strings), e[1] + row / 2 + (j - 0.5) * mix(row, 0.026, min(1, i))] /* where it is sewn on it is as wide as the cloth there */; nets.push({ nu: ns, nv: 2, p: q, string: s, at: (i, j) => { const t = i / (ns - 1); return [e[0] + s * 0.02 + s * t * 0.08, -e[1] - t * strings * 0.95 - (j - 0.5) * 0.02, 0.03 * sin(t * 5) + (j - 0.5) * 0.01]; }, stiff: () => 3 }); seams.push([nets.length - 1, 'u0', 0, 1, 0, s > 0 ? 'u1' : 'u0', k, k + 1]); }
  return { cell, fabric, w: bib, h, slack: 0.05, nets, seams, pegs: pegs(0, nu, bib, 1, 0.05) };
}

// A bee for a child: a body with short sleeves and leg holes hung by the shoulders, and two small wings of net on its back
export function bee({ cell = 0.030 } = {}) {
  const b = tee({ w: 0.36, h: 0.50, sleeve: 0.12, cuff: 0.105, arm: 0.155, neck: 0.066, cell, fabric: 'knit', slack: 0.03, name: 'bee' }), back = b.nets[1], n = b.body, nu = 6, nv = 6, nets = [...b.nets], seams = [...b.seams];
  for (const s of [-1, 1]) { const c = n.mid + s, r0 = n.nb - 5, e = j => back.p(c, r0 + j), q = (i, j) => { const t = i / (nu - 1), f = j / (nv - 1), a = e(j), o = [s * (0.20 + 0.03 * sin(PI * f)) * t, (f - 0.5) * 0.16 * sin(PI * min(1, 0.25 + 0.75 * t)) * (1 - 0.3 * t)]; return [a[0] + o[0], a[1] + o[1] * t]; }; nets.push({ nu, nv, p: q, wing: s, fabric: 'net', at: (i, j) => { const [x, y] = q(i, j); return [x, -y, -0.02 - 0.05 * i / (nu - 1)]; }, stiff: () => 60, thick: () => 1 }); nets[nets.length - 1].sew = [c, r0]; }
  return { ...b, nets, seams, inner: nets.slice(-2).map((g, k) => ({ g: nets.length - 2 + k, e: 'u0', h: 1, col: g.sew[0], row: g.sew[1], n: nv })) };
}

// Everything that hangs in the city. The order is the order in the file.
export const CUTS = {
  sheet: () => flat({ w: 2.40, h: 1.66, fabric: 'percale', n: [[0.016, 0.0164], [0.232, 0.2331], [0.502, 0.5006], [0.742, 0.7418], [0.984, 0.9836]], slack: 0.025 }), laid: () => over({ w: 1.95, a: 0.98, b: 1.22, fabric: 'sheet', n: 3, slack: 0.03 }),
  cloth: () => flat({ w: 1.42, h: 1.38, fabric: 'poplin', n: [[0.026, 0.011], [0.360, 0.339], [0.665, 0.661], [0.974, 0.979]], slack: 0.080 }), cloth2: () => flat({ w: 1.42, h: 1.38, fabric: 'poplin', n: [[0.051, 0.020], [0.487, 0.465], [0.949, 0.960]], slack: 0.090 }), quilt: () => flat({ w: 1.42, h: 1.38, fabric: 'quilt', n: [[0.026, 0.022], [0.308, 0.306], [0.692, 0.686], [0.974, 0.972]], slack: 0.050 }),
  pillow: () => pillow(), towel: () => flat({ w: 0.70, h: 1.32, fabric: 'terry', n: [[0.053, 0.034], [0.474, 0.466], [0.947, 0.961]], slack: 0.070 }), towel2: () => flat({ w: 0.70, h: 1.32, fabric: 'terry', n: [[0.053, 0.030], [0.947, 0.950]], slack: 0.075 }),
  small: () => flat({ w: 0.46, h: 0.70, cell: 0.033, fabric: 'waffle', n: [[0.071, 0.040], [0.929, 0.949]], slack: 0.090 }), small2: () => flat({ w: 0.46, h: 0.70, cell: 0.033, fabric: 'poplin', n: [[0.071, 0.040], [0.857, 0.900]], slack: 0.130 }),
  tee: () => tee(), shirt: () => shirt(), trousers: () => trousers(), dress: () => dress(), socks: () => socks(), apron: () => apron(), bee: () => bee(),
};

// How the edges are finished, by net: start and end of a row, first and last row. More than 0: a hem, so wide; less: sewn to another net. lap: metres of cloth laid over the rope at the pegs
const EDGES = { sheet: [0.012, 0.012, 0.100, 0.030], laid: [0.012, 0.012, 0.030, 0.100], cloth: [0.022, 0.022, 0.022, 0.022], quilt: [0.014, 0.014, 0.014, 0.014], towel: [0.007, 0.007, 0.018, 0.018], small: [0.008, 0.008, 0.012, 0.012], pillow: [-0.004, -0.004, -0.004, 0.100], tee: [-0.004, -0.004, 0.022, -0.005], shirt: [-0.005, -0.005, 0.008, -0.006], trousers: [-0.007, -0.007, 0.034, 0.042], dress: [-0.004, -0.004, -0.003, 0.030], socks: [0, 0, -0.003, 0.045], apron: [0.012, 0.012, 0.014, 0.020], bee: [-0.004, -0.004, 0.018, -0.004] };
const LAPS = { sheet: 0.030, laid: 0, cloth: 0.028, quilt: 0.030, towel: 0.032, small: 0.026, pillow: 0.024, tee: 0.022, shirt: 0.022, trousers: 0.028, dress: 0.006, socks: 0.018, apron: 0.022, bee: 0.018 }; export const lap = name => LAPS[kind(name)];
// What is sewn onto a net, for the drawing (draw.js, sewn): 1 front, 2 back, 3 sleeve, 4 collar of a shirt; 5 front, 6 back, 7 sleeve of a T-shirt; 8 front, 9 back of trousers; 10 dress; 11 sock; 12 wing
export const sewn = (name, g) => g.wing ? 12 : name === 'shirt' ? (g.arm ? 3 : g.collar ? 4 : g.front > 0 ? 1 : 2) : name === 'tee' || name === 'bee' ? (g.arm ? 7 : g.front > 0 ? 5 : 6) : name === 'trousers' ? (g.side > 0 ? 8 : 9) : name === 'dress' ? 10 : name === 'socks' ? 11 : 0;
export function edges(name, g) { const e = EDGES[kind(name)]; if (g.arm) return [-0.004, name === 'shirt' ? 0.062 : 0.020, -0.004, -0.004]; if (g.collar) return [0.005, 0.005, -0.004, 0.006]; if (g.string) return [-0.004, 0.008, 0, 0]; if (g.wing) return [-0.003, 0.003, 0.003, 0.003]; return e; }
