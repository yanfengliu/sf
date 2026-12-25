// Forecourt of the Legion of Honor: lines that ground.js, trees.js and legion-forecourt.js share. Plain numbers only.
// Axes of the house (legion-stone.js): x to the right as seen from the drive, z towards the drive, y metres above the sea. From the laser scan of 2023; the round ends of the balustrade fit to 5 cm.
const T = 131.28 * Math.PI / 180, C = Math.cos(T), S = Math.sin(T), rad = a => a * Math.PI / 180;
export const W = (x, z) => [-7143.422 + x * C + z * S, 1926.519 - x * S + z * C];
export const ARC = { x: 42.1, z: 78.12, r: 13.73 }, BASIN = { z: 137.3, r: 11.35 };
const arc = (r, a, b, n) => Array.from({ length: n + 1 }, (_, i) => { const t = rad(a + (b - a) * i / n); return [ARC.x + r * Math.cos(t), ARC.z + r * Math.sin(t)]; });
export const circle = (z, r, n) => Array.from({ length: n }, (_, i) => [r * Math.sin(i / n * 2 * Math.PI), z + r * Math.cos(i / n * 2 * Math.PI)]);
// Middle of the balustrade, right half, from the side of the house round to the lion (the left half is its mirror image).
export const BOW = arc(ARC.r, -82, 90, 40), START = [[41.3, 60.8], [41.3, 64.5]], BAY = [[41.45, 91.85], [41.45, 94.95], [29.35, 94.95], [29.35, 91.85], [19.9, 91.85]];
// The walk climbs evenly from the drive to the gateway.
export const walkY = z => z < 56 ? 116.36 - (z - 50.5) * 0.038 : 116.15 - (z - 56) * 0.0651;
// Lawn of the right half and its heights [x, z, height], right and left.
export const LAWN = [[8.2, 52.3], [28.4, 52.3], [31, 54.5], [41.2, 56], [41.2, 64.5], ...arc(ARC.r, -82, 90, 24), [41.35, 91.8], [41.35, 94.9], [29.45, 94.9], [29.45, 91.8], [19, 91.7], [17.3, 90.5], [8.2, 90.5]];
export const HEIGHTS = [
  [[8.2, 53, 116.23], [15, 53, 116.12], [20, 53, 115.77], [28, 53.5, 114.45], [35, 56, 114.08], [41, 57, 113.72], [8.2, 60, 115.95], [15, 60, 115.81], [25, 60, 115.17], [35, 60, 114.12], [8.2, 70, 115.24], [15, 70, 115.02], [25, 70, 114.55], [35, 70, 113.97], [45, 70, 113.79], [53, 75, 113.7], [8.2, 80, 114.48], [20, 80, 114.26], [35, 80, 113.92], [55, 80, 113.72], [8.2, 90, 113.88], [18, 90, 113.76], [35, 90, 113.86], [50, 88, 113.72], [35, 94.5, 113.76]],
  [[8.2, 53, 116.19], [15, 53, 116.11], [20, 53, 115.79], [28, 53.5, 114.6], [35, 56, 113.97], [41, 57, 113.6], [8.2, 60, 115.84], [15, 60, 115.77], [25, 60, 115.34], [35, 60, 114.11], [8.2, 70, 115.24], [15, 70, 115.17], [25, 70, 114.96], [35, 70, 114.46], [45, 70, 114.01], [53, 75, 113.8], [8.2, 80, 114.52], [20, 80, 114.33], [35, 80, 114.15], [55, 80, 113.78], [8.2, 90, 113.87], [18, 90, 113.75], [35, 90, 113.79], [50, 88, 113.7], [35, 94.5, 113.7]],
];
// Pavement between balustrade and drive.
export const PAVED = [[-45, 95, 113.03], [-35, 95.4, 113.08], [-25, 94, 112.96], [-15, 94, 113.04], [-7, 94, 113.16], [7, 94, 113.16], [15, 94, 113.04], [25, 94, 112.97], [35, 95.4, 113.25], [45, 95, 113.12], [-22, 104.6, 112.8], [-10, 104.6, 112.93], [0, 104.6, 113], [10, 104.6, 112.87], [22, 104.6, 112.52], [-30, 97, 112.92], [30, 97, 113.05]];
