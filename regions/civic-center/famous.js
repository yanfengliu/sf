// The famous buildings of this region: what the page has to know of each from the start. How each looks is in its own file, which only the helpers read (docs/work/landmarks.md).
const ngon = (x, z, r, n) => Array.from({ length: n }, (_, i) => [x + r * Math.cos(-i / n * Math.PI * 2), z + r * Math.sin(-i / n * Math.PI * 2)]);

export default [
  { id: 'peace-pagoda', name: 'Peace Pagoda', text: 'A gift from Osaka, 1968\nArchitect: Yoshiro Taniguchi\nFive round roofs of concrete, 30 m to the golden ball', at: [-896.6, 1828.35], ground: 46.95, r: 11.6, top: 30.7, face: [0.16, -1], over: [[-896.8, 1828.5]], ring: ngon(-896.6, 1828.35, 7.5, 24), walls: [ngon(-896.6, 1828.35, 2.75, 12)], open: () => import('./peace-pagoda.js') },
];
