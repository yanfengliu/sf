// Shape of the LRV4 (Siemens S200 of Muni Metro) as functions, measured from seven photographs whose cameras were solved: side views, one exactly from the front, one from above. What is left over is 1 to 3 cm.
// The car looks the same from both ends, so only one half is described: z counts from the middle of the front bogie, the front is −z, +x lies on the right. The other half is this one turned by 180° about the middle of the joint.
import { table, lerp, clamp, smooth, add, sub, unit, cross, dot, abs, max, min, hypot } from './shape.js';
export const HALF = 7.4025, K = -2.561, NOSE = -2.586, END = 6.762, X = 1.325; // K: where the cab begins, END: where the section ends at the joint
export const Y = { hem: 0.207, step: 0.303, hinge: 0.7, red: 0.812, band: 1.061, sill: 1.503, head: 2.806, drip: 2.944, seam: 3.155, top: 3.385, deck: 3.17, floor: 0.866, ceil: 3.053 };
const wall = table([[0.2, 1.325], [2.8, 1.325], [2.86, 1.3225], [2.95, 1.3115], [3.02, 1.301], [3.155, 1.286], [3.3, 1.262]]);
export const side = (z, y) => [wall(y), y, z];
// Hood over the wall: a free panel that leans inwards, its upper edge rolled
export const HOOD = [[1.277, 3.169], [1.243, 3.233], [1.2, 3.357], [1.1925, 3.376], [1.18, 3.386], [1.166, 3.382]];
// Side of the cab: flat in height, it bends inwards from K on. s runs from the ring round the front (0) to K (1)
export const cab = (z, y) => { const d = max(0, K - z); return [wall(y) - 0.42 * d - 0.113 * d * d - 0.024 * smooth((1.12 - y) / 0.35) * smooth(d / 0.95), y, z]; };
const rim = table([[0.6, -3.56], [0.8, -3.56], [1.1, -3.545], [1.3, -3.53], [1.47, -3.512], [1.663, -3.487], [1.852, -3.449], [2.016, -3.415], [2.17, -3.376], [2.339, -3.335], [2.511, -3.292], [2.656, -3.262], [2.759, -3.242], [2.884, -3.21], [3.0, -3.187], [3.09, -3.17]]);
export const rimZ = rim, flank = (s, y) => cab(lerp(rim(y), NOSE, s), y), sOf = (z, y) => (z - rim(y)) / (NOSE - rim(y));
// Edges of the cab window over s, and the line between white and red below it
export const winTop = s => lerp(2.653, 2.812, s), winLow = s => lerp(1.414, 1.543, max(0, s) ** 0.92);
const paint = table([[-3.6, 1.49], [-3.515, 1.418], [-3.16, 1.106], [-3.115, 1.074], [-3.06, 1.0615], [-2.5, 1.061]]);
export const redLine = s => { let y = 1.2; for (let i = 0; i < 6; i++) y = paint(lerp(rim(y), NOSE, s)); return y; };
// Lower edge of the skirt under the cab, from its slanted front end on: high, so that the coupler can swing, then a notch whose lower lip points forwards, and down to the side wall
export const APRON = [[-3.53, 0.806], [-3.505, 0.755], [-3.47, 0.687], [-3.3, 0.684], [-3.1, 0.68], [-2.885, 0.45], [-2.985, 0.342], [-2.9, 0.27], [-2.79, 0.232], [-2.66, 0.214], [NOSE, 0.207]];

