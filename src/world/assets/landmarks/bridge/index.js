import { GG, LG, TL } from './plan.js';

// The Golden Gate Bridge from close by: rivets, rails, saddles, bands, and who works up there. The bridge that stands from the start (../bridges.js) stays as it is until a metre of it covers more than NEAR pixels; then all this is fetched, built in a helper (close.worker.js) and shown (close.js). Until then it costs one look at the distance for every picture.
//   open(sf)           once, whenever there is time after the first picture. sf.bridge is what it gives back
//   bridge.missing()   for a film: 1 while something that belongs into the picture is still on its way
//   bridge.ready()     fetches everything now, wherever the camera is
// If it cannot be fetched, the bridge stays as it stands and nobody waits for it: it is asked for once more after AGAIN milliseconds. What has not answered after LONG of them never will: at that moment whoever waits for it goes on, and its helper is sent away. What comes even later than that finds a signal that is over and makes nothing: every step asks before it begins.
// NEAR, MEN: from how many pixels for a metre on there are the fine parts, and the people
const NEAR = 2.4, MEN = 6, AGAIN = 6000, LONG = 60000, timer = (f, ms) => { const t = setTimeout(f, ms); return () => clearTimeout(t); };
export function open(sf, { parts = () => import('./close.js'), people = () => import('./men.js'), now = () => performance.now(), after = timer, say = console.error } = {}) {
  const e = sf.engine; if (sf.bridge) return sf.bridge; let wait = null, close = null, men = null, asked = null, again = 0, lost = 0, late = false;
  // Does something that has LONG milliseconds to be done. run gets a signal that says when they are over.
  const within = run => new Promise((ok, no) => { const stop = new AbortController(), calm = after(() => { late = true; const x = new Error('no answer'); no(x); stop.abort(x); }, LONG); Promise.resolve(stop.signal).then(run).then(ok, no).finally(calm); });
  // Pixels that a metre of the nearest part of the bridge covers.
  const scale = (p, k) => { const s = (p.x - GG.x) * GG.ux + (p.z - GG.z) * GG.uz, t = Math.abs((p.x - GG.x) * -GG.uz + (p.z - GG.z) * GG.ux) - TL - 3; return k / Math.max(1, Math.hypot(Math.max(0, -341 - s, s - LG - 341), Math.max(0, t), Math.max(0, p.y - 233))); }, zoom = cam => cam.projectionMatrix.elements[5] * 0.5 * e.h, near = () => scale(e.camera.position, zoom(e.camera)) > NEAR;
  const B = sf.bridge = { shadow() {}, get close() { return close; },
    ready() { if (again && now() >= again) { again = 0; wait = null; } return wait ??= within(async stop => { const m = await parts(); stop.throwIfAborted(); return m.Close.make(e, stop); }).then(c => { close = c; B.came = true; }).catch(x => { again = ++lost > 1 ? Infinity : now() + AGAIN; say('[bridge]', x); }); },
    missing() { if (close || !near()) return 0; B.ready(); return again || late ? 0 : 1; },
    // Who works up there (men.js), once somebody looks closely
    crew() { return asked ??= within(async stop => { const m = await people(); stop.throwIfAborted(); return m.Crew.make(sf, stop); }).then(c => men = c).catch(x => { say('[bridge] who works there', x); return null; }); },
    flush() { men?.flush(!!B.on || !!men.film); },
    main(cam) { const on = scale(cam.position, zoom(cam)) > NEAR * (B.on ? 0.9 : 1); if (on && !close) { const was = wait, p = B.ready(); if (p !== was) (e.baking ??= []).push(p); } if (!close) return; if (!on) { if (B.on) close.rest(); B.on = false; return; } close.main(cam, e.dt || 1 / 60, e.first || !!e.shutter && !B.on); B.on = true; const k = zoom(cam); if (!asked && scale(cam.position, k) > MEN && (sf.dress?.people ?? sf.crowd)) (e.baking ??= []).push(B.crew()); men?.main(cam.position, k); } };
  e.sets.push(B); return B;
}
