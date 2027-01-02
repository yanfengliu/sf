# Plants

Trees (src/world/assets/trees), gardens (src/world/assets/garden) and what lives on them.

## Small life

`src/world/assets/garden/small.js` holds the smallest things of the city: `const small = await open(sf)` once the page stands, then `small.update(dt, clock)` once a picture. Everything is worked out from the city's clock and a chance number.

Only what is named is fetched: `open(sf, 'garden')` brings flowers, leaves, dew on both, and bees, `'perch'` the parrots' branch by Coit Tower with its spider's thread, `'roost'` their poplar, `open(sf)` everything. When a film is over, `await close()` takes all of it out of the city and off the graphics card again (heads, leaves, dew, bees, branch and poplar top, well over 100 MB); who opens later gets new ones. `borrow(sf)` and `giveBack()` are the same for somebody who walks up to a flower, see below. A part that could not be fetched is forgotten and asked for again by the next. Whoever calls `open()` for a film that has been closed in the meantime gets an error: nobody would close again what it brings. `garden/small/part.js` has what the parts share: every part has `open(got)` and `leave()`.

### The branch the parrots sleep on

`trees/perch.js`, shape in `trees/perch/grow.js`, look in `trees/perch/skin.js`, built by `trees/perch/build.worker.js` beside the page. It grows out of the northern limb of the blue gum beside Coit Tower (number 48541 of trees.bin, kind `eucalyptus`, individual 2, foot at 1228.69, 89.88, -86). The corners of the limb stand as numbers in `grow.js`; if the tree is ever grown differently, `tools/smalltest.mjs` says so.

The foot of the branch is a collar: lines walk down the bark of the branch, round the hollow and out over the flat sides of the limb, take on the limb's own bark picture and dissolve. So there is no seam.

Everything is measured from ORIGIN and goes to the picture through matrices multiplied in JavaScript. With city coordinates 32 bits would let it tremble by 0.12 mm.

Bark, lichen, buds and leaves are worked out in the pixel shader in millimetres. What is finer than a pixel is left out. The height of the bark also moves the corners of the mesh, so its outline is rough as well.

`perch.seat(s, clock)` says where a bird sits: `{ at, along, up, radius }`, `at` is the top of the bark, `s` the distance along the branch, `SEATS` the smooth stretch. `perch.birds([{ s, kg, come, leave }])` lets the branch give way under them and swing back after the leap.

The limb sways in `trees/shaders.js`; `garden/small/air.js` works out the same wind in JavaScript, line for line. Whoever changes one has to change the other.

Three levels: under 3 m about 300,000 triangles, to 45 m 14,000, to 280 m 4,000.

From the broken twig `rise` to the main stem hangs a spider's thread, 25 cm long, with two drops of dew (`trees/perch/thread.js`). Its ends ride on the bark (`perch.carried()`), between them it hangs 13 mm deep and swings a little by itself. The thread is eleven thousandths of a millimetre thick, far less than a pixel: it is drawn three pixels wide with the share of them it covers, and lights up only where it stands across the way from the sun to the eye, as a real one does.

### The poplar top where the flock sleeps

`trees/roost.js`, shape in `trees/perch/poplar.js`, look in `trees/perch/bare.js`: the top of a Lombardy poplar in the park at the foot of Clay Street (2022, 621.5), 24 to 27 m up, seven branches that storms have bent out level, on a stem that comes out of the crown. The living tree below is one of the tree library; `roost.js` stands it up itself as long as the city's own list (`regions/embarcadero/trees.js`) has none in that place.

`roost.seats` are sixteen places for birds with the direction each one faces, `roost.seat(s, clock)` and `roost.birds([{ s, kg, come, leave }])` are the same as with the other branch. The first figure of `s` is the branch, the rest the metres along it: 11.477 is the seat of the hero of the film, 11.745 that of its mate. A bird that lands makes its branch dip 45 mm for a moment and 15 mm at rest; the others feel nothing.

`free()` in `poplar.js` keeps twigs away from the birds, from the lens that comes along z 622 from the west, and from the way a bird flies in from the south-east (`LANDING`). `tools/smalltest.mjs` checks all three, and that every seat is level within 12.5 degrees and smooth for 5 cm.

Where a branch leaves the stem the skins of both are pulled onto one rounded surface (`weld()`), so that there is no crease.

