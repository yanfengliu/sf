// Sidewalks that are paved the same along a whole street, through every region it crosses. Regions lay their own squares on top (regions/<region>/ground.js).
//   line: the middle between the lot lines on both sides; half: from there to the lot line. Only sidewalks take the paving, not the roadway, islands or lots.
const WAYS = [
  // Market Street was rebuilt in the 1970s, over the new subway: red brick in herringbone from the Embarcadero to Octavia. The lots leave 120 feet between them.
  { name: 'Market Street', half: 18.35, line: [[-315.6, 3283.0], [9.8, 2955.0], [221.1, 2742.0], [474.8, 2486.6], [714.1, 2245.1], [925.3, 2032.1], [1277.7, 1677.3], [1488.9, 1464.2], [1657.9, 1293.9], [1862.2, 1088.0], [1939.7, 1010.0], [1982.1, 967.5], [2024.7, 925.2], [2081.2, 868.6], [2177.0, 772.1]], pave: { stone: 'brick', bond: 'herringbone', colour: '#8a6b60', other: '#73564d', share: 0.4, vary: 0.34, grout: '#6b625a' } },
];
const side = (l, w) => l.map((p, i) => { const a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0] - (b[1] - a[1]) / d * w, p[1] + (b[0] - a[0]) / d * w]; });
export const STREETS = { region: 'streets', value: { areas: WAYS.map(w => ({ name: w.name, only: 'walk', ring: [...side(w.line, w.half), ...side(w.line, -w.half).reverse()], pave: w.pave })) } };
