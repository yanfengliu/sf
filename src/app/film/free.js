// Places a film keeps free of the people of the city (world/life/kept.js), from its first picture to its last. Only for them: whoever is in the cast stands where the plan says. Plain numbers, no three.js.
//   { kind: 'free', at: [x, z], r: metres }                one place
//   { kind: 'free', way: [[x, z], …], r: metres }          on both sides of a line
//   { kind: 'free', way: 'camera', r: metres }             on both sides of the way of the lens, wherever it is so low that it could meet somebody; it stays right when that way changes
//   { kind: 'free', way: 'camera', r: metres, of: 'cars' } no car drives within r metres of the place where the lens is at that moment, so none is cut by the edge of the picture below it: who would come there on their own is not on the road in this film. For people it says nothing.
// Who would stand there stands somewhere else near by, who would walk through is not seen in this film.
// The people of the city also go round those of the cast and do not stand where one of them does.
//   standing(cast, { length, until })                      → [[x, z, from, until], …]: who of the cast is where and when, by the clock of the page; whoever walks is at one place after the other
//   keptFree(cast, { lens, ground, length, until })        → what keepFree of world/life/residents.js takes      lens(t): where the lens is at second t of the film, until(t): that second by the clock of the page
const HEAD = 2.2 /* metres: nobody is taller */, STEP = 0.1, USUAL = 1.25 /* metres a second */, SPEEDS = { brisk: 1.6, jog: 2.7, run: 3.6, romp: 2.2, aged: 0.8, cane: 0.7, toddle: 0.6 } /* about as fast as in world/assets/folk */;
export function keptFree(cast, { lens, ground, length, until }) {
  const out = [];
  for (const { kind, off, at, way, r = 3, to = length, of } of Object.values(cast ?? {})) {
    if (kind !== 'free' || off) continue; const end = until(to);
    if (of === 'cars') { if (way === 'camera') out.push({ r, lens: Array.from({ length: Math.ceil(length / STEP) + 1 }, (_, i, t = Math.min(length, i * STEP)) => { const [x, , z] = lens(t); return [x, z, until(t)]; }) }); continue; }
    if (way !== 'camera') { out.push({ line: (way ?? [at]).map(p => [p[0], p.at(-1)]), r, until: end }); continue; }
    let line = null;
    for (let i = 0, n = Math.max(1, Math.ceil(length / STEP)); i <= n; i++) { const [x, y, z] = lens(length * i / n); if (y - ground(x, z) > r + HEAD) { line = null; continue; } if (!line) out.push({ line: line = [], r, until: end }); line.push([x, z]); }
  }
  return out;
}
export function standing(cast, { length, until }) {
  const clock = t => t < 0 ? until(0) + t : t > length ? until(length) + t - length : until(t); // they stand there before the first picture too
  const out = [], dogs = o => o.list.map(q => ({ from: o.from, to: o.to, ...q })), all = Object.values(cast ?? {}).flatMap(o => o.off ? [] : o.kind === 'person' ? [o] : o.kind === 'dogs' && o.list ? dogs(o) : []);
  for (const { at, walk, from = 0, to = length, t = from, started = 0, pace = 1, gait, on } of all) {
    const a = Math.max(from - 1.5, -8), b = Math.min(to + 0.5, length + 1); if (b <= a || on) continue; if (!walk) { if (at) out.push([at[0], at.at(-1), clock(a), clock(b)]); continue; }
    const v = pace * (SPEEDS[gait] ?? USUAL); let s = 0;
    for (let i = 1; i < walk.length; i++) { const [x, z] = walk[i - 1], dx = walk[i][0] - x, dz = walk[i][1] - z, l = Math.hypot(dx, dz), n = Math.max(1, Math.ceil(l / 0.7)); for (let k = 0; k < n; k++) { const w = t + (s + l * k / n - started) / v; if (w > a - 2 && w < b + 2) out.push([x + dx * k / n, z + dz * k / n, clock(w - 1.2), clock(w + 1.2)]); } s += l; }
  }
  return out;
}
