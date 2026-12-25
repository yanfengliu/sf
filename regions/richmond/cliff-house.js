import { block } from './cliff-block.js';
import { link, wing } from './cliff-north.js';
import { palms, terrace } from './cliff-sea.js';
import { CH } from './cliff-plan.js';

// The Cliff House, 1090 Point Lobos Avenue. Plan, measures and colours: cliff-plan.js; sources and guesses: notes.md.
export default (ctx, near) => { block(ctx, near); wing(ctx, near); link(ctx, near); terrace(ctx, near); palms(ctx, near); lamps(ctx); };
// Small warm lamps on the walls (photograph at dusk, their places are guessed): two along the stair, one at the glass entrance, two under the terrace.
const lamps = ctx => { for (const [u, y, v, cd] of [[17.65, 23.3, -37.2, 110], [15.6, 20.3, -44.2, 110], [11.2, 28.4, -19.6, 140], [-11.4, 20.6, -8.4, 90], [-13.4, 20.6, 4.2, 90]]) ctx.glow(CH.w(u, y, v), { cd, tone: 3, reach: 9, seen: 0.07 }); };
