import { bowl } from './bowl.js';
import { brick } from './brick.js';
import { west } from './west.js';
import { water } from './water.js';
import { centre } from './centre.js';
import { field } from './field.js';
import { toys } from './toys.js';

// The ballpark on the bay (../notes.md).
export default (ctx, near) => {
  bowl(ctx, near); brick(ctx, near); west(ctx, near); water(ctx, near); centre(ctx, near); field(ctx, near); toys(ctx, near);
};
