# Marina, Cow Hollow, Pacific Heights

Sheets G3, H3, H4, I4. Owner: `region:marina`. Places are `x, z` in metres. Photographs are Wikimedia Commons, for study only; names and licences below each building.

## State

| part | state |
| --- | --- |
| Palace of Fine Arts: rotunda, terraces, both colonnades, exhibition hall, lagoon shore, grounds and trees | stands; compared with photographs from the same places by day (11 h) and at night (22 h) |
| Fort Mason, yacht harbour, Marina Green, Lyon Street Steps, mansions of Pacific Heights, churches, Octagon House, Vedanta Temple, shopping streets, Alta Plaza, Lafayette Park | not begun |

## Palace of Fine Arts

| file | what |
| --- | --- |
| `palace.js` | frame, colours, styles, mouldings, capitals: what every part uses |
| `fine-arts.js`, `palace-drum.js`, `palace-reliefs.js`, `palace-statues.js` | rotunda, attic, dome, coffered ceiling |
| `fine-arts-terraces.js` | walls with jars, planters and steps round the rotunda |
| `fine-arts-north.js`, `fine-arts-south.js`, `fine-arts-arm.js` | the two colonnades; the same parts, mirrored |
| `palace-capital.js` | the capital of the tall columns of the colonnades for everybody who stands close |
| `palace-figures.js`, `palace-sculpt.js`, `carve.mjs` | weeping maidens, angels, warriors: modelled as height fields, `carve.mjs` shows them alone |
| `fine-arts-hall.js` | exhibition hall |
| `fine-arts-garden.js`, `fine-arts-lakeside.js`, `palace-shore.js` | the gardens on the rotunda's side and on Baker Street's side: boulders, gunnera, papyrus, sedges, ferns, low bushes, stakes with rope, stone desks |
| `plants.js` | single plants made of triangles, for places where one stands right in front of them; other regions may use it |
| `palace-plan.js` | plan of the grounds in the palace's axes: shore, paths, beds, trees; `ground.js`, `trees.js`, `things.js` read it |
| `fine-arts-far.js`, `palace-night.js` | far versions, night lighting |
| `fountain/` | the jet in the lagoon and the lagoon's own water; see "The jet in the lagoon" |

### Measured
Frame: origin −2541.88, −142.31 (middle of the rotunda), turned 99.45°; x runs north along the lagoon, z east towards the water; the plan is the same on both sides of x = 0. Heights in metres above the sea. Source: laser points of 2023 unless something else is said; photographs give the parts between.

- **Rotunda.** Eight arches of radius 5.26, middle at 21.39, front face at z 20.13, inner wall 15.25. Outer columns in pairs at x ±2.0, z 22.8, radius 0.95 to 0.88, 11.2 to 25.0, capitals to 27.7; inner columns at z 14.75, 17.7 to 20.4 the capital, angels to 26.35. Pedestals 8.0 to 9.75. Entablature 27.7 to 31.15. Attic wall at 20.3; reliefs 31.95 to 36.3; figures at the corners 32.45 to 39.2; jars 38.2 to 40.9. Drum radius 18, roll 20.45. Dome radius 15.7 at 43.85, top 51.69. Ceiling: sphere of 15.8 around 23.9.
- **Terraces.** Top 8.02; low planters 6.55; half round planters at x ±9.7, z −23.7, radius 4.15.
- **Colonnades.** Twelve single columns of radius 0.75 in each arm on a circle of 95.9 around (0, 61.72); boxes with four maidens at (31.19, −28.92), (50.87, −19.62), (67.93, −6.07); an open square of columns at the end, x 73 to 111, z 9 to 36. Beam 17.4 to 20.38, boxes to 24.35.
- **Exhibition hall.** Same middle of the circle. Inner wall 114.8, cornice at 13.9 to 14.35, parapet 15.3; roof in three strips to 18.05, 19.62 and a ridge of 20.46; outer wall 155.98; ends at ±56.7° with five arches. Doors along the inner wall at 0, ±7.9, ±49.4, ±69.2, ±89.1, ±108.8 m.
- **Lagoon.** Water at 1.64. Boulders along the rotunda and the colonnades, bank behind them 2.3 to 2.55; a stone kerb along Baker Street, 2.03 to 2.18. Path round the lagoon 4 m wide. The horseshoe path between colonnade and hall lies at 102.9 to 106.1 from the middle of the circle. Two flights of steps to Bay Street: 3.52 to 4.29 (5 risers) and 4.36 to 4.86 (3 risers), 6.2 m wide.
- **Trees.** 81 trees and 49 bushes, each where the scan shows its crown, with its height and radius (tallest 34 m, behind the north end).
- **Colours.** From *San Francisco (39226585170)*, *(39226593540)* and *Palace of Fine Arts (16794p)*, each patch against a grey thing in the same light: walls and mouldings warm ochre (red 1.4 to 1.9 times the green, blue 0.73 to 0.9 of it), outer shafts of the rotunda brick red (in the shade red 2.4 to 2.7 times the green; in the morning sun terracotta, about as light as the wall), shafts of the colonnades and their boxes greyer than the rotunda, dome nearly white. The lagoon itself is olive: sRGB 70 76 49 where nothing bright is mirrored.

