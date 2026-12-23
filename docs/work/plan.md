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
