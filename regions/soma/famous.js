// The famous buildings of this region: what the page has to know of each from the start. How each looks is in its own file, which only the helpers read (docs/work/landmarks.md).
export default [
  { id: 'oracle-park', name: 'Oracle Park', text: 'Opened in 2000\nArchitects: HOK Sport\nBrick, steel and 41,000 seats between King Street and the bay', at: [2656.8, 2552.1], ground: 3.6, r: 156.5, top: 57, face: [-0.82, -0.57], over: [[2679, 2524]], doors: [[2536.2, 4.65, 2576.7, 305], [2670.1, 4.6, 2414.5, 314.8], [2595.3, 3.9, 2657.6, 215.4]], open: () => import('./oracle-park/index.js') },
  { id: 'hallidie-plaza', name: 'Hallidie Plaza', text: 'Opened in 1973 over Powell Street Station\nArchitects: Lawrence Halprin & Associates\nTwo sunken courts joined by a passage; lift tower of 1997', at: [1006.7, 1901.3], ground: 11, r: 58, top: 10, face: [0.71, 0.71], over: [[1029.7, 1896.4]], doors: [], open: () => import('./hallidie/index.js') },
];
