// What the crew can build (see load.js). Everything here is pure number work; lettering is drawn by the page beforehand and arrives as `rects` or `sheet`. Each job brings in only the modules it needs.
import { preset } from './decals.js';
import { flat } from './flat.js';

const item = ({ radiusAt, ...it }) => ({ ...it, lods: it.lods.map(l => ({ ...l, geo: flat(l.geo), glass: l.glass ? flat(l.glass) : null })) });
export const MODELS = {
  // The net of threads in the sea's foam.
  async lace(px) { return (await import('./lace.js')).lace(px); },
  // One kind of car: four whole levels, the two near ones again with the front wheels turned either way, and three levels in pieces for traffic.
  async car({ name, rects, curbed }) {
    const { SPECS } = await import('./assets/cars/specs.js'), { build, forget } = await import('./assets/cars/model.js');
    preset(rects); const o = SPECS.find(s => s.name === name), tris = b => b.solid.tris + (b.glass?.tris ?? 0), solid = (k, steer) => { const b = build(o, k, { steer }); return { geo: flat(b.solid.geometry()), glass: k || steer ? null : flat(b.glass.geometry()), tris: tris(b) }; };
    const out = { whole: [0, 1, 2, 3].map(k => solid(k, 0)), left: [0, 1].map(k => solid(k, curbed)), right: [0, 1].map(k => solid(k, -curbed)), parts: [0, 1, 2].map(k => { const b = build(o, k, { wheels: false }); return { body: flat(b.solid.geometry()), glass: b.glass ? flat(b.glass.geometry()) : null, wheel: flat(b.wheel.geometry()), axles: b.axles }; }), lamps: build(o, 0, { wheels: false }).lamps }; forget([o]); return out;
  },
  async cable({ number, rects }) { const { near, far } = await import('./assets/cablecar/build.js'); preset(rects); const a = near(number), b = far(number); return { near: { ...a, solid: flat(a.solid), glass: flat(a.glass), wheels: { ...a.wheels, geo: flat(a.wheels.geo) } }, far: { ...b, solid: flat(b.solid), glass: flat(b.glass) } }; },
  // One bus, railcar, truck or cycle at all its levels of detail (assets/vehicles.js).
  async vehicle({ name, rects }) { preset(rects); return (await import('./assets/vehicles/build.js')).vehicle(name); },
  // Where each of the city's trees stands, sorted for drawing.
  forest: async a => (await import('./assets/trees/layout.js')).layout(...a),
  letters: async list => (await import('./things/letters.js')).lettering(list),
  // Where the light of every street lamp goes.
  lamps: async a => (await import('./things/lamps.job.js')).lamps(a),
  folds: async () => (await import('./assets/folk/folds.js')).folds(),
  // Landmarks: what their code says, written down for the page (assets/landmarks/context.js, play()).
  landmarks: async ({ set }) => (await import('./assets/landmarks/sets.js')).record(set),
  landmark: async args => (await import('./assets/landmarks/sets.js')).one(args),
  // Handrails along lists of points, each cut into pieces with three levels of detail.
  async rails({ list }) { const { railPieces } = await PARTS.rails(); return list.map(p => { const { L, sets } = railPieces(p); return { L, sets: sets.map(s => ({ ...s, lods: s.lods.map(l => ({ ...l, geo: flat(l.geo) })) })) }; }); },
  // The wires of whole lines of utility poles.
  async wires({ sheet, lines }) { const { useSheet } = await import('./assets/furniture/lib.js'), { lineWires } = await PARTS.poles(); useSheet(sheet); return lines.map(({ poles, ...o }) => lineWires(poles, o).sets.map(w => ({ geo: flat(w.geo), length: w.length }))); },
  // Things along the street and stacks of signs, each with its levels of detail.
  async furniture({ sheet, things, signs }) {
    const { get, forget, names, useSheet, radiusOf } = await import('./assets/furniture/lib.js'), { streetSign, faceOf, stackOf } = await import('./assets/furniture/signs.js'); await Promise.all(['poles', 'kerb', 'rails', 'walls', 'city', 'cafe', 'gates', 'bikes'].map(n => PARTS[n]())); if (things.some(n => !names().includes(n))) await PARTS.roof(); /* the things of the roofs only when somebody asks for one */ useSheet(sheet);
    const out = { things: {}, signs: {} }; for (const n of things) { out.things[n] = item(get(n)); forget(n); } for (const [k, { on, ...o }] of Object.entries(signs)) { const keys = [o.code].flat(); keys.forEach(faceOf); out.signs[k] = item(streetSign(on ? { ...o, hang: on[1], pole: stackOf(keys, on[1]).map(y => radiusOf(on[0], on[1] + y)) } : o)); } return out;
  },
};
const PARTS = { poles: () => import('./assets/furniture/poles.js'), kerb: () => import('./assets/furniture/kerb.js'), rails: () => import('./assets/furniture/rails.js'), walls: () => import('./assets/furniture/walls.js'), roof: () => import('./assets/roofs/models.js'), city: () => import('./assets/furniture/city.js'), cafe: () => import('./assets/furniture/cafe.js'), gates: () => import('./assets/furniture/gates.js'), bikes: () => import('./assets/furniture/bikes.js') };
