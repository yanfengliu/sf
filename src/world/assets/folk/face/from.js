// Which way the light of a place comes from, as four numbers: what is known of each window and lamp for the head (look.js, LIGHT), told so shortly that clothes, hands and the skin of the body can use it. Light on a side facing N is  l * (w + N . xyz),  l as in crowd.lit. Without it a chest under a face in lamp light was lit from all round, and one saw a hard edge where the near head ends.
import { SLOTS } from '../deform.js';
import { TABLE as T } from '../../../interiors/cell.table.js';
export const EVEN = .64, ABOVE = [-.16, .43, .24, EVEN]; // for whoever nobody has measured: most of it from above
export const FROM = /* glsl */`
uniform vec4 uFrom[${SLOTS}];
float fall(vec3 N, int slot) { vec4 k = slot < 0 ? vec4(${ABOVE.map(v => v.toFixed(2)).join(', ')}) : uFrom[slot]; return clamp(k.w + dot(N, k.xyz), 0.2, 1.95); }
`;
// at(x, c): a line of the light table, H: what lies where in it (HALF in look.js). -> { l: light from all sides together, three numbers as crowd.lit has them, from: the four numbers }
// A side turned to a light gets all of it, one turned away nothing: seen as an even share and one that grows towards the light, that is a quarter and a half.
export function measured(at, H) {
  const l = [0, 0, 0], g = [0, 0, 0], lum = x => .2126 * at(x, 0) + .7152 * at(x, 1) + .0722 * at(x, 2), add = (x, k) => { for (let c = 0; c < 3; c++) l[c] += at(x, c) * k / EVEN; }; let all = 0;
  for (let i = 0; i < 6; i++) { const e = lum(i); add(i, 1 / 6); all += e / 6; g[i >> 1] += (i & 1 ? -.5 : .5) * e; }
  for (const [way, light, n] of [[H.WAY, H.WIN, T.LIGHTS], [H.TO, H.LAMP, T.LAMPS]]) for (let i = 0; i < n; i++) { const e = lum(light + i); if (!(e > 0)) continue; add(light + i, 1 / 4); all += e / 4; for (let c = 0; c < 3; c++) g[c] += at(way + i, c) * e / 2; }
  return { l, from: [...g.map(v => all > 0 ? v / all * EVEN : 0), EVEN] }; }
