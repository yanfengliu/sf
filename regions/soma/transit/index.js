// The Transit Center with the garden on its roof. The page sees four buildings side by side, so that the near version of one end need not come with the other end 400 m away.
import { C, TURN } from './plan.js';
import { skin } from './skin.js';
import { park } from './park.js';
import { square } from './square.js';

const setup = G => G.at(C[0], 0, C[1], TURN);
export const part = (ctx, near, k) => { if (k === 'square') square(ctx, near, setup); else { skin(ctx, near, k, setup); park(ctx, near, k, setup); } };
