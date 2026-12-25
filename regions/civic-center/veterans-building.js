import build from './war-memorial.js';
import { STY } from '../../src/world/assets/landmarks/kit.js';

// War Memorial Veterans Building, 401 Van Ness Avenue: the northern twin. Rear of seven bays towards Franklin Street, a glass pyramid over the theatre and gallery.
const box = (x0, z0, x1, z1) => [[x0, z1], [x1, z1], [x1, z0], [x0, z0]];
const REAR = [[25.9, -80], [25.25, -80], [25.25, -83.75], [20.9, -83.75], [20.9, -84.5]];
export default build({
  name: 'veterans building', sign: 'VETERANS BUILDING', at: [-72.321, 2429.934, Math.PI / 2 + 0.16511],
  tail: {
    base: [[27.5, -81.5], [26.95, -81.5], [26.95, -85.25], [22.05, -85.25], [22.05, -86.06]], upper: [[27.28, -81.5], [26.85, -81.5], [26.85, -85.04], [22, -85.04], [22, -85.84]],
    beam: [[27.35, -81.5], [26.85, -81.5], [26.85, -85.04], [22, -85.04], [22, -85.84], [0, -85.84]], attic: [...REAR, [0, -84.5]],
  },
  rear: { z: 85.84, half: 22, pitch: 5.82 }, stairs: { x0: -21.4, x1: 21.4, y1: 20.5, n: 2, blocks: [[-23.4, -21.4, 6, 21.2], [21.4, 23.4, 6, 21.2]] },
  more: ({ G, near, rest, mansard, whole, attic, DECK, Y }) => {
    rest(G); mansard(G, whole([...attic.slice(1), ...REAR]), near);
    G.use(DECK, { sty: STY.roof }); G.loft(box(-20.5, -78.8, 20.5, -11.7), Y.deck - 0.02, box(-16.4, -74.6, 16.4, -15.9), 49.85); G.cap2(box(-16.4, -74.6, 16.4, -15.9), 49.85);
    G.use(0xa7a59d, { sty: STY.metal }); G.loft(box(-11.3, -58.9, 11.3, -36.2), 49.8, box(-11.3, -58.9, 11.3, -36.2), 50.55); G.use(0x7f8a8c, { sty: STY.skylight }); G.loft(box(-11.3, -58.9, 11.3, -36.2), 50.55, box(-0.8, -48.4, 0.8, -46.7), 53.7); G.cap2(box(-0.8, -48.4, 0.8, -46.7), 53.7);
    G.use(0x9d9b94, { sty: STY.metal }); for (const [x0, z0, x1, z1, y] of [[-9, -65.5, -4, -61.6, 52.2], [4, -65.5, 9, -61.6, 52.2], [-7, -35, -3.4, -32, 51], [3.4, -35, 7, -32, 51], [-3, -31.5, 3, -26, 50.9]]) G.box(x0, 49.8, z0, x1, y, z1, 'b');
  },
});
