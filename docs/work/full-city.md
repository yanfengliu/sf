# All of San Francisco, built in parallel and lived in

This is the plan every session works from. The prompt that starts a session is in [prompt.md](prompt.md). The lead keeps this file current; other sessions read it and send wishes (`node tools/own.mjs ask`).

## What the owner wants

- The whole city, as true to life as possible, in the browser with three.js. Someone who does this for a living should be impressed. One fake-looking tree or a strange piece of water in the background gets noticed.
- Sessions that build in parallel without stepping on each other.
- People who really live here. Every moment of their day makes sense and follows physics, mathematics, economics, logistics, culture, history, geography, psychology and human nature.
- The inside of every building, as close to reality as possible, used by the people who live and work there.
- The size limit is loosened, but the first choice is procedural generation that compresses as far as it can without costing belief. Many things can be parameters.
- Nothing pops in or out, at any distance, and zooming in and out is smooth and without lag. This holds for everybody's work, see "No sudden detail" below.
- At the very end a film: a flight over the city that dives into the best details, with slow motion used creatively. See "The film".
- Left mouse selects, middle pans, right turns. Movement is fluid and scaled to the height above ground. No half invisible people. Quick loading.

## How it gets its look

Nothing here is a trick of one shader. It is measurement, a renderer that treats light honestly, and a loop that compares with photographs.

1. **Measured, not invented.** Heights come from the 2023 USGS laser scan, outlines and curbs from the city's own survey, colours from aerial photographs, sign texts from the city's sign list, tree positions and species from its street tree list. Where a photo with a known camera exists, the camera is solved from a few surveyed points and walls, windows and lamps are read off to a few centimetres.
2. **Real reflectances.** Every surface has the share of light it really reflects (asphalt 0.10 to 0.16, old sidewalk 0.16 to 0.25, new concrete 0.50, white paint 0.80). Then sun, sky and exposure can be physical and pictures fall into place at every hour.
3. **A deferred renderer of our own on three.js and WebGL2** with a physical sky, four soft shadow cascades, light bounced from the ground and houses through a grid of probes, ambient occlusion, mirror images traced through a height picture of the city, temporal antialiasing that knows what moved, and a picture curve fitted to 21 photographs.
4. **Exact coverage.** Every pattern in a shader (joints, slats, bricks, lines) works out the share of the pixel it covers, so it fades to its true average instead of shimmering.
5. **Detail where the eye is.** Houses, plants, people and cars have three to six levels. Near ones are built by helpers off the main thread while you approach.
6. **People from scans** (Microsoft Rocketbox, MIT) with muscle, skin and cloth worked on, hands that hold things, and feet that stay where they stand.
7. **The loop.** Solve the camera of a real photo, render the same view, put both side by side, name the biggest difference, fix its cause, look again. Numbers (tone at fixed spots, contrast, saturation) keep the eye honest.

## Tech stack

three.js 0.188 on WebGL2, plain JavaScript modules, Vite 8, Node 24. Data scripts are Node with `sharp`, `delaunator`, `constrainautor`, `laz-perf`; a few measuring scripts are Python with numpy and Pillow. Tests and captures run Chrome through Playwright on the real graphics card. No engine editor, no server: static files only. Blender 5.2 is installed for one-off modelling, Unreal is not used.

## The map

The city is cut into sheets of 1040 by 1320 metres, columns A to O from west to east and rows 1 to 12 from north to south (`src/world/sheets.js`). J3 is Lombard and Hyde, the part that exists in full. 104 sheets have houses: 177,009 buildings and 2,076 km of street in all. Local frame everywhere: metres, x east, y up (NAVD88), z south, origin UTM 10N 551100, 4183950.

A region is a group of sheets with a character of its own. Its folder is `regions/<name>/`, and one session at a time works on it.

