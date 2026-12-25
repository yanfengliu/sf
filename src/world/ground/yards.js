// The ground of yards, lots and parks as it is stored in public/world/sheets/<sheet>/yard.bin (written by tools/bake/yards.mjs): a map of looks, 0.65 m a spot, a coarse picture of how light the bigger surfaces are, and what stands or is painted there: fences, rows of stalls, courts.
// Plain numbers in, plain numbers out: the page, its helpers and the bake read the same file.
import { PLACE } from './facts.js';

export const W = 1600, H = 2032; // spots of a sheet
export const LAYERS = 20; // sheets that can be on the graphics card at once
export const SOFT = 170; // looks from here on grow or crumble: their edges are ragged. Below, somebody has laid them.
export const TONE = 48; // steps of the coarse picture that double the brightness; 128 = as the look says
export const STONE = { names: ['concrete', 'granite', 'brick', 'cobble', 'slate', 'tile', 'asphalt', 'gravel', 'sand', 'soil', 'mulch', 'lawn', 'wood', 'rubber', 'dune', 'wild'], soft: ['gravel', 'sand', 'soil', 'mulch', 'lawn', 'dune', 'wild'] }; // dune: sand with tufts of beach grass; wild: knee-high grass of a hillside nobody mows, in the colour of the look
export const FINE = 40, TURN = 65536 / (2 * Math.PI); // places are stored in steps of 1/40 m from the sheet's corner, directions in 65536 steps around
// Fences: fa = four numbers (from x, z, to x, z), fk = four bytes (kind, height in 2 cm, tone, 0). NET is the one across a tennis court.
export const FENCE = { BOARDS: 0, LATTICE: 1, GATE: 2, WALL: 3, CURB: 4, MESH: 5, BARS: 6, NET: 7 };
// Stalls: sa = three numbers (corner x, z, direction), sk = four bytes (how many, width in 2 cm, depth in 4 cm, wear).
// Courts: ca = five numbers (middle x, z, direction, length, width), ck = the sport.
export const COURT = { TENNIS: 0, PICKLEBALL: 1, BASKETBALL: 2, HALF: 3, VOLLEYBALL: 4, SOCCER: 5, FOUR_SQUARE: 6, SINGLES: 7 };
// Coats: surfaces with a drawn outline, laid over the map of looks in this order, so that their edges run straight. op = corners x, z of all rings, on = corners of each ring, ok = its look; 0 = a hole in the one before.
// Asks a sheet's map what lies at a place: 0 nothing known (street, house), 1 paved, 2 soft.
export const lieAt = (y, [x0, z0, x1, z1]) => (x, z) => { const i = Math.floor((x - x0) / (x1 - x0) * W), j = Math.floor((z - z0) / (z1 - z0) * H); if (i < 0 || j < 0 || i >= W || j >= H) return 0; const k = y.id[j * W + i]; return !k ? 0 : k < SOFT ? 1 : 2; };
// Ground between the houses that is too steep for stone is planted whatever the map says (banked() in yards.card.js): adds the squares under such triangles to those of growing(). P, I, K: the ground's triangles and their classes (lay.js).
export function banks(turf, y, { P, I, K }, box) {
  const [x0, z0, x1, z1] = box, w = x1 - x0, h = z1 - z0, lie = lieAt(y, box);
  for (let t = 0; t < K.length; t++) { if (K[t] !== PLACE.LOT) continue; const [a, b, c] = [I[t * 3] * 3, I[t * 3 + 1] * 3, I[t * 3 + 2] * 3], ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; if (Math.abs(ny) > 0.93 * Math.hypot(nx, ny, nz)) continue;
    const i0 = Math.max(0, Math.floor(Math.min(P[a], P[b], P[c]) - x0)), i1 = Math.min(w - 1, Math.floor(Math.max(P[a], P[b], P[c]) - x0)), k0 = Math.max(0, Math.floor(Math.min(P[a + 2], P[b + 2], P[c + 2]) - z0)), k1 = Math.min(h - 1, Math.floor(Math.max(P[a + 2], P[b + 2], P[c + 2]) - z0)); for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) { if (lie(x0 + i + 0.5, z0 + k + 0.5) !== 1) continue; turf ??= new Uint8Array(Math.ceil(w * h / 8)); const o = k * w + i; turf[o >> 3] |= 1 << (o & 7); } }
  return turf;
}
// Square metres of a sheet on which something grows or nearly does (edges are ragged), lawn, bed or bare soil: one bit each, west to east, north to south. null where there is none.
export function growing(y, [x0, z0, x1, z1]) {
  const is = new Uint8Array(256), green = ['soil', 'mulch', 'lawn', 'dune', 'wild'].map(n => STONE.names.indexOf(n)), w = x1 - x0, h = z1 - z0, sx = w / W, sz = h / H, out = new Uint8Array(Math.ceil(w * h / 8)); let any = false; for (const [first, list] of [[1, y.hard], [SOFT, y.soft]]) for (let i = 0; i < list.length / 6; i++) if (green.includes(list[i * 6])) is[first + i] = 1;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (is[y.id[j * W + i]]) { any = true; const a = Math.max(0, Math.floor((i - 0.5) * sx)), b = Math.min(w - 1, Math.floor((i + 1.5) * sx)), c = Math.max(0, Math.floor((j - 0.5) * sz)), d = Math.min(h - 1, Math.floor((j + 1.5) * sz)); for (let z = c; z <= d; z++) for (let x = a; x <= b; x++) { const k = z * w + x; out[k >> 3] |= 1 << (k & 7); } } return any ? out : null;
}
