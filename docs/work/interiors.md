# The inside of the buildings

The design and the notebook of the `interiors` session. The plan it belongs to is [full-city.md](full-city.md). What is measured, weak and unchecked stands at the end and is kept current.

## In one paragraph

Every building gets floors, homes, rooms, stairs, doors, furniture and places to use from a set of rules that knows how San Francisco built. The input is what the outside shows (outline, floor levels, every window, door and garage) and what the records say (year, storeys, homes, bedrooms, baths, floor area, use). Nobody publishes the plan of a private home and none was looked for: a private plan is a best guess and is called that (`guess: true`). What is known is kept: a window belongs to a room, the number of homes and baths follows the assessor, the walls stand where the outline is. Rooms near the camera are real behind the panes; whoever is on foot can walk in through the street door and up to any home.

## Switching it on, and what the page can ask

`import('./world/interiors/page.js').then(m => m.open(sf))` once the picture stands. Nothing else has to change: `sf.stream`, `sf.settle`, `sf.groundAt`, `sf.solids.push` and `sf.controls.update` are followed from outside (page.js, enter.js). Afterwards `sf.inside` is the `Interiors`:

- `sf.inside.walker.goIn(door)`: flies to the pavement in front of a street door, then walks through it; `walker.can(door)` says at once whether there are rooms behind it. `door` is what `sf.homes.doors.hit(from, dir)` or `.near(...)` gives. Any key, a drag or a turn of the view hands the walk over to the visitor.
- `await sf.inside.walker.home(i, unit = 0)`: the whole way home: to the pavement, in through the front door and on foot up to a good place in the living room. Where no way on foot is found it goes there through the air; where the walk gets stuck for four seconds, too. `false` if there is no such home. `walker.ended` says how the last walk ended: `there`, `left` (by the visitor), `door` (did not open), `stuck`.
- `await sf.inside.walker.homeAt(x, z, n = 0)` and `workAt(x, z)`: the same for somebody who knows only a place of the world: the n-th home of the house that stands there, counted from the lowest floor up (round again where there are fewer), or the shop, office or workshop nearest to the place. `false` where no house with rooms stands there; then fly as before.
- `await sf.inside.spot(i, unit = 0, way = false)`: a good place to stand in the living room of a home and where to look, as `controls.flyTo` takes it: `{ at: [x, z], y, look: [x, y, z], fov, room }`. `i` counts as in `sf.homes.recs`, `unit` as in `inside().units`. `unit` may also be `{ home: n }` or `{ work: [x, z] }`; with `way` the answer has the street door and the way there as well. Plans the house first if it has to, so it can take a second.
- `sf.inside.houseAt(x, z, far = 6)`: the number of the house that stands there or nearest, −1 if there is none.
- `sf.inside.at(point)`: the room a point lies in, or null. `sf.inside.lamps(i, { id, home }, on)`: switches lamps of a room or a home. `sf.inside.hinges.turn(i, door, to)`: opens an inner door.
- Exposure and white balance follow the room by themselves (`eyes` in page.js), within a third of a second at a door.

**Two ways of counting houses.** `data/work/buildings.json` holds 1,945 records, the page leaves out those that are `gone` and numbers the other 1,889 anew. Tools take the number in the file, `sf.homes.recs` and everything above the number on the page. Facts of a house are found by where it stands (`public/world/interiors.bin`), because numbers change when outlines are baked anew.

## How it is made

`src/world/interiors/`, plain modules. All that plans is pure: no three.js, no clock, the same result in Node and in the browser. Lengths inside a plan are whole millimetres, x along the street front, z away from it, `mirror` turns the plan over so that the street door is always in its left half; heights are metres above `record.y`.

