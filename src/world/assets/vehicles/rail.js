// A plain block for each vehicle until its model is there.
import { Mesher } from '../../kit.js';
import { FACTS } from './facts.js';
export function build(name, lod) {
  const F = FACTS[name], S = F.sections.map(q => { const m = new Mesher(), l = q.ends[1] - q.ends[0]; m.use({ color: '#b9bcbd', kind: 'PAINT', rough: 0.4 }); m.box(F.width, F.height - 0.4, l, { at: [0, F.height / 2 + 0.2, (q.ends[0] + q.ends[1]) / 2], bevel: 0.12 }); return m; }), wheel = new Mesher();
  wheel.use({ color: '#222222', kind: 'RUBBER' }); wheel.at({ r: [0, 0, -Math.PI / 2] }, () => wheel.cyl(F.radius, F.radius, 0.28, 24)); return { sections: S, wheel, leaves: [], pole: null };
}
