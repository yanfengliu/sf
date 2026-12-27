# South of Market and Mission Bay: sources and measurements

What is measured, what is guessed and what is weak, building by building. Heights are metres above the sea, places are in the local system (x east, z south). Photographs were only looked at; they lie in `data/raw/photos/landmarks/<name>/` with their credits and are not in git.

## Oracle Park (`oracle-park/`, id `oracle-park`)

**Files**: `plan.js` (all axes, facets, colours, styles, small tools), `bowl.js` (stands, roof, racks of lamps), `brick.js` (King Street, Second Street, clock towers), `west.js` (main gate, store, offices, small gate at the bridge, stairs), `water.js` (arcade, right field wall, promenade), `centre.js` (bleachers, scoreboard), `field.js`, `toys.js` (bottle, glove, slides, small diamond). The field lies in `../ground.js` over a hole in the surveyed ground, which has the same height and would show through.

**Measured** in the laser scan of 2023 (city coordinates minus 2679, 2524):
- Bowl: 14 straight facets, their lengths and corners in `plan.js`; edge of the roof 40.82 to 41.64; upper deck 17 rows of 0.838 × 0.508 m (28.5 to 37.14), 5 front rows down to 24.0; suites 21.5 to 23.4; club deck 7 rows (13.35 to 15.7); lower deck 28 rows of 0.855 × 0.179 m (8.65 to 3.73); three racks of lamps to 60 m.
- Field: plate (−52.25, 26.5), mound (−34.2, 24.6), field at 3.65 m. Distances from the plate to the wall agree with the published ones within four feet. The outline of the grass comes from a photograph out of an airship, set on five known points (error up to 0.2 m).
- King Street: broad piers every 12.945 m, stone bands at 17.4 and 25.8 m, terrace behind; clock towers 11.95 m square, roof cap at 41.55 m.
- Arcade: 27 bays of 6.702 m, openings 4.3 m wide, springing 8.2, deck 10.95, rail to 12.36. Scoreboard: screen 47 × 22 m, towers to 59.5, arch to 46.3. Bottle 24.4 m long at 23.4°, top of the glove 22.5.
- Light in the evening: aim, opening and strength of the floodlights were found by a search; the grass gets about 70 lux (a real game some 1,500; with more the picture of the night city would burn out), the streets a hundredth of that.

**From photographs** (looked at only, all from Wikimedia Commons; `credits.json`): the arches, windows, gates, colours and the lamps at night. Best views: airship 2010 (AT&T Park 5028749409, CC BY 2.0), aerial 2006 (CC BY 2.5), across the water 2007 (Coffrin, public domain), China Basin Park July 2026 (CC BY 4.0), Oracle Park 2021 (CC BY-SA 4.0), western and northern side 2008 (CC BY-SA 4.0), panoramio series October 2015 (CC BY 3.0), TK series 2016 (CC BY-SA 3.0), Sarah Stierch August 2025 (CC0), night: 2026-05-22, 2023-11-14 (CC BY-SA 4.0), night panorama 2008 (CC BY 3.0). For eleven of them the place of the camera was solved, so picture and photograph can lie on each other.

**Guessed or changed on purpose**: letters are the project's own, never the club's; all advertising boards, retired numbers, portraits and banners are plain panels; the bottle has no lettering; "San Francisco" over the gate is an invention where a mark of the club hangs; no photograph after 2019 shows the name on the clock towers. The solar panels over the arches of 2007 to 2015 are gone in 2026 and left out. The picture on the screen at night is a drawing of the field between tables of bars.

**Weak**: no spectators; rooms behind the open fronts of the concourses are only dark; the service yard behind the lower stands is simple; nobody has yet looked at the glove and the bottle from their own playground at close range; the plaza's statues are missing (plinths and shape would be a copied work).

**Around it**: `../trees.js` has the 17 fan palms of the plaza before the main gate and the five at the small gate, each with its place and height from the scan. **Next**: the plaza's paving and plinths, the lamp mast at the arcade's north-east end (94.2, −2, top 25.2), ferry landing with its white gangway, the row of palms east of the centre-field deck, the promenade beyond the deck up to the Third Street bridge.

