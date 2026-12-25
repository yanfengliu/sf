// Famous buildings of the Presidio (docs/work/landmarks.md). Places are metres in the city's system: x east, z south.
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
];
