# Traps

What cost time here, one line each, so nobody pays twice. Read it before you start. Correct a line when it turns out to be wrong. Defects the owner reported are in [defect-register.md](defect-register.md).

## Where things really are

The laser scan of 2023 is the truth for every place and size. Everything else is off by a known amount.

- City building outlines drift against the laser scan by up to 1.2 m, and the shift changes from quarter to quarter: 1.0 m east and 0.5 m south at Lombard, nothing east at Market. `tools/bake/outline-offset.mjs` has measured it; `mover()` in the same file gives the shift for an outline.
- The old curb map, lots and street centre lines share one frame: add 0.85 m west and 0.8 m north, plus a local rest of up to 0.5 m that `tools/bake/curb-offset.mjs` measures for each sheet.
- What people drew in OpenStreetMap lies 1.1 m west and 0.2 m north of the real curbs. The sets of `tools/data` are corrected, the raw files in `data/work/osm` are not.
- Aerial photographs lie 0.55 to 0.6 m too far west. Roof edges in them include the eave, 0.4 to 0.6 m beyond the wall.
- Street trees of the city's list are good to one or two metres. Signs of the city's list are only placed at the middle of a block or a crossing.
- The newer curb survey (`curblines`) covers Golden Gate Park and Mission Bay and nothing in the Presidio. At Mission Bay it also shows streets that are planned and not built, and the old lots there are out of date: houses and photographs decide.
- Along a wall seen at a grazing angle a photograph is only good to a metre.
- Paint looks more saturated in a photograph than it is. No cloth is darker than two or three percent.
- Tall buildings lean over the street by up to 10 m in aerial photographs. Where photograph and scan disagree, the scan is right.
- The scan's bare ground is guessed under houses, and beside a tall wall it is a ramp up to 4.6 m high. A wall is read from the top surface, not from the ground.
- Streets and steps drawn by hand in the map are 1 to 5 m off, and some streets on it were never built. Ask the scan before anything is drawn.
- `lidar('hero', …)` answers with its edge value outside the detailed area and says nothing.

## Ground

- Every border between two surfaces needs its own line in the triangulation, and the 1 m map beside it must agree. Otherwise the border becomes a saw.
- A lookup in a raster answers "nothing" outside its box. Clamping draws stripes to the horizon.
- Neighbours that share an outline use `dense(line, step)`; `resample` loses corners.
- Curbs, bed walls and stairs are set on the finished mesh, not on the height map.
- Curb pieces of the survey that already touch are joined first; only what is left over can be the mouth of an alley.
- An alley may not be wider than the room between the lots on both sides. Block-long parking records have to be cut into spaces.
- Concrete or asphalt: read it off the raw aerial photograph, relative to the streets around it, never from the street's class.
- **Hard outlines on soft ground come from a switch, not from the map.** Weeds on bare soil looked like camouflage because the material changed at a fixed share of cover (`streets.js`, `flag`); what grows thins out in tufts, and the light on it must not jump.
- Brush ground where no bush was planted is as dark as wet asphalt until `tools/bake/yards/bare.mjs` has run. `yards.mjs` starts it by itself at its end since the step was forgotten twice (the second time, on 27 December, it left only 353 m2 in three squares, but nobody knew that before looking): **a step that must follow another one belongs into that one, not into a note.** Only when bushes are to be planted anew: `yards.mjs … --plant`, then `trees.mjs`, `trees/bushes.mjs`, then `bare.mjs … --write` by hand.
- After a change of the street field, bake in this order: `photos.mjs near city`, `trees.mjs`, `city.mjs`, `sheet-ground.mjs all`, `seat.mjs`, `city.mjs` again.
- A plane fitted across a wall climbs the wall. Fit each side by itself.
- What lifts the ground beside something may never lift it above the edge it comes up to.
- A strip a few metres wide gets its edges from the lines beside it, never from the 1 m map: that one draws teeth.
- Soil beside leaves turns black in the shade, because leaves get five times the open sky of plain ground. Beds are lit as leaves as a whole.

## Houses

- Side walls are always built in full, also where a neighbour touches: neighbours differ in height and depth, and a missing wall shows from the next hill.
- A door that is not at the ground gets steps.
- Three levels of one house must agree in outline and colour. Random numbers that only the closest level uses come from a stream of their own, the shared stream is drawn in the same order at every level.