| Region | Sheets |
| --- | --- |
| russian-hill | I3 J3 J4 |
| north-beach | K3 L3 K4 L4 M4 |
| marina | G3 H3 H4 I4 |
| presidio | E3 F3 C4 D4 E4 F4 G4 |
| civic-center | H5 I5 J5 |
| soma | K5 L5 M5 K6 L6 M6 |
| mission | J6 J7 K7 L7 M7 |
| castro | H6 I6 G7 H7 I7 |
| richmond | B5 C5 D5 E5 F5 G5 |
| golden-gate-park | B6 C6 D6 E6 F6 G6 |
| sunset | B7 C7 D7 E7 F7 B8 C8 D8 E8 |
| west-portal | F8 G8 C9 D9 E9 F9 G9 |
| lake-merced | C10 D10 E10 F10 C11 D11 E11 F11 |
| outer-mission | G10 H10 G11 H11 |
| bernal | H8 I8 J8 K8 H9 I9 J9 |
| excelsior | K9 I10 J10 K10 I11 J11 K11 |
| bayview | L8 M8 N8 L9 M9 N9 O9 L10 M10 N10 O10 L11 M11 N11 |
| islands | J1 M1 N1 O1 N2 O2 N3 O3 |

## Who does what: systems and regions

Work is split both ways. A **system** is code the whole city shares; it has one owner, and that owner makes it good everywhere. A **region** is a place; its session makes that place true with facts and hand-made pieces, using the systems as they are. Splitting by role alone leaves nobody who knows a neighborhood. Splitting by region alone makes eighteen sessions edit the same generator.

| Role | Owns | Makes |
| --- | --- | --- |
| lead | everything not listed below | plan, page start-up, streaming, sheets, publishing, merging of ideas |
| engine | `src/engine/`, water, shared drawing code | light, sky, fog, night, rooms lit through windows, speed |
| streets | ground, curbs, markings, terrain and their bakes | streets of every sheet, as recipes |
| buildings | `src/world/buildings/`, `src/world/town/`, their bakes | house styles, shops, towers, roofs |
| interiors | `src/world/interiors/` | floor plans, rooms, furniture |
| plants | trees, gardens and their bakes | species, parks, gardens |
| things | street furniture, signs, cars, cable cars, boats, landmark kits | everything that stands or drives |
| freeways | `src/world/freeways/`, `tools/bake/freeways.mjs` | freeways, ramps, viaducts, overpasses, their signs and walls |
| people | bodies, clothes, movement of the body | how people look and move |
| life | `src/life/`, `src/world/life/` | who people are and what they do, shops, traffic, transit |
| data | `tools/data/` | public data for the whole city |
| region:&lt;name&gt; | `regions/<name>/` | the facts and landmarks of its sheets |

The exact table is `tools/owners.json`; every file has one owner. `tools/build/` is frozen.

## Working side by side in one folder

