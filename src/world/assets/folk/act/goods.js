// What people hold and use, small enough to be drawn with them. Metres; each in a frame of its own (see the files). GOODS[id](fine) builds a shape: a few hundred triangles when fine, a third of that otherwise.
import { Shape, KIND, PAINT, M } from './shapes.js'; import { TABLE } from './goods.table.js'; import { LOW } from './goods.low.js'; export { KIND, PAINT };
// ---- walking sticks. The handle lies along y, the shaft runs away from the palm (z) down to the tip at CANE.
export const CANE = .86; // length for somebody of 1.75 m; the pose scales with the owner by moving the grip
const cane = fine => { const s = new Shape(), n = fine ? 10 : 5; s.rope([[0, -.062, -.004], [0, -.046, .002], [0, -.018, .0035], [0, .010, .002], [0, .030, 0], [0, .044, .004], [0, .052, .014], [0, .050, .030]], .0112, n, M.DARK); s.turned([[.0104, .020, M.DARK], [.0100, .060, M.DARK], [.0112, .062, M.STEEL], [.0112, .072, M.STEEL], [.0098, .073, M.DARK], [.0080, CANE - .035, M.DARK], [.0110, CANE - .034, M.RUBBER], [.0135, CANE - .004, M.RUBBER], [.0110, CANE, M.RUBBER], [0, CANE, M.RUBBER]], n, (a, b, c) => [a, b + .046, c]); return s; };
export const GOODS = { cane, ...TABLE, ...LOW };
