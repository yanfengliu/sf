// California Academy of Sciences: where everything is. Axes of the house: x to the right for somebody who stands before the entrance, z towards that person (to the Music Concourse), y above the sea.
// Read off the laser scan of 2023, unless notes.md says otherwise.
export const PLACE = [-4076.47, 3538.97, 3.8781];
const [X, Z, A] = PLACE, C = Math.cos(A), S = Math.sin(A), { abs, hypot, max, min, sqrt } = Math;
export const spot = (x, z, y) => y === undefined ? [+(X + x * C + z * S).toFixed(2), +(Z - x * S + z * C).toFixed(2)] : [+(X + x * C + z * S).toFixed(2), +(Z - x * S + z * C).toFixed(2), y];
export const world = L => L.map(([x, z, y]) => spot(x, z, y));

export const FLOOR = 77.08, TOP = 88.5, BAY = 7.3, RIB = BAY / 6; // floor, top of the glass canopy, distance of the columns, of the ribs between them
export const OUT = [80.2, 51.25], NOTCH = [77.4, 48.4], ROW = [76.65, 47.45]; // outer edge of the canopy, where its corners are cut out, the outer rows of columns
export const PORCH = 13.15, INNER = 34.5, FRONT = 40.45, BACK = -43, SIDE = 69.8, BAYSIDE = 64.8, BAYZ = [-17.6, 21.6]; // the porch before the entrance, the edge of the planted roof on every side, the glazed bays in the short sides
export const COURT = [-10.9, 10.9, -10.8, 18.2], LANTERN = [-5.6, 5.6, -3.6, 11]; // the glass roof over the court, the raised part in its middle
export const DECK = [18, 40.2, 23.5, 35.8, 89.64], LIFT = [21.3, 26, 25.5, 29.5, 94.7]; // the platform for visitors on the roof

// Smooth curve through points [distance, height], flat after the last.
const curve = P => { const n = P.length, m = P.map((p, i) => i === 0 || i === n - 1 ? 0 : (P[i + 1][1] - P[i - 1][1]) / (P[i + 1][0] - P[i - 1][0])); return d => { if (d >= P[n - 1][0]) return P[n - 1][1]; let i = 0; while (d > P[i + 1][0]) i++; const [a, p] = P[i], [b, q] = P[i + 1], h = b - a, t = (d - a) / h, u = 1 - t; return p * (1 + 2 * t) * u * u + m[i] * h * t * u * u + q * (3 - 2 * t) * t * t - m[i + 1] * h * u * t * t; }; };
const big = curve([[0, 7.35], [2.5, 7.15], [4.5, 6.66], [6.5, 5.9], [8.5, 4.8], [10.5, 3.45], [12.5, 2.02], [14.5, 0.98], [16.5, 0.45], [19, 0.1], [21, 0]]), middle = curve([[0, 5.56], [2.5, 5.34], [4.5, 4.72], [6.5, 3.7], [8.5, 2.45], [10.5, 1.28], [12.5, 0.58], [14.5, 0.2], [17, 0]]), small = curve([[0, 2.62], [1.5, 2.5], [2.5, 2.24], [3.5, 1.86], [4.5, 1.5], [5.5, 1.14], [6.5, 0.82], [7.5, 0.58], [8.5, 0.4], [10, 0.15], [12, 0]]);
export const HILLS = [[-29.1, 3.6, big], [29.2, 3.6, big], [0, -22, middle], [-21.95, -22, small], [21.95, -22, small], [-9.9, 22, small], [9.9, 22, small]];
const dip = curve([[0, 2.75], [1.3, 2.12], [2.6, 1.66], [4.1, 1.05], [5.6, 0.55], [7.1, 0.28], [9, 0]]), soft = (a, b, t) => { const k = max(0, min(1, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
export const SOIL = 88.9;
// Height of the planted roof: seven round hills on a flat field, two hollows beside the court, into which the air streams through its windows, and two small ones at its ends.
export function turf(x, z) { let y = SOIL; for (const [a, b, f] of HILLS) y += f(hypot(x - a, z - b)); return y - dip(max(0, abs(x) - 11)) * soft(16.2, 5, z) * soft(-9.5, 1.5, z) - 0.8 * soft(-15, -11, z) * soft(-9, -11, z) * soft(9, 3, abs(x)) - 0.6 * soft(23.5, 19, z) * soft(16, 18, z) * soft(8, 0, abs(x)); }
export const upright = (x, z, e = 0.3) => { const a = (turf(x - e, z) - turf(x + e, z)) / (2 * e), b = (turf(x, z - e) - turf(x, z + e)) / (2 * e), l = sqrt(a * a + b * b + 1); return [a / l, 1 / l, b / l]; };

// Round skylights [x, z, radius]: twelve and six on the hill over the planetarium, a whole field on the one over the rain forest, some in the hollows beside the court.
const field = []; for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) { const a = i * 2.47, b = j * 2.49; if (hypot(a, b) < 12.42 && !(i === -3 && j === 4)) field.push([29.1 + a, 2.5 + b, 0.66]); }
export const LIDS = [
  ...[-31.7, -29.1, -26.5].flatMap(x => [7.4, 4.95, 2.42, -0.1].map(z => [x, z, 0.8])), ...[[-39, 7.6], [-39, 0], [-29.2, 15], [-19.2, 7.2], [-19.1, 0], [-29.2, -7.3]].map(p => [...p, 0.7]), ...field,
  ...[[-17, -7.3], [-14.5, -7.3], [-12.1, -7.3], [-17, -9.8], [-14.5, -9.8], [-12.1, -9.8], [-14.5, -4.9], [-12.1, -4.9], [-14.6, -2.4], [-12.1, 17], [-12.1, 14.7], [-12.1, 12.1], [12, 17], [12, 12.1], [12, -9.8]].map(p => [...p, 0.66])];
export const SLITS = [[-25.5, -23.4], [-20.7, -18.5], [18.4, 20.5], [23.3, 25.5]].map(([a, b]) => [a, b, -25.5, -18.3]); // long windows in the two small hills at the back
export const BOXES = [[-26, -17.7, -38, -35.1, 89.55], [17.6, 22.4, -38, -34.5, 90], [26, 29.5, -38.9, -37.1, 90.6], [-67.6, -64.2, -30.9, -29.4, 89.7], [64.4, 66.4, -31, -29.4, 89.9]], STACKS = [[-60.4, -30.6], [60.2, -30.6]]; // plant rooms and their pipes
const odd = n => Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * BAY);
export const COLUMNS = [...[1, -1].flatMap(k => odd(22).map(x => [x, k * ROW[1]])), ...[1, -1].flatMap(k => odd(12).map(z => [k * ROW[0], z])), ...odd(4).flatMap(x => [[x, FRONT], [x, -41.2]]), ...[1, -1].flatMap(k => [-10.95, -3.65, 3.65, 10.95, 18.25].map(z => [k * SIDE, z]))];
