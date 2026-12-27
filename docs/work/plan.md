# San Francisco in the browser: working plan

Owner's brief (2026-12-22): build out the whole city, as realistic as possible, in the browser with three.js. Start with a small area as a proof of concept to review. Quality bar: someone who does this for a living would be impressed. Study references, get a rough version working end to end, then spend most of the time looking and improving. Check back-to-back frames for flicker. Get a fresh critic, then do another full pass. Report what is still weak.

## Area

Russian Hill: the crooked block of Lombard and the Hyde Street cable car hill. Detailed box in local metres: x -230..360, z -360..200. The origin is on Hyde about 50 m south of Lombard (Hyde and Lombard cross at -8, -55). x east, y up, z south. The rest of the city, the bay, Alcatraz and Marin are real data at lower detail, so the wide views are honest and the method is shown to scale.

## Approach

Reconstruct from measurement, then add architecture. Sources: USGS 2023 lidar at 91 points per square metre, USGS terrain and aerial imagery, DataSF footprints, curbs, parcels, assessor records, street trees and signs, OpenStreetMap. Reference photos are from Wikimedia Commons and are for study only.

- `tools/data/` fetches and rasterizes. Raw data stays in ignored `data/`.
- `tools/build/` (city massing, geometry helpers) and `tools/bake/` (streets, buildings, trees) turn data into compact binaries under ignored `public/world/`.
- `src/engine/` is a deferred renderer on three.js WebGL2: physical sky, cascaded soft shadows, ambient occlusion, reflections traced through the city height map, temporal antialiasing.
- `src/world/` holds materials, plants, vehicles, water.
- `tools/shot.mjs` renders fixed views headlessly for comparison with references.

## What the owner notices (from sibling projects)

Fake or primitive trees and houses, tidy uniform yards, people sliding or passing through things, shimmer when the camera moves, black frames, slow first load, panels shown before they are asked for.

## Wild ground: dunes and natural hills

Done on 25 December for the whole city: `tools/bake/yards/wild.mjs` marks natural places (the city's natural areas, dunes, bluffs, the Marin headland, Alcatraz, Yerba Buena) and sorts them by the aerial picture into dry grass, half dry grass, brush, bare earth, rock, dune and sand; `wildAt` and `wildCol` in `src/world/ground/yards.card.js` draw them, `turf.js` grows the blades. Ice plant colours the bluffs at Fort Funston. Inside natural places steep ground stays what it is, elsewhere a steep bank is grown over.

Still to do, in this order:

1. Bushes as real plants: a step after `tools/bake/trees/clear.mjs` that finds bushes in the laser scan (at least 1 m high, inside natural places, off paths, roads and houses) and adds them as the species `shrub` at the end of `trees.bin`: about 100,000, for the outline of the hills.
2. Beach grass as real blades between 22 and 80 m: the dunes at Ocean Beach have too few tufts.
3. Corona Heights: hard edges between green and brown patches.
4. The same colours for the slopes beside freeways (`src/world/freeways/parts.js`, the freeways session's file: a wish).
5. Look at Golden Gate Park's rough ground, McLaren Park and the Presidio's bluffs.

## Walls behind the sidewalk (25 December)

- Found at Filbert (-1777,464), sheet H4: the survey jumps from 25.1 to 28.1 m within two metres behind the sidewalk, a retaining wall in reality; ours is a smooth hump of lawn and concrete slabs.
- Cause: `tools/bake/sheet-ground.mjs` ("walls behind the sidewalk") measures the step only at the points of a lot line, and a lot line has points only at its corners. Along a straight front of 100 m nobody looks.
- Cure: walk along every lot line metre by metre, make runs where the ground behind stands 0.45 m or more above (or below) the sidewalk and no house stands on the line, and hand them to the page as `LINE.WALL` like the walls of `stands.mjs` (foot, ground above, top), so the ground is level up to the wall on both sides.
- Doors behind such a wall need a way through it: an opening with steps.
- Afterwards: things, trees (seat, clear, check), wires, life's doors and footways, then publish.
- Built and baked over the whole city (05dbe98, 47a2023). `tools/bake/ground/lotwalls.mjs` walks the lot lines; `madeOf` picks brick, stone, block, stucco or board-cast concrete by rule after photographs; `coping` lays the top level or in steps. Heights come from the laser survey, everything else about a wall is a guess.
- Every front door found on the drawn houses gets its way: an opening in the wall with a flight between cheeks where the door lies higher, a paved path with a gate through the fence where it lies back (`tools/bake/yards/doorways.mjs`, records in `data/work/frontdoors/`).
- Lots no car can climb, but whose house shows a garage, get the garage door in the wall itself (`data/work/gates/`, 111 in the city; models `wall_garage`, `wall_garage_boards`).
- Banks steeper than a mower manages carry ground cover instead of lawn (`banked()` in `src/world/ground/yards.card.js`).
- Around the lines of a court the ground is painted as far as the fence (`tools/bake/yards/cages.mjs`): 249 courts in cages and 253 without one get their extent and colour from the aerial picture; fences of neighbouring courts meet.
- Upright ground has a shader of its own, `src/world/ground/masonry.js`; the street shader draws level surfaces only.
- Left: some houses still show a garage door up on a bank; a street tree can stand before a door in a wall.

## The Embarcadero (25 December)

- `regions/embarcadero`: the tracks lie in cobbles at the height of the street between two raised strips with palms, as photographs from 2017 to 2020 show; high platforms with ramps and shelters at Folsom, Brannan, 2nd and King, 4th and King; one paving from the curb to the water.
- `plan.js` is written by a script from the tracks of the open map, our curbs and the aerial picture. Lengths and places of the platforms are measured by eye in the aerial picture; the height of 0.86 m is that of the light rail cars' floor.
- A paving can keep to raised ground (`only: 'raised'`), so its ring may reach over a curb into the roadway without colouring it.
