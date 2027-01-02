// Front steps under somebody of a film. They belong to the houses, so the ground of the city does not know them; with `stairs` in the plan of a person they are ground for that one person, and the feet find every tread (world/assets/folk/walk.js).
//   stairs: [{ at: [x, z], up, y, rise, tread, n, wide, deep }]      at: the middle of the front edge of the lowest tread; up: the way they climb, in degrees from north to the east; y: height of that tread; n: how many treads;
//                                                                     wide: metres across; deep: metres of floor behind the highest one, one rise above it: the porch, and the hall behind the door
//   onStairs(stairs, ground)      → (x, z) => height
export function onStairs(stairs, ground) {
  const S = stairs.map(({ at: [x, z], up, y, rise, tread = 0.28, n, wide = 1.6, deep = 0 }) => { const a = up * Math.PI / 180; return { x, z, y, rise, tread, n, wide, long: n * tread + deep, s: Math.sin(a), c: -Math.cos(a) }; });
  return (x, z) => { for (const q of S) { const u = (x - q.x) * q.s + (z - q.z) * q.c, v = (x - q.x) * q.c - (z - q.z) * q.s; if (u >= 0 && u < q.long && Math.abs(v) <= q.wide / 2) return q.y + Math.min(q.n, Math.floor(u / q.tread)) * q.rise; } return ground(x, z); };
}
