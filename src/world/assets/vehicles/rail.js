// Railcars by name. Each lives in a file of its own under rail/; build(name, lod) → { sections, wheel, leaves, pole } as build.js wants it.
import { Mesher } from '../../kit.js';
import { FACTS } from './facts.js';
const FILES = { pcc: () => import('./rail/pcc.js'), lrv: () => import('./rail/lrv.js'), milan: () => import('./rail/milan.js'), calcar: () => import('./rail/calcar.js') }, loaded = {};
await Promise.all(Object.entries(FILES).map(async ([k, f]) => { loaded[k] = await f(); }));
export function build(name, lod) {
  if (loaded[name]) return loaded[name].build(lod);
  const F = FACTS[name], s = F.sections.map(q => { const m = new Mesher(), [a, b] = q.ends; m.use({ color: '#c9c9c4', kind: 'PAINT' }); m.box(F.width, F.height - 0.35, b - a - 0.1, { at: [0, F.height / 2 + 0.17, (a + b) / 2], bevel: 0.08 }); return m; }); return { sections: s, wheel: null, leaves: [], pole: null }; // plain block for cars that are not modelled yet
}