## Hallidie Plaza (`hallidie/`, id `hallidie-plaza`)

The sunken square at Powell Street: Lawrence Halprin & Associates, 1973; lift tower Michael Willis & Associates, 1997. Two pits on both sides of Cyril Magnin Street, joined by a passage under it.

**Files**: `plan.js` (the measured plan, used by the ground and by the building, so that both agree), `ground.js` (pits, walls, thirteen flights, beds, passage floor, the brick around; read by `../ground.js`), `bars.js` (kerbs, railings, handrails along a line), `station.js` (way into the station, sidewalk over the hall, bridge faces, passage), `lift.js` (tower, escalators), `yard.js` (coffee stand, tables, bowls, lamp posts, steel box, lanterns), `index.js` (puts it together, night light). Trees in `../trees.js`, lamp posts to take away and bus shelters in `../things.js`.

**Axes**: u north-east along Market Street, v south-east towards it, metres from (1000, 1925), turned by 45 degrees. The streets north of Market run at 35.54 degrees to it: `P(t, c)`, t along Eddy Street, c along Cyril Magnin Street.

**Measured** in the laser scan of 2023:
- Floors: east 5.75, west 6.65, walks half way down 9.87, landings 6.82 and 7.75, station hall 4.5; street 10.9 to 11.9. Parapets 10.65, beds at 7.06, 8.2, 9.2 (east), 7.84, 8.74 (west). Places, widths and risers of all flights: `FLIGHTS`.
- Railings 1.07 m high on a kerb of 0.12 m, their lines within 0.1 m. Bridge from u −4.2 to 20.6, passage from v −13.9 to −5.2, its ceiling at 9.4.
- Lift tower: both bent screens point by point, level top 19.8 m; shaft 3.7 × 3.2 m, square to the streets north of Market, roof 15.4. Escalators: ends, slope and the lines of the balustrades.
- Lamp posts: five on each edge of the bridge (5.2 m), three in the west and four in the north (3.4 m); the scan and the city's list agree. Coffee stand 8.7 × 2.4 m, steel box beside the bank 3.7 × 3.8 m, top 16.8; bowls 1.4 m across; three bus shelters on the bridge.
- Checked cell by cell (10,500 cells of half a metre, a metre away from any wall): street within 0.35 m of the scan, walks and both floors 0.04 m or less at the median. `trace.mjs check soma` still says WRONG six times for this square, and rightly may: it compares whole outlines, and the station hall lies 6 to 7 m under a sidewalk, which is all the scan can see there.

**From photographs** (looked at only, all from Wikimedia Commons, sources and licences in `data/raw/photos/landmarks/hallidie/credits.json`): facing east, west part facing east and facing west, January 2020 (Pi.1415926535, CC BY-SA 3.0); from north, from south and the disused lift, September 2026 (Evan0512, CC BY-SA 4.0); exit A1, November 2025 (Evan0512, CC BY 4.0); 3024642994 and 3024649280, October 2008 (FHKE, CC BY-SA 2.0); entrance to the station and Nearly Sunset, February 2010 (Matt Baume, CC BY-SA 2.0); the coffee stand, August 2009 (Joe Mabel, CC BY-SA 3.0); and from `data/raw/photos` with its own `credits.json`: the passage under Cyril Magnin Street, January 2020 (c86481354, Pi.1415926535, CC BY-SA 3.0), the bridge at night (c136802263, Suiren2022, CC BY-SA 4.0), Hallidie Plaza 3 and 4 (c55748167, c55748209, Mx. Granger, CC0), looking up from the square (c85828573, Sam Wilson, CC BY-SA 2.0). From them: brick in herringbone, ribbed walls with smooth caps, bronze railings with flat bars, slanting undersides of the station's way in, dotted sheets of the tower, golden posts with flat round caps, awning, lanterns on strings; the holes of the tower's sheets (2.4 cm apart, rows turned by 45 degrees, a quarter of the sheet: counted in the picture of September 2026), flat railing bars 6.5 cm wide every 15 cm, one handrail in the middle of the broad steps, two steel cupboards with slanting tops at the west end of the passage, three long bushes that hang over the upper wall in the west. The camera of exit A1 was solved from six points of the tower: it stood at u 49, v −21.6 at the railing of the street. The wide picture of the west court is stitched together, so it was only compared by angles.

