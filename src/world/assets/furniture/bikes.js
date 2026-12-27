// What stands locked to the bike racks: the same bicycle, e-bike and scooter that people ride (../vehicles/cycle), all their pieces at rest in one mesh. A bicycle leans on the rack to its right (+x), a scooter stands on its own stand.
// Origin on the ground, midway between the wheels, front towards -z. The colour of the frame comes from `tints` in src/world/things/kinds.js.
import { def } from './lib.js'; import { Buf } from '../vehicles/bus/mesh.js'; import { build } from '../vehicles/cycle.js'; import { CYCLES } from '../vehicles/cycle.facts.js';

const LEAN = 0.105; // radians; how far its wheels stand from the plane of the rack: BESIDE in src/world/things/kinds.js
// Rows of a 3 x 4 matrix: a piece turned by yaw at x, y, z, and then all of it leaned over to the right about the line on the ground.
const placed = (lean, x, y, z, yaw = 0) => { const c = Math.cos(lean), s = Math.sin(lean), a = Math.cos(yaw), b = Math.sin(yaw); return [c * a, s, c * b, c * x + s * y, -s * a, c, -s * b, -s * x + c * y, -b, 0, a, z]; };
const LODS = { bicycle: [0, 1, 2], ebike: [0, 1, 2], scooter: [0, 1, 2] };
function parked(name, q, lean) {
  const lod = LODS[name][q], F = CYCLES[name], b = build(name, lod), all = new Buf(); for (const s of b.sections) all.add(s, placed(lean, 0, 0, 0)); if (b.wheel) for (const w of F.sections[0].wheels) all.add(b.wheel, placed(lean, w.x, w.y, w.z)); if (b.leaves?.length) for (const { leaf, shut: [x, y, z, yaw] } of F.doors[0].leaves) all.add(b.leaves[leaf], placed(lean, x, y, z, yaw)); return all;
}
const stand = (name, as, lean) => def(name, [18, 38, 64], (k, q = k.q) => { k.hasGlass = true; k.parts = () => { k.build(); /* hands its empty arrays on */ return parked(as, q, lean).parts(); }; });
stand('bicycle', 'bicycle', LEAN); stand('bicycle_rent', 'ebike', LEAN * 0.8); stand('scooter_rent', 'scooter', 0);
