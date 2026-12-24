# The inside of the buildings

This is the design and the notebook of the `interiors` session. The plan it belongs to is [full-city.md](full-city.md). What is finished, measured and weak stands at the end and is kept current.

## In one paragraph

Every building gets floors, homes, rooms, stairs, doors, furniture and places to use from a rule set that knows how San Francisco built. The input is what the outside shows (outline, floor levels, every window, door and garage) and what the records say (year, storeys, homes, bedrooms, baths, floor area, use). Nobody publishes the plan of a private home, and none was looked for: a private plan is a best guess and is called that (`guess: true`). What is known is kept: a window never ends up in no room, the number of homes and baths follows the assessor, and the walls stand where the outline is.

## How it is made

`src/world/interiors/`, plain modules, no three.js, the same result in Node and in the browser. Lengths inside are whole millimetres, x along the street, z away from it.

1. `openings.js` runs the house generator and reads windows, doors and garages back out of the finished geometry, so the inside gets exactly what the outside shows, hand-made houses included. It is a stand-in until `openings(record)` comes from the buildings side.
2. `shell.js` works out the floors: level, clear height, the outline inside the outer wall, light by window, the ground outside, where the street door is.
3. `facts.js` decides use, number of homes and the list of rooms for each home; what is written down wins over what is typical for size and year.
4. `plan.js` with `spine.js` divides the floors. The stair goes where the door and the light allow, then homes, then halls and rooms. Every division is found by search over all useful wall positions with a price for each fault: a room without light, a wall that ends in a window, a passage too long, a room too thin or too deep.
5. `rooms.js` says what each room is for, over all combinations at once, places doors, and proves that each room can be reached from the street.
6. `walls.js` turns that into wall faces with openings, `furnish.js` puts furniture against them, keeps every way at least 50 cm wide and notes the places a person can use.
7. `inside.js` hands it out: `inside(record, openings, known)` for the simulation, `layout(...)` for the geometry.

## What `life` gets

`inside(record, openings(record), known) → { kind, guess, year, entrances, floors, units, rooms, doors, stairs, lift, uses, lack }`. Positions are `[u, y, v]` in metres in the axes of the record, `toWorld(record, [u, y, v])` turns them into the city's. `known` is the entry of the same number in `data/work/interiors.json`, made by `tools/bake/interiors/facts.mjs`.

- `units`: `{ id, kind: home | guest | shop | office | class | works | assembly, floors, area, rooms, beds (bedrooms), baths, sleeps (places to sleep), people, door }`.
- `uses`: `{ id, kind, at, yaw, room, unit, places, with, on, lie }`. `kind` is sleep, sit, cook, wash, work, sell, wait, learn or pray. `at` is where the feet are, `on: true` means the body is on the piece itself (chair, sofa, pew), `lie` is the middle of the mattress.
- `rooms`, `doors` and `stairs` with their paths make a graph one can walk: a door joins rooms `a` and `b` (−1 is outside), a flight has a path from its first to its last step.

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

## The test

`node tools/bake/interiors/check.mjs [step] [offset] [fault]` runs all houses of J3 in helpers (two minutes, half of them in 30 seconds) and ends with an error when a rule breaks its limit. With the name of a fault it lists the houses. All faults house by house go to `.cache/interiors/faults.json`.

## For the film

Details worth flying into, kept up to date while rooms are made.

- Through a kitchen window as coffee is poured, out again over a light well full of laundry.
- Up a Romeo stair from landing to landing, a different home behind every door.
- Along the corridor of an apartment block at seven in the evening, doors ajar, each room lit differently.
- A bay window from inside: the curve of the street and the cable car pass behind the sheer curtain.

## What is weak or unchecked

- Shops have no shop window outside yet, so the shop floor of a corner shop is lit by house windows. 632 houses have another number of homes than the outside has doors.
- Very large flats get many rooms called guest room or study, because the records name no use for them.
- About one house in a hundred has a room that nobody can get into, nearly always where the outline is odd: a strip beside the house, a landing shut in by the stair.
- 671 of 108,122 windows have no wall behind them on the survey's outline; those panes stay painted.
