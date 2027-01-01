// Ground laid out by hand in the Civic Center: the square in front of City Hall, its lawns, moats and forecourts. Format: regions/README.md.
// Outlines from the aerial pictures of May 2022 and the city's survey of its parks, heights from the laser points of 2023 (notes.md).
import { yards } from './alamo.ground.js';
const G = -9.46, A = 0.16511, C = Math.cos(A), S = Math.sin(A);
// The axes of City Hall: u to Polk Street and the square, v to Grove Street, 0 under the lantern.
const V = (u, v, y) => { const p = [+(43.389 + u * C + v * S).toFixed(3), +(2465.57 - u * S + v * C).toFixed(3)]; return y === undefined ? p : [...p, y]; };
const lay = P => P.map(p => V(...p)), box = (u0, v0, u1, v1) => lay([[u0, v0], [u1, v0], [u1, v1], [u0, v1]]), disc = (u, v, r, n = 28) => lay(Array.from({ length: n }, (_, i) => [u + r * Math.cos(i / n * 2 * Math.PI), v + r * Math.sin(i / n * 2 * Math.PI)]));

const walk = { stone: 'concrete', colour: '#8f887e', size: [1.52, 1.52], turn: G }, drive = { stone: 'concrete', colour: '#86817a', size: [3, 3], turn: G, vary: 0.3 }, band = { stone: 'concrete', colour: '#aea89c', size: [0.76, 1.9], turn: G }, across = { ...band, turn: G + 90 };
const paver = { stone: 'cobble', colour: '#5d5851', other: '#6a645c', share: 0.4, size: [0.21, 0.14], joint: 0.01, turn: G, bands: { every: 4.88, wide: 0.3, colour: '#8d877d' } }, court = { stone: 'gravel', colour: '#978a74' }, turf = 'lawn', bed = { stone: 'mulch', colour: '#40332a' }, cover = { stone: 'mulch', colour: '#4b4a30' }, soft = { stone: 'rubber', colour: '#53655a', size: 0 }, blue = { stone: 'rubber', colour: '#4d83a6', size: 0 }, deep = { stone: 'rubber', colour: '#2c6d96', size: 0 };
const granite = { stone: 'granite', colour: '#a29e95', size: [1.4, 0.55], bond: 'running' }, plain = { stone: 'concrete', colour: '#8d8880', size: [3, 1.2] };

// a path of even width along a line
const way = (P, w) => { const n = P.length, N = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y); return [-y / l * w / 2, x / l * w / 2]; }); return lay([...P.map((p, i) => [p[0] + N[i][0], p[1] + N[i][1]]), ...P.map((p, i) => [p[0] - N[i][0], p[1] - N[i][1]]).reverse()]); };
const round = (u, v, r, a0, a1, n = 16) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [u + r * Math.cos(a), v + r * Math.sin(a)]; });

