// The rear loader, put together from cab, doors, body and tailgate.
import { wheel, twin, LARGE } from '../wheel.js';
import { RA, TYRE } from './plan.js';
import { cab } from './cab.js';
import { leaves } from './door.js';
import { body } from './body.js';
import { tail } from './tail.js';
import { loaderFar } from './far.js';

export function garbage(lod, b, at) {
  if (lod > 1) return { sections: [loaderFar(b, lod)], wheel: wheel(LARGE, lod) };
  cab(b, lod, at); body(b, lod, at); tail(b, lod, at); for (const z of RA) for (const sg of [1, -1]) twin(b, sg, z, LARGE, TYRE.rear - TYRE.twin, lod);
  return { sections: [b], wheel: wheel(LARGE, lod), leaves: leaves(lod, at) };
}
