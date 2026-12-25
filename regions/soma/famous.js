// The famous buildings of this region: what the page has to know of each from the start. How each looks is in its own file, which only the helpers read (docs/work/landmarks.md).
export default [
  { id: 'oracle-park', name: 'Oracle Park', text: 'Opened in 2000\nArchitects: HOK Sport\nBrick, steel and 41,000 seats between King Street and the bay', at: [2656.8, 2552.1], ground: 3.6, r: 156.5, top: 57, face: [-0.82, -0.57], over: [[2679, 2524]], doors: [[2536.2, 4.65, 2576.7, 305], [2670.1, 4.6, 2414.5, 314.8], [2595.3, 3.9, 2657.6, 215.4]], open: () => import('./oracle-park/index.js') },
];
