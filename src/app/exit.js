import * as THREE from 'three';
import { EYE } from './controls.js';
import { through } from './finders.js';
import { frame } from './frame.js';

// The way out of a building. While the camera is in a room the page shows one button, and that or Esc leads outside at once: the room dissolves into the house as it looks from the street. Nobody has to find the front door, and nobody flies through a ceiling.
//   const x = new Exit(sf, button)
//   x.leave()                to where one came from: back into the air if the house can be seen from there, onto the pavement for whoever came in on foot, otherwise in front of the house
//   x.leave({ fly: true })   in front of the house and in the air, whatever was before (key F)
//   x.out(v)                 for flights that begin in a room: they start in front of the house. v: where the flight goes
//   x.update(dt)             every frame, after the picture
//   x.h                      the house the camera is in (world/interiors), or null
const NEAR = 300, HOLD = 5, FADE = 420; // metres from which one still finds the house again; pictures the new view gets to settle; milliseconds of the dissolve
const _d = new THREE.Vector3(), { hypot, abs, atan2 } = Math;

export class Exit {
  constructor(sf, button) {
    Object.assign(this, { sf, button, h: null, t: 0, on: false, gate: null, known: false, before: { p: new THREE.Vector3(), q: new THREE.Quaternion(), fov: 50, mode: 'fly' }, held: -1 });
    const s = this.sheet = document.createElement('canvas'); s.id = 'cut'; s.hidden = true; s.width = s.height = 0; document.getElementById('c').after(s); this.pen = s.getContext('2d', { alpha: false });
    button.addEventListener('click', () => { this.leave(); sf.controls.el.focus({ preventScroll: true }); });
    // One step back at a time: Esc first closes a label or the panel, then leaves the house. Ahead of whoever closes them (select.js), or both would happen at once.
    addEventListener('keydown', ev => { if (ev.code !== 'Escape' || ev.repeat || sf.film?.on || sf.select.item || sf.panel?.open) return; this.leave(); }, { capture: true });
  }

  // The house the camera is in, on foot or not.
  where() { const I = this.sf.inside, c = this.sf.controls; return I?.open && c ? I.walker?.h ?? I.at(c.cam.position)?.h ?? null : null; }
  // An open public hall already has a floor, walls and usable doors.
  // It can be reached on foot without entering the room simulation.
  visit() { return this.sf.controls ? this.sf.dress?.landmarks?.works?.visitAt?.(this.sf.controls.cam.position) ?? null : null; }
  enter(visit) {
    // Short flights travel in a straight line. From behind the entrance
    // that could cross a wall or ceiling. Dissolve to the street instead.
    const c = this.sf.controls, p = c.cam.position, { outside, inside } = visit;
    const x = p.x - outside.at[0], z = p.z - outside.at[1];
    const through = () => c.flyTo(inside, () => c.setMode('walk'));
    if (Math.hypot(x, z) <= 25 && x * (inside.at[0] - outside.at[0]) + z * (inside.at[1] - outside.at[1]) > 0) {
      this.cut(outside);
      through();
    } else c.flyTo(outside, through);
  }
  update(dt) {
    const { sf } = this, c = sf.controls, h = this.where(), was = this.h, visit = !h && this.visit();
    this.t = (h && h === was) || (visit && visit === this.hall) ? this.t + dt : 0;
    this.h = h; this.hall = visit;
    if (h && h !== was) this.gate = this.nearest(h);
    const on = !!(h || visit) && this.t > 0.15 && !c.trip; if (on !== this.on) { this.on = on; this.button.classList.toggle('on', on); document.body.classList.toggle('inside', on); }
    // The last view from outside that somebody chose, not one from the way in.
    if (!h && !visit && !c.trip && !sf.inside?.walker?.going) { this.known = !c.follow.on; const b = this.before, { position: p, quaternion: q, fov } = c.cam; b.p.copy(p); b.q.copy(q); b.fov = fov; b.mode = c.mode; }
    if (this.held >= 0 && ++this.held > HOLD) {
      this.held = -1;
      const s = this.sheet;
      s.style.transition = `opacity ${FADE}ms ease-in-out`;
      s.style.opacity = 0;
      clearTimeout(this.end);
      this.end = setTimeout(() => {
        // A hidden canvas still holds the full indoor picture. Drop it
        // after the dissolve. A new cut cancels this timer before reuse.
        s.hidden = true;
        s.width = s.height = 0;
      }, FADE + 60);
    }
  }

  leave({ fly = false } = {}) {
    const h = this.where(), c = this.sf.controls; if (!h) {
      const visit = this.visit();
      if (!visit || (fly && c.mode === 'fly')) return false;
      this.cut(visit.outside);
      c.setMode(fly ? 'fly' : 'walk');
      return true;
    }
    const b = this.before, d = this.door(h);
    if (!fly && this.known && b.mode === 'walk' && d) { this.cut(this.pavement(d)); c.setMode('walk'); return true; }
    const v = this.front(h, d); this.cut(v); if (fly || !this.known || b.mode === 'walk') return true;
    // Back to the view one came from, if the house is somewhere in it.
    const x = v.look[0] - b.p.x, y = v.look[1] - b.p.y, z = v.look[2] - b.p.z, l = hypot(x, y, z), f = _d.set(0, 0, -1).applyQuaternion(b.q); if (l < NEAR && (x * f.x + y * f.y + z * f.z) / l > 0.75) c.flyTo({ at: [b.p.x, b.p.z], y: b.p.y, look: [b.p.x + f.x * 10, b.p.y + f.y * 10, b.p.z + f.z * 10], fov: b.fov }); return true;
  }
  out(v) {
    const h = this.where(), visit = !h && this.visit();
    if (visit && !visit.contains(v.at[0], v.y ?? 1e9, v.at[1])) this.cut(visit.outside);
    if (h && this.sf.inside.at({ x: v.at[0], y: v.y ?? 1e9, z: v.at[1] })?.h !== h) this.cut(this.front(h, this.door(h))); }

