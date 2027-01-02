# Presidio, Golden Gate Bridge, Sea Cliff

Sheets E3, F3, C4, D4, E4, F4, G4. Owner: `region:presidio` (same session as Marina and Richmond). Places are `x, z` in metres. Photographs are Wikimedia Commons and the Library of Congress, for study only; their sources and licences lie beside them in `data/raw/photos/landmarks/<folder>/credits.json`.

## State

| part | state |
| --- | --- |
| Fort Point (`fort-point`), field, sea wall and boulders round it (`fort-point-shore`), white house at the road (`fort-point-house`) | stand, compared with photographs by day and at night; notes below |
| Visitor plaza of the bridge: Round House, Welcome Center, cafe, rest rooms, shelters, statue, planters, stairs (`bridge-…`, seven entries) | stands, compared with photographs by day and at night; notes below |
| Main Post, Officers' Club, Tunnel Tops, Letterman, Crissy Field, national cemetery, Fort Winfield Scott, batteries, Baker Beach | not begun |

## Fort Point (-5067, -971), 1853 to 1861

`famous.js` holds the light entry, `fort-point.js` puts the parts together, `fort-plan.js` holds every measured number, `kit.js` the brickwork, stains and railings.

| file | what |
| --- | --- |
| `fort-scarp.js` | the outer walls: brick, quoins and cordon of granite, 90 embrasures in their three states, the land front with its windows, loopholes and the gate |
| `fort-casemates.js` | the court on the north, east and west: three tiers of vaulted casemates, stair towers, bastions |
| `fort-quarters.js` | the quarters on the court's south side with their cast-iron galleries |
| `fort-roof.js` | terreplein, parapets, granite rings and slabs of the guns, chimneys |
| `fort-light.js` | lighthouse, wooden houses over the stairs, flagpole |
| `fort-guns.js` | guns, carriages, boards, benches, chains |

**Own axes** (`f` in `fort-plan.js`): 0, 0 is the middle of the land front's outer face, x runs along it to the east-north-east, z out of the fort. `S`-shaped or slanted places in the court have frames of their own (`CORNER`, `BAYS`).

**Sources.** Laser scan of 2023: outline, heights, roof, court, places of the boards and of the tripod. Counted in the photographs of the Historic American Buildings Survey CA-1239: embrasures (30 in each tier, 19 feet apart), windows of the land front (23 and 23), casemates, ironwork. Read from the drawings of 1973 and 1998: depths inside the walls. Colours: photographs of 2012 to 2022; the outer brick after the mean of four sunny ones (linear red : green : blue about 1.6 : 1 : 0.68).

**Seen beside photographs** whose standpoints were computed from known corners: roof with the lighthouse, court from the second tier, west stair tower, sally port, land front.

**Night.** One strong lamp stands low before the land front, left of the gate (photograph of 2010); the lighthouse is dark. Lamps throw no shadows here, so a row of short ones along the wall stands for the strong one; each ends where the court begins.

**Guesses.** Which guns stand in which casemate; the insides of the upper bastions and of the flank casemates (only their mouths are dark); the backs of the quarters' rooms (doors and windows are there, the rooms behind them are the rule's dark); state of the embrasures that no photograph shows.

**Weak.** The brickwork turns from single bricks to mere courses at about 20 m, in strong side light one can see where. No people inside: the residents' map ends at the gate (`free: true`, no house of the rules stood here). 247,000 triangles near by, the most a building may have; the net of the railings takes 70,000 of them and is the first thing to thin out.

The far version of the land front is a little darker and redder than the near one, its parapet a little darker (measured on the stage: about a third at most, in the shade).

## Around the fort

The streets and the ground sheets of the city end at z -900; north of it there is only the wide terrain, a coarse net with the stretched aerial picture. So the field before the fort is a piece of its own.

| file | what |
| --- | --- |
| `fort-shore.js`, `fort-shore-lines.js` (entry `fort-point-shore`) | field for cars with its paint, walks, earth under the bridge, granite sea wall with coping, about 1,300 boulders, posts with the chain, two brick pillars at the road. Axes: metres east and south of (-5000, -940) |
| `fort-house.js` (entry `fort-point-house`) | the white wooden house with the red roof and its lantern, rest rooms of the park. A generated shop stood here |
| `ground.js` | its terrace with the two low concrete walls, the path from there to the field |
| `trees.js` | the tall double cypress behind it, cypresses along the edge of the bluff, two bushes |

