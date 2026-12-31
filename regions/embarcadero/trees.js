import { PLAZA } from './plaza.plan.js';
// The laser took the tall flax and the grasses before the cruise terminal for small trees: circles along each of those beds, in which none stands.
const drop = [];
for (const [x, z, l, w, turn] of PLAZA.flax) { const a = turn * Math.PI / 180; for (let u = -l / 2; u <= l / 2; u += 1.5) drop.push([+(x + u * Math.cos(a)).toFixed(1), +(z + u * Math.sin(a)).toFixed(1), w / 2 + 1.2]); }
for (const P of [...PLAZA.gold, ...PLAZA.blue]) for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let s = 0; s < l; s += 2) drop.push([+(a[0] + (b[0] - a[0]) * s / l).toFixed(1), +(a[1] + (b[1] - a[1]) * s / l).toFixed(1), 1.3]); }
// The poplar in whose dead top the wild parrots sleep (src/world/assets/trees/roost.js builds the bare wood above it).
const add = [{ species: 'poplar', at: [2022, 621.5], h: 19.5, r: 1.75 }];
export default { drop, add };
