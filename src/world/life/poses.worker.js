// One batch at a time, in the order the camera asks for it. There are no meshes or pictures on this side.
// Both the page and this helper run the same walk, standing and action code on the same motion captures.
import { Vector3 } from 'three';
import { Crowd } from '../assets/folk/crowd.js';
import { Clips } from '../assets/folk/motion.js';
import { pose } from './poses.js';

let crowd;
globalThis.onmessage = async ({ data: { open, more, eye, jobs } }) => {
  try {
    if (open) {
      const { people, things, clips } = open, by = Object.fromEntries(people.map(v => [v.id, v]));
      // The solver only needs the bodies, their clips and the position of the viewer. Crowd's constructor would also open a renderer.
      crowd = Object.assign(Object.create(Crowd.prototype), { engine: { camera: { position: new Vector3() } }, A: { people, things, by }, M: new Clips(clips), acts: null });
    }
    if (more) {
      const { Acts } = await import('../assets/folk/act/index.js');
      crowd.M.join(new Clips(more.clips)); crowd.acts = new Acts(crowd, more.sizes, more.all);
    }
    crowd.engine.camera.position.fromArray(eye);
    const done = jobs.map(([body, m]) => {
      const work = pose(crowd, crowd.A.people[body], m);
      for (;;) { const q = work.next(); if (q.done) return q.value; }
    });
    postMessage({ done }, done.map(p => p.rows.buffer));
  } catch (e) { postMessage({ error: String(e.stack ?? e) }); }
};
