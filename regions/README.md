# Regions

Rules build the whole city: 177,000 houses, every street, every tree. A region session adds what rules cannot know about its part of town: the buildings people recognize, the look of its main streets, its landmarks, its shops and customs. Everything it writes lives in `regions/<region>/`, so regions never touch each other's files or the shared code. `docs/work/full-city.md` tells the whole plan, `docs/work/prompt.md` how a session starts.

A missing file means nothing to add. A broken file is reported in the console and left out; it never stops the city.

| File | What it holds | Read by |
| --- | --- | --- |
| `region.js` | name, map sheets, what the region is known for | tools |
| `houses.js` | houses built by hand, corrections of the rules for single houses, houses to take away | the page |
| `famous.js` | the buildings by which people know this part of town: towers, churches, halls, monuments. A light list; each building is a file of its own | the page, piece by piece |
| `landmarks.js` | the older form of the same: everything at once and always on the graphics card. New buildings go into `famous.js` | the page |
| `trees.js` | trees to take away and to add | the page |
| `ground.js` | squares, terraces, pavings, garden walls, flights of steps | the page, and the bakes that stand cars, trees and lamps on it |
| `things.js` | lamps, signs, benches, hedges and other single objects | `tools/bake/things.mjs`, which lead runs after your commit |
| `places.js` | shops, schools, hours, events, customs that open data does not have | the life session; ask it for the format |
| `notes.md` | what is done, where facts come from, what is weak, what comes next | the next session |

Wrong streets (a curb that is not there, concrete instead of asphalt, a missing lane): write place, what is there and what should be there, and ask streets: `node tools/own.mjs ask region:<region> streets "…"`. The same for anything else in shared code.

## houses.js

```js
import { Kit, MAT } from '../../src/world/buildings/kit.js';

const pinkBays = (r, lod) => { const k = new Kit(r, lod, 'E9B7A6', 'F4EEE0'); /* walls, windows, roof */ return k.done(); };

export default [
  { at: [723, -5.8], name: '1823 Powell Street', build: pinkBays, set: { wall: 'E9B7A6' } }, // built by hand; `set` colours the simple version seen from far away
  { at: [721.3, -13.5], set: { kind: 'edwardian', wall: '7E5248', trim: 'F1EEE5', cornice: 'bracket' } }, // the rules build it, with these facts
  { at: [720.8, -20.8], gone: true },       // torn down, or a landmark stands there
  { at: [719.3, -27.3], record: { h: 14.2 } }, // measured: height above the foot
];
```

`at` is any place inside the outline of the house, x east and z south in metres, as `node tools/trace.mjs house <x> <z>` finds it. A building that is measured to be right in its rules needs no entry. A house that really reaches out over its plot (a canopy, a sign, a porch over the sidewalk) says so with `beyond: 6`, the metres that `trace.mjs check` then allows instead of 4.

Words for `set` (all optional): `year`, `kind` (edwardian, marina, apartment, mid, slab, modern), colours in hex as paint looks in even light `wall trim sash side door gar roof tileCol timber`, `wallMat` and `sideMat` (numbers of `MAT` in `src/world/buildings/geo.js`), `brick`, `op` (window type: dh double hung, cas casement, sl sliding, fx fixed), `winW winH sillH gap` (window size and spacing in metres), `fh gh` (height of upper floors and of the ground floor), `cornice` (bracket, dentil, plain, tile, step, mold, coping, eave), `parapet`, `balcony` (bars, solid, glass), `escape` (fire escape), `entryArch`, `bays` (0 none), `board`, `shop`, `curtain` (glass front). `src/world/buildings/style.js` shows what each does.

Building by hand: `src/world/buildings/kit.js` holds the tools (walls with openings, windows with real sashes, arches, cornices, tiled eaves, railings, fire stairs, roof things). Good examples to read first: `src/world/buildings/hyde.js` (2319 Hyde, 1100 Lombard) and `block.js`. `lod` 0 is close up (at most 40,000 triangles), 1 from about 60 m (9,000), 2 from about 170 m (1,500). All three must have the same outline and colours, or the change shows. Random choices that only level 0 makes come from `k.Q`, all others from `k.R` in the same order at every level.

## famous.js

