import { eastAxes } from '../../src/world/assets/landmarks/bridge-axis.js';
import { sections } from './sections.js';
import { upper, under } from './spans.js';

// The five through lanes beyond the island exits. The bridge is drawn
// between stations. Keep each one, including the join to the lower deck,
// and only insert points on the drawn chords. Points are [east,south,up].
function centre(p, rows) {
  const path = [...p];
  for (const { x, z, y } of rows.slice(1)) path.push([x, z, y]);
  const out = [path[0]];
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i];
    const count = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 9.5);
    for (let j = 1; j < count; j++) out.push(a.map((v, k) => v + (b[k] - v) * j / count));
    out.push(b);
  }
  return out;
}

export function eastSpan() {
  const { sw, se } = eastAxes();
  return { east: centre(under, se), west: centre([upper.at(-1)], sw).reverse(), sections: sections(sw, se) };
}
