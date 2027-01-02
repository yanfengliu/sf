// The frame round a window of a wooden house, as a carpenter nails it on: a flat board whose inner edge is eased, and along its outer edge a moulding that climbs from the board in a hollow and ends in a narrow band. From twenty metres this moulding, a line of light beside a line of shade, tells a frame of wood from a strip of paint.
// Only for the version near the lens. Farther away a frame is one flat strip of the same width, so nothing changes in size where one version takes over from the other (parts.js).
const EASE = 0.009, WIDE = 0.034, BAND = 0.019, HIGH = 0.018, CAP = 0.016, { hypot, max, min } = Math;

// Across a frame t wide: [metres from the opening, metres before the wall], from the edge at the opening to the wall outside. p: how far the flat board stands out.
const across = (t, p) => [[0, 0], [0, p - EASE], [EASE, p], [t - WIDE, p], [t - BAND, p + HIGH], [t, p + HIGH], [t, 0]];
// The same where it ends after l metres because the next window shares the post: no moulding there, the board runs on into that of the neighbor.
const shared = (A, l) => { const out = []; for (const [k, q] of A.entries()) { if (q[0] <= l + 1e-6 && !(k && A[k - 1][0] > l)) { out.push(q); continue; } const a = A[k - 1]; if (a && a[0] < l - 1e-6) out.push([l, a[1] + (q[1] - a[1]) * (l - a[0]) / (q[0] - a[0])]); break; } return out; };
// How much of its frame a window has to either side: all of it, or half the post between it and the next one. holes: the openings of the wall, h: this one.
export function posts(holes, h, t) {
  let l = t, r = t; for (const q of holes ?? []) { if (q === h || q.y0 > h.y1 - 0.3 || q.y1 < h.y0 + 0.3) continue; const a = h.s0 - q.s1, b = q.s0 - h.s1; if (a > -0.01 && a < 2 * t) l = min(l, max(0.02, a / 2)); if (b > -0.01 && b < 2 * t) r = min(r, max(0.02, b / 2)); } return [l, r];
}
// May this frame have a moulding: it has to be wide enough to leave some of the flat board.
export const moulded = t => t > WIDE + EASE + 0.02;

// A frame of one profile round the opening s0..s1, y0..y1, open below, where the sill is. t: its width at the sides, th: above; p: how far it stands out; l, r: how much of it there is on either side (posts). flat: the head is a board of its own that lies on the posts; they end below it.
export function frame(F, s0, s1, y0, y1, t, th, p, l = t, r = t, flat = false) {
  const g = F.g, [tx, tz] = F.t, [nx, nz] = F.n, A = across(t, p), up = o => o <= EASE ? o : o >= t - WIDE ? o + th - t : EASE + (o - EASE) * (th - WIDE - EASE) / (t - WIDE - EASE); // where the line that lies o metres beside the opening runs above it
  for (const [s, k, L] of [[s0, -1, l], [s1, 1, r]]) { const P = L < t - 1e-6 ? shared(A, L) : A; for (let i = 0; i + 1 < P.length; i++) { const [a, c] = P[i], [b, d] = P[i + 1], n = hypot(b - a, d - c); if (n < 1e-5) continue; const u = -(d - c) / n * k, v = (b - a) / n; g.quad(F.p(s + k * a, y0, c), F.p(s + k * b, y0, d), F.p(s + k * b, flat ? y1 : y1 + up(b), d), F.p(s + k * a, flat ? y1 : y1 + up(a), c), [tx * u + nx * v, 0, tz * u + nz * v]); } }
  if (flat) return;
  const cuts = [...A]; for (const L of [l, r]) for (let i = 0; i + 1 < cuts.length; i++) { const [a, c] = cuts[i], [b, d] = cuts[i + 1]; if (L > a + 1e-4 && L < b - 1e-4) { cuts.splice(i + 1, 0, [L, c + (d - c) * (L - a) / (b - a)]); break; } } // above a shared post it goes straight on, so the line has a corner there
  for (let i = 0; i + 1 < cuts.length; i++) { const [a, c] = cuts[i], [b, d] = cuts[i + 1], n = hypot(b - a, d - c); if (n < 1e-5) continue; const u = -(d - c) / n, v = (b - a) / n; g.quad(F.p(s0 - min(a, l), y1 + up(a), c), F.p(s1 + min(a, r), y1 + up(a), c), F.p(s1 + min(b, r), y1 + up(b), d), F.p(s0 - min(b, l), y1 + up(b), d), [nx * v, u, nz * v]); }
  const e = 0.012; F.box(s0 - l - (l < t ? 0 : e), s1 + r + (r < t ? 0 : e), y1 + th, y1 + th + CAP, 0, p + HIGH + e, `FTB${l < t ? '' : 'L'}${r < t ? '' : 'R'}`); // a thin board on top sheds the rain
}

// The same round an arch. P: the line of the opening, [along the wall, height], from its left foot over the top to its right foot.
export function archFrame(F, P, t, p) {
  const g = F.g, [tx, tz] = F.t, [nx, nz] = F.n, A = across(t, p), N = P.slice(1).map((q, i) => { const a = q[0] - P[i][0], b = q[1] - P[i][1], l = hypot(a, b) || 1; return [-b / l, a / l]; }), M = P.map((_, i) => { const a = N[max(0, i - 1)], b = N[min(N.length - 1, i)], k = 1 + a[0] * b[0] + a[1] * b[1]; return [(a[0] + b[0]) / k, (a[1] + b[1]) / k]; }), at = (i, o, d) => F.p(P[i][0] + M[i][0] * o, P[i][1] + M[i][1] * o, d);
  for (let j = 0; j + 1 < P.length; j++) for (let i = 0; i + 1 < A.length; i++) { const [a, c] = A[i], [b, d] = A[i + 1], n = hypot(b - a, d - c); if (n < 1e-5) continue; const u = -(d - c) / n, v = (b - a) / n, face = m => { const l = hypot(...m) || 1, x = m[0] / l * u, y = m[1] / l * u; return [tx * x + nx * v, y, tz * x + nz * v]; }; g.quad(at(j, a, c), at(j + 1, a, c), at(j + 1, b, d), at(j, b, d), face(N[j])); if (Math.abs(u) > 0.02) g.bend(face(M[j]), face(M[j + 1]), face(M[j + 1]), face(M[j])); }
}
