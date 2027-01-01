# Coit Tower and Pioneer Park

The top of Telegraph Hill is where the film begins and one of the best known places of the city. This page says what is really there, how it was measured, how it is built here, and what is still open.

## What is there

The tower stands on a low square base with four inset corners; to the east, south and west the base swells into a round front with four fluted columns and tall steel windows between them, to the north stand the entrance block with its portal, the phoenix in high relief above it and two blocks beside it. A terrace of concrete with a low wall runs round it. South of it lie a paved plaza, three broad shallow steps, a lawn between walls of rubble stone, and a round place; paths lead round both sides. North of it two flights of steps go down to the round car park with its island, a low wall with coin telescopes and rows of seats that look to the bay.

Sources: the laser scan of the city (points, not pictures), the open map, the city's table of footprints, the file of the National Register of Historic Places (07001468, with its floor plan and the changes of 2018), the pages of the city's Recreation and Park Department and of The Cultural Landscape Foundation for the gift of 1876, and photographs on Wikimedia Commons, looked at only.

## Where it lies and how high it is

The middle of the tower is at x 1207.04, z -104.59; its entrance looks 14.86 degrees west of north. The older numbers in the page were 1.1 m off.

All outlines are in `src/world/assets/hill/plan.js`, in the axes of the tower: a to its east side, b to its entrance, metres from its middle, heights above the sea. Paved ground follows the scan to 5 cm.

The tower is 52 m high above its terrace (top 143.2 to 143.3, terrace 91.15), not 64 m. The usual 210 feet fit no ground near it; the National Register gives 182 feet, which is the height above the foot of the entrance stairs.

Four checks say so. The highest laser points form a closed level ring all round with a floor seven metres inside it, so the scan was not cut off. The same scan puts the tip of the Transamerica Pyramid 260 m above its street, which is right. The city's own table of footprints, from another survey, gives 51.3 m. The 32 feet from the lantern level to the top and the 32 feet of the base are found in the scan as well.

## How it is built

`plan.js` holds the outlines and heights, `ground.js` the areas, walls and steps that the region lays (`regions/north-beach/ground.js`). The page grows them like every other square; they cost nothing of their own.

The brown patches with sharp edges came from the map of yards: it is read out of the photograph from the air, where the shadow of the tower and the crowns of the trees look like bare soil. On the hilltop every look is laid by hand, so the map no longer decides there.

The tower is a famous building of two versions (`docs/work/landmarks.md`): `src/world/assets/landmarks/coit/` with `plan.js` (every number), `look.js` (materials), `gallery.js`, `front.js`, `tower.js`, `steel.js` (windows and doors). The far one has 4,100 triangles, the near one 41,000. It has no sunlight map of its own; the finest level of the city's map is sharp enough and the 192 maps are few.

Its concrete is a kind of the shared material (`cast` in `landmarks/styles.js`): marks of the boards, joints between two fillings, sheets of the forms, plugged holes, the grain of the cement coat, dirt that rain carries down below every ledge. All of it follows heights of the sea and metres along the wall, so it sits where the real joints were measured.

Behind the tall windows lies a passage whose lamps burn day and night: the material follows the line of sight through the glass to a painted wall, a red floor that mirrors it and a ceiling with lamps. The painting is made of plain bodies, faces and tools, not a copy of the murals. A window style asks for it with `passage`, never with `lit`; for a while both shared one number, and a fountain on Market Street showed the murals in its lantern.

The things of the park are the second entry, `pioneer-park`: `places.js` says where they stand, `props.js` builds bench, bin, lamp, notice board, cup and pipe rails, `plants.js` the plants, `litter.js` leaves and bark, `park.js` puts them up with the shrubs, the railing of the deck, grass that the mower misses and crumbs of soil and bark at the edges of bare places (grass on grass gets none: flat crumbs without blades look like spots of paint). `level.js` works out the height of the ground from the same numbers as the page, so everything stands on it before the ground is loaded. 237,000 triangles near by, 2,600 from afar, nothing elsewhere.

Shrubs are lumpy mounds covered by two coats: broad dark sprays that hide the body, and small leaves on top with a few shoots that stand out of the outline. Leaves of a hand's length look like gold maple leaves in the low sun; half of that reads as a hedge.

Beds, the slope below the terrace and the boxes beside the lower stairs are planted by the names of their areas in `ground.js`: strap leaves with dry tips, agapanthus, low shrubs. What grows where follows a noise of the place, so the same plant forms groups.

