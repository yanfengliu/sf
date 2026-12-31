// The smallest things of the city: bees at work, dew, petals that fall, a butterfly, and the branch the wild parrots sleep on (../trees/perch.js).
//   const small = await open(sf)          once the page stands, never before its first picture
//   small.update(dt, clock)               once a picture; clock is the city's clock (sf.clock)
//   small.perch                           the branch, see there
// Everything is worked out from the clock and a chance number, nothing remembers the picture before.
import { openPerch } from '../trees/perch.js';

class Small {
  constructor(sf) { this.sf = sf; this.engine = sf.engine; }
  async open() { this.perch = await openPerch(this.engine); return this; }
  update(dt, clock) { this.clock = clock; }
}
let made = null; export const open = sf => made ??= new Small(sf).open();
