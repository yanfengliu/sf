import { LINE, PLACE } from './facts.js';

// Where two sheets meet. Each grows its ground on its own, and a wall, a bank or a ramp that lies just beyond the border bends only one of them.
// `hm` (tools/bake/ground/hem.mjs) says for every metre of the border how far this side has to rise to meet its neighbour, apart for roadways, for sidewalks and whatever is raised like them, and for lots.
// Inwards that fades away: a few centimetres within eight metres, a metre within thirty, and small wiggles along the border are gone sooner than what holds for a longer stretch.
// Order: roadway, sidewalk, lot; each west (north to south), east, north (west to east), south, with both ends.
export const UNIT = 1 / 500, REACH = 30, sizeOf = ([x0, z0, x1, z1]) => 2 * (z1 - z0 + 1) + 2 * (x1 - x0 + 1);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

// (x, z) => [roadway, sidewalk, lot] in metres (one list, used again at the next call) or null; null instead of all when nothing has to move.
export function hemOf(hm, box) {
  if (!hm?.length) return null; const [x0, z0, x1, z1] = box, P = sizeOf(box), H = z1 - z0 + 1, W = x1 - x0 + 1, all = Float32Array.from(hm, v => v * UNIT), out = [0, 0, 0];
  const [west, east, north, south] = [[0, H], [H, H], [2 * H, W], [2 * H + W, W]].map(([o, n]) => side([0, 1, 2].map(s => all.subarray(s * P + o, s * P + o + n)), n)); if (!west && !east && !north && !south) return null;
  return (x, z) => {
    const w = x - x0 < REACH, n = z - z0 < REACH, a = w ? west : x1 - x < REACH ? east : null, b = n ? north : z1 - z < REACH ? south : null; if (!a && !b) return null;
    const sa = Math.max(0, w ? x - x0 : x1 - x), sb = Math.max(0, n ? z - z0 : z1 - z), p = a ? a.fade(z - z0, sa) : 0, q = b ? b.fade(x - x0, sb) : 0; if (!p && !q) return null;
    for (let s = 0; s < 3; s++) out[s] = (p ? a.at(s, z - z0, sa) * p : 0) + (q ? b.at(s, x - x0, sb) * q : 0) - (p && q ? a.raw[s][n ? 0 : H - 1] * p * q : 0); // both borders say the same of their common corner, so it counts once
    return out; };
}
// One border: its values, and the same smoothed over 5 and over 15 metres (less towards the ends, which stay as they are).
function side(raw, n) {
  if (raw.every(l => l.every(v => !v))) return null; const smooth = (l, r) => { const S = new Float64Array(n + 1); for (let i = 0; i < n; i++) S[i + 1] = S[i] + l[i]; return Float32Array.from(l, (_, i) => { const w = Math.min(r, i, n - 1 - i); return (S[i + w + 1] - S[i - w]) / (2 * w + 1); }); };
  const mid = raw.map(l => smooth(smooth(l, 2), 2)), far = mid.map(l => smooth(smooth(l, 6), 6)), most = Float32Array.from(raw[0], (_, i) => Math.max(...raw.map(l => Math.abs(l[i])))), wide = Float32Array.from(most, (_, i) => { let m = 0; for (let k = Math.max(0, i - 8); k <= Math.min(n - 1, i + 8); k++) if (most[k] > m) m = most[k]; return clamp(7 + 18 * m, 8, REACH); }), reach = smooth(wide, 6);
  const read = (l, t) => { const c = clamp(t, 0, n - 1), i = Math.min(n - 2, c | 0), f = c - i; return l[i] * (1 - f) + l[i + 1] * f; };
  return { raw, fade: (t, s) => { const u = 1 - s / read(reach, t); return u <= 0 ? 0 : u * u * (3 - 2 * u); }, at: (k, t, s) => { if (s <= 0) return read(raw[k], t); const u = Math.min(1, s / 3), v = clamp((s - 3) / 9, 0, 1); return (read(raw[k], t) * (1 - u) + read(mid[k], t) * u) * (1 - v) + (v ? read(far[k], t) * v : 0); } };
}