// ---- the square, 124 by 178 m between Polk, McAllister, Larkin and Grove
const square = [
  { name: 'square', pave: walk, ring: lay([[88.9, -89.9], [196.7, -89.9], [204.7, -81.6], [204.4, 79.4], [197.1, 87.5], [88.8, 87.5], [82.3, 80.9], [82.2, -83.3]]) },
  { name: 'axis, pavers', pave: paver, ring: box(82.6, -21.6, 204.2, 20.9) },
  { name: 'axis, east end', pave: { ...walk, colour: '#9a948a' }, ring: box(189.6, -10.2, 204, 9.7) },
  { name: 'axis, gravel court', pave: court, ring: box(107.3, -7, 180.2, 6.5) },
  ...[-21.6, -10.55, 10.05, 20.9].map(v => ({ name: 'white band along the axis', pave: across, ring: box(82.6, v - 0.38, 203.4, v + 0.38) })),
  ...[106.9, 131.8, 156.1, 180.6].flatMap(u => [[-21.2, -7], [6.5, 20.5]].map(([a, b]) => ({ name: 'white band across', pave: band, ring: box(u - 0.38, a, u + 0.38, b) }))),
  ...[106.9, 180.6].map(u => ({ name: 'white band beside the court', pave: band, ring: box(u - 0.38, -7, u + 0.38, 6.5) })),
  { name: 'lawn north-west', pave: turf, ring: lay([[91.4, -78.1], [113.2, -78.1], [113.2, -68.8], [120.8, -68.8], [120.8, -34.7], [91.4, -34.7]]) },
  { name: 'lawn north', pave: turf, ring: box(126, -65.1, 161.7, -28.8) },
  { name: 'lawn south-west', pave: turf, ring: lay([[91.4, 33.6], [120.9, 33.6], [120.9, 79.2], [98.2, 79.2], [98.2, 76.6], [97.1, 75], [95.4, 74], [93.6, 73.6], [91.4, 73.6]]) },
  { name: 'lawn south', pave: turf, ring: box(126.1, 28.1, 161.9, 63.7) }, { name: 'lawn, last strip', pave: turf, ring: box(126.1, 67.2, 162.2, 79.1) },
  { name: 'trees north-east', pave: bed, ring: box(167.6, -78.3, 175.9, -71.5) }, { name: 'trees north-east', pave: bed, ring: box(178.6, -78.3, 190.8, -71.5) },
  // north playground: planted edge, green floor, a blue ring round the carousel, a blue disc under the net
  { name: 'north playground, planting', pave: cover, ring: box(165.9, -65.7, 188.9, -28.1) }, { name: 'north playground', pave: soft, ring: lay([[169.4, -62.6], [175.6, -62.6], [175.6, -64.9], [185.8, -64.9], [186.4, -30.6], [174.8, -30.4], [174.6, -28.8], [170, -31.2]]) },
  { name: 'north playground, ring', pave: blue, ring: disc(172.4, -57.7, 6, 40) }, { name: 'north playground, inside the ring', pave: soft, ring: disc(172.4, -57.7, 4.9, 36) }, { name: 'north playground, disc', pave: blue, ring: disc(170.7, -58.3, 2.3) }, { name: 'north playground, under the net', pave: deep, ring: disc(176.5, -45.9, 5, 36) },
  // south playground: a blue way round the funnel of nets and the climbing domes
  { name: 'south playground, planting', pave: cover, ring: box(165.9, 27.6, 189.1, 64.6) }, { name: 'south playground', pave: soft, ring: lay([[169.6, 31.4], [175.2, 28.6], [186.4, 28.6], [186.6, 63.4], [176.2, 63.8], [175.8, 61.2], [170, 60.6]]) },
  { name: 'south playground, way', pave: blue, ring: way([...round(176.5, 37.2, 7.1, 118, 360, 26), [184.6, 41], [185.3, 45.5], [183.6, 49.2], [180, 50.2], [176.8, 48.4], [174.6, 45.6], [171.4, 43.6]], 1) },
  { name: 'south playground, loop', pave: blue, ring: disc(182.2, 56.4, 4.1, 32) }, { name: 'south playground, inside the loop', pave: soft, ring: disc(182.2, 56.4, 3.1, 28) },
  // the two ways down into the garage under the square
  { name: 'garage, way in', pave: drive, ring: lay([[108.4, -89.4], [118, -85.4], [126, -82.4], [135.6, -81.15], [135.6, -88.2], [122, -88.7]]) },
  { name: 'garage, north ramp', pave: drive, edge: plain, ring: box(135.6, -88.2, 170.3, -81.15), y: [V(135.6, -88.2, 19.18), V(135.6, -81.15, 19.18), V(139, -84.7, 18.94), V(143, -84.7, 18.57), V(156, -84.7, 17.29), V(170.3, -88.2, 15.86), V(170.3, -81.15, 15.86)] },
  { name: 'garage, way out', pave: drive, ring: lay([[196.5, -38], [203.7, -38], [204.2, -27.4], [199.4, -29.8]]) },
  { name: 'garage, east ramp', pave: drive, edge: plain, ring: box(196.5, -70.5, 203.7, -38), y: [V(196.5, -38, 18.5), V(203.7, -38, 18.5), V(200, -42, 18.21), V(200, -54, 17.04), V(196.5, -70.5, 15.42), V(203.7, -70.5, 15.42)] },
];