  // ---- where to
  // The street door next to where the camera is, in the plan of the house.
  nearest(h) { const W = h.ways, p = this.sf.controls.cam.position; if (!W?.gates.length) return null; const [x, z] = W.toPlan(p.x, p.z), far = g => hypot(g.at[0] - x, g.at[1] - z) + abs(g.y - (p.y - EYE - h.y)) * 2; return W.gates.reduce((a, b) => (far(b) < far(a) ? b : a)); }
  // The street door to leave by: the one somebody came in by, seen in the world. n: the way out.
  door(h) {
    const W = h.ways, gate = W?.gates.includes(this.gate) ? this.gate : this.nearest(h);
    if (!gate) return null;
    const g = gate.mouth ?? gate;
    const [x, z] = W.toWorld(...g.at), [a, b] = W.toWorld(g.at[0] - g.n[0], g.at[1] - g.n[1]);
    return { x, z, y: h.y + g.y, n: [a - x, b - z], reach: g.reach, passage: !!gate.mouth };
  }
  pavement(d) {
    const sf = this.sf, S = sf.solids, [nx, nz] = d.n;
    // A raised courtyard ends at the foot of its passage. Its narrow
    // public stair runs across the opening, with a rail on the far side.
    if (d.passage) {
      const x = d.x + .36 * nx, z = d.z + .36 * nz, y = sf.groundAt(x, z) + EYE;
      const side = sf.groundAt(x + nz, z - nx) <= sf.groundAt(x - nz, z + nx) ? 1 : -1;
      return { at: [x, z], y, look: [x + 4 * nz * side, y - .9, z - 4 * nx * side], fov: 60 };
    }
    const trees = sf.dress?.trees?.forest, bushes = sf.dress?.bushes;
    let best, cost = Infinity;
    // Prefer the normal view straight out from the entrance. A garden
    // may leave a walk along the facade with a hedge on either side.
    // Test both the first step and the space behind the walker for the
    // camera. This search runs once on exit, never during a frame of walking.
    for (const distance of [2.4, 2, 1.6, 1.2]) {
      const x = d.x + nx * (distance + d.reach), z = d.z + nz * (distance + d.reach);
      if (S?.inside(x, z)) continue;
      const y = sf.groundAt(x, z) + EYE;
      for (const angle of [0, .55, -.55, 1, -1, 1.35, -1.35, Math.PI / 2, -Math.PI / 2]) {
        const a = Math.cos(angle), b = Math.sin(angle), u = nx * a - nz * b, v = nz * a + nx * b;
        let score = abs(angle) * .18 + (2.4 - distance) * .4;
        if (score >= cost) continue;
        for (const k of [.45, 1.1, 1.8]) {
          const X = x + k * u, Z = z + k * v;
          if (S?.inside(X, Z) || abs(sf.groundAt(X, Z) + EYE - y) > .25 + k * .42) { score += 8 / k; break; }
        }
        if (score >= cost) continue;
        const eye = [x, y - .28, z], ahead = [x + u * 3, y - .13, z + v * 3];
        const back = [x - u * 3.25 - v * .31, y - .14, z - v * 3.25 + u * .31];
        for (const f of [trees, bushes]) {
          for (const [l, r] of through(f, eye, ahead)) score += 6 * (Math.min(1, r) - Math.max(0, l));
          for (const [l, r] of through(f, eye, back)) score += 4 * (Math.min(1, r) - Math.max(0, l));
        }
        if (score < cost) {
          cost = score;
          best = { at: [x, z], y, look: [x + u * 10, y - .4, z + v * 10], fov: 60 };
          if (!score) return best;
        }
      }
    }
    if (best) return best;
    const x = d.x + nx * (.8 + d.reach), z = d.z + nz * (.8 + d.reach), y = sf.groundAt(x, z) + EYE;
    return { at: [x, z], y, look: [x + nx * 10, y - .4, z + nz * 10], fov: 60 };
  }
  // From across the street, with the foot of the door in the picture: a house that climbs a hill is much taller than its front.
  front(h, d) {
    const p = this.sf.controls.cam.position, v = frame(this.sf, { x: p.x, z: p.z, door: d && [d.x, d.z, atan2(-d.n[0], -d.n[1])] }); if (!d) return v;
    const flat = hypot(v.look[0] - v.at[0], v.look[2] - v.at[1]), most = atan2(d.y - v.y, hypot(d.x - v.at[0], d.z - v.at[1])) + 0.33; if (atan2(v.look[1] - v.y, flat) > most) v.look = [v.look[0], v.y + Math.tan(most) * flat, v.look[2]]; return v;
  }

  // ---- the dissolve
  // The room stays on a sheet over the picture until the view from outside has settled, then it fades.
  cut(v) {
    const { sf, sheet: s } = this, e = sf.engine, c = sf.controls, gl = e.r.domElement, w = sf.inside?.walker; e.render(1e-6, sf.clock); if (s.width !== gl.width || s.height !== gl.height) { s.width = gl.width; s.height = gl.height; } this.pen.drawImage(gl, 0, 0); clearTimeout(this.end); s.style.transition = 'none'; s.style.opacity = 1; s.hidden = false; this.held = 0;
    if (w?.going) w.stop('left'); c.follow.stop(); c.free(); w?.leave(); sf.setView(v); sf.stream(); e.render(1e-6, sf.clock); /* no time passes: eyes are used to the daylight at once (world/interiors/page.js) */ this.h = null; this.t = 0;
  }
}