## Drawing

- Chrome on Windows turns WebGL into Direct3D. Writing with `bufferSubData` into a large buffer that is in use stops the picture for 30 to 90 ms. Use `pass()` in `src/engine/batch.js`: about 1 MB a frame.
- Textures of the vertex and the fragment stage count together, and 16 is the limit. Terrain and people use all 16.
- An array texture above about 1 GB fails without an error.
- Several small programs compile much faster than one huge one. One output per long shader, derivatives once at the top of `main()`. Never draw with a program before `compiled()` says it is ready.
- A `//` comment inside a statement on one line swallows the rest, in JavaScript and in shaders. The whole ground vanished that way. Use `/* */`.
- In shaders `cast` is reserved, `?:` does not work on structs, and names of shared functions must not come back as local variables.
- Never call `renderer.resetState()` or `state.reset()`. Raw buffer work begins with `gl.bindVertexArray(null)` and puts back what was bound.
- A change of level needs the same blend in the picture and in the shadow maps, or the shadow jumps.
- Nothing disappears before it is about two pixels tall on a screen of 1080 lines.
- More than 16 textures in one program shows as "VALIDATE_STATUS false" with an empty message, and whatever it draws is simply missing. `.cache/city/texunits.js` counts them.
- A chain of smaller pictures made from an odd size drops whole rows of small lights. Sizes should be powers of two, or each step has to look at three pixels where the size is odd.
- What is carried over from the last frame by direction must be looked up without this frame's jitter, or thin bright things shimmer.
- A shadow sampler may not read a render target nobody has drawn into yet: initialise it first.
- `THREE.AdditiveBlending` multiplies by alpha. Light that is added needs CustomBlending with One and One.
- One random factor for a whole colour, never one per channel: that makes pink and green concrete.
- Every n-th number of an evenly spread sequence stands in rows. Plants, tufts and stones that are chosen from such a list need a hash of their own.
- "Not a number" in simulated state never goes away by itself and makes things half invisible. State has to heal, and poses are checked before they are drawn.
- Seen from inside, the walls of a house are not drawn and only its window frames hang in the air. A test camera has to stand outside.
- Thin plants, wires and rails work better as geometry at least 0.84 pixels wide than as pictures.
- A whole-number sampler without a texture refuses the whole drawing. A camera at 'not a number' sees everything and stalls the page.

## Working here

