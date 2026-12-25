// The box truck, put together from its cab, box and chassis.
import { AXLE, TYRE } from './plan.js';
import { cab } from './cab.js';
import { leaves } from './door.js';
import { body, tail } from './box.js';
import { chassis } from './chassis.js';
import { wheel, twin, SMALL } from './wheel.js';
import { truckFar } from './far.js';

export function boxtruck(lod, b, at) {
  if (lod > 1) return { sections: [truckFar(b, lod)], wheel: wheel(SMALL, lod) };
  const l = lod, A = k => at(k === 'plate' ? 'plateA' : k); cab(b, l, A); body(b, l); tail(b, l, A); chassis(b, l); for (const sg of [1, -1]) twin(b, sg, AXLE, SMALL, TYRE.rear - TYRE.twin, l);
  return { sections: [b], wheel: wheel(SMALL, lod), leaves: leaves(l, at) };
}
