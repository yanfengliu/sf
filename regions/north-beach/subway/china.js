import { AT, TURN } from './china-plan.js';
import { kit } from './kit.js';
import { hallInside } from './china-hall.js';
import { outside } from './china-front.js';
import { upperPlaza } from './china-roof.js';
import { streetStair } from './china-street.js';

export default function chinatown(ctx, near) {
  const T = kit(ctx, near, AT, TURN);
  outside(T);
  hallInside(T);
  upperPlaza(T);
  streetStair(T);
  ctx.put('Chinatown station and plaza', T.G);
  if (near) ctx.put('Doors, signs, planting and stair details', T.F, { feature: 0.053 });
  ctx.wires('Rails and balustrades', T.W, { round: true });
}
