# Presidio, Golden Gate Bridge, Sea Cliff

Sheets E3, F3, C4, D4, E4, F4, G4. Owner: `region:presidio` (same session as Marina and Richmond). Places are `x, z` in metres. Photographs are Wikimedia Commons and the Library of Congress, for study only; their sources and licences lie beside them in `data/raw/photos/landmarks/<folder>/credits.json`.

## State

| part | state |
| --- | --- |
| Fort Point (`fort-point`), field, sea wall and boulders round it (`fort-point-shore`), white house at the road (`fort-point-house`) | stand, compared with photographs by day and at night; notes below |
| Main Post, Officers' Club, Tunnel Tops, Letterman, Crissy Field, national cemetery, Fort Winfield Scott, batteries, Baker Beach, bridge plaza with the round house | not begun |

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
| `trees.js` | the tall double cypress behind it, cypresses along the edge of the bluff, two bushes (appear with the next bake of the trees) |

**Sources.** Kerbs, stalls, island, bus lane, chain: `Presidio_San_Francisco_CA_USA_panoramio_2.jpg`, taken from the bridge's deck, laid flat with a camera solved on sixteen points of the fort (2 to 12 pixels, about 0.3 m on the ground). Heights, sea wall, house, terrace walls, trees: laser scan of 2023. Southern kerbs: open map. House: `Golden_Gate_Bridge_and_Fort_Point_2009b.jpg` (from Marine Drive), `Golden_Gate_Bridge_and_Fort_Point.jpg` (from the bay), `SF_Fort_Point_GGB_CA.jpg` (from the hill).

**Guesses.** Paint south of z -932 (outside the photograph), the exact place of the two brick pillars, slope of the wall's face, number and shapes of the boulders, back of the house, colours of the paint on it.

**Left out.** The words on the asphalt ("bus only", "tour van only"), parked cars, the rusty fence round the north-eastern bastion, benches and bins on the terrace, the green-grey serpentine cliff south-west of the fort (it stays the wide terrain).

**Waits for the lead (wish).** The wide terrain has cells of 3.75 m near by and coarser ones far away. It covers the floor of the court and stands out of the water before the boulders. It should lie 1.5 m lower under everything built here: inside a line 14 m outside the sea wall (`EDGE` in `fort-shore-lines.js`) and 4 m inside the hill's foot (`FOOT`), north of z -904.

## Next, in this order

1. Bridge plaza with the round house (about -4860, -659), Battery East beside it.
2. Crissy Field: the big lawn (-3954, -319), hangars (-4267, -141), old Coast Guard station (-4138, -471), Warming Hut (-4514, -727).
3. Main Post: brick barracks on Montgomery Street (-3605, 232), Officers' Club, Tunnel Tops (-3236, -136); Letterman (-2680, 238) shows brick apartment blocks with shops today, that is wrong.
4. National cemetery (-3911, 236), Fort Winfield Scott (-4838, 29), batteries, Baker Beach.

The large lawns look like gravel today. The quickest gain is a `ground.js` that turns the open map's grass into `lawn` areas and its foot paths into strips on top.