One entry for every building: where it stands, the cylinder it fits into, which houses of the rules make way, and `open: () => import('./city-hall.js')`. The building's file exports `(ctx, near) => { … }` and is built twice by a helper: a far version that is always there (at most 6,000 triangles) and a near one that comes when somebody walks up or zooms in and goes when they leave. All about it, with the tools for measuring and looking, is in `docs/work/landmarks.md`; the example is `regions/civic-center/peace-pagoda.js`.

## landmarks.js

```js
import { plain, win, STY } from '../../src/world/assets/landmarks/styles.js';
export default ctx => {
  const tile = ctx.tile(x, y, z, 40);            // the ball it fits in: middle and radius, for its own sunlight map
  const G = ctx.geo(tile), F = ctx.geo(tile);    // the mass, and fine detail that is only drawn near
  G.use(0xc3baa8, { sty: STY.ashlar }); G.box(x0, y0, z0, x1, y1, z1, ''); // …
  ctx.put('Name', G, { tile }); ctx.put('Name detail', F, { tile, feature: 0.35 });
};
```

Take away the house the rules put there with `{ at, gone: true }` in `houses.js`. Examples: `src/world/assets/landmarks/churches.js`, `towers.js`, `coit.js`. Read `context.js` and `mesh.js` there first. What already stands (Coit Tower, Transamerica Pyramid, Saints Peter and Paul, Grace Cathedral, Ghirardelli Square, the bridges, Alcatraz and the tallest towers) stays in the shared files until its region takes it over.

What a landmark shines with after dark is declared beside its geometry, in world coordinates; it comes on with the street lamps and costs nothing by day:

```js
ctx.flood([x, y, z], [tx, ty, tz], { cd: 40000, tone: 0, wide: 0.2 });   // a floodlight and the spot it points at; wide = half its opening (tangent)
ctx.glow([x, y, z], { cd: 200, tone: 3, reach: 12, seen: 0.15 });        // a lamp in a lantern, a belfry or a loggia; seen = radius of the bulb if one can look into it
ctx.beacon([x, y, z], { cd: 32, every: 0 });                             // only seen itself: red lamps on towers; every = seconds between two flashes
ctx.lamp('lamp_dragon', x, y, z, yaw);                                   // a street lamp of a kind from src/world/things/lamps.job.js, its light only
ctx.rope([x0, y0, z0], [x1, y1, z1], 0, 60, { every: 0.3, still: true }); // a string of bulbs from foot to top, candelas per metre
```

`tone` is 0 warm white (3000 K), 1 neutral (4000 K), 2 sodium orange, 3 bulb (2700 K), 4 white, or `[r, g, b]`. Floodlights throw no shadows, so put them where nothing stands in their way. A floodlit wall looks right at 6 to 12 cd/m², a clock face at 60, a lit sign at 150 to 300; far more burns out to white. For windows, `win({ …, lit: 0.3 })` in `styles.js` is the share that is lit: above 0 floor by floor as in offices, below 0 room by room as in flats and hotels. Surfaces that shine by themselves take `ex` in `G.use`: 30 to 40 reads as a lit wall. Look at it with `?t=22`.

## trees.js

```js
export default { drop: [[748.7, -22.4, 1]], add: [{ species: 'fanpalm', at: [745, -18], h: 14, r: 2.5, street: true, pit: 0.6 }] };
```

`drop`: x, z and radius. `add`: height `h` and crown radius `r` in metres; `street`: no leaves below head height; `pit`: half width of the opening in the sidewalk; `y`: only if it does not stand on the ground. Species: pollard, plane, ficus, olive, pittosporum, privet, lophostemon, metrosideros, arbutus, plum, broadleaf, magnolia, narrow, shrub, afrocarpus, juniper, bay, bronze, yew, cypress, pine, redwood, eucalyptus, cordyline, fanpalm, phoenix.

## ground.js

Squares and terraces, pavings, walls and steps. They replace what the rules put there: the surveyed ground, yards, the steps and paths of the open map.