**Own inventions and guesses**: the painting in the passage (sky, sun, hills with houses, bay) and the posters in the station are own pictures; the coffee stand has no name of a real shop; the name of the donor on the bridge is left out, the words about the visitor centre are there. How far one sees into the station is cut short: a bright wall with posters stands 1.2 m behind the lintel, since the ground can only have one height at each place and Market Street runs above. Number and place of tables, umbrellas, floodlight posts and lanterns are guessed; kinds of the plants too.

**Two looks of one thing**: holes and brick joints turn into dark glass or glitter as soon as they are smaller than a pixel. So the perforated sheets are plain brushed steel from further off than about eight metres, and the sidewalk over the hall loses its joints at 110 and its single bricks at 16 (`dotted` in `lift.js`, `slab` in `station.js`).

**Night**: white lamps on the bridge and the sidewalks, bright hall and passage, two warm floodlights on the tower, after the photographs of 2010 and of a December night (c136802263).

**Weak**: the hall ends in a wall a few steps behind its opening; escalators stand still; no people of its own on chairs and steps; the trees are in full leaf, while the photographs of 2010, 2020, 2025 and 2026 show them thin or bare; years are mixed (coffee stand of 2009 to 2020, lanterns of 2025); the drawings and flowers on the tower and the big banners of 2025 and 2026 are missing. Until the freeways change road 239 a grey concrete barrier stands behind the railing of the bridge and two blocks of concrete narrow the passage from 8.7 to about 4 m (requests 501 and 512).

**Around it**: the ground of the bridge, its edge and its roadway belong to the freeways (road 239). Lamp posts, signs, trees along Market Street and people keep their old places and heights until the lead bakes again. (At the landing of the lift somebody stands 1.65 m deep in the sidewalk: people carry the heights of the last bake.) The brick of the street ends flush with the sidewalks and lots beside it: the first row of points in `STREET` (`hallidie/plan.js`) lies on the edge itself, at the height the page gives 12 cm outside it. If the sidewalks change by a few centimetres, a thin dark lip shows there again: ask the page for these heights once more and put them in. The brick and white buildings around are still made by the rules: the bank at 1 Powell Street with its arches and the Flood Building across are the next ones worth building.

## Market and Powell (`market/`: ids `flood-building`, `one-powell`, `emporium`, `san-francisco-centre`; `hallidie/`: id `powell-turntable`)

Wish 619, point 19. The place the wish calls "the Emporium's front", (1070, 1912), is the San Francisco Centre of 1988; the Emporium's front of 1896 stands beside it, from (1102.6, 1880.6) to (1161.5, 1821.5). Both are built.

**Files**: `front.js` (the shared kit: a front is drawn flat, x from left to right as seen from the street, y the height, z towards the street, and then bent along its line on the ground; the near and the far version are made by the same calls, so bays and lit windows agree), `flood.js`, `one.js`, `emporium.js`, `centre.js`; `hallidie/powell.js` (plan and ground of Powell Street below Ellis Street), `hallidie/turntable.js`.

**Measured** in the laser points of 2023 (lines of the fronts, every ledge, every bay):
- Flood Building: Powell Street 71.9 m, Market Street 45.9 m, round corner between them with paired columns; cornices and floors up to 69 m above the sea.
- One Powell: seven bays of 6.73 m towards the plaza, one on the curve (radius 9.2 m), two in Powell Street, three in the west; portal 1.45 m in front of the wall; attic to 55 m, roof 52.7.
- Emporium: 83.4 m, fifteen bays of columns (six of 4.9 m on each side of a middle piece of 3.65, 6.35 and 3.6 m), end pieces of 4.5 and 6.3 m; ledges at 25.6, 30.2, 42.8, 48.8, balustrade to 51.6; the middle stands 0.7 m forward. Dome: middle (1168.3, 1887.2), radius 15.6, 49.2 to 62 m. Roofs of the block from the same points.
- San Francisco Centre: 82.7 m, five bays, the arch, five bays, 6.25 m apart; windows 21.9 to 30.75 m, cornice 36.6; arch middle 41.1 m from the north-east end, springing 22.4, ring 2.65 m in radius; terraces behind at 42, 47.2 and 52.6, oval skylight to 58.
- Powell Street: heights of the brick within a few centimetres of the scan (`PLACES`). Tracks, turntable (middle (1054.15, 1855.85)) and the lines of the chains are those of the open map (ODbL). Before, the page took the whole street for a garden and grew a lawn there.