It is June, so the top is in full leaf. `trees/perch/crown.js` hangs about 8,100 leaves on the younger twigs, twenty numbers each; the card draws a leaf from these numbers (`poplarleaf.js`, `leaves.js`) and picks one of three meshes for each leaf by its own distance. A poplar's stalk is flat, so its leaves tremble across the wind before the twig moves at all. The leafy shoots grow in two goes: first the ones among which the places of the flock were chosen, then, once those are settled, the rest that closes the crown (`crowned()` in `poplar.js`). Each leaf knows how deep it hangs among the others and is darker for it. Leaves keep out of the way of birds, of the lens along z 622, of a landing bird and of the two windows behind the hero in which the bridge and the clock tower stand (`LENS`); twigs that would stand bare in such a window are left out. `tools/smalltest.mjs` checks all of it.

`roost.more` are 27 more places for the flock, found by the same rules on every branch that is thick and level enough: many of them a hand's breadth apart, so that pairs can sit pressed together.

### What the two branches share

`trees/perch/levels.js` holds the three levels, the matrices without tremble and the dissolve between them. `trees/perch/swing.js` says how a branch gives way: one line for landing and one for leaving, both worked out from the second they happen, so any moment can be asked for in any order. The noise, the lichen and the slope from a height come from `skin.js` for both; whoever changes them has to look at both branches.

### Flower heads for a lens at a hand's breadth

`garden/small/blooms.js` puts a head of real petals in the place of a hydrangea's own head once the lens comes nearer than 85 cm (a long lens earlier), and the finest one from 20 cm. Each petal sits where `florets()` in `garden/hydrangea.js` puts the garden's petal, so the change is not seen. Shape in `small/petal.js` and `small/flower.js`, veins in `small/veins.js`: a net of cells in which sap flows to the foot, so thick veins split into thin ones. All of it is built beside the page.

A petal has soft furrows between its veins and a skin of domed cells 38 micrometres wide, each with a glint of its own. Its edge is one smooth line, the same for the petals near the lens and for the photographs the city's heads are made of (`outline()` in `garden/sheet.js`).

A petal the sun shines on from behind is written with the normal of its sunny side, turned at least 0.33 away from the eye, and the colour of the light that comes through. The light pass looks for things in the way of the sun a few millimetres off in the picture unless the normal says that the sun side is turned away, and would otherwise find the petal itself and leave it black.

`small.flower({ at, clear })` names a head: `frame(clock)` says where the wind has carried the place `at`. `clear` is the way of a camera; leaves and leafy shoots that stand within 10 cm of it are left out.

In the shadow pass a petal lies a seventh of a millimetre further in than in the picture. Otherwise its flat facets would shade each other where the sun grazes them.

`blooms.live(seat, clock)` is the spot of a petal as the wind, the neighbours and those who sit on it have moved it. The shader does the same in the piece called LIVE. Whoever changes one has to change the other.

### The hydrangeas of the whole city

`garden/hydrangea.js`: two of the three kinds of head are built of 122 and 138 separate flowers of four petals each with dark gaps between them, the third stays as the film knows it. On one bush stand young green heads, open ones, fading ones and old ones with brown rims, from under half to a little over the usual size, some of them hanging (`crowd()`). Each head has its own place between pink and purple (`ofHead()` in `garden/veg.js`). At the second level (4.5 to 15 m) a head shows the same flowers in the same places, one photograph each.

### Ivy on steep ground

The yards beside the crooked block are bare earth where they are steeper than about 29 degrees: 474 m² between Hyde and Leavenworth Street, 125 m² of it on the north side beside the steps, up to 50 degrees and 5 m high. `streets.js` paints them dark green, so from the road they were a black sheet with a sharp edge. `bank()` in `garden/bed.js` plants ivy on all of it: it takes a box, a height function, a function that says where something may grow, and the outlines of the houses, and works on a grid of 25 cm.

It measures the slope only between open spots, or every kerb would count as steep. Small ledges inside a slope belong to it, pieces under 4 m² are left alone. The ivy lies in cushions along the ground's normal, thins out over 2.5 m where the ground gets level, leaves gaps in which dead stems and dry leaves lie, hangs over the kerb below and climbs the foot of a house in uneven tongues up to 2 m high, single runners half a metre ahead of them.

New on the plants' sheet are two single leaves of ivy, `il0` old and `il1` young, last in the list so that nothing else moves. `ivyRun` in `garden/plants.js` makes shoots of them: one that lies on something, one in an arc, one that stands up. They break the outline of the slope against the house behind it.

