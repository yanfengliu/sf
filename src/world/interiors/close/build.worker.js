// Builds what is looked at from very near beside the page: a fine and a coarse version of each mesh. The message says which set: 'brew' (set.js) or 'perch' (branch.js).
import { branchShape, dishShape } from './branch.js';
import { jugShape, kettleShape, setShape } from './set.js';
import { buffers } from './shape.js';
const SETS = { brew: { set: setShape, kettle: kettleShape, jug: jugShape }, perch: { branch: branchShape, dish: dishShape } }, COARSE = { brew: 0.3, perch: 0.25 };
onmessage = ({ data }) => { const t0 = performance.now(), out = {}; for (const [name, f] of Object.entries(SETS[data])) out[name] = [f(1), f(COARSE[data])]; postMessage({ out, ms: performance.now() - t0 }, Object.values(out).flat().flatMap(buffers)); };