**From photographs** (looked at only, all from Wikimedia Commons): Flood Building 2017 and Westfield Mall exterior 2017 (Dllu, CC BY-SA 4.0); 845 and 865 Market Street, April 2017 (Beyond My Ken, CC BY-SA 4.0); San Francisco Centre, February 2026, and Cable car 17 at Powell St turnaround, 24 December 2025 (Evan0512, CC BY-SA 4.0); Hallidie Plaza 4, 2017 (Mx. Granger, CC0); Flood Building from Hallidie Plaza (Joe Mabel, CC BY-SA 3.0); Hallidie Plaza 3023813517, 2008 (FHKE, CC BY-SA 2.0); Hallidie Plaza facing east and its west part, January 2020 (Pi.1415926535, CC BY-SA 3.0).

**Guesses**: the Ellis Street front of the Flood Building (rhythm from its length), how its shops are divided, the windows of its court; One Powell's west ground floor, parts of the portal, its northern walls; the Mission Street and Jessie Street sides of the Emporium's block (no free photograph found: plain modern walls with a glazed middle); the Fifth Street side of the Centre (the bays of Market Street go on round the corner); all floodlights; the planks of the turntable. No real shop has its name there: over the great arch stands only EMPORIUM.

**Checked**: `landmark.mjs` for all five; near and far version side by side at the distance where they change, day and night; beside the photographs from Market Street, from the plaza and from Powell Street; the whole corner with Hallidie Plaza in the city, day and night. Once more by day on the ground that was baked afterwards (25 December): no gap between brick, sidewalks and lots.

**Weak**: shop windows show no goods, only light; the expert asks for a clock on the Emporium, but the photographs show none there, the ring in the arch next door is what looks like one; trees of Powell Street stand where the lead's list has them, two of them in the bands of setts; the kerb of Market Street in front of the turntable lies up to 4 m further out than ours, so the brick there runs on over a strip of roadway.

## Chase Center (`chase/`: ids `chase-center`, `chase-center-plaza`)

Wish 619, point 21. The wish puts the giant screen over the eastern plaza; the photographs show it over the western one, towards Third Street, and there it stands.

**Files**: `plan.js` (every measured number: the ribbons of the hall as curves of radius and height by angle, 0 = east, 90 = south; outlines and heights of the offices, shops, pavilion and plaza), `hall.js` (the hall), `blocks.js` (two offices, pavilion, shops on the terraces, great stairs), `ground.js` (plazas, terrace, slopes, beds, eight flights of steps). Hall and blocks are two entries so that each stays under 6,000 triangles from afar.

**Measured** in the laser points of 2023 and on the public aerial photograph (NAIP):
- Hall: round about (2854.5, 3711), unrolled by angle and read in bands. A drum that leans outwards, over it ribbons that climb round the building and end free: the brow over the eastern front, the beak in the north-east, the hood in the west. Reaches 91.7 m out and 41 m above the plaza at its feet; flat dome to 44.75 m above the sea.
- Offices: garden on the lower part at 30.5 and 30.7 m, roofs of the towers at 52.9 and 53.1, parapets 54.1 and 54.3, plant to 57.7 and 58. Ten storeys, counted on the photograph: a tall ground floor, four of 4.55 m, five more. Lawns, red decks and cooling units are drawn after the aerial photograph.
- Ground: the western plaza lies at 6.5 to 7 m, three metres above Third Street, the terrace over South Street and Terry Francois Boulevard at 10 to 12 m, the eastern plaza at street level (3.8 m). The stairs at the corner of South Street and Terry Francois Boulevard climb by landings at 4.7, 7.2 and 8.5 m to 11.3. All of it is built over garages, which the ground class of the laser leaves out; `trace.mjs check` therefore warns of 10.1 m here, and is wrong.

