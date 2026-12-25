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

## Wild ground: dunes and natural hills (next after the publish of 25 December)

Why: the dunes behind Ocean Beach and the natural hills (Bernal, Twin Peaks, Corona Heights, Glen Canyon, Bayview Hill, McLaren Park, the Presidio's bluffs, Fort Funston) are drawn as mown green lawn. In late June the grass there is straw-coloured, knee-high and patchy, with dark coyote brush and lupine in the hollows; dunes are sand with tufts of grey-green marram grass and mats of ice plant.

1. `src/world/ground/yards.js`: two more stones at the end of `STONE.names`, `dune` (14) and `wild` (15), both also in `STONE.soft` and in the green list of `growing()`. `yards.card.js`: two more rows of `LAYER` (dune like sand, wild like soil) and two cases of `coverAt`.
2. `src/world/streets.js` line 207 (`kind > 8 && kind < 12`): dune = its own sand with grass over it by `coverAt`; wild = like lawn, `col` is the colour of the grass there, patches of green and straw by the noises of 9 m and 1.7 m, flag FOLIAGE. No new texture: that stage is full. The same in `src/world/freeways/parts.js` (theirs: a wish).
3. `src/world/ground/turf.js`: for 14 and 15 tall blades (dune 0.4 to 0.9 m, wild 0.2 to 0.5 m) drawn together into clumps on a jittered grid of about 0.45 m, bent by the wind; they shrink into the ground between 15 and 22 m like all others.
4. `tools/bake/yards.mjs`: inside `grounds` of the kind "natural resource management area", `nature` of the kinds scrub, heath, grassland, and the grown parts of beaches and sand (Ocean Beach, Sunset Dunes, Baker Beach, Fort Funston) the kinds 5 and 7 become `wild` or `dune`; the colour of `wild` comes from the aerial picture, so that north slopes stay green.
5. Shrubs as trees of the species `shrub` where the aerial picture shows dark spots of 1 to 4 m in those areas (`tools/bake/trees`), for the outline of the hills.
6. Look at: dunes `-7995,~1.7,5230;-7960,~2,5190;60` and `-7900,~14,5300;-7990,~4,5200;60`, Bernal Hill (449, 6466), Twin Peaks, Corona Heights (-1668, 4046), Glen Canyon (-2019, 6732).
