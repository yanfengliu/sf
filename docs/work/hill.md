# Coit Tower and Pioneer Park

The top of Telegraph Hill is where the film begins and one of the best known places of the city. This page says what is really there, how it was measured, how it is built here, and what is still open.

## What is there

The tower stands on a low square base with four inset corners; to the east, south and west the base swells into a round front with four fluted columns and tall steel windows between them, to the north stand the entrance block with its portal, the phoenix in high relief above it and two blocks beside it. A terrace of concrete with a low wall runs round it. South of it lie a paved plaza, three broad shallow steps, a lawn between walls of rubble stone, and a round place; paths lead round both sides. North of it two flights of steps go down to the round car park with its island, a low wall with coin telescopes and rows of seats that look to the bay.

Sources: the laser scan of the city (points, not pictures), the open map, the city's table of footprints, the file of the National Register of Historic Places (07001468, with its floor plan and the changes of 2018), and photographs on Wikimedia Commons, looked at only.

## Where it lies and how high it is

The middle of the tower is at x 1207.04, z -104.59; its entrance looks 14.86 degrees west of north. The older numbers in the page were 1.1 m off.

All outlines are in `src/world/assets/hill/plan.js`, in the axes of the tower: a to its east side, b to its entrance, metres from its middle, heights above the sea. Paved ground follows the scan to 5 cm.

The tower is 52 m high above its terrace (top 143.2 to 143.3, terrace 91.15), not 64 m. The usual 210 feet fit no ground near it; the National Register gives 182 feet, which is the height above the foot of the entrance stairs.

Four checks say so. The highest laser points form a closed level ring all round with a floor seven metres inside it, so the scan was not cut off. The same scan puts the tip of the Transamerica Pyramid 260 m above its street, which is right. The city's own table of footprints, from another survey, gives 51.3 m. The 32 feet from the lantern level to the top and the 32 feet of the base are found in the scan as well.

## How it is built

`plan.js` holds the outlines and heights, `ground.js` the areas, walls and steps that the region lays (`regions/north-beach/ground.js`). The page grows them like every other square; they cost nothing of their own.

The brown patches with sharp edges came from the map of yards: it is read out of the photograph from the air, where the shadow of the tower and the crowns of the trees look like bare soil. On the hilltop every look is laid by hand, so the map no longer decides there.

`tools/hilltest.mjs` checks that no outline crosses itself, that no wall stands in the way of nine ways people take, that these ways can be walked without a jump, and that nine places lie as high as measured.
