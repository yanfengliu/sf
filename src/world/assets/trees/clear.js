// Crowns that make room: a tree beside a wall, over a road or next to a wire is kept off it the way gardeners do it, cut back along up to CUTS upright planes. Each plane has a direction (away from the trunk),
// a distance from the trunk and a height up to which it holds; above it the crown spreads as it likes. What would reach beyond a plane is drawn in: a leaf s metres out moves to
//   a + (s - a) / (1 + c (s - a)),   a = d d / R,   c = R R / (d (R R - d d))        so that nothing moves up to a, the crown's edge R comes to lie on the plane d, and all in between closes up smoothly,
// and just as many leaves are left out as keeps the crown as dense as it was. The way back (from a place in the picture to one in the free crown) is as simple, which the far trees need.
// Palms cannot be drawn in: of a date palm every frond goes whose tip (FROND: how far it lies from the heart, in shoots) is beyond a plane, of the round heads each leaf that is.
// The same numbers here and in the shaders, shaders.js: knife, squeezed, beyond. Which tree gets which planes is worked out by tools/bake/trees/clear.mjs. In trees.bin and on the graphics card a plane takes three times seven bits.
export const CUTS = 3, ANGLES = 128, NEAR = 0.1, STEP = 0.1, RISE = 0.25, SOFT = 1.2, OPEN = 127; // NEAR + STEP * 0…127: distances; RISE * 0…126: heights, OPEN: as high as the tree, height 0: no plane; SOFT: metres over which a plane ends upwards
export const GAPS = 12; // places of a way that a film may have cut through the crowns (TreeLib.gap)
export const FROND = { phoenix: 3.9, fanpalm: 0, cordyline: 0 };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
export const plane = (a, d, h) => { const w = a / ANGLES * 2 * Math.PI; return { nx: Math.cos(w), nz: Math.sin(w), d: NEAR + d * STEP, h: h === OPEN ? 1e6 : h * RISE, code: [a, d, h] }; };
// The nearest plane that can be written: never further out nor lower than asked for.
export const coded = (nx, nz, d, h) => plane(Math.round((Math.atan2(nz, nx) / (2 * Math.PI) + 1) * ANGLES) % ANGLES, clamp(Math.floor((d - NEAR) / STEP + 1e-6), 0, 127), h > OPEN * RISE - RISE ? OPEN : clamp(Math.ceil(h / RISE - 1e-6), 0, OPEN - 1));
// Moves p = [x, z] (metres from the trunk, y above the foot) and gives the share of leaves that stay there. R: the crown's radius as drawn.
export function squeeze(p, y, planes, R) {
  let keep = 1; for (const { nx, nz, d, h } of planes) { if (d >= R || h <= 0) continue; const a = d * d / R, u = p[0] * nx + p[1] * nz - a; if (u <= 0) continue; const k = 1 - smooth((y - h) / SOFT); if (k <= 0) continue; const c = R * R / (d * (R * R - d * d)), f = 1 / (1 + c * u), m = u * (f - 1) * k; p[0] += nx * m; p[1] += nz * m; keep *= 1 + (f * f - 1) * k; }
  return keep;
}
// Is a spot x, y, z beside the foot beyond one of the planes?
export const beyond = (x, y, z, planes) => planes.some(({ nx, nz, d, h }) => h > 0 && y < h + SOFT / 2 && x * nx + z * nz > d);
// The planes of one tree as two whole numbers for the graphics card, 21 bits a plane. codes: [[angle, distance, height], …]
export const packed = codes => { const [p = 0, q = 0, r = 0] = codes.map(([a, d, h]) => a | d << 7 | h << 14); return [(p | q << 21) >>> 0, (q >>> 11 | r << 10) >>> 0]; };
