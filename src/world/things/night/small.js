// Brings the small lights of the city to life (small.job.js collects them, ../../../engine/lamps.small.js lets them shine) and sets the red lamps on whatever is tall (../floods.js).
import { SmallLamps } from '../../../engine/lamps.small.js';
import { nightHour, shopStrength, shopsLit } from '../../buildings/lights.js';
import { work } from '../../load.js';
import { crowned } from '../floods.js';

const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
// What burns when the sun stands there: the share of the shops that are open, how far the signs have come on, the share of the lamps at doors that nobody has put out yet, the strength of the lamps in the shops. By the same rules as the houses draw it.
export const whenOf = (sun, dusk, night) => { const h = nightHour(sun), come = smooth(-0.6, -2.2, dusk); return [shopsLit(h), night * come, h < 0 ? 1 - 0.5 * smooth(-0.9, -0.1, h) : 0.5, shopStrength(sun.y) * come]; };

export async function small(engine, boxes) { const data = await work('lamps', { name: 'small lights', task: 'small', boxes }); crowned(data.tops); return new SmallLamps(engine, data, whenOf).build(); }
