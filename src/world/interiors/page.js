// The insides in the city. import('./world/interiors/page.js').then(m => m.open(sf)) once the picture stands: from then on the houses near the camera have real rooms behind their glass, and painted ones again when it is far away.
// Nothing of the page has to change for it: the frame loop (sf.stream) and still pictures (sf.settle) are followed from here, and the panes are asked of the houses (sf.homes.panes).
import { zoomOf } from '../buildings/near.js';
import { unpack } from '../pack.js';
import { Interiors } from './index.js';

const place = (x, z) => Math.round(x * 2) + ',' + Math.round(z * 2);
// What the city's records say about each of these houses, in their order. Houses are found by where they stand, because their numbers change whenever outlines are baked anew; what is not found is guessed by the plan.
export async function facts(recs) { let list; try { [{ list }] = await unpack(await (await fetch('/world/interiors.bin')).arrayBuffer()); } catch (e) { console.error('[sf] facts of the insides', e); return []; } const at = new Map(); for (const [x, z, e] of list) at.set(place(x, z), e); return recs.map(r => at.get(place(...r.o)) ?? null); }

export async function open(sf, { helpers = Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 4) - 3)) } = {}) {
  if (sf.inside) return sf.inside; const e = sf.engine, H = sf.homes, it = sf.inside = new Interiors(e, H.recs, { known: await facts(H.recs), helpers, panes: (i, k, away) => H.panes(i, k, away) }), eye = e.camera.position, zoom = () => zoomOf(e.camera.fov); eyes(it, e);
  const { stream, settle } = sf; sf.stream = () => { stream(); it.update(eye, zoom()); }; sf.settle = async first => { await settle(first); if (!first) { it.zoom = zoom(); await it.settle(eye); } }; await it.ready; return it;
}

// A camera in a room sets itself as Interiors.camera() says. The engine writes its exposure anew in every frame, so these values take their place right before the last pass; at a door one setting turns into the other within a second.
export function eyes(it, e) {
  const last = e.pFinal, G = last.uniforms.uGrade.value, WB = last.uniforms.uWB.value, K = e.exposure.uKey.value, colour = G.y, glare = K.z, draw = last.render.bind(last), now = Array(8).fill(0); let k = 0;
  last.render = (...a) => {
    const room = it.open && it.at(e.camera.position), c = room && it.camera(room), t = it.still || !(e.dt > 1e-5) ? 1 : 1 - Math.exp(-e.dt / 0.28); K.z = glare; G.y = colour;
    if (c) { const v = [...c.key, c.contrast, c.colour, ...c.wb], s = k < 0.01 ? 1 : t; for (let i = 0; i < 8; i++) now[i] += (v[i] - now[i]) * s; } k += ((c ? 1 : 0) - k) * t; if (k < 0.004) k = 0;
    if (k) { const m = (x, y) => x + (y - x) * k; K.y = m(K.y, now[0]); K.z = m(glare, now[1]); K.w = m(K.w, now[2]); G.y = m(colour, now[4]); e.picture(m(G.x, now[3])); if (WB.y > 0.05) WB.set(WB.x * m(1, now[5]), WB.y * m(1, now[6]), WB.z * m(1, now[7])); } draw(...a);
  };
}
