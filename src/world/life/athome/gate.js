// The people at home come with the rooms: before those open nobody can be seen indoors, so until then the page loads none of it.
//   athome(sf, engine, crowd) → crowd       sf.athome is there from the beginning, because a film says early whom it wants to have at home: that is kept and done once the rest has come. As soon as there are rooms a picture waits for it (missing); whatever else is asked before finds nobody
const nap = ms => new Promise(ok => setTimeout(ok, ms));

export function athome(sf, engine, crowd, load = () => import('../athome.js')) {
  const step = crowd.update.bind(crowd), calm = crowd.settle.bind(crowd), asked = []; let real = null, coming = null, lost = false;
  const begin = () => coming ??= load().then(m => { m.athome(sf, engine, crowd); real = sf.athome; for (const k in gate) if (k !== 'crowd') gate[k] = (...a) => real[k](...a); for (const [k, a] of asked) real[k](...a); }).catch(e => { lost = true; console.error('[sf] people at home', e); });
  const gate = sf.athome = { crowd, missing: () => (sf.inside && !lost ? (begin(), 1) : 0), cast: (...a) => { asked.push(['cast', a]); }, eyes: (...a) => { asked.push(['eyes', a]); }, act() {}, gaze() {}, at: () => [], round: () => -1, settle: async () => false, all: async (...a) => { while (!sf.inside) await nap(50); await begin(); return real ? real.all(...a) : []; } };
  crowd.update = (dt, clock) => { if (sf.inside) begin(); step(dt, clock); }; crowd.settle = async first => { if (sf.inside) { await begin(); real?.attach(); } return calm(first); }; return crowd;
}