```js
const G = -9.4; // the streets here run 9.4 degrees west of north
export default {
  areas: [ // later ones lie on earlier ones
    { name: 'Upper terrace', ring: [[1230, 700], [1262, 695], [1268, 735], [1236, 740]], y: 21.4, // one height, or a slope, or a smooth surface: [[x, z, height], …] with three or more places
      pave: { stone: 'brick', bond: 'herringbone', turn: G, bands: { every: 6, wide: 0.6, colour: '#8f8d88', both: true } },
      edge: { stone: 'granite', size: [1.2, 0.5], bond: 'running' } }, // the upright faces where it ends higher or lower than what is beside it; plain concrete if you leave it out
    { name: 'Lawn', ring: [/* … */], up: 0.35, pave: 'lawn' },   // raised above what lies under it
    { name: 'Tracks', ring: [/* … */], pave: { stone: 'cobble' } }, // neither y nor up: the ground keeps its shape and only looks different. On a roadway paint and rails stay on top. With only: 'walk' just the sidewalks inside the ring take the paving (Market Street's brick, src/world/ground/ways.js), with only: 'lot' just yards and squares, with only: 'raised' both: such a ring may reach over the curb into the roadway
  ],
  walls: [{ line: [[1230, 700], [1236, 740]], top: { over: 0.45 }, thick: 0.3, pave: 'concrete', cap: { high: 0.08, out: 0.03 } }],
  steps: [{ line: [[1240, 742], [1238, 738]], wide: 5, cheeks: true, stone: 'granite' }],
  drop: [{ ring: [/* … */], what: ['paint'] }],
};
```

- `pave` is the name of a stone or an object. Stones: concrete, granite, brick, cobble, slate, tile, asphalt, gravel, sand, soil, mulch, lawn, wood, rubber, dune (sand with tufts of beach grass and ice plant), wild (knee-high dry grass). Lawn, soil, mulch, dune and wild grow their own blades and leaves, whatever the map of yards says about the place. All of the rest is optional: `colour` (hex, in even light: a sunlit photograph shows stone one or two steps too light), `other` and `share` (part of the stones has a second colour), `vary` 0 to 1 (how much one stone differs from the next), `size` [across, along] in metres or 0 for no joints, `joint` (width), `grout` (its colour), `bond` (stack, running, herringbone, random), `gloss` 0 to 1 (polished), `turn` (degrees clockwise from north in which "along" runs; left out: like the nearest street), `from` (a place [x, z] where joints meet), `bands` (`every`, `wide`, `colour`, `both` directions).
- `ring` follows a lot line by itself where it is within 0.3 m of it, so no strip of yard is left between a square and the sidewalk; `clip: true` keeps a ring exactly as it is written (a round bed beside a curb). Heights are metres above the sea as `sf.groundAt(x, z)` gives them; the laser ground is in `node tools/trace.mjs scan … ground`.
- `hang: 0.25` on an area with `y`: a deck that hangs free. Its upright faces are only so many metres high and one looks under it; the soffit, the beams and a strip of ground below belong to an entry of `famous.js` (`regions/crissy-field/decks.js`).
- `brush: 0…1`: how much of the area bushes of the dunes cover (`tools/bake/trees/bushes.mjs`).
- `melt: { line: [[x, z], …], wide: 4 }`: along this line, usually a stretch of the ring, the area is exactly as high as the land beside it, and within so many metres it goes over to its own `y`. For sand before a wall or a bank behind a walk, so that no step shows where they end (`regions/ocean-beach/ground.js`).
- `walls`: `top` is a height, a list with one for each place of the line, or `{ over }`: that much above the higher ground beside it. First and last place alike: a closed wall. `steps`: `line` is [middle of the foot, middle of the head]; `foot`, `head` (heights) and `n` (risers) follow from the ground there if you leave them out, so the head should touch the upper terrace and the foot the lower one. `stone`: concrete, brick, wood, granite; or a `colour`; `cheeks`: low walls on both sides.
- A wall can carry an open metal railing. Add `rail: { high: .79, colour: '#303c41' }` to the wall. Height in metres is measured above the finished cap. The handrail follows the slope and the posts stay vertical. See `excelsior/ground.js`.
- `yards`: a new look for ground that keeps its shape, inside parks, playgrounds and yards: `{ ring, holes, pave }`, `pave` with `stone`, `colour`, `shape` (concrete 0: joints every 1.5 m, 1: every 3 m, 2: a path with joints across only) and `turn` in degrees. `bare: true` takes the playground surfaces and the paint round courts away that lie in the ring; courts and their lines stay on top. `water` (0 to 1) says how much better than the map shows the lawns in the ring are watered: each goes that share of the way to a green one and keeps its pattern. `grown: true`: the look only goes where something grows already, paths and floors in the ring stay. `paths`: how light the asphalt of the park's paths in the ring is beside that of an average street (1 to 1.98). A lawn whose red is a fifth above its green (#88765e) is a worn one: there the grass thins out to trodden earth, tuft by tuft (`regions/civic-center/alamo.ground.js` uses all of this). Edges follow the map of looks, a spot is 0.65 m; grass grows on a lawn. Unlike `areas` it works on the detailed sheet J3 too. Check: `node tools/repainttest.mjs`.
- `drop`: steps, paths, lots (steps between a sidewalk and the ground behind it), pits, drives, paint, rails.
- `node tools/trace.mjs check <region>` reports mistakes and compares the heights with the laser ground. The page shows a change after a reload. Trees, lamps and parked cars keep their old height until the lead bakes again: ask when a square is done.
- Not on J3 (Lombard and Hyde), whose ground is measured block by block.