// ---- City Hall: lawns behind hedges, a dry moat round the basement, a carriage drive on the north side, a forecourt on the south side
const outerW = [[-39.4, -82.2], [-39, -79], [-37.3, -76.3], [-34.7, -73.3], [-31.3, -70.7], [-28, -69], [-24.1, -67.5]], outerE = [[24.1, -67.4], [27.3, -68.7], [31.3, -71], [35.3, -74.7], [38, -78], [39.7, -82.2]];
const islandW = [[-33.2, -82.1], [-7.7, -82.1], [-4.9, -81.2], [-4, -79.6], [-4, -74.4], [-6.3, -72], [-20.7, -72.1], [-24.7, -73.3], [-28, -75.3], [-30.7, -77.7], [-32.3, -80]], islandE = [[33.7, -82.1], [32, -79.2], [29.3, -76.3], [25.3, -73.7], [20.7, -72.1], [6.3, -72], [4.1, -74.4], [4, -79.6], [4.9, -81.2], [7.7, -82.1]];
const planter = s => [[4, 82.2], [4, 75], [5, 73.3], [6.8, 72.1], [11.9, 72.1], [14, 73.1], [15.3, 75], [15.9, 78], [15.9, 82.2]].map(([u, v]) => [s * u, v]);
const moat = s => [[13.3, 45.75], [47.2, 45.75], [47.2, 48.3], [58.8, 48.3], [61.2, 45.9], [62.6, 43.4], [66.4, 40.4], [66.4, 24.2], [62, 24.2], [62, 38], [13.3, 38]].map(([v, u]) => [u, s * v]);
const hall = [
  { name: 'City Hall, lawn north-west', pave: turf, edge: granite, ring: lay([[-57.2, -13.6], [-57.2, -75], [-48.2, -82.2], ...outerW, [-24.1, -66.4], [-38, -66.4], [-38, -13.6]]), y: [V(-57.2, -14, 20.3), V(-57.2, -40, 20.5), V(-57, -74, 21.1), V(-48.2, -82, 21.15), V(-40, -81, 21.2), V(-37, -73, 21.2), V(-28, -68, 21.05), V(-46, -62, 21.2), V(-46, -38, 21.25), V(-46, -14, 21.15)] },
  { name: 'City Hall, lawn south-west', pave: turf, edge: granite, ring: lay([[-57.2, 13.6], [-38, 13.6], [-38, 66.4], [-22.4, 66.4], [-22.4, 81.4], [-47.2, 81.4], [-57.2, 75]]), y: [V(-57.2, 14, 19.98), V(-57.2, 40, 19.55), V(-57, 74, 19.15), V(-47, 81, 18.98), V(-24, 81, 18.92), V(-24, 68, 19.95), V(-38, 68, 20.05), V(-46, 62, 20.1), V(-46, 38, 20.45), V(-46, 14, 20.6)] },
  { name: 'City Hall, lawn north-east', pave: turf, edge: granite, ring: lay([[54, -13.6], [38, -13.6], [38, -66.4], [24.1, -66.4], ...outerE, [48.8, -82.2], [54, -77.7]]), y: [V(54, -14, 19.62), V(54, -40, 19.76), V(54, -76, 20.05), V(48.5, -82, 20.25), V(40.5, -81, 20.4), V(37, -73, 20.45), V(28, -68, 20.4), V(46, -60, 20.35), V(46, -38, 20.32), V(46, -14, 20.25)] },
  { name: 'City Hall, lawn south-east', pave: turf, edge: granite, ring: lay([[54, 13.6], [54, 77], [48.6, 82.3], [22.6, 82.3], [22.6, 66.4], [38, 66.4], [38, 13.6]]), y: [V(54, 14, 19.58), V(54, 40, 19.28), V(54, 76, 18.84), V(48, 82, 18.8), V(23, 82, 18.88), V(24, 68, 19.6), V(38, 68, 19.68), V(46, 60, 19.7), V(46, 38, 19.92), V(46, 14, 20.1)] },
  ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => ({ name: 'City Hall, moat', pave: { ...drive, colour: '#7b7770' }, edge: granite, ring: (a * b > 0 ? q => q : q => q.reverse())(lay(moat(b).map(([u, v]) => [a * u, v]))), y: 17.52 })),
  { name: 'City Hall, carriage drive', pave: { ...drive, colour: '#8f8a82' }, edge: granite, ring: lay([...outerW, [-24.1, -58], [24.1, -58], ...outerE]), y: [V(-36, -82, 21.0), V(-35.6, -79, 20.67), V(-34, -76, 20.28), V(-31.5, -73.5, 19.9), V(-28.5, -71.3, 19.5), V(-25, -69.8, 19.1), V(-21, -69, 18.7), V(-16, -68, 18.28), V(-8, -68, 18.2), V(8, -68, 18.2), V(16, -68, 18.26), V(21, -69, 18.54), V(25, -69.8, 18.86), V(28.3, -71.3, 19.04), V(31.3, -73.5, 19.36), V(33.7, -76, 19.56), V(35.6, -79, 19.86), V(36.6, -82, 20.12), V(0, -82, 20.72), V(0, -79.4, 20.2), V(0, -76.5, 19.4), V(0, -74, 18.8), V(0, -71.4, 18.27), V(-20, -60, 18.3), V(20, -60, 18.3)] },
  { name: 'City Hall, bed in the drive', pave: bed, edge: granite, ring: lay(islandW), y: [V(-33, -82, 21.05), V(-28, -76, 20.98), V(-8, -73, 20.72), V(-5, -81, 20.78)] }, { name: 'City Hall, bed in the drive', pave: bed, edge: granite, ring: lay(islandE), y: [V(33, -82, 20.42), V(28, -76, 20.46), V(8, -73, 20.62), V(5, -81, 20.68)] },
  { name: 'City Hall, south forecourt', pave: { ...drive, colour: '#8f8a82' }, edge: granite, ring: lay([[-22.4, 58], [22.6, 58], [22.6, 83], [-22.4, 83]]), y: [V(-22, 58, 18.28), V(22, 58, 18.32), V(-20, 68, 18.32), V(20, 68, 18.34), V(0, 72, 18.42), V(-20, 76, 18.59), V(20, 76, 18.61), V(0, 76, 18.47), V(-20, 83, 18.84), V(20, 83, 18.84), V(0, 83, 18.79)] },
  { name: 'City Hall, planter', pave: turf, edge: granite, ring: lay(planter(-1)), y: 19.03 }, { name: 'City Hall, planter', pave: turf, edge: granite, ring: lay(planter(1)), y: 19.02 },
  { name: 'City Hall, before the east steps', pave: { ...walk, colour: '#99948a' }, edge: granite, ring: box(38, -13.6, 54, 13.6), y: [V(38, -13, 19.6), V(38, 13, 19.6), V(54, -13, 19.6), V(54, 13, 19.58), V(46, 0, 19.62)] },
  { name: 'City Hall, before the west steps', pave: { ...walk, colour: '#99948a' }, edge: granite, ring: box(-57.2, -13.6, -38, 13.6), y: [V(-57, -13, 20.02), V(-57, 13, 20.02), V(-38, -13, 20.08), V(-38, 13, 20.08), V(-48, 0, 20.06)] },
];