// Outer edge of the red ring from its foot on the right over the corner to the middle on top: height on the leg, then points
const LEG = [0.858, 1.0, 1.2, 1.42, 1.66, 1.85, 2.02, 2.17, 2.34, 2.51, 2.64, 2.76, 2.9, 3.02, 3.09], CROWN = [[0.985, 3.128, -3.178], [0.965, 3.158, -3.19], [0.935, 3.177, -3.201], [0.87, 3.199, -3.214], [0.78, 3.225, -3.229], [0.7, 3.247, -3.243], [0.585, 3.266, -3.258], [0.469, 3.281, -3.267], [0.32, 3.297, -3.271], [0.16, 3.31, -3.271], [0, 3.313, -3.27]];
const OUT = [...LEG.map(y => cab(rim(y), y)), ...CROWN], N = OUT.length - 1; export const BASE = 11, RING = N;
// Inner edge at the same places
const INL = [[0.72, 0.858, -3.59], [0.705, 1.0, -3.625], [0.702, 1.2, -3.64], [0.709, 1.42, -3.63], [0.721, 1.66, -3.604], [0.737, 1.85, -3.572], [0.757, 2.02, -3.539], [0.776, 2.17, -3.507], [0.796, 2.34, -3.466], [0.815, 2.51, -3.424], [0.829, 2.64, -3.386], [0.841, 2.75, -3.354], [0.85, 2.88, -3.314], [0.852, 2.97, -3.284], [0.85, 3.02, -3.268], [0.843, 3.054, -3.26], [0.826, 3.085, -3.259], [0.798, 3.109, -3.262], [0.752, 3.13, -3.28], [0.688, 3.146, -3.303], [0.618, 3.158, -3.322], [0.52, 3.173, -3.34], [0.42, 3.187, -3.351], [0.285, 3.2, -3.361], [0.142, 3.208, -3.367], [0, 3.21, -3.369]];
const along = P => { const f = table(P.map((p, i) => [i, ...p])), a = f(0), b = f(0.05); return i => { const m = i > N, j = m ? 2 * N - i : i, p = j < 0 ? a.map((v, k) => v + (b[k] - v) * j / 0.05) : f(j); return m ? [-p[0], p[1], p[2]] : p; }; };
export const outer = along(OUT), inner = along(INL);

// Glass of the front and the black panel below it, both bent like a barrel: z over x and y
const pane = table([[1.0, -3.79], [1.4, -3.722], [1.6, -3.69], [2.0, -3.616], [2.3, -3.558], [2.64, -3.49], [2.67, -3.484], [2.8, -3.44], [2.93, -3.396], [3.1, -3.354], [3.21, -3.328], [3.3, -3.308]]), chin = table([[0.8, -3.7], [0.86, -3.722], [0.9, -3.739], [1.0, -3.761], [1.1, -3.765], [1.25, -3.761], [1.33, -3.75], [1.39, -3.734], [1.42, -3.72]]);
export const glass = (x, y) => [x, y, pane(y) + 0.25 * x * x], fascia = (x, y) => { const k = smooth((y - 1.18) / 0.22), r = clamp((abs(x) - 0.688) / 0.03, 0, 1.3); return [x, y, chin(y) + lerp(0.16, 0.25, k) * x * x + 0.05 * (1 - k) * r * r]; }; // the black panel stands out from the glass and is flatter, its flanks bend back to the ring
const legX = table(INL.slice(0, 15).map(p => [p[1], p[0]])), archY = table(INL.slice(14).reverse().map(p => [p[0], p[1]]));
export const halfWidth = legX, crownY = x => archY(min(0.85, abs(x)));

