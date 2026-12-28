// Shared by the bridges and the traffic survey. Both decks use the same
// station spacing as the drawn sections, including the last one beside
// the ramps. The renderer and the moving vehicles can load independently.
import { bay } from './bay.js';

export const mix = (a, b, k) => a + (b - a) * k;
export const lerpAt = T => v => {
  if (v <= T[0][0]) return T[0][1];
  for (let i = 1; i < T.length; i++) {
    if (v <= T[i][0]) return mix(T[i - 1][1], T[i][1], (v - T[i - 1][0]) / (T[i][0] - T[i - 1][0]));
  }
  return T[T.length - 1][1];
};

// Sample distance along the original polygonal line. Use equally
// spaced tangents for the road surface and everything standing on it.
export function along(P, y, step = 25) {
  const D = [0];
  for (let i = 1; i < P.length; i++) {
    D.push(D[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  }
  const T = D[D.length - 1], n = Math.max(1, Math.round(T / step));
  function at(d) {
    let i = 1;
    while (i < D.length - 1 && D[i] < d) i++;
    const k = (d - D[i - 1]) / (D[i] - D[i - 1] || 1);
    return [mix(P[i - 1][0], P[i][0], k), mix(P[i - 1][1], P[i][1], k)];
  }
  return Array.from({ length: n + 1 }, (_, i) => {
    const d = T * i / n, a = at(Math.max(0, d - step * 0.6)), b = at(Math.min(T, d + step * 0.6));
    const p = at(d), l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return { x: p[0], z: p[1], y: y(d, p), nx: -(b[1] - a[1]) / l, nz: (b[0] - a[0]) / l, u: d, s: d };
  });
}

export function eastAxes() {
  const wb = [...bay.wbC.slice().reverse(), ...bay.wbB.slice().reverse().slice(1), ...bay.wbA.slice().reverse().slice(1)];
  const yw = lerpAt([[4841, 58.12], [4882, 59.24], [4945, 60.93], [4980, 61.15], [5010, 60.99], [5116, 59.41], [5363, 54], [5560, 52.4], [5730, 50.3], [6000, 46], [7980, 13.6], [8070, 11]]);
  const ye = lerpAt([[4901, 51.78], [5000, 52.64], [5116, 54.15], [5363, 53.6], [5560, 52.2], [5730, 50.1], [6000, 45.8], [7980, 13.4], [8070, 10.8]]);
  return { sw: along(wb, (d, p) => yw(p[0]), 27), se: along(bay.ebA, (d, p) => ye(p[0]), 27) };
}