### Photographs
All in `data/raw/photos/landmarks/fine-arts*`, with authors in `credits.json`. By day: *San Francisco (CA, USA), Palace of Fine Arts -- 2022 -- 0906, 0916, 0920* (CC BY-SA 4.0), *San Francisco (38285825651), (26164591557), (27164098178), (39226585170), (40326823054)* (CC BY-SA 2.0), *Palace of Fine Arts. View from north-east, south-east; View of colonnade from north-east, south-east* (CC BY-SA 4.0), *Palace of Fine Arts - March 2018 (1476), (1489), (1551), (1598)* (CC BY-SA 4.0). Reliefs: *Reliefs - Palace of Fine Arts - DSC02444 to DSC02466* (public domain). At night: *Nighttime at the Palace of Fine Arts* (CC BY-SA 4.0), *Rotunda lit* (CC BY-SA 3.0), *View of the Palace of Fine Arts Dome 1, 2* (CC BY-SA 4.0). Hall: *Palace of Fine Arts Theatre @ San Francisco …* (CC BY 2.0), plan of 1915 (CC BY-SA 3.0).

### Guessed
- Order of the three reliefs round the attic: B C B A B C B A from the lagoon on; photographs show five of the eight for certain.
- Figures are modelled freely after photographs: pose, dress and size are right, faces and folds are not portraits of the casts.
- Leaves of the doors to Lyon Street, doors of the annexes, vents on the roof of the hall.
- Water colour of the photographs at night (amber lamps, 12 to 40 lux on the stone) decided the strength of the floodlights: `DIM` in `palace-night.js`; the places of the lamps are a guess.
- Kinds of trees from photographs; behind the hall and on the island by their shape only. Plants on the beds: kinds from photographs, places by eye.

### Weak
- One lone flowering plant or two stand on the edge of the lawn instead of in a bed.
- Willows of the south lawn and of the rotunda stand in as olives until the plants session has a willow (wish 399).
- The tall columns under the boxes have a capital of 7,400 triangles (`palace-capital.js`), drawn block by block within 25 m at 1440 lines; up to 56 m stands one of 1,830 with the same shapes, farther off the plain one of 1,200. The fifth block keeps the full one up to 33 m, because it stands largest in the film's picture: recordings and visitors share one limit in pixels to a metre, `finer` of the film does not reach landmarks. Women, small ornament and shafts of a colonnade (190,000 triangles) have no such levels and are drawn whole from 100 m and more. So a visitor at 1440 lines draws 280,000 triangles of a colonnade on average at 10 to 25 m (350,000 at most) and 240,000 to 250,000 from there to 90 m; a landmark should have 250,000 at most.
- Ornament of the same colour as its ground cannot be seen in flat light: the band of keys at the foot of the boxes lies on a ground half as light.
- Gunnera, sedges and ferns are drawn as single leaves; closer than a metre their edges are straight, and the leaves of the low bushes are diamonds.
- No swans or ducks.

### Decisions
- The concrete is "stone" with the close-up layer of `src/world/assets/landmarks/fine.js` (`AGED` in `palace.js`): dirt runs down below the cornices listed in `LEDGES` and `UPPER`, soot sits in hollows that carry a dark `ao`, lichen only on what lies flat.
- A thicket of the city's own shrubs (`thicket` in `trees.js`) with New Zealand flax and lilies of the Nile between them (`tall` in `fine-arts-garden.js`) stands only before the two colonnades. Before the rotunda the view across the water stays free, as in the photographs. Bushes made by hand as a shell of leaves round a body did not hold: from across the water the leaves hung in the air and the body was black.
- Seven separate entries instead of one (rotunda, terraces, two colonnades, hall, two gardens): each keeps its own sunlight map and is drawn far or near by itself.
- At night the stone glows amber (fourth weather value of its styles), as photographs of the lit palace show; white paint would be wrong here.
- The sky is dimmed under the dome by hand (`indoors` in `palace-night.js`): the page's own shading does not reach that deep.
- Paths are drawn as dark concrete, not as `asphalt`: the city sealed them anew, and the page's asphalt is the crushed stone of the streets.
- Strips of lawn lie under the edges of the paths, and one ring drops an old path: the pictures the ground was read from show a pale fringe there.
- Every plant goes through `settle` (0.74 of its colour): beside the page's lawns and trees the colours of photographs look bleached. On the stage they look too dark, because the stage has a bright floor.
- The tree island is missing in the city's shore line; `ground.js` lays it over the water.
- White paths of the first version were wrong: the paving is exposed-aggregate concrete under the rotunda and dark asphalt round the lagoon.

