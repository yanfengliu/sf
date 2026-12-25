// The rented electric bicycle, put together from its parts.
import { bar, frame } from './rent.js';
import { cranks, pedal } from './drive.js';
import { saddle } from './saddle.js';
import { RENT, wheel } from './wheel.js';
import { rentFar } from './far.rent.js';
import { C } from './look.js';

export function ebike(lod) { if (lod > 1) return { sections: [rentFar(lod)] }; return { sections: [frame(lod)], wheel: wheel(RENT, lod), leaves: [cranks(0.17, lod, { arm: C.black }), pedal(lod), saddle(lod, { wide: true, size: 0.0155 }), bar(lod)] }; }
