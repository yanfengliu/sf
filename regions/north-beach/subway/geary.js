import { AT, TURN } from './geary-plan.js';
import { kit } from './kit.js';
import { upper } from './geary-roof.js';
import { street } from './geary-gate.js';
import { below } from './geary-hall.js';

export default function station(ctx, near) {
  const T = kit(ctx, near, AT, TURN);
  upper(T);
  below(T);
  street(T);
  ctx.put('Union Square, Geary Street station', T.G);
  if (near) ctx.put('Geary Street grille, lights and signs', T.F, { feature: 0.052 });
  ctx.wires('Geary Street rails and panels', T.W, { round: true });
}