## The jet in the lagoon

One jet, 5.0 m high, at palace (−95.2, 68.8), which is (−2458.6, −59.7) in the city; water at 1.64 m. Measured in the photographs *San Francisco (39226585170)* and *(39226593540)* and the aerial picture: mouth 0.33 m above the water, column 7 cm wide at the mouth, 21 cm in the middle, crown 40 to 50 cm, veil of falling water 1.1 m wide at the foot, white water 2.5 m wide with ragged patches, single bubbles out to 4 m.

| file in `fountain/` | what |
| --- | --- |
| `flight.js` | where every drop is at a given second: strands that leave the mouth, tear into clots and beads, sway in the wind, fall; the splash where they land. All of it follows from the second alone, so a film recorded in pieces fits together |
| `light.js` | the light a clear drop sends on, towards and away from the sun; with the sun behind the camera torn water full of bubbles is white, brighter than clear drops would be |
| `index.js` | `Fountain`: two textures with all drops, drawn as streaks behind and before the stream, the stream itself, mist, the mirror card |
| `foot.js` | where it comes down: fourteen waves that run out, rings of single drops, foam, water that boils |
| `lagoon.js` | the lagoon's water from close by: its own share of the ponds' mesh with a material of its own |
| `drift.js` | leaves, twigs and a few feathers that float: small rafts, in loose lines along the wind and heaped along the shore (`LINES` and `heaps` in `place.js`) |
| `place.js` | what the city loads within 400 m (`near` in `src/world/jets.list.js`); farther off the old streaks stay |
| `test.mjs` | what must hold without a page: no seam in the clock, height, speed of the waves, the gust on the beat |
| `stage.js` | the piece alone: `stage.html?asset=../../../regions/marina/fountain/stage&region=marina` |

- Another fountain can use it: an entry of `src/world/jets.list.js` gets `jet: { up, mouth, at, wide, breeze, foot, wild }` (height in metres, radius and height of the mouth, width, breeze in m/s, radius of the boil, how wild it is there) and `near`, a module whose `open(engine, fountain)` builds `new Fountain(engine, fountain)`.
- The clock is the city's, modulo 256 seconds. A gust bends the jet at second 234.4, which is the strong beat of the film's shot.
- The page draws 2,200 strands of 24 drops and 12,288 drops of the splash, a recording 10,880 and 65,536.
- In a recording the water of every lake follows six mirrored faces a moment, live two (`seaLight` in `src/engine/sea.js`). With two, far water was a grain of single dots.
- The film takes the jet at 9:12 on 25 September. Then the sun stands behind the camera and nothing shades the jet; in the evening the south colonnade and the trees before it do, from about 18:30 on.

## For the film
- Baker Street at the horseshoe hedge, eye (−2424.5, 3.7, −98.8) towards (−2541.9, 24, −142.3): gunnera in front, the rotunda in the water, sun from the left until noon.
- Through the west arch from the hall's middle door, eye (−2587, 4.4, −136) towards the lagoon.
- Under the dome, eye (−2533.7, 4.5, −147.7) up to (−2556, 30, −130), at night.
- Shot 8 of the minute, `films/minute/08-palace.json`. Committed on the evening of 1 January 2027 but not yet seen in the city: the white jet, the leaves in lines, the terracotta of the shafts, the capitals of the colonnade. Not measured: what six mirrored faces cost in a picture with the dial `rays`; if it is more than half a second, four faces are enough.

## Marina Green: places for sport

Numbers for the lead, who gives these places their people. Kind, middle, direction of the long side (radians, as in play.json), length, width.

| kind | x, z | direction | length, width | where from |
| --- | --- | --- | --- | --- |
| fit | -1461.9, -562.6 | 3.019 | 10.1, 9.7 | measured (data session) |
| fit | -1374.4, -506.2 | 0.663 | 10.4, 9.6 | measured (data session) |
| volley | -1648.2, -566.5 | 1.4073 | 18, 9 | placed by hand |
| volley | -1632.4, -569.1 | 1.4073 | 18, 9 | placed by hand |
| volley | -1616.6, -571.7 | 1.4073 | 18, 9 | placed by hand |

The nets are portable ones that players bring, so they belong there in the late afternoon and at weekends only. Their places are a guess: side by side on the middle line of the big lawn, which is 57 m wide there; the tree list has no tree between x -1666 and -1598, z -588 and -548.
