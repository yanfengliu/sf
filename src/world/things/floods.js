// What shines on and from the landmarks after dark: floodlights, lanterns, beacons (declared in assets/landmarks with ctx.flood, glow, beacon), and the red lamps on the roofs of high houses that warn aircraft.
import { CONE, ANY, ROUND } from '../../engine/beams.js';
import { KELVIN } from '../../engine/lamps.table.js';
import { aim, sees } from '../../engine/batch.js';

const RED = [4.35, 0.10, 0.015], smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, colour = t => Array.isArray(t) ? t : KELVIN[t];

// The red lamps that warn aircraft, on the roof edges of whatever is tall. Where they stand is worked out with the small lights of the city (night/small.job.js, topsOf) and arrives when the sun is low. list: x, y, z and 1 for the slow flash, for each.
const tops = [];
export const roofLamps = () => tops, crowned = list => { for (let i = 0; i < list.length; i += 4) tops.push({ at: [list[i], list[i + 1], list[i + 2]], cd: list[i + 3] ? 2000 : 65, tone: RED, every: list[i + 3] ? 2 + (i / 4 % 5) * 0.15 : 0, size: list[i + 3] ? 0.2 : 0.1 }); };

// A source for the engine's beams (engine/beams.js). L: the lights of the landmarks' context, more: further lamps that are only seen.
export function floodLights(engine, L, more = []) {
  const beam = b => ({ ...b, tone: colour(b.tone), mid: b.at.map((v, i) => v + (b.cone ? b.dir[i] * b.reach / 2 : 0)), r: b.cone ? b.reach * 0.5 * Math.sqrt(1 + 4 * b.wide * b.wide) : b.reach }), disc = d => ({ ...d, tone: colour(d.tone) }), beams = [], discs = []; let nb = 0, nd = 0, nm = 0;
  return (B, dusk) => {
    while (nb < L.beams.length) beams.push(beam(L.beams[nb++])); while (nd < L.discs.length) discs.push(disc(L.discs[nd++])); while (nm < more.length) discs.push(disc(more[nm++])); // landmarks arrive one by one (assets/landmarks/stream.js), the roofs in the evening
    const { position: eye } = engine.camera, late = smooth(1.2, 1.9, -dusk), early = smooth(-0.6, 0.2, -dusk), px = 2 * Math.tan(engine.camera.fov * Math.PI / 360) / engine.h; if (early <= 0) return; aim(engine.camera);
    if (late > 0) for (const b of beams) { const d = Math.max(Math.hypot(b.mid[0] - eye.x, b.mid[1] - eye.y, b.mid[2] - eye.z) - b.r, 1), k = smooth(1.5, 3, b.r / (d * px)); if (k > 0 && sees(...b.mid, b.r) >= 0) B.beam(...b.at, ...b.dir, b.cone ? CONE : ROUND, b.reach, b.cd * late * k, b.tone, b.wide); }
    for (const d of discs) { const on = d.late ? late : early; if (on > 0 && sees(...d.at, 30) >= 0) B.disc(...d.at, 0, 1, 0, ANY, d.size, d.cd * on, d.tone, d.every); }
  };
}
