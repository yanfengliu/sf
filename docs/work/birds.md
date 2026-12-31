# Birds

Code: `src/world/birds/`. Test page: `/stage.html?asset=birds` (`src/world/assets/birds.js`). Test without a browser: `node tools/birdtest.mjs`.

## How to use them

```js
import { open, pilot, track, ring, LAST } from 'src/world/birds/index.js';
const B = await open(sf);                              // once per page, after it stands; sets sf.birds
const a = B.actor({ kind: 'parrot', seed: 3 });        // a bird somebody else moves (size: 0.94 … 1.06 and red: 0 … 1 can be given, otherwise the seed decides)
a.set({ at, ahead, up, move: 'fly', beat, power });    // everything about one moment; what is left out takes its ordinary value
a.place('eye-left');                                   // { at, ahead, up } in the world, right after set()
B.update(dt, clock);                                   // once per moment, after the people have moved
```

- `at` is the middle of the body in the air and the point between the feet on a perch (top of the bark). `launch` starts with the one and ends with the other, `land` stands on its feet all the way.
- Moves: sit, sleep, shake, preen, walk, launch, fly, glide, brake, land. `beat` grows by one per wing beat (fly, brake), from 0 to 1 (launch, land) or per loop (all others: `LAST[move]` seconds). `from`, `blend` (1 … 0) and `was` (the phase of that move) blend from another move.
- `perch` (half the thickness of the branch in metres) and `along` (which way it runs) let the toes close round it.
- Head: `look: [x, y, z]` turns it to a place, `eye: 'left'` or `'right'` lets that eye look straight at it; `turn`, `nod`, `tip` (radians) are added. `calm: 1` stops all glances and all drifting of head and body, only breathing and blinking go on; `lid: 0` stops the blinking too.
- `lid`, `third` (the inner lid), `pupil`, `ruffle`, `beak`, `spread`, `fold`, `fade`: 0 … 1.
- `tuck`: 0 … 1, wings half folded and still, the tail closed: how a parrot slips through a gap. `fold` draws the wings in completely, for a dive.
- `place()` knows eye, eye-left, head, beak, back, breast, wing-left, wing-right, tip-left, tip-right, tail, tail-tip, feet.

Flying: `pilot(way, { seed, kind, leave, land, calm })` returns `t => state`. `way(t)` gives a place; `track([{ t, at }, …])` makes a smooth way through points, `ring({ at, radius, seconds, rise })` one that goes round a place. `leave: { time, at, ahead, along, perch }`: it sits there until its feet let go at `time`. `land: { time, at, ahead, along, perch, acts: [[58.7, 'shake'], …] }`: its feet close at `time`. `at` may be a function of the time when the twig sways. Speeds above 18 m/s count as 18, it leans at most 55 degrees and climbs or dives by at most 35.

Crowds: `B.flock({ kind, n, seed, path, room, groups, land, leave })`, see the head of `flock.js`.

Very near pictures (closer than about half a metre): the camera's `near` has to be smaller than its usual 0.12 m, and `engine.macro = { x, y, z, r }` (`src/engine/macro.js`) gives the shadows of single feathers.
