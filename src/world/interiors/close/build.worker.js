// Builds what is looked at from very near beside the page: a fine and a coarse version of each mesh. The message says which set: 'brew' (set.js) or 'perch' (branch.js); for 'bricks' it is the fall of the tower and one mesh (topple.js).
import { branchShape, dishShape } from './branch.js';
import { jugShape, kettleShape, setShape } from './set.js';
import { buffers } from './shape.js';
import { brickShape, fall } from './topple.js';
const SETS = { brew: { set: setShape, kettle: kettleShape, jug: jugShape }, perch: { branch: branchShape, dish: dishShape } }, COARSE = { brew: 0.3, perch: 0.25 };
onmessage = ({ data }) => { const t0 = performance.now(), out = {}; if (data === 'bricks') { const D = fall(), m = brickShape(); postMessage({ out: m, fall: D, ms: performance.now() - t0 }, [D.buffer, ...buffers(m)]); return; } for (const [name, f] of Object.entries(SETS[data])) out[name] = [f(1), f(COARSE[data])]; postMessage({ out, ms: performance.now() - t0 }, Object.values(out).flat().flatMap(buffers)); };