**From photographs** (looked at only, all from Wikimedia Commons): Chase Center - East Side - San Francisco, 7 September 2019 (Tony Wasserman, CC BY-SA 2.0); Chase Center San Francisco, 19 September 2019 (Dale Cruse, CC BY 2.0); Chase Center Thrive City & West Plaza and Chase Center Thrive City, West Plaza, and Gatehouse, 31 May 2025 (9yz, CC BY 4.0); Chase Center - July 2019, numbers 7561, 7571, 7576, 7605, 7659, 7691, 7721, 7753, 7783, 7831, 7904, 7935, 7980 and 8001, 27 July 2019 (Gregory Varnum, CC BY-SA 4.0).

**Guesses**: everything after dark (three searches found no free photograph of the outside at night): foyers lit as whole decks, soft light on the drum, warm light under the brow; the height of the stone foot and the drum below its crease; the north side under the beak below 30 m, which the laser does not see; slopes of the soffits; places of the columns and of the single slots; body of the pavilion; ground floors of the offices; which shrub stands where in the gardens.

**Left out on purpose**: all lettering and logos on walls and roof, advertisements on the band of the pavilion (it shows plain blues), and the mirror balls on the eastern plaza, which are a living artist's work. The picture on the screen is our own: a basketball and stripes.

**Gone**: the rule houses on the block (drum, tenement, houses on the plaza; `over` in `famous.js`) and what the open map draws as roads across the plaza, which are ramps of the garage below (`drop` in `chase/ground.js`).

**Checked**: `landmark.mjs` for both; `names.mjs`; near and far version side by side at the distance where they change, day and night (at most 49 of 186,003 pixels differ clearly); beside the photographs from Third Street, from above it, from the eastern front, from the corners at South Street and at 16th Street; the block in the city, day and night. Colours were judged before the change of the reflections in `bd66f89`, which since then makes every landmark mirror like a pane (wish 652): brown ceilings look white and dark metal blue until that is put right.

**Weak**: round corners of the offices are drawn with few facets; foyers show no people and no stairs behind the glass; trees and beds of the western plaza are fewer than in 2025, palms are missing; the garage has no entrances; wooden poles with wires stand along Terry Francois Boulevard, where the photographs show none (placed by the bake, not here); trees, lamps and people keep the old heights until the next bake, so some stand in or above the raised plaza.

## Transbay Transit Center (`transit/`: ids `transit-center-west`, `-middle`, `-plaza`, `-east`, `transit-center-gondola`)

The bus station of 2018 with the garden on its roof, 435 m long. It carries the name of its first years here; the sponsor's lettering is left out, over the doors stands only TRANSIT CENTER.

**Files**: `plan.js` (own axes: u along the building to the north-east, v across it to the south-east, middle (2006.25, 1361.25), 46 degrees; the edge of the skin, walks, hills, domes, streets), `garden.js` (lawns, small buildings, free beds; `scatter` for the shrubs), `trees.js` (the plants as a list, written by a script out of both), `skin.js` (skin, ceiling, legs, glass, wall of the park), `park.js` (everything on the roof), `square.js` (square with the gondola), `ground.js` (paving, the two streets below the building), `entries.js` (what `famous.js` takes over). The building is drawn in four parts side by side, so that the near version of one end need not come with the other.

**Measured** in the laser points of 2023 (7.4 million within 48 m of the axis) and on the public aerial photograph (NAIP):
- Skin: upper edge every 6 m on both sides, waves of about 26 m, 25.05 m above the sea; section of it from 12.5 to 25 m, seven rows of panels, bulging 0.28 m out at 21.5 m and drawn in by 2 m at the foot. Hidden places go on in the same rhythm: north side at the bridge to the tower (u 30 to 66), south side behind the cranes (u 168 to 192).
- Park: deck 26.4 m, wall round it to 27.3, gaps before it at every second wave with the bracing in them; two half hills cut by a passage (3.65 m), hill in the east (3 m), mound; three domes with rims and tops, all small buildings with their roofs; the middle lines of both walks every 7 to 10 m; 480 crowns one by one with height and width.
- Street level: glass fronts 8.6 m behind the skin, openings for First Street (u -5.4 to 19.8) and Fremont Street (u 102.8 to 128.8), ceiling at 13 m.
- Square: gondola with both stations, 64 bollards, curved bench, four trees, five lamps, round kiosk.