// Both halves of a simplified contour must cross the sheet edge at
// exactly the same place. Keep one point there even when the intersection
// almost coincides with the end of a segment.
export function pinsOf(data) {
  if (!data?.length) return null;
  const pins = new Map();
  for (let i = 0; i < data.length; i += 4) {
    const line = data[i];
    if (!pins.has(line)) pins.set(line, []);
    pins.get(line).push([data[i + 1], data[i + 2], data[i + 3]]);
  }
  for (const items of pins.values()) items.sort((a, b) => b[0] - a[0]);
  return (i, p, heights) => {
    const list = pins.get(i);
    if (!list) return;
    for (const [j, x, z] of list) {
      const a = p[j - 1], b = p[j];
      const d = Math.hypot(x - a[0], z - a[1]), e = Math.hypot(x - b[0], z - b[1]);
      if (Math.min(d, e) < 0.12) p[d < e ? j - 1 : j] = [x, z];
      else {
        p.splice(j, 0, [x, z]);
        heights.splice(j, 0, (e * heights[j - 1] + d * heights[j]) / (d + e));
      }
    }
  };
}

// At matched street contours a sheet cut passes through the roadway,
// then the sidewalk, then the lot. Keep the labels from the actual
// curb on both sides of that cut. A one-metre raster can lose a narrow
// triangle here or assign an isolated strip of sidewalk to the garden.
export function curbEnds({ T, E, edge, cls }, plan, D, cv, cvOf) {
  if (!D.pins?.length) return;
  const { ROAD, WALK, LOT } = PLACE;
  const { x, z } = plan;
  const roots = new Set();
  // A pin pairs the two simplified outlines. The opposite curb may
  // already agree exactly and have no pin. Inspect both sides of the
  // street, but leave unrelated cuts in the same sheet alone.
  const paired = q => {
    if (cv[cvOf[q]]?.c.k !== LINE.CURB) return false;
    for (let i = 0; i < D.pins.length; i += 4) {
      const dx = Math.abs(x[q] - D.pins[i + 2]), dz = Math.abs(z[q] - D.pins[i + 3]);
      if (Math.min(dx, dz) < .002 && dx + dz < 15) return true;
    }
    return false;
  };
  for (let i = 0; i < plan.tag.length; i++) if (plan.tag[i] === -2) {
    if (paired(plan.a[i])) roots.add(plan.a[i]);
    if (paired(plan.b[i])) roots.add(plan.b[i]);
  }
  if (!roots.size) return;
  const following = e => e % 3 === 2 ? e - 2 : e + 1;
  for (let e = 0; e < T.length; e++) {
    const s = edge[e];
    if (s < 0 || plan.l[s] !== ROAD || plan.r[s] !== WALK) continue;
    const a = T[e], b = T[following(e)], q = roots.has(a) ? a : roots.has(b) ? b : -1;
    if (q < 0) continue;
    const c = T[following(following(e))], v = cv[cvOf[q]];
    const k = (x[c] - x[q]) * v.nx + (z[c] - z[q]) * v.nz > 0 ? WALK : ROAD;
    // Carry the curb's side through unmarked splits only. Stay within
    // a paving panel of the corner, never past a surveyed edge.
    const start = (e / 3) | 0, pending = [start];
    for (const t of pending) {
      if (cls[t] !== WALK && cls[t] !== ROAD && cls[t] !== LOT) continue;
      cls[t] = k;
      for (let j = t * 3; j < t * 3 + 3; j++) {
        if (E[j] < 0 || edge[j] >= 0) continue;
        const next = (E[j] / 3) | 0;
        if (pending.includes(next)) continue;
        const r = T[following(following(E[j]))];
        if (Math.abs(x[r] - x[q]) > 3.1 || Math.abs(z[r] - z[q]) > 3.1) continue;
        const d = (x[r] - x[q]) * v.nx + (z[r] - z[q]) * v.nz;
        if (k === ROAD ? d > 0.08 || d < -1.6 : d < -0.08 || d > 2.04) continue;
        pending.push(next);
      }
    }
  }
}
