// The home sheet has streets of its own, traced by hand (home-streets.mjs, layout.mjs). Its facts for street things are laid along those curbs and not along the city's, which here lie up to 4 m beside the real ones.
import { PLACE } from '../../../src/world/ground/facts.js'; import { LINE } from '../../../src/world/ground/facts.js'; import { EXT } from '../../../src/world/places.js';
import { CLS, layout } from '../layout.mjs';

const AS = { [CLS.ROAD]: PLACE.ROAD, [CLS.WALK]: PLACE.WALK, [CLS.LOT]: PLACE.LOT, [CLS.BRICK]: PLACE.ROAD, [CLS.BED]: PLACE.LOT, [CLS.DRIVE]: PLACE.WALK, [CLS.STAIR]: PLACE.WALK };
// v: classes of the sheet so far (one a metre, W wide, corner x0 z0); outside the hand-made area they stay. -> { v, lines }
export function homeLines(v, { W, H, x0, z0 }) {
  const { blocks, cls } = layout({ log: () => {} }), out = Uint8Array.from(v), inn = (x, z) => x > EXT[0] + 1 && x < EXT[2] - 1 && z > EXT[1] + 1 && z < EXT[3] - 1;
  for (let k = 0; k < H; k++) for (let i = 0; i < W; i++) { const x = x0 + i + 0.5, z = z0 + k + 0.5; if (!inn(x, z)) continue; const n = new Map(); for (const a of [-0.36, -0.12, 0.12, 0.36]) for (const b of [-0.36, -0.12, 0.12, 0.36]) { const c = AS[cls.at(x + a, z + b)]; if (c !== undefined) n.set(c, (n.get(c) ?? 0) + 1); } if (n.size) out[k * W + i] = [...n].sort((a, b) => b[1] - a[1])[0][0]; }
  const lines = []; for (const b of blocks) {
    // Only edges with roadway outside are curbs; the block lies on the right of travel.
    const p = b.p, n = p.length; let run = []; const flush = () => { if (run.length > 1) lines.push({ k: LINE.CURB, p: run }); run = []; };
    const a2 = p.reduce((s, q, i) => { const r = p[(i + 1) % n]; return s + q[0] * r[1] - r[0] * q[1]; }, 0), P = a2 > 0 ? p : p.slice().reverse();
    for (let i = 0; i <= n; i++) { const a = P[i % n], c = P[(i + 1) % n], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, nx = (c[1] - a[1]) / l, nz = -(c[0] - a[0]) / l, m = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], o = cls.at(m[0] + nx * 0.5, m[1] + nz * 0.5); if (!inn(a[0], a[1])) { flush(); continue; } run.push(a); if (i < n && !(o === CLS.ROAD || o === CLS.BRICK || l < 0.6)) flush(); } flush();
  }
  return { v: out, lines };
}
