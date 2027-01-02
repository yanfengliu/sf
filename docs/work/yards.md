# Yards: washing, steam, and what stands behind the houses

Code: `src/world/assets/yards.js` and `src/world/assets/yards/`. Data: `public/world/yards.bin` (not in Git, under 3 MB). Test without a browser: `node tools/yardtest.mjs`. Test pages: `/stage.html?asset=yards` (the film's yard between plain walls), `&steam`, `&things` (all kinds side by side), `&things=back_stairs` (one of them).

## How it gets into the city

`src/world/later.js` opens the part `washing` after the first picture: `new Yards(engine)`, `open(url, { soft, ground, roofs, now })`, then `update(hour, day, eye)` before every picture. Steam and the things in the yards are opened by `Yards` itself. `soft` means that somebody is looking around already: everything is built in small bites. A page without the file, or with one of another version (`VERSION` in `play.js`), draws no washing and says so in the console; the steam of the roofs and the things in the film's yard come all the same.

For a film: `sf.yards.missing()`. It needs no tick: it puts up washing, steam and things for where the camera stands now and answers how many lines are still missing, 0 when all is there (`app/film/clock.js` asks it before every picture). For a still picture: `await sf.yards.settle(hour, day, eye)`. If the camera leaps by more than 60 m, `update` puts everything up at once by itself.

The renderer calls washing and steam while it draws. An error there must not cost the picture (`guard.js`): it is told, that part is cleared and begins anew with the next picture, and after the third time it stays away. Washing, steam and the things in the yards stand each behind a guard of their own, so what goes wrong with one leaves the others as they are.

## Washing

Every picture is a function of the city's clock alone. The cloth was moved beforehand by a solver on the processor (`weave.js`, `wind.js`, `bake.mjs`): 17 pieces of 14 kinds (`cuts.js`; `towel2` is a towel that somebody has pegged another way), each through a loop of 24 seconds. The same solver hangs the nets and lays the cloths inside the flat of the film (`tools/bake/interiors/cloth/`, see `interiors.md`). What is kept of a piece is its mean, a few dozen shapes and the share of each shape in every picture. The page adds them up on the card (`pose.js`), for this picture and the one before, and the surface between the spots is a smooth curve (`draw.js`). So motion vectors are right at any speed, backwards too.

- A line: `{ a, b, start, pull, load }` in `hang.js`. `a` and `b` are the pins of the wheels, `start` the second of the loop at the clock's zero, `pull` the tension in newtons, `load` a list of pieces. `strung(s, list)` puts pieces side by side. `FIRST` holds the five lines of the film, everything else comes from the list of places and a seed (`basket`).
- A piece: `[name, metres along the rope, look(tone, { more, third, print, pitch, sheer, weave, size, wet }), seconds ahead]`. The last number lets one piece hang at another second of the loop. `kid()` is the same cut at 0.6 of its size. Prints are numbered in `draw.js`; small flowers (4) with a `third` colour have leaves of that colour and look faded.
- Cotton from the line (`weave` 0) has small soft wrinkles in all directions and next to no flat faces. What is wider than 1.25 m has the marks of folding as well, eight by six fields, faint and here and there gone. In stroking light and in the shade these are what one sees of a plain sheet. A print of flowers with a third colour has faded: the cloth shows through it, the leaves have that colour.
- The cloth draws the light that comes through it by itself, as light of its own, warm where it is the sun's. For that its shader needs the engine's maps of the sun's shade (`engine.shadows.uniforms`). They had been left out from the start: the sun shone through sheets that hang in the shade of a house, as bright streaks down the folds that turn away from it, and the ropes threw a shade there too. `yardtest` now compares what a shader names with what it is handed.
- The rope (`rope.js`) sags under the weight of what hangs on it, sways, and is drawn out again as the wind lifts the cloth. Wheels hang from a wall, a rail (`HELD`) or a limb (`HELD.TREE` + its radius).
- Nothing waits for a camera: the lines hang in the breeze of an ordinary afternoon (`wind.js`, 0.1 to 1.2 m/s, gusts of a few seconds, the direction wanders), and every second of the loop has to look right. `yardtest` looks at all of them: nothing stands out like a board, goes through itself or through its neighbour on the rope.
- How it is pegged makes the folds: `n` in `cuts.js` is a list of `[share of the cloth, share of the rope]`, uneven as people do it, with 5 to 13 % more cloth than rope. The large sheet has only 2.0 to 3.4 % more between two pegs and a stiffer cotton (`percale` in `weave.js`): with 3 to 12 % it hung so deep between them that the folds ran from every peg to the hem like stripes, now they fan out, die away below the sag and leave a few broad waves. A peg holds the spot under its jaws and the two beside it, in both layers of what has two; with one spot alone the threads there shook and were drawn out. The halves of a sheet that is laid over the rope are kept as far apart as the rope is thick for a hand's breadth below it (`Over` in `bake.mjs`): at its ends they had gone through each other.
- `weave.js`: threads in both directions held at their length (0.04 to 0.16 % longer on average, one in a thousand 1 to 3 %, the longest 1.2 to 3.5 %, in the shirt 5 %), shear, bending, air that pushes with the square of its speed and is carried along, layers that keep 11 mm apart. 24 to 96 small steps for each 1/48 s, for each piece as many as it needs (`PLAN` in `bake.mjs`): with fewer the cloth trembles at its pegs and its threads grow long. Cloth whose layers lie closer together than its threads are apart (nets, an apron) has a `skin` instead: a spot stays on the side of the other layer where it was, and no fold gets narrower than a fold can be (`turns`).
- Washing is out by day on some of the lines (`out()`), never on all, and at night most ropes are bare.
- The cloth of all pieces that hang near the camera lies in one table (`pose.js`), handed out in stretches of rows (`rows.js`). Free stretches that touch become one; if there is room but no stretch wide enough, everybody moves together. A line hangs whole or not at all: the nearest lines that fit are chosen (`choose()` in `yards.js`), so its pegs always hold their own pieces. The fullest place of the city takes 991 of 1536 rows.
- A sheet that is laid over the rope leaves it on both sides the way it hangs or flies (`leans()` in `draw.js`), and its pegs lean with it. The rows of the mesh lie closer where it goes round the rope (`BEND`), or the rope would look out between two of them.
- Pictures from very near (`engine/macro.js`): the maps of the shade that belong to them get the very mesh one sees, and the cloth stands back in them only by what the slope of the light needs (a sheet over the rope by as much as everywhere: its two halves touch, and light would come through in spots). So the shade of pegs, hems and folds is sharp to 2 mm instead of 11.
- What it costs: grades 1 to 3 of all pieces go in one call. The two finest have a buffer of their own for each kind of piece, woven a few rows with every picture once somebody comes that near (`finest()`): grade 0, three by three parts to a cell, and the closest, five by six, for whoever stands right before it (`CLOSE`), because there one would see that a stripe runs round a fold in short straight lines. A piece far away uses fewer shapes. A quiet line outside the picture is not worked out at all.

New places: `node tools/heavy.mjs bake --gb 6 --as things -- node src/world/assets/yards/place.mjs`, half a minute. New cloth: `node src/world/assets/yards/bake.mjs`, some minutes. Both keep the other lists in the file. If the houses have changed since the walls were last worked out, the first run takes a quarter of an hour; `SF_STALE=1` takes the walls that are there.

## Steam and smoke

`steam.js` draws, `plume.js` says where the steam of a source is at a second of the clock, how wide and how dense. A plume is a bent tube of 14 nodes; the shader walks through it, so there are no cards that could be seen from the side, and the camera may fly through it. Light: sun with its shade, sky, street lamps, and the small lamps of `engine/lamps.small.js` (signs, awnings, show windows, lanterns): before a light wall in the evening it is they that make steam visible at all. Half of what droplets turn aside goes on so nearly straight that it still shows what lies behind, so a wall behind steam loses its lines and does not turn dark; a thick cloud is as bright as white paint in the same light, and no brighter.

- A source: `{ at: [x, y, z], kind, seed }`, kind one of `flue`, `hood`, `vent`, `fan`, `manhole`, `laundry`, `bakery` (`KINDS`). Optional: `dir` (which way it blows out; what blows sideways comes out of a wall, and then the wind runs along that wall and never into it), `r` (radius of the mouth), `much`, `hours`, `always: true`.
- `sf.yards.steam.add(list)` and `.remove(list)`. The roofs need neither: whatever block lies in `sf.roofs.blocks` with a field `steam` brings its sources with it, and takes them away when it goes.
- 80 manholes downtown lie in the file (`sources.mjs`): only there the city has a steam network.
- Of the flues of houses one in four ever shows its steam (`SHOWS`), and those burn by turns: on a cool morning 13 to 15 of 100 at one time, at noon hardly any. Fans over kitchens work from half past ten in the morning to half past ten at night.
- Steam that comes out of a bare wall looks wrong. A source that says `box: 1` gets a louvred box on the wall by itself (`boxes()` in `things.js`).
- Where they are follows from the shops the city has (`fans.mjs`): only places that cook, wash or bake in its own data, kitchens, laundries and bakeries, many round Grant and Columbus Avenue, all along the film's way there, few elsewhere, none in high houses. The front of the house is built as in the page and read like a relief; the box hangs on bare flat wall over the sign and the awning of its own shop, beside the windows, with nothing in the way of the steam. New list: `node src/world/assets/yards/fans.mjs`, a quarter of a minute, then the same with `--put`.
- At most 56 plumes a picture, the nearest and largest, none beyond 420 m.

## What stands in the yards

`things.js`: kinds, how far each is seen and how many copies there are; the copies go to whatever is nearest, through a long lens to the nearest of what it looks at. What it looks at is asked of the ball that holds the whole model, not of its foot, and the copies go round again as soon as something can be seen that lay outside the cone for which they were handed out. Models are the street furniture's and those of `goods.js` and `stairs.js`, built by a helper. Heights are asked from the page's ground.

- `HOME`: the yard of the film behind the house at (-281, -70), by hand.
- All others by rule: `stuff.mjs` reads houses, fences, trees and ground of the old quarters and furnishes half of the yards, nearly all within 95 m of the film's. Who lives there decides what stands there: a family, somebody who gardens, somebody who sits outside, nobody who cares. A thing keeps clear of walls, stairs, paths, fences, plants and doors, does not stand within 5.5 m of one like it that belongs to a neighbour, and stands only where the ground is level enough for it (`sizes.js` has the room each needs).
- New list: `node tools/heavy.mjs bake --gb 5 --as things -- node src/world/assets/yards/stuff.mjs`, then the same with `--put`, which writes it into the file.
- The wooden back stairs (`stairs.js`) stand once, in the film's yard. `STAIRS` holds their measures; the place for a person on the top landing is written beside `HOME`.

## What the test holds

The wind comes back to where it began. No piece hangs on its neighbour, no spreader in the cloth, no two lines nearer than 1.2 m except in the film's yard. Pegs hold their cloth to 9 mm. In the gap of line A there are 0.60 m of air on both sides at the second of the film. The closest mesh lies less than half a millimetre beside the smooth cloth, and a sheet over the rope has no kink below it. Plumes bend no further than they are wide, and what blows out of a wall never goes back into it. No two things stand in each other, and none of the list stands in the film's yard.

The page's own bookkeeping is tested without a graphics card: 90 yards of the city one after the other with nothing lost, nothing in the wrong row and nothing thrown; a film that cuts to another yard; an error while a picture is drawn; a missing file; long lenses that see what they look at and search nothing else; and the error of far washing with fewer shapes, which is told at 0.8 to 2.1 times what it is.

The shaders are read by a small compiler (`glsl.mjs`): names nobody knows, an int where a float belongs, a uniform nobody gives. So a slip of the pen shows in the test and not after half an hour in the queue for the card. `checkMaterial(material)` takes any material `gMaterial()` makes, other parts of the city may use it as well.

The same compiler runs them on the processor (`run(text, { stage, defines, uniforms })`), and `page.mjs` puts up the lines with the page's own classes and a stand-in for the renderer: `const p = await page(); p.at(clock, seconds since the picture before); p.cloth(piece, i, j)` gives the place of a spot of cloth now and one picture ago, `p.gear('peg')` every corner of the pegs. So the test measures what is really drawn, to the last digit and without the card: motion vectors, cloth between the jaws of its pegs. Measure there first when something looks wrong in a picture.

## What it costs

Measured on the card alone at 1920 by 1080, every draw of this part timed by itself, the middle of 60 pictures; the processor on a machine that was busy with other things, so these are the most. Limits: 0.25 ms on the card where no line is near, 0.8 ms in a yard with three lines.

| Where | Card | Processor |
|---|---|---|
| Hyde and Lombard, no line in reach | 0.00 ms | 0.1 ms |
| Grant Avenue in the evening, no line near, 47 plumes | 0.21 ms | 1.9 ms |
| Over the roofs in the morning, 6 lines, 20 plumes | 0.15 ms | 1.2 ms |
| The yard with the most lines, 13 in the picture | 0.32 ms | 0.8 ms |
| The film's yard from the edge of the roof, 56 pieces | 0.74 ms | 1.2 ms |
| The same, half a metre before the sheets | 1.31 ms | 1.1 ms |

The last one is over the limit, and only the closest mesh makes it so (0.95 ms): somebody stands right before the cloth.

## Open

- White sheets that the sun only strokes show the coarse cells of the ordinary maps of the shade. The film has finer ones there (`crisp` in `films/minute/01-home.json`), a visitor does not.
- Two layers of one shirt or dress lie in each other in a twentieth to a sixth of their area. Nobody has seen it in a picture yet.
- The sticks of the lemon tree are straight and bare from half a metre.
- The tips of long shadows of the washing are dotted in the yard with the most lines.
- A fast lens needs many moments a picture: with eight a rope of two pixels stands there as eight lines side by side. The film's yard moves 4 to 40 pixels while the shutter is open (1920 wide).
- Steam does not come from open kitchen doors, only from fans, vents, hoods and flues.
