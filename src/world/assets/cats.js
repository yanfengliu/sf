// Cats: one near the lens with every hair of its coat (film, window sills), and the cats of the city. How they are made: docs/work/cats.md.
//   const C = await open(sf);  const c = await C.cat({ coat: 'orange', pose: 'drape', at: [x, y, z], dir: 0.16, keys });  c.set(clock);  c.remove();
let made = null;
// What could not be loaded once is asked for again the next time.
export const open = sf => made ??= load(sf).catch(e => { made = null; throw e; });
async function load(sf) {
  const [{ Near }, { hold, DOZE }] = await Promise.all([import('./cats/near.js'), import('./cats/still.js')]), jobs = new Map(); let w = null, k = 0;
  const grown = o => new Promise((ok, no) => { w ??= Object.assign(new Worker(new URL('./cats/build.worker.js', import.meta.url), { type: 'module' }), { onmessage: ({ data: d }) => { const j = jobs.get(d.id); jobs.delete(d.id); if (!jobs.size) { w.terminate(); w = null; } d.error ? j[1](new Error('cat: ' + d.error)) : j[0](d.cat); }, onerror: e => { for (const j of jobs.values()) j[1](new Error('cats: ' + e.message)); jobs.clear(); w = null; } }); jobs.set(k, [ok, no]); w.postMessage({ id: k++, ...o }); });
  // One cat near the lens. kind: 'short' or 'long' hair. coat: see cats/coats.js. pose: a name from cats/pose.js. at: where its frame stands (for 'drape' the middle of the top of the chair's back), dir: the way it looks ahead, 0 is +z, turning to +x.
  // keys: [{ t: clock, open: [left, right], ear, head, tail, pupil, third, gaze }] (cats/still.js). seen: places of the lens in the city; what none of them can see grows no hair. indoors: false for a cat under the sky.
  const cat = async ({ kind = 'short', coat = 'orange', seed = 3, pose = 'drape', at = [0, 0, 0], dir = 0, size = 1, keys = null, base = DOZE, seen = null, thick = 1, indoors = true, lively = 1 } = {}) => {
    const s = Math.sin(dir), c = Math.cos(dir), own = p => { const x = p[0] - at[0], z = p[2] - at[2]; return [(x * c - z * s) * 1000 / size, (p[1] - at[1]) * 1000 / size, (x * s + z * c) * 1000 / size]; };
    const d = await grown({ build: kind, coat, seed, pose, thick, seen: seen?.map(own) }), I = sf.inside, n = new Near(sf.engine, d, { light: indoors ? I?.light ?? null : null, room: p => I?.at({ x: p[0], y: p[1] + 0.1, z: p[2] }) ?? null, at, dir, size, state: hold({ seed, keys, base, lively }) }); await n.open(); return n;
  };
  return { cat, grown };
}
// The cats of the ordinary city (cats/town.js). In src/world/later.js: cats: async (sf, soft) => { const c = await (await import('./assets/cats.js')).town(sf, soft); return (dt, clock) => c.update(dt, clock); },
export const town = async (sf, soft = true) => { const [{ Town }, { grown }] = await Promise.all([import('./cats/town.js'), open(sf)]), t = sf.cats = new Town(sf, grown); if (!soft && sf.settle) { const { settle } = sf; sf.settle = async first => { await settle(first); if (!first) await t.all(); }; } return t; }; // without soft: still pictures, everybody is there at once
export const stage = async (sf, engine) => (await import('./cats/stage.js')).stage(sf, engine, await open(sf));
