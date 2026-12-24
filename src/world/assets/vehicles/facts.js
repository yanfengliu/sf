// Plain numbers about every vehicle, without a line of geometry: whoever plans traffic, seats people or draws can read them anywhere.
//   family      which file builds it: vehicles/<family>.js
//   kind        bus, rail, truck, cycle, small          label: what a click says            length, width, height: metres over everything that is solid
//   sections    [{ guides: [front, rear], ends: [front, rear], wheels: [{ x, y, z, side, front }], gap, behind }]     all in the section's own frame (vehicles.js): guides and ends are z; gap: how far the front guide lies behind the end of the
//               section ahead's rear guide plus its `behind`; behind: how far the joint lies behind the rear guide. Zero where two sections share a bogie.
//   radius      of the wheels
//   doors       [{ section, side (1 right, -1 left), z, width, leaves: [{ leaf, shut: [x, y, z, yaw], open: [x, y, z, yaw] }] }]       leaf: number of the piece in `leaves`
//   driver      [section, x, y, z, yaw]    where the seat cushion's middle is, yaw 0 looking ahead
//   seats       [[section, x, y, z, yaw], …]    stands: [[section, x, y, z, yaw], …] for people on their feet, y the floor
//   lamps       { front: [[x, y, z, r]], rear: [...] } of the first and the last section, right side only; the left one mirrors them
//   poles       trolley buses: [{ section, at: [x, y, z], pitch, yaw }], the pole itself runs from its origin towards +z, `poleLength` metres
//   sign        true: it carries a destination; the number of the text is tint[0]           paint: the colours it comes in, [[r, g, b], …], for vehicles whose paint is the tint
import { BUSES } from './bus.facts.js';
import { RAIL } from './rail.facts.js';
import { TRUCKS } from './work.facts.js';
import { CYCLES } from './cycle.facts.js';
export const FACTS = { ...BUSES, ...RAIL, ...TRUCKS, ...CYCLES };
