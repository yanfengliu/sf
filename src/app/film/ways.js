// A way through places [x, z] with its length: at(s) → { at: [x, z], ahead: degrees from north to the east } s metres along it. Closed when it ends where it began.
// At each place it bends from the middle of one side to the middle of the next and never turns at once, and its metres are those of the slope (ground): so the feet of whoever goes along it stay where they stand.
export function along(L, ground = () => 0) {
  const closed = Math.hypot(L[0][0] - L.at(-1)[0], L[0][1] - L.at(-1)[1]) < .01, P = [], n = L.length, N = 12, mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], turn = (a, b) => Math.atan2(b[0] - a[0], a[1] - b[1]);
  const bend = (a, b, c) => { const p = mix(a, b, .5), q = mix(b, c, .5); for (let i = P.length ? 1 : 0; i <= N; i++) P.push(mix(mix(p, b, i / N), mix(b, q, i / N), i / N)); };
  if (closed) for (let i = 0; i < n - 1; i++) bend(L[(i + n - 2) % (n - 1)], L[i], L[i + 1]); else { P.push(L[0]); for (let i = 1; i < n - 1; i++) bend(L[i - 1], L[i], L[i + 1]); P.push(L[n - 1]); }
  const m = P.length - 1, S = [0], A = []; for (let i = 1; i <= m; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], ground(...P[i]) - ground(...P[i - 1]), P[i][1] - P[i - 1][1]));
  for (let i = 0; i <= m; i++) { let a = turn(P[i ? i - 1 : closed ? m - 1 : 0], P[i < m ? i + 1 : closed ? 1 : m]); while (i && a - A[i - 1] > Math.PI) a -= 2 * Math.PI; while (i && a - A[i - 1] < -Math.PI) a += 2 * Math.PI; A.push(a); }
  return { closed, long: S[m], points: P, at(s) { let a = 0, b = m - 1; while (a < b) { const c = a + b + 1 >> 1; if (S[c] <= s) a = c; else b = c - 1; } const k = Math.min(1, Math.max(0, (s - S[a]) / (S[a + 1] - S[a] || 1))); return { at: mix(P[a], P[a + 1], k), ahead: ((A[a] + (A[a + 1] - A[a]) * k) * 180 / Math.PI % 360 + 360) % 360 }; } };
}
// The frame of somebody who sits or lies on a slope at [x, y, z]: tipped along with the ground by this share of its steepness, for a passenger of the crowd (matrix).
export function hillside([x, y, z], ground, share = .75) {
  const e = .35, p = (ground(x - e, z) - ground(x + e, z)) / (2 * e) * share, q = (ground(x, z - e) - ground(x, z + e)) / (2 * e) * share, l = 1 / Math.hypot(p, 1, q), a = p * l, b = l, c = q * l, k = 1 / (1 + b);
  return { elements: [b + k * c * c, -a, -k * a * c, 0, a, b, c, 0, -k * a * c, -c, b + k * a * a, 0, x, y, z, 1] };
}