**From photographs** (looked at only, all from Wikimedia Commons): Salesforce Park and bus bridge seen from Salesforce Tower, 17 August 2018 (Fullmetal2887, CC BY-SA 4.0); Salesforce Park, Salesforce Transit Center (1) and (2), 18 July 2023 (The wub, CC BY-SA 4.0); High Oasis, July 2017 (David Brossard, CC BY-SA 2.0); Rooftop Park, Salesforce Tower and Awning, 11 August 2018 (Dawn Endico, CC BY-SA 2.0); Stage, Plaza, Greywater wetland garden and Skylight, August 2018 (Pi.1415926535, CC BY-SA 3.0); Skylight and 181 Fremont, June 2018 (Peter Alfred Hess, CC BY 2.0); TTC Skin, 9 July 2016 (RChin, CC BY 2.0); Transbay Transit Center 7512, 7234 and 7296, 2018 and 2019 (Frank Schulenburg, CC BY-SA 4.0). From them: the pattern of the skin with its joints and knobs, legs and doors, the chequered wall behind the stage, stripes of the plaza, chairs, benches, lamps, fountain and screen of glass, palms round the domes.

**Guesses**: all light after dark (no free photograph at night found); the kinds of most trees (palms, redwoods and plane trees are certain); every shrub and tuft in the beds; what stands behind the glass on the ground floor; the south side along Natoma Street, drawn like the north side; the machines on the small roofs.

**Drawn simply**: the holes of the skin are round and lie in a grid that turns from panel to panel; in truth they follow a pattern of five-pointed stars. The jets of the fountain stand still and are only there close by. The bus deck between hall and park is not drawn, one sees only a dark floor through the bracing.

**Gone**: the measured house of the rules (one block with loose roof pieces); three trees of the list that were crowns of the park or stood on the square.

**After dark**: white light rises along the skin at every wave, the ground floor and doors shine warm, the tall lamps light both walks, three spots stand under the stage wall, the glass domes glow from below.

**181 Fremont** (`fremont/tower.js`, id `fremont-181`), the tower beside the park. The shared model in `src/world/assets/landmarks/towers.js` stood too slim and hid the difference behind a plain podium up to 17 m (the pale teal box); its belt at 22 m hung above that box like a ribbon. The new one is read out of the laser points: twelve cuts and the four fronts unrolled with their distance from the glass show corners to about 0.2 m, belts at 14, 19, 84.5, 149.5 and 157 m above the sea, 17 floors in each of three groups (3.85, 3.82 and 3.65 m), one brace to a front and group with the glass folded along it, V-shaped struts round the open terrace, the crown at 234, 219, 229 and 219 m, roof 218.1 m, machines, the bridge into the park (floor 26.4 m). The wing in the north-east leans in by 11 m and ends at the terrace. Top of the spire 248.8 m: published height, not measured. Guessed: glass colour after one photograph of 2018 (Peter Alfred Hess), lobby, doors at Fremont Street, all light after dark, floor of the terrace. Left out: ripples of the single panes, the canopy behind the wing. It needs the call `fremont(ctx)` in `towers.js` gone (wish 733 to `things`), else both stand in each other.

## San Francisco Museum of Modern Art (`sfmoma/`, id `sfmoma`)

The brick building of 1995 at Third Street and the white extension of 2016 behind it, one landmark: `plan.js` axes, colours, surfaces; `brick.js` the old building and its eye; `wing.js` the extension; `museum.js` puts them together and lights them. Own axes: x along Third Street to the south-east, z towards the street, middle of the front (1634.4, 1745.5), 44.8 degrees.

