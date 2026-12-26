# Richmond, Lands End, Lincoln Park

Sheets B5 to G5. Owner: `region:richmond` (same session as Marina and Presidio). Places are `x, z` in metres. Photographs are Wikimedia Commons and the Library of Congress, for study only; sources and licences lie beside them in `data/raw/photos/landmarks/<folder>/credits.json`.

## State

| part | state |
| --- | --- |
| Cliff House with plaza, stair, forecourt, path to the lookout (`cliff-house`, `cliff-house-plaza`), its cliffs (`cliff-house-rocks`), viaduct and sea wall of the road (`beach-road`), rock faces of Sutro Heights, sand of Kelly's Cove, Camera Obscura (`camera-obscura`) | stand, compared with photographs by day and at night |
| Legion of Honor (`legion-of-honor`) with the Thinker (`the-thinker`) and its forecourt (`legion-forecourt`): walk, lawns, balustrades, lions, El Cid, Joan of Arc, rim of the basin | stand, compared with photographs by day and at night |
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

## Legion of Honor (-7137, 1921), 1924

Drawn at rest: x to the right as seen from the drive, z towards the drive, 0 on the axis through gateway, Thinker, pyramid, portico and rotunda; `PLACE` in `legion-stone.js` turns it into the city. The right half is drawn, the left one is its mirror image; single things come after that.

| file | what |
| --- | --- |
| `legion-stone.js`, `kit.js` | axes, surfaces, colours, profiles; ashlar, orders, balustrades, garlands, copies |
| `legion-front.js`, `legion-gate.js` | pavilions towards the drive, triumphal gateway with its vault |
| `legion-court.js` | colonnades, portico, floor laid stone by stone, glass pyramid, pedestal |
| `legion-walls.js`, `legion-rotunda.js` | long sides, rear front, roofs; rotunda with its dome |
| `legion-figures.js`, `legion-boughs.js`, `legion-busts.js`, `legion-sculpt.js` | reliefs, Fames, branches, busts, statues; soft solids laid into triangles |
| `legion-thinker.js` | the Thinker, an entry of his own with his own label |
| `legion-lines.js` | the forecourt's lines and heights; building, ground and trees read them from here |
| `legion-forecourt.js` | an entry of its own: balustrade round the lawns, rails and lamps of the walk, hedges and flowers, pedestals, signs of the parking places, rim of the basin |
| `legion-riders.js` | El Cid, Joan of Arc, the lions: one list of solids for each, carved near by, drawn as prisms far away |
| `ground.js`, `trees.js` | walk with its slabs, lawns, beds, steps, parking places, wood chips up to the drive, ground under the court (0.3 m below its floor); shrubs where the scan shows them, no trees on the lawns. Bare beds are `sand` and `gravel` in earth colours: `soil` and `mulch` grow weeds of their own |

**Sources.** Laser scan of 2023: outline, heights, roofs; in the forecourt the balustrade's round ends (radius 13.73, fitted to 5 cm), the lawns' heights every five metres, height, length and place of every sculpture. Photographs of 2008 to 2023 (exterior series of 3 January 2015, rear front, court, night) and the pictures of the Library of Congress. The Thinker: four photographs whose standpoints were solved from the columns behind him, 330 points of his outline (about 1 cm). El Cid: two photographs from his right side, his outline from the left; Joan of Arc: her outline against the morning sun; the right lion from the drive (365 pixels a metre).

**Night.** Boxes on the lawn light pavilions and gateway (420 and 460 candela: more washes the amber out), bollards the walk; at the head of the steps stand two lamps on each side (one of them amber), at their foot and low at the rails small ones: all as in the photograph at night. Loggias and court are paler than the front, small spots the loggias, a cove the portico (photograph `Legion_of_Honor_at_night.jpg`).

**Guesses.** Everything behind the doors (dark), the long sides' basement below the trees, colours in even light. In the forecourt: slabs of 1.83 by 1.22 m (from the perspective of one photograph), flowers beside the walk; the left lion is the right one mirrored; Joan's horse is El Cid's at two thirds with another neck, head and tail, her face and armour are plain.

**Weak.** The busts in the round shells are plainer than the real ones, the relief of trophies under them is rounder; both are seen from ten metres and more. The riders have no inscriptions on their pedestals and no mail or ornament on their clothes. The basin's water is the city's: dark, without its jet (asked of the lead). 249,000 triangles near by, the most a building may have; the forecourt adds 151,000.

