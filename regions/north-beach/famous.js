// Famous places of this region that come in two versions, one for afar and one for close by (docs/work/landmarks.md). Those of landmarks.js are older and always there in one piece.
import { FENCE, ROUND, world } from './filbert-plan.js';
const lay = l => l.map(p => world(...p)), strip = (R, w) => { const L = R.map((p, i) => { const a = R[Math.max(0, i - 1)], b = R[Math.min(R.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0] + (b[1] - a[1]) / l * w, p[1] - (b[0] - a[0]) / l * w]; }); return lay([...R, ...L.reverse()]); }, round = ({ at: [x, z] }, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [x + r * Math.cos(a), z + r * Math.sin(a)]; });

export default [
  { id: 'filbert-steps', name: 'Filbert Steps', text: 'Stairs of concrete that climb the east side of Telegraph Hill in a zigzag\nThe cliff is what the quarries of the Gray Brothers left of the hill\nHigher up the steps go on in wood between the cottages and gardens', at: world(-7.94, -3.96), ground: 5.9, r: 16.6, top: 26.8, face: [0.986, -0.166], free: true,
    ring: lay([[7.6, 0], [7.6, -4.4], [4.4, -4.4], [4.4, 1.3], [-2.8, 1.3], [-8.4, -9.4], [-10, -9.4], [-5, 2.9], [6.9, 3.1], [6.9, 1.2], [6.1, 0.7], [6.1, 0]]), 
    // plaster (the balcony is closed: the ground knows no floor in the air) and fence, then both sides of the open stairs: so close to the planks that a walker (0.38 m to every wall) keeps to the middle, where the narrow flights of ground.js lie
    walls: [strip([[7.58, -0.14], [7.58, -2.85], ...round(ROUND, 1.58, -15, -165, 8), [4.42, -2.85], [4.35, 1.44]], 0.23), strip([[5.87, -3.06], [5.87, 3.2]], -0.2), strip(FENCE, 0.05),
      strip([[4.45, 1.62], [-3.19, 1.62], [-9.0, -9.2], [-12.3, -9.2], [-12.6, -9.43], [-19, -9.43], [-23.4, -9.5]], -0.1), strip([[4.45, 2.58], [-3.76, 2.58], [-9.58, -8.24], [-12.3, -8.24], [-12.6, -8.47], [-19, -8.47], [-23.4, -8.3]], 0.1)], open: () => import('./filbert.js') },
];
