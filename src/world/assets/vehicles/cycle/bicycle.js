// The everyday bicycle, put together from its parts.
import { bar, frame } from './city.js';
import { cranks, pedal } from './drive.js';
import { saddle } from './saddle.js';
import { CITY, wheel } from './wheel.js';
import { cityFar } from './far.js';

export function bicycle(lod) { if (lod > 1) return { sections: [cityFar(lod)] }; return { sections: [frame(lod)], wheel: wheel(CITY, lod), leaves: [cranks(0.17, lod), pedal(lod), saddle(lod), bar(lod)] }; }