1. **The shell** (shell.js, lids.js, slices.js, under.js): one floor above the other with level, clear height, inner faces of the outer walls, windows and doors, ceilings that follow a roof or the head of a bay. A house modelled by hand is cut level at a few heights and water is poured around it: what stays dry is inside.
2. **Use** (facts.js): homes, shops, offices and what each has, from the records; the rest from size, year and kind.
3. **The plan** (plan.js, spine.js, stoop.js, wayin.js, necks.js): the stair goes where door and light allow, then homes, then halls and rooms, found by search over all useful wall positions with a price for every fault. Steps behind a street door that lies between floors, a hall from the door to the stair, a way out for every home; where that fails, up to seven other divisions are tried.
4. **Names and doors** (rooms.js), **walls** (walls.js), **furniture** (furnish.js, placing.js, sales.js, trades.js): each piece stands where it can be used, no door is blocked, every place to sleep, sit, cook, wash or work can be walked to.
5. **What it hands out** (inside.js): `inside()` for the simulation, `layout()` for the geometry.
6. **A room as geometry** (cell.js with pen.js, solids.js, pieces.js, fittings.js, wares.js, fixings.js, looks.js, rays.js): three levels of detail, made in helpers (worker.js), 40 bytes a corner, at most about a megabyte at a time; what each corner sees of windows and lamps is worked out once. The corners are put in the order of the four shaders that draw them (`SORTS` in looks.js: plain things, floors and walls, cloth and prints, goods); as a single shader they took the graphics driver 17 s to build, now the longest takes 1.6 s.
7. **Light** (light.js, material.js, panes.js): one line of a table for each room (six openings, six lamps, bounced light), lamps in lux by the kind of room, light from room to room through doors, two storeys of a stairwell sharing theirs. Halls, stairs and closets of one home have one kind of bulb. Whoever comes in finds light on where too little daylight gets (`guest`, `gloomy` in index.js). The night gain of the sky (2^10) is in the numbers, so a room looks the same as its painted pane from the street.
8. **What is there and when** (index.js, sides.js): houses near the camera get their rooms, level by level; panes of a house change from painted to real by sides, as a blend of 0.4 s, only when every room behind that side stands.
9. **Doors** (hinges.js): the inner side of a street door turns with its leaf outside (`../buildings/swing.js`), inner doors open for whoever walks towards them or is led through them, and let light through as they open.
10. **On foot** (ways.js, porch.js, enter.js, sights.js): walls, doors, stairs and heavy furniture as plain numbers; the steps of the drawn house in front of each door; the walker, and the guide that leads a visitor home; the way from anywhere to anywhere (`Ways.route`), from the street to a home (`Ways.wayIn`); places for a camera.

## What `life` gets

`inside(record, openings(record), known) → { kind, guess, year, entrances, floors, units, rooms, doors, steps, stairs, lift, uses, lack }`. Positions are `[u, y, v]` in metres in the axes of the record, `toWorld(record, [u, y, v])` turns them into the city's. `known` is the entry of the same number in `data/work/interiors.json`, made by `tools/bake/interiors/facts.mjs`.

- `units`: `{ id, kind: home | guest | shop | office | class | works | assembly, floors, area, rooms, beds (bedrooms), baths, sleeps (places to sleep), people, door }`; `extra` for a garden flat no record knows, `trade` for a shop.
- `uses`: `{ id, kind, at, yaw, room, unit, places, with, on, lie, what, table, size, path }`. `kind` is sleep, sit, cook, wash, work, sell, wait, learn, pray, move or play; `what` says more exactly what for: eat, tv, rest, drink, read, bathe, toilet, basin, dishes, laundry, desk, service, stage, bench, till, bar, queue, dance, browse, turn, fitting, fold, repair, copy, sewing, advice, run, lift, stretch, pool. `at` is where the feet are, `on: true` means the body is on the piece itself (chair, sofa, pew), `lie` is the middle of the mattress, `path` the line of people waiting.
- `rooms`, `doors`, `steps` and `stairs` with their paths make a graph one can walk: a door joins rooms `a` and `b` (−1 is outside), a flight has a path from its first to its last step.

## How San Francisco built: the rules and where they come from

Measured drawings of the Historic American Buildings Survey (Library of Congress, public domain), 29 buildings read, sizes in metres, middle value and range: passage in a flat 1.15 (0.79 to 1.47), hall with a stair 1.86, corridor of a hotel or apartment house 1.29 (0.91 to 1.74), stair 0.93 wide, riser 0.187, tread 0.248, clear height 3.16 on the main floor, 3.00 above, 4.39 in a shop, floor thickness 0.36, light well 1.28 × 2.44, room door 0.82 × 2.07, opening between parlors 1.83, partition 0.13, baseboard 0.255 high, casing 0.136 wide. Rooms, short side × long side: parlor 3.76 × 4.71, dining room 3.60 × 4.81, kitchen 3.38 × 3.92, bedroom 3.38 × 4.36, hotel room 2.47 × 3.35, bath 1.51 × 2.42, closet 0.64 deep.

