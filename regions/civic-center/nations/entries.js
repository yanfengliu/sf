import { MARKER, MONUMENT, POLES, STANDARDS, STONE_TURN, at } from './plan.js';

const base = ([u, v], w, d) => [at(u - w, v + d), at(u + w, v + d), at(u + w, v - d), at(u - w, v - d)];
const loop = ring => [...ring, ring[0]];
const plinth = base(MONUMENT, 3.58, 2.26);
const c = Math.cos(STONE_TURN), s = Math.sin(STONE_TURN);
const stone = [[-0.72, 0.56], [0.72, 0.56], [0.72, -0.56], [-0.72, -0.56]]
  .map(([u, v]) => at(MARKER[0] + c * u + s * v, MARKER[1] - s * u + c * v));
export default [
  {
    id: 'bolivar-monument', name: 'Simón Bolívar monument',
    text: 'A gift from Venezuela to San Francisco, 1984\nBronze on a stepped pedestal at the west end of United Nations Plaza',
    at: at(...MONUMENT), ground: 16.33, r: 4.4, top: 7.46, face: [-0.986, 0.164],
    free: true, over: [], ring: plinth, walls: [loop(plinth)], doors: [], open: () => import('./monument.js'),
  },
  {
    id: 'nations-pillars', name: 'Fulton promenade',
    text: 'United Nations Plaza, 1975\nSixteen granite light standards. The round globes date from 1995.',
    at: at(438.94, 0), ground: 14.89, r: 50, top: 25.6, face: [0.164, 0.986],
    free: true, over: [], ring: base([433.6, 0], 43.73, 6.24), doors: [],
    walls: [...STANDARDS.map(p => loop(base(p, 0.34, 0.34))), ...POLES.map(p => loop(base(p, 0.18, 0.18)))],
    open: () => import('./promenade.js'),
  },
  {
    id: 'nations-stone', name: 'United Nations Plaza monument',
    text: 'Polished black stone beside the fountain\nThe United Nations was founded in San Francisco in 1945.',
    at: at(...MARKER), ground: 14.21, r: 1.13, top: 6.49, face: [0, 1],
    free: true, over: [], ring: stone, walls: [loop(stone)], doors: [], open: () => import('./marker.js'),
  },
];