Planted by `src/world/dress.js` is the north side with its passages between the houses: 4,511 pieces on 203 m², 50 to 60 ms once. The whole block would be 10,838 pieces in about 100 ms; its south side has not been looked at yet. Eight more draw calls, shadows included, and on the page's own thread 0.04 ms a picture. The veins of the leaves are thin and hardly lighter than the leaf (`bake.js`, kind 6): light, straight ones made white stars of them three metres away. On the card, in full HD on the stage page with the other half of the machine busy: 0.1 to 0.3 ms from the road, up to 0.4 ms for somebody who stands in it, medians of 72 pictures each way scatter by as much. A carpet is 68 triangles near, 28 from 15 m and 8 from 50 m, a shoot about 170 up to 12 m, 26 from there on and 20 from 40 m.

### Leaves and stems near the lens

`garden/small/foliage.js` draws the leaves of the hydrangeas from about a metre on (a long lens earlier, never beyond 2.2 m), the same leaves in the same places as the garden's plain ones: `leaves()`, `pairs()` and `stemPaths()` in `garden/hydrangea.js` hand them out for both. Shape and veins in `small/leaf.js`: four sorts, each with teeth of unequal size and a picture that keeps the distance to the middle of the nearest vein, not the vein itself, so that a vein has a clean edge at any size. The veins (`veins()`) are a closed net and never cross: ten bows a side, each running into the next one, between them rungs that follow one another from the first corner of a field to the last, forks and shorter rungs in the wider fields, and one vein into every tooth. Between the strong ones the leaf bulges by about a millimetre. A stalk begins thinner than the stem and swells out of it; if it began at its full width, its cut end would stand round the stem like a ring.

A stem is one mesh for all of them (`ROD_V`, `ROD_F`): green at its end and wood further down, how far down is each shoot's own. It is thickened where a pair of leaves sits, with a fine ridge that joins the two stalks; on the older wood, where the leaves have gone, stand their scars with the ends of three vessels and a small bud above each. It ends in a bud of two folded leaves or goes on into the flower head. No shoot is quite straight: `bowed()` in `garden/hydrangea.js` lets it bow by up to a centimetre and change its direction at every pair; the garden's own leaves and stems and those near the lens take it from there. Stems are written as foliage: as a plain surface they would get only the little daylight that the shade of the picture leaves between so many things, and stand there black.

In the wind a leaf stays on its stem (`SWUNG`): its foot goes exactly where the stem goes, and only from there on it flutters by itself. The garden's plain leaves know nothing of their stems and part from them by up to a centimetre, which nobody sees from a metre away; there the near ones move as they do, and slide into their place on the last half metre.

The hand-over is one number for both sides: `nearer` in `garden/veg.js`. Up to there the garden leaves a pixel out, from there on `foliage.js` does, by the same noise, so the two share the pixels without a gap.

What is taken out of the garden's meshes (`away`) is decided in each pixel. Moving only some corners of a leaf out of the picture stretches it into a beam right across it.

`bend()` and `BEND` are the same lines in JavaScript and in the shader: where a spot of a leaf lies as the leaf hangs. Whoever changes one has to change the other.

With the sun behind a leaf the light that comes through is written as with the petals. Which of the two cases it is says the shape of the leaf, never its fine relief: else veins get black lines beside them.

### Dew

`garden/small/drops.js` says where the drops sit on a flower head: about 18,000 a head, from 0.07 to 2.8 mm across, more on petals that look at the sky, beside the veins and along the edges, one at the tip of some petals that hang down. `garden/small/dew.js` draws them on up to five heads within 90 cm.

What a drop looks like and what one sees in it stands in `garden/small/water.js`, for whatever it lies on or hangs from. Whoever wants drops says where they are (`drop()`), what colour is under them (`ground()`), where that ends (`covers()`), how much daylight falls there (`daylight()`) and how much comes through from the other side (`passed()`); petals, leaves and the spider's thread do.

`garden/small/leafdew.js` puts dew on the leaves: a drop at most teeth of the edge, as a hydrangea presses them out of itself at night, others in the furrows along the veins and small ones all over the upper side, 470 to 500 places a leaf (`leafBeads()`). Every leaf takes its own share of them: more where it lies flat and sees the sky. The drops use the very rows of numbers the leaves are drawn from, so they go wherever their leaf goes.

