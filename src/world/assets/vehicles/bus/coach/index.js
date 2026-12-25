// The high coach: plain, its paint being the tint, and in the stripes of Golden Gate Transit.
import { Buf } from '../mesh.js';
import { front } from './front.js';
import { roof } from './roof.js';
import { side } from './body.js';
import { rear, bumper } from './rear.js';
import { doorway, cab, leaves } from './door.js';
import { inside } from './inside.js';
import { wheel, twin, COACH as POLISHED, RED } from '../wheel.js';
import { AXLE, HUB, TYRE } from './plan.js';

export const COACH = { coach: { paint: 'coach', dim: true }, goldengate: { paint: 'goldengate', sign: true } };
export function coach(name, lod, at, lab) {
  const P = { ...COACH[name], plate: at('plate'), mesh: at('mesh'), led: { ruby: at('led'), amber2: at('ledA') } }, l = Math.min(lod, 2), b = new Buf(lod ? 16384 : 98304, lod ? 65536 : 393216);
  for (const sg of [1, -1]) side(b, P, sg, l); front(b, P, l); roof(b, P, l); rear(b, P, l); bumper(b, l); doorway(b, P, l); cab(b, P, l); inside(b, P, l); if (l < 2) for (const sg of [1, -1]) twin(b, sg, AXLE, HUB, l, 1.1335, TYRE); void lab;
  return { sections: [b], wheel: lod > 2 ? null : wheel(lod, 1, name === 'coach' ? POLISHED : RED), leaves: lod > 2 ? [] : leaves(P, lod), fold: null, pole: null };
}
