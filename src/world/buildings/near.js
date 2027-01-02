// How close a house has to be for which level of detail. Shared by the page and its helpers.
export const NEAR = 62, MID = 170, KEEP = 1.14; // metres; a level is kept until you are 14% beyond its range, so it never flickers between two
// Centre and radius of everything a house consists of.
export function ballOf(r) {
  let a = 1e9, b = 1e9, c = -1e9, d = -1e9; const k = Math.cos(r.a), s = Math.sin(r.a); for (const [u, v] of r.ring) { const x = r.o[0] + u * k + v * s, z = r.o[1] - u * s + v * k; a = Math.min(a, x); b = Math.min(b, z); c = Math.max(c, x); d = Math.max(d, z); }
  return [(a + c) / 2, r.y + r.h / 2, (b + d) / 2, Math.hypot(c - a, d - b, r.h + 4) / 2 + 1];
}
// 0 close up, 1 middle distance, 2 far. d: from the eye to the house, cur: the level it has now, zoom: longer lenses bring houses closer.
export const level = (d, zoom, cur = 2) => d < NEAR * zoom * (cur === 0 ? KEEP : 1) ? 0 : d < MID * zoom * (cur < 2 ? KEEP : 1) ? 1 : 2;
// Longer lenses bring houses closer, so they get their detail from further away.
export const zoomOf = fov => Math.max(1, Math.min(3, Math.tan(25 * Math.PI / 180) / Math.tan(fov * Math.PI / 360)));
// How far an eye is from something r metres large. An eye may know more than where it stands, because a film knows its way: also: [[x, y, z], ...], places it will reach in a moment, count like the one it is at; lens: { u: [x, y, z], wide, k }, the narrow view of a long lens: whatever lies within it (u: its direction, wide: tangent of half its opening) is as good as k times as near; haste: everything counts as so many times further away, for an eye that rushes past.
export const wise = eye => !!(eye.also || eye.lens || eye.haste);
export function away(eye, x, y, z, r = 0) {
  const a = x - eye.x, b = y - eye.y, c = z - eye.z, L = eye.lens; let d = Math.hypot(a, b, c) - r;
  if (L && d > 0) { const t = a * L.u[0] + b * L.u[1] + c * L.u[2]; if (t > 0 && Math.hypot(a - t * L.u[0], b - t * L.u[1], c - t * L.u[2]) < t * L.wide + r + 12) d *= L.k; }
  if (eye.also) for (const p of eye.also) d = Math.min(d, Math.hypot(x - p[0], y - p[1], z - p[2]) - r); return d > 0 && eye.haste ? d * eye.haste : d;
}
// All places on the map around which something may be needed: [x, z, by how much less far than usual it reaches there].
export function spots(eye, reach) {
  const out = [[eye.x, eye.z, 1], ...(eye.also ?? []).map(p => [p[0], p[2], 1])], L = eye.lens; if (!L) return out; const flat = Math.hypot(L.u[0], L.u[2]);
  for (let t = reach * 0.8; t * L.k < reach && t < 4e4; t *= 1.25) out.push([eye.x + L.u[0] * t, eye.z + L.u[2] * t, Math.max(0.05, Math.min(1, (t * L.wide + 30) / (reach * Math.max(flat, 0.1))))]); return out;
}
export const ASIDE = 12; // metres beside a view: a house there may still throw its shadow into it, though that of its simple version is much the same
// May a view show something at x, z that reaches r metres around? view: { x, z, u: its direction on the map, wide: tangent of half its width }.
export const shown = (view, x, z, r) => { const a = x - view.x, b = z - view.z, { u: [p, q], wide } = view, along = a * p + b * q; return along > -r && Math.abs(a * q - b * p) < Math.max(along, 0) * wide + r * Math.hypot(1, wide); };
