// The step van, put together from front, body, cabin and what hangs under it.
import { box, tube } from '../../bus/mesh.js';
import { W } from '../look.js';
import { quad } from '../tools.js';
import { axles } from '../chassis.js';
import { wheel, twin, MID } from '../wheel.js';
import { AXLE, FA, HUB, TYRE, FRAME, ZB } from './plan.js';
import { front } from './front.js';
import { body } from './body.js';
import { leaves, inside } from './cab.js';
import { vanFar } from './far.js';

// Between nose and road one sees frame, springs, the front axle and the dark of the engine room.
function under(b, lod) {
  const lo = lod > 0, { x, y0, y1 } = FRAME; for (const g of [1, -1]) { b.use(W.frame, 118); box(b, g * x, (y0 + y1) / 2, (ZB - 3.30) / 2 - 0.02, 0.070, y1 - y0, ZB + 3.22); }
  axles(b, lo, { FA, RA: [AXLE], hub: HUB, front: TYRE.front, wide: 0.84 }); b.use(W.dirt, 100); quad(b, [[-0.95, 0.50, -3.18], [0.95, 0.50, -3.18], [0.95, 1.36, -3.20], [-0.95, 1.36, -3.20]], [0, 0, -1]); box(b, 0, 0.66, FA + 0.05, 0.62, 0.50, 1.50); if (lo) return;
  b.use(W.frameL, 90); box(b, 0, 0.470, -2.98, 0.90, 0.055, 0.30); box(b, 0, 0.640, -3.13, 1.70, 0.075, 0.060); b.use(W.frame, 118); tube(b, [[0, 0.60, FA + 0.85], [0, 0.53, AXLE - 0.24]], 0.045, 8, null, { caps: false }); tube(b, [[-0.70, 0.40, FA - 0.24], [0.70, 0.36, FA - 0.24]], 0.020, 6); b.use(W.rust); tube(b, [[0.36, 0.52, FA + 0.8], [0.62, 0.48, FA + 1.6], [0.66, 0.46, AXLE - 0.9], [0.60, 0.46, AXLE - 0.7]], 0.045, 8);
}
export function stepvan(lod, b, at) {
  if (lod > 1) return { sections: [vanFar(b, lod)], wheel: wheel(MID, lod) }; const A = k => at(k === 'plate' ? 'plateB' : k); front(b, lod, A); body(b, lod, A); inside(b, lod); under(b, lod); for (const sg of [1, -1]) twin(b, sg, AXLE, MID, TYRE.rear - TYRE.twin, lod);
  return { sections: [b], wheel: wheel(MID, lod), leaves: leaves(lod) };
}