On three leaves out of four that hang down steeply enough one drop slides now and then, every 70 to 160 seconds: it gathers on the midrib, creeps down in three starts, takes up the drops in its way, joins the one at the tip, both hang there trembling for most of a second, and fall. Where it is follows from the second alone (`dropAt()`), so its trace is right in a blurred picture as well.

Nothing of a drop is painted. A pixel follows its ray to the skin of the water, by what the angle asks partly back into the street and partly into the drop, and there to the petal, which it sees larger than it is, or out again at the other side. The street is the height map of the city (`engine.afar`) with walls, windows and crowns, the neighbouring heads are balls, the rest is the sky. So the street stands upside down in a drop and the sun is a point in it.

The sunlight that a drop gathers on the petal is worked out once for sixteen heights of the sun by following 90,000 rays each (`glow()`), and laid under every drop as a small picture. Nothing about it is chosen by eye: no more light comes out than goes in, `tools/smalltest.mjs` counts it.

The colour of the petal under the water comes from `lamina()` in `blooms.js`, the same that draws the petal.

At half past seven in the morning all of it is there. From eight on the area of every drop shrinks by the same amount, so the small ones go first; at ten the last is gone. Between ten in the evening and five it grows again. No drop lies where a bee is to walk; they are gone half a second after it has landed and grow again when it has been away for some seconds.

### Bees

`small.bee({ seed, load, path, sit, from, to })` is a bee that does as it is told: `set(clock)` once a picture, `remove()` at the end. All its times are seconds of the city's clock (`sf.clock`), not of a film; before `from` and after `to` it is not there. `path(clock)` gives a place in the city, `sit: { at, normal, ahead, until }` a seat on a petal and the second it leaves. Before that second it drinks, turns, walks up the petal, washes its feelers and presses the pollen into its baskets.

`small.stage({ flower, bee, land })` calls one bee to the head nearest to a place (`small/bee/visit.js`): it comes down from 12 m or more, brakes in front of the flower, reaches out and touches it with its hind feet at exactly the second `land` of the city's clock. Then it folds its wings, walks to the middle, drinks, walks up again, cleans itself and leaves. `small.frame('bee')` says where it is in this picture. The number `bee` decides which sort it is, what it carries and how it flies.

Shape in `small/bee/shape.js` (honey bee and yellow-faced bumblebee), joints in `rig.js`, what it does in `act.js`, how it walks in `walk.js`, look in `look.js`, drawing in `draw.js`. The feet stand on spots of the petals, not on places in the air, and the legs are worked out from there; their pieces never change length.

A way on foot is planned for the flower at rest. Every half millimetre the body is laid on what is under its six feet, with a smooth line through these postures. Three feet stand while three step. A foot tries the place it likes best, then others round it, and takes the best one it can reach from where it lands to where it lifts, both with the flower at rest and pressed down; without one it is held in the air. In the wind and under the weight the body goes with the spots its feet stand on, moved by their mean and turned as they turn, and where a leg would be too short the body comes after it. So no foot slides: `tools/smalltest.mjs` measures it.

The wings beat 230 times a second. When a picture is averaged from eight moments or more, they are drawn at the exact angle of each moment. Otherwise up to 48 thin copies share the way since the last picture, one for ten degrees of the beat. They have no depth of their own; only their veins are written into the depth.

Every foot presses the flower and the petal it stands on with the share of the weight it carries (`blooms.press`). They give way like a spring, further at the landing than at rest, and swing back when the bee has gone. The shader knows up to eight pressed petals of a head at a time.

### Bees for everybody, and a butterfly

`garden/small/town.js` brings bees to whoever walks past flowers: `const t = await town(sf)`, then `t.update(dt, clock)` before every picture. It is one of the parts of `src/world/later.js`. Nothing is loaded before somebody is within 25 m of a plant in bloom, and nothing happens while a film runs: a film has its own bees.

Who flies where follows from the place and the clock alone (`small/swarm.js`). The plants in bloom are shared out among lanes; each lane has a visitor now and then, a honey bee or a bumblebee, which comes down from 12 m or more above, goes from flower to flower and leaves upwards. No more than twelve are shown at once and none comes into being nearer than six metres. The sun must stand higher than eight degrees; wind, winter and shade send them home. `small/seats.js` finds the good places on a flower head, `garden/plants.js` tells which flowers of the other plants are open.

