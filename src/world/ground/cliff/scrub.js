// The scrub of the cliffs as bushes one can stand before: coyote brush and sagebrush, cushions from knee to head high, in the gullies, on the cap and on the slopes that look away from the sun; single small ones on ledges of the bare face.
// Where brush grows is read off the aerial pictures (tools/bake/yards/cliff.mjs); which bush stands where in it is a rule. They are a wood of their own, drawn by assets/trees.js like the bushes of the other hills: leaves near by, pictures of bushes further on, and beyond REACH only the low roof of brush that the ground itself has (rock.js).

export const REACH = 1300; // metres
const GRID = 1.4, { min, max, round } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v, soft = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// Four chance numbers for a square of the grid, and a smooth one for a place.
const dice = (i, k) => { let n = Math.imul(i, 374761393) + Math.imul(k, 668265263) | 0; const next = () => { n = Math.imul(n ^ n >>> 15, 2246822519); n = Math.imul(n ^ n >>> 13, 3266489917); return ((n ^= n >>> 16) >>> 0) / 4294967296; }; return [next(), next(), next(), next()]; };
const drift = (x, z) => { const i = Math.floor(x), k = Math.floor(z), f = soft(0, 1, x - i), g = soft(0, 1, z - k), v = (a, b) => dice(a + 7001, b)[0]; return (v(i, k) * (1 - f) + v(i + 1, k) * f) * (1 - g) + (v(i, k + 1) * (1 - f) + v(i + 1, k + 1) * f) * g; };

// cover: pixels of the picture of what covers the ground, four numbers a metre. -> the entry of a file of trees (tools/bake/trees), heights in it above nothing
export function bushes({ x0: X0, z0: Z0, w: W, h: H }, cliff, cover) {
  const at = [], size = [], kind = [], tint = [], rise = [];
  for (let k = 0; k < H / GRID - 1; k++) for (let i = 0; i < W / GRID - 1; i++) {
    const near = (min(H - 1, (k + 0.5) * GRID | 0) * W + min(W - 1, (i + 0.5) * GRID | 0)) * 4; if (cover[near + 2] < 26) continue; const [a, b, c, d] = dice(i, k), u = (i + 0.5 + 0.85 * (a - 0.5)) * GRID, v = (k + 0.5 + 0.85 * (b - 0.5)) * GRID, o = (min(H - 1, v | 0) * W + min(W - 1, u | 0)) * 4, much = cover[o + 2] / 255; if (much < 0.12) continue; const x = X0 + u, z = Z0 + v, e = cliff.inside(x, z); if (e < 1) continue;
    const y = cliff.height(x, z), sx = cliff.height(x + 1, z) - y, sz = cliff.height(x, z + 1) - y, steep = Math.hypot(sx, sz); if (y < 5 || steep > 1.7) continue;
    const dense = soft(0.35, 0.70, much), patch = drift(x / 11, z / 11), lone = much < 0.45, knot = drift(x / 4.1 + 50, z / 4.1 + 13); /* they stand in knots a few paces wide, with gaps between them */ if (c > (lone ? 0.14 : (0.35 + 0.60 * soft(0.25, 0.6, patch)) * (0.34 + 1.05 * soft(0.26, 0.50, knot))) * max(dense, 0.25) * soft(1.7, 1.1, steep)) continue;
    // three ages: cushions to the knee, bushes to the chest, and in the middle of a knot old coyote brush over a man's head
    const age = (d * 7.31 + c * 3.7) % 1, tall = lone ? 0.5 + 0.5 * d : age < 0.34 ? 0.55 + 0.45 * d : age < 0.76 || knot < 0.45 ? 1.05 + 0.75 * d : 1.9 + 1.1 * d, sage = drift(x / 23 + 90, z / 23); at.push(x, z); rise.push(round((y - 0.03 - 0.10 * steep) * 100)); size.push(tall, tall * (tall < 1 ? 1.0 + 0.55 * a : 0.72 + 0.40 * a)); kind.push(0, 0, 0, 0);
    // its shade: sagebrush pale and grey, coyote brush dark, here and there one that has dried up; and what the picture from above says
    const pale = soft(0.52, 0.64, sage), hue = clamp(-0.60 + 0.40 * pale + (b > 0.88 ? 1.25 : 0) + 1.0 * (d - 0.5), -1.2, 1.2), light = clamp((0.82 + 0.24 * pale) * 2 ** (1.2 * (cover[o] / 255 - 0.5)) * (0.74 + 0.52 * ((c * 9.7 + a) % 1)), 0.7, 1.4); tint.push(round((hue / 1.2 + 1) * 7.5) << 4 | round(Math.log2(light / 0.7) * 15));
  }
  return { name: 'trees', n: at.length / 2, species: ['brush'], data: { at: { array: Float32Array.from(at) }, size: { array: Float32Array.from(size) }, kind: { array: Uint8Array.from(kind) }, tint: { array: Uint8Array.from(tint, t => t || 1) }, rise: { array: Int16Array.from(rise) } } };
}
export async function scrub(engine, brush) { const { buildBushes } = await import('../../assets/trees.js'); return buildBushes(engine, brush, { coarse: () => 0, reach: REACH }); }