- **Flats, 1880 to 1915.** Each flat has its own door on the street. Parlor with the bay in front, the stair in the middle against a side wall, a long passage, bath and bedrooms on a light well, dining room and kitchen at the rear with a door between them. Model: Davis-Byrne building, CA-2314 (Berkeley); Corbett Heights and Uptown Tenderloin context statements of the Planning Department.
- **Romeo flats.** Two stacks of flats left and right of an open stair, six homes on a 25 foot lot.
- **House over a garage, 1920 to 1950.** Garage and storage at street level, stair at the side or behind a passage, living and dining room at the street, kitchen and bath in the middle, bedrooms at the rear, about 80 to 100 m² on one floor, often a patio or light well in the middle. Garage 3.05 × 5.8 for one car, 5.33 × 5.8 for two. Source: Sunset District Residential Builders 1925 to 1950 (Planning Department). Three plans printed there are credited to a real estate website: only general sizes were used, not the drawings.
- **Corridor block, 1906 to 1930.** Two to four storeys on J3, up to six elsewhere, one stair and often a lift beside a corridor 1.3 wide, homes of one to four rooms, a wall bed in the living room of the smallest, kitchen and bath on wells. Models: Adelphian Apartments CA-2344, 154 inventory entries of the Uptown Tenderloin district (middle 27.5 homes, five storeys, 5.8 homes per floor).
- **Room hotel.** Rooms of 8.4 m² and more on a ring or a spine, two toilets and one or two baths per floor. Models: Hotel Adams CA-2397, Coakley Hotel CA-2647, Page Hotel.
- **Shop with flats above.** The stair to the homes never passes through the shop. Shop 5.6 × 11.8, height 4.4, a store room and toilet behind, shelves along the sides. Source: Neighborhood Commercial Buildings (Planning Department), a grocery plan of 1915 in it.
- **Offices, halls, schools, churches, works.** One large room or a corridor with rooms, seats in rows, toilets and stores at the back. J3 has few of them; they are plain and wait for the regions that need them.
- **Rooms by floor area** (assessor's roll 2025, 186,807 records counted): rooms / bedrooms / baths are 4/2/1 below 93 m², 5/2/1 to 116, 6/3/1 to 139, 7/3/2 to 186, 8/4/2 to 232. Bedrooms in the city (census survey 2019 to 2023): none 15 %, one 26 %, two 30 %, three 20 %, four and more 10 %.
- **Code numbers.** 1917: riser at most 203 mm, tread at least 229, headroom 1.98. The model keeps to these for every stair.

Not found anywhere: a measured drawing of a San Francisco row house or flat, of a bath with the toilet apart, or of a house over a garage. Those plans come from descriptions and typical sizes.

## Tests

All in `tools/bake/interiors/`, all over the 1,945 records of sheet J3 (1,889 houses that stand today), in helpers. Results are in the last section.

- `check.mjs [step] [offset] [fault]`: the rules of the plan with their limits: windows, ways, stairs, pipes, records, shell. Ends with an error when a limit breaks; with the name of a fault it lists the houses.
- `visit.mjs`: walks through every street door on a 25 cm grid with the body of a person and says which rooms nobody reaches.
- `strays.mjs`, `lookout.mjs`: what stands in front of a window from outside, and whether one can look out through a wall from inside.
- `walkin.mjs`: on the city page, with its own controls: from the pavement through every street door and out again.
- `film.mjs`: the walk home on the city page as a sheet of pictures, or with `--measure` with frame times and anything that jumps.
- `lead.mjs`: the same walk without a page, into as many homes as wanted: who arrives, how long it takes, where it gets stuck.
- `table.mjs`: writes `data/work/interiors.homes.json`, the homes of every house in the order of the floors, for the simulation.
- `walk.mjs`: frame times and jumps on the test stage, past a house and through it.
- `sheet.mjs`, `top.mjs`: plans and rooms from above as pictures. `swapcity` and `citypic` in `.cache/int/` compare painted and real windows of the city page.

The test stage: `/stage.html?asset=interiors&id=811&t=13`, options at the head of `stage.js`.

## Photographs

100 photographs were used to compare (none of a private home that is not published by its owner or a public agency): 89 from Wikimedia Commons, 11 from the Library of Congress (HABS). Licences: 29 public domain, 21 CC0, 32 CC BY-SA, 18 CC BY. The list with author, licence and address of each is in `.cache/int/photos/list.json`; none of them is part of the page.

## For the film

Details worth flying into, kept up to date while rooms are made.

- In through a front door: the leaf swings, the hall is dim, the stair climbs to a landing with light from the flat above.
- Through a kitchen window as coffee is poured, out again over a light well full of laundry.
- Up a Romeo stair from landing to landing, a different home behind every door.
- Along the corridor of an apartment block at seven in the evening, doors ajar, each room lit differently.
- A bay window from inside: the curve of the street and the cable car pass behind the sheer curtain.
- Shops after dark from across the street: Polk Street has about sixty lit rooms in one view.

## Measured, weak, unchecked

As of 24 December 2026, on the houses of c6dd134. Tools count houses as in the file; "page" marks numbers of the page.

**Ready to be switched on for the first area (Russian Hill and the edge of North Beach: the 1,891 houses of sheet J3).** The page shows it as soon as main.js opens page.js. Houses without facts of their own (14: 136 146 147 149 156 157 159 612 649 654 769 773 1240 1315) get theirs from size, year and kind. The rest of the city has painted panes only: its records can be planned (2,342 tried, no error), but nothing there has been looked at.

Measured:

- Plans (`check.mjs`, all 1,947 records, 221 s): no error, every limit holds. No stair too steep, none with too little headroom, nothing of a room outside the walls that shows; 0.03 % of the rooms have no door to the rest by the plan alone. Homes right in 88 % of the houses, baths in 90 % of the homes, bedrooms in 72 % (off by one in 19 %); the floor area of a home is 1.01 times what the assessor says in the middle, half of them between 0.78 and 1.36. Pipes stand on one another within 1.5 m in 84 %. A house takes 0.26 s in the middle, 95 % stay under 2.3 s, the longest takes two minutes (it has a helper of its own meanwhile)
- On foot (`visit.mjs`, all houses): 98.2 % of 103,509 rooms can be walked into from the street; a third of the rest lies in eight houses (641 730 1064 1139 156 1484 645 1550). 20 of 2,891 street doors let nobody in
- The way home (`lead.mjs`, 943 houses, 3,089 homes): 98 % are brought home, nobody gets stuck, 2 % have no way on foot. 26 s in the middle, 95 % under 36 s, the longest 71 s; the way is found in 0.2 s, 95 % within 1.6 s, the longest takes 22 s
- Through the street doors with the controls of the page (`walkin.mjs`, 239 houses, 366 doors, on the houses before c6dd134): in and out again at 352 (96 %). Nine have the ground above their sill or a recess one cannot get into; the rest are limits of the test.
- Shaders: four for the rooms with 1.1 to 1.6 s each on Windows (one with 17 s before), panes 0.2 s, bounced light 0.4 s
- Frames: three walks home one after the other on the city page (20, 811:5, 1131:1; Windows, 1600 × 900, other programs running): 17 ms from picture to picture, 95 % under 25. Right after loading nine of 1,900 pictures took more than 34 ms (longest 65), later three and one (longest 45 and 49). The rooms' own script takes 0.5 to 1 ms a picture, at most 5.8. At once: up to 789 rooms, 387 draw calls in the whole picture, 19 million triangles, 39 buffers of 1.6 to 12.6 MB for rooms
- Real beside painted panes (page, two views with forty shops and homes each): by day the middle of the ratio is 1.00 (shops 0.68–2.08, windows 0.81–1.31), at 21:30 it is 1.00 and 0.95, but single windows differ widely (0.03–15): the painted pane draws its lamp by itself, the room has one kind of bulb for a home.

Weak:

- About 2 % of the homes have no way on foot from the street (a door blocked by furniture, or a stair that ends beside its floor); `walker.home` flies there. Whole houses cut off at or behind their entrance: 730 828 939 1064 1139 1254 1484 1550 1819.
- The guide shows what stands in the way of the camera: a garden tree inside a living room (300, 1131) comes from the trees, not from here. 64 trunks stand inside 14 houses (610, 147, 136, 711, 156 …).
- Too many or too few homes in 12 % of the houses; bedrooms right in 72 %, off by one in 19 %. Single rooms of more than 60 m² in 89 houses. Windowless stores in 156, a front of shops only 3 m deep in 159, one hall of 619 m² in 140.
- Big empty shops and workshops (167, 142), plain school rooms (662), laundry machines without detail (608).
- Reflections of lamps in floors are hard discs; curtains in full sun burn out; bright lines on a few skirting and casing edges; soft shadows of the sun a little striped in corners; the far side of big rooms towards their windows is too bright.
- Hotels and offices look alike from floor to floor. Rooms get no people yet: `uses` is there, the simulation does not ask for it yet.

Not looked at: rooms of trades with one or two shops (bank, theatre, pharmacy, phone, bakery) as pictures; winding stairs from close up; the city outside J3; a phone or a slow computer; a production build in a browser (it was only built: page part 228 KB, helper 1.04 MB).

Next: famous rooms from published plans and photographs of public buildings (City Lights, Vesuvio, Saints Peter and Paul, the hall of the Ferry Building); beds, tables and desks handed to `life`; the whole city; a fresh critic beside the photographs.
