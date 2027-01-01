// Brings the street lamps of the whole city to light: collects them from the table of things and from the home sheet, has the helper work out what each one reaches (lamps.job.js) and hands that to the engine.
import { Lamps } from '../../engine/lamps.js';
import { KINDS } from './kinds.js';
import { work } from '../load.js';
import { placed, poleKind } from '../objects.js';

export async function light(sf, things) {
  const kinds = [], no = new Map(), posts = [], boxes = [] /* bus shelters, each with a lit poster at its end */, add = (name, x, y, z, yaw) => { if (!no.has(name)) { no.set(name, kinds.length); kinds.push(name); } posts.push(x, y, z, yaw, no.get(name)); }, D = things.D, gives = k => /^light_|^lamp_|^pole_light$|^parklet_roof$/.test(k);
  const { PARKS, POSTS, PIERS } = await import('./night/parks.js'), first = things.n - PARKS - POSTS - PIERS; // the lamps along the paths of parks stand behind the city's own, then posts in dark streets, then those on the piers
  for (let i = 0; i < things.n; i++) { const o = i * 8, k = KINDS[D[o + 4]].name; if (gives(k) && D[o + 1] > -1e4) add(i >= first && i < first + PARKS ? 'lamp_park' : k, D[o], D[o + 1], D[o + 2], D[o + 3]); else if (k === 'shelter') boxes.push(D[o], D[o + 1], D[o + 2], D[o + 3]); }
  const H = await placed(); for (const [k, l] of Object.entries(H.things)) if (gives(k)) for (const p of l) add(k, ...p); H.poles.forEach((l, li) => l.poles.forEach((p, i) => { const k = poleKind(i, li, l.poles.length); if (gives(k)) add(k, ...p); })); for (const p of sf.dress.landmarks?.ctx.lights.posts ?? []) add(...p); for (const p of sf.dress.freeways?.lights?.posts ?? []) add(...p); /* the freeways bring their own */ if (sf.dress.waterfront) for (const [x, y, z, h, arm] of (await import('./night/wharf.js')).QUAY) add('quay_' + h, x, y, z, arm * Math.PI); // an arm points south, away from its post
  const rings = [], ends = []; let n = 0; for (const h of sf.houses) { if (h.gone || h.h < 3) continue; const c = Math.cos(h.a), s = Math.sin(h.a); for (const [u, v] of h.ring) rings.push(h.o[0] + u * c + v * s, h.o[1] - u * s + v * c); ends.push(n += h.ring.length); }
  const { n: count, start, o, y, p, x0, z0 } = sf.town.T; const lamps = await new Lamps(sf.engine, await work('lamps', { name: 'street', kinds, posts: new Float32Array(posts), houses: { n: count, start, o, y, p, x0, z0 }, rings: new Float32Array(rings), ends: new Uint32Array(ends) })).build();
  // Shop windows, signs and the lamps at doors come when the sun is low: their helper goes through every house of the city, which takes some seconds. A film and a still picture wait for them (e.baking).
  const e = sf.engine, look = () => { if (!lamps.coming && e.sky.sun.y < 0.06) (e.baking ??= []).push(lamps.coming = import('./night/small.js').then(m => m.small(e, new Float32Array(boxes))).then(s => { lamps.small = s; }).catch(err => console.error('[sf] small lights', err)), import('../../engine/lamps.halo.js').then(m => new m.LampHalos(e, lamps).build()).then(h => { lamps.halos = h; }).catch(err => console.error('[sf] halos', err))); }, was = sf.onTime; sf.onTime = h => { was?.(h); look(); }; look(); return lamps;
}
