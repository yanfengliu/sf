// Courts and grounds measured by hand in the aerial photograph, where the open map has only some of them. They win over what the map says inside `clear`.
// Entries look like those of the data set `nature`: { kind, what, surface, shape: [[ring]] }; col = light thrown back, where the photograph is too hazy to say. fence: { ring | line, high, gate: [x, z] } = a cage of wire mesh.
const at = (x, z, turn, l, w) => { const t = turn * Math.PI / 180, dx = Math.cos(t), dz = Math.sin(t); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [x + dx * u * l / 2 - dz * v * w / 2, z + dz * u * l / 2 + dx * v * w / 2]); };
const court = (what, x, z, turn, l, w, col) => ({ kind: 'pitch', what, surface: 'acrylic', shape: [[at(x, z, turn, l, w)]], open: true, col });
const GRID = -9.403, UP = 90 + GRID;
// Alice Marble's courts above Hyde and Lombard: four for tennis side by side, below them one for basketball and a small one, all on one green ground within one fence. The edges are those of the flat top in the laser scan.
const marble = [[-79.8, -18.5], [-25.6, -26.7], [-16.7, 28.0], [-71.2, 36.1]], GREEN = [0.092, 0.142, 0.098], BLUE = [0.086, 0.116, 0.150];
export const KNOWN = {
  J3: { clear: [[-86, -34], [-20, -34], [-10, 34], [-76, 42]], shapes: [{ kind: 'pitch', what: '', surface: 'acrylic', shape: [[marble]], col: GREEN }, court('tennis', -70.8, -1.6, UP, 24, 8.4, BLUE), court('tennis', -57.4, -3.9, UP, 24, 11.1, BLUE), court('tennis', -42.7, -6.4, UP, 24, 11.1, BLUE), court('tennis', -29.6, -8.3, UP, 24, 8.4, BLUE), court('basketball', -56.5, 25.2, GRID, 28.9, 15.4, GREEN), court('pickleball', -27.8, 20.5, GRID, 13.6, 6.3, BLUE)],
    fences: [{ ring: marble, high: 3.6, gate: [-20.4, 5.3] }, { line: [[-74.4, 15.8], [-20.0, 7.6]], high: 3.0, gate: [-34, 9.7] }] },
};
