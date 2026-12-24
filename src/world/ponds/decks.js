// Ways across the lakes and out onto them, as the laser scan shows them. line: middle of the walking surface, [x, z, height above the sea]; half: half the width between its railings.
// The page stands people on them (Waters.deck in list.js); the landmarks' builders draw them from the same numbers.
export const DECKS = {
  // Blue Heron Lake: the bridge of boulders of 1893, and the wide smooth one in the east of the island
  rustic: { half: 1.95, line: [[-4994.15, 3763.61, 88.8], [-4993.03, 3761.49, 89.1], [-4992.09, 3759.72, 89.63], [-4991.16, 3757.95, 90.1], [-4990.23, 3756.18, 90.45], [-4989.3, 3754.41, 90.63], [-4988.36, 3752.65, 90.69], [-4987.43, 3750.88, 90.65], [-4986.5, 3749.11, 90.45], [-4985.56, 3747.34, 90.13], [-4984.63, 3745.57, 89.77], [-4983.7, 3743.8, 89.41], [-4983.09, 3742.65, 89.31]] },
  roman: { half: 6.45, line: [[-4827.9, 3573.04, 90.33], [-4828.08, 3573.5, 90.4], [-4828.81, 3575.36, 90.62], [-4829.55, 3577.22, 90.78], [-4830.29, 3579.08, 90.9], [-4831.03, 3580.94, 90.96], [-4832.5, 3584.66, 91], [-4833.06, 3586.05, 91]] },
  // McLaren Lodge's side: the plank bridge over the outlet of McBean's pond, without railings
  mcbean: { half: 1.6, water: 71.75, rail: 0, line: [[-4429.76, 3727.61, 72.3], [-4439.75, 3713.12, 72.32]] },
  // Lake Merced: the footbridge between the northern and the eastern arm, the fishing piers, the rowers' gangways, the concrete pier in the south
  merced: { half: 1.12, water: 5.56, rail: 1.14, bent: 5, line: [[-6458.77, 8252.9, 10.0], [-6458.51, 8257.35, 10.02], [-6458.03, 8265.33, 10.12], [-6457.42, 8275.31, 10.17], [-6456.7, 8287.29, 10.14], [-6456.03, 8298.27, 10.05], [-6455.66, 8304.4, 10.03]] },
  pierNorth: { half: 1.0, water: 5.56, rail: 0.9, end: true, line: [[-6625.19, 8152.95, 6.02], [-6626.77, 8154.17, 6.17], [-6632.1, 8158.3, 6.17], [-6646.29, 8140.51, 6.17]] },
  pierWest: { half: 1.0, water: 5.56, rail: 0.88, end: true, line: [[-6905.97, 8382.65, 6.18], [-6893.6, 8375.6, 6.17], [-6882.42, 8394.86, 6.17]] },
  gangway: { half: 0.8, water: 5.56, rail: 1.4, end: true, line: [[-6894.63, 8452.94, 7.22], [-6892.4, 8451.8, 7.17], [-6886.52, 8448.8, 6.93]] },
  rowers: { half: 0.95, water: 5.56, rail: 0.95, end: true, line: [[-6987.1, 8324.8, 7.45], [-6983.5, 8324.9, 7.38], [-6973.7, 8329.9, 6.9], [-6966.78, 8332.5, 6.4], [-6962.81, 8332.99, 6.07], [-6956.36, 8333.79, 5.82], [-6950.5, 8334.49, 5.72]] },
  pierSouth: { half: 1.15, water: 5.56, rail: 1.08, end: 2, gaps: [[-1, 7.1, 9.1]], concrete: true, line: [[-6097.59, 9866.42, 6.25], [-6104.39, 9861.22, 6.25], [-6120.33, 9849.07, 6.25]] },
  southGangway: { half: 0.75, water: 5.56, rail: 1.05, bent: 7, line: [[-6120.2, 9885.1, 7.2], [-6116.7, 9880.2, 7.12], [-6113.1, 9875.4, 6.83], [-6109.6, 9870.5, 6.6], [-6106.1, 9865.6, 6.4], [-6104.6, 9863.4, 6.27]] },
};
// A line moved sideways by d (to the right of its direction), corners mitred.
export function beside(line, d) {
  const n = line.length, dir = i => { const a = line[i], b = line[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  return line.map((p, i) => { const a = dir(Math.max(0, i - 1)), b = dir(Math.min(n - 2, i)), mx = -(a[1] + b[1]), mz = a[0] + b[0], k = 2 * d / Math.max(0.6, mx * mx + mz * mz); return [p[0] + mx * k, p[1] + mz * k, p[2]]; });
}
// Where the railings of a deck run: lists of points, one for every stretch without a gap. end: true closes the far end, 2 both; gaps: [side (-1 left, 1 right), from, to] in metres along the line.
export function rails(D) {
  const out = [], sides = [-1, 1].map(o => beside(D.line, o * (D.half + 0.05)));
  sides.forEach((P, k) => { const G = (D.gaps ?? []).filter(g => g[0] === (k ? 1 : -1)); let run = [P[0]], s = 0; for (let i = 0; i + 1 < P.length; i++) { const l = Math.hypot(D.line[i + 1][0] - D.line[i][0], D.line[i + 1][1] - D.line[i][1]), at = q => P[i].map((v, j) => v + (P[i + 1][j] - v) * (q - s) / l); for (const [, a, b] of G) { if (a > s && a <= s + l) { run.push(at(a)); out.push(run); run = null; } if (b > s && b <= s + l) run = [at(b)]; } run?.push(P[i + 1]); s += l; } if (run?.length > 1) out.push(run); });
  if (D.end) out.push([sides[0].at(-1), sides[1].at(-1)]); if (D.end === 2) out.push([sides[0][0], sides[1][0]]); return out;
}
// The same as thin walls for solids.js.
export const railings = (name, thick = 0.12) => { const out = [], wall = (a, b, y) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = -(b[1] - a[1]) / l * thick / 2, z = (b[0] - a[0]) / l * thick / 2; out.push({ p: [[a[0] + x, a[1] + z], [b[0] + x, b[1] + z], [b[0] - x, b[1] - z], [a[0] - x, a[1] - z]], top: y + 1 }); }; for (const r of rails(DECKS[name])) for (let i = 0; i + 1 < r.length; i++) wall(r[i], r[i + 1], Math.max(r[i][2], r[i + 1][2])); return out; };
// Everything a deck covers, as an outline for a click.
export const outline = name => { const D = DECKS[name]; return [...beside(D.line, D.half), ...beside(D.line, -D.half).reverse()].map(([x, z]) => [x, z]); };

const all = Object.values(DECKS).map(D => { const b = [1e9, 1e9, -1e9, -1e9]; for (const [x, z] of D.line) { b[0] = Math.min(b[0], x - D.half); b[1] = Math.min(b[1], z - D.half); b[2] = Math.max(b[2], x + D.half); b[3] = Math.max(b[3], z + D.half); } return { ...D, b }; });
// Height of the deck that covers a place, or null.
export function deckAt(x, z, more = 0.12) {
  for (const { b, line, half } of all) { if (x < b[0] || x > b[2] || z < b[1] || z > b[3]) continue; let best = half + more, y = null;
    const n = line.length - 1, share = i => { const p = line[i], q = line[i + 1], dx = q[0] - p[0], dz = q[1] - p[1]; return ((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz); };
    for (let i = 0; i < n; i++) { const t = share(i); if (t < 0 && (!i || share(i - 1) < 1) || t > 1 && (i === n - 1 || share(i + 1) > 0)) continue; const p = line[i], q = line[i + 1], k = Math.max(0, Math.min(1, t)), d = Math.hypot(x - p[0] - (q[0] - p[0]) * k, z - p[1] - (q[1] - p[1]) * k); if (d < best) { best = d; y = p[2] + (q[2] - p[2]) * k; } } // beyond one piece only in the wedge at a bend
    if (y != null) return y; }
  return null;
}