These bees are plain ones of 856 triangles (`small/bee/speck.js`), drawn by `small/flock.js` in one call for each kind, with wings as the light swept by the beat. Bees, butterflies and loose petals throw their shadow into the finest map of the sun only. A bee that sits is lower than this map can tell; near the lens the full one has a shadow of its own.

Whoever stops before a hydrangea, or strolls past it nearer than 2.6 m for a second or two, gets the flower heads, leaves, dew and bees of the film (`small/near.js`): they are fetched then, grow in within a second and a half, and go again when nobody has been near for two minutes. Up to three bees nearer than about 1.15 m are then drawn with shell, fur and wings and stand with six feet on their petals. It is the same bee on the same way: for each flower of its trip there is one act (`bee/act.js`) that takes its flight from `swarm.js`. Looking for footholds costs 20 to 50 ms a flower; that is done beforehand, half a millisecond in every picture. In the air both kinds hold themselves alike; on a flower the plain one glides within half a second to where the full one stands, and only then do they change places.

Now and then a petal comes loose from a hydrangea within 7 m, rocks down through the air for a second or two and lies on the ground for some minutes (`small/fall.js`, drawn by `small/fallen.js` in the colour of its head). A petal is a small sheet: it glides to one side until it stands almost upright, stalls, and glides back.

A butterfly, an anise swallowtail, comes over beds with at least eight plants in bloom when the sun stands higher than about 14 degrees and the air is quiet (`small/butterfly/flight.js`): some beats, a glide, a tumble to the side, then it sits for five to fifteen seconds and opens and closes its wings. A picture of the wings says how many scales of each colour lie in a place; close by every scale is drawn by itself (`look.js`).

### What it costs

Measured on the crooked block in full HD, other jobs running beside it. Bees, butterfly and petals of the city: 0.24 ms a picture on the page's own thread on average, 99 in 100 under 1 ms, 2.2 ms at most, with nine or ten bees in sight; on the card 0.02 ms for the bees and 0.01 ms for the butterfly. All hydrangeas within 15 m, 72 to 88 bushes: 0.5 to 1 ms on the card (medians 0.2 to 0.3), their shadows lost in the noise. Heads, leaves, stems and dew for a lens at 60 cm: 1.4 to 1.7 ms.

## Crowns

A tree is built from the same modelled leaves at every distance. Next to the lens each leaf stands by itself, from about 7 m on a sprig of ten to thirty leaves is one photograph on a bent card, then a whole shoot is one, then a tuft of shoots, in the end the tree. `foliage-specs.js` says what a leaf, a sprig and a shoot of each kind look like; the page photographs them while it starts (`leaves.js`), so a change there needs no baking. Where the shoots stand is in `grown.bin`: whoever changes `species.js`, `grow.js` or `util.js` has to grow all trees again, and the branch the parrots sleep on hangs on that too.

### How many leaves

What made heaps of moss out of the crowns was the number of leaves: up to thirty square metres of them over a square metre of ground, where real trees have three to eight. No light gets through that, whatever the lighting does. `tools/crowntest.mjs` counts them for every tree and complains above nine. Whoever adds leaves makes them smaller or takes others away.

### Light in a crown

`through()` in `shaders.js` says how much green light a leaf lets through; the lighting pass turns that back into yellow-green for the side turned away from the sun, so the numbers in both places belong together (the test compares them). `thru` in the specs is that share by kind: soft leaves a tenth and more, leathery ones a few hundredths. `shine` is the roughness of the upper side: magnolia, fig and blue gum glisten, olive and needles do not. `inner()` makes the inside of a crown darker and a little cooler, by the share of sky that a shoot has kept (`ao`, worked out while growing).

Every leaf keeps its own angle to the sun: the direction of the whole crown is mixed in only a little, and less the nearer one is. Lighting a crown like a ball is what makes it look like one.

The shadow lets some leaves out (`thin`), or the ground under a tree would be one dark patch without dapple.

Beyond the shadow maps, some 800 m away, only the heights of the city are known (`src/engine/afar.js`), and for them a crown is a solid pillar. So a leaf there asks for the sun from a place seven metres further on towards it (`farSun()`), outside its own crown. Asked where it hangs, all of a tree but its top would lie in its own shade, and from the air every wood far off would be black. Inside the maps a tree far off is one picture for the sun and another for the eye, and the two differ in depth by a metre or three: so far its shade starts behind what the sun sees (`uDeepFar`).

