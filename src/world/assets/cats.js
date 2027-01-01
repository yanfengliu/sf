// Cats: one near the lens with every hair of its coat (film, window sills), and the cats of the city. How they are made: docs/work/cats.md.
//   const C = await open(sf);  const c = await C.cat({ coat: 'orange', pose: 'drape', at: [x, y, z], dir: 0.16, keys });  c.set(clock);  c.remove();
let made = null;
export const patience = { near: 120000, city: 60000 }; // ms after which a helper that says nothing is given up: one that grows a cat near the lens, one that grows those of the city
// What could not be loaded once is asked for again the next time.
export const open = sf => made ??= load(sf).catch(e => { made = null; throw e; });
async function load(sf) {
  const [{ Near }, { hold, lift, DOZE }] = await Promise.all([import('./cats/near.js'), import('./cats/still.js')]), jobs = new Map(), going = new Set(), helper = () => new Worker(new URL('./cats/build.worker.js', import.meta.url), { type: 'module' }); let w = null, k = 0, clock = 0;
  // One that says nothing is given up: whoever waits for a cat of it is told so, and the next cat gets a new helper
  const listen = () => { clearTimeout(clock); if (jobs.size) clock = setTimeout(() => { const l = [...jobs.values()]; jobs.clear(); w?.terminate(); w = null; for (const j of l) j[1](new Error('cats: the helper says nothing')); }, patience.city); };
  // The cats of the city: one helper, one cat after the other
  const grown = async o => { while (going.size) await Promise.allSettled([...going]); return new Promise((ok, no) => { w ??= Object.assign(helper(), { onmessage: ({ data: d }) => { const j = jobs.get(d.id); jobs.delete(d.id); listen(); if (!jobs.size) { w.terminate(); w = null; } d.error ? j[1](new Error('cat: ' + d.error)) : j[0](d.cat); }, onerror: e => { for (const j of jobs.values()) j[1](new Error('cats: ' + e.message)); jobs.clear(); w = null; } }); jobs.set(k, [ok, no]); w.postMessage({ id: k++, ...o }); listen(); }); };
  // A cat the lens comes close to waits for nobody: it has two helpers of its own (one on a small machine), and those of the city wait until it is there
  const first = o => { const two = (navigator.hardwareConcurrency ?? 2) > 2, own = two ? [helper(), helper()] : [helper()]; let late = 0; const p = new Promise((ok, no) => { late = setTimeout(() => no(new Error('cat: the helper says nothing')), patience.near); for (const h of own) h.onerror = e => no(new Error('cat: ' + e.message)); own[0].onmessage = ({ data: d }) => d.error ? no(new Error('cat: ' + d.error)) : ok(d.cat); if (!two) return own[0].postMessage({ id: 0, ...o }); const { port1, port2 } = new MessageChannel(); own[0].postMessage({ id: 0, ...o, half: 0, port: port1 }, [port1]); own[1].postMessage({ ...o, half: 1, port: port2 }, [port2]); }).finally(() => { clearTimeout(late); going.delete(p); for (const h of own) h.terminate(); }); going.add(p); return p; };
  // One cat near the lens. kind: 'short' or 'long' hair. coat: see cats/coats.js. pose: a name from cats/pose.js. at: where its frame stands (for 'drape' the middle of the top of the chair's back), dir: the way it looks ahead, 0 is +z, turning to +x.
  // keys: [{ t: clock, open: [left, right], ear, head, look, tail, pupil, third, gaze }] (cats/still.js). seen: places of the lens in the city; what none of them can see grows no hair. indoors: false for a cat under the sky.
  const cat = async ({ kind = 'short', coat = 'orange', seed = 3, pose = 'drape', at = [0, 0, 0], dir = 0, size = 1, keys = null, base = DOZE, seen = null, thick = 1, loose = 14, indoors = true, lively = 1, behind = null } = {}) => {
    const s = Math.sin(dir), c = Math.cos(dir), own = p => { const x = p[0] - at[0], z = p[2] - at[2]; return [(x * c - z * s) * 1000 / size, (p[1] - at[1]) * 1000 / size, (x * s + z * c) * 1000 / size]; };
    const up = lift(keys), d = await first({ build: kind, coat, seed, pose, thick, lift: up, cloud: indoors, loose: indoors ? loose : 0, seen: seen?.map(own) }), I = sf.inside, n = new Near(sf.engine, d, { light: indoors ? I?.light ?? null : null, room: p => I?.at({ x: p[0], y: p[1] + 0.1, z: p[2] }) ?? null, at, dir, size, state: hold({ seed, keys, base, lively, grown: up }), pane: behind }); await n.open(); return n;
  };
  return { cat, grown };
}
// The cats of the ordinary city (cats/town.js). In src/world/later.js: cats: async (sf, soft) => { const c = await (await import('./assets/cats.js')).town(sf, soft); return (dt, clock) => c.update(dt, clock); },
export const town = async (sf, soft = true) => { const [{ Town }, { grown }, { placed }] = await Promise.all([import('./cats/town.js'), open(sf), import('../objects.js')]), t = sf.cats = new Town(sf, grown, await placed().catch(() => null)); if (!soft && sf.settle) { const { settle } = sf; sf.settle = async first => { await settle(first); if (!first) await t.all(); }; } return t; }; // without soft: still pictures, everybody is there at once
export const stage = async (sf, engine) => (await import('./cats/stage.js')).stage(sf, engine, await open(sf));