The two tall shrubs at the southern corners of the gallery stand in round beds: a curb of concrete a hand high with open joints, soil, strap leaves and a few agapanthus (`CORNER` in `places.js` says how far they reach). At the hour of the film trees to the east shade the terrace, so these shrubs throw no long shadows over the slabs; only later in the morning they do.

The car park and the front are the third entry, `telegraph-hill`, in `round.js`. The island has a rim in two tiers of painted concrete with open joints every four feet, a low green railing, bushes with orange pincushion flowers, agaves, and in the middle the empty plinth with six sides, which has carried no figure since 2020; on its top lies the broken mortar. Its curb is painted red, worn where tyres touch it. Seven coin telescopes stand on the low wall; `SCOPES` says where, which way they look, and where somebody stands who looks through one. The wall carries a black pipe that keeps people from sitting on it, and in the north-west a fence of wire. Lines, zebra and words on the road are nets of small pieces of paint, some of them gone; from afar they are three times as wide and a third as strong, so that they do not flicker.

Before the door two hollow posts and two walls with a square opening close the terrace to both sides, so one reaches the round terrace only from the south; whoever comes from the car park goes up both flights straight to the door. In the middle of both flights stands a double handrail on single posts, on the line which the open map draws: people keep 60 cm to its side. The nosings of the steps are of red cement with a dark strip against slipping. Under the stairs, over a clipped hedge, hangs the long bronze plate of 1995 or so with the name of the tower; its text is not known to us, so rows of small raised bars stand for it.

Behind the walls beside the door grow two shrubs higher than the roof of the gallery (scan: 6.1 and 6.4 m); their leaves are drawn half as large again and are half as many, because nobody comes close to them. On the west post and in the west bed stand two old rosettes, one on a stem of two and a half metres.

Not built because it could not be confirmed or is gone in the scan of 2023: the kiosk, the toilet box, the letters on the rim of the island.

People may use the benches: `BENCHES` in `places.js` with `seats()`; the hips are 17 cm before the back, the wood 45.5 cm above the ground.

Every thing of the park and the car park has two forms (`forms.js`): a plain one of a few triangles that is there from the first moment, and a fine one that takes its place when one can see its leaves and slats. Where a metre covers 10 to 26 pixels the forms change over, each kind at its own number, for leaves on the ground at 66, for grass at 100. So nothing vanishes as one comes nearer, and a visitor far away pays for 5,440 and 4,056 triangles, not for 223,000 and 204,000.

`tools/hilltest.mjs` checks that no outline crosses itself, that no slit is open between two pieces of the ground, that no wall and no thing stands in the way of ten ways people take, that these ways can be walked without a jump, that thirteen places lie as high as measured, that one can stand at every telescope, that every thing stands on its ground and in no other, that park and car park are built the same twice, that the ring under the tower's collar touches every flute (it once sat half a flute off, and one looked into the shaft), and that no other window style reaches the number of the painted passage.

`tools/hilltest.mjs` builds all this through the catalogue `regions/north-beach/famous.js`, as the city does. For a while it built `round.js` by itself and could not notice that the catalogue never opened the car park. It looks from 32 distances and says so when something of the far version is missing at one of them; it also says so when a wall that stops people ends higher than what stands there.

What `tools/landmark.mjs` says about the two parts (31 December): the near and the far version of the park differ in 7, 8 and 27 % of their outlines (from the east, the north, above), those of the car park in 17, 23 and 20 %; it allows 4 %. In our view it counts every piece of the near version at once, also leaves, blades of grass and thin rails that are not yet drawn at the distance where the versions change; the figures stand here as the tool gives them.

## The church on Washington Square

Saints Peter and Paul (`regions/north-beach/peter-paul.js`, its plan in `peter-paul-plan.js`) comes from the laser scan of 2023: every outline and height was read from half a million points, seen from above and from the sides, and the order of its ornament from photographs that were only looked at. From above 77 % of all spots lie within 15 cm of the scan and 89 % within half a metre; the rest are edges and the small turrets.

The old model stood 1.8 m too far west and had a steep roof of slate, five metres higher than the flat one that is really there. The new one has a flat nave behind a low parapet, the gable of the front with its buttress behind it, and two towers whose foot, belfry, gallery, lantern and spire end where the scan ends.

Both versions come from the same lines: the far one has 15,729 triangles (the old model had 13,342), the near one 195,000 and is opened only from about 230 m on. `tools/landmark.mjs` says WRONG for the far one because it allows 6,000; the lead allowed 20,013 for this church, half as many again as the old model had.

