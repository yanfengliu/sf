// Stockton Street plaza. Metres relative to the mapped centre of the fountain.
// u runs downhill towards Stockton and v towards Post. y is above sea level.
export const TURN = 0.1641133;
const c = Math.cos(TURN), s = Math.sin(TURN);
export const world = (u, v) => [1107.3 + u * c + v * s, 1393.4 - u * s + v * c];
export const plaza = 26.94, SAN_FRANCISCO_FOUNTAIN = 27.08;
export const top = 3.59, foot = 6.53, north = -4.68, south = 4.22;
export const flights = [
  { a: north, b: 0, centre: -3.51, y: 24.92, n: 12 },
  { a: 0, b: south, centre: 3.36, y: 24.63, n: 13 },
];
const step = (f, i) => top + (foot - top) * i / (f.n - 1);
export const height = (f, i) => plaza + (f.y - plaza) * i / f.n;
export const run = f => Array.from({ length: f.n }, (_, i) => [step(f, i), height(f, i)]);
export const rect = (a, b, x, z) => [[a, b], [x, b], [x, z], [a, z]];
export const ring = a => a.map(p => world(...p));
const pave = { stone: 'granite', colour: '#8c938e', turn: -9.403, size: [0.92, 0.46], vary: 0.18, joint: 0.006 };
const edge = { stone: 'granite', colour: '#868984', size: 0 };
const area = (name, points, y, stone = pave) => ({ name: 'Stockton Street plaza, ' + name, ring: ring(points), y, clip: true, pave: stone, edge });
const tread = { ...pave, colour: '#a6a6a0', size: [0.92, 0.32] };
// The upper terrace is on the roof of the low part of the building.
// The steps run from its edge to the existing walk along Stockton.
// A low fan between the lowest risers and the street walk. Keep both
// ends level with the original walk and blend the outside edge into it.
const toe = rect(foot, -6.35, 9.1, 6.55), approach = ring([toe[3], toe[2], toe[1], toe[0]]);
// The narrow lane past the hotel crosses the edge of the buried roof.
// The first three metres blend into the public walk north of the terrace.
export const west = [[-14.8, 26.73], [-11.42, 27.07], [-10.92, 27.07], [-9.75, plaza]];
function lane([b, y], [d, h]) {
  const P = rect(-27.53, b, -23.34, d);
  return area('west lane', P, P.map(([u, v]) => [...world(u, v), v === b ? y : h]));
}
export const areas = [
  { ...area('foot of the stair', toe, toe.map(([u, v]) => [...world(u, v), 24.80 - v * 0.041])),
    melt: { line: approach, wide: 2.17 } },
  area('terrace', [[-27.53, -9.75], [-23.34, -9.75], [-23.34, north], [top, north], [top, south], [-27.53, south]], plaza),
  { ...lane(west[0], west[1]), melt: { line: ring([[-27.53, west[0][0]], [-23.34, west[0][0]]]), wide: 0.85 } },
  lane(west[1], west[2]), lane(west[2], west[3]),
  ...flights.flatMap(f => run(f).slice(1).reverse().map(([u], i) => area('step', rect(top, f.a, u, f.b), height(f, f.n - i - 1), tread))),
];
export const drops = [{ ring: ring(rect(-27.1, north, foot + 0.25, south)), what: ['steps', 'paths', 'rails'] }];
