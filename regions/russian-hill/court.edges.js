import { courtAt } from './court.plan.js';

// Downhill points of the handrails [u, v, paving]. Posts are inset from
// the brick cheeks, so the rails can turn continuously at every landing.
export const courtRails = [
  [
    [46.37, -23.72, 16.86], [46.37, -24.09, 16.86], [46.37, -26.97, 15.58],
    [46.37, -29.13, 15.58], [48.56, -29.13, 15.58], [51.32, -29.13, 14.38],
    [51.46, -29.13, 14.38], [51.46, -33.12, 12.86], [51.46, -35.55, 12.86],
    [54.26, -35.55, 12.86], [59.53, -35.55, 10.59], [59.67, -35.55, 10.59],
    [59.67, -38.48, 9.34], [59.67, -38.88, 9.34],
  ],
  [
    [48.42, -23.72, 16.86], [48.42, -24.09, 16.86], [48.42, -27.11, 15.58],
    [51.32, -27.11, 14.38], [53.32, -27.11, 14.38], [53.32, -29.27, 14.38],
    [53.32, -33.26, 12.86], [54.26, -33.26, 12.86], [59.53, -33.26, 10.59],
    [61.90, -33.26, 10.59], [61.90, -35.69, 10.59], [61.90, -38.48, 9.34],
    [61.90, -38.88, 9.34],
  ],
  // Outside edge of the upper terrace.
  [[48.67, -23.74, 16.86], [48.67, -26.88, 16.86], [56.49, -26.88, 16.86]],
];

const ring = (a, b, c, d) => [courtAt(a, c), courtAt(a, d), courtAt(b, d), courtAt(b, c), courtAt(a, c)];
export const courtWalls = courtRails.flatMap(line => line.slice(1).map(([x, z], i) => {
  const [a, b] = line[i];
  return ring(Math.min(a, x) - 0.043, Math.max(a, x) + 0.043, Math.min(b, z) - 0.043, Math.max(b, z) + 0.043);
}));
// Stone beds on each side of the Beach Street entry.
courtWalls.push(ring(51.36, 59.46, -40.26, -35.70), ring(62.1, 64.47, -39.17, -35.72));
