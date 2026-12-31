import { GG, LG, TL } from './plan.js';

// The Golden Gate Bridge from close by: rivets, rails, saddles, bands, and who works up there. The bridge that stands from the start (../bridges.js) stays as it is until a metre of it covers more than NEAR pixels; then all this is fetched, built in a helper (close.worker.js) and shown (close.js). Until then it costs one look at the distance for every picture.
//   open(sf)           once, whenever there is time after the first picture. sf.bridge is what it gives back
//   bridge.missing()   for a film: 1 while something that belongs into the picture is still on its way
//   bridge.ready()     fetches everything now, wherever the camera is
// NEAR, MEN: from how many pixels for a metre on there are the fine parts, and the people
const NEAR = 2.4, MEN = Infinity;
export function open(sf) {
  const e = sf.engine; if (sf.bridge) return sf.bridge; let wait = null, close = null, men = null, asked = null;
  // Pixels that a metre of the nearest part of the bridge covers.
  const scale = (p, k) => { const s = (p.x - GG.x) * GG.ux + (p.z - GG.z) * GG.uz, t = Math.abs((p.x - GG.x) * -GG.uz + (p.z - GG.z) * GG.ux) - TL - 3; return k / Math.max(1, Math.hypot(Math.max(0, -341 - s, s - LG - 341), Math.max(0, t), Math.max(0, p.y - 233))); }, zoom = cam => cam.projectionMatrix.elements[5] * 0.5 * e.h, near = () => scale(e.camera.position, zoom(e.camera)) > NEAR;
  const B = sf.bridge = { shadow() {}, get close() { return close; },
    ready() { return wait ??= import('./close.js').then(m => m.Close.make(e)).then(c => { close = c; B.came = true; }).catch(x => console.error('[bridge]', x)); },
    missing() { if (close || !near()) return 0; B.ready(); return 1; },
    // Who works up there (men.js), once somebody looks closely
    crew() { return asked ??= import('./men.js').then(async m => { const c = new m.Crew(sf); await c.ready; return men = c; }); },
    flush() { men?.flush(!!B.on || !!men.film); },
    main(cam) { const on = scale(cam.position, zoom(cam)) > NEAR * (B.on ? 0.9 : 1); if (on && !wait) (e.baking ??= []).push(B.ready()); if (!close) return; if (!on) { if (B.on) close.rest(); B.on = false; return; } close.main(cam, e.dt || 1 / 60, e.first || !!e.shutter && !B.on); B.on = true; const k = zoom(cam); if (!asked && scale(cam.position, k) > MEN && (sf.dress?.people ?? sf.crowd)) (e.baking ??= []).push(B.crew()); men?.main(cam.position, k); } };
  e.sets.push(B); return B;
}
