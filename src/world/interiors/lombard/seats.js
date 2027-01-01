// Where people and the cat of the flat sit: the armchair in the sun with the cat's blanket, the sofa, and what lies on them.
import { blanket } from '../../assets/cats/blanket.js';
import { Draped } from '../draped.js';
import { PIECES, cloth } from '../pieces.js';
import { LIVING } from './plan.js';

export const SEATS = {
  // The cat's armchair: tartan, square arms, and on its seat a folded wool blanket with the hollow the cat has made in it. The cat's own file (tools/film/housecat.mjs) relies on the middle of the seat (9 cm before the middle of the chair) and on its height (45.2 cm)
  catchair(b) { const { pen, p, t } = b; b.p = { ...p, places: 1 }; b.t = { ...t, hue: t.hue2 + 0.37, style: 'modern' }; PIECES.sofa(b); b.p = p; b.t = t; if (pen.lod > 1) return; const B = blanket({ mid: [0, 0.09], top: 0.452, w: 0.46, d: 0.47 }); cloth(b, '#3f5a4a', 2, '#24352f'); new Draped(B, B.P, B.light).draw(pen); },
};
export function furnish({ in_, near, seat }) {
  // It stands aslant beside the chimney, where the low sun of the afternoon comes in, and nobody else sits there
  Object.assign(seat(near(in_(LIVING), 'armchair', 2327, 2493), [1796, 2711], [-0.3518, -0.9361]), { kind: 'catchair', w: 780, d: 800, h: 720, cat: true, nest: true });
}