Its stone is cut in blocks: the shared material reads from a style's `more` whether the joints of a course are broken, how much the blocks differ in tone, how deep the joints lie, how strong the rain streaks are, and four ledges from which they start (`landmarks/material.js`, kind `stone`). A plain stone has zeros there and looks as before. Metal can mirror in its own colour the same way (`ppGold`: gold leaf).

The clock on the west tower goes with the clock of the city. The line across the front is the first of Dante's Paradise, in letters with an edge that throws a shadow. The roofs behind the parapets are three records in `src/world/assets/roofs/famous.js`, so they are covered and furnished like any other roof.

Simpler than the real thing: the reliefs in the two round fields and over the side doors, and the four figures on their consoles (lion, angel, eagle, ox), which are plain bodies. The two notice boards beside the side doors are left out, because their text is not known to us.

## The branch library and the playground on Columbus Avenue

The North Beach Branch Library (`library.js`, `library-plan.js`) stands on the triangle between Columbus Avenue, Lombard and the closed end of Mason Street. Roof and height come from the scan, the walls from the open map; the height of its band of glass and the places of its two doors are guessed from photographs.

The ground of the playground behind it is laid by hand in `playground-plan.js`, traced over the public aerial picture: the closed end of Mason Street in concrete, beds along Columbus Avenue, lawn, sand and soft ground, the ring paths, the red beds, and one coat of green paint under all courts. A region may do so for any park or yard with the key `yards` (`regions/README.md`); it repaints the map of looks before anything is drawn and leaves courts and their lines on top.

The lines of all 1,093 courts of the city are part of the surface now (`src/world/streets.js`): they keep their width from close by and their right share of white from the air, instead of flickering.

## Still open

Not seen on a graphics card yet: the church at night and in rain, the car park, the two forms of park and car park as one walks towards them, the hilltop at night and in rain, and what they cost in milliseconds.

Hard edges between soft kinds of ground, in every park and back yard: where lawn meets soil, mulch or lawn of another tone, the map of looks (`src/world/ground/yards.card.js`) draws a sharp line along spots of 65 cm. The cure is written but not put in, because it touches every park and nobody has seen it on a graphics card.

The cure: where one soft kind meets the next, each stands in the other in small tufts, a hand's breadth on lawns and beds, a metre out on wild ground as today, so that from farther away one fades into the other. Paving, curbs and walls keep their edges. It replaces the line of `yardWild` and the first part of the line that calls it, up to its comment:

```glsl
bool yardSoft(uvec4 k) { return all(greaterThanEqual(k, uvec4(${SOFT}u))); }
bool yardWild(uvec4 k, int l) { return natural(l * 256 + int(k.x)) && natural(l * 256 + int(k.w)); } /* of four soft spots */
  if (yardSoft(k)) { bool wild = yardWild(k, l); float s = wild ? 0.8 : 8.0; vec2 v = u + wob * (wild ? 2.0 : 1.0) + (wild ? 3.0 : 2.6) * (vec2(vnoise(p * s + 5.0), vnoise(p * s + 47.0)) - 0.5); ivec2 j = ivec2(floor(v)); uvec4 n = yardFour(j, l); if (yardSoft(n) && (!wild || yardWild(n, l))) { u = v; i = j; k = n; wob = vec2(0); } }
```

Its pictures, left before and right after, for Alta Plaza, Dolores Park and two back yards: `.cache/hill/soft-edges-before-after.jpg`, drawn on the processor from the city's own maps; the lines once more: `.cache/hill/yard-new.txt`. Both lie only on the machine where they were made.

What it costs is an open question: two more noises and four to six more reads for every pixel of soft ground. It has to be measured on the card where lawn fills the picture, and looked at from the air in motion, because fine tufts could shimmer there.

On the playground castle and swings stand north of the tennis courts, where the city's data puts them, on soft ground laid for them, not in the sand farther west as in reality. The backstop of the softball field, the lines of two courts whose sport the map does not name, and the details on the roofs of pool house and clubhouse are missing. Volleyball courts have no net anywhere in the city.

The room for machines on the back roof of the church is a bare box; the film sees it for a moment at 10.0 s. It wants a door, a vent and a downpipe.

Small flaws of the hill: the bed along the terrace lies up to half a metre too high in the south-west, a jump in the ground east of the stairs, two small pieces of road paint in the car park that lie face down, the relief over the door is simpler than the real one (wings, flames, axes).
