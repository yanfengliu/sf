// What comes into the city once its first picture stands: washing on the lines, things on the roofs, birds, cats, bees. One part after the other and each in a quiet moment, so that the start takes no longer and the picture does not stutter. A part that fails is reported and left out, the others come all the same.
// A new part is one entry in PARTS: its name and a function that opens it (sf, soft). If that gives back a function, it is called before every picture, once everybody has moved: (dt, clock) => …
// The page, a film and a test may all ask for it: it is done once. soft: somebody is looking around already. Without it (?still) nothing has to wait.
export const PARTS = {
  bridge: async sf => { (await import('./assets/landmarks/bridge/index.js')).open(sf); }, // its own steel, once a metre of it covers more than two pixels
  washing: async (sf, soft) => { const { Yards } = await import('./assets/yards.js'), y = new Yards(sf.engine); if (!await y.open(undefined, { soft, ground: sf.groundAt, roofs: () => sf.roofs?.blocks, now: () => [sf.time, sf.day] })) return; sf.yards = y; return () => y.update(sf.time, sf.day, sf.engine.camera.position); },
  roofs: async (sf, soft) => { await (await import('./assets/roofs.js')).open(sf, sf.engine, soft); }, // chimneys, flues, skylights, terraces, cables and the surface of the roofs
  walls: async (sf, soft) => (await import('./buildings/walls.js')).open(sf, soft), // bricks one could touch, on the houses within some metres of the lens
  bees: async sf => { const t = await (await import('./assets/garden/small/town.js')).town(sf); return (dt, clock) => t.update(dt, clock); }, // bees and bumblebees at the flower beds, now and then a butterfly
  cats: async (sf, soft) => { const c = await (await import('./assets/cats.js')).town(sf, soft); return (dt, clock) => c.update(dt, clock); }, // on garden walls and before street doors, none in busy streets; hidden while a film runs
  zoo: async (sf, soft) => (await import('../../regions/lake-merced/zoo/live.js')).open(sf, soft), // the meadow of the zoo's Savanna with its grass and its animals, fetched within 230 m of it
  leaves: async (sf, soft) => { await (await import('./assets/trees.js')).closeUp?.(sf, soft); }, // every leaf by itself in the crowns next to the lens, fallen ones round the trees
  harbours: async (sf, soft) => (await import('../../regions/marina/harbour/near.js')).open(sf, soft), // the yacht harbours of the Marina and South Beach and the floating homes of Mission Creek, built once somebody comes within 2.6 km of one
};

const nap = ms => new Promise(ok => setTimeout(ok, ms)), quiet = () => new Promise(ok => globalThis.requestIdleCallback ? requestIdleCallback(ok, { timeout: 2000 }) : setTimeout(ok, 20));
let all = null;
export const open = (sf, { soft = true } = {}) => all ??= bring(sf, PARTS, soft);

export async function bring(sf, parts, soft, say = console.error) {
  const moves = new Map(), t0 = performance.now(), wait = 60000; let left = Object.keys(parts).length; sf.coming = () => performance.now() - t0 < wait ? left : 0; /* how many are still to come: a film waits for them (missing in app/film/clock.js), but for a minute at most */ sf.later = (dt, clock) => { for (const [name, move] of moves) try { move(dt, clock); } catch (e) { moves.delete(name); say(`[sf] ${name} stands still`, e); } };
  for (let k = 0; soft && !sf.soft && k < 200; k++) await nap(100); // the page itself works on for some seconds after its first picture. Twenty at most: nothing is to wait for something that has gone wrong
  for (const [name, part] of Object.entries(parts)) { if (soft) await quiet(); try { const move = await part(sf, soft); if (move) moves.set(name, move); } catch (e) { say(`[sf] ${name}`, e); } left--; }
  return [...moves.keys()];
}