// ---- the court between the Opera House and the Veterans Building, and the lawns before their fronts. The middle of the court lies at v = -0.15.
const bend = s => [[-111, 12], [-112.5, 12.2], [-113.9, 12.65], [-115.2, 13.45], [-116.3, 14.75], [-117.1, 16.25], [-117.5, 17.65], [-117.7, 18.6]].map(([u, v]) => [u, s * v - 0.15]), about = (r, a0, a1, n = 24) => round(-143.4, -0.14, r, a0, a1, n);
const dust = { stone: 'gravel', colour: '#9b8d82' }, flags = { stone: 'granite', colour: '#a5a197', size: [1.2, 0.6], bond: 'running', turn: G }, black = { stone: 'granite', colour: '#22282a', size: [0.9, 0.9], turn: G };
const twins = [
  { name: 'War Memorial Court, drive', pave: { ...drive, colour: '#8c867d' }, ring: lay([[-193.4, -27.3], [-134, -27.3], [-131, -19], [-117.7, -18.75], ...bend(-1).reverse().slice(1), ...bend(1), [-131, 19], [-134, 26.6], [-193.4, 26.6]]) },
  { name: 'War Memorial Court, forecourt', pave: { ...walk, colour: '#989288' }, ring: lay([...about(17.9, -38, 38, 12), [-122.4, 8.9], [-118.9, 8.9], [-118.9, 7], [-111, 7], [-111, -7.3], [-118.9, -7.3], [-118.9, -9.2], [-122.4, -9.2]]) },
  ...[-1, 1].map(s => ({ name: 'War Memorial Court, bed', pave: dust, ring: (s > 0 ? q => q : q => q.reverse())(lay([[-126.6, 17.6], [-122.5, 9.3], [-118.9, 9.3], [-118.9, 7.4], [-111, 7.4], [-111, 11.9], [-112.5, 12.1], [-113.9, 12.55], [-115.2, 13.35], [-116.3, 14.65], [-117.1, 16.15], [-117.6, 17.9]].map(([u, v]) => [u, s * v - 0.15]))) })),
  { name: 'War Memorial Court, garden', pave: turf, edge: granite, ring: lay([[-192.4, -16.6], [-145.3, -16.6], [-141.9, -15.8], [-138.8, -14.2], [-135.9, -11.7], [-134, -9.2], [-133.2, -7.3], [-133.2, 7], [-134, 8.9], [-135.9, 11.4], [-138.8, 13.9], [-141.9, 15.5], [-145.3, 16.3], [-192.4, 16.3]]) },
  ...[-1, 1].map(s => ({ name: 'War Memorial Court, path between the trees', pave: dust, ring: (s > 0 ? q => q : q => q.reverse())(lay([[-188.6, 11.3], [-145.4, 11.3], [-141, 10.6], [-140, 12.4], [-145.2, 13.5], [-188.6, 13.5]].map(([u, v]) => [u, s * v - 0.15]))) })),
  { name: 'War Memorial Court, path to Franklin Street', pave: dust, ring: box(-191.4, -13.6, -187.3, 13.3) }, { name: 'War Memorial Court, between the gate posts', pave: { stone: 'gravel', colour: '#756e64', bands: { every: 2.4, wide: 0.42, colour: '#8a4c42' } }, ring: box(-193.4, -4.2, -190.6, 3.9) },
  { name: 'War Memorial Court, head of the steps', pave: { ...walk, colour: '#a19b90', size: [1.5, 1.5] }, ring: lay([[-111, -9.9], [-108.72, -9.9], [-108.72, 7.6], [-111, 7.6]].reverse()), y: [V(-111, -9.9, 20.42), V(-111, 7.6, 20.42), V(-108.72, -9.9, 20.38), V(-108.72, 7.6, 20.38)] },
  { name: 'War Memorial Court, round the pool', pave: flags, ring: lay([...about(10.1, -108, 108, 30), ...about(7.95, 108, -108, 24)]) },
  { name: 'War Memorial Court, island', pave: flags, ring: lay([[-150.6, -3.4], [-148.45, -1.8], [-142.67, -7.28], [-136.6, -4.1], [-135.9, 0], [-136.6, 3.9], [-138.6, 1.5], [-143.98, 6.85], [-150.4, 3.4], [-150.9, 0]]), y: [V(-150.6, -3.4, 19.8), V(-150.6, 0, 19.75), V(-150.4, 3.4, 19.9), V(-147, 0, 19.98), V(-144.6, 0, 20.1), V(-142.7, -7, 20.4), V(-144, 6.6, 20.02), V(-137.8, -3, 20.44), V(-137.8, 0, 20.46), V(-136.4, 3.6, 20.45)] },
  { name: 'War Memorial Court, pool', pave: black, edge: granite, ring: lay([[-136.7, -4.2], ...about(7.95, -31, -155, 20), [-148.45, -1.8], [-142.67, -7.28]].reverse()), y: 19.4 }, { name: 'War Memorial Court, pool', pave: black, edge: granite, ring: lay([[-136.65, 3.85], ...about(7.95, 31, 152, 20), [-143.98, 6.85], [-138.6, 1.5]]), y: 19.4 },
  // before the fronts
  { name: 'Veterans Building, before the doors', pave: flags, ring: lay([[-108.6, -77.6], [-99.7, -78.4], [-99.7, -31.6], [-108.6, -31.4]]) },
  { name: 'Veterans Building, lawn north', pave: turf, edge: granite, ring: lay([[-119, -82.6], [-107.6, -77.8], [-103.2, -77.8], [-100.7, -80.4], [-100.7, -92.4], [-103.2, -95], [-119, -95]]) },
  { name: 'Veterans Building, lawn south', pave: turf, edge: granite, ring: lay([[-108.5, -31.2], [-103.2, -31.2], [-100.7, -28.4], [-100.7, -14.3], [-103.2, -11.8], [-110.4, -11.8], [-113.6, -12.4], [-116, -14.4], [-117.2, -17.6], [-117.2, -22.5], [-112.6, -28.6]]) }, { name: 'Veterans Building, bed', pave: dust, ring: lay([[-111.5, -28.4], [-109.7, -28.4], [-109.7, -18.9], [-117, -18.9], [-117, -22.5]]) },
  { name: 'Opera House, lawn north', pave: turf, edge: granite, ring: lay([[-110.6, 10.5], [-103.2, 10.5], [-100.7, 13], [-100.7, 27.5], [-103.4, 30.2], [-106.6, 30.4], [-108.2, 27.5], [-109.5, 24], [-110.4, 20], [-110.75, 16]]) }, { name: 'Opera House, behind the low wall', pave: turf, ring: lay([[-110.9, 12.6], [-110.75, 16], [-110.4, 20], [-109.5, 24], [-108.2, 27.5], [-106.8, 30.2], [-111.5, 27.6], [-117.2, 22], [-117.2, 17.6], [-116, 14.4], [-113.6, 12.8]]) },
  { name: 'Opera House, lawn south', pave: turf, edge: granite, ring: lay([[-119, 81.8], [-107.4, 77.6], [-103.2, 77.6], [-100.7, 80.2], [-100.7, 90.6], [-103.4, 93.3], [-130, 93.3], [-130, 87.6], [-119, 87.6]]) },
];

