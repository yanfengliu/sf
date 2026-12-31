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

The things of the park are the second entry, `pioneer-park`: `places.js` says where they stand, `props.js` builds bench, bin, lamp, notice board, cup and pipe rails, `plants.js` the plants, `litter.js` leaves and bark, `park.js` puts them up with the shrubs, the railing of the deck, grass that the mower misses and crumbs that soften the edges of worn places. `level.js` works out the height of the ground from the same numbers as the page, so everything stands on it before the ground is loaded. 237,000 triangles near by, 2,600 from afar, nothing elsewhere.

Shrubs are lumpy mounds covered by two coats: broad dark sprays that hide the body, and small leaves on top with a few shoots that stand out of the outline. Leaves of a hand's length look like gold maple leaves in the low sun; half of that reads as a hedge.

Beds, the slope below the terrace and the boxes beside the lower stairs are planted by the names of their areas in `ground.js`: strap leaves with dry tips, agapanthus, low shrubs. What grows where follows a noise of the place, so the same plant forms groups.

The car park and the front are the third entry, `telegraph-hill`, in `round.js`. The island has a rim in two tiers of painted concrete with open joints every four feet, a low green railing, bushes with orange pincushion flowers, agaves, and in the middle the empty plinth with six sides, which has carried no figure since 2020; on its top lies the broken mortar. Its curb is painted red, worn where tyres touch it. Seven coin telescopes stand on the low wall; `SCOPES` says where, which way they look, and where somebody stands who looks through one. The wall carries a black pipe that keeps people from sitting on it, and in the north-west a fence of wire. Lines, zebra and words on the road are nets of small pieces of paint, some of them gone; from afar they are three times as wide and a third as strong, so that they do not flicker.

Before the door two hollow posts and two walls with a square opening close the terrace to both sides, so one reaches the round terrace only from the south; whoever comes from the car park goes up both flights straight to the door. In the middle of both flights stands a double handrail on single posts, on the line which the open map draws: people keep 60 cm to its side. The nosings of the steps are of red cement with a dark strip against slipping. Under the stairs, over a clipped hedge, hangs the long bronze plate of 1995 or so with the name of the tower; its text is not known to us, so rows of small raised bars stand for it.

Behind the walls beside the door grow two shrubs higher than the roof of the gallery (scan: 6.1 and 6.4 m); their leaves are drawn half as large again and are half as many, because nobody comes close to them. On the west post and in the west bed stand two old rosettes, one on a stem of two and a half metres.

Not built because it could not be confirmed or is gone in the scan of 2023: the kiosk, the toilet box, the letters on the rim of the island.

People may use the benches: `BENCHES` in `places.js` with `seats()`; the hips are 17 cm before the back, the wood 45.5 cm above the ground.

`tools/hilltest.mjs` checks that no outline crosses itself, that no slit is open between two pieces of the ground, that no wall and no thing stands in the way of ten ways people take, that these ways can be walked without a jump, that thirteen places lie as high as measured, that one can stand at every telescope, that every thing stands on its ground and in no other, that park and car park are built the same twice, that the ring under the tower's collar touches every flute (it once sat half a flute off, and one looked into the shaft), and that no other window style reaches the number of the painted passage.