**Measured** in the laser points of 2023 (4.2 million within 80 m; height map, thirteen cuts through the extension, all five fronts unrolled):
- 1995: front block 62.3 m long, 8.35 m deep, 23 m above the sea (street 9.0); second step 33 m with the cleft of 7.3 m; two towers of 10.2 m at 47 m, the black wall between them 46 m; cylinder with radius 9.45 m, middle 31 m behind the front, cut at exactly 45 degrees from 34.6 to 53.5 m; the ring is 2.55 m wide, a groove 1.5 m deep runs round the glass.
- 2016: 108 m long, the north-east front in three parts by height and place (17 by 11 numbers): it bulges by 3 m up to 32 m and steps back at 46.4 and 54.6 m; the south-west side is pressed in by 5 m above the terrace at 53.5 m; the north end leans in from 38 m; roof line rising straight from 63 to 70.7 m; window bands and single windows where the glass gave no returns; glass hall at Howard Street 7.6 m high.

**Counted in photographs** (scale from known widths at three depths; that also gave the places of both cameras, own axes 8, 21, 172 and -1.9, 11.5, 79.3):
- Collar of the eye: 68 pale and 67 dark stripes, evenly spread in plan (unrolled along the ellipse); they run on for 1.26 m down the outside and into the groove; a black slit 0.8 m wide in the place of the last dark one, its panes 0.68 m high. Shaft: a pale and a dark band every 0.855 m. Glass roof: bars every 1.43 m on both sides of the spine.
- Front block: nine grooves 0.967 m apart, between them eight rows of upright slots (16 cm apart) that begin 0.87 m further in with every row; window 1 m wide, glass up to 19.6 m, black louvres above; top of the entrance about 12.3 m. Second step: grooves every 0.437 m under a smooth band of 1.05 m. Towers: head 2.63 m, single grooves every 2.55 m, five holes to a row, toothed corners.
- Extension: the ripples end at a line that slants from x 23 at the terrace to x 30 at the roof; right of it smooth panels.

Photographs, Wikimedia Commons: 2017 SFMOMA from Yerba Buena Gardens, 19 April 2017 (CC BY-SA 4.0), San Francisco MoMA 2014, 30 January 2014 (CC BY-SA 3.0), San Francisco Museum of Modern Art Building, 25 June 2017 (CC BY-SA 4.0); street pictures from KartaView of 2016 and 2019 (k5004380, k5004382, k4587161, k535113210, CC BY-SA 4.0). Authors in `data/raw/photos/landmarks/sfmoma/credits.json` and `data/raw/photos/credits.json`.

**How it is drawn**: the shared shader shows brick courses only on walls without openings. Near by the brick walls are therefore plain brick, and only narrow strips round the grooves and holes use the surfaces with cuts (`cut` in `brick.js`); from afar each wall is one surface in the mean colour of brick and mortar. The skin of the extension is one softly shaded surface with four cuts to a ripple; from afar the garden side keeps two cuts, the long back only lines. Checked beside the photographs of 2017 and 2014 from the same places; near and far differ clearly in 347 of 186,003 pixels by day, 40 at night.

**Guesses**: the ground floor at Third Street (trees or a hoarding hide it in every source): hall with four striped columns, side windows; the run of the single ripples (number, height and wandering are after the laser picture and the photographs, not each line); the green wall on the terrace (known to be about 46 by 9 m, its place is guessed); roof machines; all light after dark: no free photograph taken at night was found.

**Left out**: the letters of the museum and its banners (a real logo), sculptures on the terraces, the louvred roof over the machine court.

Street trees before the front: three slender ones that the rules took for redwoods are Brisbane box like their neighbours (`trees.js`).

## Ways down into the stations (`entrances/`, ids `station-embarcadero`, `-montgomery`, `-powell`, `-civic`, `-vanness`, `-church`, `-castro`, `-sixteenth`, `-twentyfourth`)

33 ways down and four lifts, one entry for each station so that the page keeps few of them. Two kits: `kit.js` (sizes in `plan.js`) for the narrow flights in the sidewalk of Market Street, `plazas.js` (sizes in `plazas.plan.js`) for the wide ones at 16th and 24th Street Mission. `ground.js` cuts the holes: the ground falls a little below the steps, at the closed end a strip of sidewalk hangs free (`hang: 0.3`), and the passage below it is part of the model.

