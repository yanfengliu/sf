// Hand-built places in the squares downtown (docs/work/landmarks.md). Metres in the city's system: x east, z south.
const circle = (x, z, r, n = 16) => Array.from({ length: n }, (_, k) => [+(x + r * Math.cos(k * Math.PI * 2 / n)).toFixed(2), +(z + r * Math.sin(k * Math.PI * 2 / n)).toFixed(2)]);
const KNOWN = false; // true once the residents' next whole run keeps people out of the water: four of them stand where the fountain is (tools/bake/ponds.mjs, BASINS)
export default [
  { id: 'yerba-falls', name: 'Martin Luther King, Jr. Memorial', text: '“Revelation”, a waterfall over granite, 1993\nHouston Conwill, Estella Conwill Majozo and Joseph De Pace', at: [1541, 1864], ground: 9.4, r: 42, top: 9.4, face: [-0.744, -0.668], over: [], free: true, ring: [[1535.6, 1863.4], [1541.4, 1868.6], [1530.6, 1880.6], [1524.6, 1875.2]], walls: [[[1539.2, 1866.6], [1541.4, 1868.6], [1530.6, 1880.6], [1528.2, 1878.4]]], doors: [], open: () => import('./yerba.js') },
  ...(KNOWN ? [{ id: 'andrea', name: "Andrea's Fountain", text: 'Ghirardelli Square, 1968\nRuth Asawa', at: [-265.8, -492.4], ground: 18.4, r: 6.5, top: 2, face: [0, 1], over: [], free: true, flat: true, ring: circle(-265.8, -492.4, 4.76), walls: [circle(-265.8, -492.4, 4.76)], doors: [], open: () => import('./andrea.js') }] : []),
];
