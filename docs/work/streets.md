# Streets, sidewalks and lawns

What one walks and drives on, by rule for the whole city. Files: src/world/streets.js (the ground's shader), src/world/surfaces.js (the twelve fine textures, drawn when the page opens), src/world/ground/road.js, walk.js, lawn.js, turf.js, masonry.js (curbs, walls, stairs), flat.js (what lies on the street), grow.js (the shape of the ground).

## How it is made

Nothing of this is downloaded: the textures are computed when the page opens, everything larger than a metre is computed in the shader from the place itself. So nothing repeats from the air and the city does not grow.

Every spot of a street knows four things: metres across the street, metres along it, metres to the curb, and how near the next junction is. Cracks, seams, wheel tracks and oil follow these, not the map. Where no street is known (parking lots, yards) the same rules follow the map.

Asphalt (road.js): stones of 3 to 12 mm in black binder that one sees up to about three metres and that turn into one even grey beyond. Wheel tracks are darker and smoother, the crown is lighter, oil lies between the tracks, most of it before stop lines and in parking bays. Three kinds of lines: cracks across the street about every five metres, the seam the paver leaves between two lanes, cracks in the wheel tracks. Whole blocks have been sealed with tar, others never. Tar lies above the road, dust lies in open cracks, silt lies in the gutter.

How dark it is: dry asphalt should reflect .10 to .12 in the mean. The tone of a street (76 to 226 in the facts) counts only by about half, or one street is black and the next one white in full sun. streets.js and the asphalt one sees from afar (city.js) use the same formula; whoever changes one must change the other, or a border shows about where the ground is drawn finely.

What wears a street wears it lengthwise: soft spots on asphalt are drawn out along the lane. Round ones look like smoke. How far the next junction is stands in the fourth number of the vertex: 1 in the junction, 0 from 24 m before it (grow.js, inJ). The oil before the crossing is made of it. On the sheet of Hyde and Lombard, which was built first, that number still has its old meaning.

Paint (streets.js, branch PAINT): the outline of a line stays straight and sharp for as long as anything is left of it. It wears through inside: bars of a crosswalk where the two tracks of wheels run (flat.js gives each bar its distance to the nearer track), lines across the lanes at each track. Lines ground off years ago leave a pale strip with a rough edge (PAINT.WORN).

Cracks are open from a hair to 12 mm and change within a stride. Tar lies over some of them as a dull band of 2 to 9 cm that tyres have rubbed away in places, so the crack shows again. Inside a junction there are few: it is paved in one go. A line of even width looks drawn with a pen.

Concrete roadways are 4.9 % of the length of all streets in our facts. They have joints instead of cracks.

Repairs (flat.js, end of the street's branch in streets.js): each has an age, a saw cut that is sealed in two of three, and a surface that has settled a little. Each lies at a height of its own, or two that overlap flicker. Two of three manholes show the ring that was dug out round them.

Sidewalks (walk.js): squares of 0.91 m with tooled edges, every seventh joint is an expansion joint with dirt or moss. Squares poured together are all but alike: neighbours differ by about 3 parts in a hundred, rarely by more than 10; fields before different houses differ by up to a fifth; about one square in twenty was poured anew and is a sixth paler. More than that looks like a checkerboard. Dirt is drawn over the squares without regard to the joints. Gum is rare, dark and about 2 cm wide. Cracks end at the joint, for the next square is another piece: only every second square in a broken stretch shows its part, so that no crack closes to a ring.

Round the pit of a tree the sidewalk is brown from wet leaves, and leaves lie on it. The piece of ground that carries the pit (flat.js, M.SOIL 2) reaches a metre farther than the pit; there the shader draws the sidewalk once more, with the stain. So its squares must run like those below it: the piece takes its direction from the triangle under it. Of trees closer than 2.9 m only one has a stain, because two such pieces would lie in each other.

Driveways (M.DRIVE 0) have two grey paths of tyres and oil between them, aprons (M.DRIVE 1) black streaks across the sidewalk.

Curbs (masonry.js): face, nose and top are told apart by the fourth number of the vertex. Paint flakes off at the nose first and where tyres rub. In the old city some streets have granite curbs in shorter pieces. The grain follows one measure from the gutter up the face, round the nose and back to the sidewalk; where that measure stands still the grain hangs in pleats. Tyres leave their black only here and there.

Brick (streets.js, branch paver): the crooked street. Bricks differ by how long they were burnt, joints are 3 to 5 mm wide and filled with sand or dirt, corners are chipped here and there, moss grows near the edges.

Lawns (lawn.js, turf.js): the floor of the lawn has height of its own, blades stand on it. Mower lanes, clumps, worn places that show rough earth, straw, clover and leaves. Somebody walking sees blades up to 22 m, as before. In a recording (engine.finer above 1) they reach 96 m; the stage draws about one million triangles in all in the film's view of Steiner Street then: seen as flat as the film sees it, a few blades to a square metre hide the ground between them, and that is what makes a lawn of a green plane. At the edge, where no mower reaches, they are longer and hang over the pavement. Nothing grows on the tops of retaining walls (slabs() in outlines.js lists them with the driveways and paths).

## Traps

The pass that lights leaves (renderer.js, uCrown.x) takes 0.028 from the colour of every pixel marked as leaf. A lawn is so dark that it lost three quarters of its blue and came out yellow-green. leafed() in lawn.js gives it back. Whoever changes uCrown must look at a lawn.

The ground's program uses all sixteen pictures a program may have. A new one needs another to go.

CONCRETE in surfaces.js is also used by walls, curbs, decks and furniture. Its average must stay the same, or all of them change.

Weeds on a lawn must not grow longer with distance to make up for their smaller number: seen on a slope they become sticks.

A corner of a sidewalk asks two streets for its height. Only the one on the same side of the ground counts, or the sidewalk folds into a wedge.

The driver copies a function to every place where it is called. Chance numbers come from the picture tNoise (chanced() in road.js), not from hash22(), for that reason. How long the shader takes to build: see still-weak.md.

## What it costs

Live at 2560x1440 on this computer, the ground of commit 8a4c15f against the one before it, medians of five on 1 January 2027: road from standing height 3.14 against 2.86 ms, sidewalk 3.16 against 2.88 ms, Alamo Square 2.03 against 2.00 ms, a street from above 2.46 against 2.35 ms. The limit is 0.3 ms more than before. So road and sidewalk have nothing left to spend: what comes next takes the place of something else or is switched on by engine.finer above 1.

What came later the same evening (bars, wear along the lane, cracks of changing width, longer blades at the edge) adds one look into the noise picture on plain asphalt and two on the sidewalk. It has not been measured.

Measure in a turn of its own (node tools/heavy.mjs gpu): sf.bench(80) on the stage page, five times, old and new in the same turn. Beside other pages the same view took between 5 and 17 ms, which says nothing.

## How to look at it

/stage.html?asset=../ground/stage&bare&still=1 shows the ground alone, without houses, trees and people. It opens in a quarter of the time and needs a third of the memory of the city.