## St. Ignatius (-2882, 2901), 1914

`st-ignatius.js` puts it together: right half first, then its mirror image, then what stands once. `ignatius-parts.js` colours, styles, columns, cornices, balusters; `ignatius-front.js` portico, upper order, pediment, small lantern, statue, square parts of the towers; `ignatius-high.js` octagons, belfries, caps, spires; `ignatius-nave.js` aisles, clerestory, choir, drum, dome, bell tower. Axes: `PLACE`, 9.5 degrees, fitted from dome, both towers and the nave's walls, all within 5 cm.

**Three layers.** The near version is seen up to 500 m, its carved detail (feature 0.08) only up to about 100 m. `D.afar` therefore draws the same things in plain shapes for the way between, with the very code of the far version: windows with their columns, yellow rings and pilasters, capitals.

**Sources.** Sizes: laser survey of 2023 (USGS, public domain), every storey at 10 cm steps; scaffolding of that year at the east tower and west of the dome left out. Forms and colours: Wikimedia Commons, `data/raw/photos/landmarks/st-ignatius/credits.json`: 21 pictures of 27 January 2018 (CC BY-SA 4.0), one from the south-east (CC BY-SA 3.0), one from afar of 2012 (CC BY-SA 4.0), the dome of January 2024 (CC0), the lights of 30 April 2024 before dawn (CC BY 4.0). Year and architect: Wikipedia and the university's own page.

**Lights** after that night picture: amber in the portico and on the upper order, pale light on the towers from their cornices, violet on the three pediments, rose in the three lanterns. That year nets hung round the belfries; here they are open and lit from inside.

**Guesses.** East side below the balustrade (plain brick with shallow arches: only the scan shows it), north front, everything behind doors and windows, louvres and bell in the bell tower (left empty).

**Weak.** Doors without panels in relief; the wreath over the side door has garlands instead of its two cherubs; windows without their pictures; the capitals of the drum's strips are plain blocks except on the three gabled fronts. 238,000 triangles near by, close to the limit.

## Temple Emanu-El (-3528, 1590), 1926

`temple-emanu-el.js` puts it together in three parts (dome, court, hall), each with its fine work in pieces of its own. `emanu-parts.js` colours, styles, tiled slopes, eaves, gables, vaults, columns; `emanu-dome.js` dome, drum, stepped block, four arms with the great windows, apse; `emanu-porch.js` porch with its niche, portal, pylons, wings, floor and fountain; `emanu-court.js` cloisters, range and gatehouse on Lake Street, assembly wing, awning. Axes: `PLACE`, 3.6 degrees, axis of the dome fitted in the scan.

**Tiles.** `tiles(G, corners)` lays a slope: in the near version real rows of half-round tiles 0.42 m apart lie on it (`G.caps`, a piece with feature 0.14, with their ends at the eave), the pattern of the flat surface runs in the same rows, so nothing jumps when they go. The dome has twelve such rows to each of its sixteen fields.

**Sources.** Laser survey of 2023 (USGS, public domain): all planes, ridges, eaves, piers, the drum storey by storey, the three steps of the piers in the east window. Three photographs of Wikimedia Commons, `data/raw/photos/landmarks/temple-emanu-el/credits.json`: Lake Street (CC BY-SA 3.0) and Arguello Boulevard (public domain), whose standpoints were computed from the scan so that windows, arches and bands could be read off in metres; the portal in the court (CC BY-SA 4.0). Year, architects: NoeHill and PCAD.

**Guesses.** The wall below the trees on Lake Street (doors and railings partly hidden), the lane side in the west, the apse in the north, the paving of the court, rooms behind doors and windows (closed), capitals of the cloister. Night: no photograph after dark was found, so only lanterns in gate, portal and cloisters and a soft light in the niche.

**Weak.** Carving is simplified: corbels without their faces, friezes of the portal as rows of small brackets, the tables of the law with plain strokes instead of letters. The mosaic floor behind the door is not shown. 134,500 triangles near by.

## Next, in this order

1. Sutro Baths' ruins with the slope, the paths and the lookout; the scan of the place is there (`at_-8270_2490`).
2. Holy Virgin Cathedral on Geary (-5838, 2386) with its gilded domes; its scan is there too.
3. Balboa (-6889, 2890) and Alexandria Theatre (-5090, 2316), Clement Street.