**Sources.** Kerbs, stalls, island, bus lane, chain: `Presidio_San_Francisco_CA_USA_panoramio_2.jpg`, taken from the bridge's deck, laid flat with a camera solved on sixteen points of the fort (2 to 12 pixels, about 0.3 m on the ground). Heights, sea wall, house, terrace walls, trees: laser scan of 2023. Southern kerbs: open map. House: `Golden_Gate_Bridge_and_Fort_Point_2009b.jpg` (from Marine Drive), `Golden_Gate_Bridge_and_Fort_Point.jpg` (from the bay), `SF_Fort_Point_GGB_CA.jpg` (from the hill).

**Guesses.** Paint south of z -932 (outside the photograph), the exact place of the two brick pillars, slope of the wall's face, number and shapes of the boulders, back of the house, colours of the paint on it.

**Left out.** The words on the asphalt ("bus only", "tour van only"), parked cars, the rusty fence round the north-eastern bastion, benches and bins on the terrace, the green-grey serpentine cliff south-west of the fort (it stays the wide terrain).

**Waits for the lead (wish).** The wide terrain has cells of 3.75 m near by and coarser ones far away. It covers the floor of the court and stands out of the water before the boulders. It should lie 1.5 m lower under everything built here: inside a line 14 m outside the sea wall (`EDGE` in `fort-shore-lines.js`) and 4 m inside the hill's foot (`FOOT`), north of z -904.

## Visitor plaza of the Golden Gate Bridge

Seven small pieces, together 4,600 triangles far and 45,000 near. The generated city had a corner shop, a laundromat, a tiled house and three brick houses here.

| file | what |
| --- | --- |
| `plaza-lines.js` | places, the common axes (every house but the round one stands on one grid, turned 49.5 degrees), stairs, retaining wall |
| `plaza-kit.js` | panes, canopy edges with their dark hollow, railings, colours |
| `plaza-round.js`, `plaza-round-inside.js` (`bridge-round-house`) | Round House of 1938: roof of 9.2 m radius with stepped red edge, ring of 36 panes, balcony, windows and door below, letters on the roof; behind the panes the room with its radial beams, globe lamps, kitchen, counter, tables. The panes are open in both versions: glass can only be drawn opaque, and this house lives from being seen through |
| `plaza-welcome.js` (`bridge-welcome-center`) | Welcome Center of 2012: red panels, glass front with two double doors, second thin roof over a band of glass, letters, slice of the cable |
| `plaza-cafe.js` (`bridge-cafe`, `bridge-rest-rooms`) | the kiosk with its rounded canopy, the rest rooms, the railing on the retaining wall |
| `plaza-things.js` (`bridge-shelter`, `bridge-bus-shelter`, `bridge-plaza`) | both open shelters at the toll plaza; four seats of concrete, four long benches, six bollards, boards about the bridge, strips of light at the foot of the planters, red fronts and railings of the stairs, the round step with its inscription |
| `plaza-strauss.js` | the bronze figure of the bridge's chief engineer (1941, Frederick W. Schweigardt) on that step: jacket, waistcoat, tie, two rolls of plans |
| `ground.js` | paving in light and dark bands, two planters with a broad coping, retaining wall and footway above it, the stairs in two flights (11 and 12 risers) |
| `things.js` | takes away the eight wooden benches that stood where the seats and long benches are |
| `trees.js` | low bushes in the planters and beside the stairs, a hedge and four taller bushes behind the statue |