// Roof of the cab: from its section at K to the outer edge of the ring. i runs over the points of the ring from BASE on, t from K (0) to the ring (1)
const KS = [[1.3135, 2.93], [1.301, 3.02], [1.2915, 3.1], [1.28, 3.172], [1.262, 3.245], [1.233, 3.318], [1.19, 3.374], [1.125, 3.404], [1.02, 3.424], [0.9, 3.441], [0.745, 3.461], [0.59, 3.475], [0.4, 3.491], [0.2, 3.504], [0, 3.511]], HOLLOW = [[0, 0], [0, 0], [0, 0], [0.004, 0.006], [0.02, 0.011], [0.022, 0.0], [0.006, -0.003], [0, 0], [0, 0], [0, 0], [0, 0], [0, 0], [0, 0], [0, 0], [0, 0]];
const T0 = [[-0.42, -0.25], [-0.42, -0.22], [-0.42, -0.2], [-0.4, -0.16], [-0.34, -0.13], [-0.28, -0.13], [-0.22, -0.14], [-0.17, -0.15], [-0.12, -0.15], [-0.08, -0.15], [-0.05, -0.15], [-0.035, -0.15], [-0.02, -0.15], [-0.01, -0.15], [0, -0.15]], T1 = [[-0.574, -0.25], [-0.57, -0.27], [-0.565, -0.32], [-0.55, -0.4], [-0.5, -0.5], [-0.42, -0.56], [-0.33, -0.58], [-0.24, -0.56], [-0.17, -0.54], [-0.12, -0.52], [-0.08, -0.5], [-0.06, -0.48], [-0.04, -0.46], [-0.02, -0.45], [0, -0.45]];
const tab = P => { const f = table(P.map((p, i) => [i + BASE, ...p])); return i => { const m = i > N, p = f(m ? 2 * N - i : i); return m ? [-p[0], p[1]] : p; }; }, ks = tab(KS), t0 = tab(T0), t1 = tab(T1), hollow = tab(HOLLOW);
export const dome = (t, i) => {
  const a = ks(i), b = outer(i), u = t0(i), v = t1(i), L = NOSE - b[2], t2 = t * t, t3 = t2 * t, h = [2 * t3 - 3 * t2 + 1, (t3 - 2 * t2 + t) * L, 3 * t2 - 2 * t3, (t3 - t2) * L], z = lerp(NOSE, b[2], t), f = 1 - smooth((t - 0.24) / 0.17), q = hollow(i);
  const p = [h[0] * a[0] + h[1] * u[0] + h[2] * b[0] + h[3] * v[0] - q[0] * f, h[0] * a[1] + h[1] * u[1] + h[2] * b[1] + h[3] * v[1] - q[1] * f, z], j = min(i, 2 * N - i), k = 1 - smooth((j - BASE - 1.4) / 2); if (k > 0) { const c = cab(z, p[1])[0]; p[0] = lerp(p[0], i > N ? -c : c, k); } return p;
};
export const base = s => { const t = 1 - s; return dome(t, BASE)[1]; }; // upper edge of the flat side

// The ring itself: the rounded corner between the side of the cab and the glass. i along the ring, u from the outer edge (0) to the inner one (1)
const E = 0.02, slope = (i, x, y) => { if (i < 4) return [0.5 * x, 0.06]; const a = glass(x, y); return [(glass(x + 1e-3, y)[2] - a[2]) / 1e-3, (glass(x, y + 1e-3)[2] - a[2]) / 1e-3]; };
export function bow(i) { // corner points of the curve across the ring
  const o = outer(i), n = inner(i), j = min(i, 2 * N - i), m = i > N ? -1 : 1, d = max(0, K - o[2]), g = t1(max(BASE, j)), w = smooth((j - 13) / 3), to = unit([m * lerp(-(0.42 + 0.226 * d), g[0], w), lerp(0, g[1], w), -1]);
  const a = inner(i - E), b = inner(i + E), e = [b[0] - a[0], b[1] - a[1]], l = hypot(...e) || 1, nn = [-e[1] / l, e[0] / l], q = slope(j, n[0], n[1]), ti = unit([nn[0], nn[1], q[0] * nn[0] + q[1] * nn[1]]);
  const D = sub(n, o), c = dot(to, ti), k = 1 - c * c || 1, p = dot(D, to), r = dot(D, ti), L = hypot(...D), A = clamp((p - c * r) / k, 0.2 * L, 1.1 * L), B = clamp((r - c * p) / k, 0.2 * L, 1.1 * L); return [o, add(o, to, A * 0.76), add(n, ti, -B * 0.76), n, ti];
}
export const ringAt = (i, u) => { const [a, b, c, d] = bow(i), v = 1 - u; return [0, 1, 2].map(k => v * v * v * a[k] + 3 * v * v * u * b[k] + 3 * v * u * u * c[k] + u * u * u * d[k]); };
void cross;
