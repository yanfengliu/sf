// Famous buildings of the Presidio (docs/work/landmarks.md). Places are metres in the city's system: x east, z south.
import { BENCHES, BOARDS, CAFE, CENTRE, CURVED, FLAT, REST, ROUND, STATUE, W } from './plaza-lines.js';
const box = (c, u, v) => [[-u, v], [u, v], [u, -v], [-u, -v]].map(([a, b]) => W(c, a, b)), at3 = (c, u, v, y) => { const [x, z] = W(c, u, v); return [x, y, z]; };
export default [
  // Fort Point under the south arch of the Golden Gate Bridge. Its axes, measurements and sources: fort-plan.js and notes.md. The generated city never had a house here.
  {
    id: 'fort-point', name: 'Fort Point', text: 'Built 1853 to 1861 by the Army’s engineers\nThree tiers of casemates for 126 guns',
    at: [-5067.3, -970.8], ground: 4.5, r: 51.2, top: 30.2, face: [0.56, 0.83], free: true,
    ring: [[-5037.51, -970.43], [-5039.12, -991.8], [-5030.32, -997.8], [-5029.58, -1001.74], [-5034.08, -1008.34], [-5037.99, -1009.08], [-5046.8, -1003.08], [-5058.7, -1008.8], [-5062.66, -1008.51], [-5097.55, -984.71], [-5107.15, -989.33], [-5110.93, -988], [-5114.4, -980.78], [-5113.07, -976.99], [-5103.44, -972.35], [-5100.5, -933.22], [-5095.55, -930.84]],
    walls: [], doors: [[-5058.88, 5.1, -955.14, 145.7]],
    open: () => import('./fort-point.js'),
  },
  // What lies round it: field for cars, walk with its chain, sea wall, boulders. The streets of the city end south of here (z -900), so this piece is its own ground.
  {
    id: 'fort-point-shore', name: 'Sea wall of Fort Point', text: 'Granite blocks, finished in 1869',
    at: [-5058, -945], ground: 4.5, r: 115, top: 4.2, face: [0.93, 0.36], free: true, walls: [],
    open: () => import('./fort-shore.js'),
  },
  {
    id: 'fort-point-house', name: 'House on the lawn at Fort Point', text: 'Rest rooms of the park',
    at: [-5013.65, -888.22], ground: 6.55, r: 6.4, top: 5.1, face: [0.93, -0.36], over: [[-5013.75, -888.75]],
    doors: [[-5011.62, 6.56, -887.53, 69], [-5012.61, 6.56, -890.12, 69]],
    open: () => import('./fort-house.js'),
  },
  // Visitor plaza of the Golden Gate Bridge. Places and axes: plaza-lines.js.
  {
    id: 'bridge-round-house', name: 'Round House', text: 'Built in 1938 for drivers on their way over the bridge\nToday a cafe',
    at: ROUND, ground: 52.4, r: 9.4, top: 8.2, face: [0.91, -0.42], over: [[-4945.75, -668]],
    ring: Array.from({ length: 24 }, (_, i) => [+(ROUND[0] + 9.2 * Math.cos(i * Math.PI / 12)).toFixed(2), +(ROUND[1] + 9.2 * Math.sin(i * Math.PI / 12)).toFixed(2)]), walls: [Array.from({ length: 24 }, (_, i) => [+(ROUND[0] + 8.1 * Math.cos(i * Math.PI / 12)).toFixed(2), +(ROUND[1] + 8.1 * Math.sin(i * Math.PI / 12)).toFixed(2)])],
    doors: [[-4935.49, 55.05, -666.35, 97.5], [-4939.31, 55.05, -660.37, 147.5]],
    open: () => import('./plaza-round.js'),
  },
  {
    id: 'bridge-welcome-center', name: 'Golden Gate Bridge Welcome Center', text: 'Opened in 2012 for the bridge’s 75th birthday',
    at: CENTRE, ground: 49.3, r: 15.4, top: 6.4, face: [-0.76, 0.65], over: [[-4874.25, -667.75]],
    ring: box(CENTRE, 6.2, 13.87), walls: [[[-6, 12.8], [6, 12.8], [6.2, 7.9], [6.2, -13.87], [-6.2, -13.87], [-6.2, 7.9]].map(([u, v]) => W(CENTRE, u, v))],
    doors: [[...at3(CENTRE, 3.36, 13.4, 49.5), 229.5], [...at3(CENTRE, -2.96, 13.4, 49.5), 229.5]],
    open: () => import('./plaza-welcome.js'),
  },
  {
    id: 'bridge-cafe', name: 'Bridge Cafe', text: 'Kiosk on the visitor plaza',
    at: CAFE, ground: 49.75, r: 7.4, top: 6.6, face: [0.76, -0.65], over: [[-4904, -641]],
    ring: box(CAFE, 6.55, 3.33), walls: [[[-5.45, 3.32], [5.45, 3.32], [5.45, -2.2], [-5.45, -2.2]].map(([u, v]) => W(CAFE, u, v))], doors: [[...at3(CAFE, 3.9, -2.6, 49.75), 49.5]],
    open: () => import('./plaza-cafe.js').then(m => ({ default: m.cafe })),
  },
  {
    id: 'bridge-rest-rooms', name: 'Rest rooms of the visitor plaza', text: 'Golden Gate Bridge',
    at: REST, ground: 50.2, r: 8, top: 4.4, face: [0.76, -0.65], over: [[-4865, -615.75]],
    ring: box(REST, 6.4, 5.3), doors: [[...at3(REST, 3.4, -5.6, 50.25), 49.5], [...at3(REST, -4.1, -5.6, 50.2), 49.5]],
    open: () => import('./plaza-cafe.js').then(m => ({ default: m.restRooms })),
  },
  {
    id: 'bridge-shelter', name: 'Shelter above the visitor plaza', text: 'Golden Gate Bridge',
    at: FLAT, ground: 55.05, r: 4.5, top: 2.7, face: [0.76, -0.65], over: [[-4903.75, -628.75]], ring: box(FLAT, 3.5, 2.8), walls: [],
    open: () => import('./plaza-things.js').then(m => ({ default: m.flatShelter })),
  },
  {
    id: 'bridge-bus-shelter', name: 'Bus shelter at the toll plaza', text: 'Golden Gate Bridge',
    at: CURVED, ground: 55, r: 6.1, top: 4, face: [-0.76, 0.65], over: [[-4894, -616]], ring: box(CURVED, 5.2, 2.6), walls: [],
    open: () => import('./plaza-things.js').then(m => ({ default: m.curvedShelter })),
  },
  {
    id: 'bridge-plaza', name: 'Visitor plaza of the Golden Gate Bridge', text: 'Statue of Joseph Strauss, chief engineer of the bridge',
    at: [-4909, -672], ground: 49.3, r: 41, top: 6.8, face: [0.76, -0.65], free: true,
    walls: [...[[-4899.6, -652.8], [-4896.4, -649.1], [-4893.6, -645.8], [-4890.6, -642.2]].map(c => box(c, 1.05, 0.98)), ...BENCHES.map(([x, z]) => box([x, z], 1.95, 0.5)), box(STATUE.at, 1.23, 1.23), ...BOARDS.map(([a, b, v]) => box(W(CENTRE, (a + b) / 2, v), (b - a) / 2, 0.06))],
    open: () => import('./plaza-things.js').then(m => ({ default: m.things })),
  },
];
