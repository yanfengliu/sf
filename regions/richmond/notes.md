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
| `legion-walls.js` | long sides, rear front, roofs |
| `legion-round.js`, `legion-rotunda.js` | the rotunda with its dome and what is carved on the rear front beside it: an entry of its own (`legion-rotunda`), because nobody sees the court and the golf course at once, and each side may then have as many corners as it needs |
| `legion-figures.js`, `legion-boughs.js`, `legion-busts.js`, `legion-sculpt.js` | reliefs, Fames, branches, busts, statues; soft solids laid into triangles |
| `legion-thinker.js` | the Thinker, an entry of his own with his own label |
| `legion-lines.js` | the forecourt's lines and heights; building, ground and trees read them from here |
| `legion-forecourt.js` | an entry of its own: balustrade round the lawns, rails and lamps of the walk, hedges and flowers, pedestals, signs of the parking places, rim of the basin |
| `legion-riders.js` | El Cid, Joan of Arc, the lions: one list of solids for each, carved near by, drawn as prisms far away |
| `ground.js`, `trees.js` | walk with its slabs, lawns, beds, steps, parking places, wood chips up to the drive, ground a centimetre below the floors of court, passage and loggias, so that people stand on them; shrubs where the scan shows them, no trees on the lawns. Bare beds are `sand` and `gravel` in earth colours: `soil` and `mulch` grow weeds of their own |

**Sources.** Laser scan of 2023: outline, heights, roofs; in the forecourt the balustrade's round ends (radius 13.73, fitted to 5 cm), the lawns' heights every five metres, height, length and place of every sculpture. Photographs of 2008 to 2023 (exterior series of 3 January 2015, rear front, court, night) and the pictures of the Library of Congress. The Thinker: four photographs whose standpoints were solved from the columns behind him, 330 points of his outline (about 1 cm). El Cid: two photographs from his right side, his outline from the left; Joan of Arc: her outline against the morning sun; the right lion from the drive (365 pixels a metre).

**Night.** Boxes on the lawn light pavilions and gateway (420 and 460 candela: more washes the amber out), bollards the walk; at the head of the steps stand two lamps on each side (one of them amber), at their foot and low at the rails small ones: all as in the photograph at night. Loggias and court are paler than the front, small spots the loggias, a cove the portico (photograph `Legion_of_Honor_at_night.jpg`).

**Guesses.** Everything behind the doors (dark), the long sides' basement below the trees, colours in even light. In the forecourt: slabs of 1.83 by 1.22 m (from the perspective of one photograph), flowers beside the walk; the left lion is the right one mirrored; Joan's horse is El Cid's at two thirds with another neck, head and tail, her face and armour are plain.

**Close by.** The near versions of house and Thinker use the finer material of `src/world/assets/landmarks/fine.js`; the numbers are in `legion-stone.js`. Walls are laid in one piece there: the program draws blocks, mortar, channels, tones and replaced stones, `RUNS` says under which ledges rain runs down, `foot` how far dirt comes up from the floor. The Thinker is carved with cells of 1.6 cm; each corner knows how hollow (`open`) and how sharp (`edge`) it is, from that come green in the folds and rubbed ridges. His pedestal: granite of single crystals, mortar round the cap block, blue-green runs (`green`). Leaves lie along the kerbs, at the slab and here and there on the floor (`leaves`, seen up to about forty metres). The four columns of the gateway have rounder scrolls than the others (`crown`), there is room for no more. The cubes under the cornice, the wall behind them and the soffit are of a lighter stone (`INNER`): they stand in for the light that the sunny wall below throws up there. The shot of the film (`films/minute/09-legion.json`) passes him at seven metres, 1.6 m above the floor.