**Sources.** Outlines, roofs, heights, stairs, seats, bollards, step and height of the statue: laser scan of 2023. Round House: `Roundhouse_Cafe.jpg` (2019, CC BY-SA 3.0, Wikimedia Commons), whose camera was found from the roof, the glass and the balcony; `San_Francisco_Golden_Gate_Bridge_Visitor_s_Center_2558474430.jpg` (2008, CC BY 2.0), `Garden_near_the_Golden_Gate_Bridge…` (2012, public domain), `Presidio_San_Francisco_CA_USA_panoramio_13.jpg` (2012, CC BY 3.0). Welcome Center: photograph of the Presidio Trust, `https://wp.presidio.gov/wp-content/uploads/2023/07/2.1.28-Golden-Gate-Bridge-Welcome-Center.jpg` (doors, panels of 1.86 m, letters worked out from its four front corners), and of the National Park Service, `https://www.nps.gov/prsf/images/20267816989_6931f577f9_o1.jpg` (inside). Plaza, cafe, bands of the paving: photograph of the bridge district, `https://www.goldengate.org/assets/1/6/ggb-visitor-center.jpg`, turned into a plan with the seats and bollards as fixed points (0.3 m on the ground). Statue: five photographs in `data/raw/photos/landmarks/strauss/` (`credits.json`): Carol M. Highsmith 2012 (public domain, LCCN2013630018), Michael A. Orlando 2011 (CC BY-SA 3.0), JCruzTheTruth 2013 (CC BY-SA 4.0), Steven Pavlov (CC BY-SA 3.0), Historic American Engineering Record CAL,38-SANFRA,140-41 (1984, public domain). Highsmith's camera stood 5.2 m before the statue (size of the round step in the picture); the bridge's tower in it and the shoulders in the scan give the same direction, 145 to 150 degrees. All of them for study only. Years and builders: presidio.gov, nps.gov, goldengate.org.

**Guesses.** Cafe: all sides but the corner in the photograph, windows, door, the words on the canopy (only a shadow of them is seen). Rest rooms: everything but the roof. Both shelters: material, posts, seats; the scan shows low walls round the flat one and light falling through the roof of the curved one. What is printed on the boards. The second line of the inscription. Rear side of the Welcome Center. Furniture, counter and kitchen of the Round House (the photograph shows ceiling, lamps and heads). Words on the lower flight of the stairs (the photograph shows the upper one; words in other scripts are left out, the alphabet here has Latin capitals only).

**Weak.** The Round House has no panes, so nothing is mirrored in them; the glass of the Welcome Center is opaque, its shop cannot be seen. The statue's face is only a likeness from afar. Between the two planters a slope leads down to the lower path in the scan (1 m in 2 m); here the ground just falls. No telescopes, no flower beds before the Round House.

## Next, in this order

1. Battery East beside the bridge plaza; the slope between its two planters, telescopes and flower beds.
2. Crissy Field: the big lawn (-3954, -319), hangars (-4267, -141), old Coast Guard station (-4138, -471), Warming Hut (-4514, -727).
3. Main Post: brick barracks on Montgomery Street (-3605, 232), Officers' Club, Tunnel Tops (-3236, -136); Letterman (-2680, 238) shows brick apartment blocks with shops today, that is wrong.
4. National cemetery (-3911, 236), Fort Winfield Scott (-4838, 29), batteries, Baker Beach.

The large lawns look like gravel today. The quickest gain is a `ground.js` that turns the open map's grass into `lawn` areas and its foot paths into strips on top.

## San Francisco National Cemetery (row 8 of docs/work/not-built.md, 1 January 2027)

29,335 upright headstones and 632 flat markers, the stone wall round it with gates at the five gates of the map, flagpole with flag, monument to the unknown dead, older private monuments beside it. Code: `cemetery/`, page hook `landmarks.js` (copies of one stone need the page, `regions/grounds/field.js`).

Measured: boundary, drives, walks, gates, flagpole and memorial places from the open map; the map's outline reaches past the eastern wall round the Golden Gate Club, there the wall is the boundary; trees and shrubs from the city's trees; heights from the ground the page draws. Stone size: the usual government headstone (13 in wide, 4 in thick, about 25 in above the grass), from memory, not looked up. No photograph was looked at.

Made by rule: sections are what hangs together between drives and walks (`cemetery/lay.mjs`), rows run along the slope and stand parallel to the drive beside them where that is almost the same; 1.13 m along a row, 2.44 m between rows. Which sections have flat markers is chosen, not known. Guessed: shape of memorial, gate and private monuments.

Weak: the lettering is marks, not letters, on purpose; real sections differ more in their row directions and have a few gaps and replaced stones in other shades; residents may walk between the stones (their map does not know them); no flowers or small flags on graves (Memorial Day is not in the calendar).

Check: `node regions/presidio/cemetery/test.mjs` (no grave in a road, house, tree, on another or outside; count).
