// Coit Tower on Telegraph Hill, 1933: raw reinforced concrete with a coat of white cement. A low gallery with three round fronts, a square base, a shaft of 24 flutes, an open crown. Where the numbers come from: plan.js, docs/work/hill.md.
// Two versions of one outline (docs/work/landmarks.md): afar the same bodies with few corners and painted windows, near by real joints, columns, steel windows and balusters.
import { at } from './forms.js';
import { front } from './front.js';
import { gallery, housings } from './gallery.js';
import { base, crown, shaft } from './tower.js';

export default (ctx, near) => {
  const q = { near, body: ctx.geo(), fine: ctx.geo(), high: ctx.geo(), top: ctx.geo(), thin: ctx.thin() };
  gallery(q); housings(q); front(q); base(q); shaft(q); crown(q);
  ctx.put('coit gallery', q.body); ctx.put('coit shaft', q.high); ctx.put('coit crown', q.top); if (near) { ctx.put('coit steel', q.fine, { feature: 0.03 }); ctx.wires('coit rails', q.thin, { round: true, feature: 0.016 }); }
  // After dark: lamps among the shrubs round the foot light the shaft from below, lamps hang behind the arches, in the lantern, in the passage of the gallery and over the door.
  const g = ctx.geo(); at(g); for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 4 * Math.PI, c = Math.cos(a), s = Math.sin(a); ctx.flood(g.place(c * 19, 90.2, s * 19), g.place(c * 5, 128, s * 5), { cd: 40000, wide: 0.55, reach: 80 }); ctx.glow(g.place(c * 3.5, 134.9, s * 3.5), { cd: 34, reach: 8 }); }
  ctx.glow(g.place(0, 140.6, 0), { cd: 190, reach: 7 }); ctx.glow(g.place(2.6, 94.6, -8), { cd: 26, reach: 7 }); ctx.glow(g.place(0, 94.4, 9.4), { cd: 30, reach: 6 });
};