- The page server answers unknown addresses with the city page, and it does not watch `tools/`, `data/`, `docs/` or `.cache/`.
- Times measured while other sessions bake or draw are worth nothing. Compare two versions back to back.
- The capture page does not draw by itself; ask it for frames (`sf.step(2, 1 / 60)`).
- Workers have no `document`, copy whole buffers when a part of them is posted, and cannot send back functions.
- A browser keeps the graphics memory of every page it ever showed. `shotd.mjs` starts a fresh one after six pages.
- Windows' free commit memory looks full although the page file still grows. `heavy.mjs` counts that growth.
- Leave other sessions' processes, browsers and files alone.
- Reload the test page after a bake has ended, never before: it keeps what it read.
- A count that looks bad may be a bad count. Look at five of the worst places before anything is repaired: 91 doorways came down to 37 once upright faces were left out.
- One big job that waits for memory must not hold up small ones: `heavy.mjs` lets them pass for 20 minutes.
- Jobs, test pages and helpers end when the app is closed. Look for half-written files afterwards.
- `echo` at the end of a background command hides that it failed. End with `exit $?`.
- **A bake with helpers counts what came back.** `yards.mjs all` said "115 sheets" and had left out 25, twice: a module it reads (`freeways/scan.mjs`) listens to every message in any worker thread and answered too, so the master counted two answers a sheet and stopped its helpers early. A helper starts only on a mark of its own in `workerData`, the master takes only answers that carry the job's name, and at the end it names the jobs that are missing and fails.
- **Who writes a file again carries over the columns it does not know.** `seat.mjs` wrote new heights into `trees.bin` and dropped the planes that cut the crowns; the partial tree step after it then kept planes only for its own sheets. Two checks would have told: the count of planes before and after, and `trees/check.mjs` after every step, not only after the last.
- **A gap in the data looks like a fault of the city.** Every street in the north of Treasure Island was taken for "never built", because the cut-out of the open map ended in the middle of the island. Before a rule takes something away for want of evidence, look at how far the evidence reaches (`tools/bake/ground/middles.mjs` walks along every street and names what lies on it).
- A shortest path search needs Float64Array for its distances: with Float32 the rounded sum is never quite smaller and the search goes round for ever.
- `segDist(px, pz, a, b)` in tools/bake/lib.mjs takes the two ends as points. Spread numbers give NaN without a word, and every comparison with it is false.
- The set `roads` of the data interface holds footways and steps as well (field `kind`). Whoever counts streets must leave them out.
- The open map often has a crossing twice, once as a line across the street and once per half beside an island: 992 of 10,833 painted crossings lay on another one. Compare direction and overlap before painting.
- What is drawn after the G-buffer (cables, lamps, glass, stars) must fade in the fog bank by itself: aerial() does it when FOGGY is defined, and the forward scene defines it for every material that is added to it.
- public/world/trees.bin was once replaced by a fresh run of trees.mjs without the last clearing, and 2,598 trees stood in houses again. Compare its number of trees with .cache/released/world/trees.bin before baking on it.
- Haze read from the darkest spots of an aerial photo must leave out open water: it is darker than any shade and has less red, so every hillside beside it came out red-brown (yards.mjs, `wet`).
- A mark in the surface buffer means one thing only. The landmarks gave GLASS to stone as well, to hand over their shade; when panes got a stronger mirror, all stone mirrored too. Check who else writes a flag before giving it a new meaning.
- The desk hands out `export default null` for region files that are not committed and whose role is not named in its command: name `region:<id>` when starting it for a new region folder.
- Two sheets that share a border agree in their height grids and still differ in everything derived from data near the border (walls, ramps, curbs). Measure the finished surface on both sides (`tools/bake/ground/hem.mjs`), not the input.
- Helper threads that all unpack or tidy the same cache folder trip over each other (EPERM, ENOENT). Give each its own folder and rename it when it is complete.
- Roadway triangles belong to the nearest middle line. Two shades or two materials next to each other therefore need a line of the plan between them, or a fade; otherwise the border runs along triangles.
- A threshold per pixel inside a loop over scattered shapes (footprints, leaves) cuts the shapes along the contour of the threshold, with teeth. Test at the middle of each shape, or fade.
- `sf.setView` starts the blending of frames anew. A picture taken right after it shows one raw, grainy frame: let the camera stand for 16 to 20 steps first.
- Noise that moves on by a fixed step per frame can stand still on a surface that moves at a matching speed. For people the step grows with the square of the frame number.
- `tools/commons.py` cuts file names to 60 characters, so pictures of one series can share a name and all but the first are skipped.
- `inBox(box, x, z, m)` in tools/bake/lib.mjs takes the margin inwards: +50 means 50 m inside. things.mjs passed +50 and +70 where it meant outside, so every thing within 50 m of a sheet's border was placed without knowing the crossings, stop lines, driveways and neighbouring curbs there. A thing that stands wrong near a border is a hint at the border, not at the thing: `WHY=x,z node tools/bake/things.mjs H3` says which line put it there.
- A line measured only at its points says nothing about what lies between them: a lot line of 100 m has two. Walk along it metre by metre.
- `cast`, `active`, `filter`, `common`, `half`, `sample`, `patch` and more are reserved words in GLSL. A shader with such a name fails to build, and everything it draws is gone without an error on the page: look at `sf.failed`.
- A material that has a sampler for whole numbers needs its stand-in texture before the real one is there (`freeHoles`), else its draw calls are dropped.
- Trimming lines at walls: a line with both ends at walls must be cut in the middle, not dropped. At the corner of a line two segments are equally near, and the endless line through one of them gives the wrong side.
- One far shape with too many boxes (`src/world/things/shapes.js`: limits by size) switches off every thing in the city, not only itself.
- A trial sheet beside an old neighbour looks wrong along their border. Judge a trial inside the sheet, or bake the neighbours as well.
- The test page does not reload after a file has changed: a picture without a reload shows the old state and looks like a fix that did nothing.
- One report of a wooden pole is enough for the list of overhead lines to believe in a whole street. Streets that were laid out anew are named in `BURIED` in `tools/bake/things.mjs`.
- Ground is judged from above, beside the aerial picture, at one glance for six places: that showed in ten minutes what weeks of views at eye level had not (lawns lush where the fairway is straw, asphalt on a beach, a concrete slab in a park road).
- One colour for all lawns makes a city look like a golf brochure. The infrared picture knows how dry each one is: 0.65 is watered, 0.3 is straw.
- The laser takes a closed thicket for smooth ground and a mown lawn for smooth ground too. Neither height nor smoothness alone tells them apart: ask what surrounds the patch.
- Gaps between two maps get the default surface, and the default was asphalt: the strip between the mapped beach and the mapped bluff lay cracked and grey under the cliffs. Where two outlines do not meet, the colour of the picture decides.
- Is a small bridge concrete or asphalt? The laser's brightness says concrete too often for short decks in haze. The road on both sides of it is the better witness.
- Reading a layer of a texture back from the graphics card (`.cache/fam/surfpic.mjs`) upsets the page: load it afresh before the next picture.
- Outlines without a height in the city's survey were building sites in 2010 and are never drawn. Whoever asks "does a house stand here already?" must skip them, or 173 newer buildings, a whole hospital among them, stay out of the city. Found by comparing the open map with the houses by covered area, not by centres.
- Houses found later go to the end of the files or take the number of a house that made way (`late`, `instead` in `houses/stock.mjs`): residents, shops and addresses know houses by their numbers.
- `city.mjs` writes `addresses.bin` into `public/world` even when `HOMES` sends the houses elsewhere.
- A heightfield cliff looks like a heap of sand. Rocks one and a half times as large as the gaps between them, sunk by two thirds, make a broken face of it; small ones look like a dry stone wall.
- A park on top of a garage and the crown of a wide tree both look like a building to the laser. Before a found house is kept, look at the share of green on its roof in the infrared picture (`.cache/fam/lategreen.mjs`): roofs are never green all over.
- Where a street bridge begins, the ground falls away below the road. That step is an abutment, not a wall across the street: `tools/bake/ground/ends.mjs` lowers every such wall below the deck.
- The ground of a wood is neither a lawn nor a flower bed. The photo shows only the tops of the trees, the laser finds too few points between them: what lies below is litter, ivy and thin grass by rule (`below()` in `tools/bake/yards/wild.mjs`).
- Plants chosen by one noise in bands (0 to 0.4 ivy, to 0.54 periwinkle, to 0.63 nasturtium) draw a rim of the middle kind around every patch. Give the rare kind a noise of its own.
- `Geo.cbox(x, y, z, w, h, d)` takes the middle of a box, not its foot. Posts given their foot there stand half in the ground and end half way up; use `box(x0, y0, z0, x1, y1, z1)` for whatever stands on something.
- There are 192 sunlight maps for landmarks. The page only complains ("no more numbers for the sunlight maps") once a visitor has come by enough of them, so count the entries of all `famous.js` when a region adds many. What lies flat takes `flat: true`, what is smaller than 5 m takes none by itself.
- A landmark that winds through the city (a railway) needs `along` and `wide`: measured to its circle, everybody within it stands "beside" it, and it takes one of the fourteen places for near versions from a house across the street.
- When the meaning of a look changes (floors of woods became natural ground), rules that read it reach further. Run them again over the whole city as a trial (`.cache/fam/trailpatch.mjs`): 75 flights of steps in woods were still concrete.
- Sheets N7, K12 and L12 have land but no detailed ground. Whatever is laid along a line from the open map must end where the ground ends, or it hangs over the coarse terrain.
- A basin or a ledge cut into a slope shows its bare back wall. Rocks have to be piled up to the top of the cut, not to the level of the water.
- Lawns, wild grass and ivy on the ground are written with the leaf flag (`metal` 0.5). A rule meant for leaves (short shadow offset, light shining through) also reaches every hillside: ask for `many` below 0.25 or from 1 up. Fine stripes on slopes in low sun were ground shading itself.
- A trial value put into a uniform that is set anew every frame (`uShOn`) changes nothing, and the trial then clears the wrong suspect. Read the value back after a frame before believing a comparison.
- `sf.step` with large steps runs the traffic far ahead of what a visitor ever sees and can lock a crossing for good. Judge jams with `tools/life/driving.mjs` at normal steps; for a picture take the minute from the timetable (`Driving.jump`), not from fast forward.
- A curved nose made of flat quads shows every joint in a 4K picture. Give the shell its own points through a smooth curve and normals averaged over the joints; `Geo.quad` always shades flat, `Geo.v` with `Geo.t` does not.
- Check which way a closing face looks (`Geo.quad` goes round against the clock seen from outside). The trains' roofs had a hole behind the nose for a day because it faced down.
- The test page of `tools/desk.mjs` shows files of roles that are not in its list as they were committed. "My change does nothing" is then no error in the change: add the owner's role to the list and start it again.
- `page.screenshot` of Playwright sometimes shows the canvas black. Copy the canvas inside a `requestAnimationFrame` callback instead (`tools/insidetest.mjs`).
- A test on paper only finds what it asks for. The matches passed for hours while every ball left the ankles, because the test looked at speeds and gaps but not at where racket, hands and foot are when the ball leaves.
- `hash(a, …)` that starts with `seed ^ a` and then mixes in `a` cancels it: all playgrounds got one colour and one arrangement.
- `addUpdateRange` of a data texture may not reach over the end of a row: three.js sends each range as one line, and the graphics card refuses more ("invalid unpack params combination"). Add one range for every row. The check of `tools/live.mjs publish` finds it.
- A light that reaches a little past the edge of the lit side (soft cloth, skin, eyes) needs the shadow asked just as far. The shader asked only where the surface faces the sun and took the rest as lit: everybody in the shade wore a thin bright seam (`back` in `src/engine/renderer.js`).
- Two parts can pass every test on their own and still misunderstand each other. The dogs' behaviour called the old movement `was` and its phase `from`, the drawing the other way round, so every dog froze after its first change of gait. Look at the finished thing in motion before believing the numbers.
- What a bake declares as its memory (`--gb`) decides how long it waits behind others. `node --import ./.cache/fam/peak.mjs` prints what it really needed: things 2.8 GB instead of 10, clearing trees 10.7.
- **Never judge sharpness by the script.** On 27 December the page went soft (55 % resolution) seconds after opening and stayed so: `src/app/pacer.js` asked whether the script fits into a frame before it raised the resolution, and the new residents had made the script slower. Resolution follows the graphics card's usual frame alone; a busy script only gets more time. After every change that adds work per frame look at `sf.engine.scale` in the first minute (`tools/navtest.mjs` prints it as `scale`: it must say 1).
- **A budget only holds if the work can pause.** `Distant.sample(2)` meant two milliseconds, but one pose of somebody on a lawn took forty. Work that is given a budget must yield inside its longest step, not only between steps.
- **The frame blending can make the flicker it is there to remove.** It pulls the picture so far into the range of what the neighbouring dots show now. Bars exactly one dot apart are all bar in one frame and all gap in the next, so the pull itself makes the picture jump (an iron gate forty metres away). `src/engine/renderer.js` (pTAA) now remembers in the sign of alpha that a spot is being pulled to and fro. When `tools/flicker.mjs` finds a spot that nothing explains, read the incoming and the blended value of single dots over six frames before looking for the fault in the model.
- **In a soft shadow or a soft reflection every look has to be moved a little.** One single look that always goes to the same place keeps the cells of the map visible as squares, however many others are moved (leaf shadows of street lamps on car doors).
- **Green paint is a lawn to the infrared picture.** Acrylic coatings throw back as much infrared light as leaves, so grass and ivy grew between the tennis courts of Golden Gate Park. Only the share of blue gives paint away: 0.28 and more of its light, a lawn has 0.20 to 0.25. `tools/bake/yards/cages.mjs` measures on each side of a court how far its paint goes and puts the fence there. Look at a new kind of ground from above and beside the aerial picture before the whole city is baked.
- **A number on a vehicle needs a free channel all the way.** The streetcars used all three parts of their tint for the paint, so the fleet number never reached the shader and every car read 1050, while the panel was right. Compare what a thing shows with what its panel says.
