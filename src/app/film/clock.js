// Waiting for the city while a film is made: a picture is taken only once everything that belongs in it has arrived. Nothing is finished by force: whatever changes its detail does so softly, in the time of the film.
import { zoomOf } from '../../world/buildings/near.js';
import { trickle } from '../../engine/trickle.js';

// How many pieces are still under way for where the camera stands now. What has come but waits until a change of detail before it is over does not count: that ends with the pictures.
const under = o => Math.max(0, (o?.asked?.size ?? 0) - (o?.ready?.length ?? 0)), all = sf => (sf.town?.asked?.size ?? 0) + (sf.homes?.asked?.size ?? 0) + (sf.sheets?.asked?.size ?? 0);
// Rooms count only where the film goes through them or right past their windows (home() in cast.js).
// 1 while the rooms along the camera's way are not finished. Once they stood they count as finished: later the sun moves in them, and they would be waited for in vain, because their light only goes on with the next picture.
const rooms = sf => { const way = sf.inside?.path; if (!way || way.stood) return 0; way.stood = sf.inside.there(); return way.stood ? 0 : 1; };
export function missing(sf) { return under(sf.town) + under(sf.homes) + (sf.sheets?.asked?.size ?? 0) + rooms(sf) + (sf.athome?.missing?.() ?? 0) + [sf.bridge, sf.roofs, sf.yards, sf.walls, sf.zoo].reduce((n, p) => n + (typeof p?.missing === 'function' ? p.missing() : 0), 0) + (sf.coming?.() ?? 0); }
const { max } = Math, nap = ms => new Promise(ok => setTimeout(ok, ms));
// Waits for something, but not longer than so many milliseconds. Nobody draws meanwhile, and the big tables of the city go to the graphics card only with the pictures (engine/trickle.js): they are sent on from here, or whoever starts a film early would wait for them in vain.
export async function until(sf, what, most) { let done = false; const t0 = performance.now(); Promise.resolve(what).catch(() => {}).then(() => { done = true; }); while (!done && performance.now() - t0 < most) { trickle(sf.engine).flush(); await nap(8); } return done; }
// The same for what belongs to the city itself: when it goes wrong, so does the film, but a helper that never answers must not hold it up for ever.
async function soon(sf, what, most) { let wrong = null; await until(sf, Promise.resolve(what).catch(e => { wrong = e ?? new Error('something of the city could not be made'); }), most); if (wrong) throw wrong; }

// Some things come into the city only after its first picture: the rooms behind the panes, the washing on the lines, whatever stands on roofs. A film needs them before it takes its places: whoever starts it as soon as the page is there would fly through shut windows into houses without rooms. It does not wait for ever, something may have gone wrong.
// here(): whether the film is still wanted.
export async function furnished(sf, { most = 20000, here = () => true } = {}) {
  const fail = e => console.error('[sf] film', e), rooms = async () => { await (await import('../../world/interiors/page.js')).open(sf); while (!sf.inside && here()) await nap(40); }, rest = import('../../world/later.js').then(m => m.open(sf));
  await until(sf, Promise.all([rooms().catch(fail), rest.catch(fail)]), most);
}

// Loads for the camera's place without letting time pass. False when something did not come in time.
// Doors, rooms and lamps move on by one picture in all of it, however often it has to look.
// So do the lamps of dusk that a film has asked for on its way into the night (e.baking), once for each.
const baked = new WeakMap();
export async function gather(sf, most = 6000) {
  const B = sf.engine.baking; if (B && B.length !== (baked.get(B) ?? 0)) { const n = B.length; await soon(sf, Promise.all(B), sf.film?.recording ? 240000 : 20000); baked.set(B, n); } // a recording has time: what stands close to the lens is not taken before its fine version is there
  const t0 = performance.now(); let last = -1; for (;;) { trickle(sf.engine).flush(); /* nobody draws meanwhile, see until() */ sf.stream(); sf.engine.dt = 1e-9; const n = all(sf); if (!missing(sf) && n === last) return true; last = n; if (performance.now() - t0 > (rooms(sf) && most > 1000 ? max(most, 45000) : most)) return false; await nap(missing(sf) ? 3 : 0); }
}
// Arrives somewhere: everything around is there, wholly, the light has settled and nothing is left of the last picture.
// The rooms behind the panes come as they do in the page, nearest first: all of them, down to the last flat across the bay, would take minutes.
// on: the film goes on without a cut, so eyes stay used to the light they were in. here(): whether the film is still wanted; if not, hour, day and light belong to the visitor again.
export async function arrive(sf, hour, day, { rooms = sf.film?.recording ? 60000 : 5000, on = false, here = () => true, most = 120000, whole = 60000 } = {}) {
  await until(sf, sf.whole, whole); if (!here()) return; if (sf.fog) sf.fog.amount = 1; // right after its first picture the page still works on full shaders, fog, fountains and the finer street furniture; none of that may turn up in the middle of a film
  const e = sf.engine, at = () => [sf.eye ?? e.camera.position, zoomOf(e.camera.fov)], D = sf.dress; if (hour !== sf.time || day !== sf.day) sf.setTime(hour, day);
  await soon(sf, Promise.all(e.baking ?? []), most); await soon(sf, sf.sheets?.settle(...at()), most); await soon(sf, Promise.all([sf.homes?.settle(...at()), sf.town?.settle(...at()), D?.landmarks?.settle?.(), D?.people?.settle?.(), sf.photos?.sharpen(true)]), most); if (!here()) return;
  sf.inside?.hurry?.(); await sf.inside?.ready; /* the shaders of the rooms are otherwise held back: a film that begins early would look into empty windows */ const R = sf.inside, t0 = performance.now(), idle = () => !R || !(R.jobs || R.queue?.length || R.stock?.loading); for (let calm = 0; R && calm < 4 && here() && performance.now() - t0 < rooms;) { sf.stream(); calm = idle() ? calm + 1 : 0; await nap(8); } if (!here()) return;
  e.bounce?.relight(3); e.afar.relight(true); if (on) e.first = true; else e.reset();
}