All sessions work in this folder on `main`. There are no branches and no worktrees (owner's rule).

- `node tools/own.mjs mine <role>` first thing, after every pause and before every commit: your row of [now.md](now.md) (who does what, who waits for whom), your changes, and wishes from others.
- Edit only what you own. Need a change elsewhere? `node tools/own.mjs ask <you> <them> "what and why"`. Answer yours with `done <number> "answer"`.
- `node tools/own.mjs commit <role> "title" "what was checked"` commits your files and nothing else, one session at a time. Commit small and often, only what works: other sessions run your last commit.
- `node tools/desk.mjs <role>` in the background gives you a page (port 5300 + n) and a capture browser (5400 + n) with your files as they are on disk and everybody else's as committed.
- `node tools/heavy.mjs gpu --as <role> -- <command>` for everything that draws, `bake --gb <n>` for everything that needs memory. `list` shows the queue. One graphics card and 64 GB serve everybody.
- Generated files lie in `public/world/` and never go to git. Bake only sheets of your region, or any sheet if you own that layer.
- Your data goes out with your commit: `own.mjs commit` copies the files your scripts wrote into `public/world/` to `.cache/released/`, and everybody else's test page and the published city read only those. So bake and try as often as you like, and commit code and data together. `node tools/own.mjs release <role>` releases data alone; `mine` shows what is not out yet. Who makes which file stands in `made` in `tools/owners.json`: ask the lead for a line when you add a new file.
- Raw downloads go to `data/raw/<source>/` and are data's; ask for new sources.
- Only the lead publishes (`node tools/heavy.mjs alone --as lead -- node tools/live.mjs publish`), after the checks below. The site is built from the last commit; what is not committed is not in it. Data files in `public/` go out with the commit of the role that makes them: `own.mjs commit <role>` (or `own.mjs release <role>`) keeps a copy in `.cache/released/`, and the site and everybody else's test page read that copy. So code and data of one role always fit together, and a bake that is still being tried disturbs nobody. The owner looks at port 5210.
- Stop only processes you started.

At most five or six sessions at a time on this computer: the lead, two or three systems, two regions. Every open capture page holds about 4 GB on the graphics card, so close what you do not use.

## Store the recipe, not the result

Everything grows from **facts + rules + seed**, and only what the rules get wrong is stored on top.

- A generator is a pure function `(facts, seed) → result`. No clock, no `Math.random`, the same in Node and in the browser, its own random stream for each concern, so a change in one place does not reshuffle another.
- Bakes measure how far the rule is from the survey and store the difference only where it matters: curbs beyond 5 cm, roofs beyond 15 cm, colours that the eye tells apart.
- Hand-made pieces are parameters too: a landmark is a function in its region's folder, not a mesh.
- Whatever is regular in the city is a rule with exceptions: 25 foot lots, house types by decade and builder, street sections by width, sign spacing, planting by species list.
- Sizes: the first picture stays near 100 MB and 8 seconds. Today a full sheet costs about 10 MB, of which the ground is 7; the goal is 2. The houses of the whole city already cost 5 MB.

## No sudden detail

- A change of level is a blend, never a switch: the old and the new version dissolve into each other over at least a third of a second, or over a band of distance. Two levels must agree in outline, colour and brightness before they are allowed to meet.
- Things that arrive late (a sheet, a block, a room, a person) blend in the same way when they arrive. What is not there yet has a stand-in of the right size and colour, never a hole.
- Things that get too small end as part of something coarser with the same average colour and shade. They are not cut off at a distance.
- Work for the main thread and uploads to the graphics card are spread over frames, about 1 MB and a few milliseconds each, most urgent first. When the camera moves too fast to keep up, detail waits; the picture never does.
- `tools/zoomtest.mjs` flies from a doorstep up to the skyline and back, carries every frame over into the next one and lists whatever changed without having moved. Run it for everything that has levels of detail.

## Contracts

Agreed here first, changed only by the lead after both sides have said yes. Until a side exists, the other works against a stand-in with the same shape.

**Sheet files.** `public/world/sheets/<name>/<layer>.bin`, packed with `tools/bake/pack.mjs`. The owner of a layer decides what is inside and writes the function that turns it into geometry. Bakes take names of sheets as arguments (`tools/bake/sheet-ground.mjs K3 L6`, or `all`).

**Region folder.** [regions/README.md](../../regions/README.md) tells what each file holds, in which format, and the way from a photograph to a house. A missing file means nothing to add. A broken file stops only its own region.

**Building key.** The number from the city's outline survey, eight times that number plus the part (`201006.0099810`, part 0 → 798480). It never changes. Houses, insides and residents all use it.

**House record** (buildings → everybody): what `recordOf` in `src/world/town/record.js` gives. New on 24 December 2026: `type`, the kind of house as a number (57 kinds, `typeName(type)` in `src/world/buildings/types.js` says it in words); `yard`, metres of front garden between the building line and the sidewalk; `mood`, how it is painted (0 as usual, 1 with care, 2 boldly); `fall`, how many metres the sidewalk lies above (+) or below (−) the ground at the building line. `lineOf` and `baysOf` in `levels.js` tell where the building line runs and which bays hang before it; rooms and lights ask there and never measure for themselves.

**Openings** (buildings → interiors): `openings(record) → [{ kind: 'window' | 'door' | 'garage' | 'shop', a: [u, v], b: [u, v], n: [u, v], y0, y1, w, cover, seed }]` in the axes of the record. `a` and `b` are the ends, the inside of the house on the left going from a to b; `n` points outward; `y0` and `y1` are above the foot of the house. Floor levels come from `levelsOf` in `src/world/buildings/levels.js`.

**Inside** (interiors → life, engine): `inside(record, openings) → { floors, units: [{ id, rooms, beds, door }], uses: [{ id, kind, at, yaw, room, unit, places }] }`. `kind` is what a body can do there: sleep, sit, cook, wash, work, sell, wait, learn, pray. Pure and without three.js, so the simulation can ask for the bed of someone whose house nobody is looking at.

**Paths** (streets → life): sidewalks, crossings, stairs and lanes as a graph with length, slope, width, speed and signal. **Venues** (data and regions → life): shops, offices, schools, parks, stops with hours, staff and capacity.

**Life** (life → people, things): `at(person, time) → { where, doing, why }` and `near(x, z, radius, time)` for the bodies to draw. A vehicle always has a driver with a reason.

## People who live here

Everybody is simulated all the time; only bodies near the camera are drawn. About 810,000 residents, the commuters and the visitors make some ten decisions a day each, which is a few hundred events a second: little work for one helper thread with plain number arrays.

- **Who they are.** Households drawn from census tables for their block and microdata for how traits go together (age, family, work, income, language, origins, car). They get a dwelling whose size, rent and year fit, and a job from the published flows between home blocks and work blocks. All residents are invented. No real person's name is ever tied to an address, and owners' names in city records are not used.
- **Why they do things.** Duties (work, school, care), needs (sleep, food, company, rest, health), money, habits and temper. A day is planned from these against opening hours, travel times and the weather, and changes when something comes up. Each person can say what they are doing and why; a click shows it.
- **What holds them.** Nobody is in two places or faster than legs, bus or street allow. Hills cost effort. Doors, seats, buses and curbs have capacity, so queues form and people give up on them. Money is only ever moved, never made: wages, rent, purchases, till, delivery, supplier.
- **What keeps the city running.** Shops have staff on shifts, stock that runs down and deliveries that arrive. Buses, streetcars and cable cars follow the published timetable, start from their yards and need crews. Garbage, mail and street cleaning have their routes and days, and the cars parked on the wrong side get moved the evening before or get a ticket.
- **Where and when they are.** Tai chi and early markets in Chinatown, coffee in North Beach, churches on Sunday, ball games, fog in the Sunset while the Mission is warm, the neighborhoods' own feasts and languages, school years and holidays.
- **How we know.** Totals must match what is published: share of walking, transit and driving, hours of departure, riders per line, traffic counts, hours asleep. Rules that may never break run as tests: no teleporting, no empty driver's seat, no small child alone, no open shop without staff, every ledger adds up. And a fresh reader picks fifty people at random, reads their day as a story and marks every moment that makes no sense.

## Insides

- **Known for each lot:** use, year, storeys, units, rooms, bedrooms, bathrooms, floor area and basement (assessor), the true outline and height (survey, scan) and the windows and doors of the front.
- **Known for each kind:** how San Francisco built. Victorian and Edwardian flats with a long side hall and double parlor, Romeo flats around open stairs, 1920s Marina houses over garages, Doelger houses with a tunnel entrance, corner stores with flats above, Chinatown and Tenderloin room hotels, corridor apartment blocks, lofts, towers around a core, offices, schools, churches, stations.
- **The rest is a best guess and is called that.** Plans must fit outline, windows, stairs, light wells and plumbing; bathrooms get the small windows. Landmarks and public buildings follow published plans. No pictures or plans of private homes are used.
- Rooms grow when you come near: first as true rooms behind the glass instead of today's pictures, then in full when you go in. Furniture stands where it is used, and every use has a place in the simulation. At night a window is lit because somebody is home and awake.

## Order of work

| Wave | Sessions | Needs |
| --- | --- | --- |
| 0, now | lead: no sudden detail anywhere, streets of every sheet grown from recipes, K3 as the first new sheet | |
| 1, can start now | data, life, interiors | only their own new folders |
| 2, can start now | buildings (styles, shops, signs), freeways, then engine (whole city, night, fog), plants, things, people, streets | sheets |
| 3, can start now | regions, two at a time, first those seen from where people stand today: north-beach, marina, russian-hill, islands, then soma, civic-center, mission, castro, and the rest | sheets, lidar of their sheets |
| Always | a fresh critic for every region and system before it counts as done, then a second pass | |

**Status, 2026-12-23.** Working: `data`, `life` and `interiors`, each in its own session. Streets stand in the whole city, and every region folder can add its own houses, landmarks and trees. The lead does streets, buildings, plants, things and engine until those get sessions of their own, and offers new sessions one by one, as many as this computer carries.

## The film

When the city is done, the last piece of work is a film. The owner will say what has to be in it (26 December 2026). Until then the following is only the lead's draft: about three minutes, one unbroken shot without a cut, everybody's best detail in it.

- **The idea: the closer, the slower.** Time follows the height of the camera. High above the city a day runs by in minutes: shadows sweep the streets, fog pours over Twin Peaks, traffic streams. As the camera dives, time slows to normal at the rooftops and to a fiftieth at arm's length, so small things become events. Then it lets go and shoots up again.
- **The thread.** One resident is in every dive, never pointed at: first asleep, last switching off the light. Everything they do comes out of the simulation.
- **Stations, dawn to night.** Fog and spray under the Golden Gate Bridge, a gull's wing beat. A petal falling on the crooked block. A cable car tipping over the crest of Hyde, in at one window past the gripman's hand and out at the other. Through a kitchen window as coffee is poured, out over a light well full of laundry. Coins and vegetables changing hands in Chinatown. Up the glass of a tower that mirrors the city. A bat meeting a ball at the ballpark and the splash in the cove. A coat swinging in the wind on a Mission corner. Sunset behind a breaking wave at Ocean Beach. Windows lighting up one by one, each because somebody came home, and then one going dark.
- **How it is made.** The tool exists ([film.md](film.md)): it plays the real city frame by frame, not in real time, with a camera path, a curve for the speed of time, and a list of moments that must fall together. 3840 by 2160, 60 frames a second. Every frame is the average of 16 to 32 moments and lens positions, which gives true motion blur and depth of field, with occlusion at full resolution. About half a second a frame, so a night for the whole film.
- **What it needs first.** No sudden detail anywhere. Cloth, hair, water, steam and leaves that hold up at a fiftieth of the speed, simulated in small steps rather than stretched. Rooms worth flying through.
- **Order.** A list of the city's best details, kept from now on by every session in its notes under "For the film". A rough version in small pictures for the owner to look at. Then the light, the timing, sound, and the final render. Music only with a licence the owner has agreed to.

## Done means

- Compared side by side with at least five photographs of that place or thing, with the differences written down, and the worst fixed.
- Looked at from fixed and random spots, at walking height and from above, at noon, evening and night.
- Back-to-back frames: `tools/flicker.mjs` still and in motion, `tools/swaptest.mjs` for level changes.
- No holes in the ground, nobody inside walls (`tools/peopletest.mjs`), nothing floating.
- Speed: 120 frames a second at 1920 by 1080 on this computer, never below 60 at 4K; uploads about 1 MB a frame at most; nothing on the main thread longer than 8 ms once the page is up.
- A critic that has never seen the work gets pictures and photos only, and its worst three points are fixed.
- What is still weak is written in your notes. Never report something as checked that was not.

## Limits to respect

- Reference photos are for study only. Use Wikimedia Commons and public agencies. No Google Street View or other services whose terms forbid it, no listing photos, no copies of textures or logos.
- Say what is downloaded, from where and under which licence, and record it for the credits.
- The full laser scan of the city is 13 billion points, about 65 GB to download at full density. A quarter of the density is enough outside landmarks; fetch by sheet and delete raw points once a sheet's grids are made. About 300 GB are free on the disk.
- Memory: a sheet's bakes need up to 14 GB. The page file, not the memory, runs out first when other programs are open.
