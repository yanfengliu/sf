// The ways down into the stations of BART and Muni along Market Street: where each lies and how large it is, for the ground (ground.js), the models (kit.js), the list of buildings (entries.js) and everybody who has to keep people out of the holes (HOLES).
// Measured in the laser points of 2023: axis, first step, parapet, end and slope fitted to 23 open flights (a few centimetres), and six of the new roofs. Under a roof the laser sees nothing: there the flight follows from the roof as at the open ones. Names: exit numbers of the stations.
// Own axes of an entrance: 0 is the middle of the first step, u runs down the stairs, v to the right hand of somebody walking down, both in metres.
const RAD = Math.PI / 180;
// name, x, z, direction of u (degrees from east, clockwise), height of the street there, its climb along u and along v, half the outside width, outer end, where the parapet begins before the first step, height of the parapet, moving stairs on the left, length of the glass house (0: open)
const T = (kind, rows) => rows.map(([name, x, z, turn, y, along, across, half, end, front, high, moving, roof = 0]) => ({ name, x, z, turn, y, along, across, half, end, front, high, moving: !!moving, roof, kind: roof ? 'glass' : kind }));
export const STATIONS = {
  // bronze bars on a round kerb
  embarcadero: T('bars', [
    ['A3', 1914.42, 1019.03, 315, 4.02, -0.0039, -0.0134, 2.15, 10.2, 2.0, 1.19, 1], ['B3', 1930.96, 1035.03, 315, 3.90, -0.0037, 0.0071, 2.15, 10.6, 2.0, 1.2, 1], ['B2', 2014.15, 951.1, 315, 3.55, -0.0034, 0.0082, 2.15, 9.78, 2.0, 1.16, 1],
    ['A1', 2076.07, 856.15, 135, 3.26, -0.0019, 0.0018, 2.15, 10.87, 2.25, 1.21, 1], ['B1', 2092.24, 872.39, 135, 3.28, 0.0004, -0.0072, 2.15, 10.6, 2.25, 1.2, 1], ['A2', 1988.02, 944.17, 135, 3.63, 0.0051, 0.0099, 2.15, 7.2, 2.4, 0.2, 1, 14.4],
  ]),
  // slabs of dark granite with a square end, cream tiles inside
  montgomery: T('square', [
    ['A2', 1571.47, 1357.79, 169, 10.25, 0.0363, 0.0144, 1.85, 6.51, 3.7, 1.34, 0], ['B2', 1634.92, 1333.33, 315, 9.18, -0.0187, 0.0119, 2.15, 7.79, 3.5, 1.29, 1], ['A3', 1665.18, 1270.41, 135, 7.94, 0.02, 0.0144, 2.12, 8.1, 2.5, 1.26, 1],
    ['A4', 1667.72, 1211.26, 80, 7.36, 0.0006, 0.0273, 1.8, 8.1, 2.5, 1.04, 1], ['B3', 1681.35, 1286.47, 135, 7.97, 0.0181, -0.0136, 2.15, 8.05, 2.5, 1.28, 0], ['B1', 1537.21, 1432.33, 315, 11.23, -0.0185, 0.0054, 2.15, 8.1, 2.4, 0.2, 1, 15.3],
  ]),
  powell: T('square', [
    ['B3', 1176.66, 1795.26, 135, 12.09, -0.0058, -0.0055, 2.12, 8.09, 4.75, 1.17, 1], ['A4', 1238.11, 1700.86, 135, 12.80, -0.0052, 0.0172, 2.12, 8.02, 3.4, 1.24, 1], ['B4', 1254.34, 1716.95, 135, 12.75, -0.0064, -0.0144, 2.15, 8.04, 2.75, 1.19, 1],
    ['B1', 1007.34, 1965.9, 315, 11.07, -0.0114, 0.0067, 2.15, 7.98, 2.5, 0.2, 1, 15.3], ['B2', 1079.76, 1893.8, 135, 11.27, -0.0083, -0.0092, 2.15, 8.1, 2.4, 0.2, 1, 15.3], ['A2', 1161.5, 1777.35, 135, 12.33, -0.0124, 0.0195, 2.15, 10.1, 2.4, 0.2, 1, 17.3],
  ]),
  // the same slabs, the end a half circle
  civic: T('round', [
    ['A2', 447.1, 2497.78, 315, 16.33, -0.0112, -0.0151, 2.2, 10.11, 3.1, 1.14, 0], ['B3', 542.83, 2434.33, 315, 14.89, -0.0132, 0.0098, 2.2, 10.18, 2.4, 0.2, 0, 17.3], ['A4', 599.48, 2344.28, 135, 13.59, 0.0132, 0.0163, 2.15, 10.1, 2.4, 0.2, 1, 17.3],
    ['B2', 463.67, 2514.92, 315, 16.38, -0.0123, 0.0079, 2.15, 8.1, 2.4, 0.2, 1, 15.3], ['B4', 617.64, 2359.94, 135, 13.52, 0.0138, -0.0059, 2.15, 10.1, 2.4, 0.2, 1, 17.3],
  ]),
  vanness: T('round', [['NW', 12.48, 2933.36, 315, 16.74, 0.004, -0.0341, 2.15, 9.2, 3.5, 1.26, 1], ['SW', 17.93, 2965.83, 315, 16.48, 0.0013, 0.0084, 2.15, 9.09, 3.6, 1.17, 0], ['SE', 72.89, 2910.46, 135, 16.6, 0.0008, -0.005, 2.15, 9.15, 3.5, 1.18, 1]]),
  church: T('round', [['S', -831.23, 3821.85, 135, 31.48, 0.0403, 0.0064, 1.8, 7.89, 2.75, 1.11, 0], ['N', -830.22, 3782.78, 135, 30.49, 0.0303, -0.0064, 1.8, 6.69, 3.75, 1.18, 0]]),
  castro: T('round', [['NE', -1388.6, 4318.36, 152.5, 48.17, 0.074, 0.016, 1.85, 7.19, 3.1, 1.29, 0]]),
};
// The glass lifts on the sidewalk: middle, height of the street, its climb to the north-east and to the south-east. All 2.45 m square and 4.15 m high, square to Market Street.
export const LIFTS = { embarcadero: [2009.64, 923.18, 3.48, -0.0022, -0.0129], montgomery: [1679.4, 1256.0, 7.51, -0.0244, -0.0136], powell: [1170.18, 1769.31, 12.43, 0.0098, -0.0285], civic: [530.23, 2414.09, 14.88, -0.0133, -0.0154] };