Beyond some 250 m a tree is a picture 96 pixels high, blended from three sides. Both close the finer holes: held against the same tree drawn leaf by leaf in the same light, the picture covered a third more and sent back a fifth less light, and large cypresses were black lumps. `thin()` and `SKY` in `shaders.js` take that back: averaged over ten trees a picture now covers a tenth to a third more than the leaves, depending on how small it is, and is as light as they are. While photographs are taken, dots decide about half covered pixels there too; with a fixed limit a shoot that covers more than half came out solid and a thin one was gone, which is why blue gums far off were bare.

Where a leaf covers only part of a pixel, dots decide from picture to picture whether it is there. A film adds up a handful of moments for one picture, so the dots have to take even steps from one moment to the next: `dn()` does, and `de()` is the second set for the edges, which takes the same steps in another order. A number shaken once more (`fract(n * 13.7)`) loses the steps, and the crowns look strewn with pepper. The crown test counts it out against `beat()` of the film.

### Single leaves next to the lens

`near.js`, `near.glsl.js` and `single.js`, asked for by `closeUp()` once the first picture stands. From the side a card shows that it is flat, so up to `reach` metres its leaves stand there themselves, each with its fold, its curl, veins, bites and dry tips, exactly where the photograph has them. Over the last quarter of that way card and leaves share the pixels by the same noise (`uNear`), so nothing jumps. Further off, where the cards take over, one that stands with its edge to the eye thins out by dots: a comb of leaves in one line is no spray.

Leaves less than 95 cm from the lens dissolve instead of flashing past (`lens()`). The twig of a shoot and all wood thinner than some four centimetres go with them, or bare sticks would lie across the picture.

There is room for 6,000 pieces of 16 leaves. When more shoots are near, the reach shrinks to where the room ends. That follows from where the lens is and from nothing else: the same second of a film looks the same twice.

A film that plays live sees single leaves half as far again. One that is recorded (`engine.finer` above 1) sees them as far as they can be told apart: to where a pixel is 2.7 cm wide, some 80 m off at 3840 by 2160 and 28 mm, never beyond 130 m (`FAR` in `near.js`). Leaves shorter than 11 pixels are flat and have four corners instead of eight, in a list and a program of their own (`SMALL`) that is made only then; shorter than 5 pixels (`THIN`) fewer of them stand there, each larger, so the crown stays as full; the last of them grow while the lens comes nearer. One look at the shoots does for all moments of a picture. In the light of Steiner Street that is up to 125,000 pieces and two to four million triangles in a picture. The levels behind it begin later by the same measure. Stems are one level finer than their leaves there (`stout` in `draw.js`): a trunk of nine sides beside one of thirty-six had a fringe of dots as wide as five pixels while the two crossed.

Two things had to be given back to leaves of a few pixels, or a crown changed where its cards turn into leaves. A blade is bent and throws its glint in one place; as a flat leaf of six pixels all of it flashed white, so its roughness rises. And the shade between leaves is found a second time in the depth of the picture, which a flat card does not have: crowns in the shade were half as light as with cards, until `small` in `ONE_F` gave them half as much sky again.

With the lens one metre from a crown they cost a visitor 0.5 to 0.7 ms a picture in most kinds and up to 1.75 ms in the densest (brush box, seen from below; fig 0.3 to 1.7 ms), measured in the city at 2560 by 1440 on the card this is built on; from some metres on nothing. That crowns differ and that their pieces are chosen more finely costs nothing that can be measured: Steiner Street's trees alone, twice before and after, took 1.86 to 1.90 ms from afar and 3.5 to 4.0 ms close by, both ways. They take about 1.3 MB on the card.

### No two alike