// ---- round the Asian Art Museum: the forecourt on Larkin Street with its steps and ramps, lawns behind low walls, the platform and the terrace on Fulton Street, the sunken yard at the back.
const slab = { stone: 'concrete', colour: '#9b958b', size: [1.8, 1.8], turn: G }, terrace = { stone: 'concrete', colour: '#a39d93', size: [1.5, 1.5], turn: G }, MU = 'Asian Art Museum, ', middle = -65.35;
const asian = [
  { name: 'Fulton Street, walk before the museum', pave: walk, ring: box(236, -31.3, 351.8, -19.8), y: [V(237, -31, 18.75), V(250, -31, 18.61), V(265, -31, 18.38), V(280, -31, 18.14), V(295, -31, 17.9), V(310, -31, 17.6), V(325, -31, 17.31), V(340, -31, 17.01), V(351, -31, 16.79), V(237, -25, 18.68), V(250, -25, 18.5), V(265, -25, 18.3), V(280, -25, 18.1), V(295, -25, 17.78), V(310, -25, 17.49), V(325, -25, 17.18), V(340, -25, 16.89), V(351, -25, 16.7), V(237, -20.5, 18.63), V(250, -20.5, 18.42), V(265, -20.5, 18.19), V(280, -20.5, 17.97), V(295, -20.5, 17.69), V(310, -20.5, 17.41), V(325, -20.5, 17.14), V(340, -20.5, 16.86), V(351, -20.5, 16.6)] },
  { name: MU + 'yard', pave: drive, edge: plain, ring: lay([[309.2, -95], [339.4, -95], [339.4, -88], [353, -88], [353, -77], [309.2, -77]]), y: [V(309.2, -95, 15.5), V(309.2, -77, 15.2), V(325, -86, 15.35), V(339.4, -88, 15.62), V(339.4, -77, 15.66), V(345, -82, 16.3), V(353, -88, 16.95), V(353, -77, 16.95)] },
  { name: MU + 'forecourt', pave: slab, edge: granite, ring: box(234.2, -79.2, 247.4, -51.5), y: [V(234.2, -79, 18.96), V(234.2, -52, 18.97), V(239, middle, 19), V(243.7, -79, 19.04), V(243.7, -52, 19.04), V(247.4, middle, 19.05)] },
  { name: MU + 'north way in', pave: slab, edge: granite, ring: box(233.8, -81.6, 243.7, -79.2), y: [V(233.8, -81.6, 18.56), V(233.8, -79.2, 18.57), V(243.7, -81.6, 19.02), V(243.7, -79.2, 19.03)] }, { name: MU + 'south way in', pave: slab, edge: granite, ring: box(233.8, -51.5, 243.7, -49.6), y: [V(233.8, -51.5, 18.7), V(233.8, -49.6, 18.72), V(243.7, -51.5, 19.03), V(243.7, -49.6, 19.03)] },
  { name: MU + 'foot of the north ramp', pave: slab, edge: granite, ring: box(243.7, -81.6, 247.4, -79.4), y: [V(243.7, -81.6, 19.03), V(243.7, -79.4, 19.04), V(247.4, -81.6, 19.2), V(247.4, -79.4, 19.2)] }, { name: MU + 'foot of the south ramp', pave: slab, edge: granite, ring: box(243.7, -51.3, 247.4, -49.6), y: [V(243.7, -51.3, 19.03), V(243.7, -49.6, 19.04), V(247.4, -51.3, 19.17), V(247.4, -49.6, 19.17)] },
  { name: MU + 'north ramp', pave: slab, edge: granite, ring: box(245.8, -79.4, 247.4, -74), y: [V(245.8, -79.4, 19.2), V(247.4, -79.4, 19.2), V(245.8, -74, 19.7), V(247.4, -74, 19.7)] }, { name: MU + 'south ramp', pave: slab, edge: granite, ring: box(245.8, -56.7, 247.4, -51.3), y: [V(245.8, -56.7, 19.7), V(247.4, -56.7, 19.7), V(245.8, -51.3, 19.17), V(247.4, -51.3, 19.17)] },
  { name: MU + 'before the doors', pave: terrace, edge: granite, ring: box(245.6, -74, 247.8, -56.7), y: 19.71 },
  { name: MU + 'north lawn', pave: turf, edge: granite, ring: box(234.1, -93.8, 243.3, -81.6), y: 19 }, { name: MU + 'behind the north hedge', pave: drive, edge: plain, ring: box(243.3, -93.8, 247.4, -81.6), y: 18.34 },
  { name: MU + 'south lawn', pave: turf, edge: granite, ring: box(234.1, -49.6, 241, -31.4), y: 19.02 }, { name: MU + 'south hedges', pave: cover, edge: granite, ring: lay([[241, -49.6], [244.3, -49.6], [244.3, -34.4], [285, -34.4], [285, -31.4], [241, -31.4]]), y: 19.05 },
  { name: MU + 'platform', pave: slab, edge: granite, ring: lay([[244.3, -49.6], [247.4, -49.6], [247.4, -36.7], [303, -36.7], [303, -31.4], [300.3, -31.4], [300.3, -32.3], [287, -32.3], [287, -31.4], [285, -31.4], [285, -34.4], [244.3, -34.4]]), y: 19.06 },
  { name: MU + 'before the south door', pave: terrace, edge: granite, ring: box(289, -36.9, 298.4, -35), y: 19.57 },
  { name: MU + 'terrace', pave: terrace, edge: granite, ring: lay([[303, -37], [340.2, -37], [340.2, -50], [352.1, -50], [352.1, -32.5], [303, -32.5]]), y: 19.97 }, { name: MU + 'garden on the corner', pave: cover, ring: box(341.6, -49.8, 351.9, -38.4), y: 20 },
  { name: MU + 'trough', pave: bed, edge: slab, ring: lay([[303, -32.5], [352.1, -32.5], [352.1, -50], [353.3, -50], [353.3, -31.3], [303, -31.3]]), y: 18.45 },
];

