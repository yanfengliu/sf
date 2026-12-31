// The two models of a cable car as geometry, without anything that needs a page, so that a helper can make them. See ../cablecar.js.
import { Mesher } from '../../kit.js';
import { D, PI, glass } from './util.js';
import { decals } from './decals.js';
import { body } from './body.js';
import { roof, roofType } from './roof.js';
import { under, wheelset } from './under.js';
import { lightField, applyLight } from './bake.js';
import { far as light } from './far.js';

const fields = {};
const roofTop = { A: 3.43, B: 3.31 }; // top of the bell or of the clerestory, whichever is higher

// Where people ride. p is the surface under them (the seat, or the floor they stand on), heading 0 faces the front and turns left when positive.
// floor is the height for the feet of seated people; hold lists points on poles, straps and levers for their hands, right hand first.
function riders() {
  const seats = [], standing = [], H = PI / 2; for (const s of [1, -1]) {
    for (const z of [-3.62, -3.11, -2.60, -2.09]) seats.push({ p: [s * 0.60, 1.152, z], heading: -s * H, pose: 'sit', floor: D.floor, place: 'bench' });
    for (let i = 0; i < 6; i++) seats.push({ p: [s * 0.86, 1.14, -0.40 + i * 0.56], heading: s * H, pose: 'sit', floor: D.floor, place: 'cabin' });
    D.posts.forEach((z, i) => { for (const k of [1, -1]) standing.push({ p: [s * 1.09, D.boardY, z + k * 0.212], heading: i === 2 && k < 0 ? -s * 0.5 : -s * H + s * k * 0.25, pose: 'hold', hold: [[s * D.poleX, k > 0 ? 1.82 : 1.62, z]], place: 'board' }); }); standing.push({ p: [s * 1.09, D.boardY, -1.06], heading: -s * H, pose: 'hold', hold: [[s * (D.poleX + 0.012), 1.72, D.cabF - 0.012]], place: 'board' });
  }
  for (const [x, z, h, sx] of [[0.12, 0.55, -0.4, 0.70], [-0.14, 1.5, 2.8, -0.70], [0.08, 2.25, 0.3, 0.70]]) standing.push({ p: [x, D.floor, z], heading: h, pose: 'hold', hold: [[sx, 2.05, z]], place: 'cabin' });
  standing.push({ p: [0.0, D.floor, D.truckF + 0.86], heading: 0, pose: 'grip', hold: [[0, 1.69, D.truckF + 0.35], [0, 1.52, D.truckF + 0.29]], place: 'gripman' }, { p: [0.42, D.plat, 3.42], heading: 2.6, pose: 'stand', hold: [], place: 'conductor' }, { p: [-0.62, D.plat, 3.55], heading: 2.9, pose: 'hold', hold: [[-0.62, 1.54, 4.0]], place: 'platform' }, { p: [0.80, D.plat, 3.62], heading: -2.2, pose: 'hold', hold: [[D.rearPoleX, 1.75, D.poleZ]], place: 'platform' });
  return { seats, standing };
}

// bare: without what cab.js makes anew for a lens inside the car. Its shade is still that of the whole car.
export function near(number, { bare = false } = {}) {
  const L = decals(number), type = roofType(number); if (bare && !fields[type]) near(number); const m = new Mesher(), g = glass.m = new Mesher(), w = new Mesher(); under(m, L); body(m, L, bare); roof(m, L, type); wheelset(w); applyLight(m, bare ? fields[type] : fields[type] = lightField(m)); for (let i = 0; i < w.col.length; i++) if (i % 4 < 3) w.col[i] = Math.round(w.col[i] * 0.78); // the wheels turn, so they only get an average share of the shade
  return { solid: m.build(), glass: g.build(), wheels: { geo: w.build(), radius: D.wheelR, at: [D.truckF - D.axle, D.truckF + D.axle, D.truckR - D.axle, D.truckR + D.axle].map(z => [0, D.wheelR, z]) }, length: 8.4, width: 2.45, height: roofTop[type], wheelbase: D.truckR - D.truckF, ...riders(), number, type, tris: m.tris + g.tris + w.tris * 4 };
}

export function far(number) {
  const L = decals(number), type = roofType(number), m = new Mesher(), g = glass.m = new Mesher(); light(m, L, type); applyLight(m, fields[type] ?? lightField(m)); return { solid: m.build(), glass: g.build(), number, type, tris: m.tris + g.tris };
}