**Weak.** The pyramid is opaque and pale, the posters under the portico are fields of colour, the lions are soft. The busts in the round shells are plainer than the real ones, the relief of trophies under them is rounder; both are seen from ten metres and more. The riders have no inscriptions on their pedestals and no mail or ornament on their clothes. The basin's water is the city's: dark, without its jet (asked of the lead). The Thinker takes 0.3 to 0.4 seconds of a helper's time on a free computer, twice that on a busy one. 248,000 triangles near by, the most a building may have is 250,000; the rotunda adds 66,000, the Thinker 136,000, the forecourt 151,000.

## St. Ignatius (-2882, 2901), 1914

`st-ignatius.js` puts it together: right half first, then its mirror image, then what stands once. `ignatius-parts.js` colours, styles, columns, cornices, balusters; `ignatius-front.js` portico, upper order, pediment, small lantern, statue, square parts of the towers; `ignatius-high.js` octagons, belfries, caps, spires; `ignatius-nave.js` aisles, clerestory, choir, drum, dome, bell tower. Axes: `PLACE`, 9.5 degrees, fitted from dome, both towers and the nave's walls, all within 5 cm.

**Three layers.** The near version is seen up to 500 m, its carved detail (feature 0.08) only up to about 100 m. `D.afar` therefore draws the same things in plain shapes for the way between, with the very code of the far version: windows with their columns, yellow rings and pilasters, capitals.

**Sources.** Sizes: laser survey of 2023 (USGS, public domain), every storey at 10 cm steps; scaffolding of that year at the east tower and west of the dome left out. Forms and colours: Wikimedia Commons, `data/raw/photos/landmarks/st-ignatius/credits.json`: 21 pictures of 27 January 2018 (CC BY-SA 4.0), one from the south-east (CC BY-SA 3.0), one from afar of 2012 (CC BY-SA 4.0), the dome of January 2024 (CC0), the lights of 30 April 2024 before dawn (CC BY 4.0). Year and architect: Wikipedia and the university's own page.

**Lights** after that night picture: amber in the portico and on the upper order, pale light on the towers from their cornices, violet on the three pediments, rose in the three lanterns. That year nets hung round the belfries; here they are open and lit from inside.

**Guesses.** East side below the balustrade (plain brick with shallow arches: only the scan shows it), north front, everything behind doors and windows, louvres and bell in the bell tower (left empty).

**Weak.** Doors without panels in relief; the wreath over the side door has garlands instead of its two cherubs; windows without their pictures; the capitals of the drum's strips are plain blocks except on the three gabled fronts. 242,000 triangles near by, close to the limit of 250,000: its bases, capitals and balusters are the `light` ones of `kit.js`; whoever refines those shared parts runs `tools/landmark.mjs richmond` for the whole region.

## Temple Emanu-El (-3528, 1590), 1926

`temple-emanu-el.js` puts it together in three parts (dome, court, hall), each with its fine work in pieces of its own. `emanu-parts.js` colours, styles, tiled slopes, eaves, gables, vaults, columns; `emanu-dome.js` dome, drum, stepped block, four arms with the great windows, apse; `emanu-porch.js` porch with its niche, portal, pylons, wings, floor and fountain; `emanu-court.js` cloisters, range and gatehouse on Lake Street, assembly wing, awning. Axes: `PLACE`, 3.6 degrees, axis of the dome fitted in the scan.

**Tiles.** `tiles(G, corners)` lays a slope: in the near version real rows of half-round tiles 0.42 m apart lie on it (`G.caps`, a piece with feature 0.14, with their ends at the eave), the pattern of the flat surface runs in the same rows, so nothing jumps when they go. The dome has twelve such rows to each of its sixteen fields.

**Sources.** Laser survey of 2023 (USGS, public domain): all planes, ridges, eaves, piers, the drum storey by storey, the three steps of the piers in the east window. Three photographs of Wikimedia Commons, `data/raw/photos/landmarks/temple-emanu-el/credits.json`: Lake Street (CC BY-SA 3.0) and Arguello Boulevard (public domain), whose standpoints were computed from the scan so that windows, arches and bands could be read off in metres; the portal in the court (CC BY-SA 4.0). Year, architects: NoeHill and PCAD.

