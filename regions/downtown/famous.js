// Famous buildings of the Financial District that come in two versions, one for afar and one for close by (docs/work/landmarks.md). The pyramid's street lies 5.2 m above the sea; its feet reach below that, so its ground is given as lower.
const at = [1479.6, 693.4], turn = 0.1659, R = 26.9, c = Math.cos(turn), s = Math.sin(turn), out = (u, v) => [+(at[0] + u * c + v * s).toFixed(2), +(at[1] - u * s + v * c).toFixed(2)];

export default [
  { id: 'transamerica', name: 'Transamerica Pyramid', text: '853 ft tall\nOpened 1972\nArchitect: William Pereira', at, ground: 3.9, r: 38.8, top: 263.7, face: [-0.986, 0.165], over: [], free: true, ring: [[-R, R], [R, R], [R, -R], [-R, -R]].map(p => out(...p)), doors: [], open: () => import('../../src/world/assets/landmarks/pyramid.js') },
];
