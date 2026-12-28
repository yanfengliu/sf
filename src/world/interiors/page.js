// The insides in the city. import('./world/interiors/page.js').then(m => m.open(sf)) once the picture stands: from then on the houses near the camera have real rooms behind their glass, and painted ones again when it is far away.
// Nothing of the page has to change for it: the frame loop (sf.stream) and still pictures (sf.settle) are followed from here, and the panes are asked of the houses (sf.homes.panes).
import { zoomOf } from '../buildings/near.js';
import { unpack } from '../pack.js';
import { Interiors } from './index.js';
import { Walker } from './enter.js';
import { place } from './stock.js';

// What the city's records say about each of these houses, in their order. Houses are found by where they stand, because their numbers change whenever outlines are baked anew; what is not found is guessed by the plan.
async function told(file) { const [{ list }] = await unpack(await (await fetch(file)).arrayBuffer()), at = new Map(); for (const [x, z, e] of list) at.set(place(x, z), e); return at; }
export async function facts(recs) { try { const at = await told('/world/interiors.bin'); return recs.map(r => at.get(place(...r.o)) ?? null); } catch (e) { console.error('[sf] facts of the insides', e); return []; } }

// However often it is asked for, there is one set of rooms: two would lie in each other, lit from one table.
let soon = null;
export const open = (sf, how) => soon ??= start(sf, how).catch(e => { soon = null; throw e; });
// After its first picture the page works on for some seconds, until sf.soft and a little longer for cars and lamps. Twenty at most: rooms are not to wait for something that has gone wrong.
async function settled(sf) { const wait = ms => new Promise(ok => setTimeout(ok, ms)); for (let k = 0; !sf.soft && k < 200; k++) await wait(100); await wait(2000); }
async function start(sf, { helpers = Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 4) - 3)) } = {}) {
  const e = sf.engine, H = sf.homes, it = sf.inside = new Interiors(e, H.recs, { known: await facts(H.recs), helpers, panes: (i, k, away) => H.panes(i, k, away), whole: i => H.near.has(i), street: H.doors ?? null, town: sf.town ?? null, sheet: name => told(`/world/interiors/${name}.bin`), quiet: sf.ready ? settled(sf) : null }), eye = e.camera.position, zoom = () => zoomOf(e.camera.fov); eyes(it, e);
  const walker = it.walker = new Walker(sf, it), { stream, settle } = sf; sf.stream = () => { walker.tie(sf.controls); stream(); it.update(eye, zoom()); }; sf.settle = async first => { await settle(first); if (!first) { it.zoom = zoom(); await it.settle(eye); } }; await it.ready; return it;
}

// A camera in a room sets itself as Interiors.camera() says. The engine writes its exposure anew in every frame, so these values take their place right before the last pass; at a door one setting turns into the other within a second. What the engine measures of the picture lags behind for longer than that, so right after a door it counts for nothing and then more and more: nobody is dazzled by a room only because the street was dark.
export function eyes(it, e) {
  const last = e.pFinal, G = last.uniforms.uGrade.value, WB = last.uniforms.uWB.value, K = e.exposure.uKey.value, colour = G.y, glare = K.z, draw = last.render.bind(last), now = Array(9).fill(0); let k = 0, was = null, calm = 9;
  last.render = (...a) => {
    const p = e.walker ?? e.camera.position;
    const w = e.walker && it.walker;
    const inside = w?.h?.rooms.get(w.room);
    // A trailing camera still sees the sunlit street while the walker
    // approaches a recessed door. Adapt to the hall at the threshold.
    const outside = w && (!w.h || w.room < 0 && w.gates.some(({ h, g }) =>
      w.h === h && w.outside(g, w.x, w.z) > .18 && Math.hypot(w.x - g.at[0], w.z - g.at[1]) < g.reach + .5));
    const room = it.open && !outside && (inside?.slot >= 0 ? inside : it.sight(p));
    const c = room && it.camera(room, p), t = it.still || !(e.dt > 1e-5) ? 1 : 1 - Math.exp(-e.dt / 0.28); K.z = glare; G.y = colour; const to = c ? c.key[0] : K.x; calm = t === 1 || was === null ? 9 : (c || k) && Math.abs(to - was) > 1 ? 0 : calm + e.dt; was = to;
    it.eye = c ? { raw: K.x, key: c.key, wb: c.wb } : null; if (c) { const v = [...c.key, c.contrast, c.colour, ...c.wb], s = k < 0.01 ? 1 : t; for (let i = 0; i < 9; i++) now[i] += (v[i] - now[i]) * s; } k += ((c ? 1 : 0) - k) * t; if (k < 0.004) k = 0;
    if (k) { const m = (x, y) => x + (y - x) * k; K.x = m(K.x, now[0]); if (e.walker && it.eye) it.eye.adapted = K.x; K.y = m(K.y, now[1]); K.z = m(glare, now[2]); K.w = m(K.w, now[3]); G.y = m(colour, now[5]); e.picture(m(G.x, now[4])); if (WB.y > 0.05) WB.set(WB.x * m(1, now[6]), WB.y * m(1, now[7]), WB.z * m(1, now[8])); } if (calm < 2.2) { const s = Math.max(0, Math.min(1, (calm - 0.2) / 2)), f = s * s * (3 - 2 * s); K.y *= f; K.z *= f; } draw(...a);
  };
}