**Guesses.** The wall below the trees on Lake Street (doors and railings partly hidden), the lane side in the west, the apse in the north, the paving of the court, rooms behind doors and windows (closed), capitals of the cloister. Night: no photograph after dark was found, so only lanterns in gate, portal and cloisters and a soft light in the niche.

**Weak.** Carving is simplified: corbels without their faces, friezes of the portal as rows of small brackets, the tables of the law with plain strokes instead of letters. The mosaic floor behind the door is not shown. 134,500 triangles near by.

## Holy Virgin Cathedral (-5859, 2382), 1961 to 1977

`holy-virgin.js` puts it together in three parts (domes, body, yard). `virgin-parts.js` colours, styles, arches and mouldings along an arch, one bay of the scalloped walls, onion, cross; `virgin-domes.js` the drums: one twelfth drawn flat, bent round, laid twelve times; `virgin-front.js` front with mosaics and portal, the two sides, roofs, back, yard. Axes: `PLACE`, 3.6 degrees, fitted from the great dome, the four small ones and all walls of the scan (within 5 cm).

**Gold.** `hvGold` is a window style without a window: panes of 7 cm, each a trace out of line, with a share of metal. That is what makes the domes glitter from the street; from afar the same style runs smooth, so nothing changes.

**Sources.** Laser survey of 2023 (USGS, public domain): profiles of domes and drums at half-metre steps, outlines of the parapets, roof, steps, walk, ground. Photographs of Wikimedia Commons, `data/raw/photos/landmarks/holy-virgin/credits.json`: from the south-west (2012, CC BY-SA 4.0) and the south-east (2017, CC BY-SA 4.0), their standpoints computed from the scan (misses of a few pixels), two frontal ones by Carol M. Highsmith (public domain), one of 2018 (CC BY-SA 4.0), one of 2013 (CC BY 3.0). Years, architect: Wikipedia and Clio.

**Colours** are those since the repainting of 2015: white with red bands, doors brown, ground of the cross dark green. Pictures before that show it white all over with golden doors.

**Mosaics** are fields of colour in the tones of the real ones: green and brown-red ground, a bell-shaped field, a golden disc; in the portal gold with a red field and small ones beside it. No figure is copied, and the band over the door has strokes instead of letters.

**Around it.** Wall on Geary, return, gates, lamp pillar and the passage in the east stand where the laser points have them: six pillars 3 m apart at v 15.57, coping at 52.93, caps at 53.2, gates at v 13.7. Pattern of the pierced blocks from the photograph of 2012: in every block a diagonal and two half circles, four blocks make a star. `ground.js` paves the forecourt from the wall to the sidewalk at the heights of the scan. `houses.js` gives the parish building next door its real colours.

**Guesses.** Everything at the back (only the scan shows it) with its windows, the side door in the west after a picture of 2012, inside of the four lanterns (empty), scrolls of the gates; the store behind the corner of the wall and the box at the end of the raised walk, of which the scan has only the tops. Lights: no photograph after dark was found; two lanterns, one lamp at the gate, soft floods on domes and front.

**Weak.** The robes of the mosaics are simpler than the real pattern. The parish building is a house of the rules: no dormers, no arched windows, no recessed corner entrance. 51,600 triangles near by.

## Next, in this order

1. Sutro Baths' ruins with the slope, the paths and the lookout; the scan of the place is there (`at_-8270_2490`).
2. Clement Street.

## Balboa Theatre (3630 Balboa Street)

`balboa-theatre.js` (house, tower, entrance, hall), `balboa-signs.js` (marquee, blade, posters), `signs.js` (tubes, channel letters, boards with loose letters: for any old cinema). Replaces the houses 32665 and 32663 of the rules.

