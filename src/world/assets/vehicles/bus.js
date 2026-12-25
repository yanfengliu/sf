// Builds the buses. The four Xcelsiors share one body (bus/), told apart by the options in bus/plan.js.
import { Buf } from './bus/mesh.js';
import { PLAN, HUB, parts } from './bus/plan.js';
import { sides } from './bus/shell.js';
import { front } from './bus/front.js';
import { roof } from './bus/roof.js';
import { roofT, poleMesh } from './bus/trolley.js';
import { rear } from './bus/rear.js';
import { wheel, twin } from './bus/wheel.js';
import { leaves, doorways } from './bus/door.js';
import { gear } from './bus/gear.js';
import { inside, sideSigns } from './bus/inside.js';
import { far } from './bus/far.js';
import { pleat, wallEnd } from './bus/joint.js';
import { coach, COACH } from './bus/coach/index.js';
import { L } from './bus/look.js';
import { KEY, W, H, cell, labels } from './bus/letters.js';
import { decal } from '../../decals.js';

// Each section is built in the frame of the 40-foot bus whose half it is and moves to its own place at the end (`shift`). `fold`: one pleat of the joint between them; whoever draws the bus sets `n` of them along the bend.
export function build(name, lod) {
  if (COACH[name]) { const sheet = lod > 2 ? null : decal(KEY, W, H); return coach(name, lod, k => sheet && cell(sheet, k, name), sheet ? labels(sheet, name, L) : []); }
  const plans = parts(name), T = plans.find(P => P.poleAt), pole = T ? new Buf(512, 1536) : null, l = Math.min(lod, 2), sheet = lod > 2 ? null : decal(KEY, W, H), at = k => cell(sheet, k, name); if (pole) poleMesh(pole, lod, T.rise);
  const sections = plans.map(q => {
    const P = { ...q }, b = lod > 2 ? new Buf(1024, 3072) : new Buf(lod ? 16384 : 98304, lod ? 65536 : 393216); b.slim = P.joins ? P.trolley ? 2 : 1 : 0; // how sparing with triangles
    if (lod > 2) far(b, P); else {
      const lab = labels(sheet, name, L, P.joins ? P.no : -1); Object.assign(P, { plate: at('plate'), warn: at('warn'), mesh: at('mesh'), roofNo: at('lid'), coil: at('coil'), perf: at('perf'), note: at('note'), led: { ruby: at('led'), amber2: at('ledA'), white2: at('ribs'), fine: at('fine') } });
      sides(b, P, l, lab); if (P.front) front(b, P, l, lab); (P.trolley ? roofT : roof)(b, P, l); if (P.rear) rear(b, P, l, lab); if (P.joins) wallEnd(b, P, l); doorways(b, P, l); gear(b, P, l, at); inside(b, P, l, at); sideSigns(b, P, l); if (l < 2) for (const sg of [1, -1]) twin(b, sg, P.axle, HUB, l);
    }
    if (P.shift) for (let i = 2; i < b.nv * 3; i += 3) b.P[i] += P.shift; return b;
  });
  return { sections, wheel: lod > 2 ? null : wheel(lod, plans.length > 1 ? T ? 2 : 1 : 0), leaves: lod > 2 ? [] : leaves(plans[0], lod, at), fold: plans.length > 1 && lod < 2 ? pleat(plans[0], lod) : null, pole };
}
