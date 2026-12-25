# Richmond, Lands End, Lincoln Park

Sheets B5 to G5. Owner: `region:richmond` (same session as Marina and Presidio). Places are `x, z` in metres. Photographs are Wikimedia Commons and the Library of Congress, for study only; sources and licences lie beside them in `data/raw/photos/landmarks/<folder>/credits.json`.

## State

| part | state |
| --- | --- |
| Cliff House with plaza, stair, forecourt, path to the lookout (`cliff-house`, `cliff-house-plaza`), its cliffs (`cliff-house-rocks`), viaduct and sea wall of the road (`beach-road`), rock faces of Sutro Heights, sand of Kelly's Cove, Camera Obscura (`camera-obscura`) | stand, compared with photographs by day and at night |
| Legion of Honor with the Thinker | building stands, its forecourt is on the way; comes with the next commit |
| Sutro Baths' ruins, Lands End Lookout, Sutro Heights, Temple Emanu-El, Holy Virgin Cathedral, St. Ignatius and the university, Balboa and Alexandria Theatres, rows on Clement Street and Geary | not begun |

## Cliff House (-8302, 2607)

**Axes** (`CH` in `cliff-plan.js`, plain in `cliff-lines.js`): 0, 0 is -8302, 2607; u runs to the street (east-north-east), v along the coast to the beach.

| file | what |
| --- | --- |
| `cliff-lines.js` | lines shared by buildings and ground: parapets, old wall, stair, bank |
| `cliff-plan.js` | surfaces, colours, bays, heights |
| `cliff-block.js`, `cliff-north.js`, `cliff-sea.js`, `cliff-house.js` | the block of 1909, the wing and the glass lobby of 2004, terrace over the plaza with its rails and palms, putting together and lamps |
| `cliff-plaza.js`, `cliff-shore.js`, `cliff-scan.js` | parapet, old wall beside the path (plaster, then rubble), bank with ice plants, rock of the lookout |
| `cliff-rocks.js`, `cliff-rocks-scan.js`, `relief.js` | the cliffs: profiles from the scan with their points evenly spaced along the rock, broken into blocks along three sets of planes, ice plants where it is flat |
| `cliff-road.js` | the road over the beach: seven arches, sloping wall, parapet all along |
| `cliff-heights.js`, `cliff-heights-scan.js` | three bare rock faces above the road; their borders wander, so that they grow out of the slope |
| `camera-obscura.js` | the Giant Camera |
| `ground.js`, `cliff-ground-scan.js` | plaza, path, stair, forecourt; under the rocks the ground lies 5 m (cliffs) or a few decimetres (north slope) below the survey, so that nothing of it looks out; level beach before the sea wall, damp and wet sand towards the water, dry scrub on the slope, no wall between road and hill |

**Sources.** Laser scan of 2023: outline, heights, cliffs, parapets, stair, road, wall, beach, slope (`at_-8270_2490`, `at_-8230_2800`, `at_-8190_2650`). Photographs: the block from Ocean Beach and from the south path (bays counted: 11 by 9), the wing from the Sutro Baths (2013, 2017, 2018), the camera (2011, 2022, at dusk).

**The place of the famous photograph.** `Cliff_House_from_Ocean_Beach.jpg` was taken at -8187, 3199 (solved from the corners of the house, the street lamps and the first piers of the viaduct, good to a metre), 9.8 degrees high: compare from there.

**Guesses.** Which bays of the west side are doors; the shelter under the terrace; doors at the foot of the fin; panes of the wing in even steps (2.4 m; six in the lobby); windows on the street side only in its two southern bays; places of the five small lamps; outer wall of the stair; the rubble wall south of the photographs; which parts of the cliff carry plants. On the road: arches and brackets are counted on the photograph as far as it shows them (four piers), the last three repeat them; the room behind the arches is only 0.6 m deep and dark; no free photograph of the sloping wall was found, its surface (weathered concrete, joints every 3 m) is a guess, graffiti are left out. On the camera: thickness and second place of the knob, battens of the door, direction of the turret; its ring is painted blue as in 2011, in 2022 it was mostly rust.

**Left out.** The wind turbine of 2017 (gone), benches and signs on the plaza, Seal Rocks beyond what the terrain shows.

**Weak.** The house is closed since the end of 2020, here some of its rooms are lit. The sea is flat where it meets the sand, without surf (water is the lead's). The slope north of the hand-made one, down to the baths, is still the city's lawn with a fence that is not there: it belongs to the Sutro Baths, the next piece here.

## Next, in this order

1. Sutro Baths' ruins with the slope, the paths and the lookout; the scan of the place is there (`at_-8270_2490`).
2. Holy Virgin Cathedral on Geary (-5838, 2386) with its gilded domes; its scan is there too.
3. Temple Emanu-El (-3496, 1580), St. Ignatius (-2841, 2835); scans are there.
4. Balboa (-6889, 2890) and Alexandria Theatre (-5090, 2316), Clement Street.
