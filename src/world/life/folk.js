// People: everybody who is out near the camera (residents.js), in the bodies of one crowd.
import { createCrowd } from '../assets/folk.js';
import { GROUND } from '../heights.js';
import { Clear } from '../clear.js';
import { load } from '../load.js';
import { residents } from './residents.js';

export async function folk(sf, engine, { steps }) {
  // Steps need exact treads underfoot, so the crooked block has a finer height grid (steps) than the rest.
  const foot = (x, z) => { const k = steps.kind(x, z); if (k === GROUND.STAIR) { const i = Math.floor((x - steps.box[0]) / steps.res), j = Math.floor((z - steps.box[1]) / steps.res); return steps.h[j * steps.W + i]; } return sf.groundAt(x, z); };
  const [crowd, free] = await Promise.all([createCrowd(engine, { ground: foot }), load('clear.bin', 'clear').then(g => new Clear(g), () => new Clear({ box: [0, 0], res: 1, W: 0, H: 0 }))]);
  crowd.space = (x, z) => free.at(x, z);
  const out = crowd.residents = await residents(sf, engine, crowd, foot), step = crowd.update.bind(crowd); crowd.update = (dt, clock) => { out.update(dt, clock); step(dt, clock); }; const calm = crowd.settle.bind(crowd); crowd.settle = async first => { if (!first) { const sharp = crowd.A.sharpen(true); /* the poses of people who sit come only after this has been asked for: waiting for them first would never end */ await out.settle(); await sharp; } return calm(first); };
  // ---- picking
  crowd.find = p => out.find(p);
  return crowd;
}
