// The shared e-scooter, put together from its parts.
import { scootFrame, scootStand } from './scoot.js';
import { scootBar } from './scoot.bar.js';
import { castWheel } from './cast.js';
import { scootFar } from './far.scoot.js';

export function scooter(lod) { return lod > 1 ? { sections: [scootFar(lod)] } : { sections: [scootFrame(lod)], wheel: castWheel(lod), leaves: [scootBar(lod), scootStand(lod)] }; }
