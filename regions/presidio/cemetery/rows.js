// The graves of the National Cemetery from its plan (plan.js, made by lay.mjs): every stone with its place, turn and small faults.
// Measures: the government headstone of white marble is 42 in long, 13 in wide, 4 in thick and stands about 24 to 26 in out of the ground (the usual measures of the National Cemetery Administration, from memory).
import { hash } from '../../grounds/hash.js';
export function graves(plan) {
  const upright = [], flat = []; let i = 0;
  for (const [cx, cz, yaw, du, dv, kind, runs] of plan.sections) {
    const fx = Math.sin(yaw), fz = Math.cos(yaw), ux = fz, uz = -fx;
    for (let r = 0; r < runs.length; r += 3) for (let k = runs[r + 1]; k < runs[r + 1] + runs[r + 2]; k++, i++) {
      const u = k * du + (hash(i, 1) - 0.5) * 0.04, v = runs[r] * dv + (hash(i, 2) - 0.5) * 0.04, tilted = hash(i, 5) < 0.05;
      const q = { x: cx + ux * u + fx * v, z: cz + uz * u + fz * v, yaw: yaw + (hash(i, 3) - 0.5) * 0.04, lx: (hash(i, 4) - 0.5) * (tilted ? 0.07 : 0.016), lz: (hash(i, 6) - 0.5) * (tilted ? 0.05 : 0.014), size: 0.975 + hash(i, 7) * 0.05, seed: hash(i, 8), lift: -(hash(i, 9) * 0.025) };
      (kind === 1 ? flat : upright).push(q);
    }
  }
  return { upright, flat };
}
