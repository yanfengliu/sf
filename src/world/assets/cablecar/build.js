// The two models of a cable car as geometry, without anything that needs a page, so that a helper can make them. See ../cablecar.js.
import { Mesher } from '../../kit.js';
import { D, glass } from './util.js';
import { decals } from './decals.js';
import { body } from './body.js';
import { roof, roofType } from './roof.js';
import { under, wheelset } from './under.js';
import { lightField, applyLight } from './bake.js';
import { far as light } from './far.js';
import { HATCH } from './section.js';
import { riders } from './places.js';

const fields = {};
const roofTop = { A: 3.43, B: 3.31 }; // top of the bell or of the clerestory, whichever is higher

// bare: without what cab.js makes anew for a lens inside the car. Its shade is still that of the whole car, and it is kept apart from the colours (enamel.js).
export function near(number, { bare = false } = {}) {
  const L = decals(number), type = roofType(number); if (bare && !fields[type]) near(number); const m = new Mesher(), g = glass.m = new Mesher(), w = new Mesher(); under(m, L, bare ? HATCH : null); body(m, L, bare); roof(m, L, type, bare); wheelset(w); applyLight(m, bare ? fields[type] : fields[type] = lightField(m), { apart: bare }); for (let i = 0; i < w.col.length; i++) if (i % 4 < 3) w.col[i] = Math.round(w.col[i] * 0.78); // the wheels turn, so they only get an average share of the shade
  return { solid: m.build(), glass: g.build(), wheels: { geo: w.build(), radius: D.wheelR, at: [D.truckF - D.axle, D.truckF + D.axle, D.truckR - D.axle, D.truckR + D.axle].map(z => [0, D.wheelR, z]) }, length: 8.4, width: 2.45, height: roofTop[type], wheelbase: D.truckR - D.truckF, ...riders(), number, type, tris: m.tris + g.tris + w.tris * 4 };
}

export function far(number) {
  const L = decals(number), type = roofType(number), m = new Mesher(), g = glass.m = new Mesher(); light(m, L, type); applyLight(m, fields[type] ?? lightField(m)); return { solid: m.build(), glass: g.build(), number, type, tris: m.tris + g.tris };
}