export const WALL = 0.36, SLOPE = 0.577; // thickness of the parapets; all flights fall at 30 degrees
export const place = e => { const a = e.turn * RAD, c = Math.cos(a), s = Math.sin(a); return (u, v) => [+(e.x + u * c - v * s).toFixed(3), +(e.z + u * s + v * c).toFixed(3)]; };
export const street = (e, u, v) => e.y + u * e.along + v * e.across; // the sidewalk
export const round = e => e.kind === 'bars' || e.kind === 'round';
export const box = (u0, v0, u1, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
// Outline of what is d inside the outer face, from u0 on: square or with a half circle at the end. In own axes.
export function outline(e, d, u0, n = 12) {
  const w = e.half - d, end = e.end - d; if (!round(e)) return [[u0, -w], [end, -w], [end, w], [u0, w]];
  return [[u0, -w], ...Array.from({ length: n + 1 }, (_, i) => { const a = (i / n - 0.5) * Math.PI, m = e.end - e.half; return [m + w * Math.cos(a), w * Math.sin(a)]; }), [u0, w]];
}
export const lay = (e, P) => { const at = place(e); return P.map(([u, v]) => at(u, v)); };
export const ALL = Object.entries(STATIONS).flatMap(([station, L]) => L.map(e => ({ station, ...e })));
// What nobody walks through: the flight with its parapet, and the two parapets beside the landing before it. People may come up and go down between them at u = 0.
export const barred = e => [lay(e, outline(e, 0, 0.25, 8)), ...[-1, 1].map(s => lay(e, box(-e.front, s > 0 ? e.half - WALL : -e.half, 0.25, s > 0 ? e.half : WALL - e.half)))];
// For everybody who has to know of the holes: outline with the parapet, and the place before the first step where people come up and go down (x, z, height, direction in which one walks down).
export const HOLES = ALL.map(e => ({ station: e.station, name: e.name, ring: lay(e, outline(e, 0, 0, 8)), top: [...place(e)(-0.6, 0), +street(e, -0.6, 0).toFixed(2), e.turn] }));
export const liftBox = ([x, z]) => { const h = 1.23, k = Math.SQRT1_2; return [[-h, -h], [h, -h], [h, h], [-h, h]].map(([u, v]) => [+(x + (u + v) * k).toFixed(3), +(z + (v - u) * k).toFixed(3)]); };
// Circles in which nothing of the street's own furniture stands (things.js): over the flights, before them and at the lifts. Trees of the city's list that would stand in a hole or in the way before it: [station, name, u, v].
export const CLEAR = [...ALL.flatMap(e => { const under = e.kind === 'glass', a = under ? -5 : -e.front - 0.4, b = under ? e.roof - 5.4 : e.end - 0.5, n = Math.ceil((b - a) / 1.5); return Array.from({ length: n + 1 }, (_, i) => ({ at: place(e)(a + (b - a) * i / n, 0), r: under ? 3.3 : 2.4 })); }), ...Object.values(LIFTS).map(([x, z]) => ({ at: [x, z], r: 2.1 }))];
export const NOTREES = [['embarcadero', 'B2', -2.6, 0.5], ['embarcadero', 'B1', -3.6, -0.8], ['montgomery', 'B1', 1.9, 2.3], ['church', 'N', 6.4, -1], ['church', 'N', -3.4, -0.9]].map(([s, n, u, v]) => [...place(STATIONS[s].find(e => e.name === n))(u, v), 1]);
