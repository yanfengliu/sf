// What shines on and from the landmarks after dark: floodlights, lanterns, beacons (declared in assets/landmarks with ctx.flood, glow, beacon), and the red lamps on the roofs of high houses that warn aircraft.
import { CONE, ANY, ROUND } from '../../engine/beams.js';
import { KELVIN } from '../../engine/lamps.table.js';
import { aim, outside } from '../../engine/batch.js';
import { QUAYS } from './night/quays.js';

const RED = [4.35, 0.10, 0.015], smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, colour = t => Array.isArray(t) ? t : KELVIN[t];

// The red lamps that warn aircraft, on the roof edges of whatever is tall. Where they stand is worked out with the small lights of the city (night/small.job.js, topsOf) and arrives when the sun is low. list: x, y, z and 1 for the slow flash, for each.
const tops = [];
export const roofLamps = () => tops, crowned = list => { for (let i = 0; i < list.length; i += 4) tops.push({ at: [list[i], list[i + 1], list[i + 2]], cd: list[i + 3] ? 2000 : 65, tone: RED, every: list[i + 3] ? 2 + (i / 4 % 5) * 0.15 : 0, size: list[i + 3] ? 0.2 : 0.1 }); };

// Trees in the squares downtown that are lit from a lamp in the ground at their feet (night/uplights.js), and one spotlight on the post of a park lamp that shines into the crown where the parrots sleep. Both arrive with the small lights when the sun is low. A tree gets some 40 lux half way up, less in a slim crown and more in one of three; at its top the light has faded, because the leaves below have caught it.
const crowns = [];
export const lit = list => { list.forEach(([x, y, z, h, r, dx, dz], i) => { const at = [x + dx * 1.6, y + 0.25, z + dz * 1.6], to = [-dx * 1.6, h * 0.72, -dz * 1.6], d = Math.hypot(...to); crowns.push({ at, dir: to.map(v => v / d), cone: 1, reach: h * 1.05, cd: (0.55 * h) ** 2 * [26, 40, 60][i % 3], tone: i % 4 ? 0 : 3, wide: Math.max(0.3, Math.min(0.7, 1.3 * r / (0.6 * h))) }); }); };
export const spot = (at, to, { lux, wide, tone }) => { const d = to.map((v, i) => v - at[i]), l = Math.hypot(...d); crowns.push({ at, dir: d.map(v => v / l), cone: 1, reach: l * 1.6, cd: lux * l * l / (1 - (1 / 1.6) ** 4) ** 2, tone, wide }); }; // lux: at the place it is aimed at

// A flood lamp on a quay (night/quays.js): it lights the shore at its feet, and whoever stands before it, even across the bay, looks into it.
const quayBeam = ([x, y, z, dx, dz, cd, tone]) => ({ at: [x, y, z], dir: [dx * 0.8, -0.6, dz * 0.8], cone: 1, reach: 48, cd, tone, wide: 1.0 }), quayDisc = ([x, y, z, dx, dz, cd, tone]) => ({ at: [x, y, z], cd, tone, every: 0, size: 0.16, late: true, face: [dx, dz] }), before = (d, eye) => { const x = eye.x - d.x, z = eye.z - d.z; return smooth(-0.1, 0.45, (x * d.fx + z * d.fz) / Math.max(Math.sqrt(x * x + z * z), 1)); };
// Declared lamps as plain numbers: they are asked for every picture, and nothing new is made in memory then. mx, my, mz and r: the ball around all that a beam lights.
const beamOf = ({ at: [x, y, z], dir: [dx, dy, dz], cone, reach, cd, tone, wide }) => { const h = cone ? reach / 2 : 0; return { x, y, z, dx, dy, dz, mx: x + dx * h, my: y + dy * h, mz: z + dz * h, r: cone ? h * Math.sqrt(1 + 4 * wide * wide) : reach, manner: cone ? CONE : ROUND, reach, cd, tone: colour(tone), wide }; };
const discOf = ({ at: [x, y, z], cd, tone, every, size, late = false, face }) => ({ x, y, z, cd, tone: colour(tone), every, size, late, faces: !!face, fx: face?.[0] ?? 0, fz: face?.[1] ?? 0 });

// A source for the engine's beams (engine/beams.js). L: the lights of the landmarks' context, more: further lamps that are only seen.
export function floodLights(engine, L, more = []) {
  const beams = QUAYS.map(q => beamOf(quayBeam(q))), discs = QUAYS.map(q => discOf(quayDisc(q))); let nb = 0, nd = 0, nm = 0, nc = 0;
  return (B, dusk) => {
    while (nb < L.beams.length) beams.push(beamOf(L.beams[nb++])); while (nc < crowns.length) beams.push(beamOf(crowns[nc++])); while (nd < L.discs.length) discs.push(discOf(L.discs[nd++])); while (nm < more.length) discs.push(discOf(more[nm++])); // landmarks arrive one by one (assets/landmarks/stream.js), the roofs in the evening
    const { position: eye } = engine.camera, late = smooth(1.2, 1.9, -dusk), early = smooth(-0.6, 0.2, -dusk), px = 2 * Math.tan(engine.camera.fov * Math.PI / 360) / engine.h; if (early <= 0) return; aim(engine.camera);
    if (late > 0) for (let i = 0; i < beams.length; i++) { const b = beams[i], x = b.mx - eye.x, y = b.my - eye.y, z = b.mz - eye.z, k = smooth(1.5, 3, b.r / (Math.max(Math.sqrt(x * x + y * y + z * z) - b.r, 1) * px)); if (k > 0 && !outside(b.mx, b.my, b.mz, b.r)) B.beam(b.x, b.y, b.z, b.dx, b.dy, b.dz, b.manner, b.reach, b.cd * late * k, b.tone, b.wide); }
    for (let i = 0; i < discs.length; i++) { const d = discs[i], on = d.late ? late : early; if (on <= 0 || outside(d.x, d.y, d.z, 30)) continue; B.disc(d.x, d.y, d.z, 0, 1, 0, ANY, d.size, d.cd * on * (d.faces ? before(d, eye) : 1), d.tone, d.every); }
  };
}