**Sources.** Laser scan of 2023 for outline, roofs, curve of the tower, wedge and blade. Two photographs whose standpoints were computed from scan points (error about 10 cm in the wall): Wikimedia Commons, "Balboa Theatre (1).jpg", Bitofdust, CC BY-SA 3.0, and the night picture in the city's Legacy Business report of 2018 (for study only, not in the repository). "Balboa Theatre San Francisco.jpg", Tero Koistinen, CC BY-SA 4.0, for the two wings.

**Measured.** Tower 7.95 m wide between two turrets 1.45 m wide, top of the curve 10.8 m above the sidewalk; blade 0.51 by 1.05 m, from 5.8 to 13.2 m; six letters 0.73 m high every 1.056 m; wedge 3.7 m deep, its faces 4.6 by 1.76 m, turned 42.4 degrees, three rows of 0.42 m; entrance 5.5 m wide and 3.6 m deep, its floor climbs 0.6 m to five doors.

**Guesses.** The end of the hall on 38th Avenue (its gable and shoulders are in the scan, doors and colours are not known), shops (dark in every photograph), posters and film titles (invented), colours in even light. The west wing is the east one mirrored; it is 1.1 m wider.

**Weak.** The real letters light up one after the other, B-A-L-B-O-A, by a mechanical switch; here they simply glow, the kit has no blinking light.

**For the film.** Balboa Street and 37th Avenue, from the south-east on the opposite sidewalk (-6868, 2907), 20:30 to 23:00: the whole tower stands in the red of its sign, white light falls out of the entrance on the people who come for the late show.

## Alexandria Theatre (5400 Geary Boulevard)

`alexandria-theatre.js` (hall, front, long side, round corner), `alexandria-signs.js` (marquee, entrance, bars); letters from `signs.js`. Replaces house 25177 of the rules; the newer flats north of it stay.

**Which state.** That of the laser scan of 2023, which is today's as far as papers tell: closed on 16 February 2004, empty since, tower and tall sign taken down in January 2023 after a storm, marquee still hanging without light, shops shut. Permits for a new house on the site were being examined in March 2026; no report says that anything was torn down. So it stands dark and peeling a mile and a quarter from the glowing Balboa, by the same architects.

**Sources.** Scan for outline, roofs, dome, gates, pilasters, drum and marquee. Measured drawings of the existing building of January 2011 in the papers of the city's Historic Preservation Commission: right in plan, 3 to 4 % too tall. One photograph whose standpoint was computed from scan points (error 5 to 30 cm in the wall): "Alexandria", 30 January 2019, Wikimedia Commons 76222981, CC BY-SA 3.0.

**Measured.** Hall 25 by 56 m, parapet 14.9 m over the sidewalk, flat dome 63.2 m over the sea. Gates: slab 9.3 m long at 58.7 to 59.35, roll at 57.4. Drum: wall radius 5.45, slab 6.53, six columns every 17.2 degrees, capitals 56.1 to 56.9. Marquee: circle of 10.8 m radius, 10.2 m long front, 48.85 to 51.14, crest to 51.81.

**Guesses.** North and west walls (plain), what closes the four shops, doors on 18th Avenue, everything behind the bars, colours in even light, the one bare bulb at the entrance (invented: without it nothing at all would burn there).

**Weak.** Cables, wires and small boxes on the walls are missing; netting under the marquee is not shown; carved leaves are lines, not relief.

**For the film.** Geary Boulevard and 18th Avenue from the south-east corner (-5060, 2368) at dusk: the last light on the round corner, below it one bulb behind the bars; then cut to the Balboa, whose tower has just turned red.

## Clement Street

Looked at on 26 December, noon, before the markets near 4th, 7th and 8th Avenue: the shared shop fronts already set slanted stands with fruit and crates on the sidewalk wherever the shop table says greengrocer. Nothing was built by hand. In the table are 7th and Clement (-3996, 2070), New Lien Hing (-3863, 2064), Yin Xing (-4116, 2105) and El Rio (-5581, 2171). Whoever wants more stands gives a shop its trade there, not here.
