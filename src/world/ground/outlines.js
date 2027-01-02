// Surfaces with a drawn outline (courts, playgrounds, pools) as yard.bin keeps them, and whether a place lies on one.
import { FINE, TURN } from './yards.js'; import { LINE, PATH, lines } from './facts.js';
// The outlines of a yard.bin: { look, rings, x0, z0, x1, z1 }.
export function coats(Y, [x0, z0]) { const out = []; let o = 0; if (Y.on) for (let i = 0; i < Y.on.length; i++) { const r = []; for (let k = 0; k < Y.on[i]; k++, o += 2) r.push([x0 + Y.op[o] / FINE, z0 + Y.op[o + 1] / FINE]); if (Y.ok[i]) { const X = r.map(p => p[0]), Z = r.map(p => p[1]); out.push({ look: Y.ok[i], rings: [r], x0: Math.min(...X), x1: Math.max(...X), z0: Math.min(...Z), z1: Math.max(...Z) }); } else out[out.length - 1]?.rings.push(r); }
  if (Y.football) infield(Y, out);
  if (Y.wk) for (let i = 0; i < Y.wk.length / 3; i++) { const t = Y.wa[i * 3 + 2] / TURN; out.push(strip(x0 - 20 + Y.wa[i * 3] / FINE, z0 - 20 + Y.wa[i * 3 + 1] / FINE, Math.cos(t), Math.sin(t), 0, Y.wk[i * 3] / 12, Y.wk[i * 3 + 1] / 200, Y.wk[i * 3 + 2])); } return out; } // wa: where a path to a door begins and which way it goes; wk: how long, half its width, its look
// Give the playing surface to both the painter and the grass sampler.
// The holes in the track outlines are the infields. The last track
// carries turf up the north curve and rubber around the south curve.
export function* gridirons(Y, surfaces) {
  const a = Y.football;
  if (!a) return;
  for (let i = 0; i < a.length; i += 7) {
    const x = a[i] / 1000, z = a[i + 1] / 1000;
    const dx = a[i + 2] / 1e6, dz = a[i + 3] / 1e6, scale = a[i + 4] / 1e6;
    const track = a[i + 6] && surfaces.find(c => c.rings.length === 2 && within({ ...c, rings: [c.rings[1]] }, x, z));
    yield { x, z, dx, dz, scale, end: a[i + 5], track };
  }
}

function infield(Y, surfaces) {
  for (const { x, z, dx, dz, scale, track } of gridirons(Y, surfaces)) {
    const h = scale * 54.864, w = scale * 24.384;
    if (!(track && Y.bend)) {
      surfaces.push({ ...strip(x, z, dx, dz, -h, h, w, Y.ink[0]), field: true });
      continue;
    }
    const inside = track.rings[1];
    const side = ([u, v]) => Math.sign(dz) * ((u - x) * dx + (v - z) * dz) - h - 3.5;
    const turf = [], rubber = [];
    for (let i = 0; i < inside.length; i++) {
      const a = inside[i], b = inside[(i + 1) % inside.length];
      const u = side(a), v = side(b);
      if (u <= 0) turf.push(a);
      if (u >= 0) rubber.push(a);
      if (u * v < 0) {
        const cut = a.map((t, j) => t + (b[j] - t) * u / (u - v));
        turf.push(cut);
        rubber.push(cut);
      }
    }
    for (const [r, look] of [[turf, Y.ink[0]], [rubber, track.look]]) {
      if (r.length >= 3) surfaces.push({ ...track, rings: [r], look, field: true });
    }
  }
}
// A straight strip from a place on, `from` to `to` metres along a direction.
const strip = (x, z, dx, dz, from, to, h, look = 0) => { const r = [[from, -h], [to, -h], [to, h], [from, h]].map(([s, v]) => [x + dx * s - dz * v, z + dz * s + dx * v]), X = r.map(p => p[0]), Z = r.map(p => p[1]); return { look, rings: [r], x0: Math.min(...X), x1: Math.max(...X), z0: Math.min(...Z), z1: Math.max(...Z) }; };
// The slabs from the curb to the garages and the paths through parks and over hills, as flat.js lays them: nothing grows on them. Trodden earth is frayed at its edges, there the grass reaches in a little.
export function slabs(D) { const out = []; if (D.dw) for (let i = 0; i < D.dw.length; i++) { const vx = D.dq[i * 2], vz = D.dq[i * 2 + 1], l = Math.hypot(vx, vz); if (l > 1) out.push(strip(D.dp[i * 2], D.dp[i * 2 + 1], vx / l, vz / l, 0, l, Math.min(D.dw[i] / 20, 2.6) + 0.1)); }
  if (D.pn) for (let i = 0, o = 0; i < D.pn.length; o += D.pn[i++]) { const k = D.pa[i * 4], hw = D.pa[i * 4 + 2] / 20; if (k !== PATH.STEPS) for (let j = o + 1; j < o + D.pn[i]; j++) { const x = D.pp[j * 2 - 2], z = D.pp[j * 2 - 1], vx = D.pp[j * 2] - x, vz = D.pp[j * 2 + 1] - z, l = Math.hypot(vx, vz); if (l > 0.05) out.push(strip(x, z, vx / l, vz / l, -hw * 0.3, l + hw * 0.3, k === PATH.EARTH ? Math.max(hw - 0.25, 0.15) : hw)); } }
  if (D.ln) lines(D.lp, D.ln, (p, i) => { if (D.lk[i] === LINE.WALL) for (let j = 1; j < p.length; j++) { const [x, z] = p[j - 1], vx = p[j][0] - x, vz = p[j][1] - z, l = Math.hypot(vx, vz); if (l > 0.05) out.push(strip(x, z, vx / l, vz / l, -0.15, l + 0.15, 0.17)); } }); // the top of a retaining wall is level with the lawn behind it
  return out; }
export function within(c, x, z) { if (x < c.x0 || x > c.x1 || z < c.z0 || z > c.z1) return false; let q = false; for (const r of c.rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [a, b] = r[i], [d, e] = r[j]; if ((b > z) !== (e > z) && x < (d - a) * (z - b) / (e - b) + a) q = !q; } return q; }