**Measured** (raw laser points of 2023, public domain): axis, first step, width, end, parapet, slope (30 degrees), landings and floors of all 27 open flights, within a few centimetres; six of the ten glass roofs (6.2 m wide, 14.4 to 17.3 m long, top 5.05 m above the sidewalk towards the street, 4.7 m towards the houses); four lifts (2.45 m square, 4.15 m high); lanes, dividing walls and beds at 16th and 24th Street; the curb beside 28 entrances every 2 m.

**Seen in photographs**: Embarcadero has flat bronze bars on a round pale curb and a post between moving stair and steps; Montgomery and Powell slabs of dark granite, cream tiles laid as diamonds, a panel of bars on the left, the name on a white box on the right; Civic Center the same slabs with a round end, long grey tiles, two panels of bars, a dark granite floor; Van Ness dark slabs with a round end. The glass houses (since 2018): roof with a thin dark edge and a smooth pale underside on round steel columns, a steel block with the name on the side of the street. 16th Street: piers with blue caps, coloured sheets between them, a blue rail, two broad steps to sit on, grey chequered paving; 24th Street: ribbed concrete, white pickets that bend inwards, brown brick; in both, red-brown steps between thick sloping walls.

**Guessed**: the flights under the four roofs that hide them (laid out like the open ones), the look of Church and Castro (no free photograph: built like Civic Center), the depth of the passages behind the closed end, the paving of three of the four plazas in the Mission, the pattern in the coloured sheets (the real ones are an artist's work: plain diamonds here), lamps and brightness at night.

**Left out**: logos (the photographs show those of both companies on every sign), the white reliefs in the stairs of the Mission stations (artworks), glass itself (the renderer has no clear panes: only posts and rails stand), the north-east entrance of Van Ness (covered over since 2021), entrances inside buildings, exit A1 of Montgomery (a sunken court of eight sides, 4.1 m deep, now a plain hollow), exit A3 of Civic Center (belongs to United Nations Plaza), the main entrance of Castro (Harvey Milk Plaza).

**The curb.** Beside 21 entrances the city's curb lines run 0.5 to 4 m too close to the houses: the sidewalk of Market Street widens where a stair comes up. `kerbs.js` holds the missing strips as finished rings for `tools/bake/ground/byhand.mjs`. Until they are in, those parapets stand in the roadway.

**The sea** lies at 0.95 m, and the six stairs of Embarcadero go down to -1.4 m: they need a place in the cut of `src/world/freeways/hole.js`, or the bay stands in them.

**Checked** by day at 11:30 and 14:12 and at night at 21:30, from the street and from above; near against far where they change (5 pixels a metre): mean difference 0.3 to 1 of 255 on Market Street, up to 3 at the round court.

**For the film**: down the steps of 24th Street south-west from (94, 25.5, 5502) looking to (104, 21, 5492), the round court with its pickets; Montgomery A3 at night from (1669, 9.7, 1265) with the lit name; under the glass roof of Powell A2 along Market Street.

**Sources**: 46 photographs from Wikimedia Commons (CC0, CC BY 2.0 to 4.0, CC BY-SA 2.0 to 4.0; authors and pages in `data/raw/photos/landmarks/entrances/credits.json`), for study only; laser points USGS 2023; places of the entrances: open map.

## Not built yet: the Palace Hotel

House 105 of the city (key 840 in `load('buildings')`): 1909, nine storeys, 551 rooms, 37 m over a ground of 8.7 m. The lot has its corners at (1492.2, 1487.0), (1551.5, 1427.2), (1626.0, 1500.9) and (1566.7, 1560.8): 84 m on Market Street, 105 m on New Montgomery Street. The corner with the tower of 15 storeys at (1583, 1415) across New Montgomery Street belongs to another house (54600). City landmark number 18 with its Garden Court, whose glass roof one sees from the air. Next steps: raw laser points (`tools/data/fetch-lidar.mjs palace 1470 1405 1650 1585 <depth>`), free photographs of both street fronts, bays counted before sizes.
