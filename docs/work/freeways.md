# Freeways, ramps, viaducts

Owner: `freeways` (`src/world/freeways/**`, `tools/bake/freeways.mjs`, `tools/bake/freeways/**`, this page).

## What stands

- 216 roads, 154 km. Freeways: US-101, I-280, I-80 with the approach to the Bay Bridge, the Central Freeway, Presidio Parkway, CA-1, all ramps. City streets: 70 bridges, seven roads through tunnels and underpasses, and the six cuts in which the streetcars go below ground (below). The whole recipe is one file of 0.50 MB (`public/world/freeways.bin`), the page grows it in a helper in one to three seconds (66 MB on the graphics card, all of it in full detail at every distance, so nothing ever changes with distance).
- Decks with the true heights and cross slopes of the 2023 laser scan, painted lines read from the scan's brightness (edge lines, dashes, dots, exit lanes; the left edge of a one-way road is yellow), joints, tar in the cracks, tones from the aerial photographs. Whether a road is concrete or asphalt is told by the scan's light, not by the photograph: old asphalt is as pale as concrete from the air.
- Painted marks (bars, arrows, words, diamonds, hatching) as a few numbers each; the deck's shader draws them with their exact share of a pixel.
- Viaducts in the manner of their decade, after the National Bridge Inventory: mint steel girders on square steel columns (Bayshore Viaduct and old Central Freeway, 1955), dark girders on round beige columns (Central Freeway, 2005), hollow concrete boxes (I-280, I-80 of 2008), the double deck of I-280 with the lower road hung between the columns, slabs and tee beams. Parapets have the sections measured in the scan, the old ones carry a pipe on posts.
- Walls that hold a slope back, walls that hold the road up, sound walls: told from the height of the wall and of the ground behind it.
- Eight tunnels and underpasses, measured at their mouths in the raw scan: the four vaults of Presidio Parkway with leaning collars, the MacArthur Tunnel with its turquoise headwalls, the box of I-280 in Daly City, the underpasses at the toll plaza and at Glen Park. Inside, the light comes from the lamps and from the distance to the mouth (`inside.js`), because no probe and no shadow of the page knows about it.
- Presidio Parkway's own guard: a kerb with two red square rails, also in the tunnels.
- The toll plaza of the Golden Gate Bridge by hand after the rolled-out scan: the whole pavement between the gate, the two view areas and Lincoln Boulevard as one surface, 40 lines and 60 marks where they really lie, the gate itself (two roofs, grooved orange towers, booths without anybody, islands, cushions, boards, lane signals, lane numbers, the clock that tells the page's time), the movable barrier in steel shells of one metre with the machine that moves it, red kerbs, the bridge's orange lamps.
- A mask that makes the ground give way where a road lies on it, and below the middle of a tunnel's shell where the wide cells of the terrain would cut through the vault (`hole.js`). It also keeps the sea out of the six stairs to Embarcadero station that lead below its level (`PITS` and `passages` in `grow.js`, from the outlines in `regions/soma/entrances/plan.js`).
- Ramps begin and end on the line where the asphalt of the grown streets begins (114 mouths), slanted from corner to corner where the crossing is, and lie there on the ground the streets are grown on. An end that would hang over a street or stop in a bank of earth goes on, up to 34 m, to the first line where all five of its heights fit. Where two roads part or join, both follow the lines painted there.
- What stands on them: 454 lamps where the scan has them (cobra heads on tall posts, the red arcs of Presidio Parkway, four high masts at the interchanges), 75 sign bridges with the true panels and their words (route shields, distances and exit numbers worked out from the map's own exits and destinations, not typed in), message boards with the state's texts and travel times, 39 exit signs at the noses, 40 entrance signs, 171 wrong-way signs, speed signs, crash cushions, cameras. The lamps light the roads at night through the city's own lamp system (`things`).

- The bridges of the city's streets, 70 of them, over the freeways, over other streets and over water: 18th, 20th, 22nd, 23rd Street, Mariposa, Cesar Chavez with its ramps, 3rd and 4th Street at the creeks, Alemany, Geneva, San Jose and Ocean Avenue, Mission, Silver, Paulding, Paul, Oakdale, Fillmore over Geary, Hyde over Broadway, Market at Portola, Lincoln Way and Sloat over Sunset Boulevard, the bus ramps of the Transbay Terminal and others. Each has the sidewalks, kerbs, parapets and pipe rails that the scan shows, wire fences where points stand above the parapet (bent inwards where they are), rails of streetcars and cable cars in the deck, supports by make, year, spans and slant of the National Bridge Inventory, and end walls that lie as aslant as the road below. Every end meets the drawn street within a few centimetres, its kerbs on the drawn kerbs, its walks on the drawn walks.
- **The two drawbridges of Mission Creek**, member by member (`draw.js`), both of Strauss's make. The joints are read from the raw laser points of 2023, the make of the members from free photographs (list at the end).
  - **3rd Street** (1933): two trusses that turn about their heels, a tower over the road with the house of the machines, and on top of it a second pair of trusses with two blocks of concrete at the far end, 4.3 m wide in the west and 3.2 m in the east, as the scan has them. Laced braces, joint plates, catwalks, small lamps; on the quays the bridge tender's houses, the red booth and the gates.
  - **4th Street** (1916): two low riveted trusses, behind them a tail that carries one block of concrete, a lattice tower above the road. The bridge tender's house with its stairs, the store across the road, the little house at the other end, frames for the wires of the T line, gates, notice boards, piles in the water.
  - One version for every distance: plates and boxes are solids (4,700 triangles), lacing and railings 5,000 thin rods that keep their exact share of a pixel, rivets are drawn by the shader. Nothing is exchanged when the picture zooms.
- Cyril Magnin Street over Hallidie Plaza: walks of red brick in herringbone and no barrier, for the plaza's own bronze railing stands there (`regions/soma/hallidie`). Below it nothing of mine stands from 44.75 to 55.25 m, where the plaza's passage runs.
- The tunnels and underpasses of the city's streets, with their open cuts:
  - **Broadway Tunnel** (1952), from Larkin to Mason Street, 880 m. In the west the cut between high walls, the pier and the bridge of Hyde Street, two arches in front of the bores, four vents, the year on the pier. The bores in glazed yellow tiles to 3 m and small cream ones above, one bright line of lamps that mirrors in them, walks in two steps with dark red railings. In the east the flat tiled hall below the house on Mason Street with its columns and eight rows of tubes, the stucco front with a flood lamp, and the base of the house: piers, beam with drain pipe, ledge, bronze plaque, repainted panels. The house above (`buildings`) stands on it at 46.50 m.
  - **Stockton Tunnel** (1914): both portals by hand after photographs (arch with mouldings and keystone, columns with bases and capitals, cornice, balustrade, side doors, round plaques), the terrace of Bush Street above the southern one. Inside dark brown concrete, a cream band under a bow of light every 4.2 m, the walls yellow in the south and red in the north, UNION SQUARE 聯合廣場 and CHINATOWN painted on them, walks behind walls with railings.
  - **Geary Boulevard** under Masonic Avenue (a box with ramps, walls with fences, a barrier between the directions) and in its cut below Fillmore Street with the planted middle.
  - Signs: clearances 13'-6" and 13'-0", the name of the Broadway Tunnel, QUIET THROUGH TUNNEL (also as the lit box over the arch), speed, bicycles.
  - Light: lamps by day and night, the first metres behind a mouth lit by the day outside; whoever goes in sees the inside grow brighter as eyes do (`uInside` in `inside.js`).
- The cuts of the streetcars, each with its mouth and the first 60 m of the tunnel behind it (a bare shell, small lamps, rails):
  - **Sunset Tunnel**, east at Duboce Park and west at Cole Street: walls of ochre red plaster with a coping, a band of long sunk panels and a moulding, red pipes with black bands across the cut, fences of flat bars; the headwall with its stepped round arch, keystone shield, panel, cornice, piers, steel door leaves and girder. In the west the walls sink to a kerb before the sidewalk of Cole Street.
  - **Duboce Avenue**: two single tracks side by side in cuts of their own, the southern one five metres deeper; seven beams before its mouth, chain link along the outer walls.
  - **Embarcadero** and **Fourth Street** (below I-80): concrete walls, railings, two tracks, down to 2.4 m below the level of the sea.
  - Behind the walls a strip of pavement climbs to the ground as the streets draw it, and over each mouth lies a lid of the same surface.

## How it is made

| stage | what it finds out |
|---|---|
| `scan.mjs`, `points.mjs` | laser points along all freeways and bridges |
| `levels.mjs`, `level.mjs`, `ridge.mjs` | the height of every road, also under other decks |
| `roads.mjs`, `marks.mjs`, `lanes.mjs`, `gore.mjs` | painted lines, lanes, tips of the ramps |
| `edges.mjs` | where every road ends on both sides, and how |
| `recipe.mjs` | all of that at one station every 4 m; roads hidden under another deck. With `--again` only the steps after the crew's work (20 s) |
| `tidy.mjs` | hooks and flares of edges and dents of the surface taken out; stretches the scan never saw laid on the bare ground; below other decks the height that two strips of points agree on |
| `joints.mjs` | places set by hand after the rolled-out scan (tips, gores, shared roadways), seams between neighbours, the joints with the two great bridges |
| `tubes.mjs` | the tunnels: mouths, walls, the ground that gives way around them |
| `above.mjs` | where a deck lies above another road: there it is a bridge, or it lies on a tunnel's roof |
| `mouths.mjs`, `grown.mjs` | where a ramp meets a street, after the map of asphalt that the streets are drawn from; edges marked as shared with a road that is not there. Runs last, so it has to be repeated (`recipe`) when the sheets of the streets change |
| `bents.mjs` | what make every viaduct is, and where its columns stand (searched: between the streets, evenly spaced, in line with the deck above) |
| `plaza.mjs` | the toll plaza in its own measure (u along the lanes, v across): edges, lines, marks, heights |
| `stone.mjs` | concrete or asphalt, from the scan's light station by station |
| `gear.mjs` | posts, sign bridges and other things over the lanes, found in the scan |
| `taper.mjs` | free edges of neighbouring roads run into each other without steps, half a metre sideways per station at most |
| `frames.mjs` | lamp posts, high masts and sign bridges in the raw points: feet, arms, panels, heights |
| `signs.mjs` | what stands where and what every sign says; `Net.under(x, z)` tells which road lies at a place and how high (also used by `things` to clear the lanes) |
| `crossings.mjs` | which street bridges and tunnels the map has, where they begin and end, what passes over and under them |
| `spans.mjs`, `section.mjs`, `cuts.mjs` | their cross section every 4 m from raw points: roadway, kerbs, walks, parapets, fences |
| `laid.mjs`, `beside.mjs` | how high the streets' sheets draw the ground at the mouths and beside every edge (up to 1.5 m off the scan on steep places), and where that ground reaches up into a deck on columns (`dig`: strips in which it gives way there too). When the sheets change: laid, dips, `recipe --again`, beside, stone, bents, then pack |
| `meet.mjs` | bridges meet streets, ramps and each other; twins share a seam; a ramp can run on into a bridge beside it (`into`, San Jose Avenue over Bosworth Street) |
| `dips.mjs` | the city's streets that run below others: line, heights, kerbs, walls, walks and lanes, read from the rolled-out scan into tables (metres along the street, metres beside it) |
| `railcuts.mjs` | the lines of the streetcars' cuts, midway between their tracks; their cross sections are tables in `dips.mjs`, their mouths in `tubes.mjs` |
| `tracks.mjs` | rails on the bridges and in the cuts |
| `stand.mjs` | for others: which of my roads lies at a place, how high its pavement and how low its underside, and whether something may stand there (`Decks`) |
| `check.mjs` | overlaps, jumps, slopes and kinks of the whole net |
| `../freeways.mjs` | packs the recipe |

In the page: `recipe.js` opens it, `walls.js` tells what stands at the edges, `grow.js` makes decks and barriers, `tube.js` and `tunnels.js` the tunnels, `under.js` girders, columns and abutments, `mask.js` the ground's mask, `deck.js`, `parts.js` and `signs.js` the materials, `gear.js` lamps, sign bridges and signs, `signface.js` what a sign looks like, `works.js` the makes of viaducts with their parapets, `marks.js` painted marks, `plates.js` small solids, `toll.js` the gate, `portals.js` what is made by hand at the mouths of the city's tunnels, `hang.js` signs and painted words there, `draw.js` the two drawbridges, `street.js` kerbs, walks and railings of streets.

## What comes after the first picture

An ordinary visit by day begins on Hyde Street and looks at the bay. Measured on 26 December: the time until that picture is processor work, and a third of it went into things that stand behind the visitor. Since 27 December they are made while the first picture already stands (`FIRST` in `src/main.js`):

- **Far houses** (`src/world/town`): one helper makes the 13 blocks which the first view may show (38 houses). All others follow as two lots, nearer ones first; the houses south of the county line are a further lot, only for those who go there. `town.whole` resolves when all are there: whoever asks the town for houses once and remembers the answer has to wait for it (as `famous` does).
- **Freeways** (`src/world/freeways/index.js`, `stands`): grown before the picture is up if the processor has time, sent to the graphics card after it. The ground opens (`openHoles`) only once the decks are there in full.
- **Houses close by** that the first view does not show stay simple until the picture stands (`Houses.all()`).
- Nothing pops: `trickle(engine)` sends 3 MB with every frame, `turns(engine).hurry(tiles.soft)` builds the shaders of one dissolve ahead of all others, then the pieces dissolve in. Then `afar.again()` measures heights and shade of far away once more, a step with every frame.
- Everything before the first picture, as it used to be: `?all`, still pictures, films, another `?view=`, visits at night.

Two pages built side by side, old and new, with processor time per process: `.cache/old-notes/freeways-load/pair.sh`, `lab.mjs`, `air.mjs` (not in git). Compare processor time, not seconds, while others work on this computer. A picture taken with the browser's own screenshot at `sf.ready` shows the poster, not the page: take it right after `pFinal` has drawn.

**What is left on the way to the first picture:** the shader of the ground (1.8 s alone, up to 7.6 s when crowded) now decides when it comes; `house` is so far the only one with a light version (`#ifndef LITE`).

## Lessons

- The scan cannot see a road below another one: there the lower deck needs edges from its lines, and columns come from a rule.
- One spot without a legal place for a column made a whole viaduct fall back to a crude rule. A forced column that costs much keeps the rest right.
- Retaining walls are smeared over two metres in the terrain: the ground has to give way 2.2 m behind them, and a strip of our own climbs to it.
- Straight edges stay straight in a mask of distances with one value a metre. Square corners do not: a strip that begins has to begin slanted.
- A road that passes below another one is not seen by a rule that looks at the bare ground: walls and columns stood in its lanes. Drive every lane with rays after every bake.
- The tip painted on the road and the nose where two roads really part lie up to 60 m apart. Exit signs and crash cushions stand at the nose.
- A line that has run beside the road since the far shore must not take the place of one in the city: the longest lines choose their slot first, and what lies on the great bridges is left out.
- Laser light over a straight axis, with everything above the pavement tinted by its height, reads like a photograph from above without shadows: paint, arrows, letters, islands, even barriers. The best source there is for anything flat.
- The page's exposure follows darkness by a third only. Inside a tunnel the lamps count ten times what they give, or everything is black.
- The ground as the streets draw it is not the ground of the scan. What closes the gap beside a road has to ask the drawn one, or steep places show the sky below their edge.
- One station every 4 m is enough for the shape, but not for what changes from one station to the next: where a barrier turns into a slope, or an end wall into a deck in the air, two rows a hand apart half way between keep both closed. At a tunnel they stand at the mouth itself, on each side where its wall begins, because mouths lie aslant.
- A viewer without the graphics card (depth buffer, 100 lines) shows a hand-made portal in a second and paints every face whose normal looks away in one loud colour. It found more than an hour of captures.
- The curb map of the city (`curbs-city.json`) already holds the shift of the whole map. Shifting it once more put every kerb of mine 0.7 to 1.1 m beside the drawn one, and nobody saw it because the edges of the asphalt still met. What has to meet the drawn street must be measured against what the page draws.
- A hole in the ground and the thing that covers it have to come from the same number. The road began five metres later, the hole did not, and a strip of sky lay across the street. The check for bare ground (every spot the mask opens and nothing covers) finds that in ten seconds.
- A row of points right outside a mouth has to take the values of the outside, or the ground of the hillside comes back for the first metres.

- A road has no short dents. Where a deck passes over another road, the points at its edge can belong to the lower one: both carriageways at the toll plaza sagged by 3.5 m over 28 m, and some thirty ramps by half a metre. Checks against the scan never showed it, because the scan was what misled them. What finds it is the shape alone: every height against its neighbours along the road.
- What has to meet something at its end is bent by one number for each height, measured on the line where it ends. Following the ground under every station instead gave some ramps a hump of 70 cm four metres before their street, because the bare ground under a bridge's end is not the bridge.
- A line made longer goes on as the scan does, not level.
- An edge may only count as shared with another road if that road lies on this side of it. 150 m of viaduct had no barrier.
- The bed between two rails is hollow. A rail takes its height where it lies, not in the middle of the track.
- The sea is one sheet under the whole city. A cut that goes below its level fills with water unless the sea gives way there too.
- The drawn ground sags towards a mouth. A lid over it has to take its heights four metres further back.
- A corner of a mouth that lies over lower ground, beside a wall, must not follow it: one deck bent down by 6.6 m there. It takes the height of the street just inside it.
- An end can fit the ground in every number and still be wrong: some ramps ended square in the air above a street, one inside a bank of earth. Ask what lies behind the end, not only at it.
- An end wall of a bridge stands clear of the lanes below before anything else. Moved away from a kerb, one had stepped into the lane beside it.
- Ground reaches up into decks on columns as well, not only into those that rest on it. What cuts it away has to end exactly at the deck's own edge: ten centimetres more, and one looks through beside it.
- Every new ground of the streets moves things by metres in a few places, and it changes with their code as well as with their files: a new rule for gutters beside walls moved it in thirty sheets whose files stayed the same. Bake and measure all of it again, and ask right before reporting whether anything is newer than the bake (`find public/world/sheets src/world/ground \( -name ground.bin -o -name '*.js' \) -newer data/work/freeways/laid.v8`).
- A rule that looks only at the line where a ramp ends misses what begins two metres behind it.
- A frame that reaches over a neighbouring lane has to be asked how high it hangs there: one stood 3 m above a ramp. Its price grows with every decimetre below 4.5 m, but a column in a roadway stays dearer.
- Behind the last station of a road the table of pavements and lines goes on with the next road. The last metres of 24 ramps, up to where they meet a freeway, wore the asphalt or concrete of a road somewhere else, and nearly every joint a scrap of its lines. A station that reads its successor has to know that it is the last.
- A file that is program and library at once starts its helper part only on a mark of its own. `scan.mjs` listened in every helper that imported it.
- A scan from above gives a house below a deck the height of the deck. The free part of its footprint still shows the roof.

- A railing belongs to its own stretch, not to the whole road: where a street with one kind led to a bridge with another, the first kind found ruled for both and the second was never drawn.
- The scan takes the steel of a truss for a fence above the walk. A make of bridge can say that there is none (`clear` in `works.js`).
- The first picture of a first visit can hang on a single shader. That of the measured ground was ready up to 1.9 s after everything else; now two halves share its pixels until the picture stands (`src/world/streets.js`), which are built side by side in less than half the time.
- Handing the helpers their next job without asking the busy page (a small worker in between) brought nothing: 7.65 s without it, 7.87 s with it, three first visits each. The processor is full by then. Models of things came sooner and the houses later. What helps is less work before the picture, not less waiting.

## Measured

- Everything here on the ground of 25 December, 02:37, the last one.
- Heights: 11,073 places on all freeways and ramps (every 24 m, three across) against the thickest layer of the scan's points: middle 0.5 cm, nine of ten within 1.6 cm, 99 of 100 within 10 cm. Of the 63 places over 15 cm most are trucks, walls and other decks in the scan; really off are the ramp from US-101 to I-280 below another deck (up to 0.4 m on 150 m) and one shoulder at the ramp to 7th Street. 19 places looked at one by one: middle 0.7 cm, largest 2.4 cm. Decks of the street bridges against the drawn street at their mouths: 0 to 5 cm.
- Ramps against the street as drawn, on the line where they end: middle 0.7 cm, nine of ten within 5 cm. On their last 28 m 98 of 100 heights bend by less than 6 cm from one station to the next, the worst by 19 (before: 68). Two outer corners hang over lower ground: Potrero Avenue's ramp to US-101 (left, 1.8 m) and the ramp at (1942, 9385) (right, 0.9 m).
- Rails against the drawn decks: 1 to 3 cm above them on the cuts and bridges. Single spots of about a metre where a deck ends stand 5 to 21 cm high (16) or lie hidden (10).
- Widths of the street bridges against the National Bridge Inventory: 0.1 to 0.7 m apart. Slants of the end walls agree with it.
- The house over Broadway's eastern mouth and its base meet on the planes agreed with `buildings` (y 46.50, faces at 22.23 and 20.98 m, seven joints). Mouth, columns and walls of the hall against raw points: within 10 cm.
- Kerbs at the mouths of the city's bridges and tunnels against the kerbs the page draws (158 of 298 sides have one near): middle 0.00 m, nine of ten within 0.30 m, the worst 3.4 m (San Jose Avenue at (-2950, 9836)), then 2.2 m (Mount Vernon Avenue) and 2.1 m (Market Street at Portola).
- Painted lines of Stockton Street at both joints end on the lines the street draws.
- Zoom from the road to the skyline and back, without trees and cars, over I-80 in South of Market, US-101 in the Bayview, the crossing with I-280, the Presidio viaduct and the Sunset Tunnel: 0.4 to 2.6 % of one picture pops on the whole way, none of it on the freeways (shadows changing their level, houses coming up behind a railing); 8.5 to 11.6 ms a frame, graphics 6 to 12 ms.
- Flicker from frame to frame while driving and walking at four of these places: the worst spots are passing cars, leaves and legs; nothing of the roads blinks.
- Building my shaders for the first time: parts 1.6 s, signs 0.4 s, deck 0.2 s.
- Clear way over every lane (rays every 2 m, 0.5 to 4.3 m high): 54 places left on 154 km: columns at the rim of a lane on I-280, edges of parting ramps, and seven at the mouths of the cuts, where the bed is as wide as the opening.
- Ground beside the edges (measured on the ground before this one): of 100 km of edge, 80 m stand open by 3 to 10 cm and 16 m by up to 21 cm. Ground nobody covers: 95 m² in all, the largest spot 1.6 m² (three larger ones lie on the roof of the Stockton Tunnel and under a house over Broadway).
- Ground that reaches up into decks on columns: 866 m² in 80 places before it gave way there, now 41 m² in 17 places, mostly at the outer tips of ramps and up to 0.4 m high; one square metre beside San Jose Avenue at (-1042, 7583) stands 1.5 m high.

## Weak

- Seven roofs of one row of houses come up through both decks of I-280 between (2492, 5620) and (2518, 5443): the survey gave these houses the height of the deck. Their real roofs lie 4 to 7 m lower; `buildings` has the list.
- Where a ramp joins another road, not every painted line finds its continuation: of 217 lines 130 meet within 0.3 m, 51 at 42 joints miss it by 0.6 to 2 m.
- Between the two Presidio tunnels (north-bound, just after the exit) the outer wall of the southern one is only half as high as in the scan; from behind one can look over it into the vault.
- A low concrete wall stands before the first shops at Stockton's southern portal, because the old hillside still lies under them.
- Embarcadero: fences of the drawn yards cross the cut (wishes 336 and 485). The sea gives way in both cuts now (`engine`).
- Between the end of a cut and the roadway the rails are missing, because the streets draw rails on roadways only (wish 485).
- Duboce's and the Embarcadero's cuts are built after the scan and photographs from the air alone; no photograph shows their walls.
- Beside walls the drawn ground is still off the scan by one to four metres in a few places: 3rd Street at Bayshore, (1930, 9420) and (1950, 9410), and the ramp to Cesar Chavez Street, (1283, 5800). My roads no longer follow it there, but the slope beside them does.
- Small ones: a column at the left rim of I-280 at (-2060, 8129), 1.5 m without a barrier where two roads meet at (-1104, 7600), a ragged apron at (-1290, 7690) where one deck ends and Monterey Boulevard's begins, the paved strips of the rails on Ocean Avenue ending 3 m apart.
- The middle of Broadway's western cut is paved; in life young trees stand in it (wish to `plants` follows with the space for them).
- The drawbridges stay down; nothing opens them. No free photograph shows the roadway on the leaf of 3rd Street, so it is paved like the streets beside it.
- The upper parts of the bridges are bare: no lamps, no signs on their sides, no trolley wires where the streets' own wires leave a gap.
- Illinois Street over Islais Creek has walks outside its walls; the model has only the roadway and the walls.
- A strip along the front wall of a deck's gore is square where two decks part; in life some are pointed.
- The survey ends at z 11,750 for US-101 and 10,850 for I-280; south of that the roads lie on the bare ground with guessed edges.
- Columns stand where a rule puts them (spans of the inventory, streets kept free). They are not surveyed one by one, except the high ones the scan saw.

## Not done

- Footbridges (some twenty, most of them at Golden Gateway, in Japantown and over US-101), railway bridges of Caltrain and BART, elevated tracks of BART and Muni, the station at West Portal, the mouths at Fort Mason and of Caltrain's tunnels.
- Lanes as paths of their own: `life` takes heights from my file and lines from the map.
- Ribbed walls and red struts of Presidio Parkway, the last ramp signals, drains, chevrons in every gore, roads of Yerba Buena Island.

## For the film

- Mission Creek in the late afternoon: low over the water from the ballpark, under the two hanging blocks of the 3rd Street bridge, through the bars of its tower and over the leaf, up the creek to the 4th Street bridge. At dusk the small lamps on the steel come on.
- Broadway at dusk, low over the street from Powell Street towards the lit hall below the house with the dark dragon relief, in between the columns, through the yellow bore with the lamp line running along the tiles, out into the cut and under Hyde Street.
- Stockton Tunnel on foot height at night: bows of light on yellow, then red, UNION SQUARE behind, CHINATOWN ahead.
- The N line: out of the round mouth of the Sunset Tunnel at Duboce Park, between the red walls and under the banded pipes, up into the trees.
- I-80 over South of Market at 25 m, past the clock tower, down the ramp at 5th Street.
- Under the Central Freeway along 13th Street, columns left and right, light through the joint between the decks.
- The double deck of I-280 along 6th Street and Mission Creek: the lower road between its columns, the towers of downtown in the gaps.
- Through the tunnels of Presidio Parkway with the red rails, out into the light above Crissy Field.
- The toll plaza at 6:30 in the evening with the orange lamps, the movable barrier and its machine.
- 18th Street over the freeway at night: the pipe rail in front of the moving lights.

## Photographs of the drawbridges

Studied for shapes and colours only; none of them is part of the page.

- Mike Peel (www.mikepeel.net), CC BY-SA 4.0: [Lefty O'Doul Bridge 2016 4](https://commons.wikimedia.org/wiki/File:Lefty_O%27Doul_Bridge_2016_4.jpg), [Lefty O'Doul Bridge 2016 5](https://commons.wikimedia.org/wiki/File:Lefty_O%27Doul_Bridge_2016_5.jpg), [Lefty O'Doul Bridge 2016 6](https://commons.wikimedia.org/wiki/File:Lefty_O%27Doul_Bridge_2016_6.jpg), [Lefty O'Doul Bridge 2016 7](https://commons.wikimedia.org/wiki/File:Lefty_O%27Doul_Bridge_2016_7.jpg), [Lefty O'Doul Bridge 2016 8](https://commons.wikimedia.org/wiki/File:Lefty_O%27Doul_Bridge_2016_8.jpg)
- Daniel Ramirez from Honolulu, USA, CC BY 2.0: [The 3rd Street Bridge (4438954745)](https://commons.wikimedia.org/wiki/File:The_3rd_Street_Bridge_%284438954745%29.jpg), [The 3rd Street Bridge (4439730846)](https://commons.wikimedia.org/wiki/File:The_3rd_Street_Bridge_%284439730846%29.jpg), [The Counterweights at the 3rd Street Bridge (4438954125)](https://commons.wikimedia.org/wiki/File:The_Counterweights_at_the_3rd_Street_Bridge_%284438954125%29.jpg)
- John Martinez Pavliga from San Pablo, USA, CC BY 2.0: [McCovey Cove Stitch (6157466165)](https://commons.wikimedia.org/wiki/File:McCovey_Cove_Stitch_%286157466165%29.jpg)
- Dllu, CC BY-SA 4.0: [Panorama of AT&T Park at night](https://commons.wikimedia.org/wiki/File:Panorama_of_AT%26T_Park_at_night.jpg)
- Pi.1415926535, CC BY-SA 3.0: [T Third Street train on 4th Street bridge, April 2018](https://commons.wikimedia.org/wiki/File:T_Third_Street_train_on_4th_Street_bridge,_April_2018.JPG), [4th Street bridge, San Francisco, April 2018](https://commons.wikimedia.org/wiki/File:4th_Street_bridge,_San_Francisco,_April_2018.JPG), [4th Street bridge showing counterweight, April 2018](https://commons.wikimedia.org/wiki/File:4th_Street_bridge_showing_counterweight,_April_2018.JPG), [Mission Creek from 4th Street, April 2018](https://commons.wikimedia.org/wiki/File:Mission_Creek_from_4th_Street,_April_2018.JPG)
- res8qr6m, CC BY 2.0: [T Third Street train crossing Mission Creek, May 2008](https://commons.wikimedia.org/wiki/File:T_Third_Street_train_crossing_Mission_Creek,_May_2008.jpg)
- 9yz, CC BY 4.0: [SF Muni T Third Street - Crossing 4th St. Bridge](https://commons.wikimedia.org/wiki/File:SF_Muni_T_Third_Street_-_Crossing_4th_St._Bridge.jpg), [Waymo Jaguar I-Pace - Front Quarter View 01](https://commons.wikimedia.org/wiki/File:Waymo_Jaguar_I-Pace_-_Front_Quarter_View_01.jpg)
- Lexi Mattick, CC BY 4.0: [Mission Creek from Berry Street Pathway](https://commons.wikimedia.org/wiki/File:Mission_Creek_from_Berry_Street_Pathway.jpg)
- Fastily, CC BY-SA 4.0: [Mission Bay, San Francisco 1 2023-12-29](https://commons.wikimedia.org/wiki/File:Mission_Bay,_San_Francisco_1_2023-12-29.jpg)
- LFaraone, CC BY-SA 3.0: [Mission bay channel bridge at night](https://commons.wikimedia.org/wiki/File:Mission_bay_channel_bridge_at_night.jpg)