## things.js

Lamps, signals, signs, hydrants, benches, bins and poles of the whole city come from the city's own lists and stand where `tools/bake/things.mjs` finds room for them. A region corrects single ones:

```js
export default {
  add: [
    { what: 'lamp_dragon', at: [1201.4, 912.3], turn: 81 },          // turn: degrees clockwise from north, where its front or its arm points
    { what: 'bench_wood', at: [1258.0, 740.2], turn: 189, up: 0.45 } // up: metres above the ground, for things on a terrace
  ],
  drop: [
    { at: [1187.0, 926.0], r: 2 },                                   // everything within 2 m
    { at: [1290.5, 742.0], r: 25, what: ['light_painted', 'stop_sign'] } // only these
  ]
};
```

The names of everything that can be placed are in `src/world/things/kinds.js`. New kinds of thing are built in `src/world/assets/furniture/` (role things): ask with `node tools/own.mjs ask <you> things "..."`, or make them part of a landmark. `node tools/trace.mjs check <region>` tells unknown names. Things placed by hand are not moved: what you say is where they stand.

## From a photograph to a house

1. Look before building. Go through the region at street level in ten or twelve places and from the air, compare with photographs, write down what looks most wrong. Start with what is seen from furthest and by most people.
2. `node tools/trace.mjs house <x> <z>`: outline, walls, heights, address, shops, photographs. The laser scan is the truth for every size and place; outlines of the city are good to 0.3 m, photographs tell what things look like.
3. `node tools/trace.mjs photos <x> <z>` lists free photographs (Wikimedia Commons, Library of Congress, street views of KartaView and Panoramax), `fetch <id>` downloads them. They are for study only: never a texture, never in git. No Google Street View, no pictures from property listings, no plans or pictures of the inside of private homes. People, number plates and names of residents are never copied.
4. `points` and `section` cut through the raw laser points: true wall planes, bay depths and eaves. Roof edges seen from above include the eave (0.4 to 0.6 m more than the wall).
5. `solve` finds the camera of the photograph from corners of houses whose place is known (four points on different depths and two upright edges are enough). Good: a few pixels off everywhere. Then `wall` turns pixels into metres along a wall and heights. Along a wall seen at a grazing angle places are only good to a metre; read them from another photograph.
6. Write the house, `node tools/trace.mjs check <region>`, then `view <photo> --reload` puts photograph and model side by side in the same frame. Compare, fix the worst, look again. Colours: paint in a photograph is more saturated than the paint itself; compare the pictures, not the numbers.
7. Look at it at 5, 60 and 200 m and from the air. Nothing may pop, shimmer, float or stick out of its plot.

For a whole street do the fronts first: ground floors, shop fronts, doors and steps are what people see at eye level. Ten houses with the right doors, colours and shops do more for a street than one perfect house.

## Rules

- Write only in `regions/<region>/`. Commit often with `node tools/own.mjs commit region:<region> "Title in plain words"`, only when the page works with it.
- Your page: `node tools/desk.mjs region:<region>`. Everything on the graphics card or longer than half a minute goes through `node tools/heavy.mjs`.
- No publishing, no branches, no pushes: the lead does that. Never edit `tools/build/`.
- Nothing may appear or vanish suddenly at any distance.
- Real names of places and shops are welcome, names of private persons are not. Never use owners' names from city records.
- Leave `notes.md` so that somebody else could go on tomorrow.