Each kind has one to five models, and a row of one kind showed it: every crown had the same outline. `unlike.js` gives every tree a shape of its own without a second model. `odd()` is a slow wave that pulls the crown out of the shape of its model, by up to a fifth of its radius (`MUCH`, less for redwood, juniper and yew, nothing for palms, pollarded planes and the parrots' poplar); the same wave moves wood, twigs and leaves, so nothing comes apart, the foot stays where it is, and nothing reaches beyond the radius the laser has measured. `bare()` leaves out the shoots in some pockets, many in one tree and hardly any in the next: there the sky is seen through the crown as a shape. Both are asked for single leaves, cards, bark, shadows and the pictures of whole trees far off, which are looked up through the same wave, so a tree keeps its outline at every distance. How much a kind takes goes to the card in the fraction of a number the table of models had already (`M0.y`), so no file has changed.

### Bent by the wind from the sea

Near the open coast the west wind has shaped the trees, and a rule does it for all of them (`unlike.js`). `windy()` tells from the distance to the shore how strong it is: 1 at the edge of the cliff, 0.7 at the wood above the Sutro Baths, 0.45 in the zoo, 0.4 at the Legion of Honor, nothing from two kilometres on, so that the town stays as it was. `COAST` is the line of the shore from Fort Funston to the Golden Gate.

`shaped()`: out there most cypresses and pines are the individual the wind has made, flat on top, in layers, on a bare stem, whatever their height. `swept()`: how far a tree gives way. Low ones are pressed down and lean by up to two fifths of their height, tall ones of a wood hold one another and are only cut slantwise; gum trees give way less, redwoods hardly, palms not at all, and a street or a house next to a tree takes two thirds of the wind away. `blown()` then bends what `odd()` has made of the model: the top moves inland, the side of the wind becomes short and low, the other one long. Wood, twigs, single leaves, shadows and the pictures of far trees all go through it, so nothing comes apart.

It takes five bits in the row of a tree and no memory. The sphere round a tree (`layout.js`) holds the bent crown, and near.js reads from it how far the crown has moved. `crowntest.mjs` checks both.

What grows on the crest above the baths stands in `regions/lands-end/trees.js`, after a photograph: cypress with a few pines, no gum trees, low scrub at the edge and one slant from there. Marin has no wind yet: its woods stand upright.

### The same crown at every distance

Away from the lens a crown is drawn from fewer pieces: first from photographs of its shoots, then from tufts, at last from a picture of the whole tree. Each step changed it. Tufts of broadleaf trees stood too close and lost a quarter of the sunlight, gum trees closed up and turned from grey-brown to green, pines got holes; the picture of the whole tree was a third too bright in the shade and shone twice as much as it should against the sun. So a tree changed while one came nearer, and a wood in the background looked like another kind of tree.

`levels.js` gives every kind of leaf back what it loses, seven numbers each for the shoots, the tufts and the picture: a power on the share of light that gets past the leaves (that is what makes a crown denser or more open without changing its shape; it counts for its shadow too), how much comes through the leaves, the colour, how far the angles of the leaves in one pixel spread, by which the lighting pass takes back a part of the sunlight, and a power on how much of the sky a leaf sees. They are measured, not chosen: `tools/bake/trees/levels.mjs` puts a tree of every kind into a ball that is dark or grey, draws it leaf by leaf and from the fewer pieces, in the same light, with the sun behind, beside and before the lens and without the sun, and turns the numbers until both are the same. Whoever grows the trees again or changes how leaves are lit runs it once; `tools/crowntest.mjs` fails if a kind of leaf has no numbers.

Four things spoil such a measurement, and each of them did. A picture of fewer than eight moments leans on the pictures before it (the history of the smoothing), and those showed another background. The finished picture bends dark and bright colours differently; only the sum of the moments in linear light can be added and taken away. The wind moves the leaves between two pictures that are to be compared, so the clock stands still; and then the shadow maps, which go by the clock, keep the shade of the picture before, unless they are asked for anew. Light from the sun and light from the sky have to be compared apart: a number that is right for their sum in the afternoon is wrong in the evening. The numbers of one kind scatter by about a twentieth with the place where its tree stands; a second run that changes less than that says nothing.

Needles and scales are airy. grow.js takes a shoot for a solid thing when it counts how open a place in the crown is; for leaves that fits, but pines and cypresses had a quarter of the light of a broadleaf tree in the shade, real ones have a good half. `AIRY` in foliage-specs.js lifts them.

Still open: this holds for light and colour. Broadleaf trees and olives lose part of their leaves between 60 and 110 metres, so their crowns look thinner there than close up; the next step would be to keep the covered area the same.

### Needles and scales

Sprigs of conifers are photographed about half as large as they are drawn, or a crown would need four times as many. So the photograph shows needles half as long as they grow and twice as many: `brushes()` for a pine, whose twig forks and carries a brush at every end, `frond()` for a redwood, whose sprays are flat, with two rows of needles on every side twig and hanging tips, and finer cords for a cypress. Before, a redwood looked like a fir of whips and the sky stood between them.

### A way for the camera of a film

Where the camera of a film goes through a crown, `TreeLib.gap([[x, y, z], …], r)` cuts a way, as a gardener does for a crane: in a film it is the cast entry `gap` ([film.md](film.md)). `gapped()` in `shaders.js` asks for every shoot and every ring of wood whether the bough that carries it, drawn straight from the trunk, comes nearer to the way than `r`; so what hangs beyond the way goes too, and the edge runs in and out by half a metre. Strong limbs may stay up to a metre nearer, because one that is cut in its middle hangs in the air. Pictures of whole trees far off know nothing of it.

### Bark

`bark.js` paints a tile of about 60 cm for each kind, `skin()` in `shaders.js` lays it on the stem: two shifted tiles share the skin with a torn border between them, so that no piece comes twice, and from some metres on the eye looks into the furrows, which also lie in their own shade. Stains, algae on the north side and lichen come on top, by the number of the tree. Bark that peels carries no lichen (`crust`).

Thin wood gets the plain tile. The limb the parrots sit on is drawn by other shaders with the same tile (`perch/skin.js`) and has to go over into its tree without a seam: whatever is new on thick stems must stay off below 9 cm.

### Fallen leaves

`fall.js` is the rule, `litter.js` draws. Every tree within some 40 m has up to 256 leaves of its own round its foot; which and where follows from the tree and the ground alone. More than a third lie along the kerb in heaps, some at walls, hardly any on the roadway. A leaf ends at a distance of its own, so they thin out instead of ending at a line. A blue gum also drops ribbons of bark. One leaf in fifty comes down from the crown every minute or two (`aloft()` in `litter.glsl.js`).

The ground is asked 35 cm beside a kerb and carried on from there: the map of heights smears the step.

### Roots

In soft ground (the squares that `turf.js` lets grass grow on) `creep()` in `fall.js` sends three to six roots out from the foot of every trunk thicker than 22 cm: they lie half in the ground, come up here and there and dive before a path. In a planting square of the sidewalk `pits.js` draws them itself, because there the ground is only a picture of depth. Round the squares of some old trees `brokenPavement()` adds cracks, a slab that stands a finger higher and now and then a patch of asphalt: a thin sheet of which only that is drawn, left out where the sidewalk is not flat.

### Wind

Everything that moves is a function of the city's clock: `gust()` rolls over the city, `limbSway()` bends limbs by their thickness and hardly moves them, `twigSwing()` turns a shoot about the place where it grows, once a second or so, downwind and back, and `tremble()` lets each leaf nod and roll two to four times a second in bursts that come and go. The two numbers of `wind` in `species.js` say how much of it a kind takes, limbs and leaves. The same second always looks the same, and the place a moment earlier (`uPrevTime`) goes into the motion vectors; the crown test reads the programs and complains when one of the two is asked differently. `garden/small/air.js` repeats `gust()` and `limbSway()` line for line for the birds on their branch: change them together.

### Trying things out

`/stage.html?asset=trees&only=ficus,plane` shows every kind without the city: a small page, soon there. `__trees.closeUp(false)` in its console brings the single leaves, `__trees.shed(__forest, undefined, false)` the fallen ones and the roots.

### Still open

- `light-solid` (since `farSun()` changed), `tree-leaf`, `tree-impostor` and `tree-bark` belong to the first picture and have changed: before a release the recorded programs have to be made anew.
- Very small pictures of cypresses and pines, further off than some 600 m, still cover up to a third too much.
- Eight moments for a picture of the film leave a fine grain in crowns that fly past before a bright sky: a leaf there is a pixel or two wide and is seen eight times. Sixteen moments halve it.
- Needles and scales have no single leaves. At arm's length their sprigs are photographs on cards.
- The picture of a whole tree, seen with the sun behind the lens, is up to 1.6 times lighter than its leaves are where the undersides are silver (metrosideros).
- `tree-near` has a second program (`SMALL`) that only a recording asks for; it is not among the recorded ones.
- The shadow of a crown is thrown by cards, in a film too. Its near edge could follow `engine.finer` as the eye does.
- Never measured against photographs: the trees of the crooked block and of Washington Square. Of the tallest trees one in twenty stands a third higher than the tallest model of its kind.
- `src/world/life/distant.js` still shakes a second number out of the dots (`fract(nz * 7.31 + 0.37)`), which strews pepper over people far off in a film. The line of `de()` belongs there.
