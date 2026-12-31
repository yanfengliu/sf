// How the things on the hill change with distance. Each has two forms: a plain one, a few faces with the right outline and colour, and a fine one, leaf for leaf and slat for slat.
// The far version of a landmark (docs/work/landmarks.md) is all plain forms in one piece. The near version takes over at five pixels a metre and goes on showing the plain form of every thing until a metre of it covers `at` pixels; only then comes the fine one. So nothing is missing at any distance, and of many thousand leaves only those are drawn that one can see. While two forms change over both are there (show() in stream.js).
export const SEEN = 0.8; // how many pixels a detail must cover to be shown, the same number as in stream.js
export function forms(ctx, near, place) {
  const plain = near ? null : ctx.geo();
  return {
    // make(G, fine): puts the thing into G, in one form or the other
    two(name, at, make) { if (!near) return make(plain.at(0, 0, 0, 0), false); const fine = ctx.geo(), rough = ctx.geo(); make(fine, true); make(rough, false); ctx.put(`${place} ${name}`, fine, { feature: SEEN / at }); ctx.put(`${place} ${name}, plain`, rough, { until: at }); },
    // what is so small that only the near version has it, from `at` pixels a metre on
    small(name, at, make) { if (!near) return; const G = ctx.geo(); make(G); ctx.put(`${place} ${name}`, G, { feature: SEEN / at }); },
    end() { if (!near) ctx.put(`${place} from afar`, plain); },
  };
}
