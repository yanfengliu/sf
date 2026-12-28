// Use the front overhang and track of the actual model. Roll, then pitch
// and finally yaw, in the same order as the parked-car vertex shader.
import { Shape } from '../../../src/world/assets/cars/body.js';
import { SPECS } from '../../../src/world/assets/cars/specs.js';

const wheels = SPECS.map(o => {
  const t = o.track ?? new Shape(o).track;
  const f = o.L / 2 - o.fa;
  return [[f, -t], [f, t], [f - o.wb, -t], [f - o.wb, t]];
});

// at(x, z, true) returns the ground beneath a tyre. base is the height
// reference in land.bin. Test the quantized angles used on the page.
export function wheelFit(at, base) {
  function supports(q, p, r) {
    const cp = Math.cos(p), sp = Math.sin(p), cr = Math.cos(r), sr = Math.sin(r);
    return wheels[q.model].map(([f, t]) => {
      const side = t * cr - .001 * sr, y = t * sr + .001 * cr, front = f * cp - y * sp;
      const [h] = at(q.x + q.dx * front - q.dz * side, q.z + q.dz * front + q.dx * side, true);
      return h - f * sp - y * cp;
    });
  }
  function balance(q) {
    const ref = base(q.x, q.z), [[, b]] = wheels[q.model];
    const raw = supports(q, 0, 0), wb = SPECS[q.model].wb;
    const a = Math.atan2((raw[0] + raw[1] - raw[2] - raw[3]) / 2, wb);
    const r = Math.atan2((raw[1] + raw[3] - raw[0] - raw[2]) / 2, -2 * b);
    let best;
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
      const pitch = (Math.round(a * 200) + i) / 200, roll = (Math.round(r * 200) + j) / 200;
      if (Math.abs(pitch) > .245 || Math.abs(roll) > .22) continue;
      const levels = supports(q, pitch, roll);
      const low = Math.min(...levels), high = Math.max(...levels);
      const y = ref + Math.round(((low + high) / 2 - ref - .004) * 100) / 100;
      if (!Number.isFinite(y) || Math.abs(y - q.y) > .09) continue;
      const err = Math.max(y - low + .004, high - y - .004);
      if (!best || err < best.err) best = { y, pitch, roll, err, gap: y - low, sink: high - y };
    }
    return best;
  }
  return { supports, balance };
}
