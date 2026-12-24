// What people hold and use, small enough to be drawn with them. Metres; each in a frame of its own: the origin is where the hand holds it, y runs along the shaft towards the thumb, z points away from the palm.
// GOODS[id](fine) builds a shape; a few hundred triangles when fine, a third of that otherwise. PAINT: colour (linear), roughness r, metal m, pattern k, t: share taken by the owner's colour.
import { Shape } from '../things.js';
export const KIND = { PLAIN: 0, WOOD: 1, PRINT: 2, NEWS: 3, KNIT: 4, CLOTH: 5, FOOD: 6, LEAF: 7, GLASS: 8, KEYS: 9, SCREEN: 10 };
export const PAINT = [], M = {}; const paint = (n, c, r, more = {}) => { M[n] = PAINT.length; PAINT.push({ c, r, ...more }); };
paint('STEEL', [.52, .52, .53], .28, { m: 1 }); paint('IRON', [.10, .10, .105], .45, { m: .8 }); paint('ALU', [.60, .60, .61], .42, { m: .9 }); paint('BLACK', [.018, .018, .02], .5); paint('RUBBER', [.022, .022, .024], .82); paint('GREY', [.30, .30, .31], .55); paint('WHITE', [.80, .79, .76], .45); paint('CHINA', [.82, .81, .78], .16); paint('OWN', [.5, .5, .5], .45, { t: 1 }); paint('OWNCLOTH', [.5, .5, .5], .9, { t: 1, k: KIND.CLOTH }); paint('OWNKNIT', [.5, .5, .5], .92, { t: 1, k: KIND.KNIT });
paint('WOOD', [.36, .20, .10], .5, { k: KIND.WOOD }); paint('PALE', [.58, .42, .25], .6, { k: KIND.WOOD }); paint('DARK', [.11, .055, .03], .38, { k: KIND.WOOD }); paint('PAPER', [.80, .77, .69], .8); paint('PRINT', [.80, .77, .69], .8, { k: KIND.PRINT }); paint('NEWS', [.66, .64, .58], .85, { k: KIND.NEWS }); paint('GLASS', [.02, .025, .025], .05, { k: KIND.GLASS }); paint('KEYS', [.030, .030, .034], .5, { k: KIND.KEYS }); paint('SCREEN', [.8, .8, .8], .2, { k: KIND.SCREEN }); paint('RED', [.55, .04, .03], .45); paint('ORANGE', [.75, .22, .03], .5); paint('YELLOW', [.78, .52, .05], .5); paint('BLUE', [.04, .13, .42], .5); paint('GREEN', [.06, .24, .07], .55);
paint('RICE', [.80, .77, .68], .6, { k: KIND.FOOD }); paint('MEAT', [.26, .10, .045], .45, { k: KIND.FOOD }); paint('SALAD', [.14, .30, .05], .45, { k: KIND.FOOD }); paint('BREAD', [.52, .31, .13], .75, { k: KIND.FOOD }); paint('COFFEE', [.045, .018, .008], .06); paint('BEER', [.60, .28, .03], .06); paint('LEAF', [.08, .20, .04], .6, { k: KIND.LEAF });
export { Shape };
// ---- helpers
const up = (a, b, c) => [a, c, b], flat = (a, b, c) => [a, b, c]; // turned about y, about z
const lathe = (s, n, prof, x = 0, y = 0, z = 0) => s.turned(prof, n, (a, b, c) => [a + x, c + y, b + z]); // profile of [radius, height, paint] about an upright axis
const box = (s, x0, x1, y0, y1, z0, z1, m, r = .002) => s.plate((x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0, z0, z1, Math.max(r, .0005), Math.min(r, (z1 - z0) / 2.2) * .7, [m, m, m], 1);
export const tools = { up, flat, lathe, box };

// ---- walking sticks. The handle lies along y, the shaft runs away from the palm (z) down to the tip at CANE.
export const CANE = .86; // length for somebody of 1.75 m; the pose scales with the owner by moving the grip
const cane = fine => { const s = new Shape(), n = fine ? 10 : 5; s.rope([[0, -.062, -.004], [0, -.046, .002], [0, -.018, .0035], [0, .010, .002], [0, .030, 0], [0, .044, .004], [0, .052, .014], [0, .050, .030]], .0112, n, M.DARK); s.turned([[.0104, .020, M.DARK], [.0100, .060, M.DARK], [.0112, .062, M.STEEL], [.0112, .072, M.STEEL], [.0098, .073, M.DARK], [.0080, CANE - .035, M.DARK], [.0110, CANE - .034, M.RUBBER], [.0135, CANE - .004, M.RUBBER], [.0110, CANE, M.RUBBER], [0, CANE, M.RUBBER]], n, (a, b, c) => [a, b + .046, c]); return s; };
export const GOODS = { cane };