export default {
  areas: [...square, ...hall, ...twins, ...asian],
  yards,
  walls: [
    { line: lay([[234.35, -93.7], [234.35, -81.7]]), top: 19.06, thick: 0.46, pave: granite, cap: { high: 0.1, out: 0.04 } }, { line: lay([[234.35, -49.5], [234.35, -31.65], [284.9, -31.65]]), top: 19.09, thick: 0.46, pave: granite, cap: { high: 0.1, out: 0.04 } },
    { line: lay([[303.1, -31.42], [353.2, -31.42], [353.2, -49.9]]), top: 18.56, thick: 0.24, pave: slab },
  ],
  steps: [
    { line: lay([[-107.98, -1.15], [-108.72, -1.15]]), wide: 17.4, foot: 20.155, head: 20.38, n: 2, stone: 'granite' },
    { line: lay([[233.45, middle], [234.2, middle]]), wide: 19.8, head: 18.97, n: 2, stone: 'granite' }, { line: lay([[243.7, middle], [245.6, middle]]), wide: 17.3, foot: 19.05, head: 19.71, n: 5, stone: 'granite' },
    { line: lay([[293.65, -29], [293.65, -32.3]]), wide: 13.3, head: 19.06, n: 8, stone: 'granite' }, { line: lay([[293.67, -34], [293.67, -35]]), wide: 9.4, foot: 19.06, head: 19.57, n: 3, stone: 'granite' }, { line: lay([[301.2, -35.65], [303, -35.65]]), wide: 2.1, foot: 19.06, head: 19.97, n: 6, stone: 'granite' },
  ],
  drop: [
    { ring: lay([[88.9, -89], [196.7, -89], [203.8, -81.6], [203.6, 79.4], [197.1, 86.6], [88.8, 86.6], [83.2, 80.9], [83.2, -83.3]]), what: ['steps', 'paths', 'lots', 'pits', 'drives'] },
    { ring: lay([[-57.2, -83], [54, -83], [54, 83], [-57.2, 83]]), what: ['steps', 'paths', 'lots', 'pits', 'drives'] },
    { ring: lay([[-193.2, -27], [-117, -27], [-119, -95], [-101, -95], [-101, 93], [-130, 93], [-117, 27], [-193.2, 26.4]]), what: ['steps', 'paths', 'lots', 'pits', 'drives'] },
    { ring: lay([[233.4, -95], [353.4, -95], [353.4, -28.8], [233.4, -28.8]]), what: ['steps', 'paths', 'lots', 'pits', 'drives'] },
    { ring: lay([[236, -28.8], [352, -28.8], [352, -19.8], [236, -19.8]]), what: ['steps', 'paths', 'lots', 'drives'] },
  ],
};
