// Builds the buses. The four Xcelsiors share one body (bus/), told apart by the options in bus/plan.js.
import { Buf } from './bus/mesh.js';
import { PLAN, HUB } from './bus/plan.js';
import { sides } from './bus/shell.js';
import { front } from './bus/front.js';
import { roof } from './bus/roof.js';
import { rear } from './bus/rear.js';
import { wheel, twin } from './bus/wheel.js';
import { leaves, doorways } from './bus/door.js';
import { gear } from './bus/gear.js';
import { inside, sideSigns } from './bus/inside.js';
import { far } from './bus/far.js';
import { L } from './bus/look.js';
import { KEY, W, H, cell, labels } from './bus/letters.js';
import { decal } from '../../decals.js';

export function build(name, lod) {
  const P = { ...PLAN[name] }; if (lod > 2) { const b = new Buf(1024, 3072); far(b, P); return { sections: [b], wheel: null, leaves: [], pole: null }; }
  const b = new Buf(lod ? 16384 : 98304, lod ? 65536 : 393216), l = Math.min(lod, 2), sheet = decal(KEY, W, H), at = k => cell(sheet, k, name), lab = labels(sheet, name, L); P.plate = at('plate'); P.warn = at('warn'); sides(b, P, l, lab); front(b, P, l, lab); roof(b, P, l); rear(b, P, l, lab); doorways(b, P, l); gear(b, P, l, at); inside(b, P, l, at); sideSigns(b, P, l); if (l < 2) for (const sg of [1, -1]) twin(b, sg, P.axle, HUB);
  return { sections: [b], wheel: wheel(lod), leaves: leaves(P, lod, at), pole: null };
}
